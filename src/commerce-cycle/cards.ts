/**
 * ZAYROVI Commerce Cycle — بطاقة الشراء المركزية (WP03).
 *
 * البطاقة تُنشأ من طلبية حقيقية (`orders`) فتحمل هويتها وحريفها وحقول التاجر
 * والتكلفة، وأسطرها تُنسخ من `order_items` (رابط التاجر، الصورة، المتغير،
 * الكمية، السعر الأصلي وعملته وسعر الصرف الذي ختمه محرك التجارة — لا تسعير
 * هنا ولا إعادة حساب: البطاقة تنقل ما ختمه المحرك حرفياً).
 *
 * كل تحديث (حالة، بيانات التاجر، تكلفة) يكتب حدثاً في `purchase_card_events`
 * مع الفروق — تاريخ التغييرات كامل ولا شيء يُمسّ في الجداول القائمة.
 */
import { randomUUID } from 'node:crypto';
import type { QatafoDatabase } from '../db/database';
import { nextSequenceNumber } from '../erp-core/sequences';
import { withSavepoint } from '../db/savepoint';
import { auditCommerceCycle, type CommerceCycleActor } from './audit';
import { CARD_STATUSES, CARD_TRANSITIONS, COMMERCE_CYCLE_ERRORS, type CardStatus } from './types';

const now = () => new Date().toISOString();

export interface CommerceCycleResult<T = Record<string, unknown>> {
  ok: boolean;
  code?: string;
  message?: string;
  value?: T;
}

const fail = (code: string, message: string): CommerceCycleResult<never> => ({ ok: false, code, message });

const str = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

const num = (value: unknown): number | null => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export function getCard(db: QatafoDatabase, cardId: string) {
  return db.get<any>('SELECT * FROM purchase_cards WHERE id=?', cardId) ?? null;
}

export function getCardLines(db: QatafoDatabase, cardId: string) {
  return db.all<any>('SELECT * FROM purchase_card_lines WHERE card_id=? ORDER BY created_at, id', cardId);
}

export function getCardEvents(db: QatafoDatabase, cardId: string) {
  return db.all<any>('SELECT * FROM purchase_card_events WHERE card_id=? ORDER BY created_at DESC, id DESC LIMIT 200', cardId);
}

/**
 * إنشاء بطاقة شراء من طلبية مؤكدة. حراس صادقون: الطلبية موجودة وعندها أسطر،
 * ولا بطاقة ثانية لنفس الطلبية (فهرس فريد بنيوي + رسالة واضحة قبل المحاولة).
 */
export function createCardFromOrder(
  db: QatafoDatabase,
  orderId: string,
  actor: CommerceCycleActor,
  options: { zsourcingOrderId?: string | null; supplierName?: string; supplierCountry?: string } = {},
): CommerceCycleResult<Record<string, unknown>> {
  const order = db.get<any>('SELECT id, order_number, customer_id, status, payment_status, deposit_status FROM orders WHERE id=?', orderId);
  if (!order) return fail(COMMERCE_CYCLE_ERRORS.ORDER_NOT_FOUND, 'الطلبية غير موجودة — بطاقة بلا طلبية تُخترع لا تُنشأ.');
  // A Purchase Card is an execution handoff, not a payment request. The regular
  // checkout creates orders before the deposit is verified; require the
  // Commerce Core's authoritative confirmation fields before enabling buying.
  if (order.status !== 'CONFIRMED' || order.payment_status !== 'PAID' || order.deposit_status !== 'PAID') {
    return fail(COMMERCE_CYCLE_ERRORS.VALIDATION, 'بطاقة الشراء تتطلب طلبية مؤكدة وعربوناً مدفوعاً ومتحققاً منه.');
  }
  const existing = db.get<{ id: string; card_number: string }>('SELECT id, card_number FROM purchase_cards WHERE order_id=?', orderId);
  if (existing) {
    return fail(COMMERCE_CYCLE_ERRORS.DUPLICATE_CARD, `بطاقة الشراء ${existing.card_number} موجودة أصلاً لهذه الطلبية.`);
  }
  const items = db.all<any>(
    `SELECT id, product_name, source_url, image_url, variant, requested_size, requested_color,
            quantity, original_price, currency, exchange_rate, price_verification_status
     FROM order_items WHERE order_id=? ORDER BY created_at, id`, orderId);
  if (!items.length) return fail(COMMERCE_CYCLE_ERRORS.VALIDATION, 'الطلبية بلا أسطر — لا شراء يُسجَّل.');

  const cardId = `pcard_${randomUUID()}`;
  const stamp = now();
  return withSavepoint(db, 'commerce_cycle_card', () => {
    const cardNumber = nextSequenceNumber(db, 'purchase_card_number');
    db.run(`INSERT INTO purchase_cards (
      id, card_number, customer_id, order_id, zsourcing_order_id, status,
      supplier_name, supplier_country, currency, exchange_rate,
      created_at, updated_at, created_by, updated_by
    ) VALUES (?,?,?,?,?, 'PURCHASE_REQUESTED', ?, ?, ?, ?, ?, ?, ?, ?)`,
    cardId, cardNumber, order.customer_id, orderId, options.zsourcingOrderId ?? null,
    str(options.supplierName, 200), str(options.supplierCountry, 80),
    items[0].currency || 'TND', num(items[0].exchange_rate), stamp, stamp, actor.id, actor.id);

    for (const item of items) {
      db.run(`INSERT INTO purchase_card_lines (
        id, card_id, order_item_id, title, source_url, image_url, sku_id, variant_label,
        color, size, quantity_ordered, quantity_purchased, unit_price_original, currency,
        line_status, created_at, updated_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?, 0, ?, ?, 'PENDING', ?, ?)`,
      `pline_${randomUUID()}`, cardId, item.id, item.product_name,
      str(item.source_url, 2000), str(item.image_url, 2000), '', str(item.variant, 500),
      str(item.requested_color, 100), str(item.requested_size, 100),
      Number(item.quantity) || 1, num(item.original_price), item.currency || 'CNY', stamp, stamp);
    }

    db.run(`INSERT INTO purchase_card_events (id, card_id, from_status, to_status, field_changes, note, changed_by, source, created_at)
      VALUES (?, ?, NULL, 'PURCHASE_REQUESTED', ?, ?, ?, 'ADMIN', ?)`,
    `pcev_${randomUUID()}`, cardId, '{}',
    `بطاقة الشراء من الطلبية ${order.order_number} (${items.length} سطر).`, actor.id, stamp);

    auditCommerceCycle(db, {
      actor, action: 'CREATE', resourceType: 'purchase_card', resourceId: cardId,
      after: { cardNumber, status: 'PURCHASE_REQUESTED', order: order.order_number },
    });

    return { ok: true, value: { ...getCard(db, cardId), lines: getCardLines(db, cardId) } };
  });
}

/** انتقال حالة محروس بالخريطة — خارج الخريطة = رفض صادق لا تحديث خاطئ. */
export function transitionCard(
  db: QatafoDatabase,
  cardId: string,
  toStatus: string,
  actor: CommerceCycleActor,
  options: { note?: string; source?: 'ADMIN' | 'WHS' | 'SYSTEM' } = {},
): CommerceCycleResult<Record<string, unknown>> {
  const card = getCard(db, cardId);
  if (!card) return fail(COMMERCE_CYCLE_ERRORS.CARD_NOT_FOUND, 'بطاقة الشراء غير موجودة.');
  if (!(CARD_STATUSES as readonly string[]).includes(toStatus)) {
    return fail(COMMERCE_CYCLE_ERRORS.VALIDATION, `حالة غير معروفة: ${toStatus}`);
  }
  const from = String(card.status) as CardStatus;
  const allowed = CARD_TRANSITIONS[from] ?? [];
  if (!allowed.includes(toStatus as CardStatus)) {
    return fail(COMMERCE_CYCLE_ERRORS.INVALID_TRANSITION, `الانتقال ${from} → ${toStatus} غير مسموح في دورة الشراء.`);
  }
  const stamp = now();
  return withSavepoint(db, 'commerce_cycle_card_transition', () => {
    db.run('UPDATE purchase_cards SET status=?, updated_at=?, updated_by=? WHERE id=?', toStatus, stamp, actor.id, cardId);
    db.run(`INSERT INTO purchase_card_events (id, card_id, from_status, to_status, field_changes, note, changed_by, source, created_at)
      VALUES (?,?,?,?, '{}', ?, ?, ?, ?)`,
    `pcev_${randomUUID()}`, cardId, from, toStatus, str(options.note, 1000), actor.id, options.source ?? 'ADMIN', stamp);
    auditCommerceCycle(db, {
      actor, action: 'STATUS_CHANGE', resourceType: 'purchase_card', resourceId: cardId,
      before: { status: from }, after: { status: toStatus },
      note: { transition: options.source === 'WHS' ? 'INBOUND_EVENT' : 'CARD_STATUS', ...(options.note ? { note: options.note } : {}) },
    });
    return { ok: true, value: getCard(db, cardId) };
  });
}

/** بيانات التاجر (WP02/WP03): مرجع طلبية التاجر والمعاملة والمورد — مع تاريخ. */
export function setMerchantData(
  db: QatafoDatabase,
  cardId: string,
  actor: CommerceCycleActor,
  payload: { supplierName?: string; supplierCountry?: string; merchantOrderRef?: string; merchantTransactionRef?: string; note?: string },
): CommerceCycleResult<Record<string, unknown>> {
  const card = getCard(db, cardId);
  if (!card) return fail(COMMERCE_CYCLE_ERRORS.CARD_NOT_FOUND, 'بطاقة الشراء غير موجودة.');
  const before = { supplier_name: card.supplier_name, supplier_country: card.supplier_country, merchant_order_ref: card.merchant_order_ref, merchant_transaction_ref: card.merchant_transaction_ref };
  const after = {
    supplier_name: payload.supplierName !== undefined ? str(payload.supplierName, 200) : String(before.supplier_name),
    supplier_country: payload.supplierCountry !== undefined ? str(payload.supplierCountry, 80) : String(before.supplier_country),
    merchant_order_ref: payload.merchantOrderRef !== undefined ? str(payload.merchantOrderRef, 200) : String(before.merchant_order_ref),
    merchant_transaction_ref: payload.merchantTransactionRef !== undefined ? str(payload.merchantTransactionRef, 200) : String(before.merchant_transaction_ref),
  };
  // منع تكرار الشراء: نفس مرجع التاجر عند نفس المورد لبطاقة أخرى = رفض واضح.
  if (after.merchant_order_ref) {
    const clash = db.get<{ id: string; card_number: string }>(
      `SELECT id, card_number FROM purchase_cards WHERE supplier_name=? AND merchant_order_ref=? AND id!=?`,
      after.supplier_name, after.merchant_order_ref, cardId);
    if (clash) return fail(COMMERCE_CYCLE_ERRORS.DUPLICATE_CARD, `مرجع التاجر مسجَّل أصلاً في البطاقة ${clash.card_number}.`);
  }
  const stamp = now();
  return withSavepoint(db, 'commerce_cycle_merchant', () => {
    db.run(`UPDATE purchase_cards SET supplier_name=?, supplier_country=?, merchant_order_ref=?, merchant_transaction_ref=?, updated_at=?, updated_by=? WHERE id=?`,
    after.supplier_name, after.supplier_country, after.merchant_order_ref, after.merchant_transaction_ref, stamp, actor.id, cardId);
    db.run(`INSERT INTO purchase_card_events (id, card_id, from_status, to_status, field_changes, note, changed_by, source, created_at)
      VALUES (?,?,?, ?, ?, ?, ?, 'ADMIN', ?)`,
    `pcev_${randomUUID()}`, cardId, card.status, card.status, JSON.stringify({ before, after }),
    str(payload.note, 1000) || 'بيانات التاجر', actor.id, stamp);
    auditCommerceCycle(db, { actor, action: 'UPDATE', resourceType: 'purchase_card', resourceId: cardId, before, after, note: { transition: 'MERCHANT_DATA' } });
    return { ok: true, value: getCard(db, cardId) };
  });
}

/** التكلفة الفعلية وسعر الصرف المعتمد (WP03) — تسجيل لا احتساب. */
export function setCosts(
  db: QatafoDatabase,
  cardId: string,
  actor: CommerceCycleActor,
  payload: { actualCostTnd?: number; exchangeRate?: number; note?: string },
): CommerceCycleResult<Record<string, unknown>> {
  const card = getCard(db, cardId);
  if (!card) return fail(COMMERCE_CYCLE_ERRORS.CARD_NOT_FOUND, 'بطاقة الشراء غير موجودة.');
  const actual = payload.actualCostTnd !== undefined ? num(payload.actualCostTnd) : null;
  if (payload.actualCostTnd !== undefined && (actual === null || actual < 0 || actual > 1_000_000)) {
    return fail(COMMERCE_CYCLE_ERRORS.VALIDATION, 'التكلفة الفعلية رقم حقيقي بين 0 و 1000000.');
  }
  const rate = payload.exchangeRate !== undefined ? num(payload.exchangeRate) : null;
  if (payload.exchangeRate !== undefined && (rate === null || rate <= 0 || rate > 10000)) {
    return fail(COMMERCE_CYCLE_ERRORS.VALIDATION, 'سعر الصرف رقم موجب معقول.');
  }
  const before = { actual_cost_tnd: card.actual_cost_tnd, exchange_rate: card.exchange_rate };
  const after = { actual_cost_tnd: payload.actualCostTnd !== undefined ? actual : card.actual_cost_tnd, exchange_rate: payload.exchangeRate !== undefined ? rate : card.exchange_rate };
  const stamp = now();
  return withSavepoint(db, 'commerce_cycle_costs', () => {
    db.run('UPDATE purchase_cards SET actual_cost_tnd=COALESCE(?, actual_cost_tnd), exchange_rate=COALESCE(?, exchange_rate), updated_at=?, updated_by=? WHERE id=?',
    after.actual_cost_tnd, after.exchange_rate, stamp, actor.id, cardId);
    db.run(`INSERT INTO purchase_card_events (id, card_id, from_status, to_status, field_changes, note, changed_by, source, created_at)
      VALUES (?,?,?, ?, ?, ?, ?, 'ADMIN', ?)`,
    `pcev_${randomUUID()}`, cardId, card.status, card.status, JSON.stringify({ before, after }),
    str(payload.note, 1000) || 'تكلفة فعلية', actor.id, stamp);
    auditCommerceCycle(db, { actor, action: 'UPDATE', resourceType: 'purchase_card', resourceId: cardId, before, after, note: { transition: 'COSTS' } });
    return { ok: true, value: getCard(db, cardId) };
  });
}

/** تحديث شراء سطر (كمية مشتراة/حالة السطر) — الاستقبال الجزئي يبدأ من هنا. */
export function updateCardLine(
  db: QatafoDatabase,
  cardId: string,
  lineId: string,
  actor: CommerceCycleActor,
  payload: { quantityPurchased?: number; lineStatus?: string; note?: string },
): CommerceCycleResult<Record<string, unknown>> {
  const line = db.get<any>('SELECT * FROM purchase_card_lines WHERE id=? AND card_id=?', lineId, cardId);
  if (!line) return fail(COMMERCE_CYCLE_ERRORS.NOT_FOUND, 'سطر البطاقة غير موجود.');
  const qty = payload.quantityPurchased !== undefined ? Number(payload.quantityPurchased) : null;
  if (qty !== null && (!Number.isInteger(qty) || qty < 0 || qty > line.quantity_ordered)) {
    return fail(COMMERCE_CYCLE_ERRORS.VALIDATION, `الكمية المشتراة بين 0 و ${line.quantity_ordered} — لا شراء فوق المطلوب.`);
  }
  const status = payload.lineStatus !== undefined ? str(payload.lineStatus, 20) : null;
  if (status !== null && !['PENDING', 'PURCHASED', 'DAMAGED', 'MISSING', 'CANCELLED'].includes(status)) {
    return fail(COMMERCE_CYCLE_ERRORS.VALIDATION, 'حالة السطر غير معروفة.');
  }
  const before = { quantity_purchased: line.quantity_purchased, line_status: line.line_status };
  const after = { quantity_purchased: qty !== null ? qty : line.quantity_purchased, line_status: status ?? line.line_status };
  const stamp = now();
  return withSavepoint(db, 'commerce_cycle_line', () => {
    db.run('UPDATE purchase_card_lines SET quantity_purchased=?, line_status=?, note=COALESCE(NULLIF(?, \'\'), note), updated_at=? WHERE id=?',
    after.quantity_purchased, after.line_status, str(payload.note, 500), stamp, lineId);
    db.run(`INSERT INTO purchase_card_events (id, card_id, from_status, to_status, field_changes, note, changed_by, source, created_at)
      VALUES (?,?,?, ?, ?, ?, ?, 'ADMIN', ?)`,
    `pcev_${randomUUID()}`, cardId, '', 'LINE_UPDATED', JSON.stringify({ lineId, before, after }),
    str(payload.note, 1000) || 'تحديث سطر', actor.id, stamp);
    auditCommerceCycle(db, { actor, action: 'UPDATE', resourceType: 'purchase_card_line', resourceId: lineId, before, after });
    return { ok: true, value: db.get<any>('SELECT * FROM purchase_card_lines WHERE id=?', lineId) };
  });
}

export function listCards(db: QatafoDatabase, filters: { status?: string; customerId?: string; orderId?: string } = {}) {
  const where: string[] = [];
  const params: Array<string> = [];
  if (filters.status) { where.push('status=?'); params.push(filters.status); }
  if (filters.customerId) { where.push('customer_id=?'); params.push(filters.customerId); }
  if (filters.orderId) { where.push('order_id=?'); params.push(filters.orderId); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return db.all<any>(
    `SELECT c.*, (SELECT COUNT(*) FROM purchase_card_lines l WHERE l.card_id=c.id) line_count,
       (SELECT COALESCE(SUM(p.quantity_purchased),0) FROM purchase_card_lines p WHERE p.card_id=c.id) total_purchased
     FROM purchase_cards c ${clause} ORDER BY c.updated_at DESC LIMIT 200`, ...params);
}

/** مزامنة حالة البطاقة من طرودها (يستدعيها مستقبل الأحداث/الإدارة): كل طرود
 * البطاقة استُقبلت ⇒ RECEIVED؛ بعضها ⇒ PARTIALLY_RECEIVED. لا يتحكم بحالات
 * ما قبل الوصول — القرار للفريق أو لحدث WHS الصريح. */
export function syncCardFromParcels(db: QatafoDatabase, cardId: string, actor: CommerceCycleActor): CommerceCycleResult<Record<string, unknown>> {
  const card = getCard(db, cardId);
  if (!card) return fail(COMMERCE_CYCLE_ERRORS.CARD_NOT_FOUND, 'بطاقة الشراء غير موجودة.');
  const parcels = db.all<{ status: string }>('SELECT status FROM order_parcels WHERE purchase_card_id=?', cardId);
  if (!parcels.length) return { ok: true, value: card };
  const allReceived = parcels.every((p) => ['RECEIVED', 'READY_FOR_SHIPPING', 'SHIPPED_TO_TUNIS', 'DELIVERED'].includes(p.status));
  const anyReceived = parcels.some((p) => ['PARTIALLY_RECEIVED', 'RECEIVED', 'READY_FOR_SHIPPING', 'SHIPPED_TO_TUNIS', 'DELIVERED'].includes(p.status));
  const target = allReceived ? 'RECEIVED' : anyReceived ? 'PARTIALLY_RECEIVED' : null;
  if (!target || card.status === target) return { ok: true, value: card };
  if (!(CARD_TRANSITIONS[String(card.status) as CardStatus] ?? []).includes(target as CardStatus)) {
    // من ARRIVED_WHS مثلاً: نمر عبر RECEIVING صراحة في حدث الاستقبال — هنا الصمت صادق.
    return { ok: true, value: getCard(db, cardId) };
  }
  return transitionCard(db, cardId, target, actor, { source: 'SYSTEM', note: 'مزامنة من حالة الطرود' });
}

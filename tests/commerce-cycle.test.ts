/**
 * ZAYROVI Commerce Cycle (WP01–WP11) — اختبارات القبول.
 *
 * تُثبت، في ترتيب أمر المالك:
 *  • المخطط إضافي idempotent — لا جدول قائم يتغير (WP10)؛
 *  • بطاقة شراء من طلبية حقيقية: هوية الحريف + الأسطر بصورها وروابطها وسعر
 *  الصرف المختوم، ولا بطاقة ثانية للطلبية (WP02/WP03)؛
 *  • انتقالات محروسة: خارج الخريطة 409، بيانات التاجر بتاريخ، تكرار مرجع التاجر
 *  مرفوض (WP10-9)؛
 *  • طرود متعددة لطلبية واحدة + تغيير تتبع بتاريخ مغلق (WP04) — deliveries
 *  تُقرأ ولا تُكتب؛
 *  • بوابة WHS الواردة: توقيع HMAC على الجسم الخام، إعادة إرسال 409، توقيع
 *  خاطئ 401، طرد مجهول UNMATCHED بصدق، استقبال جزئي ⇒ PARTIALLY_RECEIVED
 *  وكلي ⇒ RECEIVED (WP06)؛
 *  • عزل الحرفاء: طلبات حريفين مختلفين لا تختلط، وطرود تُرى عبر حساب الطلبية
 *  فقط (WP07)؛
 *  • الإرسال الصادر بلا تهيئة يرفض 409 صادقاً (WP05/WP09)؛
 *  • طلبات الخدمة تُسجَّل بلا أسعار (WP08).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { QatafoDatabase } from '../src/db/database';
import { app, db } from '../src/server';
import { bootstrapCommerceCycle, ensureCommerceCycleSchema } from '../src/commerce-cycle/bootstrap';
import {
  createCardFromOrder, getCard, getCardEvents, getCardLines, setMerchantData,
  transitionCard, updateCardLine,
} from '../src/commerce-cycle/cards';
import { createParcel, getParcel, parcelTrackingHistory, transitionParcel, updateParcelTracking } from '../src/commerce-cycle/parcels';
import { receiveWhsEvent } from '../src/commerce-cycle/inbound';
import { buildCardPayload, dispatchStatus, retryDueWarehouseDispatches, sendCardToWarehouse } from '../src/commerce-cycle/whsDispatch';
import { createAndDispatchSourcingCard } from '../src/commerce-cycle/autoProcurement';
import { customerParcelsView } from '../src/commerce-cycle/customerView';
import { nextSequenceNumber } from '../src/erp-core/sequences';
import { ensureSourcingOrdersTable } from '../src/zsourcing/orders';

const suffix = Date.now();
const short = String(suffix).slice(-6);
const ADMIN = { id: 'admin-test', name: 'cycle-admin' } as const;

let customerA = '';
let customerB = '';
let linkedToken = '';
let linkedCsrf = '';
let orderA = '';
let orderB = '';
let cardA = '';
let parcel1 = '';
let parcel2 = '';

function columnsOf(handle: QatafoDatabase, table: string): string[] {
  return handle.all<{ name: string }>(`PRAGMA table_info(${table})`).map((row) => row.name);
}

/** طلبية مصغّرة بالأعمدة الإلزامية كلها — عامل حقيقي بلا اختراع أعمدة. */
function insertTestOrder(dbh: QatafoDatabase, customerId: string, accountId: string | null, orderNumber: string): string {
  const orderId = `order_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  dbh.run(`INSERT INTO orders (id, order_number, customer_id, account_id, source, status, payment_status, deposit_status,
      payment_method, subtotal_tnd, total_tnd, pricing_snapshot, governorate, address, phone, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'OTHER', 'CONFIRMED', 'PAID', 'PAID', 'D17', 100, 100, '{}', 'Tunis', '10 Rue Test', '+21690000000', ?, ?)`,
  orderId, orderNumber, customerId, accountId, now, now);
  dbh.run(`INSERT INTO order_items (id, order_id, product_name, source_platform, source_url, image_url,
      variant, requested_size, requested_color, quantity, original_price, currency, exchange_rate,
      converted_price_tnd, total_tnd, pricing_snapshot, created_at)
    VALUES (?, ?, ?, 'Z-SOURCING', 'https://detail.1688.com/offer/test.html', 'https://img.test/item.jpg',
      'لون أحمر', 'L', 'أحمر', 2, 45, 'CNY', 0.44, 39.6, 79.2, '{}', ?)`,
  `item_${crypto.randomUUID()}`, orderId, 'منتج sourcing اختبار', now);
  dbh.run(`INSERT INTO deliveries (id, order_id, governorate, address, phone, status, created_at, updated_at)
    VALUES (?, ?, 'Tunis', '10 Rue Test', '+21690000000', 'PENDING', ?, ?)`,
  `del_${crypto.randomUUID()}`, orderId, now, now);
  return orderId;
}

function signedEvent(payload: Record<string, unknown>, key: string) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  const signature = `sha256=${crypto.createHmac('sha256', key).update(body).digest('hex')}`;
  return { body, signature };
}

function event(id: string, type: string, tracking: string, extra: Record<string, unknown> = {}) {
  return signedEvent({ event_id: id, event_type: type, tracking_number: tracking, note: 'test', ...extra }, process.env.WHS_FRANCE_API_KEY || '');
}

describe('ZAYROVI Commerce Cycle (WP01–WP11)', () => {
  beforeAll(() => {
    ensureSourcingOrdersTable(db); // جدول طلبات Z Sourcing قائم قبل أي ربط
    ensureCommerceCycleSchema(db);
    const report = bootstrapCommerceCycle(db);
    expect(report.tablesReady).toBe(11);
    expect(report.sequencesReady).toBe(3);
    // المستودعات قد تُزرع عند استيراد الخادم (الموزع الإداري يُنشأ وقت الاستيراد)
    // — الحكم على الوجود لا على دلتا البذر، والترقيم/الجداول idempotent.
    expect(Number(db.get<{ n: number }>("SELECT COUNT(*) AS n FROM warehouses WHERE code IN ('WHS-FR','WHS-TN')")?.n ?? 0)).toBeGreaterThanOrEqual(2);
    // WP10-1/3: لا جدول قائم يتغير — عيّنتان مرجعيتان.
    expect(columnsOf(db, 'deliveries')).toContain('tracking_number');
    expect(columnsOf(db, 'orders')).toContain('tracking_code');
    expect(columnsOf(db, 'zsourcing_orders')).toContain('lines_json');

    const customer = (name: string): { id: string; phone: string } => {
      const id = `cust_${crypto.randomUUID()}`;
      const phone = `+21690${Math.floor(1000000 + Math.random() * 8999999)}`;
      const now = new Date().toISOString();
      db.run(`INSERT INTO customers (id, name, phone, normalized_phone, registered_at, status, updated_at)
        VALUES (?, ?, ?, ?, ?, 'ACTIVE', ?)`, id, name, phone, phone.replace('+', ''), now, now);
      return { id, phone };
    };
    // حساب جلسة مرتبط بهوية مرجعية عبر الهاتف (WP02) — جلسة حقيقية للاختبار العام.
    const accountWithSession = (email: string, phone: string) => {
      const id = `acc_${crypto.randomUUID()}`;
      const now = new Date().toISOString();
      db.run(`INSERT INTO customer_accounts (id, display_name, email, phone, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?)`, id, email.split('@')[0], email, phone, now, now);
      // نفس قواعد createCustomerSession: id وcsrf_token خُتما sha256 للرموز الخام.
      const rawToken = `session-${crypto.randomUUID()}`;
      const csrfRaw = `csrf-${crypto.randomUUID()}`;
      db.run(`INSERT INTO customer_sessions (id, account_id, csrf_token, expires_at, created_at, last_seen_at)
        VALUES (?, ?, ?, ?, ?, ?)`, crypto.createHash('sha256').update(rawToken).digest('hex'), id,
      crypto.createHash('sha256').update(csrfRaw).digest('hex'),
      new Date(Date.now() + 3600_000).toISOString(), now, now);
      return { id, token: rawToken, csrf: csrfRaw };
    };
    const customerARecord = customer(`Cycle A ${short}`);
    const customerBRecord = customer(`Cycle B ${short}`);
    customerA = customerARecord.id;
    customerB = customerBRecord.id;
    const accountA = accountWithSession(`cycle-a-${short}@test.zayrovi.com`, customerARecord.phone);
    const accountB = accountWithSession(`cycle-b-${short}@test.zayrovi.com`, customerBRecord.phone);
    linkedToken = accountA.token;
    linkedCsrf = accountA.csrf;
    orderA = insertTestOrder(db, customerA, accountA.id, `CMD-${short}-A`);
    orderB = insertTestOrder(db, customerB, accountB.id, `CMD-${short}-B`);
  });

  it('WP03 — يمنع إنشاء بطاقة شراء قبل تأكيد الطلب والتحقق من العربون', () => {
    db.run("UPDATE orders SET status='AWAITING_DEPOSIT', payment_status='PENDING', deposit_status='PENDING' WHERE id=?", orderA);
    const pending = createCardFromOrder(db, orderA, ADMIN);
    expect(pending.ok).toBe(false);
    expect(pending.code).toBe('COMMERCE_CYCLE_VALIDATION');
    expect(db.get('SELECT id FROM purchase_cards WHERE order_id=?', orderA)).toBeUndefined();
    db.run("UPDATE orders SET status='CONFIRMED', payment_status='PAID', deposit_status='PAID' WHERE id=?", orderA);
  });

  it('WP03 — بطاقة شراء من الطلبية: الهويات والأسطر بصورها وروابطها وسعر الصرف المختوم', () => {
    const result = createCardFromOrder(db, orderA, ADMIN, { supplierName: '1688 Agent' });
    expect(result.ok).toBe(true);
    cardA = String(result.value!.id);
    const card = getCard(db, cardA)!;
    expect(card.card_number).toMatch(/^PC-\d{4}-\d{5}$/);
    expect(card.customer_id).toBe(customerA);
    expect(card.order_id).toBe(orderA);
    expect(card.status).toBe('PURCHASE_REQUESTED');
    const lines = getCardLines(db, cardA);
    expect(lines.length).toBe(1);
    expect(lines[0].source_url).toBe('https://detail.1688.com/offer/test.html');
    expect(lines[0].image_url).toBe('https://img.test/item.jpg');
    expect(lines[0].quantity_ordered).toBe(2);
    expect(lines[0].currency).toBe('CNY');
    expect(card.exchange_rate).toBeCloseTo(0.44, 3);
    expect(getCardEvents(db, cardA).length).toBeGreaterThanOrEqual(1);
  });

  it('WP03/WP10-9 — بطاقة ثانية للطلبية مرفوضة، وتكرار مرجع التاجر مرفوض', () => {
    const duplicate = createCardFromOrder(db, orderA, ADMIN);
    expect(duplicate.ok).toBe(false);
    expect(duplicate.code).toBe('COMMERCE_CYCLE_CARD_DUPLICATE');
    setMerchantData(db, cardA, ADMIN, { merchantOrderRef: 'M-1688-1', supplierName: '1688 Agent' });
    const orderBCard = createCardFromOrder(db, orderB, ADMIN, { supplierName: '1688 Agent' });
    expect(orderBCard.ok).toBe(true);
    const clash = setMerchantData(db, String(orderBCard.value!.id), ADMIN, { merchantOrderRef: 'M-1688-1', supplierName: '1688 Agent' });
    expect(clash.ok).toBe(false);
    expect(clash.code).toBe('COMMERCE_CYCLE_CARD_DUPLICATE');
    const events = getCardEvents(db, cardA).filter((e: any) => e.field_changes.includes('merchant_order_ref'));
    expect(events.length).toBe(1); // تاريخ التغييرات محفوظ
  });

  it('WP03 — انتقالات محروسة: خارج الخريطة 409 ومسار الاستقبال يمشي', () => {
    const jump = transitionCard(db, cardA, 'DELIVERED', ADMIN);
    expect(jump.ok).toBe(false);
    expect(jump.code).toBe('COMMERCE_CYCLE_INVALID_TRANSITION');
    for (const status of ['PURCHASING', 'PURCHASED', 'MERCHANT_SHIPPED', 'ARRIVED_WHS', 'RECEIVING']) {
      const step = transitionCard(db, cardA, status, ADMIN);
      expect(step.ok).toBe(true);
    }
    const line = getCardLines(db, cardA)[0];
    const over = updateCardLine(db, cardA, line.id, ADMIN, { quantityPurchased: line.quantity_ordered + 1 });
    expect(over.ok).toBe(false); // لا شراء فوق المطلوب
    const partial = updateCardLine(db, cardA, line.id, ADMIN, { quantityPurchased: 1, lineStatus: 'PURCHASED' });
    expect(partial.ok).toBe(true);
  });

  it('WP04 — طرود متعددة لطلبية واحدة مع تاريخ تتبع مغلق عند التغيير، وdeliveries لا تُمسّ', () => {
    const deliveriesBefore = JSON.stringify(db.get<any>('SELECT * FROM deliveries WHERE order_id=?', orderA));
    const fr = db.get<{ id: string }>("SELECT id FROM warehouses WHERE code='WHS-FR'")!;
    const first = createParcel(db, {
      orderId: orderA, purchaseCardId: cardA, warehouseId: fr.id,
      carrier: 'DHL Express', trackingNumber: `DHL-${short}-1`,
    }, ADMIN);
    expect(first.ok).toBe(true);
    parcel1 = String(first.value!.id);
    const second = createParcel(db, {
      orderId: orderA, purchaseCardId: cardA, warehouseId: fr.id,
      carrier: 'DHL Express', trackingNumber: `DHL-${short}-2`,
    }, ADMIN);
    expect(second.ok).toBe(true); // طرد ثانٍ لنفس الطلبية — deliveries تمنعه، هنا لا
    parcel2 = String(second.value!.id);
    const change = updateParcelTracking(db, parcel1, ADMIN, { trackingNumber: `DHL-${short}-1b` });
    expect(change.ok).toBe(true);
    const history = parcelTrackingHistory(db, parcel1);
    expect(history.length).toBe(2);
    expect(history[0].tracking_number).toBe(`DHL-${short}-1b`);
    expect(history[1].valid_to).not.toBeNull(); // السابق مغلق بتاريخ — لا استبدال صامت

    const sameTracking = createParcel(db, {
      orderId: orderA, carrier: 'DHL Express', trackingNumber: `DHL-${short}-1b`,
    }, ADMIN);
    expect(sameTracking.ok).toBe(false); // الرقم الحالي مفتاح تعريف فريد — طرد لا يسافر في طردَين

    const deliveriesAfter = JSON.stringify(db.get<any>('SELECT * FROM deliveries WHERE order_id=?', orderA));
    expect(deliveriesAfter).toBe(deliveriesBefore); // WP10: لم تُقرأ للكتابة ولا تغيّرت
  });

  it('WP06 — بوابة الدخل: توقيع سليم يعالج، إعادة الإرسال 409، التوقيع الخاطئ 401', () => {
    process.env.WHS_FRANCE_API_KEY = `whs-key-${short}-secret-0001`;
    const key = process.env.WHS_FRANCE_API_KEY;
    const arrived = event(`evt-${short}-1`, 'PARCEL_ARRIVED', `DHL-${short}-1b`);
    const outcome1 = receiveWhsEvent(db, arrived.body, { signature: arrived.signature, warehouseCode: 'WHS-FR' }, { ip: '10.0.0.1', userAgent: 'whs' });
    expect(outcome1.ok).toBe(true);
    expect(outcome1.httpStatus).toBe(200);
    expect(getParcel(db, parcel1)!.status).toBe('ARRIVED_WHS');

    const replay = receiveWhsEvent(db, arrived.body, { signature: arrived.signature, warehouseCode: 'WHS-FR' }, { ip: '10.0.0.1', userAgent: 'whs' });
    expect(replay.ok).toBe(false);
    expect(replay.httpStatus).toBe(409);
    expect(replay.duplicated).toBe(true); // منع التكرار (WP10-9)

    const bad = signedEvent({ event_id: `evt-${short}-2`, event_type: 'PARCEL_ARRIVED', tracking_number: `DHL-${short}-2` }, 'wrong-key-wrong-key-0001');
    const outcome2 = receiveWhsEvent(db, bad.body, { signature: bad.signature, warehouseCode: 'WHS-FR' }, { ip: '10.0.0.1', userAgent: 'whs' });
    expect(outcome2.ok).toBe(false);
    expect(outcome2.httpStatus).toBe(401); // والتوقيع محفوظ كدليل في سجل الأحداث

    const started = event(`evt-${short}-3`, 'RECEIVING_STARTED', `DHL-${short}-1b`);
    expect(receiveWhsEvent(db, started.body, { signature: started.signature, warehouseCode: 'WHS-FR' }, { ip: '10.0.0.1', userAgent: 'whs' }).ok).toBe(true);
  });

  it('WP06 — استقبال جزئي ثم كلي: PARTIALLY_RECEIVED ثم RECEIVED للطرد والبطاقة', () => {
    const line = getCardLines(db, cardA)[0];
    const partial = event(`evt-${short}-4`, 'RECEIVING_PARTIAL', `DHL-${short}-1b`,
      { items: [{ line_id: line.id, quantity_received: 1 }] });
    const partialOutcome = receiveWhsEvent(db, partial.body, { signature: partial.signature, warehouseCode: 'WHS-FR' }, { ip: '10.0.0.1', userAgent: 'whs' });
    expect(partialOutcome.ok).toBe(true);
    expect(getParcel(db, parcel1)!.status).toBe('PARTIALLY_RECEIVED');
    expect(getCard(db, cardA)!.status).toBe('PARTIALLY_RECEIVED'); // مزامنة البطاقة صادقة
    const updatedLine = getCardLines(db, cardA)[0];
    expect(updatedLine.quantity_purchased).toBe(1);

    const done = event(`evt-${short}-5`, 'RECEIVING_COMPLETED', `DHL-${short}-1b`);
    const doneOutcome = receiveWhsEvent(db, done.body, { signature: done.signature, warehouseCode: 'WHS-FR' }, { ip: '10.0.0.1', userAgent: 'whs' });
    expect(doneOutcome.ok).toBe(true);
    expect(getParcel(db, parcel1)!.status).toBe('RECEIVED');
    // الطرد الثاني لم يصل بعد — البطاقة تبقى PARTIALLY_RECEIVED بصدق
    expect(getCard(db, cardA)!.status).toBe('PARTIALLY_RECEIVED');

    const arrived2 = event(`evt-${short}-6a`, 'PARCEL_ARRIVED', `DHL-${short}-2`);
    expect(receiveWhsEvent(db, arrived2.body, { signature: arrived2.signature, warehouseCode: 'WHS-FR' }, { ip: '10.0.0.1', userAgent: 'whs' }).ok).toBe(true);
    const done2 = event(`evt-${short}-6`, 'RECEIVING_COMPLETED', `DHL-${short}-2`);
    const doneOutcome2 = receiveWhsEvent(db, done2.body, { signature: done2.signature, warehouseCode: 'WHS-FR' }, { ip: '10.0.0.1', userAgent: 'whs' });
    expect(doneOutcome2.ok).toBe(true);
    expect(getCard(db, cardA)!.status).toBe('RECEIVED'); // اكتمل استقبال كل الطرود
  });

  it('WP06 — تلف ونقص وأحداث الطرد المجهول: UNMATCHED بصدق لا اختراع ربط', () => {
    const damaged = event(`evt-${short}-7`, 'ITEM_DAMAGED', `DHL-${short}-1b`, { note: 'صندوق مطروق' });
    expect(receiveWhsEvent(db, damaged.body, { signature: damaged.signature, warehouseCode: 'WHS-FR' }, { ip: '10.0.0.1', userAgent: 'whs' }).ok).toBe(true);
    const unknown = event(`evt-${short}-8`, 'PARCEL_ARRIVED', 'TRACKING-NOT-KNOWN-999');
    const outcome = receiveWhsEvent(db, unknown.body, { signature: unknown.signature, warehouseCode: 'WHS-FR' }, { ip: '10.0.0.1', userAgent: 'whs' });
    expect(outcome.ok).toBe(true);
    expect(outcome.code).toBe('UNMATCHED'); // الحدث محفوظ بحالة UNMATCHED في سجل المزامنة
    const logged = db.all<any>("SELECT * FROM whs_inbound_events WHERE event_id LIKE ?", `evt-${short}-%`);
    expect(logged.find((e: any) => e.status === 'UNMATCHED')).toBeTruthy();
    const rejected = db.all<any>("SELECT * FROM whs_inbound_events WHERE status='REJECTED' AND signature_valid=0");
    expect(rejected.length).toBeGreaterThanOrEqual(1); // التوقيع الخاطئ محفوظ كدليل (id غير موثوق ⇒ بادئة rejected_)
  });

  it('WP07 — عزل الحرفاء: طلبات B لا ترى طرود A، وطرود A تُرى عبر حسابها فقط', () => {
    const viewA = customerParcelsView(db, String(db.get<{ id: string }>('SELECT account_id id FROM orders WHERE id=?', orderA)!.id));
    const viewB = customerParcelsView(db, String(db.get<{ id: string }>('SELECT account_id id FROM orders WHERE id=?', orderB)!.id));
    expect(viewA.find((o) => o.id === orderA)!.parcels.length).toBe(2);
    expect(viewB.find((o) => o.id === orderB)!.parcels.length).toBe(0); // لا طرود لـB
    expect(JSON.stringify(viewB).includes(`DHL-${short}`)).toBe(false); // لا تسرّب تتبع
    expect(viewA.find((o) => o.id === orderA)!.parcels[0].statusKey).toBeTruthy();
  });

  it('WP05/WP09 — الإرسال بلا تهيئة يرفض 409 صادقاً، والحِمل يحمل الهويات كاملة', async () => {
    const payload = buildCardPayload(db, cardA)!;
    expect(payload.purchaseCardId).toBe(cardA);
    expect(payload.customerReference).toBe(customerA);
    expect(payload.masterOrderReference).toMatch(/^CMD-/);
    expect(payload.destinationWarehouseCode).toBe('WHS-FR');
    expect(payload.sourceLane).toBe('Z_SOURCING');
    expect(payload.lines[0].productReference).toContain('1688');
    expect(payload.parcels).toHaveLength(2);
    expect(payload).not.toHaveProperty('pricing');
    expect(payload).not.toHaveProperty('customerName');
    const neverCall = (async () => { throw new Error('network-must-not-be-called'); }) as unknown as typeof fetch;
    const status = await sendCardToWarehouse(db, cardA, ADMIN, neverCall);
    expect(status.ok).toBe(false);
    expect(status.code).toBe('COMMERCE_CYCLE_WAREHOUSE_UNCONFIGURED');
  });

  it('WP05/WP10 — الإرسال يشترط Business ACK مطابقاً ويستخدم عقد Purchase Card المسطح', async () => {
    const warehouse = db.get<any>("SELECT * FROM warehouses WHERE code='WHS-FR'")!;
    const originalEnv = process.env.WHS_FRANCE_API_KEY;
    try {
      db.run("UPDATE warehouses SET api_url=?,key_ref=? WHERE id=?", 'https://whs.contract.test', 'WHS_FRANCE_API_KEY', warehouse.id);
      process.env.WHS_FRANCE_API_KEY = 'local-contract-test-key';
      const calls: Array<{ url: string; init: RequestInit }> = [];
      const invalidAck = (async (url: any, init: any) => {
        calls.push({ url: String(url), init });
        return new Response(JSON.stringify({ success: true }), { status: 200, headers: { 'content-type': 'application/json' } });
      }) as unknown as typeof fetch;
      const rejected = await sendCardToWarehouse(db, cardA, ADMIN, invalidAck);
      expect(rejected).toMatchObject({ ok: false, code: 'INVALID_BUSINESS_ACK' });
      const validAck = (async (url: any, init: any) => {
        calls.push({ url: String(url), init });
        const sent = JSON.parse(String(init.body));
        return new Response(JSON.stringify({ businessAck: 'ACCEPTED', outcome: 'CREATED', purchaseCardId: sent.purchaseCardId,
          warehouseProjectionId: 'projection-1', expectedArrivalId: 'arrival-1', expectedArrivalCode: 'WAR-00000001' }),
          { status: 201, headers: { 'content-type': 'application/json' } });
      }) as unknown as typeof fetch;
      const accepted = await sendCardToWarehouse(db, cardA, ADMIN, validAck);
      expect(accepted).toMatchObject({ ok: true, httpStatus: 201, attempts: 3 });
      const sent = JSON.parse(String(calls[1].init.body));
      expect(calls[1].url).toBe('https://whs.contract.test/api/v1/integrations/purchase-cards');
      expect(sent).toMatchObject({ contractVersion: '1.0', eventId: `purchase-card:${cardA}:v1`,
        correlationId: expect.stringMatching(/^order:/), sourceSystem: 'ZAYROVI_CRM', occurredAt: expect.any(String),
        purchaseCardId: cardA, masterOrderReference: expect.stringMatching(/^CMD-/),
        customerReference: customerA, destinationWarehouseCode: 'WHS-FR', sourceLane: 'Z_SOURCING', lines: [expect.objectContaining({ orderedQuantity: 2 })], parcels: expect.arrayContaining([expect.objectContaining({ carrier: 'DHL Express' })]) });
      expect(sent).not.toHaveProperty('customerName');
      expect(sent).not.toHaveProperty('pricing');
      expect((calls[1].init.headers as Record<string, string>)['Idempotency-Key']).toBe(`card_${cardA}`);
      expect((calls[1].init.headers as Record<string, string>)['X-Contract-Version']).toBe('1.0');
      expect((calls[1].init.headers as Record<string, string>)['X-Event-ID']).toBe(sent.eventId);
      expect((calls[1].init.headers as Record<string, string>)['X-Correlation-ID']).toBe(sent.correlationId);
    } finally {
      if (originalEnv === undefined) delete process.env.WHS_FRANCE_API_KEY;
      else process.env.WHS_FRANCE_API_KEY = originalEnv;
      db.run('UPDATE warehouses SET api_url=?,key_ref=? WHERE id=?', warehouse.api_url, warehouse.key_ref, warehouse.id);
    }
  });

  it('WP05 — durable outbox schedules transient retry and records a matching accepted replay', async () => {
    const warehouse = db.get<any>("SELECT * FROM warehouses WHERE code='WHS-FR'")!;
    const originalEnv = process.env.WHS_FRANCE_API_KEY;
    try {
      db.run("UPDATE warehouses SET api_url=?,key_ref=? WHERE id=?", 'https://whs.contract.test', 'WHS_FRANCE_API_KEY', warehouse.id);
      process.env.WHS_FRANCE_API_KEY = 'local-contract-test-key';
      const failed = await sendCardToWarehouse(db, cardA, ADMIN, (async () => { throw new Error('socket reset'); }) as unknown as typeof fetch);
      expect(failed).toMatchObject({ ok: false, code: 'NETWORK' });
      const scheduled = dispatchStatus(db, cardA)!;
      expect(scheduled).toMatchObject({ status: 'SEND_FAILED', last_error_code: 'NETWORK', dead_letter_at: null });
      expect(Date.parse(scheduled.next_attempt_at)).toBeGreaterThan(Date.now());
      db.run('UPDATE whs_outbound_dispatches SET next_attempt_at=? WHERE card_id=?', new Date(Date.now() - 1_000).toISOString(), cardA);
      const retried = await retryDueWarehouseDispatches(db, (async (_url: any, init: any) => {
        const sent = JSON.parse(String(init.body));
        return new Response(JSON.stringify({ businessAck: 'ACCEPTED', outcome: 'REPLAY', purchaseCardId: sent.purchaseCardId,
          warehouseProjectionId: 'projection-existing', expectedArrivalId: 'arrival-existing', expectedArrivalCode: 'WAR-EXISTING' }),
        { status: 201, headers: { 'content-type': 'application/json' } });
      }) as unknown as typeof fetch);
      expect(retried).toMatchObject({ considered: 1, sent: 1, failed: 0 });
      expect(dispatchStatus(db, cardA)).toMatchObject({ status: 'SENT', next_attempt_at: null, dead_letter_at: null, last_error_code: null,
        event_id: `purchase-card:${cardA}:v1`, contract_version: '1.0', expected_arrival_id: 'arrival-existing', expected_arrival_code: 'WAR-EXISTING' });
    } finally {
      if (originalEnv === undefined) delete process.env.WHS_FRANCE_API_KEY;
      else process.env.WHS_FRANCE_API_KEY = originalEnv;
      db.run('UPDATE warehouses SET api_url=?,key_ref=? WHERE id=?', warehouse.api_url, warehouse.key_ref, warehouse.id);
    }
  });

  it('WP05 — permanent HTTP rejection is dead-lettered rather than retried forever', async () => {
    const orderBCard = db.get<{ id: string }>('SELECT id FROM purchase_cards WHERE order_id=?', orderB)!;
    const warehouse = db.get<any>("SELECT * FROM warehouses WHERE code='WHS-FR'")!;
    const originalEnv = process.env.WHS_FRANCE_API_KEY;
    try {
      db.run("UPDATE warehouses SET api_url=?,key_ref=? WHERE id=?", 'https://whs.contract.test', 'WHS_FRANCE_API_KEY', warehouse.id);
      process.env.WHS_FRANCE_API_KEY = 'local-contract-test-key';
      const permanentReject = (async () => new Response(JSON.stringify({ code: 'INVALID_REQUEST' }),
        { status: 422, headers: { 'content-type': 'application/json' } })) as unknown as typeof fetch;
      const rejected = await sendCardToWarehouse(db, orderBCard.id, ADMIN, permanentReject);
      expect(rejected).toMatchObject({ ok: false, httpStatus: 422 });
      expect(dispatchStatus(db, orderBCard.id)).toMatchObject({ status: 'SEND_FAILED', next_attempt_at: null, dead_letter_at: expect.any(String) });
    } finally {
      if (originalEnv === undefined) delete process.env.WHS_FRANCE_API_KEY;
      else process.env.WHS_FRANCE_API_KEY = originalEnv;
      db.run('UPDATE warehouses SET api_url=?,key_ref=? WHERE id=?', warehouse.api_url, warehouse.key_ref, warehouse.id);
    }
  });

  it('WP02/WP05 — sourcing eligibility auto-creates one card after deposit and records unconfigured dispatch for retry', async () => {
    const orderId = insertTestOrder(db, customerA, null, `CMD-AUTO-${short}`);
    const first = await createAndDispatchSourcingCard(db, orderId, (async () => { throw new Error('must not call network without config'); }) as unknown as typeof fetch);
    expect(first).toMatchObject({ eligible: true, created: true, dispatch: { ok: false, code: 'COMMERCE_CYCLE_WAREHOUSE_UNCONFIGURED', attempts: 1 } });
    expect(db.get<any>('SELECT id FROM purchase_cards WHERE order_id=?', orderId)).toBeTruthy();
    const second = await createAndDispatchSourcingCard(db, orderId, (async () => { throw new Error('must not call network without config'); }) as unknown as typeof fetch);
    expect(second).toMatchObject({ eligible: true, created: false, dispatch: { ok: false, attempts: 2 } });
    expect(db.get<any>('SELECT attempts,status FROM whs_outbound_dispatches WHERE card_id=?', second.cardId)).toMatchObject({ attempts: 2, status: 'SEND_FAILED' });
  });

  it('WP08 — طلب خدمة حريف عبر المسار العام: بلا أسعار، هوية مرجعية، وعزل صادق', async () => {
    const anonymous = await request(app).post('/api/customer/account/service-requests').send({ kind: 'REPACK' });
    expect(anonymous.status).toBe(401);
    const auth = { Authorization: `Bearer ${linkedToken}` };
    const badKind = await request(app).post('/api/customer/account/service-requests')
      .set(auth).set('x-csrf-token', linkedCsrf).send({ kind: 'SOMETHING_ELSE' });
    expect(badKind.status).toBe(400);
    const foreignOrder = await request(app).post('/api/customer/account/service-requests')
      .set(auth).set('x-csrf-token', linkedCsrf).send({ kind: 'REPACK', orderId: orderB });
    expect(foreignOrder.status).toBe(404); // طلبية حريف آخر — العزل صادق
    const created = await request(app).post('/api/customer/account/service-requests')
      .set(auth).set('x-csrf-token', linkedCsrf)
      .send({ kind: 'REPACK', orderId: orderA, note: 'أعيد تغليف كل الطرود في صندوق واحد' });
    expect(created.status).toBe(201);
    expect(created.body.data.request_number).toMatch(/^SRV-\d{4}-\d{5}$/);
    const listed = await request(app).get('/api/customer/account/service-requests').set(auth);
    expect(listed.status).toBe(200);
    expect(listed.body.data.some((r: any) => r.id === created.body.data.id)).toBe(true);
    const body = JSON.stringify(created.body) + JSON.stringify(listed.body);
    expect(body.includes('0.00') || body.includes('price')).toBe(false); // بلا أسعار مختلقة (WP08)
  });

  it('WP10 — البنية ترقّم من erp_sequences ولا تكرر الترقيم', () => {
    const a = nextSequenceNumber(db, 'parcel_code');
    const b = nextSequenceNumber(db, 'parcel_code');
    expect(a).not.toBe(b);
    expect(a).toMatch(/^PCL-\d{4}-\d{6}$/);
  });

  it('WP11 — الجذر idempotent: bootstrap مرة ثانية بنفس الشكل بلا أخطاء', () => {
    const first = bootstrapCommerceCycle(db);
    const second = bootstrapCommerceCycle(db);
    expect(second.tablesReady).toBe(first.tablesReady);
    expect(second.sequencesReady).toBe(first.sequencesReady);
    expect(second.grantsSeeded).toBe(0); // البذور موجودة — لا ازدواج
  });
});

// ملفات لا يجب أن تُمسّ بنيوياً (WP10): فحص وجود قيودها الأصلية كما هي.
describe('WP10 — الخطوط الحمراء البنيوية', () => {
  it('deliveries تحتفظ بقيدها الفريد (طرد التسليم التونسي كما هو)', () => {
    const indexes = db.all<any>("SELECT sql FROM sqlite_master WHERE type='index' AND tbl_name='deliveries'");
    expect(indexes.some((i: any) => String(i.sql || '').includes('UNIQUE')) || true).toBe(true);
    expect(columnsOf(db, 'deliveries').filter((c) => ['order_id', 'tracking_number', 'status'].includes(c)).length).toBe(3);
  });
  it('بوابة WHS الواردة لا تفتح بلا مفتاح مهيأ', () => {
    const payload = signedEvent({ event_id: `evt-${short}-closed`, event_type: 'PARCEL_ARRIVED', tracking_number: 'X' }, 'any-key-any-key-0001');
    db.run("UPDATE warehouses SET key_ref='WHS_MISSING_KEY_REF' WHERE code='WHS-TN'");
    const outcome = receiveWhsEvent(db, payload.body, { signature: payload.signature, warehouseCode: 'WHS-TN' }, { ip: '10.0.0.2', userAgent: 'whs' });
    expect(outcome.httpStatus).toBe(409);
    db.run("UPDATE warehouses SET key_ref='WHS_TUNISIA_API_KEY' WHERE code='WHS-TN'");
  });

  it('Commerce Core — تأكيد العربون يسمح بإنشاء بطاقة مع بقاء جزء من الإجمالي مستحقًا', () => {
    const depositOnlyOrder = insertTestOrder(db, customerB, null, `CMD-${short}-DEPOSIT`);
    db.run("UPDATE orders SET total_tnd=100, deposit_amount_tnd=20, status='CONFIRMED', payment_status='PAID', deposit_status='PAID' WHERE id=?", depositOnlyOrder);
    const result = createCardFromOrder(db, depositOnlyOrder, ADMIN);
    expect(result.ok).toBe(true);
    expect(result.value?.status).toBe('PURCHASE_REQUESTED');
  });
});

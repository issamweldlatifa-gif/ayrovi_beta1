/**
 * ZAYROVI Commerce Cycle (WP01–WP11, أمر المالك 09/12/2026) — مفردات الدورة
 * الموحدة: من تأكيد طلب الحريف إلى شرائه من التاجر وصوله WHS France وتسليمه.
 *
 * الخطوط الحمراء (أمر المالك، حرفياً):
 *  • لا حذف ولا استبدال لأي نظام قائم — كل ما هنا جداول ومسارات إضافية؛
 *  • لا محرك دفع جديد: الدفع يبقى محرك التجارة المعتمد (checkout/payments)؛
 *  • لا محرك شراء منفصل عن Commerce Core: بطاقة الشراء هنا تربط `orders`
 *    الحقيقية بالتاجر والمستودع، ولا تعيد تسعيراً ولا حساباً؛
 *  • CRM الوسيط الوحيد: WHS لا يتصل بالتطبيق — بوابة الدخل الوحيدة هنا
 *    (`/api/v1/integrations/whs/events`) موقّعة HMAC ومتطلبية idempotency.
 *
 * مصدر الحقيقة الموحّد للتتبع = `order_parcels` (WP04) — جدول جديد متعدد الطرود.
 * `deliveries` (طرد التسليم التونسي، order_id UNIQUE) لا تُمسّ ولا تُقرأ هنا؛
 * `orders.tracking_code` العمود القديم لا يُكتب إطلاقاً — لا خلط تتبع مزدوج.
 */

/** مفتاح الوحدة في سجل ERP وفي `erp_role_permissions`. */
export const COMMERCE_CYCLE_MODULE_KEY = 'commerce-cycle';

export const COMMERCE_CYCLE_ACTIONS = ['read', 'create', 'update', 'write', 'approve'] as const;
export type CommerceCycleAction = (typeof COMMERCE_CYCLE_ACTIONS)[number];

export const COMMERCE_CYCLE_RESOURCES = ['purchase_card', 'purchase_card_line', 'parcel', 'warehouse', 'service_request', 'inbound_event'] as const;
export type CommerceCycleResource = (typeof COMMERCE_CYCLE_RESOURCES)[number];

/** دورة حياة بطاقة الشراء (WP03) — تتحدث طوال الدورة مع تاريخ كامل. */
export const CARD_STATUSES = [
  'QUOTED', 'PURCHASE_REQUESTED', 'PURCHASING', 'PURCHASED', 'MERCHANT_SHIPPED',
  'ARRIVED_WHS', 'RECEIVING', 'PARTIALLY_RECEIVED', 'RECEIVED',
  'READY_FOR_TUNIS', 'SHIPPED_TO_TUNIS', 'DELIVERED', 'EXCEPTION', 'CANCELLED',
] as const;
export type CardStatus = (typeof CARD_STATUSES)[number];

/**
 * انتقالات محراسة (نمط purchasing): المال والتسليم قرارات منفصلة — `write`
 * يستقبل الطرود، `approve` يقرر الشحن إلى تونس. أي انتقال خارج الخريطة يُرفض.
 */
export const CARD_TRANSITIONS: Record<CardStatus, readonly CardStatus[]> = {
  QUOTED: ['PURCHASE_REQUESTED', 'CANCELLED'],
  PURCHASE_REQUESTED: ['PURCHASING', 'CANCELLED'],
  PURCHASING: ['PURCHASED', 'EXCEPTION', 'CANCELLED'],
  PURCHASED: ['MERCHANT_SHIPPED', 'EXCEPTION', 'CANCELLED'],
  MERCHANT_SHIPPED: ['ARRIVED_WHS', 'EXCEPTION'],
  ARRIVED_WHS: ['RECEIVING', 'RECEIVED', 'EXCEPTION'], // استقبال قد يكتمل دون حدث بدء — WHS قد يرسل الاكتمال مباشرة
  RECEIVING: ['PARTIALLY_RECEIVED', 'RECEIVED', 'EXCEPTION'],
  PARTIALLY_RECEIVED: ['RECEIVING', 'RECEIVED', 'EXCEPTION'],
  RECEIVED: ['READY_FOR_TUNIS', 'EXCEPTION'],
  READY_FOR_TUNIS: ['SHIPPED_TO_TUNIS', 'EXCEPTION'],
  SHIPPED_TO_TUNIS: ['DELIVERED', 'EXCEPTION'],
  DELIVERED: [],
  EXCEPTION: ['PURCHASING', 'RECEIVING', 'READY_FOR_TUNIS', 'CANCELLED'],
  CANCELLED: [],
};

/** دورة حياة الطرد (WP04) — استقلالية كاملة عن حالة البطاقة والطلبية. */
export const PARCEL_STATUSES = [
  'PRE_REGISTERED', 'ANNOUNCED', 'IN_TRANSIT', 'ARRIVED_WHS', 'RECEIVING',
  'PARTIALLY_RECEIVED', 'RECEIVED', 'EXCEPTION', 'READY_FOR_SHIPPING',
  'SHIPPED_TO_TUNIS', 'DELIVERED', 'RETURNED', 'CANCELLED_PARCEL',
] as const;
export type ParcelStatus = (typeof PARCEL_STATUSES)[number];

export const PARCEL_TRANSITIONS: Record<ParcelStatus, readonly ParcelStatus[]> = {
  PRE_REGISTERED: ['ANNOUNCED', 'IN_TRANSIT', 'CANCELLED_PARCEL'],
  ANNOUNCED: ['IN_TRANSIT', 'ARRIVED_WHS', 'EXCEPTION', 'CANCELLED_PARCEL'],
  IN_TRANSIT: ['ARRIVED_WHS', 'EXCEPTION'],
  ARRIVED_WHS: ['RECEIVING', 'RECEIVED', 'EXCEPTION'], // استقبال قد يكتمل دون حدث بدء — WHS قد يرسل الاكتمال مباشرة
  RECEIVING: ['PARTIALLY_RECEIVED', 'RECEIVED', 'EXCEPTION'],
  PARTIALLY_RECEIVED: ['RECEIVING', 'RECEIVED', 'EXCEPTION'],
  RECEIVED: ['READY_FOR_SHIPPING', 'EXCEPTION'],
  EXCEPTION: ['RECEIVING', 'RECEIVED', 'READY_FOR_SHIPPING', 'RETURNED'],
  READY_FOR_SHIPPING: ['SHIPPED_TO_TUNIS', 'EXCEPTION'],
  SHIPPED_TO_TUNIS: ['DELIVERED', 'EXCEPTION'],
  DELIVERED: [],
  RETURNED: [],
  CANCELLED_PARCEL: [],
};

/** أحداث WHS الواردة (WP06) — القاموس المتفق عليه مع تطبيق WHS الواحد. */
export const WHS_EVENT_TYPES = [
  'PARCEL_ARRIVED', 'RECEIVING_STARTED', 'RECEIVING_PARTIAL', 'RECEIVING_COMPLETED',
  'ITEM_DAMAGED', 'ITEM_MISSING', 'ITEM_EXTRA', 'PARCEL_EXCEPTION',
] as const;
export type WhsEventType = (typeof WHS_EVENT_TYPES)[number];

/** حالات حدث الدخل — `UNMATCHED` حدث صادق: وصلنا، لا نعرف أي طرد، لا اختراع. */
export const INBOUND_EVENT_STATUSES = ['RECEIVED', 'PROCESSED', 'REJECTED', 'UNMATCHED', 'FAILED'] as const;
export type InboundEventStatus = (typeof INBOUND_EVENT_STATUSES)[number];

/** طلبات الحريف الإضافية (WP08) — بلا أسعار: لا قرار تجاري في الكود. */
export const SERVICE_REQUEST_KINDS = [
  'EXTRA_PHOTOS', 'PRODUCT_REVIEW', 'EXTRA_CHECK', 'RETURN_REQUEST', 'REPACK', 'CONSOLIDATION',
] as const;
export type ServiceRequestKind = (typeof SERVICE_REQUEST_KINDS)[number];

export const SERVICE_REQUEST_STATUSES = ['SUBMITTED', 'ACCEPTED', 'IN_PROGRESS', 'DONE', 'REJECTED'] as const;
export type ServiceRequestStatus = (typeof SERVICE_REQUEST_STATUSES)[number];

/** حالات المستودع (WP09) — WHS Core واحد، مستودعات مستقلة. */
export const WAREHOUSE_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type WarehouseStatus = (typeof WAREHOUSE_STATUSES)[number];

export const COMMERCE_CYCLE_ERRORS = {
  VALIDATION: 'COMMERCE_CYCLE_VALIDATION',
  NOT_FOUND: 'COMMERCE_CYCLE_NOT_FOUND',
  ORDER_NOT_FOUND: 'COMMERCE_CYCLE_ORDER_NOT_FOUND',
  CARD_NOT_FOUND: 'COMMERCE_CYCLE_CARD_NOT_FOUND',
  PARCEL_NOT_FOUND: 'COMMERCE_CYCLE_PARCEL_NOT_FOUND',
  WAREHOUSE_NOT_FOUND: 'COMMERCE_CYCLE_WAREHOUSE_NOT_FOUND',
  DUPLICATE_CARD: 'COMMERCE_CYCLE_CARD_DUPLICATE',
  DUPLICATE_PARCEL: 'COMMERCE_CYCLE_PARCEL_DUPLICATE',
  DUPLICATE_EVENT: 'COMMERCE_CYCLE_EVENT_DUPLICATE',
  INVALID_TRANSITION: 'COMMERCE_CYCLE_INVALID_TRANSITION',
  SIGNATURE_INVALID: 'COMMERCE_CYCLE_SIGNATURE_INVALID',
  WAREHOUSE_UNCONFIGURED: 'COMMERCE_CYCLE_WAREHOUSE_UNCONFIGURED',
  PERMISSION_DENIED: 'COMMERCE_CYCLE_PERMISSION_DENIED',
} as const;

/**
 * مفتاح حالة الحريف (WP07) — القاموس الذي يراه التطبيق. الخادم يرجّع المفتاح
 * والحقول الخام فقط؛ التسميات تعيش في i18n التطبيق (مصدر واحد لكل لغة).
 */
export function customerStatusKeyForParcel(parcelStatus: string): string {
  switch (parcelStatus) {
    case 'PRE_REGISTERED':
    case 'ANNOUNCED':
      return 'purchasePreparing';
    case 'IN_TRANSIT':
      return 'parcelInTransit';
    case 'ARRIVED_WHS':
      return 'arrivedFrance';
    case 'RECEIVING':
      return 'receiving';
    case 'PARTIALLY_RECEIVED':
      return 'partiallyReceived';
    case 'RECEIVED':
    case 'READY_FOR_SHIPPING':
      return 'receivedFrance';
    case 'EXCEPTION':
      return 'exception';
    case 'SHIPPED_TO_TUNIS':
      return 'shippedToTunis';
    case 'DELIVERED':
      return 'delivered';
    case 'RETURNED':
      return 'returned';
    default:
      return 'purchasePreparing';
  }
}

/** حالة الطلب الكلية كما يراها الحريف عندما لا توجد طرود بعد (مرحلة ما قبل الشحن). */
export function customerStatusKeyForCard(cardStatus: string): string {
  switch (cardStatus) {
    case 'QUOTED':
    case 'PURCHASE_REQUESTED':
      return 'purchasePreparing';
    case 'PURCHASING':
      return 'purchasing';
    case 'PURCHASED':
      return 'purchased';
    case 'MERCHANT_SHIPPED':
      return 'parcelInTransit';
    case 'ARRIVED_WHS':
    case 'RECEIVING':
      return 'arrivedFrance';
    case 'PARTIALLY_RECEIVED':
      return 'partiallyReceived';
    case 'RECEIVED':
    case 'READY_FOR_TUNIS':
      return 'receivedFrance';
    case 'SHIPPED_TO_TUNIS':
      return 'shippedToTunis';
    case 'DELIVERED':
      return 'delivered';
    case 'EXCEPTION':
      return 'exception';
    case 'CANCELLED':
      return 'cancelled';
    default:
      return 'purchasePreparing';
  }
}

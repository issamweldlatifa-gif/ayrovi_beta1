/**
 * ZAYROVI Commerce Cycle — تجربة الحريف (WP07).
 *
 * كل التحديثات تمر عبر CRM: الحريف يرى طروده وحالة طلبه من هذه الطبقة فقط —
 * لا اتصال مباشر بين تطبيق الحريف وWHS، ولا بيانات الفريق الداخلية (بطاقات
 * التاجر، التكلفة، الهويات الداخلية للطرد) تخرج إلى الحريف.
 *
 * العزل: الطرد يُرى عبر طلبية صاحبة الحساب نفسه فقط (orders.account_id) —
 * استقلالية كل طلب وكل طرد، ولا خلط بين حرفاء (WP02/WP04).
 */
import type { QatafoDatabase } from '../db/database';
import { customerStatusKeyForCard, customerStatusKeyForParcel } from './types';

export interface CustomerParcelView {
  id: string;
  parcelCode: string;
  orderId: string;
  orderNumber: string;
  statusKey: string;
  carrier: string;
  trackingNumber: string;
  trackingUrl: string;
  warehouseCode: string;
  shippedAt: string | null;
  arrivedAt: string | null;
  receivedAt: string | null;
  updatedAt: string;
}

export interface CustomerOrderView {
  id: string;
  orderNumber: string;
  orderStatus: string;
  statusKey: string;
  totalTnd: number;
  parcels: CustomerParcelView[];
}

/** «Mes colis en France» — كل طرود الحريف بصورة موحدة، مرتبة آخر تحديثاً. */
export function customerParcelsView(db: QatafoDatabase, accountId: string): CustomerOrderView[] {
  const orders = db.all<any>(`
    SELECT o.id, o.order_number, o.status, o.total_tnd
    FROM orders o
    WHERE o.account_id=? AND o.status != 'CANCELLED'
    ORDER BY o.created_at DESC LIMIT 100`, accountId);
  if (!orders.length) return [];
  const views: CustomerOrderView[] = [];
  for (const order of orders) {
    const parcels = db.all<any>(`
      SELECT p.id, p.parcel_code, p.carrier, p.tracking_number, p.tracking_url, p.status,
             p.shipped_at, p.arrived_at, p.received_at, p.updated_at, w.code warehouse_code
      FROM order_parcels p LEFT JOIN warehouses w ON w.id=p.warehouse_id
      WHERE p.order_id=? ORDER BY p.updated_at DESC, p.id DESC`, order.id);
    // الحدث الداخلية تُصدَر فقط حين تعني شيئاً للحريف — الرقم الخام صادق بلا علاج.
    const trackingVisible = (status: string) => !['PRE_REGISTERED'].includes(status);
    views.push({
      id: order.id,
      orderNumber: order.order_number,
      orderStatus: order.status,
      statusKey: customerStatusKeyForCard(String(order.status)) || 'purchasePreparing',
      totalTnd: Number(order.total_tnd) || 0,
      parcels: parcels.map((p) => ({
        id: String(p.id),
        parcelCode: String(p.parcel_code),
        orderId: order.id,
        orderNumber: order.order_number,
        statusKey: customerStatusKeyForParcel(String(p.status)),
        carrier: trackingVisible(String(p.status)) ? String(p.carrier || '') : '',
        trackingNumber: trackingVisible(String(p.status)) ? String(p.tracking_number || '') : '',
        trackingUrl: trackingVisible(String(p.status)) ? String(p.tracking_url || '') : '',
        warehouseCode: String(p.warehouse_code || ''),
        shippedAt: p.shipped_at ?? null,
        arrivedAt: p.arrived_at ?? null,
        receivedAt: p.received_at ?? null,
        updatedAt: String(p.updated_at || ''),
      })),
    });
  }
  return views;
}

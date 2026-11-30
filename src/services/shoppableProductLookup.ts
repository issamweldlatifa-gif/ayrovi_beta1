/** Existing read-only commercial projection shared by legacy and independent CMS.
 * No pricing computation, stock write, or alternative product store. */
import type { QatafoDatabase } from '../db/database';
import type { ProductSnapshot } from './shoppableContent';
export function catalogueProductSnapshot(db: QatafoDatabase, productId: string): ProductSnapshot | null {
  return db.get<any>('SELECT id,name,image,status,final_price,stock_status FROM products WHERE id=?', productId) ?? null;
}

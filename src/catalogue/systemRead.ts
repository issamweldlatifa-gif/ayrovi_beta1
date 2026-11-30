/** Read-only pilot port. Reuses existing definition reads; never bootstraps/seeds/prices/reserves. */
import type { QatafoDatabase } from '../db/database';
import { listProducts, getProduct } from './products';
import { listVariants } from './variants';
import { listMedia } from './media';
function projection(p: any) {
  return { id: p.id, code: p.product_code, name: p.name, status: p.status, visibility: p.visibility,
    brand: p.brand_name, category: p.category, image: p.image,
    price: { amount: p.final_price, source: 'existing-commerce-price-projection', editable: false },
    updatedAt: p.updated_at };
}
export function readSystemCatalogue(db: QatafoDatabase, input: Record<string, unknown>) {
  const page = input.page === undefined ? 1 : Number(input.page);
  if (!Number.isSafeInteger(page) || page < 1 || page > 100000 || input.search !== undefined && (typeof input.search !== 'string' || input.search.length > 200)) throw new Error('INVALID_CATALOGUE_QUERY');
  const result = listProducts(db, { page, pageSize: 30, search: input.search });
  return { items: result.data.map(projection), pagination: result.pagination, mode: 'read-only-comparison' };
}
export function readSystemCatalogueProduct(db: QatafoDatabase, id: string) {
  const p = getProduct(db, id); if (!p) return null;
  return { ...projection(p), variants: listVariants(db, id), media: listMedia(db, id) };
}

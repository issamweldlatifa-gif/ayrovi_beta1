import type { QatafoDatabase } from '../db/database';
import { createCardFromOrder, getCard } from './cards';
import { sendCardToWarehouse, type DispatchOutcome } from './whsDispatch';
import type { CommerceCycleActor } from './audit';

const SYSTEM_ACTOR: CommerceCycleActor = { id: 'SYSTEM_COMMERCE', name: 'Commerce Core' };
const SOURCING_PLATFORMS = new Set(['1688', 'Z-SOURCING', 'Z_SOURCING']);

/**
 * After confirmed deposit, create + dispatch a card only for an all-sourcing order.
 * Mixed/unknown execution lanes remain untouched until a deliberate line split exists.
 */
export async function createAndDispatchSourcingCard(
  db: QatafoDatabase,
  orderId: string,
  request: typeof fetch = fetch,
): Promise<{ eligible: boolean; cardId?: string; created?: boolean; dispatch?: DispatchOutcome }> {
  const items = db.all<{ source_platform: string }>(
    'SELECT source_platform FROM order_items WHERE order_id=? ORDER BY created_at,id', orderId,
  );
  if (items.length === 0 || !items.every((item) => SOURCING_PLATFORMS.has(String(item.source_platform || '').trim().toUpperCase()))) {
    return { eligible: false };
  }

  const existing = db.get<{ id: string }>('SELECT id FROM purchase_cards WHERE order_id=?', orderId);
  let cardId = existing?.id;
  let created = false;
  if (!cardId) {
    const result = createCardFromOrder(db, orderId, SYSTEM_ACTOR);
    if (!result.ok) return { eligible: true, created: false };
    cardId = String(result.value?.id || '');
    created = Boolean(cardId);
  }
  if (!cardId) return { eligible: true, created: false };
  // The persisted dispatch row is the retry handle; a failed network send does not undo payment/card creation.
  const dispatch = await sendCardToWarehouse(db, cardId, SYSTEM_ACTOR, request);
  return { eligible: true, cardId, created, dispatch };
}

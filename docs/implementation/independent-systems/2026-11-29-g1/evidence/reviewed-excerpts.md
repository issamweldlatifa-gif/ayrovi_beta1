## DEP01 src/catalogue/routes.ts
```text
69:   // gets the schema, the numbering rows and the permission seed, exactly once, and a
70:   // failure here must never take the back office down (the constructor already tried).
71:   let booted = false;
72:   router.use((req, _res, next) => {
73:     if (booted || req.path === '/health') return next();
74:     booted = true;
75:     try { bootstrapCatalogue(db); } catch { /* schema already ensured at boot */ }
76:     return next();
77:   });
78:   router.get('/health', (_req, res) => {
79:     const report = (() => { try { return bootstrapCatalogue(db); } catch (error: any) { return { error: String(error?.message || error) }; } })();
80:     res.json({ success: true, data: { module: 'catalog', ...report } });
81:   });
82: 
83:   const actorOf = (req: CatalogueRequest) => ({
84:     id: req.admin?.id ?? null,
85:     name: req.admin?.name ?? null,
86:     ipAddress: req.ip || null,
87:   });
88: 
89:   /** `approve` is a second, explicit permission: publishing is not the same act as editing. */
90:   const mayPublish = (req: CatalogueRequest) => {
91:     const role = req.admin?.role ?? null;
92:     return can(db, role, { module: 'catalog', action: 'approve', resourceType: 'product', employee: req.erpEmployee ?? null }).allowed;
93:   };
94: 
95:   // ---------- Products ----------
96:   router.get('/products', ...requireCatalogue(db, 'read', 'product'), (req, res) => {
97:     const data = listProducts(db, {
98:       search: req.query.search, status: req.query.status, brandId: req.query.brand_id,
99:       categoryId: req.query.category_id, includeArchived: req.query.include_archived,
100:       page: req.query.page, pageSize: req.query.page_size,
101:     });
102:     res.json({ success: true, ...data });
103:   });
104: 
105:   router.get('/products/:id', ...requireCatalogue(db, 'read', 'product'), (req, res) => {
106:     const product = getProduct(db, req.params.id);
107:     if (!product) return answer(res, { ok: false, code: CATALOGUE_ERRORS.PRODUCT_NOT_FOUND, message: 'Produit introuvable.' });
```

## DEP02 src/catalogue/routes.ts
```text
69:   // gets the schema, the numbering rows and the permission seed, exactly once, and a
70:   // failure here must never take the back office down (the constructor already tried).
71:   let booted = false;
72:   router.use((req, _res, next) => {
73:     if (booted || req.path === '/health') return next();
74:     booted = true;
75:     try { bootstrapCatalogue(db); } catch { /* schema already ensured at boot */ }
76:     return next();
77:   });
78:   router.get('/health', (_req, res) => {
79:     const report = (() => { try { return bootstrapCatalogue(db); } catch (error: any) { return { error: String(error?.message || error) }; } })();
80:     res.json({ success: true, data: { module: 'catalog', ...report } });
81:   });
82: 
```

## DEP03 src/catalogue/products.ts
```text
1: /**
2:  * ZAYROVI Catalogue (P2.1) — the canonical product service.
3:  *
4:  * `products` stays the product identity: it is the table the storefront (`GET
5:  * /api/public/products`), the cart, `order_items.product_id`, `promotion_products`,
6:  * `product_arrivals`, the magazine context and the AIyrovix search already read. This
7:  * service does not create a second product table; it writes the same rows through
8:  * validated, audited, permission-checked code paths and owns the fields that were
9:  * missing (code, slug, category link, attribution).
10:  *
11:  * Two legacy columns are deliberately kept in sync — `category` (free text) and
12:  * `brand_name` (denormalised) — because consumers still filter/display on them. The
13:  * canonical link is `category_id`/`brand_id`; the text columns are mirrors, never the
14:  * other way round. That is a transitional bridge, and it is named as such in the report.
15:  *
16:  * Prices are NOT computed here: `original_price`/`currency` are stored as entered and the
17:  * pricing engine keeps producing `converted_price`/`customs_fee`/`final_price`, so the
18:  * checkout total cannot drift by having two authorities.
19:  */
20: import { randomUUID } from 'node:crypto';
21: import type { QatafoDatabase } from '../db/database';
22: import { nextSequenceNumber } from '../erp-core/sequences';
23: import {
24:   propagate, type Check,allowedStatuses, asObject, boolFlag, explicitSlug, isIdentifier, malformedId, mediaUrlOf,
25:   moneyOf, optionalText, requiredText, resolveSlug, slugify, statusOf, wholeNumber, fail,
26: } from './validation';
27: import { CATALOGUE_ERRORS, PRODUCT_STATUSES, type CatalogueProductInput, type CatalogueProductRow, type FicheLabels } from './types';
28: import { auditCatalogue, type CatalogueActor } from './audit';
29: import { applyAttributes, validateAttributes } from './attributes';
30: 
31: const PRODUCT_SELECT = `
32:   SELECT p.id, p.name, p.slug, p.product_code, p.description, p.image, p.additional_images,
33:          p.brand_id, p.brand_name, p.category, p.category_id, p.status, p.product_type,
34:          p.source_url, p.source_platform, p.original_price, p.currency, p.final_price, p.compare_at_price,
35:          p.stock_status, p.express_available, p.created_at, p.updated_at, p.created_by, p.updated_by, p.visibility,
36:          p.fiche_labels
37:     FROM products p`;
38: 
39: /**
40:  * Libellés de la fiche : lecture TOLÉRANTE d'une colonne JSON.
41:  *
42:  * Une colonne abîmée ou une valeur trop longue ne casse pas la fiche : on garde
```

## DEP04 src/catalogue/publicSearch.ts
```text
29: // A tracked row must match an active variant when the product has active variants.
30: // This is a discovery filter, not the decision to let an untracked item be ordered.
31: const confirmedStock = `UPPER(TRIM(COALESCE(p.stock_status,''))) NOT IN ('OUT_OF_STOCK','SOLDOUT','SOLD_OUT')
32:   AND p.final_price>0 AND (
33:     (NOT EXISTS(SELECT 1 FROM catalogue_variants v WHERE v.product_id=p.id AND v.status='ACTIVE')
34:       AND EXISTS(SELECT 1 FROM inventory_stock_items s WHERE s.product_id=p.id AND s.status='ACTIVE' AND s.variant_id IS NULL AND s.quantity>0))
35:     OR EXISTS(SELECT 1 FROM catalogue_variants v WHERE v.product_id=p.id AND v.status='ACTIVE' AND ${variantStock})
36:   )`;
37: 
38: /** Only reports the public search flag; it does not expose inventory counts to catalogue readers. */
39: export function publicCatalogStockConfirmed(db: Reader, id: string): boolean {
40:   return Boolean(db.get(`SELECT 1 FROM products p WHERE p.id=? AND ${published} AND ${confirmedStock}`, id));
41: }
42: 
43: /** Facets use the matching published catalogue, never just the products on page one. */
44: export function readCatalogSearch(db: Reader, input: Search) {
45:   const base = [published];
46:   const baseParams: unknown[] = [];
47:   if (input.arrivalId) {
48:     base.push('EXISTS(SELECT 1 FROM product_arrivals a WHERE a.product_id=p.id AND a.arrival_id=?)');
49:     baseParams.push(input.arrivalId);
50:   }
51:   const terms = foldCatalogSearch(input.q).split(/\s+/).filter(Boolean);
52:   for (const term of terms) {
53:     base.push(`instr(catalog_search_fold(p.name || ' ' || COALESCE(b.name,p.brand_name,'') || ' ' || COALESCE(c.name,p.category,'')),?)>0`);
54:     baseParams.push(term);
55:   }
56:   const where = [...base], params = [...baseParams];
57:   if (input.categoryId) { where.push('c.id=?'); params.push(input.categoryId); }
58:   if (input.brandId) { where.push('b.id=?'); params.push(input.brandId); }
59:   if (input.size) {
60:     where.push(`EXISTS(SELECT 1 FROM catalogue_variants v WHERE v.product_id=p.id AND v.status='ACTIVE' AND trim(v.size)=? COLLATE NOCASE${input.available ? ` AND ${variantStock}` : ''})`);
61:     params.push(input.size);
62:   }
63:   if (input.min !== undefined || input.max !== undefined) where.push('p.final_price>0');
64:   if (input.min !== undefined) { where.push('p.final_price>=?'); params.push(input.min); }
```

## DEP05 src/catalogue/localSale.ts
```text
81: export function reserveCatalogueSale(
82:   db: QatafoDatabase,
83:   item: {
84:     id?: string;
85:     externalId?: string | null;
86:     requestedSize?: string;
87:     requestedColor?: string;
88:     quantity: number;
89:   },
90:   orderId: string
91: ) {
92:   const id = catalogId(item.externalId);
93:   if (!id) return;
94:   const sale = inspectCatalogueSale(
95:     db,
96:     id,
97:     item.requestedSize,
98:     item.requestedColor,
99:     item.quantity
100:   );
101:   let remaining = item.quantity;
102:   for (const stock of sale.stocks) {
103:     const quantity = Math.min(remaining, stock.quantity);
104:     if (!quantity) continue;
105:     const result = recordMovement(db, {
106:       itemId: stock.id,
107:       location: stock.location,
108:       direction: 'OUT',
109:       quantity,
110:       reason: 'OTHER',
111:       note: 'Réservation de commande en attente de paiement',
112:       referenceType: 'ORDER_RESERVATION',
113:       referenceId: orderId,
114:       idempotencyKey: `reserve:${orderId}:${item.id || id}:${stock.id}`,
115:       actor: { id: null, name: 'Commande catalogue' },
116:     });
117:     if (!result.ok)
118:       throw new CatalogueSaleError(
119:         'INSUFFICIENT_STOCK',
120:         'Stock modifié ; réessayez votre commande.'
121:       );
122:     remaining -= quantity;
123:     if (!remaining) break;
124:   }
125:   syncStockStatus(db, id);
126: }
127: 
128: /** Cancelling an order returns only its own recorded reservations, once. */
129: export function releaseCatalogueReservations(
130:   db: QatafoDatabase,
131:   orderId: string
132: ) {
133:   const movements = db.all<any>(
134:     "SELECT * FROM inventory_stock_movements WHERE reference_type='ORDER_RESERVATION' AND reference_id=? AND direction='OUT'",
135:     orderId
136:   );
137:   for (const move of movements) {
138:     const result = recordMovement(db, {
139:       itemId: move.item_id,
140:       location: move.location,
141:       direction: 'IN',
142:       quantity: move.quantity,
143:       reason: 'RETURN',
144:       note: 'Libération de la réservation après annulation',
145:       referenceType: 'ORDER_CANCELLATION',
146:       referenceId: orderId,
147:       idempotencyKey: `release:${move.id}`,
148:       actor: { id: null, name: 'Annulation de commande' },
149:     });
150:     if (!result.ok) throw new Error('CATALOGUE_RESERVATION_RELEASE_FAILED');
151:     syncStockStatus(db, move.product_id);
152:   }
153: }
154: function syncStockStatus(db: QatafoDatabase, id: string) {
155:   const total = db.get<any>(
156:     "SELECT SUM(quantity) total FROM inventory_stock_items WHERE product_id=? AND status='ACTIVE'",
157:     id
158:   )?.total;
159:   if (total !== null && total !== undefined)
160:     db.run(
161:       'UPDATE products SET stock_status=? WHERE id=?',
162:       total > 0 ? 'AVAILABLE' : 'OUT_OF_STOCK',
163:       id
164:     );
165: }
```

## DEP06 src/purchasing/receipts.ts
```text
290:  * mouvement `OUT` (raison `DAMAGE`) pour une ligne marquée endommagée. La ligne de stock est ouverte
291:  * à zéro par `createStockItem` si elle n'existe pas encore — c'est le stock qui décide d'ouvrir une
292:  * ligne, jamais ce module qui écrit une quantité.
293:  */
294: export function postReceipt(db: QatafoDatabase, id: string, actor: PurchasingActor, req?: any): Result<Record<string, any>> {
295:   const current = db.get<Record<string, any>>('SELECT * FROM goods_receipts WHERE id=?', String(id ?? '').trim());
296:   if (!current) return { ok: false, code: PURCHASING_ERRORS.RECEIPT_NOT_FOUND, message: 'Réception introuvable.' };
297:   if (current.status === 'POSTED') return { ok: false, code: PURCHASING_ERRORS.IMMUTABLE, message: RECEIPT_IMMUTABLE_MESSAGE };
298:   if (current.status !== 'DRAFT') {
299:     return { ok: false, code: PURCHASING_ERRORS.CONFLICT, message: `Une réception ${String(current.status)} n’est pas affichable : recréez un bon en brouillon.` };
300:   }
301:   const order = db.get<Record<string, any>>('SELECT * FROM purchase_orders WHERE id=?', current.purchase_order_id);
302:   if (!order) return { ok: false, code: PURCHASING_ERRORS.ORDER_NOT_FOUND, message: 'La commande liée de la réception a disparu : anomalie à corriger en base, pas en écrasant le bon.' };
303:   if (order.status !== 'APPROVED' && order.status !== 'PARTIALLY_RECEIVED') {
304:     return { ok: false, code: PURCHASING_ERRORS.NOT_APPROVED, message: `Affichage refusé : la commande est ${String(order.status)}.` };
305:   }
306:   const lines = db.all<Record<string, any>>('SELECT * FROM goods_receipt_lines WHERE receipt_id=? ORDER BY created_at ASC, rowid ASC', current.id);
307:   if (!lines.length) return { ok: false, code: PURCHASING_ERRORS.EMPTY_LINES, message: 'Bon sans ligne : il n’y a rien à afficher en stock.' };
308:   // Re-validation à l'affichage : un autre bon a pu être posté entre le brouillon et maintenant.
309:   const linesCheck = parseReceiptLines(db, order.id, lines.map((line) => ({
310:     purchase_order_line_id: line.purchase_order_line_id, quantity: line.quantity,
311:     quality: line.quality, quality_note: line.quality_note,
312:   })), current.id);
313:   if (!linesCheck.ok) return propagate<Record<string, any>>(linesCheck);
314:   const prepared = linesCheck.value as ReceiptLineInput[];
315: 
316:   const context = purchasingContext(db, req);
317:   const inventoryActor = { id: actor.id ?? null, name: actor.name ?? null, ipAddress: actor.ipAddress ?? null };
318:   const now = new Date().toISOString();
319:   const movementIds: string[] = [];
320:   let postedUnits = 0;
321:   let orderComplete = false;
322:   try {
323:     withSavepoint(db, 'rcpt_post', () => {
324:       for (const line of prepared) {
325:         const movementBase = {
326:           actor: inventoryActor, employeeId: null as string | null, context,
327:           productId: line.product_id, variantId: line.variant_id, location: String(current.location || 'MAIN').toUpperCase(),
328:           referenceType: 'goods_receipt', referenceId: current.id,
329:           idempotencyKey: `rcpt:${current.id}:${line.purchase_order_line_id}:${line.quality}`,
330:         };
331:         if (line.quality === 'REJECTED') {
332:           // Refusé au quai : rien n'entre, donc rien n'est mouvementé. La ligne reste à re-réceptionner.
333:           continue;
334:         }
335:         // Le stock ne s'ouvre pas tout seul, et surtout on ne sonde pas `recordMovement` avec une
336:         // quantité de test : un mouvement de 0 encrasserait le journal append-only. On LIT la ligne
337:         // (lire le stock est permis), et si elle manque c'est le module Stock qui l'ouvre, à zéro.
338:         const item = db.get<{ id: string }>(
339:           `SELECT id FROM inventory_stock_items WHERE product_id=? AND COALESCE(variant_id,'')=? AND location=?`,
340:           line.product_id, line.variant_id ?? '', movementBase.location);
341:         if (!item) {
342:           const opened = createStockItem(db, {
343:             productId: line.product_id, variantId: line.variant_id, location: movementBase.location,
344:             quantity: 0, reorderPoint: 0, actor: inventoryActor, context,
345:           });
346:           if (!opened.ok && opened.code !== 'INVENTORY_DUPLICATE_ITEM') {
347:             throw new ReceiptAbort(PURCHASING_ERRORS.CONFLICT, `Ligne de stock non ouverte pour le produit ${line.product_id} : ${opened.message ?? 'refus du module Stock'}`);
348:           }
349:         }
350:         const moved = recordMovement(db, {
351:           ...movementBase, direction: 'IN', quantity: line.quantity, reason: 'RECEPTION',
352:           note: `Réception ${String(current.receipt_number)} sur commande ${String(order.po_number)}`,
353:         });
354:         if (!moved.ok) throw new ReceiptAbort(moved.code ?? PURCHASING_ERRORS.CONFLICT, moved.message ?? 'Mouvement d’entrée refusé.');
355:         movementIds.push(String(moved.value?.id ?? ''));
356:         postedUnits += line.quantity;
357:         if (line.quality === 'DAMAGED') {
358:           const out = recordMovement(db, {
359:             ...movementBase, idempotencyKey: `${movementBase.idempotencyKey}:out`, direction: 'OUT', quantity: line.quantity,
360:             reason: 'DAMAGE', note: `Endommagé à la réception ${String(current.receipt_number)} — sorti du stock disponible`,
361:           });
362:           if (!out.ok) throw new ReceiptAbort(out.code ?? PURCHASING_ERRORS.CONFLICT, out.message ?? 'Sortie du dommage refusée.');
363:           movementIds.push(String(out.value?.id ?? ''));
364:         }
365:       }
366:       const remaining = db.all<{ id: string; quantity_ordered: number; received: number }>(`
367:         SELECT l.id, l.quantity_ordered,
368:                (SELECT COALESCE(SUM(rl.quantity), 0) FROM goods_receipt_lines rl
369:                   JOIN goods_receipts r ON r.id = rl.receipt_id AND r.status = 'POSTED'
370:                  WHERE rl.purchase_order_line_id = l.id AND rl.quality IN ('GOOD','DAMAGED')) AS received
371:         FROM purchase_order_lines l WHERE l.purchase_order_id = ?`, order.id);
372:       orderComplete = remaining.every((row) => Number(row.received) >= Number(row.quantity_ordered));
373:       db.run('UPDATE purchase_orders SET status=?, updated_at=?, updated_by=? WHERE id=?',
374:         orderComplete ? 'RECEIVED' : 'PARTIALLY_RECEIVED', now, actor.id, order.id);
375:       db.run('UPDATE goods_receipts SET status=?, posted_at=?, posted_by=?, updated_at=?, updated_by=? WHERE id=?',
376:         'POSTED', now, actor.id, now, actor.id, current.id);
377:     });
378:   } catch (error) {
379:     if (error instanceof ReceiptAbort) return { ok: false, code: error.code, message: error.message };
380:     throw error;
381:   }
382:   auditPurchasingTransition(db, {
383:     actor, transition: 'POST', resourceType: 'goods_receipt', resourceId: current.id,
384:     before: { status: current.status },
385:     after: { status: 'POSTED', units: postedUnits, movements: movementIds.length, order_status: orderComplete ? 'RECEIVED' : 'PARTIALLY_RECEIVED' },
```

## DEP07 src/erp-core/permissions.ts
```text
190:   db: QatafoDatabase,
191:   legacyRole: AdminRole | string | null | undefined,
192:   check: PermissionCheckInput,
193: ): PermissionDecision {
194:   const mapped = legacyRole ? LEGACY_PERMISSION_MAP[`${check.module === 'core' ? 'dashboard:read' : `${check.module}:${check.action}`}`] : null;
195:   const legacyPermission = `${check.module}:${check.action}` as AdminPermission;
196:   const legacyAllowed = Boolean(legacyRole) && hasPermission(legacyRole as AdminRole, legacyPermission);
197:   if (legacyAllowed) return { allowed: true, reason: 'legacy-role', scope: 'all', grantId: null };
198:   // The legacy model already treats SUPER_ADMIN as all-powerful (there is no row
199:   // that can revoke it); mirror that so no back-office action is ever denied to it.
200:   if (legacyRole === 'SUPER_ADMIN') return { allowed: true, reason: 'erp-grant', scope: 'all', grantId: null };
201:   // Canonical naming: a legacy string may be addressed by its ERP equivalent
202:   // (`content:read` == `cms:read`), so a role never gains or loses access by spelling.
203:   const canonical = CANONICAL_LEGACY[`${check.module}:${check.action}`];
204:   if (legacyRole && canonical && hasPermission(legacyRole as AdminRole, canonical as AdminPermission)) {
205:     return { allowed: true, reason: 'legacy-role', scope: 'all', grantId: null };
206:   }
207:   // Some legacy strings are module-prefixed differently (e.g. cms:write) — accept the
208:   // explicitly mapped equivalent so a role never gains or loses access by naming.
209:   if (legacyRole && mapped && hasPermission(legacyRole as AdminRole, `${mapped.module}:${mapped.action}` as AdminPermission)) {
210:     return { allowed: true, reason: 'legacy-role', scope: 'all', grantId: null };
211:   }
212:   if (!legacyRole) return { allowed: false, reason: 'no-grant', scope: 'all', grantId: null };
213:   const candidates = db.all<any>(
214:     `SELECT * FROM erp_role_permissions WHERE role=? AND module_key IN (?, 'system') AND action IN (?, 'manage') AND granted=1
215:      ORDER BY CASE resource_type WHEN '*' THEN 2 ELSE 1 END`, String(legacyRole), String(check.module), String(check.action));
216:   for (const row of candidates) {
217:     const resourceMatches = !row.resource_type || row.resource_type === '*'
218:       || !check.resourceType || String(row.resource_type) === String(check.resourceType);
219:     if (!resourceMatches) continue;
220:     const decision: PermissionDecision = {
221:       allowed: row.granted === 1 && scopeSatisfies(String(row.scope), row, check),
222:       reason: row.granted === 1 ? (row.origin === 'SEED' ? 'erp-grant' : 'erp-grant') : 'denied-by-row',
223:       scope: String(row.scope), grantId: String(row.id),
224:     };
225:     if (!decision.allowed && row.granted === 0) return { allowed: false, reason: 'denied-by-row', scope: decision.scope, grantId: decision.grantId };
226:     if (decision.allowed) return decision;
227:   }
228:   return { allowed: false, reason: 'no-grant', scope: 'all', grantId: null };
229: }
230: 
231: export interface EffectivePermission {
232:   legacy: string;
233:   allowed: boolean;
234:   module: string;
235:   action: string;
```

## DEP08 src/admin/auth.ts
```text
8: const COOKIE_NAME = 'zayrovi_admin_session';
9: const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
10: 
11: export interface AdminIdentity {
12:   id: string;
13:   email: string;
14:   name: string;
15:   role: AdminRole;
16:   permissions: AdminPermission[];
17:   csrfToken: string;
18:   mfaVerified: boolean;
19: }
20: 
21: function hashToken(token: string): string {
22:   return createHash('sha256').update(token).digest('hex');
23: }
24: 
25: export function hashPassword(password: string): string {
26:   if (typeof password !== 'string' || password.length < 12 || password.length > 1024) {
27:     throw new Error('Password must contain between 12 and 1024 characters');
28:   }
29:   const salt = randomBytes(16).toString('hex');
30:   const hash = scryptSync(password, salt, 64).toString('hex');
31:   return `scrypt$${salt}$${hash}`;
32: }
33: 
34: export function verifyPassword(password: string, encoded: string): boolean {
35:   if (typeof password !== 'string' || password.length > 1024 || typeof encoded !== 'string' || encoded.length > 180) return false;
36:   const [scheme, salt, storedHex, extra] = encoded.split('$');
37:   if (extra !== undefined || scheme !== 'scrypt' || !/^[0-9a-f]{32}$/i.test(salt || '') || !/^[0-9a-f]{128}$/i.test(storedHex || '')) return false;
38:   const candidate = scryptSync(password, salt, 64);
39:   const stored = Buffer.from(storedHex, 'hex');
40:   return candidate.length === stored.length && timingSafeEqual(candidate, stored);
41: }
42: 
43: function parseCookie(header: string | undefined, name: string): string {
44:   if (!header) return '';
45:   for (const item of header.split(';')) {
46:     const [key, ...value] = item.trim().split('=');
47:     if (key === name) {
48:       try { return decodeURIComponent(value.join('=')); } catch { return ''; }
49:     }
50:   }
51:   return '';
52: }
53: 
54: function cookieValue(token: string, maxAgeSeconds: number): string {
55:   const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
56:   return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSeconds}${secure}`;
57: }
58: 
```

## DEP09 src/documents/fileAccess.ts
```text
1: /**
2:  * ZAYROVI ERP Core — File access (P0 security).
3:  *
4:  * Documents are read from disk only through this helper. It is deliberately
5:  * small and boring: the authorization decision belongs to the route, this file
6:  * only guarantees that (a) the path came from the database and not from the
7:  * client, (b) it sits inside an allowed private root, (c) every read — granted
8:  * or refused — lands in the single audit system as ACCESS / ACCESS_DENIED.
9:  */
10: import fs from 'node:fs';
11: import path from 'node:path';
12: import type { Request, Response } from 'express';
13: import type { QatafoDatabase } from '../db/database';
14: import { writeAuditEvent } from '../erp-core/audit';
15: import { resolvePrivateFile } from '../erp-core/storage';
16: 
17: export interface ServeDocumentInput {
18:   /** Absolute path exactly as stored in the database row. */
19:   filePath: unknown;
20:   allowedRoots: string[];
21:   module: string;
22:   resourceType: string;
23:   resourceId: string | null;
24:   contentType?: string | null;
25:   /** Suggested download name; sanitized, never taken from user input verbatim. */
26:   filename?: string | null;
27: }
28: 
29: export interface ServeDocumentResult {
30:   served: boolean;
31:   status: number;
32:   code: string;
33:   message: string;
34: }
35: 
36: /** Streams a private document, or returns the refusal the caller should answer with. */
37: export function servePrivateDocument(
38:   db: QatafoDatabase,
39:   req: Request,
40:   res: Response,
41:   input: ServeDocumentInput,
42: ): ServeDocumentResult {
43:   const actor = (req as Request & { admin?: { id?: string; name?: string } }).admin;
44:   const customer = (req as Request & { customer?: { id?: string; email?: string } }).customer;
45:   const actorName = actor?.name || customer?.email || 'Client';
46:   const auditWrite = (action: 'DOWNLOAD' | 'ACCESS_DENIED', detail: Record<string, unknown>) => {
47:     try {
48:       writeAuditEvent(db, {
49:         actor: { id: actor?.id ?? customer?.id ?? null, name: actorName, ipAddress: req.ip || null },
50:         action, module: input.module, resource: { type: input.resourceType, id: input.resourceId },
51:         newValues: detail,
52:         context: {
53:           requestId: (req as Request & { requestId?: string }).requestId ?? null,
54:           sessionId: (actor?.id ?? customer?.id) ? String(actor?.id ?? customer?.id).slice(0, 80) : null,
55:           userAgent: (String(req.headers['user-agent'] || '').slice(0, 300) || null),
56:         },
57:       });
58:     } catch { /* an audit failure must never turn into a file leak or a 500 */ }
59:   };
60: 
61:   const resolved = resolvePrivateFile(input.filePath, input.allowedRoots);
62:   if (!resolved.ok) {
63:     const code = resolved.code === 'OUTSIDE_ALLOWED_ROOT' ? 'OUTSIDE_ALLOWED_ROOT' : 'NOT_FOUND';
64:     auditWrite('ACCESS_DENIED', { reason: code, message: resolved.message, resourceType: input.resourceType });
65:     return {
66:       served: false,
67:       status: code === 'OUTSIDE_ALLOWED_ROOT' ? 403 : 404,
68:       code: code === 'OUTSIDE_ALLOWED_ROOT' ? 'DOCUMENT_PATH_NOT_ALLOWED' : 'DOCUMENT_NOT_FOUND',
69:       message: resolved.message,
70:     };
71:   }
72: 
73:   res.setHeader('Content-Type', String(input.contentType || 'application/octet-stream'));
74:   res.setHeader('Cache-Control', 'private, no-store');
75:   res.setHeader('X-Content-Type-Options', 'nosniff');
76:   if (input.filename) {
77:     const safe = String(input.filename).replace(/[^\w.-]/g, '').slice(0, 120) || 'document';
78:     res.setHeader('Content-Disposition', `attachment; filename="${safe}"`);
79:   } else {
80:     // Inline rendering for images (payment proofs) keeps the current admin UX.
81:     res.setHeader('Content-Disposition', 'inline');
82:   }
83:   fs.createReadStream(String(resolved.absolutePath)).pipe(res);
84:   auditWrite('DOWNLOAD', { sizeBytes: resolved.sizeBytes });
85:   return { served: true, status: 200, code: 'SERVED', message: '' };
86: }
87: 
88: /** True when the absolute path is inside `root` (used by legacy guards). */
89: export function isInsideRoot(absolutePath: string, root: string): boolean {
90:   if (!absolutePath || !root) return false;
91:   return path.resolve(absolutePath).startsWith(path.resolve(root) + path.sep);
92: }
```

## DEP10 src/catalogue/publicProducts.ts
```text
1: /** Storefront read boundary. Prices and public response mapping remain with their existing owners. */
2: import type { QatafoDatabase } from '../db/database';
3: type ProductReader = Pick<QatafoDatabase, 'all'>;
4: export interface PublicProductRow {
5:   id: string;
6:   updated_at: string;
7:   arrival_ids: string | null;
8:   [column: string]: unknown;
9: }
10: export interface PublicProductRead {
11:   /** Home historically includes active CONTENT products; catalog does not. Preserve that distinction. */
12:   scope: 'catalog' | 'home';
13:   limit: number;
14:   arrivalId?: string;
15: }
16: export function publicProductQuery(options: PublicProductRead): { sql: string; params: unknown[] } {
17:   if (options.scope !== 'catalog' && options.scope !== 'home') throw new RangeError('Invalid product read scope');
18:   if (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > 50) throw new RangeError('Invalid product read limit');
19:   const params: unknown[] = [];
20:   const visibility = options.scope === 'catalog' ? " AND p.visibility='CATALOG'" : '';
21:   const arrival = options.arrivalId
22:     ? ' AND EXISTS (SELECT 1 FROM product_arrivals f WHERE f.product_id=p.id AND f.arrival_id=?)' : '';
23:   if (options.arrivalId) params.push(options.arrivalId);
24:   params.push(options.limit);
25:   // Indexed ordering selects the page, with arrival aggregation only for returned rows.
26:   // id ASC makes the old GROUP BY's observed tie order explicit and stable.
27:   return { sql: `SELECT p.*,
28:     (SELECT GROUP_CONCAT(pa.arrival_id) FROM product_arrivals pa WHERE pa.product_id=p.id) AS arrival_ids
29:     FROM products p WHERE p.status='ACTIVE'${visibility}${arrival}
30:     ORDER BY p.updated_at DESC,p.id ASC LIMIT ?`, params };
31: }
32: export function readPublicProducts(db: ProductReader, options: PublicProductRead): PublicProductRow[] {
33:   const { sql, params } = publicProductQuery(options);
34:   return db.all<PublicProductRow>(sql, ...params);
35: }
```

## DEP11 src/server.ts
```text
377: // Tests must always be hermetic: never let a local .env DATABASE_PATH hijack the test run.
378: const databasePath = process.env.NODE_ENV === 'test' ? ':memory:' : (process.env.DATABASE_PATH || undefined);
379: const db = new ZayroviDatabase(databasePath);
380: try {
381:   ensureOpsMetricsSchema({ exec: (sql: string) => db.runSchema(sql) });
382:   opsMetrics.attachStore(db);
383: } catch (error: any) { console.warn('[ops-metrics] historique horaire désactivé:', error?.message || 'unknown'); }
384: // Rôle du processus : `ZAYROVI_BACKGROUND_JOBS=off` = instance web pure (préparation
385: // multi-instances, voir docs/ZAYROVI_ARCHITECTURE_SCALABLE_AR_2026-11-12.md §6).
386: const runBackgroundJobs = backgroundJobsEnabled();
387: if (!runBackgroundJobs) console.log('[jobs] ZAYROVI_BACKGROUND_JOBS=off — tâches planifiées confiées à une autre instance.');
388: try { pruneCanonicalLensCache(db); } catch (error: any) { console.warn('[Lens cache] startup prune failed:', error?.message || 'unknown'); }
389: /*
390:  * Répartiteur de notifications push.
391:  *
392:  * Pourquoi une tâche de fond plutôt qu'un envoi dans la requête : une commande
393:  * confirmée ne doit pas attendre — ni dépendre — d'un appel à Google. On
394:  * balaie la table toutes les vingt secondes ; toute notification écrite finit
395:  * par partir, quel que soit le chemin qui l'a écrite.
396:  *
397:  * Désactivé silencieusement tant que Firebase n'est pas configuré : un
398:  * répartiteur qui tourne à vide n'apprend rien à personne.
399:  */
400: const pushDispatcher = setInterval(() => {
401:   if (!runBackgroundJobs || !pushConfigured()) return;
402:   void dispatchPushNotifications(db).catch((error: any) => {
403:     console.warn('[Push] dispatch failed:', error?.message || 'unknown');
404:   });
405: }, 20_000);
406: pushDispatcher.unref?.();
407: 
408: const lensCacheCleanupTimer = setInterval(() => {
409:   if (!runBackgroundJobs) return;
410:   try { pruneCanonicalLensCache(db); } catch (error: any) { console.warn('[Lens cache] scheduled prune failed:', error?.message || 'unknown'); }
411: }, 60 * 60_000);
```

## DEP12 scripts/backup-sqlite.mjs
```text
10: const projectRoot = process.cwd();
11: const databasePath = path.resolve(projectRoot, process.env.DATABASE_PATH || 'data/qatafo.sqlite');
12: const backupDirectory = path.resolve(projectRoot, process.env.BACKUP_DIR || 'data/backups');
13: const retentionDays = Math.max(1, Math.min(365, Number(process.env.BACKUP_RETENTION_DAYS || 14)));
14: 
15: if (!fs.existsSync(databasePath)) {
16:   console.error(`[backup] قاعدة البيانات غير موجودة: ${databasePath}`);
17:   process.exit(1);
18: }
19: fs.mkdirSync(backupDirectory, { recursive: true });
20: 
21: const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
22: const destination = path.join(backupDirectory, `zayrovi-${timestamp}.sqlite`);
23: const source = new Database(databasePath, { readonly: true, fileMustExist: true });
24: 
25: try {
26:   await source.backup(destination);
27: } finally {
28:   source.close();
29: }
30: 
31: const copy = new Database(destination, { fileMustExist: true });
32: let integrity = '';
33: let foreignKeyViolations = 0;
34: try {
35:   // Lens result cache is disposable and can contain OCR-derived text. Keep it
36:   // out of longer-lived backups; it is recomputed on demand after restoration.
37:   const hasLensCache = copy.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='lens_analysis_cache'").get();
38:   if (hasLensCache) {
39:     copy.pragma('secure_delete = ON');
40:     copy.prepare('DELETE FROM lens_analysis_cache').run();
41:   }
42:   if (String(copy.pragma('journal_mode', { simple: true }) || '').toLowerCase() === 'wal') {
43:     copy.pragma('wal_checkpoint(TRUNCATE)');
44:   }
45:   const checks = copy.pragma('quick_check');
46:   integrity = checks.length === 1 && checks[0].quick_check === 'ok' ? 'ok' : 'failed';
47:   foreignKeyViolations = copy.pragma('foreign_key_check').length;
48: } finally {
49:   copy.close();
50: }
51: if (integrity !== 'ok' || foreignKeyViolations > 0) {
52:   fs.rmSync(destination, { force: true });
53:   console.error(`[backup] فشل فحص النسخة: ${integrity || 'unknown'}; foreign_key_violations=${foreignKeyViolations}`);
54:   process.exit(1);
55: }
56: 
57: const sha256 = (value) => createHash('sha256').update(value).digest('hex');
58: const hmac = (key, value, encoding) => createHmac('sha256', key).update(value).digest(encoding);
59: const encodePath = (value) => value.split('/').filter(Boolean).map((part) => encodeURIComponent(part)).join('/');
60: 
61: async function uploadS3Compatible(filePath) {
```

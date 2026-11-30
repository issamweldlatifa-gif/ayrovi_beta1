# New targeted static evidence
No runtime imports, HTTP calls, DB bootstrap, tests or deployment inspection. Ranges are exact local lines.

## E01 — client/src/admin/back-office/workspaces.ts
SHA256 cf153016fdf70e2af4e1ced19082158a9b18fecb1cf3ca3b289f222a19b01804
```text
1: import type { BackOfficeNavigation, BackOfficeNavItem } from './framework';
2: import type { OfficeIconName } from '../../design/admin/OfficeIcon';
3: 
4: export type OfficeWorkspaceKey = Extract<OfficeIconName, 'overview' | 'crm' | 'erp' | 'finance' | 'cms' | 'admin' | 'other'>;
5: 
6: export type OfficeLanguage = 'fr' | 'ar';
7: export const officeText = (lang: OfficeLanguage, fr: string, ar: string) => lang === 'ar' ? ar : fr;
8: 
9: // Presentation only: membership never creates a route/grant. The server payload is
10: // still the only source of visible destinations, and unclassified screens stay reachable.
11: const workspaces: Array<{ key: OfficeWorkspaceKey; fr: string; ar: string; sections: string[] }> = [
12:   { key: 'overview', fr: 'Vue générale', ar: 'نظرة عامة', sections: ['dashboard'] },
13:   { key: 'crm', fr: 'Clients & relations', ar: 'العملاء والعلاقات', sections: [
14:     'crm-dashboard', 'customers', 'crm-parties', 'crm-contacts', 'crm-activities', 'crm-tasks', 'crm-issues',
15:     'assistant-support', 'lens-requests', 'arrival-ingestion',
16:   ] },
17:   { key: 'erp', fr: 'Ventes & ressources', ar: 'المبيعات والموارد', sections: [
18:     'orders', 'aywebs-purchases', 'catalogue-products', 'catalogue-categories', 'catalogue-brands', 'inventory',
19:     'inventory-movements', 'inventory-stocktakes', 'purchasing', 'purchasing-orders', 'purchasing-receipts',
20:     'pricing', 'promos', 'erp-employees', 'erp-organization',
21:   ] },
22:   { key: 'finance', fr: 'Finance & contrôle', ar: 'المالية والرقابة', sections: ['reports'] },
23:   { key: 'cms', fr: 'Contenus & apparence', ar: 'المحتوى والمظهر', sections: [
24:     'zayrovi-news', 'zayrovi-highlights', 'news', 'magazine-agent', 'social', 'stories', 'hero', 'home-featured', 'home-sections', 'public-nav',
25:     'lens-section', 'arrivals', 'promotions', 'interface', 'design', 'products', 'brands',
26:   ] },
27:   { key: 'admin', fr: 'Administration', ar: 'الإدارة والصلاحيات', sections: [
28:     'users', 'erp-permissions', 'erp-audit', 'audit', 'erp-events', 'erp-environment', 'settings', 'assistant',
29:     'discovery-sources', 'discovery-markets', 'lens-lab', 'ai-discovery',
30:   ] },
31: ];
32: 
33: export function buildOfficeWorkspaces(groups: BackOfficeNavigation['groups']) {
34:   const remaining = new Map(groups.flatMap(group => group.items).filter(item => item.permitted).map(item => [item.section, item]));
35:   const organized = workspaces.map(({ sections, ...workspace }) => ({ ...workspace, items: sections.flatMap(section => {
36:     const item = remaining.get(section);
37:     remaining.delete(section);
38:     return item ? [item] : [];
39:   }) }));
40:   if (remaining.size) organized.push({ key: 'other', fr: 'Autres outils', ar: 'أدوات أخرى', items: [...remaining.values()] });
41:   return organized.filter(group => group.items.length > 0);
42: }
```

## E02 — client/src/admin/AdminApp.tsx
SHA256 a1da1f3c3dcf478a6fc137e2a0f6a7690b68b85968d9cc9f0a63604eb7fa8833
```text
1132:  * navigation viennent maintenant de la coquille (deep links `?section=&request=` conservés).
1133:  */
1134: const AdminShell:React.FC<{user:UserIdentity;onLogout:()=>void}>=({user,onLogout})=>{
1135:   const { descriptorFor } = useBackOffice();
1136:   const renderSection=(ctx:BackOfficeRenderContext)=>{
1137:     const {section,requestedReview,focusedRecord,pendingMagazineDraft,openMagazineDraft,clearPendingMagazineDraft,can:has}=ctx;
1138:   let page:React.ReactNode;if(section==='dashboard')page=<DashboardPage navigate={ctx.navigate}/>;else if(section==='news')page=<MagazinePage canWrite={has('content:write')} pendingDraftId={pendingMagazineDraft||undefined} onPendingHandled={clearPendingMagazineDraft}/>;else if(section==='magazine-agent')page=<MagazineAgentPage canWrite={has('content:write')} onOpenMagazine={openMagazineDraft}/>;else if(section==='hero')page=<HeroSlidesManagePage canWrite={has('content:write')}/>;else if(section==='stories')page=<StoriesStudioPage canWrite={has('content:write')}/>;else if(resources[section])page=<ContentPage resource={section} canWrite={has(resources[section].permission)}/>;else if(section==='arrival-ingestion')page=<ArrivalIngestionPage canWrite={has('orders:write')} canManageStores={has('settings:write')} initialStatus={requestedReview}/>;else if(section==='orders')page=<OrdersPage canWrite={has('orders:write')} canPay={has('payments:write')} initialStatus={requestedReview||undefined} focusedId={focusedRecord||undefined}/>;else if(section==='lens-requests')page=<LensRequestsPage canWrite={has('orders:write')} requestedId={requestedReview||undefined}/>;else if(section==='assistant-support')page=<AssistantSupportPage canWrite={has('orders:write')} requestedId={focusedRecord || (requestedReview !== 'PENDING' ? requestedReview : undefined)} initialStatus={requestedReview === 'PENDING' ? 'PENDING' : undefined}/>;else if(section==='lens-section')page=<LensSectionPage canWrite={has('content:write')}/>;else if(section==='home-sections')page=<HomeSectionsPage canWrite={has('content:write')}/>;else if(section==='zayrovi-highlights')page=<ZayroviHighlightsStudio canWrite={has('content:write')}/>;else if(section==='zayrovi-news')page=<ZayroviNewsStudio canWrite={has('content:write')}/>;else if(section==='home-featured')page=<div className="admin-grid"><HomeFeaturedPage canWrite={has('content:write')}/><BlackFridayStudio canWrite={has('content:write')} canPrice={has('pricing:write')}/></div>;else if(section==='social')page=<SocialAdminPage canWrite={has('content:write')}/>;else if(section==='lens-lab')page=<LensLabPage/>;else if(section==='ai-discovery')page=<AiDiscoveryPage/>;else if(section==='customers')page=<CustomersPage canWrite={has('orders:write')}/>;else if(section==='pricing')page=<PricingPage canWrite={has('pricing:write')}/>;else if(section==='promos')page=<PromosPage canWrite={has('pricing:write')}/>;else if(section==='reports')page=<FinanceWorkspace navigate={ctx.navigate} canRead={has('reports:read')} canWrite={has('reports:write')} renderReports={() => <ReportsPage canWrite={has('reports:write')}/>}/>;else if(section==='interface')page=<InterfaceStudio canWrite={has('settings:write')}/>;else if(section==='design')page=<DesignPage canWrite={has('settings:write')}/>;else if(section==='settings')page=<SettingsPage canWrite={has('settings:write')}/>;else if(section==='users')page=<UsersPage/>;else if(section==='audit')page=<AuditPage/>;else if(section==='catalogue-products')page=<CatalogueProductsPage/>;else if(section==='catalogue-categories')page=<CatalogueCategoriesPage/>;else if(section==='catalogue-brands')page=<CatalogueBrandsPage/>;else if(section==='erp-employees')page=<ErpEmployeesPage canManage={has('users:write')}/>;else if(section==='erp-organization')page=<ErpOrganizationPage canManage={has('users:write')}/>;else if(section==='erp-permissions')page=<ErpPermissionsPage canManage={has('users:write')} role={user.role}/>;else if(section==='erp-audit')page=<ErpAuditPage onOpenLegacy={()=>ctx.navigate('audit')}/>;else if(section==='erp-events')page=<ErpEventsPage/>;else if(section==='erp-environment')page=<ErpEnvironmentPage canInspect={has('settings:read')} onNavigate={ctx.navigate}/>;
1139:     else if(section==='inventory')page=<InventoryStockPage/>;
1140:     else if(section==='inventory-movements')page=<InventoryMovementsPage/>;
1141:     else if(section==='inventory-stocktakes')page=<InventoryStocktakesPage/>;
1142:     // P2.3 — Achats : la liste des fournisseurs EST le descripteur serveur (ResourceWorkspace),
1143:     // les commandes et les réceptions sont des écrans métier qui appellent le même moteur.
1144:     else if(section==='purchasing')page=<PurchasingSuppliersPage/>;
1145:     else if(section==='purchasing-orders')page=<PurchasingOrdersPage/>;
1146:     else if(section==='purchasing-receipts')page=<PurchasingReceiptsPage/>;
1147:     else if(section==='aywebs-purchases')page=<AyWebsPurchaseQueuePage canWrite={has('orders:write')} canControlCapture={has('payments:write')} requestedId={requestedReview||undefined}/>;
1148:     // E5 — CRM 360 : tableau de bord + cinq écrans métier. La navigation reste `commerce:read`,
1149:     // chaque action d'écriture est décidée par l'écran lui-même via `/crm/meta` (grants `crm360:*`).
1150:     else if(section==='crm-dashboard')page=<CrmDashboardPage/>;
1151:     else if(section==='crm-parties')page=<CrmPartiesPage/>;
1152:     else if(section==='crm-contacts')page=<CrmContactsPage/>;
1153:     else if(section==='crm-activities')page=<CrmActivitiesPage/>;
1154:     else if(section==='crm-tasks')page=<CrmTasksPage/>;
1155:     else if(section==='crm-issues')page=<CrmIssuesPage/>;
1156:     // P2.2 — premier écran métier servi par `ResourceWorkspace` : la liste de stock n'a pas
1157:     // de page dédiée, elle EST le descripteur serveur (colonnes, tri, droits, audit).
1158:     else { const descriptor = descriptorFor(section); if (descriptor?.surface === 'framework') page = <ResourceWorkspace descriptor={descriptor} />; }
1159:     return page;
1160:   };
1161:   return <BackOfficeShell identity={user} onLogout={onLogout} renderPage={renderSection}/>;
1162: };
1163: 
1164: export const AdminApp:React.FC=()=>{
1165:   const[user,setUser]=useState<UserIdentity|null>(null);const[loading,setLoading]=useState(true);
1166:   // Le titre de l'onglet : la console s'annonce comme console, pas avec le titre marketing du site.
1167:   useEffect(()=>{
1168:     const previous=document.title;document.title='ZAYROVI · Console d’exploitation';
1169:     return()=>{document.title=previous;};
1170:   },[]);
1171:   useEffect(()=>{
1172:     let active=true;
1173:     const resetExpiredSession=()=>{if(active){setUser(null);setLoading(false);}};
1174:     window.addEventListener(ADMIN_SESSION_EXPIRED_EVENT,resetExpiredSession);
1175:     loadIdentity().then((identity)=>{if(active)setUser(identity);}).catch((e)=>{if(!(e instanceof ApiError&&e.status===401))console.warn(e);}).finally(()=>{if(active)setLoading(false);});
1176:     return()=>{active=false;window.removeEventListener(ADMIN_SESSION_EXPIRED_EVENT,resetExpiredSession);};
1177:   },[]);
1178:   if(loading)return <div className="admin-boot"><img src="/media/logo-zayrovi-loading.svg?v=9.0" alt="" className="ay-boot-mark" style={{width:52,height:52,objectFit:'contain'}} /><span/></div>;
1179:   if(!user)return <LoginPage onAuthenticated={setUser}/>;
1180:   // Un seul provider pour tout le back office : contexte, navigation et descripteurs partagés.
1181:   return <BackOfficeProvider><AdminShell user={user} onLogout={async()=>{await logout();setUser(null);}}/></BackOfficeProvider>;
1182: };
```

## E03 — src/admin/auth.ts
SHA256 9b51d7fb9895a9a93c73a0c53b6f259c896cc52510efcbab7ba918cc24311cad
```text
1: import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
2: import { NextFunction, Request, Response } from 'express';
3: import { QatafoDatabase } from '../db/database';
4: import { AdminPermission, AdminRole, hasPermission, permissionsForRole } from './permissions';
5: import { backfillEmployeesFromAdminUsers } from '../erp-core/identity';
6: // (erp-core/identity is loaded lazily above: it imports this module through the admin audit helpers)
7: 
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
```
```text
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
59: export function ensureBootstrapAdmin(db: QatafoDatabase) {
60:   const email = (process.env.ADMIN_EMAIL || 'admin@zayrovi.com').trim().toLowerCase();
```
```text
139: 
140: export function createAdminSession(db: QatafoDatabase, user: any, mfaVerified = false) {
141:   const token = randomBytes(32).toString('base64url');
142:   const csrfToken = randomBytes(24).toString('base64url');
143:   const now = new Date();
144:   const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
145:   db.run(`INSERT INTO admin_sessions (id,user_id,csrf_token,expires_at,created_at,last_seen_at,mfa_verified)
146:     VALUES (?,?,?,?,?,?,?)`, hashToken(token), user.id, hashToken(csrfToken), expiresAt.toISOString(), now.toISOString(), now.toISOString(), mfaVerified ? 1 : 0);
147:   db.run('UPDATE admin_users SET last_login_at=?, updated_at=? WHERE id=?', now.toISOString(), now.toISOString(), user.id);
148:   return { token, csrfToken, expiresAt: expiresAt.toISOString() };
149: }
150: 
151: export function rotateCsrfToken(db: QatafoDatabase, req: Request): string | null {
152:   const token = parseCookie(req.headers.cookie, COOKIE_NAME);
153:   if (!token) return null;
154:   const csrfToken = randomBytes(24).toString('base64url');
155:   const result = db.run('UPDATE admin_sessions SET csrf_token=?, last_seen_at=? WHERE id=? AND expires_at>?',
156:     hashToken(csrfToken), new Date().toISOString(), hashToken(token), new Date().toISOString());
157:   return result.changes > 0 ? csrfToken : null;
158: }
159: 
160: export function setAdminCookie(res: Response, token: string) {
161:   res.setHeader('Set-Cookie', cookieValue(token, Math.floor(SESSION_TTL_MS / 1000)));
162: }
163: 
164: export function clearAdminCookie(res: Response) {
165:   res.setHeader('Set-Cookie', cookieValue('', 0));
166: }
167: 
168: export function resolveAdmin(db: QatafoDatabase, req: Request): AdminIdentity | null {
169:   const token = parseCookie(req.headers.cookie, COOKIE_NAME);
170:   if (!token) return null;
171:   const session = db.get<any>(`SELECT s.*,u.email,u.name,u.role,u.active,u.totp_enabled
172:     FROM admin_sessions s JOIN admin_users u ON u.id=s.user_id
173:     WHERE s.id=? AND s.expires_at>?`, hashToken(token), new Date().toISOString());
174:   if (!session || !session.active) return null;
175:   const csrfToken = String(req.headers['x-csrf-token'] || '');
176:   db.run('UPDATE admin_sessions SET last_seen_at=? WHERE id=?', new Date().toISOString(), session.id);
177:   return {
178:     id: session.user_id,
179:     email: session.email,
180:     name: session.name,
181:     role: session.role,
182:     permissions: permissionsForRole(session.role),
183:     csrfToken,
184:     mfaVerified: session.mfa_verified === 1 && session.totp_enabled === 1,
185:   };
186: }
187: 
188: export function requireAdmin(db: QatafoDatabase, permission?: AdminPermission) {
189:   return (req: Request, res: Response, next: NextFunction) => {
190:     const admin = resolveAdmin(db, req);
191:     if (!admin) {
192:       clearAdminCookie(res);
193:       return res.status(401).json({ success: false, error: 'Session administrateur invalide ou expirée.' });
194:     }
195:     if (permission && !hasPermission(admin.role, permission)) {
196:       return res.status(403).json({ success: false, error: 'Vous ne disposez pas de cette permission.' });
197:     }
198:     if (!['GET','HEAD','OPTIONS'].includes(req.method)) {
199:       const token = parseCookie(req.headers.cookie, COOKIE_NAME);
200:       const session = db.get<any>('SELECT csrf_token FROM admin_sessions WHERE id=?', hashToken(token));
201:       const supplied = String(req.headers['x-csrf-token'] || '');
202:       if (!session || !supplied || hashToken(supplied) !== session.csrf_token) {
203:         return res.status(403).json({ success: false, error: 'Jeton CSRF invalide.' });
204:       }
205:     }
206:     (req as any).admin = admin;
207:     next();
208:   };
```

## E04 — src/admin/permissions.ts
SHA256 56903cae69c393995e23b7d3bb32a91801976728a729646f08b7f82d106ba2df
```text
1: export type AdminRole = 'SUPER_ADMIN' | 'ADMIN' | 'CONTENT_MANAGER' | 'ORDER_MANAGER';
2: 
3: export type AdminPermission =
4:   | 'dashboard:read'
5:   | 'content:read'
6:   | 'content:write'
7:   | 'commerce:read'
8:   | 'orders:write'
9:   | 'pricing:write'
10:   | 'payments:write'
11:   | 'settings:write'
12:   // Lecture des réglages, distincte de leur écriture. Sans ce nom, lire la configuration
13:   // n'avait pas de gate propre : `GET /settings` était gardé par `content:read` (donc
14:   // ouvert à CONTENT_MANAGER) et les surfaces d'exploitation par `dashboard:read` — que
15:   // les QUATRE rôles détiennent, ce qui en faisait « être connecté », pas « voir le
16:   // système ». N'est accordé qu'aux rôles qui détenaient déjà `settings:write`, donc il
17:   // ne nomme qu'un accès déjà exercé : il n'élargit personne et il resserre deux rôles.
18:   | 'settings:read'
19:   | 'users:write'
20:   // P1 closure gate — ces trois droits n'élargissent personne : ils nomment des accès
21:   // déjà exercés via users:write (SUPER_ADMIN) et settings:write (SUPER_ADMIN + ADMIN).
22:   // `users:read` n'est détenu que par SUPER_ADMIN, ce qui reproduit l'état exact d'avant.
23:   | 'users:read'
24:   | 'ai:read'
25:   | 'ai:write'
26:   | 'audit:read'
27:   | 'reports:read'
28:   | 'reports:write';
29: 
30: const rolePermissions: Record<AdminRole, Set<AdminPermission>> = {
31:   SUPER_ADMIN: new Set([
32:     'dashboard:read','content:read','content:write','commerce:read','orders:write',
33:     'pricing:write','payments:write','settings:write','settings:read','users:write','users:read',
34:     'ai:read','ai:write','audit:read','reports:read','reports:write',
35:   ]),
36:   ADMIN: new Set([
37:     // `ai:read` / `ai:write` ne donnent rien de nouveau : ADMIN disposait deja de
38:     // `settings:write`, qui etait le gate reel des ressources IA. C'est un renommage
39:     // semantique, pas une elargissement.
40:     // `users:read` est volontairement absent : la separation « ADMIN gere les reglages
41:     // mais ne voit pas les comptes » est une attente figee par tests/zayrovi.test.ts
42:     // (RBAC). Le gate etant now nommable, l'accorder ne sera plus qu'une decision de
43:     // donnees (ligne dans erp_role_permissions), plus une modification de code.
44:     'dashboard:read','content:read','content:write','commerce:read','orders:write',
45:     'pricing:write','payments:write','settings:write','settings:read',
46:     'ai:read','ai:write','audit:read','reports:read','reports:write',
47:   ]),
48:   CONTENT_MANAGER: new Set(['dashboard:read','content:read','content:write']),
49:   ORDER_MANAGER: new Set(['dashboard:read','commerce:read','orders:write','payments:write']),
50: };
51: 
52: export function hasPermission(role: AdminRole, permission: AdminPermission): boolean {
53:   return rolePermissions[role]?.has(permission) ?? false;
54: }
55: 
56: /** Liste littérale de tous les droits — source unique pour le miroir ERP (seed). */
57: export const ALL_ADMIN_PERMISSIONS: AdminPermission[] = [
58:   'dashboard:read','content:read','content:write','commerce:read','orders:write',
59:   'pricing:write','payments:write','settings:write','settings:read','users:write','users:read',
60:   'ai:read','ai:write','audit:read','reports:read','reports:write',
61: ];
62: 
63: /**
64:  * Surfaces d'exploitation : elles décrivent l'installation (chemins, réglages, journal
65:  * d'audit) et non l'activité commerciale. `dashboard:read` ne les garde plus, parce que
66:  * les quatre rôles le détiennent — il signifie « peut ouvrir la console ». Ce contrat est
67:  * vérifié par `tests/admin-permission-boundaries.test.ts`, pour qu'un futur endpoint
68:  * d'exploitation ne puisse pas retomber sur le droit le plus faible par défaut.
69:  */
70: export const OPERATIONAL_PERMISSION_FOR: Record<'environment' | 'events', AdminPermission> = {
71:   environment: 'settings:read',
72:   events: 'audit:read',
73: };
74: 
75: export function permissionsForRole(role: AdminRole): AdminPermission[] {
76:   return [...(rolePermissions[role] || [])];
77: }
```

## E05 — src/erp-core/permissions.ts
SHA256 29f651fcb59d00176a578d5ca69f01e2a8a55abdf977d31f0a88f4a344031c97
```text
1: /**
2:  * ZAYROVI ERP Core — Permission engine (P1).
3:  *
4:  * Current system (kept, untouched): 4 roles, 12 `module:action` permissions in a
5:  * hard-coded `Record<AdminRole, Set<AdminPermission>>` (src/admin/permissions.ts),
6:  * applied by `requireAdmin(db, permission)`.
7:  *
8:  * This layer adds, without replacing:
9:  *   • grants as DATA in `erp_role_permissions` (editable, auditable, extensible);
10:  *   • `resource_type` (which object) and `scope` (all | organization | branch |
11:  *     department | team | own) so a grant can be narrowed later per branch;
12:  *   • new actions (`approve`, `export`, `delete`, `assign`, `manage`) that the
13:  *     legacy model has no word for;
14:  *   • `canEmployee(...)` / `requireErpPermission(...)`, with a hard guarantee:
15:  *     **legacy always wins** — a user the current system already authorises can
16:  *     never be locked out by the new table.
17:  */
18: import { NextFunction, Request, Response } from 'express';
19: import type { QatafoDatabase } from '../db/database';
20: import type { AdminPermission, AdminRole } from '../admin/permissions';
21: import { ALL_ADMIN_PERMISSIONS, hasPermission } from '../admin/permissions';
22: import { resolveAdmin } from '../admin/auth';
23: import { resolveEmployee } from './identity';
24: import { auditContextFromRequest, writeAuditEvent } from './audit';
25: import { type AuditActorIdentity } from './audit';
26: 
27: export const PERMISSION_SCHEMA_SQL = `
28:   CREATE TABLE IF NOT EXISTS erp_role_permissions (
29:     id TEXT PRIMARY KEY,
30:     role TEXT NOT NULL CHECK(role IN ('SUPER_ADMIN','ADMIN','CONTENT_MANAGER','ORDER_MANAGER')),
31:     module_key TEXT NOT NULL,
32:     action TEXT NOT NULL,
33:     resource_type TEXT NOT NULL DEFAULT '*',
34:     scope TEXT NOT NULL DEFAULT 'all' CHECK(scope IN ('all','organization','branch','department','team','own')),
35:     granted INTEGER NOT NULL DEFAULT 1 CHECK(granted IN (0,1)),
36:     origin TEXT NOT NULL DEFAULT 'SEED' CHECK(origin IN ('SEED','MANUAL','IMPORT')),
37:     created_at TEXT NOT NULL,
38:     updated_at TEXT NOT NULL
39:   );
40:   CREATE UNIQUE INDEX IF NOT EXISTS idx_erp_role_permissions_unique
41:     ON erp_role_permissions(role, module_key, action, resource_type, scope);
42:   CREATE INDEX IF NOT EXISTS idx_erp_role_permissions_role ON erp_role_permissions(role, module_key, granted);
43: `;
44: 
45: /** How the legacy `module:action` strings map onto the new shape. */
46: const LEGACY_PERMISSION_MAP: Record<string, { module: string; action: string }> = {
47:   'dashboard:read': { module: 'core', action: 'read' },
48:   'content:read': { module: 'cms', action: 'read' },
49:   'content:write': { module: 'cms', action: 'write' },
50:   'commerce:read': { module: 'sales', action: 'read' },
51:   'orders:write': { module: 'sales', action: 'write' },
52:   'pricing:write': { module: 'catalog', action: 'write' },
53:   'payments:write': { module: 'finance', action: 'write' },
54:   'settings:write': { module: 'settings', action: 'write' },
55:   // Le pendant lecture du module réglages. Il existe pour que `GET /settings` et les
56:   // surfaces d'exploitation aient un gate nommé, au lieu d'emprunter `content:read`
57:   // (qui ouvrait la configuration à CONTENT_MANAGER) ou `dashboard:read` (détenu par
58:   // les quatre rôles, donc sans valeur de séparation).
59:   'settings:read': { module: 'settings', action: 'read' },
60:   'users:write': { module: 'users', action: 'write' },
61:   // P1 closure gate: `GET /users` était gated users:write (un droit d'écriture pour
62:   // une lecture) et `ai-knowledge` settings:write (droit du module réglages pour une
63:   // ressource IA). Ces deux lignes rendent la lecture/écriture nommable en données.
64:   'users:read': { module: 'users', action: 'read' },
65:   'ai:read': { module: 'ai', action: 'read' },
66:   'ai:write': { module: 'ai', action: 'write' },
67:   'audit:read': { module: 'audit', action: 'read' },
68:   'reports:read': { module: 'reports', action: 'read' },
69:   'reports:write': { module: 'finance', action: 'export' },
70: };
71: 
72: /** Per-module resources the engine knows about (used for `*` expansion). */
73: /** Reverse mirror: ERP `module:action` -> the legacy permission string it came from. */
74: const CANONICAL_LEGACY: Record<string, string> = Object.fromEntries(
75:   Object.entries(LEGACY_PERMISSION_MAP).map(([permission, mapped]) => [`${mapped.module}:${mapped.action}`, permission]),
76: );
77: 
78: const MODULE_RESOURCES: Record<string, string[]> = {
79:   sales: ['order', 'delivery'],
80:   finance: ['payment', 'payment_transaction', 'payment_proof', 'invoice', 'expense'],
81:   customers: ['customer', 'customer_account'],
82:   catalog: ['product', 'brand', 'variant', 'category', 'media', 'product_media', 'product_attribute'],
83:   cms: ['publication', 'reel', 'story_publisher', 'story', 'news', 'hero_visual', 'media', 'setting'],
84:   users: ['admin_user', 'employee'],
85:   ai: ['ai_knowledge', 'ai_suggestion'],
86:   employees: ['employee'],
87:   organization: ['organization', 'branch', 'department', 'team'],
88:   permissions: ['role_permission'],
89:   audit: ['audit_event'],
90:   reports: ['financial_report', 'order_export'],
91:   crm: ['crm_arrival', 'crm_arrival_client', 'crm_extracted_product', 'crm_shipment'],
92:   crm360: ['party', 'contact', 'activity', 'task', 'note', 'issue', 'communication', 'relationship', 'party_link', 'crm_config'],
93:   inventory: ['stock_item', 'stock_movement', 'stocktake'],
94:   // P2.3 — même raison que le stock : déclarer les ressources du module ici, c'est ce qui fait
95:   // that the SUPER_ADMIN mirror (legacy parity) covers the new ERP-only verbs `approve` and `write`.
96:   purchasing: ['supplier', 'purchase_order', 'purchase_order_line', 'goods_receipt'],
97:   // AYWEBs (Master Order §31/§45) — même raison que le stock et les achats :
98:   // déclarer les ressources ici, c'est ce qui fait que le miroir SUPER_ADMIN
99:   // couvre les verbes ERP-only (`approve`, `write`) sur le domaine AYWEBs.
100:   aywebs: [
```

## E06 — client/src/admin/api.ts
SHA256 b58201c8f37c624790275c619ea9dc699d6757ae86a35bececb2b0f53761dcb0
```text
1: const CSRF_KEY = 'zayrovi_admin_csrf';
2: export const ADMIN_SESSION_EXPIRED_EVENT = 'zayrovi:admin-session-expired';
3: 
4: export class ApiError extends Error {
5:   status: number;
6:   code?: string;
7:   details?: Record<string, unknown>;
8:   /** Charge utile complète de la réponse (ex. `errors` par champ, `problems` par carte). */
9:   body?: Record<string, any>;
10:   constructor(message: string, status: number, payload?: { code?: string; details?: Record<string, unknown>; [key: string]: unknown }) {
11:     super(message);
12:     this.status = status;
13:     this.code = payload?.code;
14:     this.details = payload?.details;
15:     this.body = payload as Record<string, any> | undefined;
16:   }
17: }
18: 
19: export function setCsrfToken(token?: string | null) {
20:   if (token) sessionStorage.setItem(CSRF_KEY, token);
21:   else sessionStorage.removeItem(CSRF_KEY);
22: }
23: 
24: export async function adminApi<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
25:   const headers = new Headers(options.headers);
26:   if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
27:   const csrf = sessionStorage.getItem(CSRF_KEY);
28:   if (csrf && !['GET','HEAD'].includes(String(options.method || 'GET').toUpperCase())) headers.set('x-csrf-token', csrf);
29:   const response = await fetch(`/api/admin${endpoint}`, { ...options, headers, credentials: 'same-origin' });
30:   const contentType = response.headers.get('content-type') || '';
31:   const payload = contentType.includes('application/json') ? await response.json() : await response.text();
32:   if (!response.ok) {
33:     if (response.status === 401 && endpoint !== '/auth/login') {
34:       setCsrfToken(null);
35:       window.dispatchEvent(new Event(ADMIN_SESSION_EXPIRED_EVENT));
36:     }
37:     throw new ApiError(
38:       payload?.error || `Erreur HTTP ${response.status}`,
39:       response.status,
40:       payload && typeof payload === 'object' ? payload : undefined,
41:     );
42:   }
43:   return payload as T;
44: }
45: 
46: /**
47:  * Connexion. Avec la double authentification active, le serveur répond 401
48:  * `TOTP_REQUIRED` au premier envoi : l'écran demande alors le code et rappelle
49:  * `login` avec `otp` (code à 6 chiffres ou code de secours `abcd-efgh`).
50:  */
51: export async function login(email: string, password: string, otp?: string) {
52:   const body: Record<string, string> = { email, password };
53:   if (otp && otp.trim()) body.otp = otp.trim();
54:   const result = await adminApi<any>('/auth/login', { method: 'POST', body: JSON.stringify(body) });
55:   setCsrfToken(result.data.csrfToken);
56:   return result.data.user;
57: }
58: 
59: export async function loadIdentity() {
60:   const result = await adminApi<any>('/auth/me');
61:   setCsrfToken(result.data.csrfToken);
62:   return result.data.user;
63: }
64: 
65: export async function logout() {
66:   try {
67:     await adminApi('/auth/logout', { method: 'POST' });
68:   } catch (error) {
69:     if (!(error instanceof ApiError && error.status === 401)) throw error;
70:   } finally {
71:     setCsrfToken(null);
72:   }
73: }
74: 
75: export function queryString(values: Record<string, unknown>) {
```

## E07 — web/runtime/routes.mjs
SHA256 ca5bf1558d23460af676189ff87cbb059f37b108bc90411387dc02ddd3ae862d
```text
1: import { legalPaths } from '../landing/lib/legal.mjs';
2: 
3: const startsAt = (path, prefix) => path === prefix || path.startsWith(`${prefix}/`);
4: const returns = ['customerAuth', 'cardPayment', 'orderId', 'transaction', 'session_id'];
5: export const itemID = /^[A-Za-z0-9_-]{1,150}$/;
6: export const shareKinds = { p: 'product', r: 'reel', s: 'story' };
7: 
8: // Evaluate on the unchanged incoming URL; forwarding must preserve the query and method.
9: export function routeSurface({ pathname, searchParams }) {
10:   const path = pathname.replace(/\/+$/, '') || '/';
11:   if (['/admin', '/admin-build'].some(prefix => startsAt(path, prefix))) return 'admin';
12:   if (path === '/' && returns.some(key => searchParams.has(key))) return 'legacy';
13:   if (['/', '/ar', '/robots.txt', '/sitemap.xml'].includes(path) || startsAt(path, '/site-assets') ||
14:       legalPaths.includes(path.replace(/^\/(?:ar\/)?/, '')) ||
15:       /^\/(?:ar\/)?[prs](?:\/|$)/.test(path)) return 'landing';
16:   // Includes API, media/uploads, old SPA assets, reset/native OAuth, Published shares and association files.
17:   return 'legacy';
18: }
19: 
20: export function shareRoute(path) {
21:   const match = path.match(/^\/(ar\/)?([prs])\/([A-Za-z0-9_-]{1,150})\/?$/);
22:   return match && { locale: match[1] ? 'ar' : 'fr', prefix: match[2], kind: shareKinds[match[2]], id: match[3] };
23: }
```

## E08 — web/runtime/start.mjs
SHA256 981a3dc4ad8be88f81f08172df2b6b62f2c1f5e8792d70f42dbbb03654096603
```text
1: import express from 'express';
2: import compression from 'compression';
3: import { existsSync, readFileSync } from 'node:fs';
4: import { fileURLToPath } from 'node:url';
5: import { originFrom } from './config.mjs';
6: import { itemID, routeSurface, shareRoute } from './routes.mjs';
7: import { legalPaths } from '../landing/lib/legal.mjs';
8: import { shareHtml } from '../landing/lib/share.mjs';
9: import { previewProxy } from './legacy-preview.mjs';
10: 
11: const mode = process.argv[2];
12: if (!['landing', 'admin', 'preview'].includes(mode)) throw new Error('Expected landing, admin or preview');
13: const preview = process.env.NODE_ENV !== 'production' && !process.env.RENDER;
14: if (!preview && mode === 'preview') throw new Error('Do not use the preview proxy in production.');
15: const api = originFrom(process.env.ZAYROVI_API_ORIGIN, { local: preview });
16: const mediaOrigin = originFrom(process.env.ZAYROVI_SHARE_MEDIA_ORIGIN);
17: const legacy = mode === 'preview' ? originFrom(process.env.ZAYROVI_PREVIEW_LEGACY_ORIGIN || 'http://127.0.0.1:3000', { local: true }) : null;
18: if (legacy && !/^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(legacy)) throw new Error('Preview legacy must be local HTTP.');
19: const dist = name => fileURLToPath(new URL(`../../dist/${name}/`, import.meta.url));
20: const buildFiles = { landing: `${dist('landing')}index.html`, admin: `${dist('admin')}admin.html` };
21: for (const surface of mode === 'preview' ? ['landing', 'admin'] : [mode]) {
22:   if (!existsSync(buildFiles[surface])) throw new Error(`Build ${surface} first.`);
23: }
24: const build = mode === 'admin' ? null : JSON.parse(readFileSync(`${dist('landing')}build-info.json`, 'utf8'));
25: const origin = originFrom(build?.origin, { local: preview });
26: const drafts = preview && process.env.ZAYROVI_LEGAL_DRAFTS === '1';
27: if (build && Boolean(build.drafts) !== drafts) throw new Error('Rebuild the landing with the same legal-draft setting. Drafts are forbidden in production.');
28: const shares = mode !== 'admin' && Boolean(api) && (preview || process.env.ZAYROVI_SHARE_PAGES === '1');
29: if (mode === 'landing' && process.env.ZAYROVI_SHARE_PAGES === '1' && !api) throw new Error('Share pages require ZAYROVI_API_ORIGIN.');
30: const app = express();
31: app.disable('x-powered-by');
32: app.enable('case sensitive routing');
33: app.use((req, res, next) => {
34:   // HTTP origin-form only; never route a supplied authority or normalize a forwarded URL.
35:   if (!req.url.startsWith('/') || req.url.startsWith('//') || req.url.split('?')[0].includes('\\')) return res.sendStatus(400);
36:   const url = new URL(req.url, 'https://router.invalid');
37:   if (url.pathname !== req.url.split('?')[0]) return res.sendStatus(400);
38:   let surface = routeSurface(url);
39:   const isOldReel = ['GET', 'HEAD'].includes(req.method) && mode !== 'admin' && shares && url.pathname === '/reels-viewer' && itemID.test(url.searchParams.get('id') || '');
40:   if (isOldReel) surface = 'landing';
41:   if (url.pathname !== '/healthz' && (surface === 'legacy' || (mode !== 'preview' && mode !== surface))) {
42:     if (legacy && surface === 'legacy') return previewProxy(req, res, legacy);
43:     return res.sendStatus(404);
44:   }
45:   const admin = surface === 'admin';
46:   res.set({
47:     'Cache-Control': 'no-store',
48:     'X-Content-Type-Options': 'nosniff',
49:     'Referrer-Policy': 'strict-origin-when-cross-origin',
50:     'X-DNS-Prefetch-Control': 'off',
51:     'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
52:     'Permissions-Policy': admin ? 'camera=(self), microphone=(self), geolocation=(), payment=()' : 'camera=(), microphone=(), geolocation=(), payment=()',
53:     'Content-Security-Policy': ["default-src 'self'", "script-src 'self'", admin ? "style-src 'self' 'unsafe-inline'" : "style-src 'self'",
54:       "font-src 'self' data:", `img-src 'self'${admin ? ' data: blob: https:' : mediaOrigin ? ` ${mediaOrigin}` : ''}`,
55:       admin ? "media-src 'self' blob: https:; frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com" : "frame-src 'none'",
56:       "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
57:       ...(!preview ? [`frame-ancestors ${admin ? "'none'" : "'self'"}`] : []),
58:     ].join('; '),
59:   });
60:   if (!preview) res.set({ 'X-Frame-Options': admin ? 'DENY' : 'SAMEORIGIN', 'Strict-Transport-Security': 'max-age=15552000; includeSubDomains' });
61:   if (preview || admin) res.set('X-Robots-Tag', 'noindex, nofollow');
62:   if (isOldReel) return res.redirect(302, `/r/${url.searchParams.get('id')}`);
63:   next();
64: });
65: app.use(compression());
66: app.get('/healthz', (_req, res) => res.json({ status: 'ok', surface: mode }));
67: if (mode !== 'landing') {
68:   app.use('/admin-build/assets', express.static(`${dist('admin')}assets`, { fallthrough: false, index: false, redirect: false, cacheControl: false,
69:     setHeaders: res => res.setHeader('Cache-Control', 'public, max-age=31536000, immutable') }));
70:   app.get(['/admin', '/admin/*'], (_req, res) => res.sendFile(buildFiles.admin));
71: }
72: if (mode !== 'admin') {
73:   app.use('/site-assets', express.static(`${dist('landing')}site-assets`, { index: false, redirect: false, cacheControl: false,
74:     setHeaders: res => res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate') }));
75:   app.get('/', (_req, res) => res.sendFile(buildFiles.landing));
76:   app.get('/ar', (req, res) => req.path === '/ar' ? res.redirect(308, '/ar/') : res.sendFile(`${dist('landing')}ar/index.html`));
77:   for (const file of ['robots.txt', 'sitemap.xml']) app.get(`/${file}`, (_req, res) => res.sendFile(`${dist('landing')}${file}`));
78:   if (drafts) for (const dir of ['', 'ar/']) for (const slug of legalPaths) {
79:     app.get(`/${dir}${slug}`, (_req, res) => res.sendFile(`${dist('landing')}${dir}${slug}.html`));
80:   }
81:   app.get(/^\/(?:ar\/)?[prs]\/[^/]+\/?$/, async (req, res) => {
82:     const item = shareRoute(req.path);
83:     let card, unavailable = false;
84:     if (item && shares) {
85:       try {
86:         const result = await fetch(`${api}/api/public/share/${item.kind}/${item.id}`, { signal: AbortSignal.timeout(3500), redirect: 'error' });
87:         if (result.ok) {
88:           const payload = await result.json();
89:           if (payload?.success && typeof payload.data?.title === 'string') card = payload.data;
90:           else unavailable = true;
91:         } else {
92:           unavailable = result.status !== 404;
93:           await result.body?.cancel();
94:         }
95:       } catch { unavailable = true; }
96:     }
97:     res.status(card ? 200 : unavailable ? 503 : 404).type('html').send(shareHtml({ ...item, locale: req.path.startsWith('/ar/') ? 'ar' : 'fr', card, origin, apiOrigin: api, mediaOrigin, unavailable, preview }));
98:   });
99: }
100: app.use((_req, res) => res.sendStatus(404));
```

## E09 — vite.config.mts
SHA256 cd7615353322bc518fbc5887012abc2e1d53cbe55e9130ba0491876898664e5a
```text
1: import { fileURLToPath, URL } from 'node:url';
2: import { defineConfig } from 'vite';
3: import react from '@vitejs/plugin-react';
4: import tailwindcss from '@tailwindcss/vite';
5: 
6: const fromProjectRoot = (relativePath: string) => fileURLToPath(new URL(relativePath, import.meta.url));
7: 
8: // ختم البناء المرئي (04/10/2026) : اختصار كوميت GitHub في CI، تاريخ البناء
9: // محليًا — يُعرض في واجهة AyWebs لتمييز النسخ الجديدة من القديمة بصريًا.
10: const buildStamp = (process.env.GITHUB_SHA || '').slice(0, 7)
11:   || new Date().toISOString().slice(0, 10);
12: 
13: export default defineConfig(({ mode }) => {
14:   const admin = mode === 'admin';
15:   return {
16:     base: admin ? '/admin-build/' : '/',
17:     publicDir: admin ? false : undefined,
18:     plugins: [react(), tailwindcss()],
19:     define: {
20:       __ZAYROVI_BUILD_STAMP__: JSON.stringify(buildStamp),
21:       /* Origine de l'API injectée à la construction (04/10/2026) : le paquet
22:        * Android embarque la valeur, on ne peut donc pas la changer après coup.
23:        *   VITE_ZAYROVI_API_ORIGIN=https://mon-serveur.example npx vite build
24:        * Vide ⇒ repli sur l'origine de production (apiOrigin.ts). */
25:       __ZAYROVI_API_ORIGIN__: JSON.stringify(String(process.env.VITE_ZAYROVI_API_ORIGIN || '').trim()),
26:     },
27:     root: fromProjectRoot('./client'),
28:     build: {
29:       outDir: fromProjectRoot(admin ? './dist/admin' : './public'),
30:       ...(admin ? { rollupOptions: { input: fromProjectRoot('./client/admin.html') } } : {}),
31:       emptyOutDir: true,
32:     },
33:     server: {
34:       port: 5173,
35:       host: '0.0.0.0',
36:       allowedHosts: true,
37:       proxy: {
38:         '/api': 'http://localhost:3000',
39:         '/uploads': 'http://localhost:3000',
40:       },
41:     },
42:   };
43: });
```

## E10 — src/server.ts
SHA256 289e9d2dd9cddc0dad440418e3565c333d3c14028efaf99184ec897c3ff86116
```text
590:   const a = Buffer.from(createHash('sha256').update(supplied).digest('hex'));
591:   const b = Buffer.from(createHash('sha256').update(expected).digest('hex'));
592:   if (expected.length < 24 || !timingSafeEqual(a, b)) {
593:     return res.status(404).json({ success: false, code: 'API_NOT_FOUND', error: 'Route API introuvable.' });
594:   }
595:   res.setHeader('Cache-Control', 'no-store');
596:   res.type('text/plain; version=0.0.4').send(opsMetrics.prometheus());
597: });
598: app.use('/api/admin', createAdminRouter(db));
599: app.use('/api/zayrovix', createZayrovixRouter(db, scraper));
600: app.use('/api/ocerex', createOcerexRouter(db, scraper));
601: app.use('/api/customer', createCustomerRouter(db));
602: app.use('/api/assistant', createAssistantRouter(db, scraper));
603: app.use('/api/voice', createAssistantRouter(db, scraper));
604: app.use('/api/public', createPublicRouter(db));
605: app.use('/api/v1/aywebs', createAyWebsRouter(db, scraper));
606: /*
607:  * S Base — recherche marchande 1688 via Apify (fournisseur unique depuis le
608:  * 26/11/2026), volontairement SÉPARÉE d'AYWEBs et de Z Lens. Le moteur de prix est celui de la
609:  * maison : on lui passe seulement de quoi lire ses règles (aucune écriture, aucune
610:  * commande créée par S Base).
611:  */
612: app.use('/api/sbase', createSbaseRouter({
613:   getPricingRules: () => db.getPricingRules(),
614:   /* عقد توفر المتغيّرات: ما تثبته فiche S Base من المصدر يُسجَّل — فيُقبل
615:      اختيار الزبون (لون/مقاس) عند الإضافة لأن التوفر قرأ فعلاً، لا تساهلاً. */
616:   recordVariantContract: (productKey, contract, checkedAt) =>
617:     recordVariantContract(productKey, contract, checkedAt),
618:   /* حارس الميزانية اليومية (P1-A(a) — D22 v1.1، اعتماد المالك 28/11/2026):
619:      سجل يومي محفوظ في جدول `settings` القائم (صفر migrations) بنمط
620:      check-and-reserve — يبقى عبر restart. بلا SBASE_DAILY_BUDGET_USD (أو
621:      قيمة ≤ 0): لا حارس — السلوك مطابق لما قبل التنفيذ حرفياً. */
622:   ...(readSbaseBudgetCapUsd(process.env.SBASE_DAILY_BUDGET_USD) !== null
623:     ? { checkBudget: createSbaseBudgetGuard(db, { capUsd: readSbaseBudgetCapUsd(process.env.SBASE_DAILY_BUDGET_USD) as number }) }
624:     : {}),
625: }));
626: app.use('/api', createApiRouter(db, scraper, visionExtractor));
627: 
628: app.use('/api/zsourcing', createZSourcingRouter(db));
629: /* المرحلة 9 من أمر Z Sourcing: أدوات MCP لCLEAN فوق خدماتنا — JSON-RPC 2.0
630:    على /api/zsourcing/mcp، والمفتاح يبقى على الخادم، والمزوّد قابل للتبديل. */
631: app.use('/api/zsourcing/mcp', createZsourcingMcpRouter());
632: 
633: /*
634:  * Diagnostic passerelle carte — LECTURE SEULE, SANS SECRET.
635:  *
```

## E11 — src/admin/routes.ts
SHA256 0758ee98aa37798c11dc002bba0e4c980cb58577799e6161f3dd7316aa2d2447
```text
550:   return `"${string.replace(/"/g, '""')}"`;
551: }
552: 
553: export function createAdminRouter(
554:   db: QatafoDatabase,
555:   arrivalIngestionDependencies: ArrivalIngestionDependencies = {},
556: ): Router {
557:   const router = Router();
558:   ensureBootstrapAdmin(db);
559:   cleanupExpiredSessions(db);
560: 
561:   const loginThrottle = createLoginThrottle();
562:   router.post('/auth/login', (req, res) => {
563:     res.set('Cache-Control', 'private, no-store');
564:     const fetchSite = req.get('Sec-Fetch-Site');
565:     if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
566:       return res.status(403).json({ success: false, error: 'Connexion refusée depuis cette origine.' });
567:     }
568:     const key = req.ip || 'unknown';
569:     const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
570:     const email = rawEmail.length <= 254 ? rawEmail.trim().toLowerCase() : '';
571:     const password = typeof req.body?.password === 'string' && req.body.password.length <= 1024 ? req.body.password : '';
572:     const retry = loginThrottle.wait(key, email);
573:     if (retry) return res.set('Retry-After', String(retry)).status(429)
574:       .json({ success: false, error: 'Trop de tentatives. Réessayez dans quelques minutes.' });
575:     const user = email && password ? db.get<any>('SELECT * FROM admin_users WHERE email=? AND active=1', email) : null;
576:     const valid = password ? verifyPassword(password, user?.password_hash ?? dummyLoginHash) : false;
577:     if (!user || !valid) {
578:       loginThrottle.failure(key, email);
579:       return res.status(401).json({ success: false, error: 'Email ou mot de passe incorrect.' });
580:     }
581:     const second = checkLoginSecondFactor(db, user, req.body);
582:     if ('code' in second) {
583:       // A challenge also consumes the network budget to bound password verification work.
584:       loginThrottle.failure(key, second.code === 'TOTP_INVALID' ? email : '');
585:       return res.status(401).json({ success: false, code: second.code, error: second.error });
586:     }
587:     loginThrottle.success(key, email);
588:     if ('method' in second && second.method === 'recovery') {
589:       writeAuditEvent(db, {
590:         actor: { id: user.id, name: user.name, ipAddress: req.ip || null },
591:         action: 'LOGIN_RECOVERY_CODE', module: 'USERS', resource: { id: user.id },
592:         oldValues: null, newValues: null, context: auditContextFromAdminRequest(req),
593:       });
594:     }
595:     const session = createAdminSession(db, user, Number(user.totp_enabled) === 1);
596:     setAdminCookie(res, session.token);
597:     res.json({
598:       success: true,
599:       data: {
600:         user: {
601:           id: user.id,
602:           email: user.email,
603:           name: user.name,
604:           role: user.role,
605:           permissions: permissionsForRole(user.role as AdminRole),
606:         },
607:         csrfToken: session.csrfToken,
608:         expiresAt: session.expiresAt,
609:       },
610:     });
611:   });
612: 
613:   router.get('/auth/me', (req, res) => {
614:     res.set('Cache-Control', 'private, no-store');
615:     const identity = resolveAdmin(db, req);
616:     if (!identity) {
617:       clearAdminCookie(res);
618:       return res.status(401).json({ success: false, error: 'Non authentifié.' });
619:     }
620:     const csrfToken = rotateCsrfToken(db, req);
621:     res.json({ success: true, data: { user: { id: identity.id, email: identity.email, name: identity.name, role: identity.role, permissions: identity.permissions }, csrfToken } });
622:   });
623: 
624:   router.use('/arrival-ingestion', createArrivalIngestionRouter(db, arrivalIngestionDependencies));
625:   // ERP Core (P1): modules registry, employees, organization, permissions, audit, events.
626:   router.use('/core', createErpCoreRouter(db));
627:   // Catalogue (P2.1): produits, variantes/SKU, catégories, marques, médias, attributs.
628:   // Un nouveau préfixe — aucune route existante n'est déplacée ni renommée.
629:   router.use('/catalogue', createCatalogueRouter(db));
630:   // P2.2 — Stock : surface additive du back-office (`/api/admin/inventory/*`), gardée par
631:   // la matrice `inventory:*`. Rien d'existant n'est redirigé ni réécrit ici.
632:   router.use('/inventory', createInventoryRouter(db));
633:   // P2.3 — Achats : surface additive (`/api/admin/purchasing/*`), gardée par la matrice
634:   // `purchasing:*`. Le lien avec `arrival-ingestion` se fait par mes propres colonnes
635:   // (`purchase_orders.arrival_id`, `goods_receipts.arrival_id`) : aucune table du CRM n'est modifiée.
636:   router.use('/purchasing', createPurchasingRouter(db));
637:   // AYWEBs (§31) : section du back-office existant, jamais une seconde console.
638:   router.use('/aywebs', createAyWebsAdminRouter(db));
639:   // CRM 360 (E1/E2) : fiches relationnelles, contacts, relations, activités, tâches &
640:   // follow-ups, notes, issues/support, communications, timeline et tableau de bord —
641:   // surface additive `/api/admin/crm/*`, gardée par la matrice `crm360:*`.
642:   router.use('/crm', createCrmRouter(db));
643:   router.use('/finance', createFinanceRouter(db));
644:   router.use('/connections', createConnectionsRouter(db));
645:   // Back Office (P2.0): coquille + framework de ressources. Uniquement de la LECTURE : la
646:   // coquille décrit l'espace de travail (navigation, descripteurs, recherche, capacités) et ne
647:   // déplace aucune écriture. Le moteur générique s'y enregistre lui-même, source unique.
648:   router.use('/back-office', createBackOfficeRouter(db));
649: 
650: 
```
```text
1250:       flag(body.autoplay, existing.autoplay === 1) ? 1 : 0,
1251:       clamped(body.autoplayIntervalMs, Number(existing.autoplay_interval_ms) || 5000, 1000, 60000),
1252:       clamped(body.transitionMs, Number(existing.transition_ms) || 300, 100, 2000),
1253:       flag(body.paginationVisible, existing.pagination_visible !== 0) ? 1 : 0,
1254:       new Date().toISOString());
1255:     res.json({ success: true, data: carouselSettingsRowForApi(db.get<any>("SELECT * FROM hero_carousel_settings WHERE id='global'")) });
1256:   });
1257: 
1258:   router.post('/auth/logout', requireAdmin(db), (req, res) => {
1259:     destroySession(db, req);
1260:     clearAdminCookie(res);
1261:     res.json({ success: true });
1262:   });
1263: 
1264:   registerTwoFactorRoutes(router, db, (req, action, entityId) => audit(db, req, action, 'USERS', entityId, null, null));
1265: 
1266:   router.post('/auth/change-password', requireAdmin(db), (req, res) => {
1267:     const currentPassword = String(req.body?.currentPassword || '');
1268:     const nextPassword = String(req.body?.newPassword || '');
1269:     if (nextPassword.length < 12) return res.status(400).json({ success: false, error: 'Le nouveau mot de passe doit contenir au moins 12 caractères.' });
1270:     const actor = admin(req);
1271:     const user = db.get<any>('SELECT * FROM admin_users WHERE id=?', actor.id);
1272:     if (!user || !verifyPassword(currentPassword, user.password_hash)) return res.status(400).json({ success: false, error: 'Mot de passe actuel incorrect.' });
1273:     db.run('UPDATE admin_users SET password_hash=?, updated_at=? WHERE id=?', hashPassword(nextPassword), new Date().toISOString(), actor.id);
1274:     db.run('DELETE FROM admin_sessions WHERE user_id=?', actor.id);
1275:     clearAdminCookie(res);
1276:     audit(db, req, 'CHANGE_PASSWORD', 'USERS', actor.id, null, null);
1277:     res.json({ success: true });
1278:   });
1279: 
1280:   router.get('/dashboard', requireAdmin(db, 'dashboard:read'), (req, res) => {
1281:     res.set('Cache-Control', 'private, no-store');
1282:     if (!hasPermission(admin(req).role, 'commerce:read')) return res.json({ success: true, data: { scope: 'workspace' } });
1283:     const range = Math.min(Math.max(Number(req.query.days) || 30, 7), 365);
1284:     const since = new Date(Date.now() - range * 86400000).toISOString();
1285:     const previousSince = new Date(Date.now() - range * 2 * 86400000).toISOString();
1286:     const metrics = db.get<any>(`SELECT COUNT(*) orders, COALESCE(SUM(total_tnd),0) revenue,
1287:       COUNT(DISTINCT customer_id) customers, COALESCE(AVG(total_tnd),0) average_basket
1288:       FROM orders WHERE created_at>=? AND status!='CANCELLED'`, since);
1289:     const previous = db.get<any>(`SELECT COUNT(*) orders, COALESCE(SUM(total_tnd),0) revenue,
1290:       COUNT(DISTINCT customer_id) customers, COALESCE(AVG(total_tnd),0) average_basket
```

## E12 — src/erp-core/events.ts
SHA256 66030ecfefbb257cb1872792255519d25d910e4831561f42f78d9f904c624751
```text
1: /**
2:  * ZAYROVI ERP Core — Central event foundation (P1).
3:  *
4:  * No queue, no broker: an in-process typed bus plus a durable `erp_events`
5:  * record so that "what happened" is queryable before any consumer exists.
6:  * Consumers are registered at boot; the audit writer feeds domain events from
7:  * audited mutations so order/payment/content changes are observable today.
8:  */
9: import { randomUUID } from 'node:crypto';
10: import type { QatafoDatabase } from '../db/database';
11: 
12: export const ERP_EVENTS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS erp_events (
13:   id TEXT PRIMARY KEY,
14:   event_name TEXT NOT NULL,
15:   module_key TEXT NOT NULL,
16:   resource_type TEXT,
17:   resource_id TEXT,
18:   payload TEXT NOT NULL DEFAULT '{}',
19:   origin TEXT NOT NULL DEFAULT 'audit',
20:   created_at TEXT NOT NULL
21: );
22: CREATE INDEX IF NOT EXISTS idx_erp_events_name ON erp_events(event_name, created_at DESC);
23: CREATE INDEX IF NOT EXISTS idx_erp_events_resource ON erp_events(resource_type, resource_id, created_at DESC);`;
24: 
25: export interface ErpEvent {
26:   name: string;
27:   module: string;
28:   resourceType?: string | null;
29:   resourceId?: string | null;
30:   payload?: Record<string, unknown>;
31:   occurredAt?: string;
32: }
33: 
34: type EventHandler = (event: ErpEvent) => void;
35: 
36: const handlers = new Map<string, Set<EventHandler>>();
37: const wildcardHandlers = new Set<EventHandler>();
38: 
39: export function onErpEvent(eventName: string, handler: EventHandler): () => void {
40:   if (!handlers.has(eventName)) handlers.set(eventName, new Set());
41:   handlers.get(eventName)!.add(handler);
42:   return () => handlers.get(eventName)?.delete(handler);
43: }
44: 
45: export function onAnyErpEvent(handler: EventHandler): () => void {
46:   wildcardHandlers.add(handler);
47:   return () => wildcardHandlers.delete(handler);
48: }
49: 
50: /** Records the event durably, then notifies in-process handlers. Never throws. */
51: export function emitErpEvent(db: QatafoDatabase, event: ErpEvent): void {
52:   const occurredAt = event.occurredAt || new Date().toISOString();
53:   try {
54:     db.run(`INSERT INTO erp_events (id,event_name,module_key,resource_type,resource_id,payload,origin,created_at)
55:       VALUES (?,?,?,?,?,?,?,?)`, `evt_${randomUUID()}`, String(event.name).slice(0, 80), String(event.module).slice(0, 40),
56:     event.resourceType ? String(event.resourceType).slice(0, 60) : null, event.resourceId ? String(event.resourceId).slice(0, 80) : null,
57:     JSON.stringify(event.payload ?? {}).slice(0, 20_000), 'audit', occurredAt);
58:   } catch { /* an event must never break a business transaction */ }
59:   for (const handler of handlers.get(event.name) ?? []) {
60:     try { handler({ ...event, occurredAt }); } catch { /* consumer isolation */ }
61:   }
62:   for (const handler of wildcardHandlers) {
63:     try { handler({ ...event, occurredAt }); } catch { /* consumer isolation */ }
64:   }
65: }
66: 
67: let eventsSchemaReady = new WeakSet<object>();
68: 
69: /** Idempotent: emitErpEvent stays safe even if called before bootstrap. */
70: export function ensureEventsSchemaIfMissing(db: QatafoDatabase): void {
71:   if (eventsSchemaReady.has(db)) return;
72:   db.runSchema(ERP_EVENTS_TABLE_SQL);
73:   eventsSchemaReady.add(db);
74: }
75: 
76: export function listErpEvents(db: QatafoDatabase, limit = 50, moduleName?: string) {
77:   const cap = Math.max(1, Math.min(200, Number(limit) || 50));
78:   if (moduleName) {
79:     return db.all<any>('SELECT * FROM erp_events WHERE module_key=? ORDER BY created_at DESC LIMIT ?', moduleName, cap);
80:   }
81:   return db.all<any>('SELECT * FROM erp_events ORDER BY created_at DESC LIMIT ?', cap);
82: }
```

## E13 — src/purchasing/receipts.ts
SHA256 6d4d9144c68bf61d16a29f275721befba88499ac506c08db99d5fc53aa8be4c5
```text
1: /**
2:  * ZAYROVI Purchasing (P2.3) — réceptions de marchandise.
3:  *
4:  * **Ce fichier est le seul endroit du module qui fait bouger une quantité**, et il ne le fait
5:  * pas à sa façon : il appelle `recordMovement` du module Stock (P2.2), qui est l'unique écriture
6:  * des quantités dans tout le back-office. Aucun `UPDATE inventory_*` ici — la règle est tenue par
7:  * un test qui lit le texte source de ce module.
8:  *
9:  * Quatre règles métier :
10:  *  • réception **partielle** normale : un bon ne couvre qu'une partie de la commande ;
11:  *  • **sur-réception refusée** : on ne reçoit pas plus que ce qui est engagé (la borne est
12:  *  calculée depuis les bons déjà POSTÉS, jamais depuis une colonne « reçus ») ;
13:  *  • qualité : `GOOD` entre en stock ; `DAMAGED` entre **puis sort** (deux mouvements — ce qui
14:  *  est physiquement arrivé doit apparaître dans le journal) ; `REJECTED` n'entre pas (refusé au
15:  *  quai) et ne compte pas comme reçu, donc la ligne reste à re-réceptionner ;
16:  *  • un bon `POSTED` est **immuable** : une erreur se corrige par un mouvement ADJUST côté stock.
17:  *
18:  * Le bon (DRAFT) est un brouillon papier : rien ne bouge avant l'affichage. Tout l'affichage
19:  * tient dans un `withSavepoint`, donc un refus en plein milieu laisse le stock intact.
20:  */
21: import { randomUUID } from 'node:crypto';
22: import type { QatafoDatabase } from '../db/database';
23: import { nextSequenceNumber } from '../erp-core/sequences';
24: import { withSavepoint } from '../db/savepoint';
25: import { createStockItem, recordMovement } from '../inventory/stock';
26: import { auditPurchasing, auditPurchasingTransition, purchasingContext, type PurchasingActor } from './audit';
27: import { MAX_LINES_PER_ORDER, PURCHASING_ERRORS, RECEIPT_QUALITIES, type ReceiptQuality } from './types';
28: import { invalid, isIdentifier, lineQuantityField, paginationOf, propagate, qualityField, receiptLocationField, sortOf, textField } from './validation';
29: import type { Result } from './orders';
30: 
31: const RECEIPT_SELECT = `
32:   SELECT r.id, r.receipt_number, r.purchase_order_id, r.arrival_id, r.status, r.location, r.note,
33:          r.received_at, r.posted_at, r.posted_by, r.discard_reason, r.created_at, r.updated_at,
34:          po.po_number, po.currency, po.exchange_rate, po.status AS order_status,
35:          s.name AS supplier_name, s.code AS supplier_code,
36:          a.name AS arrival_name,
37:          (SELECT COALESCE(SUM(rl.quantity), 0) FROM goods_receipt_lines rl WHERE rl.receipt_id = r.id) AS units,
38:          (SELECT COALESCE(SUM(rl.quantity * l.unit_cost), 0)
39:             FROM goods_receipt_lines rl JOIN purchase_order_lines l ON l.id = rl.purchase_order_line_id
40:            WHERE rl.receipt_id = r.id) AS cost
41:   FROM goods_receipts r
42:   JOIN purchase_orders po ON po.id = r.purchase_order_id
```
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
386:     context,
387:   });
388:   return getReceipt(db, current.id);
```

## E14 — src/inventory/stock.ts
SHA256 e97b22440f49b435a9ab29fa55b78f918a9e27c87f41fbb3e84565bc3ead1fb6
```text
1: /**
2:  * ZAYROVI Inventory (P2.2) — lignes de stock et mouvements.
3:  *
4:  * Ce fichier est la seule écriture du stock : ni la coquille, ni un écran, ni un futur
5:  * module Achats ne touchent `inventory_stock_items` sans passer par ici. Trois
6:  * invariants y sont tenus, et aucun n'est « de confiance » :
7:  *  • une quantité ne descend jamais sous zéro — vérifié avant l'écriture, et `CHECK`
8:  *    en base pour tout autre écriveur ;
9:  *  • `inventory_stock_movements` est append-only : aucun UPDATE, aucun DELETE ; une
10:  *    erreur se corrige par un mouvement de plus ;
11:  *  • le mouvement et la quantité sont écrits dans le même point de sauvegarde, donc un
12:  *    échec au milieu laisse le stock exactement où il était.
13:  *
14:  * `QatafoDatabase` n'expose pas de transaction publique ; un `SAVEPOINT` est l'idiome
15:  * SQLite qui marche aussi bien au niveau racine qu'imbriqué dans une transaction déjà
16:  * ouverte (appel futur depuis un job), contrairement à `BEGIN`.
17:  */
18: import { randomUUID } from 'node:crypto';
19: import type { QatafoDatabase } from '../db/database';
20: import { auditInventory, type InventoryActor, type InventoryAuditInput } from './audit';
21: import { isIdentifier, paginationOf, sortOf } from './validation';
22: import { INVENTORY_ERRORS, MAX_MOVEMENT_QUANTITY } from './types';
23: 
24: /**
25:  * Forme plate (comme `Check` du catalogue) : avec `strict: false`, une union discriminée
26:  * ne se réduit pas, et chaque appelant finirait par un `!`. On teste `ok`, puis on lit
27:  * `value` (succès) ou `code`/`message` (refus).
28:  */
29: export interface StockResult<T> { ok: boolean; value?: T; code?: string; message?: string }
30: 
31: type Result<T> = StockResult<T>;
32: 
33: function fail(code: string, message: string): Result<never> {
34:   return { ok: false, code, message };
35: }
36: 
37: /**
38:  * Transaction imbriquable : l'idiome vit désormais dans `src/db/savepoint.ts` (le module
39:  * Achats en a eu besoin et ne devait pas en recopier une seconde version). Ré-exporté pour
40:  * que les appelants du stock n'aient pas à bouger.
41:  */
42: import { withSavepoint } from '../db/savepoint';
43: export { withSavepoint };
44: 
45: const STOCK_SELECT = `
46:   SELECT item.id, item.product_id, item.variant_id, item.location, item.quantity, item.reorder_point,
47:          item.status, item.last_movement_at, item.created_at, item.updated_at,
48:          product.name AS product_name, product.product_code AS product_code, product.slug AS product_slug,
49:          variant.sku AS sku, variant.size AS variant_size, variant.color AS variant_color
50:   FROM inventory_stock_items item
51:   LEFT JOIN products product ON product.id = item.product_id
52:   LEFT JOIN catalogue_variants variant ON variant.id = item.variant_id`;
53: 
54: const STOCK_SORTS = ['quantity', 'reorder_point', 'location', 'product_name', 'last_movement_at', 'updated_at'] as const;
55: 
56: export interface StockListQuery {
57:   search?: unknown; location?: unknown; status?: unknown; low?: unknown;
58:   productId?: unknown; page?: unknown; pageSize?: unknown; page_size?: unknown;
59:   sort?: unknown; direction?: unknown;
60: }
61: 
62: /** État dérivé, jamais stocké : « bas » et « vide » sont des lectures, pas des colonnes. */
```

## E15 — src/finance/routes.ts
SHA256 08a5297f833d47bade01a6a43ae198edf86239b65d019a56ef5015fac2b9b534
```text
1: import { Router } from 'express';
2: import { auditActorFromRequest, auditContextFromAdminRequest, recordAdminAudit } from '../admin/audit';
3: import { hasPermission } from '../admin/permissions';
4: import { requireAdmin, type AdminIdentity } from '../admin/auth';
5: import type { QatafoDatabase } from '../db/database';
6: import { createGiftCardLabRouter } from './giftCardLab';
7: import { parseRegisterQuery, readRegister } from './transactionRegister';
8: 
9: export function createFinanceRouter(db: QatafoDatabase) {
10:   const router = Router();
11:   router.use('/gift-card-specimens', createGiftCardLabRouter(db));
12:   router.get('/transactions', (req, res, next) => {
13:     res.set('Cache-Control', 'private, no-store');
14:     next();
15:   }, requireAdmin(db), (req, res) => {
16:     const actor = auditActorFromRequest(req);
17:     const auditOptions = { resourceType: 'payment_transaction', context: auditContextFromAdminRequest(req) };
18:     if (!hasPermission((req as typeof req & { admin: AdminIdentity }).admin.role, 'reports:read')) {
19:       recordAdminAudit(db, actor, 'ACCESS_DENIED', 'FINANCE', null, null, { screen: 'transaction-register' }, auditOptions);
20:       return res.status(403).json({ success: false, error: 'Vous ne disposez pas de cette permission.' });
21:     }
22:     const filter = parseRegisterQuery(req.query as Record<string, unknown>);
23:     if (!filter) return res.status(400).json({ success: false, error: 'Filtres du registre invalides.' });
24:     const data = readRegister(db, filter);
25:     recordAdminAudit(db, actor, 'ACCESS', 'FINANCE', null, null,
26:       { screen: 'transaction-register', page: filter.page, days: filter.days, rowCount: data.rows.length },
27:       auditOptions);
28:     return res.json({ success: true, data });
29:   });
30:   return router;
31: }
```

## E16 — client/src/admin/FinanceWorkspace.tsx
SHA256 a13f3d40cfb6c6c2fed2e8ad1873e6ce511dac43169db91566db2885ed03335e
```text
1: import React, { useEffect, useState } from 'react';
2: import { AlertCircle, CreditCard } from '../components/QatafoIcons';
3: import { OfficeIcon } from '../design/admin/OfficeIcon';
4: import { OfficeListToolbar } from '../design/admin/OfficeListToolbar';
5: import { OfficeViewSwitch } from '../design/admin/OfficeViewSwitch';
6: import { FinanceGiftCardLab } from './FinanceGiftCardLab';
7: import { adminApi, queryString } from './api';
8: import { Button, DataTable, Field, PageHeader, Pagination, Select, StatusBadge } from './components';
9: import { useOfficeText } from './back-office/OfficeLocale';
10: import { formatDate, formatMoney, options } from './back-office/resource-ui';
11: import type { BackOfficeRenderContext } from './back-office/BackOfficeShell';
12: import { FINANCE_REGISTER_PERIODS, FINANCE_TRANSACTION_STATUSES, type FinanceRegisterResult, type FinanceRegisterRow } from '../../../shared/financeTransactionRegister';
13: 
14: export function FinanceWorkspace({ navigate, canRead, canWrite, renderReports }: { navigate: BackOfficeRenderContext['navigate']; canRead: boolean; canWrite: boolean; renderReports: () => React.ReactNode }) {
15:   const t = useOfficeText();
16:   const [view, setView] = useState<'reports' | 'register' | 'gifts'>('reports');
17:   if (!canRead) return <p role="alert">{t('Ce module exige le droit de lecture des rapports.', 'القسم هذا يلزمو صلاحية قراءة التقارير.')}</p>;
18:   return <>
19:     <OfficeViewSwitch label={t('Vues de la finance', 'طرق عرض المالية')} value={view} onChange={setView} options={[
20:       { value: 'reports', icon: 'analytics', label: t('Rapports et dépenses', 'التقارير والمصاريف') },
21:       { value: 'register', icon: 'table', label: t('Registre des transactions', 'سجل المعاملات') },
22:       { value: 'gifts', icon: 'finance', label: t('Cartes cadeaux', 'بطاقات الهدايا') },
23:     ]} />
24:     {view === 'register' ? <TransactionRegister navigate={navigate} /> : view === 'gifts' ? <FinanceGiftCardLab canWrite={canWrite} /> : renderReports()}
25:   </>;
26: }
27: 
28: const DEFAULT_FILTERS = { days: '30', status: '', reference: '' };
29: 
30: function TransactionRegister({ navigate }: { navigate: BackOfficeRenderContext['navigate'] }) {
31:   const t = useOfficeText();
32:   const [draft, setDraft] = useState(DEFAULT_FILTERS);
33:   const [filter, setFilter] = useState({ ...DEFAULT_FILTERS, page: 1 });
34:   const [result, setResult] = useState<FinanceRegisterResult | null>(null);
35:   const [error, setError] = useState('');
36:   const [loading, setLoading] = useState(true);
37:   const [revision, setRevision] = useState(0);
38:   useEffect(() => {
39:     const controller = new AbortController();
40:     setLoading(true); setResult(null); setError('');
41:     adminApi<{ data: FinanceRegisterResult }>(`/finance/transactions?${queryString(filter)}`, { signal: controller.signal })
42:       .then(response => { if (!controller.signal.aborted) setResult(response.data); })
43:       .catch(reason => { if (!controller.signal.aborted) setError(reason.message); })
44:       .finally(() => { if (!controller.signal.aborted) setLoading(false); });
45:     return () => controller.abort();
46:   }, [filter, revision]);
47:   return <>
48:     <PageHeader title={t('Registre des transactions', 'سجل المعاملات')} eyebrow="ZAYROVI FINANCE"
49:       description={t('Consultez les tentatives enregistrées par date de création, sans modifier les paiements.', 'شوف محاولات الدفع المسجّلة حسب تاريخ الإنشاء، من غير تعديل الدفوعات.')} />
50:     <p className="bo-notice"><AlertCircle size={18} /><span>{t('Lecture seule : ce registre opérationnel ne représente ni le solde bancaire ni un rapprochement.', 'قراءة فقط: السجل هذا موش رصيد بنكي ولا مطابقة مع كشف حساب.')}</span></p>
51:     <section className="admin-list-card office-finance-register">
52:       <form onSubmit={event => { event.preventDefault(); setFilter({ ...draft, page: 1 }); }}>
53:         <OfficeListToolbar label={t('Filtres du registre', 'فلاتر السجل')} trailing={<>
54:           <Button type="button" variant="ghost" onClick={() => { setDraft(DEFAULT_FILTERS); setFilter({ ...DEFAULT_FILTERS, page: 1 }); }}>{t('Réinitialiser', 'فسّخ الفلاتر')}</Button>
55:           <Button type="submit" disabled={loading}>{t('Appliquer', 'طبّق')}</Button>
56:         </>}>
57:           <Field label={t('Référence exacte', 'المرجع الكامل')}><input dir="ltr" maxLength={80} pattern="[A-Za-z0-9_\\-]*" placeholder="TXN… / AYR…" value={draft.reference} onChange={event => setDraft({ ...draft, reference: event.target.value.trim() })} /></Field>
58:           <Field label={t('Période', 'الفترة')}><Select aria-label={t('Période', 'الفترة')} value={draft.days} onChange={event => setDraft({ ...draft, days: event.target.value })} options={FINANCE_REGISTER_PERIODS.map(value => ({ value: String(value), label: t(`${value} jours`, `${value} يوم`) }))} /></Field>
```

## E17 — src/aywebs/adminRoutes.ts
SHA256 d39ce12a10b91d68a04781d609a593623df237963ad041a1b0441fe4297de8d9
```text
453:   router.get('/events', ...requireAyWebsAdmin(db, 'read'), wrap((req, res) => {
454:     const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
455:     const eventName = String(req.query.event || '').trim();
456:     res.json({ success: true, data: listAyWebsDomainEvents(db, { limit, ...(eventName ? { eventName } : {}) }) });
457:   }));
458: 
459:   /* ---- Warehouse / Consolidation / Shipping : phases 6-8 (§48) ---- */
460:   const notImplemented = (what: string) => wrap((_req, res) => {
461:     res.status(501).json({
462:       success: false,
463:       code: 'NOT_IMPLEMENTED',
464:       error: `${what} n’est pas encore disponible : aucune donnée simulée n’est renvoyée.`,
465:       error_contract: {
466:         errorCode: 'NOT_IMPLEMENTED',
467:         userMessage: `${what} n’est pas encore disponible.`,
468:         technicalMessage: 'Master Order phases 6-8 : procurement physique, entrepôt, groupement, expédition',
469:         recoverable: false,
470:         retryAllowed: false,
471:         requiredAction: 'WAIT_FOR_REVIEW',
472:       },
473:     });
474:   });
475: 
476:   router.get('/warehouse', ...requireAyWebsAdmin(db, 'read'), notImplemented('Le suivi entrepôt AyWebs'));
477:   router.get('/consolidation', ...requireAyWebsAdmin(db, 'read'), notImplemented('Le groupement de colis AyWebs'));
478:   router.get('/shipping', ...requireAyWebsAdmin(db, 'read'), notImplemented('L’expédition internationale AyWebs'));
```

## E18 — shared/identityPolicy.ts
SHA256 a377d7a93da84b44dcb8006f133ed4b684d4e44343560e10460a744a5bf272e5
```text
1: import { BRAND, FONT_STACK } from './brand.generated';
2: 
3: const record = (value: unknown): Record<string, unknown> =>
4:   value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
5: 
6: /** Oranges de marque des chartes retirées : #FF6900 (« Zalando », P4/T1), #FF7900 (ZAYROVI A v3),
7:  * #FE7003 et #FF7A00 (avant P4/T1). Ils restent écrits dans des réglages CMS déjà persistés et dans
8:  * les graines de la base ; ils ne sont plus l'identité depuis la palette officielle du 2026-11-06
9:  * (noir #0A0A0A · blanc #FFFFFF · gris clair #F2F2F2 · jaune « Za. » #F2AE00 réservé à l'achat, v5.0.0 du 18/11). */
10: const LEGACY_BRAND_ORANGES = new Set(['#ff6900', '#ff7900', '#fe7003', '#ff7a00']);
11: 
12: /** Retired brand palette only; never applied to merchandise colour options or photographs.
13:  * Historical step (rebrand_blue_v1, 14/11): purple family -> blue family. Kept verbatim for that migration. */
14: export const RETIRED_BRAND_PURPLES: Record<string, string> = {
15:   '#571ef6': '#0A63F5', '#c5b2f4': '#DCE8FE', '#491acc': '#0A53CB', '#926df9': '#78A9FA',
16: };
17: /** v5.0.0 (owner, 18/11/2026 — approved mock-up v2): NO blue anywhere. The blue family (and the purple family before
18:  * it) is read as ink: action/accent -> ink #0A0A0A, hover -> #333333, soft -> light grey #F2F2F2, on-dark -> white. */
19: export const RETIRED_BRAND_BLUES: Record<string, string> = {
20:   '#0a63f5': '#0A0A0A', '#0a53cb': '#333333', '#0b57cf': '#0A0A0A', '#dce8fe': '#F2F2F2', '#78a9fa': '#FFFFFF', '#0b2d72': '#0A0A0A',
21: };
22: /** Every retired brand colour -> its current successor (purples go straight to ink). */
23: export const RETIRED_BRAND_COLORS: Record<string, string> = {
24:   ...RETIRED_BRAND_BLUES,
25:   ...Object.fromEntries(Object.entries(RETIRED_BRAND_PURPLES).map(([purple, blue]) => [purple, RETIRED_BRAND_BLUES[blue.toLowerCase()]])),
26: };
27: export function migrateBrandColor(value: unknown): string {
28:   const text = String(value ?? '').trim();
29:   return RETIRED_BRAND_COLORS[text.toLowerCase()] ?? text;
30: }
31: function migrateBrandConfig(value: unknown): any {
32:   if (Array.isArray(value)) return value.map(migrateBrandConfig);
33:   if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, migrateBrandConfig(item)]));
34:   return typeof value === 'string' ? (RETIRED_BRAND_COLORS[value.toLowerCase()] ?? value) : value;
35: }
36: 
37: export const isLegacyBrandOrange = (value: unknown): boolean =>
38:   LEGACY_BRAND_ORANGES.has(String(value ?? '').trim().toLowerCase());
39: 
40: /** Accent configurable (ex. section LENS de l'accueil) : vide ou ancien orange de marque ⇒ accent
41:  * officiel (encre) ; ancien violet / bleu ⇒ encre ; toute autre couleur choisie par l'administration est conservée telle quelle. */
42: export function brandAccentColor(value: unknown): string {
43:   const text = String(value ?? '').trim();
44:   return !text || isLegacyBrandOrange(text) ? BRAND.colors.accent : migrateBrandColor(text);
45: }
46: 
47: /** Brand-owned fields cannot be replaced by legacy CMS data, imported data or an API response.
48:  * Read adapter only: preserves business content/layout and does not rewrite stored rows.
49:  * The retired brand oranges, purples and blues are read as their official successors: accent and
50:  * active icons become the ink accent; a full-bleed section painted in the old orange becomes the
```

## E19 — client/src/design/tokens.css
SHA256 97836b86194cf076f72d2f374731ffc77c5c993f8ab8cbd511a3676719b55245
```text
1: /* ZAYROVI DESIGN SYSTEM v1.1 — legacy compatibility tokens for screens outside
2:    CustomerIdentity (notably the admin). Customer-facing v3.1 values are authored
3:    in editorial/identity.json and injected by customerTheme.ts. The legacy aliases
4:    below must not override that customer-scoped identity.
5:    Charte v5.0.0 (« Za. », maquette v2 approuvée le 18/11/2026) — noir #0A0A0A, blanc #FFFFFF,
6:    gris clair #F2F2F2, jaune #F2AE00. PLUS AUCUN BLEU (app, site, pied de page, AYWEBs).
7: 
8:    1. UNE SEULE ÉCHELLE NEUTRE (P0 de P4/T2, exécuté) :
9:       #FFFFFF canvas · #F8F9FA surface · #EAEAEA filet · #111111 encre ·
10:       #666666 encre secondaire · #0A0A0A surface sombre premium · #3F3F46
11:       élément doux sur sombre. Toute l'échelle slate héritée
12:       (#111318/#1d2130/#6b7280/#f8f9fe/#e2e8f0/#5b6472/#050505) est absorbée ;
13:       les anciens noms survivent UNIQUEMENT comme alias sans valeur propre.
14:    2. L'ACTION est ENCRE : boutons, liens (soulignés), onglet actif, contour d'une
15:       option choisie, focus, interrupteurs et cases. Fond d'une option choisie :
16:       gris clair #F2F2F2. Le JAUNE (--zayrovi-buy) est réservé aux boutons d'ACHAT
17:       (ajouter au panier, Commander, payer), libellé NOIR, et reste ≤ 4 % d'un écran
18:       (identity.json → accentShare). Les anciens violet, bleu et orange relus dans
19:       les réglages CMS deviennent l'encre (shared/identityPolicy.ts).
20:    3. Le NOIR (#0A0A0A) est l'encre premium des SURFACES : hero, announcement
21:       bar, coquille Lens, rails. Jamais une dixième nuance de noir.
22:    4. États : vert (#15803D) succès, rouge (#DC2626) erreur, neutre sinon.
23:       Le token --zayrovi-warning (kهرماني) est supprimé : 0 usage UI (P4/T2 §1.2).
24:    5. Rayons : 12 px contrôle · 16 px carte · 999 px chip. Ombres : xs/card/
25:       overlay (+dark). Mouvement : 140/200/320 ms, ease-out (.22, 1, .36, 1).
26:       Documentation complète : docs/DESIGN_SYSTEM.md. */
27: @theme inline {
28:   --color-brand: var(--zayrovi-primary);
29:   --color-brand-dark: var(--zayrovi-primary-dark);
```

## E20 — AGENTS.md
SHA256 774025c249121a4f8d28babdfd605aeb472ba0555b3a3fe7f8e6c9ada9a5fc2e
```text
1: # Development guidance for ZAYROVI
2: 
3: Read [the owner-approved development and evolution agreement](docs/architecture/DEVELOPMENT_AND_EVOLUTION_AR.md) before architectural changes or new features. It applies to human contributors and coding agents across this repository. See also the contributor link in README.md.
4: 
5: ## Required direction
6: 
7: - This is feature-building and experimentation, not a production launch. Continue implementing and testing functionality; do not force an infrastructure migration or microservices rewrite.
8: - Keep a modular application with explicit domain boundaries. Separate business logic from HTTP/UI and progressively contain database access within domain-specific modules. Reuse existing abstractions; do not introduce speculative framework layers.
9: - Existing SQLite calls, local filesystem storage and process-local state are not automatically PostgreSQL-, S3- or multi-instance-ready. Document real gaps. Add appropriate seams incrementally when touching those areas; do not claim configuration-only portability.
10: - Preserve behavior, pricing, authorization, transactions, public/private file boundaries and backwards compatibility. Refactor large mixed-responsibility files incrementally, not through unrelated broad rewrites.
11: - Bound expensive work and list growth. Test regressions and representative data growth as features are added. Distinguish functional tests, local benchmarks and actual production/device measurements; do not promise capacity or latency without evidence.
12: - Stronger CPU is not a substitute for these boundaries. Splitting workers, databases or services is a later, measured decision with contracts and migration/rollback planning.
13: 
14: ## Owner constraints
15: 
16: - Keep current hosting/storage configuration unless separately authorized. No purchases, paid-plan upgrades, database/file migration, destructive resets or deletion of content under the authority of this guidance alone.
17: - Stripe is test-only; the owner plans to remove it before release. Do not expand this into a live-payment implementation without a new decision.
18: - Protect experimental CMS/configuration data too. A later migration needs backups and a tested restore/rollback path.
19: 
20: For each delivery, state what changed, what was actually tested, and what remains unverified. Record materially different architectural decisions, their tradeoffs and owner approval rather than silently replacing this agreement.
21: 
22: ## Database changes
23: 
24: Consult [the schema inventory and staged backlog](docs/architecture/DATABASE_STRUCTURE_INVENTORY_AR.md). Run `npm run audit:database` and the schema/reopen/migration tests listed there when changing relationships, indexes or bootstrapping. New child-FK index gaps require an appropriate index or an explicitly justified review entry in `docs/architecture/database-index-review.json`; legacy entries are pending investigation, not proof of optimal indexing. Keep that backlog current when resolving gaps. Verify upgrades and preservation of existing data, not only creation of empty tables.
25: 
26: `runSchema` now rolls back its batch and propagates errors; use `IF NOT EXISTS` or explicit column checks, never depend on swallowed DDL errors. Its splitter supports simple DDL with quoted/comment semicolons, not trigger bodies or transaction-control statements. See [schema/restore safety](docs/architecture/SQLITE_SCHEMA_AND_RESTORE_SAFETY_AR.md). Test backup restoration only in isolation (`npm run backup:verify -- <backup-file>`); that command does not boot the app or verify uploads, and is not permission to overwrite a running database.
27: 
28: ## Current client scope (owner decision)
29: 
30: New client features and UI fixes target the mobile application. Website/client UI updates are paused until the owner makes a separate decision; do not mirror mobile changes into `client/` without approval. Shared backend work remains separately scoped and must preserve API contracts.
```

## E21 — docs/architecture/DEVELOPMENT_AND_EVOLUTION_AR.md
SHA256 7143384d8c4cb8e64356d97bbc1e3a7f7101f30e334532f258252dace6ae3d9f
```text
1: # اتفاق تطوير ZAYROVI والتحضير للتوسّع
2: 
3: **الحالة: توجّه وافق عليه صاحب المشروع وسجّله للمطوّرين اللاحقين.**
4: 
5: ## 1. المرحلة والهدف
6: 
7: نحن في مرحلة تصميم التطبيق وإضافة الوظائف وتجربتها، وليس إطلاق تشغيل تجاري. لا نؤخر البناء لشراء خدمات إنتاجية أو لإنشاء microservices. نستخدم بيانات اختبار، ونختبر الوظائف فعليًا دون حذفها أو تبسيط المشروع لإخفاء مشاكل الأداء.
8: 
9: الهدف: **تطبيق واحد بحدود داخلية واضحة الآن، يمكن تطويره ونقل أجزائه تدريجيًا لاحقًا، دون إعادة كتابة من الصفر.** تكلفة الاستضافة وقوة CPU لا تعوّضان تنظيم الكود؛ ولا تُعتبر اختبارات الوظائف وحدها إثباتًا لتحمل الحمل أو سلاسة الهاتف.
10: 
11: ## 2. الحقيقة الحالية، لا افتراضات الجاهزية
12: 
13: - الخلفية مقسمة إلى مجالات مثل CRM والكتالوج والمخزون والمشتريات والعملاء، لكنها تشترك حاليًا في عملية خادم وقاعدة SQLite.
14: - التطبيق الأصلي يفصل API والميزات والتصميم والحالة؛ وتوجد عقود مشتركة في `shared`.
15: - توجد استعلامات مرتبطة بـSQLite مباشرة داخل مسارات، وملفات كبيرة تجمع مسؤوليات كثيرة؛ ترتيب المجلدات وحده لا يعني استقلال المجالات.
16: - التخزين في مواضع يعتمد على ملفات محلية، وبعض المسارات مرتبطة بمكان قاعدة البيانات. دعم رفع النسخ الاحتياطية إلى S3-compatible ليس تنفيذًا عامًا لتخزين صور التطبيق على S3.
17: - الانتقال إلى PostgreSQL أو S3 أو عدة خوادم **ممكن لكنه غير جاهز بمجرد تغيير متغيرات البيئة**. لا تُقدَّم هذه الإمكانات كميزات مكتملة قبل تنفيذها واختبارها.
18: - إعدادات المستودع لا تثبت خطة الخدمة الفعلية أو النسخة المثبتة. راجع deployment identity والبيئة الحقيقية عند التشخيص.
19: 
20: ## 3. قواعد كل وظيفة جديدة
21: 
22: 1. **حدود المجال:** ضع السلوك داخل مجاله الحالي. افصل منطق العمل عن HTTP وعن JSX. المسار يتحقق من الطلب والصلاحيات ويستدعي خدمة ويحوّل النتيجة إلى رد، ولا يجمع سير عمل كاملًا في ملف متضخم.
23: 2. **الوصول إلى البيانات:** وجّه العمل الجديد تدريجيًا إلى وحدات وصول للبيانات خاصة بالمجال، بدل زيادة SQL الموزع. أبق تفاصيل SQLite خلف هذه الحدود قدر الإمكان. لا تنشئ abstraction عامة بلا حاجة، ولا تعِد كتابة الاستعلامات القديمة كلها دفعة واحدة.
24: 3. **التخزين:** وجّه العمل الجديد/المعدّل نحو واجهة واضحة للرفع والقراءة والحذف يمكن تنفيذها محليًا ثم بمزوّد خارجي. افصل الملفات الدائمة عن الكاش القابل لإعادة التوليد، والملفات العامة عن الوثائق الخاصة. لا تجعل واجهة المستخدم تعتمد على مسار ملف مطلق على الخادم.
25: 4. **الاعتمادات:** استخدم الاعتمادات الصريحة والعقود الموجودة بدل إنشاء اتصالات قاعدة أو عملاء تخزين أو حالات عامة جديدة داخل كل ميزة. العقود المشتركة تُحفظ في مكان مناسب مثل `shared`، ولا تُنسخ عبر التطبيق والموقع والخادم.
26: 5. **حجم الملفات:** فكّك الملفات الكبيرة بحسب المسؤولية عند العمل عليها. لا توجد حاجة لتقسيم شكلي حسب عدد الأسطر؛ المطلوب تقليل الترابط وتسهيل الاختبار، دون تغيير سلوك غير ذي صلة.
27: 6. **العمليات الثقيلة:** لا تُضف معالجة غير محدودة للصور/OCR أو قوائم بيانات كاملة لمجرد توفر CPU لاحقًا. ضع حدودًا للتوازي والانتظار، واستخدم pagination وvirtualization حيث يلزمان، وحافظ على التصنيف الصحيح للفشل وإعادة المحاولة.
28: 7. **الصلاحيات والنتائج:** أي نقل داخلي يحافظ على المصادقة وCSRF وRBAC والأسعار والمعاملات وحدود إتاحة المحتوى وخصوصية الملفات. لا تُخزّن أسعارًا أو بيانات شخصية في كاش عام لتسريعها.
29: 8. **الاختبار المتواصل:** اختبر الوظيفة والارتدادات ونمو البيانات والأداء مع كل مجموعة إضافات. لا نؤجل اكتشاف اختناقات الأداء إلى اكتمال المشروع، ولا نقدّم نسب تحسن أو وعود سعة بلا قياس.
30: 
31: ## 4. التوسّع المستقبلي: متطلبات لا وعود جاهزة
32: 
33: | الخطوة المحتملة | ما يجب تحضيره والتحقق منه |
34: |---|---|
35: | CPU/RAM أعلى وخطة مدفوعة | قياس المورد المختنق، والتحقق من الإعدادات والتخزين؛ لا وعد بتسارع خطي |
36: | S3/CDN للصور | واجهة تخزين، مفاتيح ملفات وروابط مناسبة، ترحيل آمن، فصل العام والخاص وسياسات الوصول |
37: | PostgreSQL مستقلة | فصل الوصول للبيانات، مراجعة SQL والمعاملات والتحويل إلى I/O غير متزامن، ترحيل وتحقق واسترجاع |
38: | worker للصور/OCR | طابور وعقود مهام وحدود عمل، retries محدودة وidempotency ومعالجة الفشل |
39: | عدة نسخ API | حالة مشتركة مناسبة، وعدم الاعتماد على القرص المحلي أو قفل داخل عملية واحدة، ومنع تكرار المهام الدورية |
40: | فصل CRM أو مجال آخر | دليل على الحاجة وحدود وعقود بيانات وصلاحيات واضحة، لا فصل مبكر لمجرد زيادة عدد الخدمات |
41: 
42: تُنفّذ هذه الخطوات حسب الحاجة المقاسة وموافقة المالك، لا كتحويل شامل أثناء إضافة ميزة عادية. لا نشارك ملف SQLite محليًا بين خوادم مستقلة كاختصار للتوسّع.
43: 
44: ## 5. قيود وقرارات المالك حاليًا
45: 
46: - نواصل إضافة الوظائف وتجربتها على الخدمات الحالية إلى حين قرار الترقية.
47: - Stripe تجريبي فقط، وخطة المالك إزالته قبل الإصدار؛ لا يُفتح مشروع دفع حقيقي من تلقاء المطوّر.
48: - لا تغيير لإعدادات القرص أو شراء خدمات أو نقل قاعدة/ملفات أو حذف بيانات بلا موافقة منفصلة. هذه الوثيقة ليست إذنًا بالتنفيذ أو الإنفاق.
49: - حتى بيانات التجربة قد تمثل تعب إعداد CMS؛ لا تُعد تهيئة القاعدة أو تمسح المحتوى لإصلاح مشكلة. قبل أي ترحيل لاحق، تُؤخذ نسخة ويُختبر الاسترجاع وخطة الرجوع.
50: 
51: ## 6. قائمة مراجعة التسليم
52: 
53: - هل الإضافة في المجال الصحيح وتستعمل العقود القائمة؟
54: - هل منطق العمل منفصل بما يكفي عن HTTP والعرض وتفاصيل التخزين؟
55: - هل زادت SQL أو ملفات محلية أو حالة عامة موزعة بلا ضرورة؟
56: - هل السلوك والصلاحيات والأسعار والملفات الخاصة محفوظة؟
57: - هل القوائم والعمل الثقيل محدودة الكلفة مع نمو البيانات؟
58: - ما الاختبارات والقياسات التي نُفّذت فعلًا، وما الذي بقي غير متحقق؟
59: - هل تغيّر عقد عام؟ وثّق التوافق والترحيل وخطة الرجوع إن لزم.
60: - هل التغيير بنية تحتية أو تكلفة أو تغيير بيانات؟ اطلب الموافقة قبل التنفيذ.
61: 
62: أي تغيير جوهري لهذا التوجه يُوثّق كقرار جديد مع السبب والبدائل والأثر وموافقة المالك. لا تُعدّل الاتفاق بصمت لتبرير اختيار جديد.
63: 
64: ## مراجع مرتبطة
65: 
66: - [تدقيق الأداء وقيوده](../performance/PERFORMANCE_AUDIT_2026-11-05_AR.md)
67: - [إصلاحات تفاعل التطبيق](../maintenance/native-interaction-repair-2026-11-05.md)
68: - [إصلاحات مسارات الصور والصفحات](../maintenance/performance-repair-2026-11-05.md)
69: - [وثيقة توسّع مسار المنتج التاريخية](../ARCHITECTURE_SCALE.md): وصف أقدم ومحدود النطاق؛ ليس إثباتًا أن كل تحضيرات هذه الوثيقة منفذة.
```

## E22 — docs/architecture/DATABASE_STRUCTURE_INVENTORY_AR.md
SHA256 92683f19c00363134241a29605065ece58e246eed4c2b2685f662154acb3f208
```text
1: # جرد بنية SQLite — الدفعة الأولى
2: 
3: هذه نتيجة قاعدة **تجريبية جديدة** أُنشئت عبر bootstrap الخادم الكامل، وليست فحصًا لبيانات Render. لم تتغير الجداول أو الاستضافة أو البيانات الفعلية في هذه الدفعة.
4: 
5: ## النتيجة المقاسة
6: 
7: - 154 جدولًا، باستثناء أسماء SQLite الداخلية التي تبدأ بـ`sqlite_`.
8: - 441 فهرسًا، تشمل الفهارس الآلية للقيود. كان العدد 439 في الجرد الأول؛ أضافت دفعة قراءة المنتجات فهرسين غير فريدين دون تغيير صفوف البيانات.
9: - 181 قيد Foreign Key؛ لا تعني تغطية كل العلاقات المنطقية أو الروابط متعددة الأنواع.
10: - `integrity_check`: النتيجة `ok`، و`foreign_key_check`: صفر مخالفات على بيانات التهيئة التجريبية.
11: - 75 علاقة مرشحة لمراجعة فهرس بحث من جهة الجدول التابع. ليس كل مرشح عيبًا: القرار يحتاج الاستعلامات والحمل وكلفة الكتابة. الفهارس الجزئية لا تُحسب هنا كغطاء عام؛ قد تكون مفيدة لبعض الاستعلامات.
12: 
13: ## ما أضيف فعليًا
14: 
15: - مفتش بنية للقراءة فقط في `src/db/schemaInspection.ts`، لا يصدّر صفوف المستخدمين ولا يعدّل القاعدة.
16: - `npm run audit:database` ينشئ قاعدة معزولة في الذاكرة ويخرج جردًا إلى `.cache/database-structure-audit.json`، ولا يقبل رابط production.
17: - اختبارات للفهرسة المركبة والجزئية وأسماء الجداول المقتبسة وعدم تعديل البنية.
18: - اختبار ملف SQLite مؤقت يتحقق من بقاء إعداد مخصّص وإعدادات منشور مميز وعنوان/مرجع صورة Lens وسجل الترحيلات والبنية بعد إعادة الفتح مرتين. هذا لا يثبت بقاء ملف الصورة نفسه أو كل إعداد CMS أو أي ترحيل تاريخي ممكن.
19: - سجل نقاط الفهرسة القديمة واختبار يمنع مرور علاقة جديدة غير مغطاة بفهرس عام دون إضافتها صراحةً لسجل المراجعة مع تبرير. السجل الأولي دين مراجعة قائم، وليس إعلان قبول 75 حالة أو ضمانًا لصحة التصميم.
20: 
21: ## التحقق المنفّذ
22: 
23: - نجحت 7 اختبارات في 4 ملفات: تفتيش البنية، سجل مراجعة العلاقات، بقاء إعدادات مختارة، وترحيل arrivals الموجود.
24: - نجح فحص TypeScript للموقع والخادم، وبناء الخادم. لم تُشغّل مجموعة الخادم الكاملة في هذه الدفعة.
25: - أعيد تشغيل جرد الخادم الكامل على قاعدة معزولة، ونتيجته مطابقة للأعداد المذكورة أعلاه.
26: 
27: ## التنظيم الذي لم يكتمل بعد
28: 
29: 1. مراجعة ملكية الجداول والعلاقات حسب مجالات CRM والكتالوج والعملاء والمخزون وغيرها، بما فيها العلاقات المنطقية غير المعلنة ومواضع تكرار البيانات.
30: 2. مراجعة نقاط الفهرسة حسب الاستعلامات الفعلية وEXPLAIN، لا إضافة 75 فهرسًا آليًا.
31: 3. توحيد التغييرات الجديدة للقاعدة على آليات ترحيل مناسبة واختبارات ترقية وبقاء بيانات؛ `runSchema` القديم يتجاهل أخطاء statements، فلا يُعامل نجاح bootstrap وحده كإثبات تطبيق كل DDL.
32: 4. فصل الوصول للبيانات في الوظائف التي نعمل عليها وتقليل مسؤوليات `database.ts` تدريجيًا، مع اختبارات تكافؤ؛ لم يُنفّذ تفكيك شامل في هذه الدفعة.
33: 5. توسيع اختبارات بقاء تعديلات CMS واختبارات الترقيات التاريخية والاسترجاع. لا تفسير تلقائي لفقد الإعدادات قبل التحقق من ملف الإنتاج والتخزين وعمليات التهيئة.
34: 
35: ## الجداول الموجودة في الجرد
36: 
37: | الجدول | الأعمدة | الفهارس | قيود FK | مرشحو مراجعة فهرس FK |
38: |---|---:|---:|---:|---:|
39: | `admin_notifications` | 9 | 2 | 0 | 0 |
40: | `admin_sessions` | 6 | 3 | 1 | 0 |
41: | `admin_users` | 9 | 2 | 0 | 0 |
42: | `ai_knowledge` | 9 | 2 | 0 | 0 |
43: | `ai_learning_events` | 9 | 2 | 0 | 0 |
```

## E23 — src/back-office/resources.ts
SHA256 8ab18ac213be5ef1c4e0e4f78668ed85ae1d52633fac14c5063c76554db7b96c
```text
1: import { PUBLIC_NAV_DESTINATIONS } from '../../shared/publicNavigation';
2: 
3: /**
4:  * ZAYROVI Back Office (P2.0) — Resource Framework registry.
5:  *
6:  * Le problème réglé ici : la description d'une ressource vivait à DEUX endroits — le moteur
7:  * générique du back office (`resources` dans src/admin/routes.ts : table, champs, permissions,
8:  * tri, recherche, suppression logique) et un miroir écrit à la main côté client
9:  * (`resources: Record<string, ResourceDefinition>` dans AdminApp.tsx, 91 lignes). Deux sources
10:  * = dérive garantie. Le serveur devient la source unique : les descripteurs du moteur sont
11:  * DÉRIVÉS du `resources` existant (import direct, aucune recopie), et les écrans qui n'utilisent
12:  * pas le moteur déclarent une surface « custom » pointant vers leur écran actuel — sans le réécrire.
13:  *
14:  * Règles appliquées, et vérifiées par tests/back-office-foundation.test.ts :
15:  *  • aucune nouvelle table, aucune migration : P2.0 ne touche pas au schéma ;
16:  *  • aucun chemin d'API inventé : `api.prefix` est le préfixe déjà servi (`/products`,
17:  *    `/catalogue/products`, `/core/employees`, `/arrival-ingestion`…) ;
18:  *  • aucun second système d'autorisation : `navPermission` est exactement la permission legacy
19:  *    qui gouverne l'entrée de navigation aujourd'hui (parité stricte, y compris les aberrations
20:  *    connues comme `settings` en `content:read` — corrigées par une donnée, pas par du code),
21:  *    et `permissions` sont des clés `module:action` résolues par `can()` (src/erp-core/permissions.ts) ;
22:  *  • aucun deep-link perdu : `section` + `aliases` couvrent les 39 identifiants `?section=`
23:  *    réellement atteignables aujourd'hui (37 dans la nav + `hero` et `stories` hors nav) ;
24:  *  • `arrival-ingestion` est déclaré, jamais redistribué.
25:  */
26: /**
27:  * Forme du descripteur du moteur générique (src/admin/routes.ts). Elle est redéclarée ici —
28:  * et vérifiée par `registerFrameworkResources` — pour que la dépendance aille dans UN seul
29:  * sens : `src/admin/routes.ts` enregistre ses ressources auprès du framework, jamais l'inverse.
30:  * Un cycle d'imports entre la coquille et le moteur legacy serait une dette d'architecture.
```
```text
59:   if (!frameworkConfigs) throw new Error('back-office: aucune ressource du moteur enregistrée — `registerFrameworkResources` doit être appelé au montage du router admin.');
60:   return frameworkConfigs;
61: }
62: 
63: export type BackOfficeDomain = 'ERP' | 'COMMERCE' | 'CRM' | 'CONTENT';
64: export type ResourceActionKey = 'list' | 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'assign';
65: export type ResourceSurface = 'framework' | 'custom';
66: 
67: export interface BackOfficeFieldDef {
68:   key: string;
69:   label: string;
70:   type: 'text' | 'textarea' | 'number' | 'select' | 'date' | 'image' | 'boolean' | 'list';
71:   required?: boolean;
72:   options?: string[];
73:   hint?: string;
74:   /** Champ présenté mais jamais écrit par cette ressource (ex. `final_price` calculé). */
75:   readonly?: boolean;
76: }
77: 
78: export interface BackOfficeColumnDef {
79:   key: string;
80:   label: string;
81:   render?: 'entity' | 'status' | 'money' | 'datetime' | 'code' | 'number' | 'text';
82:   sortable?: boolean;
83:   hiddenByDefault?: boolean;
84:   /** Traduction lisible d'une valeur technique (clé d'énumération) pour les listes. */
85:   labels?: Record<string, string>;
```
```text
600:   },
601:   {
602:     key: 'catalog.pricing', label: 'Prix & taux', singular: 'réglage de prix', module: 'catalog', domain: 'COMMERCE',
603:     description: 'Taux de conversion, douane par catégorie, frais — source de vérité des recalculs produits.',
604:     navPermission: 'commerce:read', permissions: { view: 'catalog:read', edit: 'catalog:write' },
605:     section: 'pricing', nav: { group: 'Commerce', order: 270, icon: 'Calculator' },
606:     surface: 'custom', component: 'PricingPage', api: { prefix: '/pricing', kind: 'generic' },
607:     columns: [], fields: [], actions: ['view', 'edit'], audit: { module: 'PRICING', resourceType: 'pricing_config' },
608:   },
609:   {
610:     key: 'catalog.promos', label: 'Promotions & offres', singular: 'règle promo', module: 'catalog', domain: 'COMMERCE',
611:     description: 'Moteur de promotions : grille jour de la semaine + règles catégorie/produit, plafonnées par le plancher de commission.',
612:     navPermission: 'commerce:read', permissions: { view: 'catalog:read', edit: 'catalog:write' },
613:     section: 'promos', nav: { group: 'Commerce', order: 271, icon: 'Tag' },
614:     surface: 'custom', component: 'PromosPage', api: { prefix: '/promos', kind: 'generic' },
615:     columns: [], fields: [], actions: ['view', 'edit'], audit: { module: 'PRICING', resourceType: 'promo_rules' },
616:   },
617:   {
618:     key: 'crm.arrival', label: 'Arrivals CRM', singular: 'arrivage', module: 'crm', domain: 'CRM',
619:     description: 'Ingestion d’arrivages : documents, extraction IA, revue, classification, cartons, expédition vers Warehouse Core.',
620:     navPermission: 'commerce:read',
621:     // Aucune clé ERP déclarée volontairement : le CRM est gated `commerce:*` en legacy et ne
622:     // possède pas encore de grants `crm:*`. Prétendre le contraire griserait des boutons valides.
623:     permissions: {},
624:     section: 'arrival-ingestion', nav: { group: 'Commerce', order: 240, icon: 'Package' },
625:     surface: 'custom', component: 'ArrivalIngestionPage', api: { prefix: '/arrival-ingestion', kind: 'module' },
626:     columns: [], fields: [], actions: ['list', 'view', 'create', 'edit', 'assign'],
627:     audit: { module: 'ARRIVAL_INGESTION', resourceType: 'crm_arrival' },
628:     notes: 'Intouchable en P2.0 : logique, tables, 45 routes et codes d’erreur restent tels quels. Seule la coquille entoure l’écran.',
629:   },
630:   {
631:     key: 'sales.order', label: 'Commandes', singular: 'commande', module: 'sales', domain: 'COMMERCE',
632:     description: 'OMS : statuts, acomptes, livraison, factures liées. Machine à états encore déclarée dans le handler (→ P2.3).',
633:     navPermission: 'commerce:read',
634:     permissions: { list: 'sales:read', view: 'sales:read', edit: 'sales:write', approve: 'sales:write', export: 'reports:read' },
635:     section: 'orders', nav: { group: 'Commerce', order: 210, icon: 'Package' },
636:     surface: 'custom', component: 'OrdersPage', api: { prefix: '/orders', kind: 'generic' },
637:     columns: [
638:       { key: 'order_number', label: 'Référence', render: 'code', sortable: true },
639:       { key: 'status', label: 'Statut', render: 'status' }, { key: 'payment_status', label: 'Paiement', render: 'status' },
640:       { key: 'deposit_status', label: 'Acompte', render: 'status' }, { key: 'governorate', label: 'Gouvernorat' },
641:       { key: 'total_tnd', label: 'Total', render: 'money' }, { key: 'created_at', label: 'Créée le', render: 'datetime', sortable: true },
642:     ],
643:     fields: [{ key: 'status', label: 'Statut', type: 'select', required: true }, { key: 'tracking_no', label: 'Numéro de suivi', type: 'text' }],
644:     actions: ['list', 'view', 'edit', 'approve', 'export'], statusField: 'status', statusVocabulary: 'sales.order',
645:     audit: { module: 'ORDERS', resourceType: 'order' },
```
```text
862:     key: 'crm360.dashboard', label: 'Tableau de bord relationnel', singular: 'indicateur', module: 'crm360', domain: 'CRM',
863:     description: 'KPI du module relationnel (E2) : clients actifs, tâches en retard, issues vivantes — calculés sur les vraies données.',
864:     navPermission: 'commerce:read', permissions: { view: 'commerce:read' },
865:     section: 'crm-dashboard', nav: { group: 'CRM', order: 10, icon: 'ChartLine' },
866:     surface: 'custom', component: 'CrmDashboardPage', api: { prefix: '/crm/dashboard', kind: 'module' },
867:     columns: [], fields: [], actions: ['view'], audit: { module: 'CRM', resourceType: 'dashboard' },
868:   },
869:   {
870:     key: 'crm360.party', label: 'Fiches clients & partenaires', singular: 'fiche relationnelle', module: 'crm360', domain: 'CRM',
871:     description: 'Fiche relationnelle (Party) : une identité, un historique, des prochaines actions — refus de doublon et archivage terminal tracés.',
872:     navPermission: 'commerce:read',
873:     permissions: { list: 'commerce:read', view: 'commerce:read', create: 'orders:write', edit: 'orders:write', delete: 'orders:write' },
874:     section: 'crm-parties', nav: { group: 'CRM', order: 20, icon: 'User' },
875:     surface: 'custom', component: 'CrmPartiesPage', api: { prefix: '/crm/parties', kind: 'module' },
876:     columns: [], fields: [], actions: ['list', 'view', 'create', 'edit', 'delete'],
877:     statusField: 'status', statuses: ['ACTIVE', 'INACTIVE', 'ARCHIVED'], statusVocabulary: 'crm.party',
878:     audit: { module: 'CRM', resourceType: 'party' },
879:     notes: 'Les écritures restent soumises aux grants ERP `crm360:<action>` ; l’écran lit les capacités réelles via `/crm/meta`. L’archivage (terminal, action `crm360:archive`) est exposé par l’écran sous le bouton « Archiver » ; la clé déclarative `delete` ci-dessus n’est qu’un libellé du moteur générique, jamais une suppression physique.',
880:   },
881:   {
882:     key: 'crm360.contact', label: 'Contacts', singular: 'contact', module: 'crm360', domain: 'CRM',
883:     description: 'Interlocuteurs rattachés aux fiches — l’unicité téléphone/e-mail par fiche est une règle de base.',
884:     navPermission: 'commerce:read',
885:     permissions: { list: 'commerce:read', view: 'commerce:read', create: 'orders:write', edit: 'orders:write', delete: 'orders:write' },
886:     section: 'crm-contacts', nav: { group: 'CRM', order: 30, icon: 'MessageSquare' },
887:     surface: 'custom', component: 'CrmContactsPage', api: { prefix: '/crm/contacts', kind: 'module' },
888:     columns: [], fields: [], actions: ['list', 'view', 'create', 'edit', 'delete'], audit: { module: 'CRM', resourceType: 'contact' },
889:   },
890:   {
891:     key: 'crm360.activity', label: 'Activités', singular: 'activité', module: 'crm360', domain: 'CRM',
892:     description: 'Appels, rendez-vous, visites, e-mails : ce qui a réellement été fait ou reste à faire sur une fiche.',
893:     navPermission: 'commerce:read',
894:     permissions: { list: 'commerce:read', view: 'commerce:read', create: 'orders:write', edit: 'orders:write' },
895:     section: 'crm-activities', nav: { group: 'CRM', order: 40, icon: 'Calendar' },
896:     surface: 'custom', component: 'CrmActivitiesPage', api: { prefix: '/crm/activities', kind: 'module' },
897:     columns: [], fields: [], actions: ['list', 'view', 'create', 'edit'],
898:     statusField: 'status', statuses: ['OPEN', 'COMPLETED', 'CANCELLED'], statusVocabulary: 'crm.activity',
899:     audit: { module: 'CRM', resourceType: 'activity' },
900:   },
901:   {
902:     key: 'crm360.task', label: 'Tâches & suivis', singular: 'tâche', module: 'crm360', domain: 'CRM',
903:     description: 'Les prochaines actions : propriétaire, échéance, priorité — le retard se calcule, jamais ne se devine.',
904:     navPermission: 'commerce:read',
905:     permissions: { list: 'commerce:read', view: 'commerce:read', create: 'orders:write', edit: 'orders:write' },
906:     section: 'crm-tasks', nav: { group: 'CRM', order: 50, icon: 'Clipboard' },
907:     surface: 'custom', component: 'CrmTasksPage', api: { prefix: '/crm/tasks', kind: 'module' },
908:     columns: [], fields: [], actions: ['list', 'view', 'create', 'edit'],
909:     statusField: 'status', statuses: ['OPEN', 'IN_PROGRESS', 'WAITING', 'COMPLETED', 'CANCELLED'], statusVocabulary: 'crm.task',
910:     audit: { module: 'CRM', resourceType: 'task' },
911:   },
912:   {
913:     key: 'crm360.issue', label: 'Issues & réclamations', singular: 'dossier', module: 'crm360', domain: 'CRM',
914:     description: 'Dossiers support rattachés aux fiches — la résolution s’écrit, la clôture se trace.',
915:     navPermission: 'commerce:read',
916:     permissions: { list: 'commerce:read', view: 'commerce:read', create: 'orders:write', edit: 'orders:write' },
917:     section: 'crm-issues', nav: { group: 'CRM', order: 60, icon: 'Bell' },
918:     surface: 'custom', component: 'CrmIssuesPage', api: { prefix: '/crm/issues', kind: 'module' },
919:     columns: [], fields: [], actions: ['list', 'view', 'create', 'edit'],
920:     statusField: 'status', statuses: ['OPEN', 'IN_PROGRESS', 'WAITING', 'RESOLVED', 'CLOSED'], statusVocabulary: 'crm.issue',
921:     audit: { module: 'CRM', resourceType: 'issue' },
922:   },
923: ];
924: 
925: /** Nav : un seul endroit au monde déclare ce que voit un administrateur (groupes, ordre, icônes). */
926: export const BACK_OFFICE_GROUP_ORDER = ['Vue générale', 'Contenu', 'Catalogue', 'Commerce', 'CRM', 'ERP', 'Système'] as const;
927: 
928: export const BACK_OFFICE_DOMAINS: ReadonlyArray<{ key: BackOfficeDomain; label: string; description: string; order: number }> = [
929:   { key: 'ERP', label: 'ERP', description: 'Cœur, identité, réglages, rapports', order: 10 },
930:   { key: 'COMMERCE', label: 'Commerce', description: 'Catalogue, ventes, finance, expéditions', order: 20 },
931:   { key: 'CRM', label: 'CRM', description: 'Arrivages, clients, support', order: 30 },
932:   { key: 'CONTENT', label: 'Contenu', description: 'Site, éditorial, campagnes', order: 40 },
933: ];
934: 
935: let cache: BackOfficeResourceDescriptor[] | null = null;
936: 
937: /** Registre complet, dérivé une seule fois par processus. */
938: export function resourceDescriptors(): BackOfficeResourceDescriptor[] {
939:   if (cache) return cache;
940:   const framework = Object.entries(frameworkResourceConfigs()).map(([name, config]) => descriptorFromLegacyConfig(name, config));
941:   cache = [...framework, ...CUSTOM_RESOURCES];
```

## E24 — src/erp-core/modules.ts
SHA256 56d915cfdbeb00b1ebec170c761a4017987c165dfa09742027a286123282a3d3
```text
1: /**
2:  * ZAYROVI ERP Core — Module registry (P1).
3:  *
4:  * Before this file, "which modules exist" was implicit: 28 hand-written nav
5:  * entries in client/src/admin/AdminApp.tsx, permission strings scattered across
6:  * two routers, and no declaration of what the system contains.
7:  *
8:  * This registry is the single answer to:
9:  *   • does the module exist and is it enabled?
10:  *   • which base permission guards it?
11:  *   • which admin API prefix and which admin section id serve it?
12:  *
13:  * It is deliberately NOT a page generator: P1 registers only what already has
14:  * an implementation (legacyModules = pages that exist today), plus the ERP core
15:  * modules. Future modules are declared as `planned` so the UI can show the
16:  * roadmap without creating empty pages.
17:  */
18: export type ErpModuleStatus = 'active' | 'legacy' | 'planned';
19: 
20: export interface ErpModuleDefinition {
21:   key: string;
22:   label: string;
23:   /** Stable grouping used by the back-office navigation. */
24:   section: 'CORE' | 'OPERATIONS' | 'FINANCE' | 'CONTENT' | 'SYSTEM';
25:   status: ErpModuleStatus;
26:   /** Base permission name from the existing system (never invented). */
27:   basePermission: string;
28:   /** Route prefix under /api/admin. */
29:   apiPrefix?: string;
30:   /** Section id of the existing AdminApp navigation. */
31:   adminSection?: string;
32:   description?: string;
33: }
34: 
35: export const ERP_MODULES: readonly ErpModuleDefinition[] = [
36:   // ---- ERP Core (built in P1) ----
37:   { key: 'core', label: 'ERP Core', section: 'CORE', status: 'active', basePermission: 'dashboard:read', apiPrefix: '/core', adminSection: 'core', description: 'Registre des modules, environnements, événements' },
38:   { key: 'employees', label: 'Employés', section: 'CORE', status: 'active', basePermission: 'users:write', apiPrefix: '/core/employees', adminSection: 'employees', description: 'Identité employée, code EMP-, rattachements' },
39:   { key: 'organization', label: 'Organisation', section: 'CORE', status: 'active', basePermission: 'users:write', apiPrefix: '/core/organization', adminSection: 'organization', description: 'Organisation, succursales, départements, équipes' },
40:   { key: 'permissions', label: 'Rôles & permissions', section: 'CORE', status: 'active', basePermission: 'users:write', apiPrefix: '/core/permissions', adminSection: 'permissions', description: 'Moteur module:action:resource:scope, sans remplacer les rôles actuels' },
41:   { key: 'audit', label: 'Journal d’audit', section: 'CORE', status: 'active', basePermission: 'audit:read', apiPrefix: '/core/audit', adminSection: 'audit-core', description: 'Un seul système d’audit pour tous les modules' },
42: 
43:   // ---- Existing capabilities, now declared as modules ----
44:   { key: 'crm', label: 'CRM / Arrivals', section: 'OPERATIONS', status: 'active', basePermission: 'commerce:read', apiPrefix: '/arrival-ingestion', adminSection: 'arrival-ingestion', description: 'Arrivages, sources, extraction IA, classification, expéditions' },
45:   { key: 'sales', label: 'Ventes & commandes', section: 'OPERATIONS', status: 'legacy', basePermission: 'commerce:read', adminSection: 'orders', description: 'OMS existant (orders/order_items/deliveries)' },
46:   { key: 'customers', label: 'Clients', section: 'OPERATIONS', status: 'legacy', basePermission: 'commerce:read', adminSection: 'customers', description: 'Fiches clients CRM + comptes clients' },
47:   // CRM 360 (E1) — le domaine relationnel (Party/Contact/…). Distingué de `crm` (arrivages)
48:   // pour ne jamais mélanger la gestion de relation et la machine d'ingestion logistique.
49:   { key: 'crm360', label: 'CRM 360', section: 'OPERATIONS', status: 'active', basePermission: 'commerce:read', apiPrefix: '/crm', description: 'Fiches relationnelles, contacts, activités, tâches & follow-ups, notes, issues, communications — module relationnel' },
50:   { key: 'catalog', label: 'Catalogue', section: 'OPERATIONS', status: 'active', basePermission: 'content:read', apiPrefix: '/catalogue', adminSection: 'products', description: 'P2.1 — produit canonique, variantes/SKU, arborescence de catégories, marques, médias, attributs' },
51:   // GLOBAL DISCOVERY — la plateforme n'est plus construite autour d'une liste fermée
52:   // de boutiques : les sources du web mondial (marketplaces, marchands, marques,
53:   // boutiques locales) et les marchés sont des registres administrables.
54:   { key: 'discovery', label: 'Découverte globale', section: 'OPERATIONS', status: 'active', basePermission: 'content:read', apiPrefix: '/discovery-sources', adminSection: 'discovery-sources', description: 'Registre des sources et couche marchés — GLOBAL DISCOVERY, source-agnostic' },
55:   { key: 'inventory', label: 'Stock', section: 'OPERATIONS', status: 'active', basePermission: 'commerce:read', apiPrefix: '/inventory', adminSection: 'inventory', description: 'P2.2 — lignes de stock par emplacement, journal de mouvements append-only, inventaires physiques avec validation' },
56:   { key: 'purchasing', label: 'Achats', section: 'OPERATIONS', status: 'active', basePermission: 'commerce:read', apiPrefix: '/purchasing', adminSection: 'purchasing', description: 'P2.3 — fournisseurs, commandes d’achat avec approbation, réceptions partielles et mouvements de stock' },
57:   { key: 'shipping', label: 'Expéditions', section: 'OPERATIONS', status: 'legacy', basePermission: 'commerce:read', adminSection: 'orders', description: 'Livraisons client + cartons CRM' },
58:   // AYWEBs (Master Order §31) : domaine de premier niveau, rattaché au back-office
59:   // existant. `active` = ce qui est pilotable aujourd'hui (boutiques, adaptateurs,
60:   // commandes, demandes, exceptions, paiements, audit) ; l'entrepôt, le groupement
61:   // et l'expédition internationale arrivent en phases 6-8 et le disent (§48).
62:   { key: 'aywebs', label: 'AYWEBs', section: 'OPERATIONS', status: 'active', basePermission: 'commerce:read', apiPrefix: '/aywebs', adminSection: 'dashboard', description: 'Achat sur le web mondial : boutiques, adaptateurs, panier AYWEBs, commandes, demandes avec URL, exceptions, paiements, audit' },
63: 
64:   { key: 'finance', label: 'Finance', section: 'FINANCE', status: 'legacy', basePermission: 'payments:write', adminSection: 'reports', description: 'Paiements, transactions, justificatifs, factures, dépenses' },
65:   { key: 'accounting', label: 'Comptabilité', section: 'FINANCE', status: 'planned', basePermission: 'reports:read', description: 'Plan comptable, écritures, périodes — P10' },
66: 
67:   { key: 'cms', label: 'CMS', section: 'CONTENT', status: 'legacy', basePermission: 'content:read', adminSection: 'arrivals', description: 'Contenu, hero, blocks, trust bar, social, magazine — reste dans /admin' },
68:   { key: 'marketing', label: 'Marketing', section: 'CONTENT', status: 'legacy', basePermission: 'content:read', adminSection: 'promotions', description: 'Promotions et campagnes' },
69:   { key: 'support', label: 'Support', section: 'CONTENT', status: 'legacy', basePermission: 'commerce:read', adminSection: 'assistant-support', description: 'Tickets de l’assistant' },
70:   { key: 'reports', label: 'Rapports', section: 'FINANCE', status: 'legacy', basePermission: 'reports:read', adminSection: 'reports', description: 'Rapports financiers, export CSV' },
71:   { key: 'automation', label: 'Automatisation', section: 'SYSTEM', status: 'planned', basePermission: 'settings:write', description: 'Workflows, règles, jobs — P9' },
72: 
73:   { key: 'settings', label: 'Paramètres', section: 'SYSTEM', status: 'legacy', basePermission: 'settings:write', adminSection: 'settings' },
74:   { key: 'users', label: 'Comptes administrateur', section: 'SYSTEM', status: 'legacy', basePermission: 'users:write', adminSection: 'users', description: 'admin_users : comptes de connexion (conservés tels quels)' },
75: ] as const;
76: 
77: export const ERP_MODULE_BY_KEY = new Map(ERP_MODULES.map((module) => [module.key, module]));
78: 
79: export function erpModuleDefinition(key: string): ErpModuleDefinition | undefined {
80:   return ERP_MODULE_BY_KEY.get(key);
```

## E25 — client/src/admin/back-office/framework.tsx
SHA256 e040438fa15682802f18ee420155cd6a50aedc1fb9cb8f293179aabb9702dea9
```text
171: 
172: /**
173:  * Deep link de section. `?section=…` reste la forme écrite par l'application ; la forme
174:  * `/admin/<section>` est acceptée en lecture (liens sortants, e-mails, favoris anciens) : elle
175:  * n'ajoute aucune route, elle ne fait qu'initialiser la même variable d'écran. La validation
176:  * « cette section est-elle permise ? » reste faite par la navigation serveur, pas ici.
177:  */
178: export function sectionFromAdminPath(pathname: string): string | null {
179:   const match = /^\/admin\/([a-z0-9][a-z0-9-]{0,40})$/.exec(pathname || '');
180:   return match ? match[1] : null;
181: }
182: 
183: export const BACK_OFFICE_FRAMEWORK_VERSION = 'p2.0';
184: 
185: /**
```

## E26 — client/src/admin/back-office/BackOfficeShell.tsx
SHA256 15e1150713e96e1d1f025b84637b39d080fedbbac702b48ae957bced41fb609d
```text
106: 
107:   const can = useCallback((permission: string) => identity.permissions.includes(permission as never), [identity.permissions]);
108:   const navigate = useCallback((id: string, request?: string, focus?: string) => {
109:     setWorkspaceChoice(null); setSection(id); setRequestedReview(request || ''); setFocusedRecord(focus || ''); setMobile(false);
110:     const params = new URLSearchParams({ section: id });
111:     if (request) params.set('request', request);
112:     if (focus) params.set('focus', focus);
113:     pushUrlPreservingNavigation(`/admin?${params}`);
114:     if (id === 'arrival-ingestion') window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
115:   }, []);
116:   const openMagazineDraft = useCallback((draftId?: string) => { setPendingMagazineDraft(draftId || ''); navigate('news'); }, [navigate]);
117:   const clearPendingMagazineDraft = useCallback(() => setPendingMagazineDraft(''), []);
118: 
119:   useEffect(() => {
120:     const onPop = () => {
121:       setWorkspaceChoice(null);
122:       const params = new URLSearchParams(location.search);
123:       setSection(params.get('section') || sectionFromAdminPath(location.pathname) || 'dashboard');
124:       setRequestedReview(params.get('request') || '');
125:       setFocusedRecord(params.get('focus') || params.get('order') || '');
126:     };
127:     addEventListener('popstate', onPop);
```

## E27 — src/analytics/funnel.ts
SHA256 92c803f705208d27910db354710f0d642a7e58e03950159a75189dff142a0412
```text
1: /**
2:  * Mesure du parcours d'achat — l'angle mort fermé.
3:  *
4:  * Constat (audit du 2026-10-01) : le défaut corrigé plus tôt dans cette même journée — le
5:  * paiement à la livraison refusé par le serveur alors que la caisse l'affichait — a pu
6:  * exister sans être vu. Le tableau de bord comptait des commandes, des revenus et des
7:  * paniers moyens, mais rien ne mesurait le PARCOURS : un client qui remplit un panier et
8:  * échoue au paiement ne produit aucun de ces chiffres. Autrement dit, le système
9:  * comptait ce qui réussissait et ne pouvait pas voir ce qui échouait.
10:  *
11:  * Ce module comble ce trou avec un seul enregistreur et une seule lecture :
12:  *
13:  *   `recordFunnelEvent`  — une ligne par franchissement d'étape, et JAMAIS une exception :
14:  *                          mesurer ne doit pas pouvoir casser une vente.
15:  *   `funnelSummary`      — ce que le commerçant doit voir : le taux de conversion, les
16:  *                          étapes qui fuient, et POURQUOI (code d'échec, moyen de paiement).
17:  *   `observeCheckoutFunnel` — un middleware qui capture l'échec là où il est produit.
18:  *
19:  * Pourquoi un middleware plutôt qu'un appel à chaque `return` : la caisse produit une
20:  * douzaine de refus distincts (livraison, conditions, vérification, plafond, panier vide…)
21:  * et ce nombre grandit. Les instrumentation un par un aurait recréé le défaut d'origine —
22:  * une mesure qui ne couvre que les cas qu'on a pensé à câbler. L'observateur voit la
23:  * réponse RÉELLE, donc tout refus présent ou futur est compté, avec son code, sans que
24:  * personne ait à y penser. Le succès, lui, est enregistré explicitement là où le montant
25:  * est connu (une commande a une valeur, un refus n'en a pas).
26:  *
27:  * Vie privée : aucune donnée personnelle, et jamais l'identifiant de panier en clair — c'est
28:  * une capacité d'accès. On ne conserve qu'une empreinte HMAC (clé serveur) tronquée : stable
29:  * pour reconnaître un même visiteur, inexploitable sans le secret.
30:  *
31:  * Pourquoi une empreinte : un panier qui tente trois fois n'est pas trois clients. Les taux
32:  * se calculent donc sur des visiteurs DISTINCTS (paniers -> caisses -> commandes) ; les
33:  * lignes restent comptées séparément pour le volume et les causes d'échec.
34:  */
35: import type { NextFunction, Request, Response } from 'express';
36: import { randomUUID } from 'node:crypto';
37: import type { QatafoDatabase } from '../db/database';
38: import { keyedHash } from '../customer/auth';
39: 
40: export const FUNNEL_STEPS = ['cart_item_added', 'checkout_started', 'checkout_failed', 'order_created'] as const;
41: export type FunnelStep = (typeof FUNNEL_STEPS)[number];
42: 
43: export const FUNNEL_SCHEMA_SQL = `
44:   CREATE TABLE IF NOT EXISTS funnel_events (
45:     id TEXT PRIMARY KEY,
46:     step TEXT NOT NULL CHECK(step IN ('cart_item_added','checkout_started','checkout_failed','order_created')),
47:     code TEXT,
48:     method TEXT,
49:     delivery_mode TEXT,
50:     locale TEXT,
51:     value_tnd REAL,
52:     visitor_key TEXT,
53:     created_at TEXT NOT NULL
54:   );
55:   CREATE INDEX IF NOT EXISTS idx_funnel_step_created ON funnel_events(step, created_at);
56: `;
57: 
58: /** Évolution de schéma : les bases créées avant l'empreinte visiteur l'acquièrent sans perte. */
59: const FUNNEL_VISITOR_COLUMN = 'ALTER TABLE funnel_events ADD COLUMN visitor_key TEXT';
60: const FUNNEL_VISITOR_INDEX = 'CREATE INDEX IF NOT EXISTS idx_funnel_visitor ON funnel_events(step, visitor_key, created_at)';
61: 
62: export interface FunnelEventInput {
63:   code?: string | null;
```

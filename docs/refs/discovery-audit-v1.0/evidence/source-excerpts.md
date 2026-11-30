# Source evidence — immutable content snapshot

Line numbers refer to the captured working tree. All present inventory files match immutable commit 227f38de481a2f71c39b9660ad0cbec9f75e2b34; local HEAD differs. See baseline/comparison. No source file is executed.


<a id="s01"></a>
## S01 — `src/server.ts`

SHA256 `289e9d2dd9cddc0dad440418e3565c333d3c14028efaf99184ec897c3ff86116` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/server.ts)

```text
60: 
61: const app = express();
62: const PORT = process.env.PORT || 3000;
63: 
64: assertProductionConfiguration();
65: 
66: app.disable('x-powered-by');
67: const configuredProxyHops = Number(process.env.TRUST_PROXY_HOPS);
68: const trustProxyHops = Number.isInteger(configuredProxyHops) && configuredProxyHops >= 0 && configuredProxyHops <= 5
69:   ? configuredProxyHops
70:   : (process.env.RENDER ? 1 : 0);
71: app.set('trust proxy', trustProxyHops);
72: // Ancien nom (liens, applications installées, sessions ouvertes) → ZAYROVI, avant toute route.
73: app.use(formerBrandCompat);
74: app.use((req, res, next) => {
75:   const isProd = process.env.NODE_ENV === 'production' || !!process.env.RENDER;
76:   // La console d'exploitation ne doit JAMAIS être affichée dans un cadre : une page du site
77:   // (ou un contenu CMS) suffirait sinon à superposer des boutons d'admin invisibles sur un
78:   // écran de connexion — le clic de l'administrateur partirait dans la console. C'est le seul
79:   // durcissement spécifique à la console ; les pages publiques restent encadrables en same-origin.
80:   const isAdminSurface = /^\/admin(\/|$)/.test(req.path);
```

```text
138: // ===== Limitation de débit (endpoints sensibles) — en mémoire, sans dépendance =====
139: const rateBuckets = new Map<string, { count: number; resetAt: number }>();
140: const MAX_RATE_BUCKETS = 50_000;
141: const rateSweeper = setInterval(() => {
142:   const now = Date.now();
143:   for (const [key, bucket] of rateBuckets) if (bucket.resetAt <= now) rateBuckets.delete(key);
144: }, 5 * 60_000);
145: rateSweeper.unref?.();
146: export function rateLimit(name: string, limit: number, windowMs: number, keyFn?: (req: Request) => string) {
147:   return (req: Request, res: Response, next: NextFunction) => {
148:     const key = `${name}:${keyFn ? keyFn(req) : req.ip || 'unknown'}`;
149:     const now = Date.now();
150:     let bucket = rateBuckets.get(key);
151:     if (!bucket && rateBuckets.size >= MAX_RATE_BUCKETS) {
152:       // Expire old entries on demand. Never evict a live authentication bucket
153:       // to make room: under key-flood pressure, fail closed until a window expires.
154:       for (const [storedKey, storedBucket] of rateBuckets) {
155:         if (storedBucket.resetAt <= now) rateBuckets.delete(storedKey);
156:       }
157:       if (rateBuckets.size >= MAX_RATE_BUCKETS) {
158:         res.setHeader('Retry-After', '60');
159:         return res.status(503).json({ success: false, code: 'RATE_LIMIT_CAPACITY', error: 'Service momentanément occupé.' });
160:       }
161:       bucket = { count: 0, resetAt: now + windowMs };
162:     }
163:     bucket ||= { count: 0, resetAt: now + windowMs };
164:     if (bucket.resetAt <= now) { bucket.count = 0; bucket.resetAt = now + windowMs; }
165:     bucket.count += 1;
166:     rateBuckets.set(key, bucket);
167:     if (bucket.count > limit) {
168:       res.setHeader('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
169:       return res.status(429).json({ success: false, code: 'RATE_LIMITED', error: 'Trop de tentatives — réessayez dans quelques instants.' });
170:     }
171:     next();
172:   };
173: }
174: // Authentification & endpoints coûteux — plafonds volontairement généreux pour l'usage réel
175: app.use('/api/admin/auth/login',
176:   rateLimit('admin-login-global', process.env.NODE_ENV === 'test' ? 10_000 : 120, 5 * 60_000, () => 'process'),
177:   rateLimit('admin-login', process.env.NODE_ENV === 'test' ? 1_000 : 10, 5 * 60_000),
178: );
179: app.use('/api/admin/magazine-agent/generate', rateLimit('magazine-agent', process.env.NODE_ENV === 'test' ? 1_000 : 20, 10 * 60_000));
180: app.use('/api/admin/arrival-ingestion/sources', (req, res, next) => {
181:   if (req.method === 'POST' && req.path.endsWith('/extractions')) {
182:     return rateLimit('arrival-ingestion-extraction', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000)(req, res, next);
183:   }
184:   return next();
185: });
```

```text
267: const zayrovixRateLimit = rateLimit('zayrovix', process.env.NODE_ENV === 'test' ? 1_000 : 12, 10 * 60_000, authenticatedRateLimitKey);
268: const configuredLensDailyLimit = Number(process.env.ZAYROVIX_LENS_IP_DAILY_LIMIT);
269: const lensDailyLimit = process.env.NODE_ENV === 'test' ? 1_000
270:   : Number.isInteger(configuredLensDailyLimit) ? Math.max(5, Math.min(200, configuredLensDailyLimit)) : 40;
271: const zayrovixDailyCostLimit = rateLimit('zayrovix-daily-cost', lensDailyLimit, 24 * 60 * 60_000, authenticatedRateLimitKey);
272: const costlyZayrovixPaths = new Set(['/analyze-image', '/analyze-url', '/analyze-code', '/analyze-barcode', '/analyze-text']);
273: /* S Base (Apify) — recherche marchande indépendante : plafond par utilisateur/IP,
274:  * indépendant du quota Z Lens. Chaque appel coûte de l'argent chez le fournisseur. */
275: const sbaseSearchRateLimit = rateLimit('sbase-search', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000, authenticatedRateLimitKey);
276: const sbaseSourcesRateLimit = rateLimit('sbase-sources', process.env.NODE_ENV === 'test' ? 1_000 : 240, 10 * 60_000, authenticatedRateLimitKey);
277: const sbaseImageRateLimit = rateLimit('sbase-image', process.env.NODE_ENV === 'test' ? 1_000 : 12, 10 * 60_000, authenticatedRateLimitKey);
278: const zsourcingRateLimit = rateLimit('zsourcing', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000, authenticatedRateLimitKey);
279: app.use('/api/sbase/search', sbaseSearchRateLimit);
280: app.use('/api/sbase/image', sbaseImageRateLimit);
281: app.use('/api/sbase/sources', sbaseSourcesRateLimit);
282: /* Z Sourcing (أمر المالك 28/11): مسار مستقل للمزوّد الجديد Nexscope —
283:    بلا مفتاح على الخادم يرفض 503 صادقاً، ولا يلمس sbase/AYWEBS/Z Lens. */
284: app.use('/api/zsourcing', zsourcingRateLimit);
285: // Z Lens mobile : la détection seule (cadre de sélection + Live) a son PROPRE
```

```text
376: // Database, Scraper & Vision Engine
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
412: lensCacheCleanupTimer.unref?.();
413: // Persistence guardrail: in production a relative DATABASE_PATH usually means the
414: // SQLite file sits on the ephemeral container filesystem — every deploy/restart
415: // would then boot a fresh database and orders/CMS content would appear "lost".
416: if (process.env.NODE_ENV === 'production' && databasePath && !path.isAbsolute(databasePath)) {
417:   console.warn(`[database] WARNING: DATABASE_PATH=${databasePath} is relative in production. ` +
418:     'Point it at an ABSOLUTE path on persistent storage (Render: /opt/render/project/src/data/qatafo.sqlite), ' +
419:     'otherwise the database is lost on restart.');
420: }
421: // ERP Core foundation (P1): sequences, employees, audit columns, permission grants,
422: // event log, notification payload columns. Idempotent, additive only, never drops anything.
423: const erpCoreBoot = bootstrapErpCore(db);
424: // AYWEBs (Master Order §42) : fondation additive au démarrage — tables `ayweb_*`
425: // et clés de numérotation AYW-/AYWITEM-/AYWREQ- dans le moteur erp_sequences.
426: try {
427:   ensureAyWebsSchema(db);
428: } catch (error: any) {
429:   console.error('[aywebs] schema initialization failed:', error?.message || error);
430:   console.error('[aywebs] shopping layer unavailable until this is fixed');
431: }
432: if (process.env.NODE_ENV !== 'test') {
433:   console.info(`[erp-core] employés créés=${erpCoreBoot.employeesCreated} grants miroir=${erpCoreBoot.permissionGrantsSeeded} modules=${ERP_MODULES.length}`);
434: }
435: const scraper = new SmartLinkScraper();
```

```text
566: app.use('/api', (_req, res, next) => {
567:   res.setHeader('Cache-Control', 'no-store');
568:   next();
569: });
570: // L'observateur du parcours d'achat est monté AVANT les routeurs : il voit la réponse réelle
571: // de la caisse, donc il compte chaque refus — celui qu'on a prévu comme celui qu'on ajoutera
572: // demain sans y penser. C'est la seule mesure de ce fichier qui ne dépend d'aucune liste.
573: app.use('/api/checkout', observeCheckoutFunnel(db));
574: /*
575:  * Capacité & santé de l'infrastructure (audit d'architecture 12/11) — lecture seule.
576:  * CRM : Modules & environnement → « Capacité du serveur ». Aucune donnée personnelle.
577:  */
578: app.get('/api/admin/ops/metrics', requireAdmin(db, 'settings:read'), (_req, res) => {
579:   res.setHeader('Cache-Control', 'private, no-store');
580:   res.json({ success: true, data: opsMetrics.snapshot() });
581: });
582: /*
583:  * Supervision externe (Prometheus / Grafana Cloud / Better Stack) : fermée tant que
584:  * `OPS_METRICS_TOKEN` n'est pas défini, puis jeton porteur obligatoire (comparaison
585:  * à temps constant). Aucun identifiant, aucune URL : des agrégats seulement.
586:  */
587: app.get('/api/ops/metrics', (req, res) => {
588:   const expected = String(process.env.OPS_METRICS_TOKEN || '').trim();
589:   const supplied = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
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
```

```text
744: const housekeeping = setInterval(() => {
745:   if (!runBackgroundJobs) return;
746:   try {
747:     const now = new Date().toISOString();
748:     db.run(`DELETE FROM customer_sessions WHERE expires_at <= ?`, now);
749:     db.run(`DELETE FROM customer_otp_challenges WHERE expires_at <= ?`, now);
750:   } catch (error: any) { console.warn('[housekeeping]', error?.message || 'failed'); }
751: }, 3600_000);
752: housekeeping.unref?.();
753: 
754: // Sauvegarde SQLite périodique dans le même processus Render afin d'accéder au
755: // disque persistant. Le script peut ensuite pousser la copie vers S3/R2/B2.
756: const backupIntervalHours = Math.max(0, Math.min(168, Number(process.env.BACKUP_INTERVAL_HOURS || 0)));
757: const backupIntervalMs = backupIntervalHours * 60 * 60 * 1000;
758: let backupTimer: NodeJS.Timeout | null = null;
759: let backupRunning = false;
760: function runBackupIfDue() {
761:   if (!backupIntervalMs || backupRunning || process.env.NODE_ENV === 'test') return;
762:   const backupDir = path.resolve(process.cwd(), process.env.BACKUP_DIR || 'data/backups');
763:   const newest = fs.existsSync(backupDir)
764:     ? fs.readdirSync(backupDir).filter((name) => /^zayrovi-.*\.sqlite$/.test(name))
765:       .map((name) => fs.statSync(path.join(backupDir, name)).mtimeMs).reduce((max, value) => Math.max(max, value), 0)
766:     : 0;
767:   if (newest && Date.now() - newest < backupIntervalMs) return;
768:   backupRunning = true;
769:   const child = spawn(process.execPath, [path.resolve(process.cwd(), 'scripts/backup-sqlite.mjs')], {
770:     cwd: process.cwd(), env: process.env, stdio: ['ignore', 'pipe', 'pipe'],
771:   });
772:   let output = '';
773:   child.stdout.on('data', (chunk) => { output = `${output}${String(chunk)}`.slice(-4000); });
774:   child.stderr.on('data', (chunk) => { output = `${output}${String(chunk)}`.slice(-4000); });
775:   child.once('error', (error) => { console.error('[backup] تعذر تشغيل النسخ المجدول:', error.message); });
776:   child.once('close', (code) => {
777:     backupRunning = false;
778:     if (code === 0) console.info(`[backup] اكتملت النسخة المجدولة: ${output.trim()}`);
779:     else console.error(`[backup] فشلت النسخة المجدولة (exit=${code}): ${output.trim()}`);
780:   });
781: }
782: if (runBackgroundJobs && backupIntervalMs && process.env.NODE_ENV !== 'test') {
783:   const initial = setTimeout(runBackupIfDue, 60_000);
784:   initial.unref?.();
785:   backupTimer = setInterval(runBackupIfDue, Math.min(backupIntervalMs, 60 * 60 * 1000));
786:   backupTimer.unref?.();
787: }
788: 
789: // Durable welcome/reset mail: retries survive process restarts. Never run delivery in tests.
790: const customerMailTimer = runBackgroundJobs && process.env.NODE_ENV !== 'test'
791:   ? setInterval(() => { void processCustomerAuthMail(db).catch(() => console.warn('[Customer Auth Mail] Worker unavailable')); }, 15_000)
792:   : null;
793: customerMailTimer?.unref();
794: 
795: // Taux de change LIVE (audit pricing 23/09/2026) : aligne pricing_config sur le
796: // marché (ExchangeRate-API par défaut), version++ et re-tarification inclus.
797: // Jamais en test ; se suspend quand un admin saisit un taux manuellement.
798: if (runBackgroundJobs && process.env.NODE_ENV !== 'test') {
799:   startFxRatesScheduler(db);
800:   startPriceWatchScheduler(db, scraper);
801: }
802: 
803: // Start Server
```


<a id="s02"></a>
## S02 — `src/db/database.ts`

SHA256 `f980acc0e3b9b30b54387cac04a78fb4540b21e0e9c9e2060af9cf48274ab9c6` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/db/database.ts)

```text
196: const ORDERS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS orders (
197:   id TEXT PRIMARY KEY,
198:   order_number TEXT NOT NULL UNIQUE,
199:   customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
200:   account_id TEXT REFERENCES customer_accounts(id) ON DELETE SET NULL,
201:   /* source-agnostic: la source d'une commande est une métadonnée libre (registre discovery_sources), jamais une liste fermée */
202:   source TEXT NOT NULL DEFAULT 'OTHER',
203:   arrival_id TEXT REFERENCES arrivals(id) ON DELETE SET NULL,
204:   status TEXT NOT NULL CHECK(status IN ('CREATED','AWAITING_DEPOSIT','AWAITING_PAYMENT_VERIFICATION','CONFIRMED','PREPARING','SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED','CANCELLED')),
205:   payment_status TEXT NOT NULL DEFAULT 'PENDING' CHECK(payment_status IN ('PENDING','PENDING_VERIFICATION','PAID','PARTIALLY_PAID','FAILED','REJECTED','REFUNDED')),
206:   payment_method TEXT NOT NULL DEFAULT 'PENDING_SELECTION' CHECK(payment_method IN ('PENDING_SELECTION','COD','D17','FLOUCI','CARD','BANK_TRANSFER','POSTE')),
207:   deposit_percent REAL NOT NULL DEFAULT 20,
208:   deposit_amount_tnd REAL NOT NULL DEFAULT 0,
209:   deposit_discount_tnd REAL NOT NULL DEFAULT 0,
210:   deposit_status TEXT NOT NULL DEFAULT 'PENDING' CHECK(deposit_status IN ('NONE','PENDING','SUBMITTED','PAID','REJECTED')),
211:   deposit_proof_path TEXT NOT NULL DEFAULT '',
212:   deposit_submitted_at TEXT,
213:   deposit_paid_at TEXT,
214:   deposit_reviewed_by TEXT,
215:   deposit_review_note TEXT NOT NULL DEFAULT '',
216:   tracking_code TEXT NOT NULL DEFAULT '',
217:   invoice_number TEXT NOT NULL DEFAULT '',
218:   invoice_path TEXT NOT NULL DEFAULT '',
219:   subtotal_tnd REAL NOT NULL,
220:   customs_tnd REAL NOT NULL DEFAULT 0,
221:   shipping_tnd REAL NOT NULL DEFAULT 0,
222:   service_tnd REAL NOT NULL DEFAULT 0,
223:   express_tnd REAL NOT NULL DEFAULT 0,
224:   discount_tnd REAL NOT NULL DEFAULT 0,
225:   total_tnd REAL NOT NULL,
226:   pricing_snapshot TEXT NOT NULL,
227:   governorate TEXT NOT NULL,
228:   address TEXT NOT NULL,
229:   phone TEXT NOT NULL,
230:   contact_email TEXT NOT NULL DEFAULT '',
231:   recipient_name TEXT NOT NULL DEFAULT '',
232:   delivery_latitude REAL,
233:   delivery_longitude REAL,
234:   /* Mode de livraison : sans lui, l'entrepot ne sait pas OU envoyer le colis. */
235:   delivery_mode TEXT NOT NULL DEFAULT 'home' CHECK(delivery_mode IN ('home','desk','pickup')),
236:   /* Point de retrait choisi (bureau ZAYROVI ou relais). Vide pour une livraison à domicile. */
237:   pickup_point_id TEXT NOT NULL DEFAULT '',
238:   terms_accepted_at TEXT,
239:   locale TEXT NOT NULL DEFAULT 'fr-TN',
240:   notes TEXT NOT NULL DEFAULT '',
241:   created_at TEXT NOT NULL,
242:   updated_at TEXT NOT NULL
243: );`;
244: 
245: const ORDERS_INDEXES_SQL = [
246:   'CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id, created_at DESC);',
```

```text
279: const PAYMENTS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS payments (
280:   id TEXT PRIMARY KEY,
281:   payment_number TEXT,
282:   order_id TEXT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
283:   method TEXT NOT NULL DEFAULT 'PENDING_SELECTION' CHECK(method IN ('PENDING_SELECTION','COD','D17','FLOUCI','CARD','BANK_TRANSFER','POSTE')),
284:   status TEXT NOT NULL CHECK(status IN ('PENDING','PENDING_VERIFICATION','PAID','PARTIALLY_PAID','FAILED','REJECTED','REFUNDED')),
285:   amount_tnd REAL NOT NULL,
286:   currency TEXT NOT NULL DEFAULT 'TND',
287:   reference TEXT,
288:   provider TEXT NOT NULL DEFAULT '',
289:   gateway_payment_ref TEXT,
290:   confirmed_by TEXT,
291:   confirmed_at TEXT,
292:   created_at TEXT NOT NULL,
293:   updated_at TEXT NOT NULL
294: );`;
295: 
296: const DELIVERIES_TABLE_SQL = `CREATE TABLE IF NOT EXISTS deliveries (
297:   id TEXT PRIMARY KEY,
298:   order_id TEXT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
299:   governorate TEXT NOT NULL,
300:   address TEXT NOT NULL,
301:   phone TEXT NOT NULL,
302:   latitude REAL,
303:   longitude REAL,
304:   status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','PREPARING','SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED','FAILED','RETURNED')),
305:   expected_at TEXT,
306:   shipped_at TEXT,
307:   delivered_at TEXT,
308:   notes TEXT NOT NULL DEFAULT '',
309:   carrier TEXT NOT NULL DEFAULT '',
310:   tracking_number TEXT NOT NULL DEFAULT '',
311:   tracking_url TEXT NOT NULL DEFAULT '',
312:   created_at TEXT NOT NULL,
313:   updated_at TEXT NOT NULL
314: );`;
```

```text
352:   constructor(dbPath?: string) {
353:     const dataDir = path.resolve(process.cwd(), 'data');
354:     if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
355: 
356:     const resolvedPath = dbPath || path.join(dataDir, 'qatafo.sqlite');
357:     this.databasePath = resolvedPath;
358:     const existingDatabase = resolvedPath !== ':memory:' && fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).size > 0;
359:     this.db = new Database(resolvedPath);
360:     this.db.function('catalog_search_fold', { deterministic: true }, foldCatalogSearch);
361:     this.db.pragma('journal_mode = WAL');
362:     this.db.pragma('foreign_keys = ON');
363:     this.db.pragma('busy_timeout = 5000');
364:     this.backupBeforeArrivalMultistoreMigration(resolvedPath, existingDatabase);
365:     // Ancienne marque → ZAYROVI (tables, colonnes, codes) AVANT le schéma : sinon
366:     // les `CREATE TABLE IF NOT EXISTS` créeraient des tables vides à côté des anciennes.
367:     if (existingDatabase) migrateFormerBrandIdentifiers(this.db, resolvedPath);
368:     this.initSchema();
369:     if (!existingDatabase) markFormerBrandMigrated(this.db);
370:     registerLensTracePersistence({
371:       save: (requestId, trace, totalBackendMs, createdAt) => {
372:         this.db.prepare('INSERT OR REPLACE INTO zayrovix_lens_traces (request_id, trace, total_backend_ms, created_at) VALUES (?, ?, ?, ?)').run(requestId, trace, totalBackendMs, createdAt);
373:       },
374:       loadRecent: (limit) => this.db.prepare('SELECT trace FROM zayrovix_lens_traces ORDER BY created_at DESC LIMIT ?').all(limit) as Array<{ trace: string }>,
375:     });
376:     // Double authentification de la console (TOTP, 12/11/2026) — voir src/admin/totp.ts.
```

```text
2594:       CREATE TABLE IF NOT EXISTS payment_transactions (
2595:         id TEXT PRIMARY KEY,
2596:         transaction_number TEXT NOT NULL UNIQUE,
2597:         payment_id TEXT NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
2598:         order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
2599:         account_id TEXT REFERENCES customer_accounts(id) ON DELETE SET NULL,
2600:         provider TEXT NOT NULL,
2601:         provider_reference TEXT,
2602:         checkout_url TEXT NOT NULL DEFAULT '',
2603:         amount_tnd REAL NOT NULL,
2604:         currency TEXT NOT NULL DEFAULT 'TND',
2605:         status TEXT NOT NULL CHECK(status IN ('PENDING','PENDING_VERIFICATION','PAID','PARTIALLY_PAID','FAILED','REJECTED','REFUNDED')),
2606:         failure_reason TEXT NOT NULL DEFAULT '',
2607:         provider_payload TEXT NOT NULL DEFAULT '{}',
2608:         confirmed_at TEXT,
2609:         created_at TEXT NOT NULL,
2610:         updated_at TEXT NOT NULL
2611:       );
2612:       CREATE INDEX IF NOT EXISTS idx_transactions_register_date ON payment_transactions(created_at DESC, id DESC);
2613:       CREATE INDEX IF NOT EXISTS idx_transactions_account ON payment_transactions(account_id, created_at DESC);
2614:       CREATE INDEX IF NOT EXISTS idx_transactions_payment ON payment_transactions(payment_id, created_at DESC);
2615:       CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_provider_ref ON payment_transactions(provider, provider_reference)
2616:         WHERE provider_reference IS NOT NULL AND provider_reference!='';
```

```text
2658:       CREATE TABLE IF NOT EXISTS order_refunds (
2659:         id TEXT PRIMARY KEY,
2660:         refund_number TEXT NOT NULL UNIQUE,
2661:         order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
2662:         account_id TEXT REFERENCES customer_accounts(id) ON DELETE SET NULL,
2663:         amount_tnd REAL NOT NULL,
2664:         method TEXT NOT NULL DEFAULT 'BANK_TRANSFER',
2665:         reference TEXT NOT NULL DEFAULT '',
2666:         reason TEXT NOT NULL DEFAULT '',
2667:         source TEXT NOT NULL DEFAULT 'MANUAL',
2668:         recorded_by TEXT,
2669:         created_at TEXT NOT NULL
2670:       );
2671:       CREATE INDEX IF NOT EXISTS idx_order_refunds_order ON order_refunds(order_id, created_at DESC);
2672: 
```

```text
3721:   public createOrderFromCart(sessionId: string, input: CheckoutInput, accountId: string) {
3722:     const items = this.getItems(sessionId, accountId);
3723:     if (items.length === 0) throw new Error('EMPTY_CART');
3724:     const rules = this.getPricingRules();
3725:     const now = new Date().toISOString();
3726:     const orderId = `order_${randomUUID()}`;
3727:     const orderNumber = `AYR-${randomInt(100000, 1000000)}`;
3728:     const normalizedPhone = input.phone.replace(/\s+/g, ' ').trim();
3729: 
3730:     return this.transaction(() => {
3731:       const account = this.get<any>('SELECT id,status,phone_verified_at,email_verified_at FROM customer_accounts WHERE id=?', accountId);
3732:       if (!account || account.status !== 'ACTIVE') {
3733:         throw new Error('ACCOUNT_UNAVAILABLE');
3734:       }
3735:       // Le téléphone de livraison saisi au checkout fait foi (la vérification SMS est optionnelle).
3736: 
3737:       const accountPhoneDigits = normalizeCustomerPhone(normalizedPhone);
3738:       // Le champ indexé couvre les données migrées. Les variantes exactes gardent
3739:       // la compatibilité avec une intégration qui insérerait encore un contact sans normalized_phone.
3740:       let customer = this.get<any>(`SELECT * FROM customers
3741:         WHERE normalized_phone=? OR phone IN (?,?,?,?)
3742:         ORDER BY CASE WHEN normalized_phone=? THEN 0 ELSE 1 END,updated_at DESC LIMIT 1`,
3743:       accountPhoneDigits, accountPhoneDigits, `+216${accountPhoneDigits}`, `216${accountPhoneDigits}`, `00216${accountPhoneDigits}`, accountPhoneDigits);
3744:       if (!customer) {
3745:         const customerId = `customer_${randomUUID()}`;
3746:         this.run(`INSERT INTO customers (id,name,phone,normalized_phone,governorate,address,registered_at,status,updated_at)
3747:           VALUES (?,?,?,?,?,?,?,'ACTIVE',?)`, customerId, input.name, normalizedPhone, accountPhoneDigits, input.governorate, input.address, now, now);
3748:         customer = this.get<any>('SELECT * FROM customers WHERE id = ?', customerId)!;
3749:       } else if (account.phone_verified_at || account.email_verified_at) {
3750:         // A delivery phone supplied by an unverified account must not overwrite
3751:         // an existing CRM record. All checkout details live on the order.
3752:         this.run('UPDATE customers SET name=?,normalized_phone=?,governorate=?,address=?,updated_at=? WHERE id=?',
3753:           input.name, accountPhoneDigits, input.governorate, input.address, now, customer.id);
3754:       }
3755: 
3756:       const promoApplied: Array<{ itemId: string; title: string; categoryId: string; percent: number; label: string; source: string; ruleId: string; discountTND: number }> = [];
3757:       const breakdowns = items.map((item) => {
3758:         const quote = quoteCartLine(this, item);
3759:         const { price, promo } = quote;
3760:         if (promo) promoApplied.push({
```

```text
3790:       // when CARD was explicitly selected (legacy/API clients); the current checkout
3791:       // uses PENDING_SELECTION and lets the customer choose from the order detail.
3792:       const isCard = String(input.paymentMethod).toUpperCase() === 'CARD';
3793:       const cardDiscountPercent = isCard ? this.getCardDiscountPercent() : 0;
3794:       const depositDiscount = Math.round(depositBase * cardDiscountPercent / 100 * 1000) / 1000;
3795:       const depositAmount = Math.round((depositBase - depositDiscount) * 1000) / 1000;
3796:       const balanceAfterDeposit = Math.round((totals.total - depositAmount) * 1000) / 1000;
3797: 
3798:       this.run(`INSERT INTO orders (
3799:         id,order_number,customer_id,account_id,source,arrival_id,status,payment_status,payment_method,
3800:         deposit_percent,deposit_amount_tnd,deposit_discount_tnd,deposit_status,
3801:         subtotal_tnd,customs_tnd,shipping_tnd,service_tnd,express_tnd,discount_tnd,total_tnd,
3802:         pricing_snapshot,promo_json,governorate,address,phone,contact_email,recipient_name,delivery_latitude,delivery_longitude,
3803:         delivery_mode,pickup_point_id,terms_accepted_at,locale,notes,created_at,updated_at
3804:       ) VALUES (?,?,?,?,?,?,'AWAITING_DEPOSIT','PENDING',?,?,?,?,'PENDING',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
3805:       orderId, orderNumber, customer.id, accountId, source, null, input.paymentMethod,
3806:         depositPercent, depositAmount, depositDiscount,
3807:       totals.subtotal, totals.customs, totals.shipping, totals.service, totals.express, totals.discount, totals.total,
3808:       snapshot, promoApplied.length ? JSON.stringify({ resolvedAt: now, items: promoApplied }) : '', input.governorate, input.address, normalizedPhone, input.email, input.name, input.latitude, input.longitude,
3809:       input.deliveryMode || 'home', input.pickupPointId || '',
3810:       input.termsAcceptedAt, input.locale, '', now, now);
3811: 
3812:       for (const { item, price } of breakdowns) {
3813:         reserveCatalogueSale(this, item, orderId);
3814:         this.run(`INSERT INTO order_items (
3815:           id,order_id,product_id,arrival_id,product_name,source_platform,source_url,image_url,variant,
3816:           requested_size,requested_color,customer_note,reference_url,price_verification_status,quantity,
3817:           original_price,currency,exchange_rate,converted_price_tnd,customs_tnd,shipping_tnd,service_tnd,express_tnd,
3818:           discount_tnd,total_tnd,pricing_snapshot,created_at
3819:         ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
3820:         `order_item_${randomUUID()}`, orderId, catalogId(item.externalId), null, item.title, item.store.toUpperCase(), item.sourceUrl,
3821:         item.imageUrl, item.variant, item.requestedSize, item.requestedColor, item.customerNote, item.referenceUrl,
3822:         item.priceVerificationStatus, item.quantity, item.sourcePrice, item.sourceCurrency, price.exchangeRate,
3823:         price.convertedPriceTND, price.customsFeeTND, price.shippingFeeTND, price.serviceFeeTND, price.expressFeeTND,
3824:         price.discountTND, price.totalTND, JSON.stringify(price), now);
3825:       }
3826: 
3827:       this.run(`INSERT INTO order_status_history (id,order_id,from_status,to_status,note,changed_by,created_at)
3828:         VALUES (?,?,NULL,'AWAITING_DEPOSIT',?,NULL,?)`, `history_${randomUUID()}`, orderId,
3829:         `Commande créée — en attente du paiement de l'acompte (${depositPercent}%).`, now);
3830:       this.run(`INSERT INTO payments (id,payment_number,order_id,method,status,amount_tnd,currency,reference,provider,created_at,updated_at)
3831:         VALUES (?,?,?,?,'PENDING',?,'TND',NULL,'',?,?)`, `payment_${randomUUID()}`, this.generatePaymentNumber(), orderId, input.paymentMethod, depositAmount, now, now);
3832:       this.run(`INSERT INTO deliveries (id,order_id,governorate,address,phone,latitude,longitude,status,created_at,updated_at)
3833:         VALUES (?,?,?,?,?,?,?,'PENDING',?,?)`, `delivery_${randomUUID()}`, orderId, input.governorate, input.address, normalizedPhone, input.latitude, input.longitude, now, now);
3834:       const methodNotice = input.paymentMethod === 'PENDING_SELECTION' ? 'choisissez votre mode de paiement' : `mode ${String(input.paymentMethod)}`;
3835:       // L'interrupteur « Commandes » du client décide de l'écriture de ce message.
3836:       if (customerAcceptsNotification(this, accountId, 'order')) {
3837:         this.run(`INSERT INTO customer_notifications (id,account_id,type,title,message,action_url,created_at)
3838:           VALUES (?,?,'ORDER','Acompte à régler',?, ?, ?)`, `notification_${randomUUID()}`, accountId,
3839:           `Commande ${orderNumber} enregistrée : réglez l'acompte de ${depositAmount.toFixed(3)} DT (${methodNotice}) pour la confirmer.${depositDiscount > 0 ? ` Remise carte −${depositDiscount.toFixed(3)} DT appliquée.` : ''}`, `/compte/commandes/${orderId}`, now);
3840:       }
3841:       this.notifyAdmins('ORDER', 'Nouvelle commande',
3842:         `${orderNumber} — ${totals.total.toFixed(3)} DT, acompte ${depositAmount.toFixed(3)} DT en attente.`,
3843:         `/admin?section=orders&order=${orderId}`);
3844:       this.clearCart(sessionId, accountId);
3845: 
3846:       return {
3847:         orderId,
3848:         orderNumber,
3849:         totalTND: Math.round(totals.total * 1000) / 1000,
3850:         itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
3851:         customer: {
3852:           name: input.name, email: input.email, phone: normalizedPhone, city: input.governorate, address: input.address,
3853:           paymentMethod: input.paymentMethod.toLowerCase(), latitude: input.latitude, longitude: input.longitude,
3854:           termsAccepted: true, locale: input.locale,
3855:         },
3856:         breakdown: {
3857:           subtotalTnd: Math.round(totals.subtotal * 1000) / 1000,
3858:           customsTnd: Math.round(totals.customs * 1000) / 1000,
3859:           shippingTnd: Math.round(totals.shipping * 1000) / 1000,
3860:           serviceTnd: Math.round(totals.service * 1000) / 1000,
```

```text
3990:   /** Montants encaissés et remboursés d'une commande — le plafond, en une forme unique. */
3991:   public orderRefundBalance(orderId: string) {
3992:     const payment = this.get<any>('SELECT id,status,amount_tnd FROM payments WHERE order_id=?', orderId);
3993:     const encashedTransactions = Number(this.get<any>(
3994:       "SELECT COALESCE(SUM(amount_tnd),0) total FROM payment_transactions WHERE order_id=? AND status='PAID'", orderId)?.total || 0);
3995:     const encashed = encashedTransactions > 0
3996:       ? encashedTransactions
3997:       : (payment && ['PAID', 'REFUNDED', 'PARTIALLY_PAID'].includes(String(payment.status)) ? Number(payment.amount_tnd) : 0);
3998:     const refunded = Number(this.get<any>('SELECT COALESCE(SUM(amount_tnd),0) total FROM order_refunds WHERE order_id=?', orderId)?.total || 0);
3999:     const round = (value: number) => Math.round(value * 1000) / 1000;
4000:     return { encashedTnd: round(encashed), refundedTnd: round(refunded), refundableTnd: round(Math.max(0, encashed - refunded)) };
4001:   }
4002: 
4003:   public listOrderRefunds(orderId: string) {
4004:     return this.all<any>('SELECT * FROM order_refunds WHERE order_id=? ORDER BY created_at DESC', orderId);
4005:   }
4006: 
4007:   /**
4008:    * Enregistre un remboursement déclaré par un opérateur.
4009:    *
4010:    * Trois refus explicites, parce qu'un ERP doit refuser plutôt que d'écrire un
4011:    * chiffre faux : aucun encaissement sur la commande, dépassement de
4012:    * l'encaissé, et montant/motif absents. La notification client est soumise à
4013:    * sa préférence « Paiements ».
4014:    */
4015:   public recordOrderRefund(orderId: string, adminId: string, input: { amountTnd: number; method?: string; reference?: string; reason: string }) {
4016:     return this.transaction(() => {
4017:       const order = this.get<any>('SELECT * FROM orders WHERE id=?', orderId);
4018:       if (!order) throw new Error('ORDER_NOT_FOUND');
4019:       const balance = this.orderRefundBalance(orderId);
4020:       if (balance.encashedTnd <= 0) throw new Error('REFUND_NOTHING_ENCASHED');
4021:       const amount = Math.round(Number(input.amountTnd) * 1000) / 1000;
4022:       if (!Number.isFinite(amount) || amount <= 0) throw new Error('REFUND_AMOUNT_INVALID');
4023:       if (balance.refundableTnd <= 0) throw new Error('REFUND_ALREADY_SETTLED');
4024:       if (amount > balance.refundableTnd + 0.0005) throw new Error('REFUND_EXCEEDS_ENCASHED');
4025:       const reason = String(input.reason || '').trim().slice(0, 500);
4026:       if (!reason) throw new Error('REFUND_REASON_REQUIRED');
4027:       const method = ['CARD', 'BANK_TRANSFER', 'POSTE', 'CASH', 'WALLET', 'OTHER'].includes(String(input.method || '').toUpperCase())
4028:         ? String(input.method).toUpperCase() : 'OTHER';
4029:       const reference = String(input.reference || '').trim().slice(0, 120);
4030:       const now = new Date().toISOString();
4031:       const id = `refund_${randomUUID()}`;
4032:       const number = this.generateRefundNumber();
4033:       this.run(`INSERT INTO order_refunds (id,refund_number,order_id,account_id,amount_tnd,method,reference,reason,source,recorded_by,created_at)
4034:         VALUES (?,?,?,?,?,?,?,?,'MANUAL',?,?)`, id, number, orderId, order.account_id, amount, method, reference, reason, adminId, now);
4035:       const settled = amount >= balance.refundableTnd - 0.0005;
4036:       if (settled) {
4037:         this.run("UPDATE orders SET payment_status='REFUNDED',updated_at=? WHERE id=? AND payment_status IN ('PAID','PARTIALLY_PAID')", now, orderId);
4038:         this.run("UPDATE payments SET status='REFUNDED',updated_at=? WHERE order_id=? AND status='PAID'", now, orderId);
4039:       }
4040:       this.run(`INSERT INTO order_status_history (id,order_id,from_status,to_status,note,changed_by,created_at)
4041:         VALUES (?,?,?,?,?,?,?)`, `history_${randomUUID()}`, orderId, order.status, order.status,
4042:         `Remboursement ${number} déclaré : ${amount.toFixed(3)} DT (${method})${settled ? ' — solde encaissé intégralement remboursé.' : '.'} Motif : ${reason.slice(0, 200)}`, adminId, now);
4043:       if (order.account_id && customerAcceptsNotification(this, order.account_id, 'payment')) {
4044:         this.run(`INSERT INTO customer_notifications (id,account_id,type,title,message,action_url,created_at)
4045:           VALUES (?,?,'PAYMENT','Remboursement enregistré',?,?,?)`, `notification_${randomUUID()}`, order.account_id,
4046:           `Un remboursement de ${amount.toFixed(3)} DT a été enregistré pour la commande ${order.order_number}. Référence ${number}.`,
4047:           `/compte/commandes/${orderId}`, now);
4048:       }
```

```text
4144: 
4145:   public markCardTransactionFailed(transactionId: string, reason: string, providerPayload: unknown = {}) {
4146:     const transaction = this.get<any>('SELECT * FROM payment_transactions WHERE id=?', transactionId);
4147:     if (!transaction || transaction.status === 'PAID') return transaction;
4148:     const now = new Date().toISOString();
4149:     this.transaction(() => {
4150:       this.run(`UPDATE payment_transactions SET status='FAILED',failure_reason=?,provider_payload=?,updated_at=? WHERE id=?`,
4151:         String(reason || 'Gateway payment failed').slice(0, 500), JSON.stringify(providerPayload ?? {}).slice(0, 10_000), now, transaction.id);
4152:       this.run(`UPDATE payments SET status='FAILED',updated_at=? WHERE id=?`, now, transaction.payment_id);
4153:       this.run(`UPDATE orders SET payment_status='FAILED',status='AWAITING_DEPOSIT',deposit_status='PENDING',updated_at=? WHERE id=?`, now, transaction.order_id);
4154:     });
4155:     return this.get<any>('SELECT * FROM payment_transactions WHERE id=?', transaction.id);
4156:   }
4157: 
4158:   /** Card success is written only after a server-to-server provider verification. */
4159:   public confirmCardTransaction(transactionId: string, providerPayload: unknown) {
4160:     return this.transaction(() => {
4161:       const transaction = this.get<any>(`SELECT t.*,p.method payment_method,o.order_number,o.status order_status
4162:         FROM payment_transactions t JOIN payments p ON p.id=t.payment_id JOIN orders o ON o.id=t.order_id WHERE t.id=?`, transactionId);
4163:       if (!transaction) throw new Error('TRANSACTION_NOT_FOUND');
4164:       if (transaction.status === 'PAID') return this.get<any>('SELECT * FROM orders WHERE id=?', transaction.order_id);
4165:       if (transaction.payment_method !== 'CARD' || !transaction.provider_reference) throw new Error('CARD_TRANSACTION_INVALID');
4166:       const now = new Date().toISOString();
4167:       this.run(`UPDATE payment_transactions SET status='PAID',failure_reason='',provider_payload=?,confirmed_at=?,updated_at=? WHERE id=?`,
4168:         JSON.stringify(providerPayload ?? {}).slice(0, 10_000), now, now, transaction.id);
4169:       this.run(`UPDATE payments SET status='PAID',reference=?,confirmed_by='STRIPE',confirmed_at=?,updated_at=? WHERE id=?`,
4170:         transaction.provider_reference, now, now, transaction.payment_id);
4171:       this.run(`UPDATE orders SET status='CONFIRMED',payment_status='PAID',deposit_status='PAID',deposit_paid_at=?,
4172:         deposit_reviewed_by='STRIPE',deposit_review_note='',updated_at=? WHERE id=?`, now, now, transaction.order_id);
4173:       this.run(`INSERT INTO order_status_history (id,order_id,from_status,to_status,note,changed_by,created_at)
4174:         VALUES (?,?,?,'CONFIRMED',?,'STRIPE',?)`, `history_${randomUUID()}`, transaction.order_id, transaction.order_status,
4175:         `Acompte carte ${Number(transaction.amount_tnd).toFixed(3)} DT vérifié par Stripe. Transaction ${transaction.transaction_number}.`, now);
4176:       if (transaction.account_id && customerAcceptsNotification(this, transaction.account_id, 'payment')) {
4177:         this.run(`INSERT INTO customer_notifications (id,account_id,type,title,message,action_url,created_at)
4178:           VALUES (?,?,'PAYMENT','Paiement carte confirmé',?,?,?)`, `notification_${randomUUID()}`, transaction.account_id,
4179:           `L’acompte de la commande ${transaction.order_number} est payé. Transaction ${transaction.transaction_number}.`, `/compte/commandes/${transaction.order_id}`, now);
4180:       }
4181:       return this.get<any>('SELECT * FROM orders WHERE id=?', transaction.order_id);
4182:     });
4183:   }
```

```text
4216:   public confirmOrderDeposit(orderId: string, adminId: string, note = '') {
4217:     return this.transaction(() => {
4218:       const order = this.get<any>('SELECT * FROM orders WHERE id=?', orderId);
4219:       if (!order) throw new Error('ORDER_NOT_FOUND');
4220:       const payment = this.get<any>('SELECT * FROM payments WHERE order_id=?', orderId);
4221:       const proof = this.get<any>(`SELECT * FROM payment_proofs WHERE order_id=? AND status='PENDING_VERIFICATION' ORDER BY submitted_at DESC LIMIT 1`, orderId);
4222:       if (!payment || !proof || order.status !== 'AWAITING_PAYMENT_VERIFICATION' || !['BANK_TRANSFER', 'POSTE'].includes(String(payment.method))) {
4223:         throw new Error('DEPOSIT_NOT_REVIEWABLE');
4224:       }
4225:       const now = new Date().toISOString();
4226:       const transactionId = `transaction_${randomUUID()}`;
4227:       const transactionNumber = this.generateTransactionNumber();
4228:       this.run(`UPDATE payment_proofs SET status='APPROVED',reviewed_at=?,reviewed_by=?,rejection_reason='',updated_at=? WHERE id=?`, now, adminId, now, proof.id);
4229:       this.run(`INSERT INTO payment_transactions
4230:         (id,transaction_number,payment_id,order_id,account_id,provider,provider_reference,amount_tnd,currency,status,provider_payload,confirmed_at,created_at,updated_at)
4231:         VALUES (?,?,?,?,?,'MANUAL_TRANSFER',?,?,'TND','PAID','{}',?,?,?)`, transactionId, transactionNumber, payment.id, orderId,
4232:       order.account_id, proof.transfer_reference, Number(payment.amount_tnd), now, now, now);
4233:       this.run(`UPDATE orders SET status='CONFIRMED',payment_status='PAID',deposit_status='PAID',deposit_paid_at=?,deposit_reviewed_by=?,
4234:         deposit_review_note=?,updated_at=? WHERE id=?`, now, adminId, note.slice(0, 500), now, orderId);
4235:       this.run(`UPDATE payments SET status='PAID',reference=?,confirmed_by=?,confirmed_at=?,updated_at=? WHERE id=?`,
4236:         proof.transfer_reference, adminId, now, now, payment.id);
4237:       this.run(`INSERT INTO order_status_history (id,order_id,from_status,to_status,note,changed_by,created_at)
4238:         VALUES (?,?,'AWAITING_PAYMENT_VERIFICATION','CONFIRMED',?,?,?)`, `history_${randomUUID()}`, orderId,
4239:         `Acompte ${Number(order.deposit_amount_tnd).toFixed(3)} DT confirmé. Transaction ${transactionNumber}.${note ? ` ${note.slice(0, 200)}` : ''}`, adminId, now);
4240:       if (order.account_id && customerAcceptsNotification(this, order.account_id, 'payment')) {
4241:         this.run(`INSERT INTO customer_notifications (id,account_id,type,title,message,action_url,created_at)
4242:           VALUES (?,?,'PAYMENT','Acompte confirmé',?,?,?)`, `notification_${randomUUID()}`, order.account_id,
```


<a id="s03"></a>
## S03 — `src/admin/routes.ts`

SHA256 `0758ee98aa37798c11dc002bba0e4c980cb58577799e6161f3dd7316aa2d2447` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/admin/routes.ts)

```text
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
```

```text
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
1980: 
1981:   router.get('/orders', requireAdmin(db, 'commerce:read'), (req, res) => {
1982:     const page = parsePositiveInteger(req.query.page, 1, 100000);
1983:     const pageSize = parsePositiveInteger(req.query.pageSize, 20, 100);
1984:     const search = String(req.query.search || '').trim().slice(0, 100);
1985:     const filters: string[] = [];
1986:     const params: any[] = [];
1987:     if (search) { filters.push("(o.order_number LIKE ? OR COALESCE(NULLIF(o.recipient_name,''),c.name) LIKE ? OR o.phone LIKE ? OR o.invoice_number LIKE ?)"); params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }
1988:     if (typeof req.query.status === 'string' && orderStatuses.includes(req.query.status)) { filters.push('o.status=?'); params.push(req.query.status); }
1989:     if (typeof req.query.payment_status === 'string' && paymentStatuses.includes(req.query.payment_status)) { filters.push('o.payment_status=?'); params.push(req.query.payment_status); }
1990:     const issued = req.query.invoice === 'issued';
1991:     const timeColumn = issued ? 'i.issued_at' : 'o.created_at';
1992:     const since = typeof req.query.days === 'string' ? Number(req.query.days) : 0;
1993:     if ([7, 30, 90].includes(since)) { filters.push(`${timeColumn}>=?`); params.push(new Date(Date.now() - since * 86400000).toISOString()); }
1994:     const join = issued ? "JOIN invoices i ON i.order_id=o.id AND i.status='ISSUED'" : '';
1995:     const fields = issued ? ",i.issued_at invoice_issued_at,(i.file_path <> '') invoice_pdf_ready" : '';
1996:     const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
1997:     const count = db.get<any>(`SELECT COUNT(*) count FROM orders o JOIN customers c ON c.id=o.customer_id ${join} ${where}`, ...params)?.count || 0;
1998:     const rows = db.all<any>(`SELECT o.id,o.order_number,o.invoice_number,o.source,o.status,o.payment_status,o.deposit_status,
1999:       o.deposit_amount_tnd,o.total_tnd,o.created_at,COALESCE(NULLIF(o.recipient_name,''),c.name) customer_name,o.phone customer_phone${fields} FROM orders o JOIN customers c ON c.id=o.customer_id ${join}
2000:       ${where} ORDER BY ${timeColumn} DESC, o.id DESC LIMIT ? OFFSET ?`, ...params, pageSize, (page - 1) * pageSize);
2001:     res.json({ success: true, data: rows, pagination: { page, pageSize, total: Number(count), totalPages: Math.max(1, Math.ceil(Number(count) / pageSize)) } });
2002:   });
2003: 
2004:   registerDhlTrackingRoute(router, db);
2005:   router.get('/orders/:id', requireAdmin(db, 'commerce:read'), (req, res) => {
2006:     const order = db.get<any>(`SELECT o.*,COALESCE(NULLIF(o.recipient_name,''),c.name) customer_name,c.registered_at customer_since FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.id=?`, req.params.id);
2007:     if (!order) return res.status(404).json({ success: false, error: 'Commande introuvable.' });
2008:     const delivery = db.get<any>('SELECT * FROM deliveries WHERE order_id=?', order.id);
2009:     res.set('Cache-Control', 'private, no-store');
2010:     res.json({ success: true, data: {
```


<a id="s04"></a>
## S04 — `src/customer/routes.ts`

SHA256 `11efc6461fe1400e2e65c6ee245de316c5431ea60a7559a359d633d91e325925` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/customer/routes.ts)

```text
435:   // GET /payments/konnect/webhook conservé pour compatibilité (query payment_ref).
436:   const handleStripeWebhookByRef = async (paymentRef: string) => {
437:     if (!/^[A-Za-z0-9_\-]{8,200}$/.test(paymentRef)) throw new Error('CARD_REFERENCE_INVALID');
438:     const transaction = db.get<any>(`SELECT t.*,o.order_number FROM payment_transactions t
439:       JOIN orders o ON o.id=t.order_id WHERE t.provider='STRIPE' AND t.provider_reference=?`, paymentRef);
440:     if (!transaction) throw new Error('TRANSACTION_NOT_FOUND');
441:     if (['PAID','FAILED'].includes(String(transaction.status))) return { already: true };
442:     const verification = await verifyStripeCardPayment({
443:       paymentRef,
444:       expectedAmountTnd: Number(transaction.amount_tnd),
445:       expectedOrderNumber: String(transaction.order_number),
446:       expectedTransactionNumber: String(transaction.transaction_number),
447:     });
448:     if (verification.state === 'PAID') db.confirmCardTransaction(transaction.id, verification.auditPayload);
449:     else if (verification.state === 'FAILED') db.markCardTransactionFailed(transaction.id, 'Paiement refusé ou expiré par la passerelle.', verification.auditPayload);
450:     return { already: false, state: verification.state };
451:   };
452: 
453:   router.get('/payments/konnect/webhook', async (req, res) => {
454:     const paymentRef = String(req.query.payment_ref || req.query.paymentRef || '').trim();
455:     if (!/^[A-Za-z0-9_\-]{8,200}$/.test(paymentRef)) return res.status(400).json({ success: false, error: 'Référence de paiement invalide.' });
456:     try {
457:       await handleStripeWebhookByRef(paymentRef);
458:       return res.json({ success: true });
459:     } catch (error: any) {
460:       if (error?.message === 'TRANSACTION_NOT_FOUND') return res.status(404).json({ success: false, error: 'Transaction introuvable.' });
461:       if (error?.message === 'CARD_REFERENCE_INVALID') return res.status(400).json({ success: false, error: 'Référence de paiement invalide.' });
462:       console.error('[Stripe webhook GET]', error);
463:       return res.status(502).json({ success: false, error: 'Vérification de la passerelle indisponible.' });
464:     }
465:   });
466: 
467:   // Legacy alias — ancien callback Konnect (GET) désormais porté par Stripe
468:   router.get('/payments/stripe/webhook', async (req, res) => {
469:     const paymentRef = String(req.query.payment_ref || req.query.session_id || req.query.sessionId || '').trim();
470:     if (!paymentRef) return res.status(400).json({ success: false, error: 'Référence de paiement invalide.' });
471:     try {
472:       await handleStripeWebhookByRef(paymentRef);
473:       return res.json({ success: true });
474:     } catch (error: any) {
475:       if (error?.message === 'TRANSACTION_NOT_FOUND') return res.status(404).json({ success: false, error: 'Transaction introuvable.' });
476:       console.error('[Stripe webhook GET alias]', error);
477:       return res.status(502).json({ success: false, error: 'Vérification de la passerelle indisponible.' });
478:     }
479:   });
480: 
481:   /*
482:    * Webhook Stripe (POST, signé).
483:    *
484:    * Deux garanties, indépendantes l'une de l'autre :
485:    *  1. la signature `stripe-signature` prouve que l'appel vient de Stripe ;
486:    *  2. même signé, l'événement n'est jamais cru sur parole : on relit la session
487:    *     chez Stripe et on compare montant/devise/référence (handleStripeWebhookByRef).
488:    * Si STRIPE_WEBHOOK_SECRET est configuré, la signature devient OBLIGATOIRE :
489:    * un POST non signé ne peut donc pas provoquer d'appels sortants en boucle.
490:    */
491:   router.post('/payments/stripe/webhook', async (req: any, res) => {
492:     const signature = String(req.headers['stripe-signature'] || '').trim();
493:     const webhookSecret = String(process.env.STRIPE_WEBHOOK_SECRET || '').trim();
494:     if (webhookSecret && (!signature || !req.rawBody)) {
495:       return res.status(400).json({ success: false, error: 'Signature webhook manquante.' });
496:     }
497:     if (webhookSecret && signature && req.rawBody) {
498:       try {
499:         const event = verifyStripeWebhookSignature(req.rawBody, signature);
500:         const object: any = (event as any).data?.object || {};
501:         const sessionId = String(object.object === 'checkout.session' || String(object.id || '').startsWith('cs_') ? object.id || '' : '');
502:         if (sessionId && /^[A-Za-z0-9_\-]{8,200}$/.test(sessionId)) {
503:           try { await handleStripeWebhookByRef(sessionId); } catch (error: any) {
504:             // On répond 200 à Stripe pour éviter des rejeux infinis ; l'état reste
505:             // récupérable par le client via /payments/card/verify.
506:             console.error('[Stripe webhook] vérification différée :', error?.message || error);
507:           }
508:         }
509:         return res.json({ received: true, id: (event as any).id || null });
510:       } catch (error: any) {
511:         console.error('[Stripe webhook signature]', error?.message || error);
512:         return res.status(400).json({ success: false, error: 'Signature webhook invalide.' });
513:       }
514:     }
515:     // Développement uniquement (aucun STRIPE_WEBHOOK_SECRET) : référence explicite.
516:     const body = req.body || {};
517:     const paymentRef = String(body.payment_ref || body.paymentRef || body.session_id || body.sessionId || body.id || '').trim();
518:     if (!paymentRef || !/^[A-Za-z0-9_\-]{8,200}$/.test(paymentRef)) return res.json({ received: true });
519:     try {
520:       await handleStripeWebhookByRef(paymentRef);
521:       return res.json({ success: true });
522:     } catch (error: any) {
523:       if (error?.message === 'TRANSACTION_NOT_FOUND') return res.status(404).json({ success: false, error: 'Transaction introuvable.' });
524:       console.error('[Stripe webhook POST non signé]', error);
525:       return res.status(502).json({ success: false, error: 'Vérification indisponible.' });
526:     }
527:   });
```

```text
1630:   router.post('/account/orders/:id/deposit/method', requireCustomer(db), (req, res) => {
1631:     const account = customerFromRequest(req);
1632:     const requested = String(req.body?.method || '').trim().toUpperCase();
1633:     if (!['CARD','BANK_TRANSFER','POSTE'].includes(requested)) return res.status(400).json({ success: false, error: 'Choisissez carte bancaire, virement bancaire ou transfert postal.' });
1634:     if (requested === 'BANK_TRANSFER' || requested === 'POSTE') {
1635:       const settingKey = requested === 'POSTE' ? 'poste_account' : 'bank_rib';
1636:       const coordinates = String(db.get<any>('SELECT setting_value FROM settings WHERE setting_key=?', settingKey)?.setting_value || '').trim();
1637:       if (!coordinates) return res.status(503).json({ success: false, code: 'TRANSFER_DETAILS_UNAVAILABLE', error: 'Les coordonnées officielles de ce moyen de paiement ne sont pas encore publiées par ZAYROVI.' });
1638:     }
1639:     try {
1640:       const selected = db.selectDepositMethod(req.params.id, requested as 'CARD' | 'BANK_TRANSFER' | 'POSTE', account.id);
1641:       return res.json({ success: true, data: {
1642:         method: requested,
1643:         paymentStatus: selected.payment.status,
1644:         quote: selected.quote,
1645:         cardGatewayAvailable: cardGatewayAvailable(),
1646:       } });
1647:     } catch (error: any) {
1648:       if (error?.message === 'ORDER_NOT_FOUND') return res.status(404).json({ success: false, error: 'Commande introuvable.' });
1649:       return res.status(409).json({ success: false, error: 'Le mode de paiement ne peut plus être modifié pour cette commande.' });
1650:     }
1651:   });
1652: 
1653:   router.post('/account/orders/:id/payments/card/initiate', requireCustomer(db), async (req, res) => {
1654:     const account = customerFromRequest(req);
1655:     if (!cardGatewayAvailable()) return res.status(503).json({ success: false, code: 'CARD_GATEWAY_UNAVAILABLE', error: 'La passerelle carte n’est pas configurée. Aucun débit n’a été tenté.' });
1656:     let created: any;
1657:     try {
1658:       created = db.createCardTransaction(req.params.id, account.id);
1659:       if (created.reused) return res.json({ success: true, data: {
1660:         payUrl: created.transaction.checkout_url,
1661:         transactionNumber: created.transaction.transaction_number,
1662:         amountTnd: created.transaction.amount_tnd,
1663:         status: 'PENDING',
1664:       } });
1665:       const names = String(account.displayName || 'Client ZAYROVI').trim().split(/\s+/);
1666:       const gateway = await initiateStripeCardPayment({
1667:         orderId: String(created.order.id),
1668:         orderNumber: String(created.order.order_number),
1669:         transactionNumber: String(created.transaction.transaction_number),
1670:         amountTnd: Number(created.transaction.amount_tnd),
1671:         firstName: names.shift() || 'Client',
1672:         lastName: names.join(' ') || 'ZAYROVI',
1673:         phone: String(created.order.phone || account.phone || ''),
1674:         email: String(created.order.contact_email || account.email || ''),
1675:       });
1676:       db.bindCardGatewayReference(created.transaction.id, gateway.paymentRef, gateway.payUrl);
1677:       return res.status(201).json({ success: true, data: {
1678:         payUrl: gateway.payUrl,
1679:         transactionNumber: created.transaction.transaction_number,
1680:         amountTnd: created.transaction.amount_tnd,
1681:         status: 'PENDING',
1682:       } });
1683:     } catch (error: any) {
1684:       if (created?.transaction?.id && !created?.reused) db.markCardTransactionFailed(created.transaction.id, error?.message || 'Gateway initiation failed');
1685:       if (error?.message === 'ORDER_NOT_FOUND') return res.status(404).json({ success: false, error: 'Commande introuvable.' });
1686:       if (error?.message === 'CARD_TRANSACTION_PENDING') return res.status(409).json({ success: false, error: 'Un démarrage de paiement est déjà en cours. Réessayez dans un instant.' });
1687:       if (error?.message === 'PAYMENT_METHOD_NOT_SELECTABLE') return res.status(409).json({ success: false, error: 'Cette commande ne peut plus être payée.' });
1688:       console.error('[Card initiation]', error);
1689:       return res.status(502).json({ success: false, code: 'CARD_GATEWAY_ERROR', error: 'La passerelle carte n’a pas pu démarrer le paiement. Aucun succès n’a été enregistré.' });
1690:     }
1691:   });
1692: 
1693:   router.get('/account/orders/:id/payments/card/verify', requireCustomer(db), async (req, res) => {
1694:     const account = customerFromRequest(req);
1695:     const transactionNumber = String(req.query.transaction || '').trim();
1696:     const transaction = db.get<any>(`SELECT t.*,o.order_number FROM payment_transactions t
1697:       JOIN orders o ON o.id=t.order_id WHERE t.order_id=? AND t.account_id=? AND t.transaction_number=? AND t.provider='STRIPE'`,
1698:     req.params.id, account.id, transactionNumber);
1699:     if (!transaction) return res.status(404).json({ success: false, error: 'Transaction carte introuvable.' });
1700:     if (transaction.status === 'PAID') return res.json({ success: true, data: { status: 'PAID', transactionNumber } });
1701:     if (transaction.status === 'FAILED') return res.json({ success: true, data: { status: 'FAILED', transactionNumber } });
1702:     if (!transaction.provider_reference) return res.status(409).json({ success: false, error: 'La passerelle n’a pas encore fourni de référence.' });
1703:     try {
1704:       const verification = await verifyStripeCardPayment({
1705:         paymentRef: String(transaction.provider_reference),
1706:         expectedAmountTnd: Number(transaction.amount_tnd),
1707:         expectedOrderNumber: String(transaction.order_number),
1708:         expectedTransactionNumber: String(transaction.transaction_number),
1709:       });
1710:       if (verification.state === 'PAID') db.confirmCardTransaction(transaction.id, verification.auditPayload);
1711:       else if (verification.state === 'FAILED') db.markCardTransactionFailed(transaction.id, 'Paiement carte refusé ou expiré.', verification.auditPayload);
1712:       return res.json({ success: true, data: { status: verification.state, transactionNumber } });
1713:     } catch (error) {
1714:       console.error('[Card verification]', error);
1715:       return res.status(502).json({ success: false, error: 'La vérification bancaire est temporairement indisponible.' });
1716:     }
1717:   });
1718: 
1719:   router.get('/account/payments', requireCustomer(db), (req, res) => {
1720:     const account = customerFromRequest(req);
1721:     const payments = db.all<any>(`SELECT p.id,p.payment_number,p.order_id,o.order_number,p.method,p.status,p.amount_tnd,p.currency,p.reference,
1722:       p.provider,p.confirmed_at,p.created_at,p.updated_at FROM payments p JOIN orders o ON o.id=p.order_id
1723:       WHERE o.account_id=? ORDER BY p.created_at DESC`, account.id);
1724:     const transactions = db.all<any>(`SELECT t.id,t.transaction_number,t.payment_id,t.order_id,o.order_number,t.provider,t.provider_reference,
1725:       t.amount_tnd,t.currency,t.status,t.failure_reason,t.confirmed_at,t.created_at FROM payment_transactions t JOIN orders o ON o.id=t.order_id
1726:       WHERE t.account_id=? ORDER BY t.created_at DESC`, account.id);
1727:     return res.json({ success: true, data: { payments, transactions } });
1728:   });
1729: 
1730:   router.get('/account/invoices', requireCustomer(db), (req, res) => {
```

```text
1785:     { ext: 'jpg', mime: 'image/jpeg', test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
1786:     { ext: 'png', mime: 'image/png', test: (b) => b.length > 8 && b.readUInt32BE(0) === 0x89504e47 },
1787:     { ext: 'pdf', mime: 'application/pdf', test: (b) => b.length > 5 && b.toString('ascii', 0, 5) === '%PDF-' },
1788:   ];
1789: 
1790:   router.post('/account/orders/:id/deposit-proof', requireCustomer(db), proofUpload.single('proof'), (req: Request, res) => {
1791:     const account = customerFromRequest(req);
1792:     const order = db.get<any>('SELECT id,account_id,status,payment_status,payment_method,deposit_status,order_number FROM orders WHERE id=?', req.params.id);
1793:     if (!order || order.account_id !== account.id) return res.status(404).json({ success: false, error: 'Commande introuvable.' });
1794:     if (order.status !== 'AWAITING_DEPOSIT' || !['BANK_TRANSFER','POSTE'].includes(String(order.payment_method))
1795:       || !['PENDING','FAILED','REJECTED'].includes(String(order.payment_status))) {
1796:       return res.status(409).json({ success: false, error: 'Cette commande n’accepte pas de justificatif de virement.' });
1797:     }
1798:     const coordinateKey = order.payment_method === 'POSTE' ? 'poste_account' : 'bank_rib';
1799:     const coordinates = String(db.get<any>('SELECT setting_value FROM settings WHERE setting_key=?', coordinateKey)?.setting_value || '').trim();
1800:     if (!coordinates) return res.status(503).json({ success: false, code: 'TRANSFER_DETAILS_UNAVAILABLE', error: 'Les coordonnées officielles de ce moyen de paiement ne sont pas publiées.' });
1801:     const transferReference = String(req.body?.transferReference || '').trim().slice(0, 120);
1802:     if (!transferReference) return res.status(400).json({ success: false, error: 'Indiquez la référence du virement ou du versement postal.' });
1803:     const file = req.file;
1804:     if (!file || !file.buffer?.length) return res.status(400).json({ success: false, error: 'Fichier de preuve manquant (JPG, PNG ou PDF, 10 Mo max).' });
1805:     const signature = PROOF_SIGNATURES.find((candidate) => candidate.test(file.buffer));
1806:     if (!signature) return res.status(415).json({ success: false, error: 'Format non supporté : JPG, PNG ou PDF uniquement.' });
1807: 
1808:     const filename = `${order.id}-${Date.now()}-${randomInt(1000, 9999)}.${signature.ext}`;
```


<a id="s05"></a>
## S05 — `src/services/paymentGateway.ts`

SHA256 `2fcdaca1841802b3d591354d3abc8ce9f4eddaf3422e7bbb0768d0a06d34f940` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/services/paymentGateway.ts)

```text
25: 
26: /**
27:  * Stripe — passerelle carte ZAYROVI.
28:  *
29:  * Remplace Konnect (Tunisie) par Stripe (international).
30:  * TND n'est pas une devise Stripe supportée : le montant TND est facturé
31:  * dans STRIPE_CURRENCY (défaut: eur) à valeur numérique identique.
32:  * Ex: 50.000 TND → 5000 cents EUR. Une conversion FX pourra être ajoutée
33:  * via rateEUR si besoin (TND / rateEUR = EUR).
34:  *
35:  * Fallback Konnect conservé pour compatibilité test (KONNECT_API_KEY legacy).
36:  */
37: export function stripeConfig(): StripeConfig {
38:   const secretKey = String(process.env.STRIPE_SECRET_KEY || '').trim();
39:   const webhookSecret = String(process.env.STRIPE_WEBHOOK_SECRET || '').trim();
40:   const currency = String(process.env.STRIPE_CURRENCY || 'eur').trim().toLowerCase() || 'eur';
41:   const publicBaseUrl = cleanBase(String(process.env.PUBLIC_BASE_URL || process.env.RENDER_EXTERNAL_URL || ''));
42:   const ready = Boolean(secretKey && publicBaseUrl.startsWith('https://'));
43:   return { ready, secretKey, webhookSecret, currency, publicBaseUrl };
44: }
45: 
46: type KonnectLegacyConfig = {
47:   ready: boolean;
```

```text
84:  * Il n'existe plus que pour ne pas casser les tests d'intégration historiques
85:  * (ils simulent le protocole Konnect avec `fetch`). En production il ne peut
86:  * JAMAIS s'activer, même si d'anciens `KONNECT_*` traînent dans Render : une
87:  * passerelle remplacée ne doit pas pouvoir encaisser par accident.
88:  */
89: function konnectFallbackEnabled(): boolean {
90:   const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);
91:   return !isProduction && !stripeConfig().ready && konnectLegacyConfig().ready;
92: }
93: 
94: export function cardGatewayAvailable(): boolean {
95:   return stripeConfig().ready || konnectFallbackEnabled();
96: }
97: 
98: // Devises sans décimales chez Stripe (pas de centimes). Toutes les autres = 2 décimales.
99: const ZERO_DECIMAL_CURRENCIES = new Set([
100:   'bif','clp','djf','gnf','jpy','kmf','krw','mga','pyg','rwf','ugx','vnd','vuv','xaf','xof','xpf',
101: ]);
102: 
103: function toStripeAmount(amountTnd: number, currency: string): number {
104:   const factor = ZERO_DECIMAL_CURRENCIES.has(currency.toLowerCase()) ? 1 : 100;
105:   // TND → STRIPE_CURRENCY à taux 1:1 (MVP). Pour une conversion réelle:
106:   // amountStripe = amountTnd / fxRate (ex: / rateEUR pour EUR)
107:   return Math.round(amountTnd * factor);
108: }
```

```text
210:     paymentRef: paymentId,
211:     providerOrderId,
212:     reachedAmount,
213:     auditPayload: {
214:       paymentId,
215:       status: paymentStatus,
216:       token,
217:       orderId: providerOrderId,
218:       reachedAmount: Number.isFinite(reachedAmount) ? reachedAmount : null,
219:       expirationDate: payment?.expirationDate || null,
220:       transactionStatuses,
221:     },
222:   };
223: }
224: 
225: export async function initiateStripeCardPayment(input: CardPaymentIdentity): Promise<{ payUrl: string; paymentRef: string }> {
226:   if (konnectFallbackEnabled()) return initiateKonnectFallback(input);
227:   const config = stripeConfig();
228:   if (!config.ready) throw new Error('CARD_GATEWAY_NOT_CONFIGURED');
229:   const currency = config.currency;
230:   const amount = toStripeAmount(input.amountTnd, currency);
231:   const isZeroDecimal = ZERO_DECIMAL_CURRENCIES.has(currency);
232:   if (!Number.isSafeInteger(amount) || amount < (isZeroDecimal ? 1 : 50)) throw new Error('CARD_AMOUNT_INVALID');
233:   const returnQuery = new URLSearchParams({
234:     cardPayment: 'verify', orderId: input.orderId, transaction: input.transactionNumber,
235:   }).toString();
```

```text
298:   expectedTransactionNumber: string;
299: }): Promise<VerifiedCardPayment> {
300:   if (konnectFallbackEnabled()) return verifyKonnectFallback(input);
301:   const config = stripeConfig();
302:   if (!config.ready) throw new Error('CARD_GATEWAY_NOT_CONFIGURED');
303:   if (!/^[A-Za-z0-9_\-]{8,200}$/.test(input.paymentRef)) throw new Error('CARD_REFERENCE_INVALID');
304:   const stripe = stripeClient();
305:   const session = await stripe.checkout.sessions.retrieve(input.paymentRef);
306:   const paymentStatus = String((session as any).payment_status || '').toLowerCase();
307:   const sessionStatus = String((session as any).status || '').toLowerCase();
308:   const currency = String((session as any).currency || config.currency).toLowerCase();
309:   const expectedCurrency = config.currency.toLowerCase();
310:   const amountTotal = Number((session as any).amount_total ?? 0);
311:   const expectedAmount = toStripeAmount(input.expectedAmountTnd, expectedCurrency);
312:   const clientRef = String((session as any).client_reference_id || '');
313:   const expectedClientRef = `${input.expectedOrderNumber}:${input.expectedTransactionNumber}`;
314:   const expiresAt = (session as any).expires_at ? new Date(Number((session as any).expires_at) * 1000).toISOString() : null;
315:   const expired = Boolean((session as any).expires_at) && Number((session as any).expires_at) * 1000 < Date.now() && sessionStatus === 'expired';
316: 
317:   const paid = sessionStatus === 'complete'
318:     && paymentStatus === 'paid'
319:     && currency === expectedCurrency
320:     && clientRef === expectedClientRef
321:     && Number.isSafeInteger(amountTotal)
322:     && amountTotal === expectedAmount;
323: 
324:   const explicitlyFailed = (sessionStatus === 'complete' && !paid)
325:     || sessionStatus === 'expired'
326:     || expired
327:     || paymentStatus === 'unpaid' && sessionStatus === 'expired';
328: 
329:   const state: VerifiedCardPayment['state'] = paid ? 'PAID' : explicitlyFailed ? 'FAILED' : 'PENDING';
330:   return {
331:     state,
332:     paymentRef: String(session.id || input.paymentRef),
333:     providerOrderId: clientRef,
334:     reachedAmount: Number.isFinite(amountTotal) ? amountTotal : 0,
335:     auditPayload: {
336:       paymentId: String(session.id || input.paymentRef),
337:       status: sessionStatus,
338:       payment_status: paymentStatus,
339:       currency,
340:       client_reference_id: clientRef,
341:       expected_client_reference_id: expectedClientRef,
342:       amount_total: Number.isFinite(amountTotal) ? amountTotal : null,
343:       expected_amount: expectedAmount,
344:       expected_currency: expectedCurrency,
345:       expires_at: expiresAt,
346:       url: (session as any).url || null,
```

```text
376:   const config = stripeConfig();
377:   const legacy = konnectLegacyConfig();
378:   const fallback = konnectFallbackEnabled();
379:   const keyMode = /^(?:sk|rk)_(test)_/.test(config.secretKey) ? 'test'
380:     : /^(?:sk|rk)_live_/.test(config.secretKey) ? 'live'
381:       : null;
382:   const missing: string[] = [];
383:   if (!config.secretKey) missing.push('STRIPE_SECRET_KEY');
384:   else if (!keyMode) missing.push('STRIPE_SECRET_KEY (format inattendu : sk_test_… / sk_live_…)');
385:   if (!config.webhookSecret) missing.push('STRIPE_WEBHOOK_SECRET');
```

```text
417:     provider: config.ready ? 'STRIPE' : fallback ? 'KONNECT (repli hors production)' : null,
418:     cardGatewayAvailable: cardGatewayAvailable(),
419:     ready: config.ready,
420:     currency: config.currency,
421:     amounts: 'Le montant TND est facturé dans cette devise à valeur numérique identique (1 TND = 1 EUR par défaut).',
422:     secretKey: { present: Boolean(config.secretKey), mode: keyMode },
423:     webhookSecret: { present: Boolean(config.webhookSecret) },
424:     publicBaseUrl: config.publicBaseUrl || null,
```


<a id="s06"></a>
## S06 — `src/services/pricing.ts`

SHA256 `e952d6e8cda906c2ba3973a08547f88985209e49a41fb070c0ecfe3fcda1e036` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/services/pricing.ts)

```text
13: export interface PricingRules {
14:   id: string;
15:   version: number;
16:   rateEUR: number;
17:   rateUSD: number;
18:   rateGBP: number;
19:   rateJPY: number;
20:   exchangeBufferPercent: number;
21:   freightPerKgTND: number;
22:   localDeliveryTND: number;
23:   commissionPercent: number;
24:   minimumCommissionTND: number;
25:   rpdPercent: number;
26:   rpdMinimumTND: number;
27:   defaultTvaRate: number;
28:   expressFeeTND: number;
29:   categories: CustomsCategory[];
30:   /**
31:    * Provenance des taux de change (audit 23/09/2026) :
32:    * 'seed' = valeurs d'installation, 'live' = API de change (src/services/fxRates.ts),
33:    * 'manual' = saisie admin — la synchronisation automatique se suspend.
34:    */
35:   fxSource?: string;
36:   /**
37:    * Taux LIVE des devises secondaires (TND par unité) — CAD, AUD, PLN, SEK, TRY,
38:    * INR, EGP, SAR, AED… Remplis UNIQUEMENT par la synchronisation de marché
39:    * (`fxRates.ts`), jamais par une valeur codée en dur : sans taux de marché, la
40:    * devise reste non cotée (pas de devis) plutôt que mal convertie.
41:    */
42:   extraRates?: Record<string, number>;
43:   fxUpdatedAt?: string;
44:   updatedAt: string;
45: }
46: 
47: /**
48:  * Plafond sanitaire du total commande (audit 23/09/2026) : au-delà, la commande
49:  * exige un accompagnement humain (négociation, acompte, assurance) plutôt qu'un
50:  * tunnel en ligne. 100 000 TND ≈ un panier premium excessif pour la beta.
51:  */
52: export const MAX_ORDER_TOTAL_TND = 100_000;
53: 
54: /**
55:  * Garde-fou « cargo lourd » (matrice management 23/09/2026) : au-delà de 5 kg
56:  * (poids SerpApi ou poids par défaut de la catégorie), le devis porte
57:  * requires_weight_validation=true — le fret international reste soumis à la
58:  * validation finale de l'équipe ops (protection contre la perte sur les colis
59:  * lourds). Le frontend affiche l'avertissement localisé correspondant.
60:  */
```

```text
217: export function millimes(value: number): number {
218:   if (!Number.isFinite(value)) return 0;
219:   return Math.round(value * 1000 + Number.EPSILON) / 1000;
220: }
221: 
222: export function getExchangeRate(rules: PricingRules, currency: string): number | null {
223:   const normalized = currency.trim().toUpperCase();
224:   const rates: Record<string, number> = {
225:     TND: 1,
226:     EUR: rules.rateEUR,
227:     USD: rules.rateUSD,
228:     GBP: rules.rateGBP,
229:     JPY: rules.rateJPY,
230:   };
231:   if (Number.isFinite(rates[normalized]) && rates[normalized] > 0) return rates[normalized];
232:   const extra = Number(rules.extraRates?.[normalized]);
233:   return Number.isFinite(extra) && extra > 0 ? extra : null;
234: }
235: 
236: export function getEffectiveExchangeRate(rules: PricingRules, currency: string): number | null {
237:   const base = getExchangeRate(rules, currency);
238:   if (base == null) return null;
239:   if (currency.trim().toUpperCase() === 'TND') return 1;
240:   const buffer = Math.max(0, Number(rules.exchangeBufferPercent) || 0) / 100;
241:   // 6 décimales, pas 3 : un taux est un MULTIPLICATEUR, pas un montant en millimes.
242:   // Arrondir au millime écrasait le JPY (0.0265×1.03 → 0.027 au lieu de 0.027295,
243:   // soit −1 % sur chaque conversion yen — audit 23/09/2026).
244:   return Math.round(base * (1 + buffer) * 1e6) / 1e6;
```

```text
308: export function calculatePrice(
309:   rules: PricingRules,
310:   originalPrice: number,
311:   currency: string,
312:   options: {
313:     express?: boolean;
314:     discountTND?: number;
315:     quantity?: number;
316:     categoryId?: string;
317:     weightKg?: number;
318:     includeLocalDelivery?: boolean;
319:     title?: string;
320:   } = {},
321: ): PriceBreakdown | null {
322:   const rate = getEffectiveExchangeRate(rules, currency);
323:   const quantity = options.quantity ?? 1;
324:   if (!rate || !Number.isFinite(originalPrice) || originalPrice <= 0 || !Number.isInteger(quantity) || quantity < 1) {
325:     return null;
326:   }
327: 
328:   const categories = rules.categories?.length ? rules.categories : DEFAULT_CUSTOMS_CATEGORIES;
329:   const fromId = options.categoryId ? categories.find((item) => item.id === options.categoryId) : undefined;
330:   const classified = fromId
331:     ? { category: fromId, uncertain: false }
332:     : classifyCustomsCategory(options.title || '', categories);
333:   const category = classified.category;
334:   const unitWeight = Number.isFinite(Number(options.weightKg)) && Number(options.weightKg) > 0
335:     ? Number(options.weightKg)
336:     : category.defaultWeightKg;
337:   const weightKg = millimes(unitWeight * quantity);
338:   const includeLocal = options.includeLocalDelivery !== false;
339:   const localDeliveryTND = includeLocal ? millimes(rules.localDeliveryTND) : 0;
340: 
```

```text
368:   if (category.status === 'RESTRICTED') return empty(0);
369: 
370:   const convertedPriceTND = millimes(originalPrice * rate * quantity);
371:   const freightTND = millimes(weightKg * rules.freightPerKgTND);
372:   const cifTND = millimes(convertedPriceTND + freightTND);
373:   const dutyTND = millimes(cifTND * category.customsRate);
374:   const tvaRate = Number.isFinite(category.tvaRate) ? category.tvaRate : rules.defaultTvaRate;
375:   const tvaTND = millimes((cifTND + dutyTND) * tvaRate);
376:   const rpdRaw = millimes((dutyTND + tvaTND) * (rules.rpdPercent / 100));
377:   const rpdTND = millimes(Math.max(rules.rpdMinimumTND, rpdRaw));
378:   const commissionRaw = millimes(convertedPriceTND * (rules.commissionPercent / 100));
379:   const serviceFeeTND = millimes(Math.max(rules.minimumCommissionTND, commissionRaw));
380:   const expressFeeTND = options.express ? millimes(rules.expressFeeTND) : 0;
381:   const discountTND = millimes(Math.max(0, options.discountTND ?? 0));
382:   const customsFeeTND = millimes(dutyTND + tvaTND + rpdTND);
383:   const shippingFeeTND = millimes(freightTND + localDeliveryTND);
384:   const totalTND = millimes(Math.max(
385:     0,
386:     cifTND + customsFeeTND + serviceFeeTND + localDeliveryTND + expressFeeTND - discountTND,
387:   ));
388: 
389:   return {
390:     originalPrice: millimes(originalPrice * quantity),
391:     currency: currency.trim().toUpperCase(),
392:     exchangeRate: rate,
393:     convertedPriceTND,
394:     freightTND,
395:     cifTND,
396:     dutyTND,
397:     tvaTND,
398:     rpdTND,
399:     customsFeeTND,
400:     shippingFeeTND,
401:     serviceFeeTND,
402:     expressFeeTND,
403:     discountTND,
404:     localDeliveryTND,
405:     weightKg,
406:     requiresWeightValidation: weightKg > HEAVY_CARGO_KG_THRESHOLD,
407:     categoryId: category.id,
408:     categoryLabel: category.label,
409:     categoryStatus: category.status,
410:     restricted: false,
411:     estimateUncertain: classified.uncertain,
412:     totalTND,
413:     pricingVersion: rules.version,
414:   };
415: }
416: 
417: export function orderLocalDelivery(rules: PricingRules): number {
418:   return millimes(rules.localDeliveryTND);
419: }
```


<a id="s07"></a>
## S07 — `src/services/cartQuote.ts`

SHA256 `64088949c5c5fb905fbb0eb02862a943cb2072fcf967f962261dba71d19bde33` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/services/cartQuote.ts)

```text
1: import { CatalogueSaleError, catalogId } from '../catalogue/localSale';
2: import type { PriceBreakdown } from './pricing';
3: import type { QatafoDatabase } from '../db/database';
4: import { calculatePrice, millimes } from './pricing';
5: import { resolvePromoForQuote } from './promotions';
6: 
7: /** One authoritative quote for a product line in the detail, cart and order.
8:  * Local delivery is charged once per order, never once per product line.
9:  */
10: export function quoteCartLine(
11:   db: QatafoDatabase,
12:   item: {
13:     sourcePrice: number;
14:     sourceCurrency: string;
15:     title: string;
16:     quantity: number;
17:     externalId?: string | null;
18:     priceTND?: number;
19:   }
20: ) {
21:   const rules = db.getPricingRules();
22:   const id = catalogId(item.externalId);
23:   let product = id
24:     ? db.get<any>(
25:         "SELECT final_price FROM products WHERE id=? AND status='ACTIVE'",
26:         id
27:       )
28:     : null;
29:   // Keep an unavailable line readable/removable at its last recorded amount.
30:   // Price trust and the order stock gate still block its purchase.
31:   if (id && !(product?.final_price > 0) && Number(item.priceTND) > 0)
32:     product = { final_price: item.priceTND };
33:   if (id && !(product?.final_price > 0))
34:     throw new CatalogueSaleError(
35:       'PRODUCT_UNAVAILABLE',
36:       'Produit indisponible.'
37:     );
38:   if (product?.final_price > 0) {
39:     const amount = millimes(product.final_price * item.quantity);
40:     const price: PriceBreakdown = {
41:       originalPrice: product.final_price,
42:       currency: 'TND',
43:       exchangeRate: 1,
44:       convertedPriceTND: amount,
45:       freightTND: 0,
46:       cifTND: amount,
47:       dutyTND: 0,
48:       tvaTND: 0,
49:       rpdTND: 0,
50:       customsFeeTND: 0,
51:       shippingFeeTND: 0,
52:       serviceFeeTND: 0,
53:       expressFeeTND: 0,
54:       discountTND: 0,
55:       localDeliveryTND: 0,
56:       weightKg: 0,
57:       requiresWeightValidation: false,
58:       categoryId: 'local_catalogue',
59:       categoryLabel: 'Catalogue',
60:       categoryStatus: 'ALLOWED',
61:       restricted: false,
62:       estimateUncertain: false,
63:       totalTND: amount,
64:       pricingVersion: rules.version,
65:     };
66:     return { price, promo: null, originalLineTotalTND: null };
67:   }
68: 
69:   const options = {
70:     quantity: item.quantity,
71:     includeLocalDelivery: false,
72:     title: item.title,
73:   };
74:   const original = calculatePrice(
75:     rules,
76:     item.sourcePrice,
77:     item.sourceCurrency,
78:     options
79:   );
80:   if (!original || original.restricted) throw new Error('INVALID_CART_PRICE');
81: 
82:   const candidate = resolvePromoForQuote(db, {
83:     categoryId: original.categoryId,
84:   });
85:   const discountTND = candidate
86:     ? millimes((original.convertedPriceTND * candidate.percent) / 100)
87:     : 0;
88:   const repriced =
89:     discountTND > 0
90:       ? calculatePrice(rules, item.sourcePrice, item.sourceCurrency, {
91:           ...options,
92:           discountTND,
93:         })
94:       : null;
95:   if (repriced?.restricted) throw new Error('INVALID_CART_PRICE');
96:   const promo = candidate && discountTND > 0 && repriced ? candidate : null;
97:   const price = promo && repriced ? repriced : original;
98:   return {
99:     price,
100:     originalLineTotalTND: promo ? original.totalTND : null,
101:     promo: promo ? { ...promo, discountTND } : null,
102:   };
103: }
```


<a id="s08"></a>
## S08 — `src/services/cartPriceTrust.ts`

SHA256 `0ba4a3479258d89c72bd8505d76c369308eae78d14298bf4fab71bea1f249b35` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/services/cartPriceTrust.ts)

```text
1: import { catalogId } from '../catalogue/localSale';
2: import type { QatafoDatabase } from '../db/database';
3: import {
4:   inspectZayrovixPriceToken,
5:   verifyZayrovixPriceToken,
6: } from '../zayrovix/priceQuote';
7: import type { CartItem } from '../types';
8: 
9: /**
10:  * CONFIANCE DU PRIX AU MOMENT DE LA COMMANDE (05/10/2026).
11:  *
12:  * Le défaut fermé ici : le panier mémorisait `priceVerificationStatus` mais pas
13:  * la preuve signée du prix. La commande faisait donc confiance à un statut —
14:  * une chaîne de caractères — et un prix attesté il y a trois semaines devenait
15:  * un montant encaissable sans qu'aucune source ne soit relue.
16:  *
17:  * Règle désormais : une ligne `VERIFIED` doit présenter, AU MOMENT de la
18:  * commande, le jeton signé par le serveur (`createZayrovixPriceToken`) pour
19:  * exactement le prix, la devise, le titre et le lien de la ligne. Le jeton porte
20:  * sa propre expiration (30 minutes par défaut, comme la cotation Lens). Passé
21:  * ce délai, la ligne est `STALE` : la commande est refusée avec la raison, et
22:  * rien n'est créé — pas de commande bloquée, pas de montant périmé encaissé.
23:  *
24:  * Le chemin manuel historique n'est PAS modifié : une ligne `PENDING_MANUAL`
25:  * suit la revue humaine existante (contrat de variante, confirmation ZAYROVI).
26:  */
27: 
28: /** Durée de vie de la cotation Lens ; le jeton signé la porte lui-même. */
29: export const CART_QUOTE_TTL_MS = 30 * 60_000;
30: 
31: /**
32:  * Fenêtre accordée aux lignes écrites AVANT la persistance des jetons : leur
33:  * ajout a bien été vérifié par le serveur, mais la preuve n'a pas été gardée.
34:  * On accepte une ligne récente, jamais une ligne ancienne.
35:  */
36: export const CART_QUOTE_LEGACY_GRACE_MS = 30 * 60_000;
37: 
38: export type CartLinePriceTrustStatus = 'FRESH' | 'MANUAL' | 'STALE';
39: 
40: export interface CartLinePriceTrust {
41:   itemId: string;
42:   status: CartLinePriceTrustStatus;
43:   reason: string;
44:   /** Expiration de la cotation signée, quand elle existe et est authentique. */
45:   expiresAt: string | null;
46: }
47: 
48: export interface CartPriceTrustReport {
49:   lines: CartLinePriceTrust[];
50:   /** Lignes qui interdisent la création de la commande. */
```

```text
60: ): CartLinePriceTrust {
61:   const itemId = String(item.id);
62:   const localId = catalogId(item.externalId);
63:   if (localId) {
64:     const product = db.get<any>(
65:       'SELECT final_price,original_price,currency,status FROM products WHERE id=?',
66:       localId
67:     );
68:     const expectedSource =
69:       Number(product?.original_price) > 0
70:         ? Number(product.original_price)
71:         : Number(product?.final_price);
72:     const expectedCurrency = String(product?.currency || 'TND').toUpperCase();
73:     const valid =
74:       product?.status === 'ACTIVE' &&
75:       product.final_price > 0 &&
76:       item.sourceCurrency === expectedCurrency &&
77:       Math.abs(expectedSource - item.sourcePrice) < 0.0005 &&
78:       Math.abs(product.final_price - item.priceTND) < 0.0005;
79:     return {
80:       itemId,
81:       status: valid ? 'FRESH' : 'STALE',
82:       reason: valid
83:         ? 'CATALOGUE_CURRENT_PRICE'
84:         : 'CATALOGUE_PRICE_CHANGED_OR_UNAVAILABLE',
85:       expiresAt: null,
86:     };
87:   }
88:   if (item.priceVerificationStatus === 'PENDING_MANUAL') {
89:     return {
90:       itemId,
91:       status: 'MANUAL',
92:       reason: 'MANUAL_REVIEW_PATH',
93:       expiresAt: null,
94:     };
95:   }
96:   const token = proofs[itemId] || '';
97:   if (token) {
98:     const claims = inspectZayrovixPriceToken(token);
99:     const expiresAt = claims ? new Date(claims.expiresAt).toISOString() : null;
100:     const valid = verifyZayrovixPriceToken(
101:       token,
102:       {
103:         price: Number(item.sourcePrice),
104:         currency: String(item.sourceCurrency || ''),
105:         title: String(item.title || ''),
106:         referenceUrl: String(item.referenceUrl || ''),
107:         status: 'VERIFIED',
108:       },
109:       now
110:     );
111:     return valid
112:       ? { itemId, status: 'FRESH', reason: 'TOKEN_VALID', expiresAt }
113:       : {
114:           itemId,
115:           status: 'STALE',
116:           reason: 'TOKEN_EXPIRED_OR_ALTERED',
117:           expiresAt,
118:         };
119:   }
120:   // Ligne antérieure à la persistance des jetons : seule la fraîcheur de la
121:   // ligne elle-même peut attester d'un ajout récent.
122:   const addedAt = Date.parse(String(item.updatedAt || ''));
123:   const recent =
124:     Number.isFinite(addedAt) &&
125:     now - addedAt >= -60_000 &&
126:     now - addedAt <= CART_QUOTE_LEGACY_GRACE_MS;
127:   return recent
128:     ? {
129:         itemId,
130:         status: 'FRESH',
131:         reason: 'LEGACY_RECENT',
132:         expiresAt: new Date(addedAt + CART_QUOTE_LEGACY_GRACE_MS).toISOString(),
133:       }
134:     : { itemId, status: 'STALE', reason: 'TOKEN_MISSING', expiresAt: null };
135: }
136: 
137: /** One decision shared by the cart read (display) and the checkout gate. */
138: export function verifyCartPriceTrust(
139:   db: QatafoDatabase,
140:   items: CartItem[],
141:   now = Date.now()
142: ): CartPriceTrustReport {
143:   const proofs = db.getCartLinePriceTokens(
144:     items.map((item) => String(item.id))
145:   );
146:   const lines = items.map((item) => lineTrust(db, item, proofs, now));
147:   const byId: Record<string, CartLinePriceTrust> = {};
148:   for (const line of lines) byId[line.itemId] = line;
149:   return {
150:     lines,
151:     blocking: lines.filter((line) => line.status === 'STALE'),
152:     byId,
153:   };
154: }
155: 
156: /** Message porté au client : la raison exacte, jamais un refus anonyme. */
157: export const CART_PRICE_TRUST_MESSAGE =
158:   'Le prix vérifié d’un article du panier a expiré. Relancez la vérification du prix (Lens) pour cet article, puis validez la commande.';
```


<a id="s09"></a>
## S09 — `src/aywebs/zayroviBridge.ts`

SHA256 `1c164867991f7815ed7aa87a8c07394d2797dea19f49148d0c2f9cbc1797b3b3` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/aywebs/zayroviBridge.ts)

```text
1: import type { QatafoDatabase } from '../db/database';
2: import type { AddToCartRequest } from '../types';
3: import { createZayrovixPriceToken } from '../zayrovix/priceQuote';
4: import { recordFunnelEvent, funnelVisitorKey } from '../analytics/funnel';
5: import { findAyWebsStore } from '../../shared/aywebsStores';
6: import { ensureAyWebsSchema } from './schema';
7: import { AyWebsDomainError } from './errors';
8: import { writeAyWebsAudit, emitAyWebsEvent } from './events';
9: import { listAyWebsCartItems, readAyWebsCart, readAyWebsCartItem, type AyWebsCartItem } from './cart';
10: 
11: /**
12:  * AYWEBs → ZAYROVI : le pont (§2, §16).
13:  *
14:  * Le panier AYWEBs est ZAYROVI-propriétaire et distinct du panier marchand (§4),
15:  * mais ZAYROVI dispose déjà d'un panier, d'un checkout, d'un OMS et d'un système
16:  * de paiement éprouvés. Ce module est le SEUL chemin qui fait passer une ligne
17:  * AYWEBs dans le panier ZAYROVI existant — sans dupliquer ce panier et sans
18:  * court-circuiter ses gardes :
19:  *
20:  *  • le prix est signé avec le jeton de devis existant (`createZayrovixPriceToken`)
21:  *    car il provient d'une capture serveur vérifiée, exactement comme Lens ;
22:  *  • la porte de variante existante (`inspectVariantOrder`, appelée par
23:  *    `POST /api/cart/items`) continue de s'appliquer : AYWEBs n'affaiblit
24:  *    aucune garantie du panier ZAYROVI ;
25:  *  • l'identité SOURCE (boutique, URL, identifiant marchand) est conservée, et
26:  *    l'identité AYWEBs (AYWITEM-…) est portée dans la note de ligne pour que la
27:  *    revue opérationnelle retrouve la trace (§53).
28:  */
29: 
30: export interface AyWebsBridgeLine {
31:   aywebsItemId: string;
32:   aywebsItemNumber: string;
33:   cartItemId: string;
34:   store: string;
35:   title: string;
36:   quantity: number;
37:   priceTnd: number;
38:   /** Une ligne ZAYROVI portant la MÊME identité existait déjà. */
39:   duplicate: boolean;
40:   /**
41:    * `true` = la ligne existante a été SYNCHRONISÉE (quantité remise à celle du
42:    * panier AYWEBs). Jamais une seconde addition : transférer deux fois ne doit
43:    * pas doubler la quantité (défaut corrigé le 04/10/2026).
44:    */
45:   synced: boolean;
46: }
47: 
48: export interface AyWebsBridgeResult {
49:   moved: AyWebsBridgeLine[];
50:   skipped: Array<{ aywebsItemId: string; code: string; message: string }>;
51:   totalItemsCount: number;
52:   totalTnd: number;
53:   deliveryTnd: number;
54:   message: string;
55: }
56: 
57: export interface BridgeAyWebsCartInput {
58:   sessionId: string;
59:   accountId: string | null;
60:   /** Ne transférer que certaines lignes (défaut : toutes les lignes prêtes). */
61:   itemIds?: string[];
62:   requestId?: string | null;
63: }
64: 
65: /** Transfère les lignes AYWEBs prêtes dans le panier ZAYROVI existant. */
66: export function bridgeAyWebsCartToZayrovi(db: QatafoDatabase, input: BridgeAyWebsCartInput): AyWebsBridgeResult {
67:   ensureAyWebsSchema(db);
68:   const cart = readAyWebsCart(db, input.sessionId, input.accountId);
69:   if (!cart) throw new AyWebsDomainError('CART_EMPTY');
70: 
71:   const items = listAyWebsCartItems(db, cart.id);
72:   const selected = input.itemIds?.length
73:     ? items.filter((item) => input.itemIds!.includes(item.id))
74:     : items;
75:   if (!selected.length) throw new AyWebsDomainError('CART_EMPTY');
76: 
77:   const moved: AyWebsBridgeLine[] = [];
78:   const skipped: AyWebsBridgeResult['skipped'] = [];
79: 
80:   for (const item of selected) {
81:     // Une ligne bloquée (prix changé, variante disparue, épuisée) ne traverse
82:     // jamais le pont : le client doit d'abord trancher (§29, §30).
83:     if (!item.checkoutReady) {
84:       skipped.push({
85:         aywebsItemId: item.id,
86:         code: item.status === 'PRICE_CHANGED' ? 'PRICE_CHANGED'
87:           : item.status === 'VARIANT_UNAVAILABLE' ? 'VARIANT_UNAVAILABLE'
88:           : item.status === 'OUT_OF_STOCK' ? 'OUT_OF_STOCK'
89:           : 'CUSTOMER_ACTION_REQUIRED',
90:         message: `« ${item.title} » doit être corrigé dans le panier AyWebs avant d’être transféré.`,
91:       });
92:       continue;
93:     }
94:     if (!(item.pricingTnd > 0)) {
95:       skipped.push({ aywebsItemId: item.id, code: 'PRICE_UNAVAILABLE', message: `Devis ZAYROVI indisponible pour « ${item.title} ».` });
```

```text
267: /** Resolve an ZAYROVI cart row back to its AYWEBs source using the durable link. */
268: export function findAyWebsItemForZayroviCartLine(
269:   db: QatafoDatabase,
270:   cartItemId: string,
271:   sessionId: string,
272:   accountId: string | null,
273: ): AyWebsCartItem | null {
274:   ensureAyWebsSchema(db);
275:   const mapped = db.get<{ aywebs_item_id: string }>(
276:     `SELECT aywebs_item_id FROM ayweb_cart_zayrovi_links WHERE zayrovi_cart_item_id=?`, cartItemId,
277:   );
278:   if (mapped?.aywebs_item_id) {
279:     const item = readAyWebsCartItem(db, String(mapped.aywebs_item_id));
280:     if (item) return item;
281:   }
282: 
283:   // Backward compatibility for ZAYROVI rows created before durable links existed.
284:   const cart = readAyWebsCart(db, sessionId, accountId);
285:   if (!cart) return null;
286:   return listAyWebsCartItems(db, cart.id).find((item) =>
287:     findZayroviCartLine(db, sessionId, accountId, item)?.id === cartItemId,
288:   ) || null;
289: }
290: 
291: function rememberAyWebsCartLink(
292:   db: QatafoDatabase,
293:   aywebsItemId: string,
294:   zayroviCartItemId: string,
295:   input: { sessionId: string; accountId: string | null },
296: ): void {
297:   const now = new Date().toISOString();
298:   db.run(
299:     `DELETE FROM ayweb_cart_zayrovi_links WHERE zayrovi_cart_item_id=? AND aywebs_item_id<>?`,
300:     zayroviCartItemId, aywebsItemId,
301:   );
302:   db.run(
303:     `INSERT INTO ayweb_cart_zayrovi_links (aywebs_item_id,zayrovi_cart_item_id,session_id,account_id,created_at,updated_at)
304:      VALUES (?,?,?,?,?,?)
305:      ON CONFLICT(aywebs_item_id) DO UPDATE SET zayrovi_cart_item_id=excluded.zayrovi_cart_item_id,
306:        session_id=excluded.session_id, account_id=excluded.account_id, updated_at=excluded.updated_at`,
307:     aywebsItemId, zayroviCartItemId, input.sessionId, input.accountId, now, now,
308:   );
309: }
310: 
311: /**
312:  * Synchronise UNE ligne AYWEBs vers le panier ZAYROVI après une action client
```

```text
355:  * Signale au domaine AYWEBs qu'une commande ZAYROVI issue du pont a été payée :
356:  * la ligne AYWEBs reste traçable sans dupliquer l'OMS (§2 : non-destructif).
357:  */
358: export function linkAyWebsOrderToZayroviOrder(
359:   db: QatafoDatabase,
360:   input: { aywebOrderId: string; zayroviOrderId: string; zayroviOrderNumber?: string; detail?: Record<string, unknown> },
361: ): void {
362:   ensureAyWebsSchema(db);
363:   db.run(
364:     `INSERT INTO ayweb_order_links (id,ayweb_order_id,link_type,external_id,external_number,detail,created_at)
365:      VALUES (?,?,?,?,?,?,?)`,
366:     `aywlnk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
367:     input.aywebOrderId, 'ZAYROVI_ORDER', input.zayroviOrderId, String(input.zayroviOrderNumber || ''),
368:     JSON.stringify(input.detail || {}).slice(0, 4000), new Date().toISOString(),
369:   );
370:   emitAyWebsEvent(db, {
371:     event: 'AYWEB_ORDER_SUBMITTED',
372:     resourceType: 'order',
373:     resourceId: input.aywebOrderId,
374:     orderId: input.aywebOrderId,
375:     payload: { bridgedToZayroviOrder: input.zayroviOrderId, orderNumber: input.zayroviOrderNumber || '' },
376:   });
377: }
378: 
379: export function listAyWebsOrderLinks(db: QatafoDatabase, aywebOrderId: string): Array<Record<string, unknown>> {
380:   ensureAyWebsSchema(db);
381:   return db.all<any>(`SELECT * FROM ayweb_order_links WHERE ayweb_order_id=? ORDER BY created_at DESC`, aywebOrderId)
382:     .map((row) => ({
383:       id: String(row.id),
384:       linkType: String(row.link_type),
385:       externalId: String(row.external_id),
```


<a id="s10"></a>
## S10 — `src/aywebs/schema.ts`

SHA256 `0258e215446d110310fdc92ae2778c81356b6e880db475e600f86432b4332707` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/aywebs/schema.ts)

```text
159: CREATE TABLE IF NOT EXISTS ayweb_carts (
160:   id TEXT PRIMARY KEY,
161:   account_id TEXT REFERENCES customer_accounts(id) ON DELETE CASCADE,
162:   session_id TEXT NOT NULL DEFAULT '',
163:   status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN (${list(AYWEBS_CART_STATUSES)})),
164:   currency TEXT NOT NULL DEFAULT 'TND',
165:   items_count INTEGER NOT NULL DEFAULT 0,
166:   created_at TEXT NOT NULL,
167:   updated_at TEXT NOT NULL
168: );
169: CREATE INDEX IF NOT EXISTS idx_ayweb_carts_account ON ayweb_carts(account_id, updated_at DESC);
170: CREATE INDEX IF NOT EXISTS idx_ayweb_carts_session ON ayweb_carts(session_id, updated_at DESC);
171: 
172: CREATE TABLE IF NOT EXISTS ayweb_cart_items (
173:   id TEXT PRIMARY KEY,
174:   /* Identité ZAYROVI de la ligne (AYWITEM-000123). L'identité source reste
175:      source_url / source_product_id : les deux ne sont jamais fusionnées (§53). */
176:   item_number TEXT NOT NULL DEFAULT '',
177:   cart_id TEXT NOT NULL REFERENCES ayweb_carts(id) ON DELETE CASCADE,
178:   product_id TEXT REFERENCES ayweb_products(id) ON DELETE SET NULL,
179:   store_id TEXT NOT NULL,
180:   source_url TEXT NOT NULL,
181:   source_product_id TEXT NOT NULL DEFAULT '',
182:   title TEXT NOT NULL,
183:   images TEXT NOT NULL DEFAULT '[]',
184:   unit_price REAL NOT NULL,
185:   currency TEXT NOT NULL,
186:   variant_snapshot TEXT NOT NULL DEFAULT 'null',
187:   quantity INTEGER NOT NULL DEFAULT 1 CHECK(quantity BETWEEN 1 AND 99),
188:   availability TEXT NOT NULL DEFAULT 'UNKNOWN' CHECK(availability IN (${list(AYWEBS_AVAILABILITY_STATES)})),
189:   price_snapshot TEXT NOT NULL DEFAULT '{}',
190:   pricing_tnd REAL NOT NULL DEFAULT 0,
191:   pricing_version INTEGER NOT NULL DEFAULT 0,
192:   evidence_hash TEXT NOT NULL DEFAULT '',
193:   status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN (${list(AYWEBS_CART_ITEM_STATUSES)})),
194:   status_reason TEXT NOT NULL DEFAULT '',
195:   customer_note TEXT NOT NULL DEFAULT '',
196:   created_at TEXT NOT NULL,
197:   updated_at TEXT NOT NULL
198: );
199: CREATE INDEX IF NOT EXISTS idx_ayweb_cart_items_cart ON ayweb_cart_items(cart_id, created_at);
200: CREATE INDEX IF NOT EXISTS idx_ayweb_cart_items_status ON ayweb_cart_items(status);
201: 
202: /* Stable identity for the AYWEBs → ZAYROVI cart bridge. The customer note remains
203:  * presentation/audit text only; editing it must not detach checkout safety. */
204: CREATE TABLE IF NOT EXISTS ayweb_cart_zayrovi_links (
205:   aywebs_item_id TEXT PRIMARY KEY NOT NULL,
206:   zayrovi_cart_item_id TEXT NOT NULL UNIQUE,
207:   session_id TEXT NOT NULL DEFAULT '',
208:   account_id TEXT,
209:   created_at TEXT NOT NULL,
210:   updated_at TEXT NOT NULL
211: );
212: CREATE INDEX IF NOT EXISTS idx_ayweb_cart_zayrovi_link_session
213:   ON ayweb_cart_zayrovi_links(session_id, account_id);
214: 
215: /* Stable Add-to-Cart retries: one durable result per caller key, independent of
216:  * line-level duplicate merging. Stored snapshots replay the first outcome. */
217: CREATE TABLE IF NOT EXISTS ayweb_cart_add_requests (
218:   id TEXT PRIMARY KEY,
219:   scope_key TEXT NOT NULL,
220:   session_id TEXT NOT NULL,
221:   account_id TEXT,
222:   idempotency_key TEXT NOT NULL,
223:   request_hash TEXT NOT NULL,
224:   result_json TEXT NOT NULL,
225:   created_at TEXT NOT NULL
226: );
227: CREATE UNIQUE INDEX IF NOT EXISTS idx_ayweb_cart_add_request_key
228:   ON ayweb_cart_add_requests(scope_key,idempotency_key);
229: CREATE INDEX IF NOT EXISTS idx_ayweb_cart_add_request_session
230:   ON ayweb_cart_add_requests(session_id,created_at DESC);
231: 
```

```text
232: CREATE TABLE IF NOT EXISTS ayweb_orders (
233:   id TEXT PRIMARY KEY,
234:   order_number TEXT NOT NULL UNIQUE,
235:   cart_id TEXT REFERENCES ayweb_carts(id) ON DELETE SET NULL,
236:   account_id TEXT REFERENCES customer_accounts(id) ON DELETE SET NULL,
237:   customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
238:   status TEXT NOT NULL DEFAULT 'DRAFT' CHECK(status IN (${list(AYWEBS_ORDER_STATUSES)})),
239:   master_stage TEXT NOT NULL DEFAULT 'CHECKOUT' CHECK(master_stage IN (${list(AYWEBS_MASTER_FLOW)})),
240:   exception_state TEXT CHECK(exception_state IN (${list(AYWEBS_EXCEPTION_STATES)})),
241:   exception_reason TEXT NOT NULL DEFAULT '',
242:   currency TEXT NOT NULL DEFAULT 'TND',
243:   product_subtotal_tnd REAL NOT NULL DEFAULT 0,
244:   service_fee_tnd REAL NOT NULL DEFAULT 0,
245:   import_fee_tnd REAL NOT NULL DEFAULT 0,
246:   shipping_estimate_tnd REAL NOT NULL DEFAULT 0,
247:   other_fee_tnd REAL NOT NULL DEFAULT 0,
248:   payable_tnd REAL NOT NULL DEFAULT 0,
249:   fees_snapshot TEXT NOT NULL DEFAULT '[]',
250:   pricing_version INTEGER NOT NULL DEFAULT 0,
251:   payment_reference TEXT NOT NULL DEFAULT '',
252:   payment_status TEXT NOT NULL DEFAULT 'PENDING',
253:   paid_at TEXT,
254:   submitted_at TEXT,
255:   notes TEXT NOT NULL DEFAULT '',
256:   created_at TEXT NOT NULL,
257:   updated_at TEXT NOT NULL
258: );
259: CREATE INDEX IF NOT EXISTS idx_ayweb_orders_account ON ayweb_orders(account_id, created_at DESC);
260: CREATE INDEX IF NOT EXISTS idx_ayweb_orders_status ON ayweb_orders(status, created_at DESC);
261: 
262: CREATE TABLE IF NOT EXISTS ayweb_order_items (
263:   id TEXT PRIMARY KEY,
264:   order_id TEXT NOT NULL REFERENCES ayweb_orders(id) ON DELETE CASCADE,
265:   cart_item_id TEXT REFERENCES ayweb_cart_items(id) ON DELETE SET NULL,
266:   product_id TEXT REFERENCES ayweb_products(id) ON DELETE SET NULL,
267:   store_id TEXT NOT NULL,
268:   source_url TEXT NOT NULL,
269:   source_product_id TEXT NOT NULL DEFAULT '',
270:   title TEXT NOT NULL,
271:   images TEXT NOT NULL DEFAULT '[]',
272:   unit_price REAL NOT NULL,
273:   currency TEXT NOT NULL,
274:   quantity INTEGER NOT NULL DEFAULT 1,
275:   variant_snapshot TEXT NOT NULL DEFAULT 'null',
276:   price_snapshot TEXT NOT NULL DEFAULT '{}',
277:   evidence_hash TEXT NOT NULL DEFAULT '',
278:   line_total_tnd REAL NOT NULL DEFAULT 0,
279:   purchase_status TEXT NOT NULL DEFAULT 'PURCHASE_PENDING' CHECK(purchase_status IN (${list(AYWEBS_PURCHASE_STATUSES)})),
280:   purchase_reason TEXT NOT NULL DEFAULT '',
281:   warehouse_state TEXT NOT NULL DEFAULT 'WAITING_SUPPLIER' CHECK(warehouse_state IN (${list(AYWEBS_WAREHOUSE_STATES)})),
282:   created_at TEXT NOT NULL,
283:   updated_at TEXT NOT NULL
284: );
285: CREATE INDEX IF NOT EXISTS idx_ayweb_order_items_order ON ayweb_order_items(order_id, created_at);
286: 
287: CREATE TABLE IF NOT EXISTS ayweb_payments (
288:   id TEXT PRIMARY KEY,
289:   payment_number TEXT NOT NULL DEFAULT '',
290:   order_id TEXT NOT NULL REFERENCES ayweb_orders(id) ON DELETE CASCADE,
291:   account_id TEXT REFERENCES customer_accounts(id) ON DELETE SET NULL,
292:   /* Moyen issu de la configuration commerciale ZAYROVI existante : AYWEBs ne
293:      crée ni moyen de paiement ni passerelle parallèle (§20). */
294:   method TEXT NOT NULL DEFAULT 'PENDING_SELECTION' CHECK(method IN ('PENDING_SELECTION','COD','D17','FLOUCI','CARD','BANK_TRANSFER','POSTE')),
295:   status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','PENDING_VERIFICATION','PAID','FAILED','REJECTED','REFUNDED','CANCELLED')),
296:   amount_tnd REAL NOT NULL DEFAULT 0,
297:   currency TEXT NOT NULL DEFAULT 'TND',
298:   provider TEXT NOT NULL DEFAULT '',
299:   provider_reference TEXT NOT NULL DEFAULT '',
300:   pay_url TEXT NOT NULL DEFAULT '',
301:   transfer_reference TEXT NOT NULL DEFAULT '',
302:   proof_path TEXT NOT NULL DEFAULT '',
303:   proof_original_name TEXT NOT NULL DEFAULT '',
304:   failure_reason TEXT NOT NULL DEFAULT '',
305:   verified_payload TEXT NOT NULL DEFAULT '',
306:   initiated_at TEXT,
307:   confirmed_at TEXT,
308:   confirmed_by TEXT,
309:   created_at TEXT NOT NULL,
310:   updated_at TEXT NOT NULL
311: );
312: CREATE INDEX IF NOT EXISTS idx_ayweb_payments_order ON ayweb_payments(order_id, created_at DESC);
313: CREATE INDEX IF NOT EXISTS idx_ayweb_payments_status ON ayweb_payments(status, created_at DESC);
314: 
315: CREATE TABLE IF NOT EXISTS ayweb_order_links (
```

```text
456: CREATE TABLE IF NOT EXISTS ayweb_warehouse_items (
457:   id TEXT PRIMARY KEY,
458:   order_item_id TEXT NOT NULL REFERENCES ayweb_order_items(id) ON DELETE CASCADE,
459:   state TEXT NOT NULL DEFAULT 'WAITING_SUPPLIER' CHECK(state IN (${list(AYWEBS_WAREHOUSE_STATES)})),
460:   package_id TEXT NOT NULL DEFAULT '',
461:   supplier_tracking TEXT NOT NULL DEFAULT '',
462:   weight_g INTEGER NOT NULL DEFAULT 0,
463:   dimensions TEXT NOT NULL DEFAULT '{}',
464:   received_at TEXT,
465:   inspected_at TEXT,
466:   created_at TEXT NOT NULL,
467:   updated_at TEXT NOT NULL
468: );
469: CREATE INDEX IF NOT EXISTS idx_ayweb_warehouse_state ON ayweb_warehouse_items(state, updated_at DESC);
470: 
471: CREATE TABLE IF NOT EXISTS ayweb_packages (
472:   id TEXT PRIMARY KEY,
473:   package_number TEXT NOT NULL UNIQUE,
474:   account_id TEXT REFERENCES customer_accounts(id) ON DELETE SET NULL,
475:   state TEXT NOT NULL DEFAULT 'OPEN' CHECK(state IN (${list(AYWEBS_PACKAGE_STATES)})),
476:   weight_g INTEGER NOT NULL DEFAULT 0,
477:   dimensions TEXT NOT NULL DEFAULT '{}',
478:   shipping_method TEXT NOT NULL DEFAULT '',
479:   tracking_number TEXT NOT NULL DEFAULT '',
480:   created_at TEXT NOT NULL,
481:   updated_at TEXT NOT NULL
482: );
483: CREATE INDEX IF NOT EXISTS idx_ayweb_packages_account ON ayweb_packages(account_id, updated_at DESC);
484: 
485: CREATE TABLE IF NOT EXISTS ayweb_consolidations (
486:   id TEXT PRIMARY KEY,
487:   package_id TEXT NOT NULL REFERENCES ayweb_packages(id) ON DELETE CASCADE,
488:   warehouse_item_id TEXT NOT NULL REFERENCES ayweb_warehouse_items(id) ON DELETE CASCADE,
489:   consolidated_at TEXT NOT NULL,
490:   created_at TEXT NOT NULL
491: );
492: CREATE UNIQUE INDEX IF NOT EXISTS idx_ayweb_consolidation_unique ON ayweb_consolidations(package_id, warehouse_item_id);
493: 
494: CREATE TABLE IF NOT EXISTS ayweb_shipping (
495:   id TEXT PRIMARY KEY,
496:   package_id TEXT NOT NULL REFERENCES ayweb_packages(id) ON DELETE CASCADE,
497:   method TEXT NOT NULL DEFAULT '',
498:   quote_tnd REAL NOT NULL DEFAULT 0,
499:   currency TEXT NOT NULL DEFAULT 'TND',
500:   eta_days INTEGER NOT NULL DEFAULT 0,
501:   status TEXT NOT NULL DEFAULT 'QUOTE',
502:   payment_status TEXT NOT NULL DEFAULT 'PENDING',
503:   tracking_number TEXT NOT NULL DEFAULT '',
504:   quoted_at TEXT,
505:   paid_at TEXT,
506:   dispatched_at TEXT,
507:   delivered_at TEXT,
508:   created_at TEXT NOT NULL,
509:   updated_at TEXT NOT NULL
510: );
```


<a id="s11"></a>
## S11 — `src/aywebs/routes.ts`

SHA256 `8c820708ab4f2641e56a6ce4494e9a2726b36ee1d953906098dc90c93751a4e5` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/aywebs/routes.ts)

```text
90: 
91: /**
92:  * AYWEBs — API `/api/v1/aywebs` (§43).
93:  *
94:  * Couche HTTP fine : validation, identité, appel du domaine, sérialisation.
95:  * Aucune règle métier ni formule financière ne vit ici.
96:  *
97:  * Compatibilité V1 préservée (§2 non-destructif) : `GET /stores`,
98:  * `GET /session`, `GET /health`, `POST /capture`, `POST /price-quote` et
99:  * `POST /events` conservent exactement leur contrat de réponse, y compris la
100:  * forme `product` / `normalized_product` que l'écran de confirmation actuel
101:  * consomme. `/capture` délègue désormais au Product Engine : un seul chemin de
102:  * résolution, deux formes de réponse.
103:  *
104:  * Les endpoints des phases 6-8 (warehouse, consolidation, shipping) répondent
105:  * `NOT_IMPLEMENTED` avec le contrat d'erreur (§48) : jamais un faux succès.
106:  */
107: 
108: const PROOF_MAX_BYTES = 10 * 1024 * 1024;
109: const proofUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: PROOF_MAX_BYTES, files: 1 } });
110: const PROOF_SIGNATURES: Array<{ test: RegExp; ext: string; mime: string }> = [
111:   { test: /^\xff\xd8\xff/, ext: 'jpg', mime: 'image/jpeg' },
112:   { test: /^\x89PNG\r\n\x1a\n/, ext: 'png', mime: 'image/png' },
113:   { test: /^%PDF-/, ext: 'pdf', mime: 'application/pdf' },
114: ];
115: 
116: /** Plafond dur du HTML client : la plus grosse fiche mesurée (Amazon 04/10/2026)
117:  *  fait 1,3 Mo ; au-delà de 4 Mo c'est une pièce jointe, pas une page produit. */
118: const MAX_PROVIDED_PAGE_BYTES = 4_000_000;
```

```text
1406: 
1407:   /* ================================================================== *
1408:    * WAREHOUSE / CONSOLIDATION / SHIPPING (§33-35) — phases 6-8
1409:    * ================================================================== */
1410: 
1411:   const notImplemented = (phase: string, what: string) => handle((_req, res) => {
1412:     throw new AyWebsDomainError('NOT_IMPLEMENTED', {
1413:       userMessage: `${what} n’est pas encore disponible dans cette version.`,
1414:       technicalMessage: `${phase} non implémentée : aucune donnée simulée n'est renvoyée (§48)`,
1415:       requiredAction: 'WAIT_FOR_REVIEW',
1416:     });
1417:   });
1418: 
1419:   router.get('/warehouse', notImplemented('PHASE 7 — Warehouse', 'Le suivi entrepôt'));
1420:   router.get('/warehouse/items/:id', notImplemented('PHASE 7 — Warehouse', 'La fiche article en entrepôt'));
1421:   router.post('/warehouse/items/:id/consolidate', notImplemented('PHASE 7 — Consolidation', 'Le groupement de colis'));
1422:   router.post('/shipping/quote', notImplemented('PHASE 8 — Shipping', 'Le devis d’expédition internationale'));
1423:   router.post('/shipping/request', notImplemented('PHASE 8 — Shipping', 'La demande d’expédition'));
1424:   router.post('/shipping/pay', notImplemented('PHASE 8 — Shipping', 'Le paiement de l’expédition'));
1425: 
1426:   return router;
1427: }
```


<a id="s12"></a>
## S12 — `src/zsourcing/routes.ts`

SHA256 `c2b03eb6a3ddcc481d46d62b5dc48af0147b577e1ddeeea5bc144966d33fd438` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/zsourcing/routes.ts)

```text
1: /**
2:  * Z Sourcing — مسارات REST (المرحلة 3 من الأمر التنفيذي للمالك 28/11).
3:  *
4:  * الحدود المعمارية المطبّقة:
5:  *  • هذه المسارات **جديدة ومستقلة** — لا تلمس /api/sbase ولا AYWEBS ولا Z Lens.
6:  *  • Nexscope مزوّد خارجي عبر adapter (`nexscope.ts`) — الواجهة تستهلك
7:  *    `ZSourcingProvider` لا بنية المزوّد.
8:  *  • بلا مفتاح على الخادم: رفض 503 صادق — لا واجهة شكلية ولا بيانات وهمية
9:  *    (قاعدة 7 من الأمر).
10:  *  • الاستجابة تحمل `raw` كما وصل — شفافية كاملة حتى نقطة التوقف (اختبار حقيقي
11:  *    على 1688) ثم تُقيَّد الحقول الموثّقة حيّاً.
12:  */
13: import { Router, type Request, type Response } from 'express';
14: import multer from 'multer';
15: 
16: import type { QatafoDatabase } from '../db/database';
17: import { normalizeUploadedImage } from '../services/imageValidation';
18: import { createZsourcingMcpRouter } from './mcp';
19: import { zsourcingFx } from './fx';
20: import { normalizeZsourcingDetail } from './detail';
21: import { createNexscopeProvider, nexscopeConfigured, ZSourcingError } from './nexscope';
22: import { looksChinese, prepareSearchQuery } from './translation';
23: 
24: function failure(res: Response, error: unknown): Response {
25:   const err = error instanceof ZSourcingError
26:     ? error
27:     : new ZSourcingError('ZS_UNKNOWN', 'خطأ غير متوقّع في Z Sourcing.', 502);
28:   const payload: Record<string, unknown> = { success: false, code: err.code, error: err.message };
29:   if (err.providerCode) payload.providerCode = err.providerCode;
30:   if (err.retryAfterMs !== null) payload.retryAfterMs = err.retryAfterMs;
31:   return res.status(err.status).json(payload);
32: }
33: 
34: const NOT_CONFIGURED = {
35:   success: false,
36:   code: 'ZS_NEXSCOPE_NOT_CONFIGURED',
37:   error: 'مفتاح Nexscope غير مضبوط على الخادم — Z Sourcing موقوف حتى يضبط المالك المفتاح في env.',
38: };
39: 
40: export function createZSourcingRouter(db: QatafoDatabase): Router {
41:   const router = Router();
42:   const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });
43:   /* سعر الصرف المرجعي يُقرأ عند كل نداء — تحديث مزوّد الصرف الحي يظهر فوراً. */
44:   const fx = () => zsourcingFx(db);
45: 
46:   router.post('/search', async (req: Request, res: Response) => {
47:     const body = (req.body ?? {}) as Record<string, unknown>;
48:     const zhQuery = typeof body.zhQuery === 'string' ? body.zhQuery.trim() : '';
49:     const query = typeof body.query === 'string' ? body.query.trim() : '';
50:     if (!zhQuery && !query) {
51:       return res.status(400).json({ success: false, code: 'ZS_QUERY_EMPTY', error: 'كلمة بحث مطلوبة.' });
52:     }
53:     if (!nexscopeConfigured()) return res.status(503).json(NOT_CONFIGURED);
54:     let provider;
55:     try { provider = createNexscopeProvider(); } catch (error) { return failure(res, error); }
56:     try {
57:       /*
58:        * تصحيح المالك 28/11: لا AI في البحث إطلاقاً — AI Core لمحادثة CLEAN حصراً.
59:        * zhQuery الصريحة تُمرَّر كما هي؛ وكلمة المستعمل تمرّ كما هي (الموثّق:
60:        * صينية ≤50 — وما زاد رفض صادق ZS_QUERY_TOO_LONG قبل كلفة المزوّد).
61:        * سلوك المزوّد مع غير الصينية يُرصد حيّاً ولا يُخمَّن.
62:        */
63:       const prepared = prepareSearchQuery(query, zhQuery || undefined);
64:       const result = await provider.searchByKeyword({
65:         zhQuery: prepared.effective,
66:         pageIndex: Number(body.pageIndex) > 0 ? Number(body.pageIndex) : 1,
67:         pageSize: Number(body.pageSize) > 0 ? Number(body.pageSize) : 20,
68:         ...(typeof body.sortField === 'string' && body.sortField.trim() ? { sortField: body.sortField.trim() } : {}),
69:         ...(body.sortType === 'asc' || body.sortType === 'desc' ? { sortType: body.sortType } : {}),
70:         ...(Number.isFinite(Number(body.priceStartCny)) && body.priceStartCny !== undefined ? { priceStartCny: Number(body.priceStartCny) } : {}),
71:         ...(Number.isFinite(Number(body.priceEndCny)) && body.priceEndCny !== undefined ? { priceEndCny: Number(body.priceEndCny) } : {}),
72:         /* تصحيح جولة 29/11: moqStart/moqEnd كانا يسقطان هنا — فلتر MOQ الموثّق
73:          * (beginStartQuantity/endStartQuantity) يُمرَّر الآن فعلياً. */
74:         ...(Number.isFinite(Number(body.moqStart)) && body.moqStart !== undefined ? { moqStart: Number(body.moqStart) } : {}),
75:         ...(Number.isFinite(Number(body.moqEnd)) && body.moqEnd !== undefined ? { moqEnd: Number(body.moqEnd) } : {}),
76:         ...(Number.isFinite(Number(body.saleCountMin)) && body.saleCountMin !== undefined ? { saleCountMin: Number(body.saleCountMin) } : {}),
77:       });
78:       return res.json({ success: true, data: { ...result, zhQueryUsed: prepared.effective, translated: false, queryIsChinese: looksChinese(prepared.effective), fx: fx() } });
79:     } catch (error) { return failure(res, error); }
80:   });
81: 
82:   router.post('/image', upload.single('image'), async (req: Request, res: Response) => {
83:     const body = (req.body ?? {}) as Record<string, unknown>;
84:     const file = req.file;
85:     // الموثّق بالتناوب: رابط عام يُقبل بلا رفع ملف (تشخيص الجامع) — وإلا الملف إلزامي.
86:     const imageUrl = typeof body.imageUrl === 'string' && /^https?:\/\//i.test(body.imageUrl) ? body.imageUrl : '';
87:     if (!imageUrl && !file?.buffer?.length) {
88:       return res.status(400).json({ success: false, code: 'ZS_IMAGE_EMPTY', error: 'صورة مطلوبة.' });
89:     }
90:     if (!nexscopeConfigured()) return res.status(503).json(NOT_CONFIGURED);
91:     let provider;
92:     try { provider = createNexscopeProvider(); } catch (error) { return failure(res, error); }
93:     try {
94:       let imageBase64: string | null = null;
95:       if (file?.buffer?.length) {
96:         const normalized = await normalizeUploadedImage(file.buffer, file.mimetype);
97:         /*
98:          * الموثّق رسمياً: PNG/JPG/JPEG فقط — WEBP/GIF غير مدعومين. الرفض محلي
99:          * ومجاني قبل أي نداء (نفس عقيدة S BASE: الرفض قبل الكلفة).
100:          */
101:         if (!/^image\/(png|jpe?g)$/i.test(normalized.mimeType)) {
102:           return res.status(400).json({
103:             success: false,
104:             code: 'ZS_IMAGE_FORMAT_UNSUPPORTED',
105:             error: 'Nexscope يقبل PNG/JPG/JPEG فقط — أعد التقاط الصورة أو حوّل صيغتها.',
106:           });
107:         }
108:         imageBase64 = normalized.buffer.toString('base64');
109:       }
110:       const result = await provider.searchByImage({
111:         ...(imageUrl ? { imageUrl } : { imageBase64: imageBase64! }),
112:         ...(Number(body.page) > 0 ? { page: Number(body.page) } : {}),
113:       });
114:       return res.json({ success: true, data: { ...result, fx: fx() } });
115:     } catch (error) { return failure(res, error); }
116:   });
117: 
118:   router.post('/item', async (req: Request, res: Response) => {
119:     const body = (req.body ?? {}) as Record<string, unknown>;
120:     const offerId = typeof body.offerId === 'string' ? body.offerId.trim() : '';
121:     // الموثّق: offerId نصّي رقمي — حفظ المعرّفات الطويلة حرفياً بلا float.
122:     if (!/^\d{6,20}$/.test(offerId)) {
123:       return res.status(400).json({ success: false, code: 'ZS_OFFER_ID_INVALID', error: 'معرّف العرض مطلوب كنصّ رقمي (6–20 خانة).' });
124:     }
125:     if (!nexscopeConfigured()) return res.status(503).json(NOT_CONFIGURED);
126:     let provider;
127:     try { provider = createNexscopeProvider(); } catch (error) { return failure(res, error); }
128:     try {
129:       const detail = await provider.getDetail({
130:         offerId,
131:         ...(typeof body.currency === 'string' && body.currency.trim() ? { currency: body.currency.trim() } : {}),
132:       });
133:       /* العرض الموحّد + المرور الخام معاً: الواجهة تستهلك view، والraw شفافية للتحقق. */
134:       return res.json({ success: true, data: { offerId, detail, view: normalizeZsourcingDetail(detail, offerId), fx: fx() } });
135:     } catch (error) { return failure(res, error); }
136:   });
137: 
138:   return router;
139: }
140: 
141: export { createZsourcingMcpRouter };
```


<a id="s13"></a>
## S13 — `src/zsourcing/mcp.ts`

SHA256 `cdee0c9836dbed95b2739c45d2d76e3226894ae3f878c556de5a6c1bcaca01bc` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/zsourcing/mcp.ts)

```text
1: /**
2:  * Z Sourcing — طبقة أدوات MCP لـCLEAN (المرحلة 9 من أمر المالك 28/11).
3:  *
4:  * القرار المعماري: CLEAN لا يتصل بNexscope مباشرة — بل بـ**MCP server خاص
5:  * بZAYROVI فوق خدمات Z Sourcing** (المسارات نفسها). النتيجة:
6:  *  • مفتاح المزوّد يبقى على خادمنا حصراً؛ CLEAN لا يرى إلا أدواتنا؛
7:  *  • تبديل المزوّد لا يغيّر أدوات CLEAN قي شيء (عقل الأمر: «لا تجعل Nexscope
8:  *    هو Z Sourcing» + «MCP طبقة إضافية لا بديل عن API»).
9:  *
10:  * النقل: JSON-RPC 2.0 على نقطة واحدة `POST /api/zsourcing/mcp` —
11:  * `initialize` · `tools/list` · `tools/call` (نمط streamable-http الفردي؛
12:  * بلا جلسات محفوظة: كل نداء مستقلّ — CLEAN وكيل عديم الحالة).
13:  * الأدوات الثلاث: بحث الكلمات · بحث الصورة (base64 نقي) · تفاصيل العرض.
14:  */
15: import { Router, type Request, type Response } from 'express';
16: 
17: import { normalizeUploadedImage } from '../services/imageValidation';
18: import { normalizeZsourcingDetail } from './detail';
19: import { createNexscopeProvider, nexscopeConfigured, ZSourcingError } from './nexscope';
20: import { prepareSearchQuery } from './translation';
21: 
22: interface JsonRpcRequest { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: Record<string, unknown> }
23: 
24: const JSONRPC = '2.0';
25: 
26: function rpcResult(id: unknown, result: unknown) { return { jsonrpc: JSONRPC, id: id ?? null, result }; }
27: function rpcError(id: unknown, code: number, message: string, data?: unknown) {
28:   return { jsonrpc: JSONRPC, id: id ?? null, error: { code, message, ...(data !== undefined ? { data } : {}) } };
```

```text
145:   // جاهزية للفريق: هل الطبقة مضبوطة (مفتاح المزوّد) — بلا أسرار.
146:   router.get('/health', (_req: Request, res: Response) => {
147:     res.json({
148:       success: true,
149:       data: {
150:         mcp: true,
151:         transport: 'jsonrpc-2.0-single-endpoint',
152:         endpoint: '/api/zsourcing/mcp',
153:         providerConfigured: nexscopeConfigured(),
154:         tools: TOOLS.map((tool) => tool.name),
155:       },
156:     });
157:   });
158: 
159:   router.post('/', async (req: Request, res: Response) => {
160:     const body = (req.body ?? {}) as JsonRpcRequest;
161:     if (body.jsonrpc !== JSONRPC || typeof body.method !== 'string') {
162:       return res.status(400).json(rpcError(body.id, -32600, 'طلب JSON-RPC 2.0 غير صالح.'));
163:     }
164:     const { id, method, params = {} } = body;
165: 
166:     if (method === 'initialize') {
167:       return res.json(rpcResult(id, {
168:         protocolVersion: '2025-06-18',
169:         capabilities: { tools: {} },
170:         serverInfo: { name: 'zayrovi-zsourcing', version: '1.0.0' },
171:       }));
172:     }
173:     if (method === 'tools/list') {
174:       return res.json(rpcResult(id, { tools: TOOLS }));
175:     }
176:     if (method === 'tools/call') {
177:       const name = typeof params.name === 'string' ? params.name : '';
178:       const args = (typeof params.arguments === 'object' && params.arguments !== null ? params.arguments : {}) as Record<string, unknown>;
179:       try {
180:         const content = await callTool(name, args);
181:         return res.json(rpcResult(id, {
182:           content: [{ type: 'text', text: JSON.stringify(content, null, 2) }],
183:           structuredContent: content,
184:           isError: false,
185:         }));
186:       } catch (error) {
187:         const err = error instanceof ZSourcingError ? error : new ZSourcingError('ZS_UNKNOWN', 'خطأ غير متوقّع.', 502);
188:         return res.json(rpcResult(id, {
189:           content: [{ type: 'text', text: `${err.code}: ${err.message}` }],
190:           isError: true,
191:           ...(err.code ? { code: err.code } : {}),
192:         }));
193:       }
194:     }
195:     return res.status(404).json(rpcError(id, -32601, `طريقة غير معروفة: ${method}`));
196:   });
197: 
198:   return router;
199: }
```


<a id="s14"></a>
## S14 — `src/zsourcing/nexscope.ts`

SHA256 `98697928aea363bf3c6378bdd88a6cbb9c94d32738517cd5ec59f1de791e6791` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/zsourcing/nexscope.ts)

```text
1: /**
2:  * Z Sourcing — طبقة الاتصال بمزوّد Nexscope (المرحلة 3 من الأمر التنفيذي للمالك 28/11).
3:  *
4:  * القواعد المعمارية المطبّقة حرفياً:
5:  *  • «لا تجعل Nexscope هو Z Sourcing» — هذا الملف adapter يُستهلك عبر واجهة
6:  *    `ZSourcingProvider` (types.ts)، وتغيير المزوّد مستقبلاً = adapter جديد.
7:  *  • المفتاح `NEXSCOPE_API_KEY` على الخادم حصراً (env)، لا يُسجَّل ولا يُعاد
8:  *    في أي استجابة (كل الأخطاء تحمل الكود بلا بيانات المفتاح).
9:  *  • إعادة المحاولة: **لا إعادة تلقائية** — كل نداء POST ينفّذ مرة واحدة
10:  *    («بطريقة لا تسبب تكرار الطلبات»)، وأعطال النقل تخرج بكودها الصادق.
11:  *  • 429/503 من بوّة الدخول تُحترم `Retry-After` وتخرج RATE_LIMIT بلا إعادة.
12:  *  • الغلاف الموثّق: {code, msg, data, ts, time, cost, traceId} — code===0 نجاح؛
13:  *    HTTP 200 قد يحمل خطأ عمل (مثال موثّق: 11209 مفتاح غير صالح) ⇒ الفحص دائماً
14:  *    للـcode الخارجي.
15:  *
16:  * ما هو موثّق هنا من نقاط النهاية (رسمي 28/11):
17:  *  • بحث الكلمات: POST https://api.nexscope.ai/dl/productSearch
18:  *    (keyWord صيني مبسّط ≤50 حرفاً — طبقة الترجمة مسؤولية الاستدعاء لا هذا الملف)
19:  *  • بحث الصورة: POST …/api/skill-api/v1/skills/1688-search-by-image/run
20:  *    (imageUrl | imageBase64 | imageId — ثلاثة بالتناوب؛ PNG/JPG/JPEG فقط)
21:  *  • التفاصيل: POST …/api/skill-api/v1/skills/1688-product-detail/run
22:  *    (offerId نصّي + currency اختياري)
23:  */
24: import type { ZSourcingProduct, ZSourcingProvider, ZSourcingSearchResult } from './types';
25: 
26: const BASE_URL = 'https://api.nexscope.ai';
27: const ENDPOINT_KEYWORD_SEARCH = `${BASE_URL}/dl/productSearch`;
28: const ENDPOINT_IMAGE_SEARCH = `${BASE_URL}/api/skill-api/v1/skills/1688-search-by-image/run`;
29: const ENDPOINT_DETAIL = `${BASE_URL}/api/skill-api/v1/skills/1688-product-detail/run`;
30: const DEFAULT_TIMEOUT_MS = 60_000;
31: 
32: /** خطأ Z Sourcing الموحّد — كود صادق + حالة HTTP صحيحة، بلا أي سرّ. */
33: export class ZSourcingError extends Error {
34:   code: string;
35:   status: number;
36:   /** كود المزوّد الخارجي عند توفره (بلا تفاصيل المفتاح). */
37:   providerCode: string | null;
38:   /** قيمة Retry-After الموثّقة عند 429/503 — يقرر فوقها من يريد. */
39:   retryAfterMs: number | null;
40:   constructor(code: string, message: string, status = 502, providerCode: string | null = null, retryAfterMs: number | null = null) {
41:     super(message);
42:     this.name = 'ZSourcingError';
43:     this.code = code;
44:     this.status = status;
45:     this.providerCode = providerCode;
46:     this.retryAfterMs = retryAfterMs;
47:   }
48: }
49: 
50: export function nexscopeConfigured(): boolean {
51:   return typeof process.env.NEXSCOPE_API_KEY === 'string' && process.env.NEXSCOPE_API_KEY.trim() !== '';
52: }
53: 
54: /** قراءة المهلة من env (نفس نمط ZAYROVIX_BRIGHTDATA_TIMEOUT_MS). */
55: export function nexscopeTimeoutMs(): number {
56:   const raw = Number(process.env.ZSOURCING_NEXSCOPE_TIMEOUT_MS ?? '');
57:   return Number.isFinite(raw) && raw >= 250 && raw <= 120_000 ? raw : DEFAULT_TIMEOUT_MS;
58: }
59: 
60: interface NexscopeEnvelope { code?: unknown; msg?: unknown; data?: unknown; traceId?: unknown }
61: 
62: /** POST واحد بلا إعادة — العقد: لا طلبات مكرّرة. */
63: async function postOnce(
64:   apiKey: string,
65:   endpoint: string,
66:   body: Record<string, unknown>,
67:   signal: AbortSignal,
68: ): Promise<NexscopeEnvelope> {
69:   let response: Response;
70:   try {
71:     response = await fetch(endpoint, {
72:       method: 'POST',
73:       signal,
74:       headers: {
75:         Authorization: `Bearer ${apiKey}`,
76:         'Content-Type': 'application/json',
77:         Accept: 'application/json',
78:       },
79:       body: JSON.stringify(body),
80:     });
81:   } catch (error) {
82:     if (error instanceof Error && error.name === 'TimeoutError') {
83:       throw new ZSourcingError('ZS_NEXSCOPE_TIMEOUT', 'مزوّد Nexscope ما جاوبش في الوقت المسموح.', 504);
84:     }
85:     throw new ZSourcingError('ZS_NEXSCOPE_NETWORK', 'تعذّر الاتصال بمزوّد Nexscope.', 502);
86:   }
87: 
88:   if (response.status === 429 || response.status === 503) {
89:     const retryAfter = Number(response.headers.get('retry-after') ?? '');
90:     await response.body?.cancel().catch(() => undefined);
91:     throw new ZSourcingError(
92:       'ZS_NEXSCOPE_RATE_LIMIT',
93:       'بوّة الدخول عند Nexscope طلبت تخفيف النداءات — احترم Retry-After.',
94:       response.status === 429 ? 429 : 503,
95:       String(response.status),
96:       Number.isFinite(retryAfter) && retryAfter >= 0 ? retryAfter * 1000 : null,
97:     );
98:   }
99: 
100:   let envelope: NexscopeEnvelope;
```

```text
155:     unit: str(raw.unit),
156:     levelName: str(raw.levelName),
157:     availableDate: str(raw.availableDate),
158:     shopUrl: str(raw.shopUrl),
159:     sourceType: str(raw.sourceType),
160:     monthlySold: str(raw.monthSold ?? raw.monthlySold),
161:     repurchaseRate: str(raw.rePurchaseRate ?? raw.repurchaseRate),
162:     tradeScore: str(raw.tradeScore),
163:     supplier: str(raw.company ?? raw.sellerIdentity ?? raw.supplierName),
164:     deliveryTime: str(raw.deliveryTime),
165:     raw,
166:   };
167: }
168: 
169: function mapSearch(items: unknown[], endpointCalled: string, startedAt: number, pageInfo: { pageIndex: number; pageSize: number; hasMore: boolean | null }, total: number | null = null): ZSourcingSearchResult {
170:   const products = (Array.isArray(items) ? items : [])
171:     .map(mapProduct)
172:     .filter((product): product is ZSourcingProduct => product !== null);
173:   return { products, pageInfo, endpointCalled, durationMs: Date.now() - startedAt, total };
174: }
175: 
176: /** اختيار بديهي لقائمة العناصر داخل data — يُثبَّت نهائياً على الاستجابة الحية عند نقطة التوقف. */
177: function pickProductList(data: unknown): unknown[] {
178:   if (typeof data !== 'object' || data === null) return [];
179:   const record = data as Record<string, unknown>;
180:   for (const key of ['products', 'items', 'result', 'list']) {
181:     if (Array.isArray(record[key])) return record[key];
182:   }
183:   return [];
184: }
185: 
186: /**
187:  * POST مع حارس بوّة الدخول: 429/503 مرفوض **عند البوّة — لم يُنفَّذ فوق**،
188:  * فإعادة واحدة بعد نافذة Retry-After الموثّقة ليست «تكرار طلبات» (شرط الأمر:
189:  * «إعادة محاولة بطريقة لا تسبب تكرار الطلبات» — التكرار المحرّم هو ما يُصاحب
190:  * طلباً نُفِّذ فعلاً وأدّى إلى كلفة). ما زال مرفوضاً بعد الإعادة ⇒ الخطأ الصادق
191:  * يصعد بلا محاولات إضافية.
192:  */
193: const RATE_LIMIT_MAX_WAIT_MS = 45_000;
194: const RATE_LIMIT_DEFAULT_WAIT_MS = 2_000;
195: async function postWithAdmissionGuard(
196:   apiKey: string,
197:   endpoint: string,
198:   body: Record<string, unknown>,
199:   signal: AbortSignal,
200: ): Promise<NexscopeEnvelope> {
201:   try {
202:     return await postOnce(apiKey, endpoint, body, signal);
203:   } catch (error) {
204:     if (error instanceof ZSourcingError && error.code === 'ZS_NEXSCOPE_RATE_LIMIT') {
205:       const waitMs = Math.min(error.retryAfterMs ?? RATE_LIMIT_DEFAULT_WAIT_MS, RATE_LIMIT_MAX_WAIT_MS);
206:       if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
207:       return await postOnce(apiKey, endpoint, body, signal); // إعادة واحدة حصراً
208:     }
209:     throw error;
210:   }
211: }
212: 
213: export function createNexscopeProvider(options: { apiKey?: string; now?: () => number } = {}): ZSourcingProvider {
214:   const apiKey = (options.apiKey ?? process.env.NEXSCOPE_API_KEY ?? '').trim();
215:   const now = options.now ?? (() => Date.now());
216:   if (!apiKey) {
217:     throw new ZSourcingError('ZS_NEXSCOPE_NOT_CONFIGURED', 'مفتاح Nexscope غير مضبوط على الخادم — Z Sourcing موقوف.', 503);
```

```text
230:       if (input.priceStartCny !== undefined) body.beginPrice = input.priceStartCny;
231:       if (input.priceEndCny !== undefined) body.endPrice = input.priceEndCny;
232:       if (input.moqStart !== undefined) body.beginStartQuantity = input.moqStart;
233:       if (input.moqEnd !== undefined) body.endStartQuantity = input.moqEnd;
234:       if (input.saleCountMin !== undefined) body.beginSaleCount = input.saleCountMin;
235:       const envelope = await postWithAdmissionGuard(apiKey, ENDPOINT_KEYWORD_SEARCH, body, AbortSignal.timeout(nexscopeTimeoutMs()));
236:       const data = (typeof envelope.data === 'object' && envelope.data !== null ? envelope.data : {}) as Record<string, unknown>;
237:       const totalRaw = Number(data.total);
238:       return mapSearch(pickProductList(data), 'dl/productSearch', startedAt, {
239:         pageIndex: Number(body.pageIndex),
240:         pageSize: Number(body.pageSize),
241:         hasMore: null, // يُثبَّت على الاستجابة الحية — لا تخمين صفحات.
242:       }, Number.isFinite(totalRaw) ? totalRaw : null);
243:     },
244: 
245:     async searchByImage(input) {
246:       const startedAt = now();
247:       const envelope = await postWithAdmissionGuard(apiKey, ENDPOINT_IMAGE_SEARCH, {
248:         // الموثّق: imageUrl | imageBase64 | imageId بالتناوب — يُرسل المتاح حصراً.
249:         ...(input.imageBase64 ? { imageBase64: input.imageBase64 } : {}),
250:         ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
251:         page: input.page ?? 1,
252:         pageSize: Math.min(Math.max(input.pageSize ?? 20, 1), 50), // الموثّق: ≤50
253:       }, AbortSignal.timeout(nexscopeTimeoutMs()));
254:       return mapSearch(pickProductList(envelope.data), 'skills/1688-search-by-image', startedAt, {
255:         pageIndex: input.page ?? 1,
256:         pageSize: Math.min(Math.max(input.pageSize ?? 20, 1), 50),
257:         hasMore: null,
258:       }, null);
259:     },
260: 
261:     async getDetail(input) {
262:       const body: Record<string, unknown> = {
263:         // الموثّق: نصّي لحفظ المعرّفات الطويلة حرفياً.
264:         offerId: String(input.offerId),
265:         ...(input.currency ? { currency: input.currency.toUpperCase().slice(0, 3) } : {}),
266:       };
267:       const envelope = await postWithAdmissionGuard(apiKey, ENDPOINT_DETAIL, body, AbortSignal.timeout(nexscopeTimeoutMs()));
268:       return (typeof envelope.data === 'object' && envelope.data !== null ? envelope.data : {}) as Record<string, unknown>;
269:     },
270:   };
271:   return provider;
272: }
```


<a id="s15"></a>
## S15 — `apps/mobile/src/features/zsourcing/sourcingCart.ts`

SHA256 `44bbf011fbb1010547ebad737f027334da4bab15152e2c3e1242ac87bd01ed67` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/apps/mobile/src/features/zsourcing/sourcingCart.ts)

```text
1: /**
2:  * Z Sourcing — سلة التوريد (أمر المالك §7): **سلّة مستقلة** لا تخلط بسلة
3:  * Shopping Direct المرتبطة بـAYWEBS. كل سطر يحتفظ بحقول الأمر كاملة.
4:  *
5:  * التخزين محلي (جهاز) في هذه المرحلة: التخزين الخادمي للطلبات يحتاج جدولاً
6:  * جديداً — قرار مالك بقاعدة 11 (لا تغيير بنية قاعدة البيانات دون مراجعة).
7:  * حالة الطلب: DRAFT ثم PENDING_REVIEW — وليس شراء نهائياً ولا قبولاً من المورّد.
8:  */
9: import AsyncStorage from '@react-native-async-storage/async-storage';
10: 
11: export const ZSOURCING_CART_KEY = 'zayrovi.zsourcing.cart';
12: export const ZSOURCING_REQUESTS_KEY = 'zayrovi.zsourcing.requests';
13: 
14: export interface ZsourcingCartLine {
15:   lineId: string;
16:   offerId: string;
17:   title: string;
18:   imageUrl: string | null;
19:   productUrl: string | null;
20:   supplier: string | null;
21:   /** الاختيار المعروض كما هو — بلا إعادة صياغة. */
22:   variantLabel: string;
23:   color: string | null;
24:   size: string | null;
25:   quantity: number;
26:   moq: number | null;
27:   unitPriceCny: number | null;
28:   lineTotalCny: number | null;
29:   currency: 'CNY';
30:   addedAt: number;
31:   /** إعادة التحقق قبل الطلب (الأمر §7) — الخادم يقرّر، الجهاز يعرض. */
32:   verification: 'PENDING' | 'FRESH' | 'STALE' | 'UNAVAILABLE';
33:   verificationNote: string;
34:   lastVerifiedAt: number | null;
35: }
36: 
37: export interface ZsourcingRequest {
38:   requestId: string;
39:   status: 'DRAFT' | 'PENDING_REVIEW';
40:   lines: ZsourcingCartLine[];
41:   note: string;
42:   createdAt: number;
43:   updatedAt: number;
44: }
45: 
46: const isRecord = (value: unknown): value is Record<string, unknown> =>
47:   typeof value === 'object' && value !== null && !Array.isArray(value);
48: 
49: function sanitizeLine(value: unknown): ZsourcingCartLine | null {
50:   if (!isRecord(value)) return null;
51:   const record = value as Record<string, unknown>;
52:   const lineId = typeof record.lineId === 'string' ? record.lineId : '';
```

```text
100: }
101: 
102: export function newLineId(): string {
103:   return `zs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
104: }
105: 
106: export interface ZsourcingAddLine {
107:   offerId: string;
108:   title: string;
109:   imageUrl: string | null;
110:   productUrl: string | null;
111:   supplier: string | null;
112:   variantLabel: string;
113:   color: string | null;
114:   size: string | null;
115:   quantity: number;
116:   moq: number | null;
117:   unitPriceCny: number | null;
118: }
```

```text
210:       lines,
211:       note: typeof record.note === 'string' ? record.note : '',
212:       createdAt: typeof record.createdAt === 'number' ? record.createdAt : 0,
213:       updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : 0,
214:     };
215:   }).filter((request): request is ZsourcingRequest => request !== null);
216: }
217: 
218: /** إنشاء الطلب: خروج من السلة إلى DRAFT — ليس شراء ولا قبول مورّد (الأمر §7). */
219: export async function createZsourcingRequest(note = ''): Promise<{ requests: ZsourcingRequest[]; request: ZsourcingRequest | null }> {
220:   const lines = await readZsourcingCart();
221:   if (lines.length === 0) return { requests: await readZsourcingRequests(), request: null };
222:   const request: ZsourcingRequest = {
223:     requestId: newLineId(),
224:     status: 'DRAFT',
225:     lines,
226:     note,
227:     createdAt: Date.now(),
228:     updatedAt: Date.now(),
229:   };
230:   const requests = [...await readZsourcingRequests(), request];
231:   await writeJson(ZSOURCING_REQUESTS_KEY, requests);
232:   await clearZsourcingCart();
233:   return { requests, request };
234: }
235: 
236: export async function markZsourcingRequestPendingReview(requestId: string): Promise<ZsourcingRequest[]> {
237:   const requests = await readZsourcingRequests();
238:   const next = requests.map((request) => request.requestId === requestId
239:     ? { ...request, status: 'PENDING_REVIEW' as const, updatedAt: Date.now() }
240:     : request);
241:   await writeJson(ZSOURCING_REQUESTS_KEY, next);
242:   return next;
243: }
```


<a id="s16"></a>
## S16 — `src/sbase/routes.ts`

SHA256 `e5ff65c8f7c1f81dfff439a7b1efcfef30fc11657096bb4416ad977cb19442e1` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/sbase/routes.ts)

```text
269:       console.warn('[SBase] variant contract failed', error instanceof Error ? error.message : error);
270:     }
271:   };
272: 
273:   const estimateDetail = (detail: SbaseDetail): SbasePriceEstimate | null => estimateSbasePrice(
274:     options.getPricingRules?.() ?? null,
275:     {
276:       amount: detail.amount, currency: detail.currency, title: detail.title ?? '', includeLocalDelivery: true,
277:       // وزن الحزمة المعلن من المصدر يغذّي الشحن — غايب ⇒ وزن التصنيف، بلا اختراع.
278:       ...(detail.weightKg ? { weightKg: detail.weightKg } : {}),
279:     },
280:   );
281:   const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });
282: 
283:   router.get('/health', (_req, res) => {
284:     res.json({
285:       success: true,
286:       data: {
287:         provider: activeSbaseProvider(),
288:         configured: apifyConfigured(),
289:         image: apifyConfigured(),
290:         sources: describeSbaseSources({ configured: apifyConfigured() }).length,
291:         /** المرحلة 2 من أمر Z Sourcing: حالة عَلَم المسار القديم — الشفافية للفريق. */
292:         legacyApifyDisabled: isApifyLegacyDisabled(),
293:       },
294:     });
295:   });
296: 
297:   router.get('/sources', (_req, res) => {
298:     const configured = apifyConfigured();
299:     res.json({
300:       success: true,
301:       data: {
302:         provider: activeSbaseProvider(),
303:         configured,
304:         sources: describeSbaseSources({ configured }),
305:         image: {
306:           ...SBASE_IMAGE_SOURCE,
307:           // نقطة النهاية الفعلية للـServer actor (تقرأ APIFY_IMAGE_ACTOR وقت النداء).
308:           endpoint: apifyImageEndpoint(),
309:           configured,
310:           /** كل متجر صورة بثمنه المنشور — الشاشة تعرضه بصدق. */
311:           stores: SBASE_IMAGE_SOURCES.map((source) => ({
312:             id: source.id,
313:             label: source.label,
314:             vendor: source.vendor,
315:             actor: source.actor,
316:             costUsd: source.costUsd,
317:           })),
318:         },
319:       },
320:     });
321:   });
322: 
323:   router.post('/search', async (req, res) => {
324:     const body = (req.body ?? {}) as Record<string, unknown>;
325:     const validated = validateSbaseQuery(body.q);
326:     if ('error' in validated) {
327:       return res.status(400).json({ success: false, code: 'INVALID_QUERY', error: validated.error });
328:     }
329:     const query = validated.query;
330: 
```

```text
388:   router.post('/item', async (req, res) => {
389:     const body = (req.body ?? {}) as Record<string, unknown>;
390:     // المرحلة 2 من أمر Z Sourcing: العَلَم يقفل المسار القديم قبل أي قراءة/استهلاك.
391:     if (isApifyLegacyDisabled()) {
392:       return res.status(503).json({
393:         success: false,
394:         code: 'SBASE_APIFY_DISABLED',
395:         error: 'مسار Apify القديم معطّل بأمر المالك — Z Sourcing (Nexscope) هو المسار النشط. ضع SBASE_APIFY_ENABLED في env للرجوع الطارئ فقط.',
396:       });
397:     }
398:     const sourceId = typeof body.source === 'string' ? body.source.trim() : '';
399:     const source = findSbaseSource(sourceId);
400:     if (!source) {
401:       return res.status(404).json({ success: false, code: 'UNKNOWN_SOURCE', error: 'مصدر غير معروف.' });
402:     }
403:     const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : null;
404:     const title = typeof body.title === 'string' ? body.title.trim().slice(0, 200) : '';
405:     const url = typeof body.url === 'string' ? body.url.trim().slice(0, 500) : null;
406:     if (!id && !url) {
407:       return res.status(400).json({ success: false, code: 'ITEM_ID_REQUIRED', error: 'هذا المتجر يحتاج معرّف المنتج (item ID) ولا رابطاً صالحاً.' });
408:     }
409:     if (!id && !title && !url) {
410:       return res.status(400).json({ success: false, code: 'ITEM_INPUT_REQUIRED', error: 'معرّف المنتج، عنوانو، ولا رابطو مطلوب.' });
```


<a id="s17"></a>
## S17 — `src/sbase/budget.ts`

SHA256 `0905ea514c6337df50e018d766304ef40fcd8491eaf3974e67a446c332b50b0a` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/sbase/budget.ts)

```text
1: /**
2:  * S Base — حارس الميزانية اليومية لمزوّد Apify (P1-A(a) — D22 v1.1، اعتماد المالك 28/11/2026).
3:  *
4:  * لماذا محفوظ لا ذاكري (ملاحظة المالك): عدّاد الذاكرة يموت مع restart فيتجاوز
5:  * السقف بلا وعي. السجل اليومي في جدول `settings` القائم (صفر migrations) بنمط
6:  * **check-and-reserve**: transaction واحدة تحجز تقدير النداء قبل الصرف —
7:  * تصفيرها الوحيد مفتاح التاريخ (يوم UTC جديد)، ولا مسار آخر يصفّرها.
8:  *
9:  * الحدود المعلنة (D22 §4):
10:  *  • الأرقام تقديرات معلنة (`APIFY_*_COST_USD` — ثوابت apify.ts نفسها) لا
11:  *    فوترة رسمية: الحارس حماية عملية ضد الاستهلاك غير المتحكّم فيه، لا محاسبة
12:  *    مالية دقيقة.
13:  *  • تعدد instances غير مدعوم في topology القائمة (التطبيق كله أحادي الكاتب على
14:  *    SQLite واحد)؛ عند دخول التوسع الأفقي ينتقل الحارس لنقطة تنسيق مشتركة —
15:  *    شرط مسجّل في بوّة P2 (D20 §9).
16:  *  • سطر settings تالف ⇒ يوم جديد نظيف (الاستمرارية أولاً — لا جمود كامل بسبب
17:  *    سطر فاسد)، والفشل نفسه لا يتخفّى: التحفّظ يصعد كأنه يوم جديد.
18:  *
19:  * بلا `SBASE_DAILY_BUDGET_USD` (أو قيمة ≤ 0): لا حارس يُحقن — السلوك مطابق
20:  * لما قبل التنفيذ حرفياً (نمط البوّة الصامتة القائم في `brightDataConfig`).
21:  */
22: import { randomUUID } from 'node:crypto';
23: import { APIFY_DETAIL_COST_USD, APIFY_IMAGE_COST_USD, APIFY_SEARCH_COST_USD } from './apify';
24: import { SbaseError } from './errors';
25: 
26: export type SbaseBudgetKind = 'search' | 'detail' | 'image';
```

```text
45: 
46: export interface SbaseBudgetGuard {
47:   /** يحجز تقدير نداء مدفوع واحد قبل تشغيله، ويرمي `SOURCE_BUDGET_EXCEEDED` (503) عند تجاوز السقف. */
48:   (kind: SbaseBudgetKind): void;
49:   /** قراءة الحالة الحالية بلا حجز (تشخيص/اختبارات). */
50:   snapshot(): SbaseBudgetState;
51: }
52: 
53: const SELECT_SQL = 'SELECT setting_value FROM settings WHERE setting_key = ?';
54: const UPSERT_SQL = `INSERT INTO settings
55:   (id, category, setting_key, setting_value, value_type, label, updated_at, updated_by)
56:   VALUES (?, 'GENERAL', ?, ?, 'JSON', 'سقف الإنفاق اليومي التقديري لمزوّد Apify — S BASE (ZPIC P1-A)', ?, 'system:zpic-budget')
57:   ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = excluded.updated_at`;
58: 
59: function freshState(date: string): SbaseBudgetState {
60:   return { date, search: 0, detail: 0, image: 0 };
61: }
62: 
63: /** أي حقل مفقود/غير رقم ⇒ صفر، وأي تاريخ غير اليوم ⇒ يوم جديد نظيف. */
64: function normalizeState(raw: unknown, date: string): SbaseBudgetState {
65:   const candidate = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<SbaseBudgetState>;
66:   const read = (value: unknown): number => (Number.isFinite(Number(value)) ? Number(value) : 0);
67:   if (candidate.date !== date) return freshState(date);
68:   return { date, search: read(candidate.search), detail: read(candidate.detail), image: read(candidate.image) };
69: }
70: 
71: export function createSbaseBudgetGuard(
72:   db: SbaseBudgetLedgerDb,
73:   opts: { capUsd: number; now?: () => Date },
74: ): SbaseBudgetGuard {
75:   const capUsd = opts.capUsd;
76:   const now = opts.now ?? (() => new Date());
77: 
78:   const reserve = (kind: SbaseBudgetKind): void => {
79:     const today = now().toISOString().slice(0, 10);
80:     const decision = db.transaction(() => {
81:       const row = db.get(SELECT_SQL, SBASE_BUDGET_SETTING_KEY) as { setting_value: string } | undefined;
82:       let state = freshState(today);
83:       if (typeof row?.setting_value === 'string') {
84:         try { state = normalizeState(JSON.parse(row.setting_value), today); } catch { state = freshState(today); }
85:       }
86:       const next = Number((state[kind] + SBASE_BUDGET_COST_USD[kind]).toFixed(5));
87:       if (next > capUsd + 1e-9) return { allowed: false as const };
88:       state[kind] = next;
89:       db.run(UPSERT_SQL, randomUUID(), SBASE_BUDGET_SETTING_KEY, JSON.stringify(state), now().toISOString());
90:       return { allowed: true as const };
91:     });
92:     if (!decision.allowed) {
93:       throw new SbaseError(
94:         'SOURCE_BUDGET_EXCEEDED',
95:         `سقف الإنفاق اليومي التقديري لمزوّد Apify بلغ حدّه (${capUsd}$) — النوع: ${kind}. جرّب غداً أو ارفع السقف من إعدادات الخادم.`,
96:         503,
97:       );
98:     }
99:   };
100: 
101:   const guard = reserve as SbaseBudgetGuard;
102:   guard.snapshot = (): SbaseBudgetState => {
103:     const today = now().toISOString().slice(0, 10);
104:     const row = db.get(SELECT_SQL, SBASE_BUDGET_SETTING_KEY) as { setting_value: string } | undefined;
105:     if (typeof row?.setting_value !== 'string') return freshState(today);
106:     try { return normalizeState(JSON.parse(row.setting_value), today); } catch { return freshState(today); }
107:   };
108:   return guard;
109: }
110: 
111: /**
112:  * قراءة السقف من env — غائب / غير رقم / ≤ 0 ⇒ null: الحارس معطّل تماماً
113:  * (سقف 0 عبر env = تعطيل مقصود، لا حظر شامل؛ الحظر الفوري بcap=0 متاح
114:  * في الاختبارات عبر حقن مباشر).
115:  */
116: export function readSbaseBudgetCapUsd(raw: string | undefined): number | null {
117:   if (typeof raw !== 'string' || raw.trim() === '') return null;
118:   const value = Number(raw.trim());
```


<a id="s18"></a>
## S18 — `src/ai-core/core.ts`

SHA256 `7cdda01c0b155261945c16c651c71dcef01bdeb948802b600ba81113ba427196` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/ai-core/core.ts)

```text
1: import type {
2:   AiProviderRegistrySnapshot,
3:   AiRealtimeProviderAdapter,
4:   AiResponsesProviderAdapter,
5:   AiWorkload,
6: } from './contracts';
7: import { AnthropicAdapter } from './adapters/anthropic/AnthropicAdapter';
8: import { LegacyVoiceAdapter } from './adapters/legacy/LegacyVoiceAdapter';
9: import { OpenAIRealtimeAdapter } from './adapters/openai/OpenAIRealtimeAdapter';
10: import { OpenAIResponsesAdapter } from './adapters/openai/OpenAIResponsesAdapter';
11: import { AiProviderCircuitBreaker, PolicyResponsesAdapter } from './policy';
12: 
13: export interface AiCapabilityReadiness {
14:   capability: AiWorkload;
15:   configured: boolean;
16:   state: 'READY' | 'NOT_CONFIGURED' | 'PAUSED_RATE_LIMIT' | 'PAUSED_FAILURES';
17:   circuitOpen: boolean;
18:   retryAllowed: boolean;
19:   retryAt: string | null;
20: }
21: 
22: /**
23:  * ZAYROVI owns routing. Phase 1 intentionally keeps the production-compatible
24:  * adapter active so contract extraction is behavior-preserving. Environment
25:  * variables cannot silently promote the candidate before reviewed gates.
26:  */
27: export class ZayroviAiCore {
28:   private readonly activeResponsesAdapter: AiResponsesProviderAdapter;
29:   private readonly candidateResponsesAdapter: AiResponsesProviderAdapter;
30:   private readonly candidateRealtimeAdapter: AiRealtimeProviderAdapter;
31:   private readonly legacyRealtimeAdapter: AiRealtimeProviderAdapter;
32:   readonly circuitBreaker: AiProviderCircuitBreaker;
33: 
34:   constructor(adapters: {
35:     activeResponses?: AiResponsesProviderAdapter;
36:     candidateResponses?: AiResponsesProviderAdapter;
37:     candidateRealtime?: AiRealtimeProviderAdapter;
38:     legacyRealtime?: AiRealtimeProviderAdapter;
39:   } = {}) {
40:     this.circuitBreaker = new AiProviderCircuitBreaker();
41:     this.activeResponsesAdapter = new PolicyResponsesAdapter(
42:       adapters.activeResponses || new AnthropicAdapter(),
43:       this.circuitBreaker,
44:     );
45:     this.candidateResponsesAdapter = new PolicyResponsesAdapter(
46:       adapters.candidateResponses || new OpenAIResponsesAdapter(),
47:       this.circuitBreaker,
48:     );
49:     this.candidateRealtimeAdapter = adapters.candidateRealtime || new OpenAIRealtimeAdapter();
50:     this.legacyRealtimeAdapter = adapters.legacyRealtime || new LegacyVoiceAdapter();
51:   }
52: 
53:   /** Current production-compatible route for Phase 1. */
54:   responses(): AiResponsesProviderAdapter {
55:     return this.activeResponsesAdapter;
56:   }
57: 
58:   /**
59:    * Provider-neutral readiness contract. Provider identity and breaker internals
60:    * stay inside AI Core and never cross into Business Core or Administration UI.
61:    */
62:   responsesReadiness(
63:     capability: AiWorkload,
64:     adapter: AiResponsesProviderAdapter = this.activeResponsesAdapter,
65:   ): AiCapabilityReadiness {
66:     const configured = adapter.isConfigured();
67:     const circuit = this.circuitBreaker.snapshot(adapter.id, capability);
68:     const state = !configured ? 'NOT_CONFIGURED'
69:       : circuit.open && circuit.reason === 'rate-limit' ? 'PAUSED_RATE_LIMIT'
70:         : circuit.open ? 'PAUSED_FAILURES' : 'READY';
71:     return {
72:       capability,
73:       configured,
74:       state,
75:       circuitOpen: circuit.open,
76:       retryAllowed: configured && !circuit.open,
77:       retryAt: circuit.retryAt || null,
78:     };
79:   }
80: 
81:   /** Candidate adapter available to gates/tests; never routed to active traffic. */
82:   targetResponses(): AiResponsesProviderAdapter {
83:     return this.candidateResponsesAdapter;
84:   }
85: 
86:   /** Candidate Voice adapter; session creation remains disabled until a later phase. */
87:   targetRealtime(): AiRealtimeProviderAdapter {
88:     return this.candidateRealtimeAdapter;
89:   }
90: 
91:   /** Provider-neutral status for the frozen legacy Voice transport. */
92:   legacyVoiceReadiness(): { available: boolean; input: boolean; output: boolean } {
93:     const sharedFallback = Boolean(process.env.OPENAI_API_KEY?.trim());
94:     const input = Boolean(process.env.GROQ_API_KEY?.trim()) || sharedFallback;
95:     const output = Boolean(
96:       process.env.GEMINI_API_KEY?.trim()
97:       || process.env.GOOGLE_API_KEY?.trim(),
98:     ) || sharedFallback;
99:     return { available: input || output, input, output };
100:   }
101: 
102:   registrySnapshot(): AiProviderRegistrySnapshot {
103:     return {
104:       phase: 'contract-extraction',
105:       activeResponses: this.responses().id,
106:       targetResponses: this.targetResponses().id,
107:       targetRealtime: this.targetRealtime().id,
108:       legacyRealtime: this.legacyRealtimeAdapter.id,
109:       entries: [
110:         { id: this.activeResponsesAdapter.id, kind: 'responses', role: this.activeResponsesAdapter.targetRole, configured: this.activeResponsesAdapter.isConfigured(), active: true },
111:         { id: this.candidateResponsesAdapter.id, kind: 'responses', role: this.candidateResponsesAdapter.targetRole, configured: this.candidateResponsesAdapter.isConfigured(), active: false },
112:         { id: this.candidateRealtimeAdapter.id, kind: 'realtime', role: this.candidateRealtimeAdapter.targetRole, configured: this.candidateRealtimeAdapter.isConfigured(), active: false },
113:         { id: this.legacyRealtimeAdapter.id, kind: 'realtime', role: this.legacyRealtimeAdapter.targetRole, configured: this.legacyRealtimeAdapter.isConfigured(), active: true },
114:       ],
115:     };
116:   }
117: }
118: 
119: let singleton: ZayroviAiCore | null = null;
120: 
121: export function getZayroviAiCore(): ZayroviAiCore {
122:   if (!singleton) singleton = new ZayroviAiCore();
123:   return singleton;
124: }
125: 
126: /** Test-only dependency reset; production code should use the singleton. */
127: export function resetZayroviAiCoreForTests(): void {
128:   singleton = null;
129: }
```


<a id="s19"></a>
## S19 — `src/ai-core/policy.ts`

SHA256 `59f082cfe2b3f29cbe8c52426b00f047ace0c047226599a0fc269bf3e890de8d` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/ai-core/policy.ts)

```text
18:   capability: AiWorkload;
19:   open: boolean;
20:   consecutiveFailures: number;
21:   reason: 'rate-limit' | 'failures' | null;
22:   retryAt?: string;
23: }
24: 
25: /**
26:  * ZAYROVI-owned, capability-isolated circuit breaker. State is keyed by the
27:  * provider AND canonical ZAYROVI workload: quota or transient failures in one
28:  * capability cannot disable unrelated capabilities on the same provider.
29:  * A 429 opens its scoped circuit immediately and is never retried here.
30:  */
31: export class AiProviderCircuitBreaker {
32:   private readonly states = new Map<string, CircuitState>();
33: 
34:   constructor(
35:     private readonly rateLimitCooldownMs = 60_000,
36:     private readonly failureCooldownMs = 30_000,
37:     private readonly failureThreshold = 3,
38:   ) {}
39: 
40:   private key(provider: string, capability: AiWorkload): string {
41:     // JSON encoding avoids delimiter collisions in provider/workload names.
42:     return JSON.stringify([provider, capability]);
43:   }
44: 
45:   private state(provider: string, capability: AiWorkload): CircuitState {
46:     const key = this.key(provider, capability);
47:     const existing = this.states.get(key);
48:     if (existing) return existing;
49:     const created: CircuitState = { consecutiveFailures: 0, openUntil: 0, reason: null };
50:     this.states.set(key, created);
51:     return created;
52:   }
53: 
54:   beforeRequest(provider: string, capability: AiWorkload): void {
55:     const state = this.state(provider, capability);
56:     if (state.openUntil <= Date.now()) {
57:       if (state.openUntil) {
58:         state.openUntil = 0;
59:         state.reason = null;
60:         state.consecutiveFailures = 0;
61:       }
62:       return;
63:     }
64:     throw new AiProviderError('PROVIDER_CIRCUIT_OPEN', provider, 'AI provider circuit is temporarily open.', {
65:       status: state.reason === 'rate-limit' ? 429 : 503,
66:       retryable: true,
67:       retryAt: new Date(state.openUntil).toISOString(),
68:     });
69:   }
70: 
71:   recordSuccess(provider: string, capability: AiWorkload): void {
72:     const state = this.state(provider, capability);
73:     state.consecutiveFailures = 0;
74:     if (state.openUntil <= Date.now()) {
75:       state.openUntil = 0;
76:       state.reason = null;
77:     }
78:   }
79: 
80:   recordFailure(provider: string, capability: AiWorkload, error: unknown): void {
81:     if (!(error instanceof AiProviderError)) return;
82:     const state = this.state(provider, capability);
83:     if (error.code === 'PROVIDER_RATE_LIMITED' || error.status === 429) {
84:       const retryAt = Date.parse(error.retryAt || '');
85:       state.openUntil = Number.isFinite(retryAt) && retryAt > Date.now()
86:         ? retryAt
87:         : Date.now() + this.rateLimitCooldownMs;
88:       state.reason = 'rate-limit';
89:       state.consecutiveFailures = 0;
90:       return;
91:     }
92:     if (!error.retryable) {
93:       state.consecutiveFailures = 0;
94:       return;
95:     }
96:     state.consecutiveFailures += 1;
97:     if (state.consecutiveFailures >= this.failureThreshold) {
98:       state.openUntil = Date.now() + this.failureCooldownMs;
99:       state.reason = 'failures';
100:     }
101:   }
102: 
103:   snapshot(provider: string, capability: AiWorkload): AiCircuitSnapshot {
104:     const state = this.state(provider, capability);
105:     const open = state.openUntil > Date.now();
106:     return {
107:       provider,
108:       capability,
109:       open,
110:       consecutiveFailures: state.consecutiveFailures,
111:       reason: open ? state.reason : null,
112:       ...(open ? { retryAt: new Date(state.openUntil).toISOString() } : {}),
113:     };
114:   }
115: 
```


<a id="s20"></a>
## S20 — `src/ai-core/adapters/openai/OpenAIRealtimeAdapter.ts`

SHA256 `63e85f2fc1bb73e845228412808e516a77e9ffdf1d40d523bcd8faab9e03fc87` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/ai-core/adapters/openai/OpenAIRealtimeAdapter.ts)

```text
1: import type {
2:   AiRealtimeProviderAdapter,
3:   AiRealtimeSessionLease,
4:   AiRealtimeSessionRequest,
5: } from '../../contracts';
6: import { AiProviderError } from '../../errors';
7: 
8: /**
9:  * Phase 1 registration boundary only. The WebRTC/session implementation is
10:  * deliberately deferred to the approved Voice rebuild phase; legacy Voice is
11:  * not patched from this adapter.
12:  */
13: export class OpenAIRealtimeAdapter implements AiRealtimeProviderAdapter {
14:   readonly id = 'openai-realtime';
15:   readonly kind = 'realtime' as const;
16:   readonly targetRole = 'primary' as const;
17: 
18:   isConfigured(): boolean {
19:     return Boolean(process.env.OPENAI_API_KEY?.trim());
20:   }
21: 
22:   async createSession(_request: AiRealtimeSessionRequest): Promise<AiRealtimeSessionLease> {
23:     throw new AiProviderError(
24:       'PROVIDER_NOT_ACTIVE',
25:       this.id,
26:       'OpenAI Realtime is registered but not active during contract extraction.',
27:       { retryable: false },
28:     );
29:   }
30: }
```


<a id="s21"></a>
## S21 — `src/assistant/toolGateway.ts`

SHA256 `5a061364b93fd763c7a0f651d7390c045dfe64792d30c0d2c851c873ec957a03` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/assistant/toolGateway.ts)

```text
1: import { createHash, randomUUID } from 'node:crypto';
2: import type {
3:   AiToolDefinition,
4:   AiToolGateway,
5:   CanonicalToolAudit,
6:   CanonicalToolCall,
7: } from '../ai-core/contracts';
8: import {
9:   ASSISTANT_SYNCHRONOUS_WRITE_TOOLS,
10:   ASSISTANT_TOOLS,
11:   executeAssistantToolDomain,
12:   executeAssistantWriteToolDomain,
13:   type AssistantToolContext,
14:   type AssistantToolExecution,
15:   type AssistantToolName,
16: } from './tools';
17: 
18: export type AssistantToolEffect = 'read' | 'compute' | 'external-read' | 'write';
19: 
20: export interface AssistantToolSecurityPolicy {
21:   effect: AssistantToolEffect;
22:   authorization: 'public-session' | 'domain-ownership' | 'customer-or-validated-contact';
23:   approval: 'not-required' | 'required';
24:   idempotency: 'not-required' | 'required';
25:   allowedExecutionLanes: readonly ['active'];
26: }
27: 
28: /** Every model-visible tool is explicitly classified. Missing entries fail closed. */
29: export const ASSISTANT_TOOL_SECURITY_POLICIES: Readonly<Record<AssistantToolName, AssistantToolSecurityPolicy>> = {
30:   get_order_status: {
31:     effect: 'read', authorization: 'domain-ownership', approval: 'not-required',
32:     idempotency: 'not-required', allowedExecutionLanes: ['active'],
33:   },
34:   calculate_price: {
35:     effect: 'compute', authorization: 'public-session', approval: 'not-required',
36:     idempotency: 'not-required', allowedExecutionLanes: ['active'],
37:   },
38:   search_products: {
39:     effect: 'external-read', authorization: 'public-session', approval: 'not-required',
40:     idempotency: 'not-required', allowedExecutionLanes: ['active'],
41:   },
42:   lens_search: {
43:     effect: 'external-read', authorization: 'public-session', approval: 'not-required',
44:     idempotency: 'not-required', allowedExecutionLanes: ['active'],
45:   },
46:   identify_product: {
47:     effect: 'external-read', authorization: 'public-session', approval: 'not-required',
48:     idempotency: 'not-required', allowedExecutionLanes: ['active'],
49:   },
50:   match_product: {
51:     effect: 'external-read', authorization: 'public-session', approval: 'not-required',
52:     idempotency: 'not-required', allowedExecutionLanes: ['active'],
53:   },
54:   detect_products: {
55:     effect: 'external-read', authorization: 'public-session', approval: 'not-required',
56:     idempotency: 'not-required', allowedExecutionLanes: ['active'],
57:   },
58:   decode_product_code: {
59:     effect: 'external-read', authorization: 'public-session', approval: 'not-required',
60:     idempotency: 'not-required', allowedExecutionLanes: ['active'],
61:   },
62:   extract_product_from_url: {
63:     effect: 'external-read', authorization: 'public-session', approval: 'not-required',
64:     idempotency: 'not-required', allowedExecutionLanes: ['active'],
65:   },
66:   search_similar_products: {
67:     effect: 'external-read', authorization: 'public-session', approval: 'not-required',
68:     idempotency: 'not-required', allowedExecutionLanes: ['active'],
69:   },
70:   escalate_to_human: {
71:     effect: 'write', authorization: 'customer-or-validated-contact', approval: 'not-required',
72:     idempotency: 'required', allowedExecutionLanes: ['active'],
73:   },
74: };
75: 
76: interface SecurityState {
77:   canonicalCallId: string;
78:   effect: AssistantToolEffect | 'unknown';
79:   authenticated: boolean;
80:   authorized: boolean;
81:   schemaValid: boolean;
82:   approval: CanonicalToolAudit['approval'];
83:   idempotencyKey?: string;
84: }
85: 
86: const definitionsByName = new Map<string, (typeof ASSISTANT_TOOLS)[number]>(
87:   ASSISTANT_TOOLS.map((definition) => [definition.name, definition]),
88: );
89: 
90: function hash(value: string): string {
91:   return createHash('sha256').update(value).digest('hex');
92: }
93: 
94: function bounded(value: unknown, maximum = 180): string {
95:   return String(value || '').slice(0, maximum);
96: }
97: 
98: function validId(value: unknown, minimum = 1, maximum = 180): boolean {
99:   const text = String(value || '');
100:   return text.length >= minimum && text.length <= maximum && /^[A-Za-z0-9._:@+-]+$/.test(text);
101: }
102: 
103: function canonicalCallId(call: CanonicalToolCall, context: AssistantToolContext): string {
104:   const material = [
105:     bounded(context.conversationId),
```

```text
165:     if (Array.isArray(rule.enum) && !rule.enum.includes(item)) return false;
166:   }
167:   return true;
168: }
169: 
170: function approvalStatus(
171:   policy: AssistantToolSecurityPolicy | undefined,
172:   context: AssistantToolContext,
173:   callId: string,
174:   toolName: string,
175: ): CanonicalToolAudit['approval'] {
176:   if (!policy) return 'denied';
177:   if (policy.approval === 'not-required') return 'not-required';
178:   const approval = context.toolApproval;
179:   if (!approval) return 'required';
180:   const valid = approval.toolName === toolName
181:     && approval.canonicalCallId === callId
182:     && validId(approval.approvalId, 8, 180)
183:     && validId(approval.approvedBy, 1, 180)
184:     && Number.isFinite(Date.parse(approval.expiresAt))
185:     && Date.parse(approval.expiresAt) > Date.now();
186:   return valid ? 'approved' : 'denied';
187: }
188: 
189: function safeAuditToolName(value: unknown): string {
190:   const toolName = bounded(value, 120);
191:   return /^[A-Za-z0-9_.:-]{1,120}$/.test(toolName)
192:     ? toolName
193:     : `invalid_${hash(toolName).slice(0, 24)}`;
194: }
195: 
196: function writeAudit(
197:   context: AssistantToolContext,
198:   call: CanonicalToolCall,
199:   state: SecurityState,
200:   outcome: CanonicalToolAudit['outcome'],
201:   errorCode = '',
202: ): string {
203:   const id = `tool_audit_${randomUUID()}`;
204:   const actor = principal(context);
205:   context.db.run(`INSERT INTO assistant_tool_audit (
206:     id,request_id,conversation_id,turn_id,canonical_call_id,proposal_call_hash,tool_name,effect,execution_lane,
207:     principal_type,principal_hash,authenticated,authorized,schema_valid,approval_status,idempotency_key,outcome,error_code,created_at
208:   ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
209:   id,
210:   validId(context.requestId) ? context.requestId : '',
211:   validId(context.conversationId) ? context.conversationId : '',
212:   validId(context.turnId) ? context.turnId : '',
213:   state.canonicalCallId,
214:   hash(bounded(call.id, 512)),
215:   safeAuditToolName(call.name),
216:   state.effect,
217:   ['active', 'shadow', 'probe'].includes(context.executionLane) ? context.executionLane : 'probe',
218:   actor.type,
219:   actor.hash,
220:   state.authenticated ? 1 : 0,
221:   state.authorized ? 1 : 0,
222:   state.schemaValid ? 1 : 0,
223:   state.approval,
224:   state.idempotencyKey || '',
225:   outcome,
```

```text
270: }
271: 
272: export function assistantToolPolicyCoverage(): {
273:   definitions: string[];
274:   policies: string[];
275:   missing: string[];
276:   extra: string[];
277: } {
278:   const definitions = ASSISTANT_TOOLS.map((tool) => tool.name).sort();
279:   const policies = Object.keys(ASSISTANT_TOOL_SECURITY_POLICIES).sort();
280:   return {
281:     definitions,
282:     policies,
283:     missing: definitions.filter((name) => !policies.includes(name)),
284:     extra: policies.filter((name) => !definitions.includes(name as AssistantToolName)),
285:   };
286: }
287: 
288: export function assistantWriteToolSecurityReadiness(): {
289:   ready: boolean;
290:   mutatingTools: string[];
291:   blockers: string[];
292: } {
293:   const coverage = assistantToolPolicyCoverage();
294:   const mutating = Object.entries(ASSISTANT_TOOL_SECURITY_POLICIES)
295:     .filter(([, policy]) => policy.effect === 'write');
296:   const blockers = [
297:     ...(coverage.missing.length ? ['UNCLASSIFIED_TOOLS'] : []),
298:     ...(coverage.extra.length ? ['ORPHAN_POLICIES'] : []),
299:     ...(!mutating.length ? ['NO_MUTATING_TOOL_CLASSIFICATION'] : []),
300:     ...(mutating.some(([, policy]) => policy.idempotency !== 'required') ? ['WRITE_IDEMPOTENCY_NOT_REQUIRED'] : []),
301:     ...(mutating.some(([, policy]) => policy.allowedExecutionLanes.length !== 1
302:       || policy.allowedExecutionLanes[0] !== 'active') ? ['NONACTIVE_WRITE_ALLOWED'] : []),
303:     ...(mutating.map(([name]) => name).sort().join(',')
304:       !== [...ASSISTANT_SYNCHRONOUS_WRITE_TOOLS].sort().join(',') ? ['WRITE_DISPATCH_MISMATCH'] : []),
305:   ];
306:   return {
307:     ready: blockers.length === 0,
308:     mutatingTools: mutating.map(([name]) => name),
309:     blockers,
310:   };
311: }
312: 
313: /**
314:  * Server-owned security boundary. A model emits a proposal only; ZAYROVI then
315:  * classifies, authenticates, authorizes, validates, checks approval and
316:  * idempotency, executes domain rules, and writes a canonical audit trail.
317:  */
318: export class AssistantToolGateway implements AiToolGateway<AssistantToolContext> {
319:   readonly definitions: readonly AiToolDefinition[] = ASSISTANT_TOOLS
320:     .filter((tool) => Boolean(ASSISTANT_TOOL_SECURITY_POLICIES[tool.name]))
321:     .map((tool) => ({
322:       name: tool.name,
323:       description: tool.description,
324:       parameters: {
325:         ...(tool.input_schema as unknown as Record<string, unknown>),
326:         additionalProperties: false,
327:       },
328:     }));
329: 
330:   async execute(call: CanonicalToolCall, context: AssistantToolContext): Promise<AssistantToolExecution> {
331:     const proposedName = String(call?.name || '');
332:     const definition = definitionsByName.get(proposedName);
333:     const policy = Object.hasOwn(ASSISTANT_TOOL_SECURITY_POLICIES, proposedName)
334:       ? ASSISTANT_TOOL_SECURITY_POLICIES[proposedName as AssistantToolName]
335:       : undefined;
336:     const actor = principal(context);
337:     const callId = canonicalCallId(call || ({} as CanonicalToolCall), context);
338:     const schemaValid = validId(call?.id, 1, 200)
339:       && validId(call?.name, 1, 120)
340:       && validateArguments(definition, call?.arguments);
341:     const contextValid = validId(context.requestId)
342:       && validId(context.conversationId)
343:       && validId(context.turnId)
344:       && ['active', 'shadow', 'probe'].includes(context.executionLane);
345:     const allowedLane = Boolean(policy?.allowedExecutionLanes.includes(context.executionLane as 'active'));
346:     const approval = approvalStatus(policy, context, callId, String(call?.name || ''));
347:     const approvalAllowed = approval === 'not-required' || approval === 'approved';
348:     const state: SecurityState = {
349:       canonicalCallId: callId,
350:       effect: policy?.effect || 'unknown',
351:       authenticated: actor.authenticated && contextValid,
352:       authorized: Boolean(policy && actor.authenticated && contextValid && allowedLane && approvalAllowed),
353:       schemaValid,
354:       approval,
355:       ...(policy?.idempotency === 'required' ? { idempotencyKey: serverIdempotencyKey(call, context) } : {}),
356:     };
357: 
358:     let denialCode = '';
359:     if (!definition || !policy) denialCode = 'TOOL_NOT_DECLARED';
360:     else if (!allowedLane) denialCode = 'TOOL_EXECUTION_LANE_DENIED';
361:     else if (!state.authenticated) denialCode = 'TOOL_AUTHENTICATION_REQUIRED';
362:     else if (!schemaValid) denialCode = 'TOOL_SCHEMA_INVALID';
363:     else if (!approvalAllowed) denialCode = 'TOOL_APPROVAL_REQUIRED';
364:     else if (policy.effect === 'write' && policy.idempotency !== 'required') denialCode = 'TOOL_IDEMPOTENCY_POLICY_REQUIRED';
365: 
366:     if (denialCode) {
367:       state.authorized = false;
368:       const auditId = writeAudit(context, call, state, 'denied', denialCode);
369:       return deniedExecution(context, state, 'denied', auditId, denialCode);
370:     }
371: 
372:     // This pre-execution audit is fail-closed: if it cannot be persisted, the
373:     // domain function (and therefore any write) is never invoked.
374:     writeAudit(context, call, state, 'authorized');
375: 
376:     if (policy.effect === 'write') {
377:       const idempotencyKey = state.idempotencyKey!;
378:       const now = new Date().toISOString();
379:       const reservation = context.db.run(`INSERT OR IGNORE INTO assistant_tool_idempotency
380:         (idempotency_key,canonical_call_id,conversation_id,turn_id,tool_name,status,result_json,created_at,updated_at)
381:         VALUES (?,?,?,?,?,'pending','',?,?)`,
382:       idempotencyKey, callId, context.conversationId, context.turnId, call.name, now, now);
383:       if (reservation.changes === 0) {
384:         const existing = context.db.get<any>(
385:           'SELECT status,result_json FROM assistant_tool_idempotency WHERE idempotency_key=?',
```


<a id="s22"></a>
## S22 — `src/assistant/service.ts`

SHA256 `cf2c1121f57e99a19c36f92e89d99e396758b5f2f1e80539169bd4ad8d8d9774` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/assistant/service.ts)

```text
1: import { randomUUID } from 'node:crypto';
2: import type { QatafoDatabase } from '../db/database';
3: import type { CustomerIdentity } from '../customer/auth';
4: import type { SmartLinkScraper } from '../scraper/scraper';
5: import {
6:   type AssistantConversationLine,
7:   type AssistantToolContext,
8:   type AssistantToolName,
9: } from './tools';
10: import type { AiMessage, AiModelClass, AiOutputBlock } from '../ai-core/contracts';
11: import { getZayroviAiCore } from '../ai-core/core';
12: import { getAssistantToolGateway } from './toolGateway';
13: import { classifyPriceError, detectPriceCorrection, ownerHashOf, recordLensEvaluation, recordLearningEvent } from './learning';
14: 
15: export type AssistantMotionState = 'thinking' | 'analyzing' | 'reasoning' | 'creating';
16: export type AssistantStreamEvent =
17:   | { type: 'state'; state: AssistantMotionState }
18:   | { type: 'delta'; text: string }
19:   | { type: 'tool'; name: string; data: Record<string, any> }
20:   | { type: 'done'; model: string }
```

```text
320: ): Promise<void> {
321:   const messages = input.messages
322:     .filter((message) => message && ['user', 'assistant'].includes(message.role))
323:     .slice(-30)
324:     .map((message) => ({
325:       role: message.role,
326:       text: cleanText(message.text),
327:       attachments: message.role === 'user' ? message.attachments?.slice(0, 2) : undefined,
328:     } as AssistantConversationLine))
329:     .filter((message) => Boolean(message.text || message.attachments?.length));
330:   if (!messages.length || messages.at(-1)?.role !== 'user') throw new Error('INVALID_ASSISTANT_MESSAGES');
331:   const provider = getZayroviAiCore().responses();
332:   const modelClass = selectAssistantModelClass(messages);
333:   const model = provider.resolveModel('assistant', modelClass);
334:   const system = buildSystemPrompt(db, input.customer, input.conversationId, cleanText(input.clientState, 6000));
335:   const apiMessages: AiMessage[] = messages.map(toAiMessage);
336:   const toolGateway = getAssistantToolGateway();
337:   const imageAttachments = messages.flatMap((message) => message.attachments || []);
338:   let clientState: Record<string, any> = {};
339:   try { clientState = JSON.parse(input.clientState || '{}') || {}; } catch { /* Keep the safe default. */ }
340:   const webSearchEnabled = clientState.webSearchEnabled !== false;
341:   const latestUser = messages.filter((message) => message.role === 'user').at(-1);
342:   const latestHasImage = Boolean(latestUser?.attachments?.length);
343:   const latestHasUrl = /https?:\/\/[^\s"'<>]+/i.test(latestUser?.text || '');
344:   const latestHasCode = /(?:barcode|code[- ]?barres?|ean|upc|qr|باركود|رمز)/i.test(latestUser?.text || '')
345:     && /\b\d{6,14}\b/.test(latestUser?.text || '');
346:   // A URL typed in the already-open order form is confirmation data, not a
347:   // request to re-extract price. All other fresh image/link/code turns force
348:   // ZAYROVIX Lens so tool use is deterministic rather than model-optional.
349:   const forceLensTool = latestHasImage || latestHasCode
350:     || (latestHasUrl && clientState.orderStage !== 'PRODUCT_CONFIGURATION');
351:   const explicitProductSearch = /\b(?:search|find|look for|cherche|chercher|recherche|trouve|trouver)\b|(?:ابحث|أبحث|فتش|دوّر|وين نلقى|نحب نشري)/i
352:     .test(latestUser?.text || '');
353:   const forcedFirstTool: AssistantToolName | undefined = forceLensTool
354:     ? 'lens_search'
355:     : explicitProductSearch ? 'search_products' : undefined;
```


<a id="s23"></a>
## S23 — `src/zayrovix/services/lensPipeline.ts`

SHA256 `5524244a7fac7571eb2819fe9359c9e70ce7b4e5d471c5ed6699b2051b975a08` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/zayrovix/services/lensPipeline.ts)

```text
1: import { createHash } from 'node:crypto';
2: import type { QatafoDatabase } from '../../db/database';
3: import type { OcrPriceReport } from './ocrPrices';
4: import type { ZayrovixScannedCode } from './codeScanner';
5: import { recognizeImage } from './lensEngine';
6: import type { ZayrovixCandidate, ZayrovixIdentification } from '../types';
7: import type { AiExecutionLane } from '../../ai-core/contracts';
8: import { AiLaneBoundResult } from '../../ai-core/execution';
9: import { getZayroviAiCore } from '../../ai-core/core';
10: import { readCanonicalLensCache, writeCanonicalLensCache } from './lensCache';
11: 
12: /**
13:  * ZAYROVI Lens pipeline — SEE → READ → UNDERSTAND → EXTRACT → VERIFY.
14:  * Orchestre Vision via AI Core + OCR (Tesseract, image entière/améliorée/segments)
15:  * + codes (ZXing) + correspondances visuelles (Google Lens), puis fusionne en
16:  * un résultat standard avec confiance et avertissements. Aucune valeur inventée.
17:  */
18: 
19: export interface LensPricing {
20:   sale_price: number | null;
21:   original_price: number | null;
22:   shipping_price: number | null;
23:   total_price: number | null;
24:   currency: string | null;
25:   discount_percent: number | null;
26: }
27: 
28: export interface LensStandardResult {
29:   image_id: string;
30:   products: Array<{ name: string; brand: string | null; category: string; price: number | null; currency: string | null }>;
31:   pricing: LensPricing;
32:   seller: string | null;
33:   url: string | null;
34:   confidence: number;
35:   verified: boolean;
36:   warnings: string[];
37:   cache_hit: boolean;
38:   identification: ZayrovixIdentification | null;
39:   visual_matches: ZayrovixCandidate[];
40:   sources: {
41:     vision: { confidence: number; identified: boolean };
42:     ocr: { text_chars: number; confidence: number; segments: number };
43:     code: { kind: string; value: string } | null;
44:     visual_matches: number;
45:   };
46: }
47: 
48: export function hashImage(image: Buffer): string {
49:   return createHash('sha256').update(image).digest('hex');
50: }
51: 
52: function close(a: number | null, b: number | null, tolerance = 0.015): boolean {
53:   if (a == null || b == null) return false;
54:   const base = Math.max(Math.abs(a), Math.abs(b), 0.01);
55:   return Math.abs(a - b) / base <= tolerance;
```

```text
165:   const visualCandidates = recognition.matches;
166:   const ocrReport = recognition.signals.report;
167:   const segmentReports = recognition.signals.segments;
168:   const wholeText = ocrReport?.text ?? '';
169:   const segmentTexts = segmentReports.map((report) => report.text);
170: 
171:   const merged = mergeVisionOcr(vision, ocrReport, segmentReports);
172: 
173:   const products = (vision?.products?.length ? vision.products : [])
174:     .map((product) => ({ ...product, price: product.price ?? (merged.pricing.sale_price ?? null) }));
175:   if (!products.length && vision && (vision.brand || vision.model)) {
176:     products.push({
177:       name: [vision.brand, vision.model].filter(Boolean).join(' ') || vision.description.slice(0, 120),
178:       brand: vision.brand,
179:       category: vision.category,
180:       price: merged.pricing.sale_price,
181:       currency: merged.pricing.currency,
182:     });
183:   }
184: 
185:   const result: LensStandardResult = {
186:     image_id: `lens_${imageHash.slice(0, 16)}`,
187:     products,
188:     pricing: merged.pricing,
189:     seller: vision?.seller ?? null,
190:     url: vision?.url ?? (code?.kind === 'url' ? code.value : null),
191:     confidence: merged.confidence,
192:     verified: merged.verified,
193:     warnings: merged.warnings,
194:     cache_hit: false,
195:     identification: vision,
196:     visual_matches: visualCandidates,
197:     sources: {
198:       vision: { confidence: vision?.confidence ?? 0, identified: Boolean(vision && vision.confidence >= 0.35) },
199:       ocr: { text_chars: wholeText.length, confidence: ocrReport?.confidence ?? 0, segments: segmentTexts.length },
200:       code: code ? { kind: code.kind, value: code.value } : null,
201:       visual_matches: visualCandidates.length,
202:     },
203:   };
204: 
205:   try {
206:     const visionModel = getZayroviAiCore().responses().resolveModel('vision', 'fast');
207:     writeCanonicalLensCache(db, {
208:       imageHash,
209:       result,
210:       model: visionModel,
211:       createdAt: new Date(started).toISOString(),
212:       lane: options.executionLane,
213:     });
214:   } catch (error: any) {
215:     console.warn('[Lens pipeline cache]', error?.message || 'write failed');
216:   }
217:   return new AiLaneBoundResult(options.executionLane, result);
218: }
```


<a id="s24"></a>
## S24 — `src/zayrovix/services/lensEngine.ts`

SHA256 `b3c79fdc5165c1248f62941aacf5d654b485b02f3969525fc984108d38101642` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/zayrovix/services/lensEngine.ts)

```text
1: /**
2:  * MOTEUR LENS — l'unique orchestration de « que voit-on sur cette image ? ».
3:  *
4:  * L'audit du 25/09/2026 a trouvé DEUX orchestrations pour la même opération :
5:  * `runLensPipeline` (utilisée par l'administration et l'assistant) et une copie
6:  * écrite à la main dans la route publique. Elles avaient déjà divergé — la copie
7:  * publique n'avait ni cache, ni OCR, ni lecture de code-barres. Deux
8:  * orchestrations pour une seule question, c'est la garantie que le client et
9:  * l'administrateur ne verront jamais tout à fait le même produit.
10:  *
11:  * Ce module est désormais le SEUL endroit qui sait dans quel ordre interroger la
12:  * vision, la recherche visuelle et les signaux de l'image. Les deux appelants
13:  * gardent ce qui leur est propre (le format de réponse, le cache en base pour le
14:  * pipeline interne) et ne dupliquent plus l'orchestration.
15:  *
16:  * Trois garanties, tenues par les tests :
17:  *  • un moteur qui tombe n'emporte pas les autres — la vision peut échouer
18:  *    pendant que la recherche visuelle a déjà trouvé des offres ;
19:  *  • chaque moteur est mesuré SÉPARÉMENT, jamais deux fois la même durée ;
20:  *  • ce qui vient du cache n'est pas rappelé, et rien de vide n'est mémorisé.
21:  */
22: import type { ZayrovixCandidate, ZayrovixIdentification } from '../types';
23: import { identifyProduct } from './ai';
24: import { serpApiVisualSearch } from './visualSearch';
25: import { lensImageKey, readLensCache, writeLensCache } from './lensRecognitionCache';
26: import { EMPTY_SIGNALS, readLensSignals, type LensSignals } from './lensSignals';
27: 
28: export interface LensRecognition {
```

```text
109: export async function recognizeImage(
110:   image: Buffer,
111:   mime: string,
112:   options: RecognizeOptions = {},
113: ): Promise<LensRecognition> {
114:   const { matchLimit = 60, withSignals = true, useCache = true, withVision = true, withMatches = true } = options;
115: 
116:   const key = lensImageKey(image);
117:   const cached = useCache
118:     ? readLensCache<ZayrovixIdentification, ZayrovixCandidate, LensSignals>(key)
119:     : { identification: null, matches: null, signals: null, hit: 'none' as const };
120: 
121:   let visionMs = 0;
122:   let matchesMs = 0;
123:   let signalsMs = 0;
124: 
125:   const [visionResult, matchesResult, signalsResult] = await Promise.allSettled([
126:     !withVision
127:       ? Promise.resolve(null)
128:       : cached.identification
129:       ? Promise.resolve(cached.identification)
130:       : timed(
131:           withDeadline(identifyProduct(image, mime), deadlineMs('VISION', 18_000), 'vision'),
132:           (ms) => { visionMs = ms; },
133:         ),
134:     !withMatches
135:       ? Promise.resolve([] as ZayrovixCandidate[])
136:       : cached.matches
137:       ? Promise.resolve(cached.matches)
138:       : timed(
139:           withDeadline(serpApiVisualSearch(image, matchLimit), deadlineMs('MATCHES', 26_000), 'matches'),
140:           (ms) => { matchesMs = ms; },
141:         ),
142:     !withSignals
143:       ? Promise.resolve(EMPTY_SIGNALS)
144:       : cached.signals
145:         ? Promise.resolve(cached.signals)
146:         : timed(readLensSignals(image), (ms) => { signalsMs = ms; }),
147:   ]);
148: 
149:   const identification = visionResult.status === 'fulfilled' ? visionResult.value : null;
150:   const matches = matchesResult.status === 'fulfilled' ? matchesResult.value : [];
151:   const signals = signalsResult.status === 'fulfilled' ? signalsResult.value : EMPTY_SIGNALS;
152: 
153:   if (useCache) {
154:     writeLensCache<ZayrovixIdentification, ZayrovixCandidate, LensSignals>(key, {
155:       identification: cached.identification || !withVision ? undefined : identification,
156:       matches: cached.matches || !withMatches ? undefined : matches,
157:       signals: cached.signals || signals === EMPTY_SIGNALS ? undefined : signals,
158:     });
159:   }
160: 
161:   const timedOut: Array<'vision' | 'matches'> = [];
162:   if (visionResult.status === 'rejected' && visionResult.reason instanceof LensDeadlineError) timedOut.push('vision');
163:   if (matchesResult.status === 'rejected' && matchesResult.reason instanceof LensDeadlineError) timedOut.push('matches');
164:   if (timedOut.length) console.warn(`[ZAYROVIX lens-engine] échéance dépassée : ${timedOut.join(', ')}`);
165: 
166:   return {
167:     identification,
168:     identificationError: visionResult.status === 'rejected' ? visionResult.reason : null,
169:     matchesError: matchesResult.status === 'rejected' ? matchesResult.reason : null,
170:     matches,
171:     signals,
172:     timings: { visionMs, matchesMs, signalsMs },
173:     timedOut,
174:     cacheHit: cached.hit,
```


<a id="s25"></a>
## S25 — `src/zayrovix/services/visualSearch.ts`

SHA256 `18446935b4dab013d9ca89148f5d916a17529bde444c87ac932738e10735016d` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/zayrovix/services/visualSearch.ts)

```text
1: import { createHash } from 'node:crypto';
2: import sharp from 'sharp';
3: import type { ZayrovixCandidate } from '../types';
4: import { parsePublicHttpUrl, readLimitedText } from '../../services/safeUrl';
5: import { fetchRemoteImage } from '../../services/imageIsolation';
6: 
7: /**
8:  * Google Lens product discovery through SerpApi.
9:  * Images are resized in memory, uploaded directly to SerpApi's temporary Image
10:  * API, and referenced by an image_id that expires server-side. No public image
11:  * URL or local upload file is created.
12:  */
13: 
14: const SERPAPI_IMAGE_LIMIT_BYTES = 500 * 1024;
15: const CACHE_TTL_MS = 10 * 60_000;
16: const MAX_CACHE_ENTRIES = 100;
17: const MAX_IN_FLIGHT = 12;
18: /** SerpApi country searches are separate billable requests. Keep the default to major markets. */
19: const DEFAULT_LENS_COUNTRIES = ['fr', 'de', 'it', 'es', 'uk', 'us', 'ca', 'tr', 'ae'] as const;
20: const MAX_LENS_COUNTRIES = DEFAULT_LENS_COUNTRIES.length;
21: /** Live is called repeatedly while the camera is open; use three markets to bound spend/latency. */
22: export const LENS_LIVE_SEARCH_COUNTRIES = ['fr', 'uk', 'us'] as const;
23: const cache = new Map<string, { at: number; results: ZayrovixCandidate[] }>();
24: const inFlight = new Map<string, Promise<ZayrovixCandidate[]>>();
25: 
26: /** Safe provider-stage code: useful in logs/responses, never contains the key or provider body. */
27: export class SerpApiVisualError extends Error {
28:   constructor(public readonly code: string) {
29:     super(code);
30:     this.name = 'SerpApiVisualError';
31:   }
32: }
```

```text
275: async function runSerpApiVisualSearch(image: Buffer, limit: number, countries: readonly string[]): Promise<ZayrovixCandidate[]> {
276:   const key = serpApiKey();
277:   if (!key) return [];
278:   const deadline = Date.now() + timeoutMs();
279:   try {
280:     const prepared = await prepareImageForSerpApi(image);
281:     const form = new FormData();
282:     // Image API requires the credential as a multipart field. Supplying it only
283:     // in the query string returns an unusable upload on the live API. Keep the
284:     // request aligned with SerpApi's official upload_image clients.
285:     form.append('api_key', key);
286:     form.append('source', 'zayrovi-server');
287:     form.append('image', new Blob([new Uint8Array(prepared)], { type: 'image/jpeg' }), 'zayrovix-lens.jpg');
288:     const upload = await fetch('https://serpapi.com/image', {
289:       method: 'POST',
290:       body: form,
291:       signal: AbortSignal.timeout(remainingMs(deadline, 5_000)),
292:     });
293:     if (!upload.ok) throw visualFailure(`UPLOAD_HTTP_${upload.status}`);
294:     let uploadPayload: any;
295:     try { uploadPayload = await responseJson(upload, 256 * 1024); }
296:     catch { throw visualFailure('UPLOAD_INVALID_JSON'); }
297:     const imageId = String(uploadPayload?.image_id || '').trim();
298:     if (!imageId) throw visualFailure('UPLOAD_NO_IMAGE_ID');
299:     if (deadline - Date.now() < 500) throw visualFailure('UPLOAD_DEADLINE');
300: 
301:     /* `products` n'est plus un type valide. The current Image API contract
302:        explicitly requests `visual_matches` for an uploaded image_id. */
303:     const searchCountries = normalizeCountries(countries);
304:     const lensSearch = async (country: string): Promise<ZayrovixCandidate[]> => {
305:       const params = new URLSearchParams({
306:         engine: 'google_lens',
307:         image_id: imageId,
308:         type: 'visual_matches',
309:         hl: 'fr',
310:         country,
311:         api_key: key,
312:       });
313:       const searchUrl = `https://serpapi.com/search.json?${params.toString()}`;
314:       for (let attempt = 0; attempt < 2; attempt += 1) {
315:         const response = await fetch(searchUrl, {
316:           // Each market shares the same total deadline; parallel searches do not
317:           // multiply user-visible latency by the number of countries.
318:           signal: AbortSignal.timeout(remainingMs(deadline, 18_000)),
319:         });
320:         if (!response.ok) {
321:           const transientHttp = response.status === 408 || response.status === 425 || response.status >= 500;
```

```text
374: export interface SerpApiVisualSearchOptions {
375:   /** One query per country; Tunisia is filtered and France is always retained. */
376:   countries?: readonly string[];
377: }
378: 
379: export async function serpApiVisualSearchUrl(
380:   imageUrl: string,
381:   limit = 24,
382:   options: SerpApiVisualSearchOptions = {},
383: ): Promise<ZayrovixCandidate[]> {
384:   if (!serpApiVisualReady()) return [];
385:   let normalized: string;
386:   try { normalized = parsePublicHttpUrl(imageUrl).toString(); } catch { return []; }
387:   const safeLimit = boundedLimit(limit);
388:   const countries = normalizeCountries(options.countries ?? configuredCountries());
389:   const cacheKey = `url:${createHash('sha256').update(normalized).digest('hex')}|${safeLimit}|${countries.join(',')}`;
390:   const cached = cache.get(cacheKey);
391:   if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.results.map((item) => ({ ...item }));
392:   if (cached) cache.delete(cacheKey);
393:   const existing = inFlight.get(cacheKey);
394:   if (existing) return (await existing).map((item) => ({ ...item }));
395:   if (inFlight.size >= MAX_IN_FLIGHT) return [];
396: 
397:   // Never ask SerpApi to resolve a user-controlled URL itself. Fetch and validate
398:   // the public raster image here (DNS pinned locally), then upload only bytes.
399:   const task = fetchRemoteImage(normalized).then((image) => runSerpApiVisualSearch(image, safeLimit, countries));
400:   inFlight.set(cacheKey, task);
401:   try {
402:     const results = await task;
403:     if (results.length) cacheResults(cacheKey, results);
404:     return results.map((item) => ({ ...item }));
405:   } finally {
406:     inFlight.delete(cacheKey);
407:   }
408: }
409: 
410: export async function serpApiVisualSearch(
411:   image: Buffer,
412:   limit = 24,
413:   options: SerpApiVisualSearchOptions = {},
414: ): Promise<ZayrovixCandidate[]> {
415:   if (!serpApiVisualReady() || !image.length || image.length > 8 * 1024 * 1024) return [];
416:   const safeLimit = boundedLimit(limit);
417:   const countries = normalizeCountries(options.countries ?? configuredCountries());
418:   const cacheKey = `${createHash('sha256').update(image).digest('hex')}|${safeLimit}|${countries.join(',')}`;
419:   const cached = cache.get(cacheKey);
420:   if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.results.map((item) => ({ ...item }));
421:   if (cached) cache.delete(cacheKey);
422:   const existing = inFlight.get(cacheKey);
423:   if (existing) return (await existing).map((item) => ({ ...item }));
424:   if (inFlight.size >= MAX_IN_FLIGHT) return [];
425: 
426:   const task = runSerpApiVisualSearch(image, safeLimit, countries);
427:   inFlight.set(cacheKey, task);
428:   try {
429:     const results = await task;
430:     if (results.length) cacheResults(cacheKey, results);
431:     return results.map((item) => ({ ...item }));
432:   } finally {
```


<a id="s26"></a>
## S26 — `src/zayrovix/services/productEnrichment.ts`

SHA256 `f43b0c2169ba49cae85de711c7ec81cf87bd455506111634389fd9310119ef00` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/zayrovix/services/productEnrichment.ts)

```text
1: /**
2:  * ENRICHISSEMENT DE LA FICHE — galerie et tailles (27/09/2026).
3:  *
4:  * Constat du client, capture à l'appui : chez Zalando la fiche montre quatre
5:  * photos et un sélecteur de taille ; chez nous, une seule photo et aucune
6:  * taille. Ce n'est pas un défaut d'affichage — Google Lens ne rend ni galerie
7:  * ni tailles. La seule façon honnête de les avoir est de les DEMANDER.
8:  *
9:  * Deux appels de base, seulement pour la fiche que le client OUVRE (jamais
10:  * pour toute une grille), puis des lectures ciblées et bornées uniquement pour
11:  * les variantes encore inconnues mais identifiables :
12:  *
13:  *   1. `google_shopping` : retrouve la fiche marchande et son `product_id` ;
14:  *   2. `google_product`  : rend les médias et les variantes de CE produit ;
15:  *   3. jusqu’à huit `google_product` de variante, avec cache et concurrence
16:  *      limitée, lorsque la réponse principale ne publie aucun état de stock.
17:  *
18:  * Les garde-fous sont les mêmes que pour la description, parce que ce sont eux
19:  * qui rendent une dépense acceptable :
20:  *   • PREUVE   — on n'accepte la fiche trouvée que si son titre recouvre
21:  *                fortement le nôtre. Illustrer un produit avec les photos d'un
22:  *                autre est pire que n'en montrer qu'une ;
23:  *   • PAGE     — l'hôte et le chemin normalisés doivent être ceux du lien
24:  *                ouvert ; un voisin du même marchand est refusé ;
25:  *   • CACHE    — 6 heures au plus, puisque la même enveloppe transporte
26:  *                désormais un état de stock par variante ;
27:  *   • ÉCHÉANCE — l'enrichissement ne retarde jamais indéfiniment la fiche ;
28:  *                s'il n'est pas prêt, on affiche ce qu'on a déjà ;
29:  *   • STOCK    — la disponibilité par taille vient du champ `available` de la
30:  *                source. Absent, elle vaut `unknown` : un silence n'est pas une
31:  *                disponibilité, ici comme partout ailleurs.
32:  *
33:  * `ZAYROVI_PRODUCT_ENRICH=false` coupe la dépense sans redéploiement.
34:  */
35: import crypto from 'node:crypto';
36: import fs from 'node:fs';
37: import path from 'node:path';
38: import { normalizeTitle, titleOverlap } from './titleMatch';
39: import { buildProductCard, parseSerpApi } from './productVariants';
40: import { resolveVariants, type Fetcher as VariantAvailabilityFetcher } from './variantAvailability';
41: import type { ZayrovixProductFact, ZayrovixProductFactSection } from '../types';
42: import { regenerableCacheDir } from '../../services/cacheRoot';
43: import { pruneDiskCache } from '../../services/diskCache';
44: 
45: export interface EnrichedVariant {
46:   /** Literal value published by the merchant: clothing size, volume, storage, etc. */
47:   value: string;
48:   /** Merchant label when it differs from the literal value. */
49:   label: string | null;
50:   availability: 'available' | 'unavailable' | 'unknown';
51:   /** Identifiants source nécessaires à une vérification de stock dédiée. */
52:   productId?: string;
53:   serpapiLink?: string;
54: }
55: 
56: export interface ProductEnrichment {
57:   images: string[];
58:   /** Values from the product's primary, source-backed variant attribute. */
59:   sizes: EnrichedVariant[];
60:   optionLabel: string | null;
61:   description: string | null;
62:   /** Instant de lecture des variantes, jamais assimilé à une disponibilité. */
63:   variantsCheckedAt?: string;
64:   /** Faits structurés de la fiche SerpApi, regroupés pour les accordéons natifs. */
65:   details: ZayrovixProductFact[];
66: }
67: 
68: export const EMPTY_ENRICHMENT: ProductEnrichment = {
69:   images: [], sizes: [], optionLabel: null, description: null, details: [],
70: };
71: 
72: // La fiche contient désormais un état de variante : elle ne peut pas vivre plus
73: // longtemps que le contrat de stock (6 h), même si les médias changent rarement.
74: const DEFAULT_TTL_MS = 6 * 60 * 60 * 1000;
75: const DEFAULT_DEADLINE_MS = 7000;
76: const MATCH_THRESHOLD = 0.72;
77: 
78: function enabled(): boolean {
```


<a id="s27"></a>
## S27 — `src/zayrovix/priceQuote.ts`

SHA256 `17db102388c0f7c049d0b056ee31fd9cfd0e846bd61b63256cd319ffe2ea8712` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/zayrovix/priceQuote.ts)

```text
1: import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto';
2: import { FROZEN_CRYPTO_LABELS } from '../../shared/formerBrand';
3: 
4: export type ZayrovixQuoteStatus = 'VERIFIED' | 'PENDING_MANUAL';
5: 
6: interface QuoteClaims {
7:   v: 1;
8:   price: number;
9:   currency: string;
10:   title: string;
11:   referenceUrl: string;
12:   status: ZayrovixQuoteStatus;
13:   expiresAt: number;
14: }
15: 
16: /** A secret is only usable when it is long, non-temporary and not the auth key. */
17: function strongSecret(value: string): boolean {
18:   return Buffer.byteLength(value) >= 32 && !/placeholder|change.?me|example|development/i.test(value);
19: }
20: 
21: let derivedNoticeShown = false;
22: 
23: /**
24:  * Secret de signature des cotations ZAYROVIX.
25:  *
26:  * ── Le défaut fermé ─────────────────────────────────────────────────────────
27:  * En production, l'absence de `ZAYROVIX_QUOTE_SECRET` retombait sur une constante
28:  * PUBLIÉE DANS CE DÉPÔT : n'importe qui pouvait donc forger un prix « vérifié ».
29:  *
30:  * ── Ce qui se passe désormais ───────────────────────────────────────────────
31:  *  1. `ZAYROVIX_QUOTE_SECRET` présent et solide → il est utilisé ;
32:  *  2. absent en production → une clé est DÉRIVÉE de `CUSTOMER_AUTH_SECRET` par
33:  *     HKDF-SHA256, avec une étiquette de domaine distincte. Aucun secret n'est
34:  *     réutilisé tel quel : la clé de cotation ne peut pas servir à signer une
35:  *     session, et inversement. Le service démarre donc sans coupure, mais un
36:  *     avertissement demande la variable dédiée ;
37:  *  3. rien de solide nulle part (production) → refus de démarrer : mieux vaut
38:  *     une panne visible qu'une signature que tout le monde peut imiter ;
39:  *  4. développement/test → constante locale, comme avant.
40:  */
41: export function validateQuoteSecret(): string {
42:   const configured = String(process.env.ZAYROVIX_QUOTE_SECRET || '').trim();
43:   const customerSecret = String(process.env.CUSTOMER_AUTH_SECRET || '').trim();
44:   if (configured) {
45:     if (!strongSecret(configured) || configured === customerSecret) throw new Error('ZAYROVIX_QUOTE_SECRET_INVALID');
46:     return configured;
47:   }
48:   if (!['development', 'test', undefined].includes(process.env.NODE_ENV)) {
49:     if (!strongSecret(customerSecret)) throw new Error('ZAYROVIX_QUOTE_SECRET_NOT_CONFIGURED');
50:     if (!derivedNoticeShown) {
51:       derivedNoticeShown = true;
52:       console.warn('[ZAYROVIX] ZAYROVIX_QUOTE_SECRET absent : clé de cotation dérivée de CUSTOMER_AUTH_SECRET (HKDF). '
53:         + 'Définissez un secret dédié pour séparer complètement les domaines de signature.');
54:     }
55:     return Buffer.from(hkdfSync('sha256', customerSecret, FROZEN_CRYPTO_LABELS.quoteSalt, FROZEN_CRYPTO_LABELS.quoteInfo, 32)).toString('hex');
56:   }
57:   return 'zayrovi-development-price-quote-secret-2026';
58: }
59: 
60: function secret(): string { return validateQuoteSecret(); }
61: 
62: function sign(payload: string): string {
63:   return createHmac('sha256', secret()).update(payload).digest('base64url');
64: }
65: 
66: function cleanTitle(value: unknown): string {
67:   return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 500);
68: }
69: 
70: function cleanUrl(value: unknown): string {
71:   return String(value || '').trim().slice(0, 4096);
72: }
73: 
74: export function createZayrovixPriceToken(input: {
75:   price: number;
76:   currency: string;
77:   title: string;
78:   referenceUrl?: string;
79:   status: ZayrovixQuoteStatus;
80: }, ttlMs = 30 * 60_000): string | null {
81:   if (!Number.isFinite(input.price) || input.price <= 0 || !/^[A-Z]{3}$/.test(input.currency)) return null;
82:   const claims: QuoteClaims = {
83:     v: 1,
84:     price: Math.round(input.price * 100) / 100,
85:     currency: input.currency,
86:     title: cleanTitle(input.title),
87:     referenceUrl: cleanUrl(input.referenceUrl),
88:     status: input.status,
89:     expiresAt: Date.now() + ttlMs,
90:   };
91:   const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
92:   return `${payload}.${sign(payload)}`;
93: }
94: 
95: /**
```


<a id="s28"></a>
## S28 — `src/aywebs/quoteToken.ts`

SHA256 `f3a214cedddce2b452bd58e82115517bfbbaba87bd4c0bdd3d08ffe47897f213` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/aywebs/quoteToken.ts)

```text
1: import { createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';
2: import { validateQuoteSecret } from '../zayrovix/priceQuote';
3: import { FROZEN_CRYPTO_LABELS } from '../../shared/formerBrand';
4: 
5: /**
6:  * AYWEBs — DEVIS DE PRIX SIGNÉ (« Phase 1 », 06/10/2026).
7:  *
8:  * ── LE PROBLÈME MESURÉ ──────────────────────────────────────────────────────
9:  * `POST /cart/items` relisait SYSTÉMATIQUEMENT la fiche marchande
10:  * (`refresh: true`) avant d'écrire la ligne. Coût constaté en production le
11:  * 06/10/2026 : **15,8 s / 17,7 s / 17,9 s / 22,2 s** pour un simple « Ajouter
12:  * au panier » — pendant que `/product/resolve`, appelé juste avant par la même
13:  * feuille de variantes, venait de lire la MÊME page en 127 ms (cache) ou 28 s
14:  * (lecture froide). L'utilisateur payait donc deux fois la lecture du marchand.
15:  *
16:  * ── CE QUE FAIT CE MODULE ───────────────────────────────────────────────────
17:  * Au moment où le serveur a lui-même lu la fiche (et calculé son devis ZAYROVI),
18:  * il scelle un jeton HMAC-SHA256 contenant : produit, boutique, variante, prix
19:  * source, devise, état de stock, horodatage et expiration. Le client le renvoie
20:  * à l'ajout ; le panier l'accepte SANS relire le marchand, à trois conditions :
21:  *
22:  *   1. la signature est valide (le client ne peut pas fabriquer un prix) ;
23:  *   2. le jeton n'est pas expiré ;
24:  *   3. le prix/devise scellés correspondent EXACTEMENT à la ligne produit que
25:  *      le serveur a écrite — le panier ne facture jamais autre chose.
26:  *
27:  * Une relecture marchande reste déclenchée (comportement d'avant, intact) quand :
28:  *   • aucun jeton n'est fourni (clients plus anciens, appels directs) ;
29:  *   • le jeton est périmé, mal signé, ou ne correspond pas au produit/variante ;
30:  *   • le devis dépasse `AYWEBS_QUOTE_FRESH_MS` (défaut 5 min) ;
31:  *   • le montant dépasse `AYWEBS_QUOTE_REVERIFY_TND` (défaut 2 000 TND) ;
32:  *   • l'échantillon d'audit tombe (`AYWEBS_QUOTE_REVERIFY_SAMPLE`, défaut 5 %).
33:  *
34:  * ── SÉPARATION DES DOMAINES DE SIGNATURE ────────────────────────────────────
35:  * La clé est DÉRIVÉE par HKDF-SHA256 du secret de cotation ZAYROVIX avec une
36:  * étiquette propre à AYWEBs : un jeton de panier AYWEBs ne peut pas servir de
37:  * cotation ZAYROVIX, et inversement. Aucun secret nouveau n'est introduit.
38:  */
39: 
40: export interface AyWebsQuoteClaims {
41:   /** Version du format. */
42:   v: 1;
43:   /** Identifiant court du devis (audit, échantillonnage, journalisation). */
44:   qid: string;
45:   productId: string;
46:   storeId: string;
47:   /** Même clé de variante que `ayWebsVariantKey` ('' si aucune sélection). */
48:   variantKey: string;
49:   /** Prix source scellé (devise marchand). */
50:   price: number;
51:   /** Devise ISO VÉRIFIÉE (le devis n'existe pas sans preuve de devise). */
52:   currency: string;
53:   /** Empreinte d'évidence de la fiche au moment du devis. */
54:   evidenceHash: string;
55:   /** État de stock au moment du devis (AVAILABLE / LOW_STOCK). */
56:   availability: string;
57:   issuedAt: number;
58:   expiresAt: number;
59: }
60: 
61: export type AyWebsQuoteReverifyReason = 'FRESH' | 'STALE' | 'HIGH_VALUE' | 'SAMPLE' | 'NO_QUOTE';
62: 
63: const VERSION = 'aywq1';
64: const DEFAULT_TTL_MS = 10 * 60_000;
65: const MAX_TTL_MS = 30 * 60_000;
66: const MIN_TTL_MS = 30_000;
67: const DEFAULT_FRESH_MS = 5 * 60_000;
68: const DEFAULT_REVERIFY_TND = 2_000;
69: const DEFAULT_SAMPLE_RATE = 0.05;
70: 
71: function numberEnv(name: string, fallback: number, min: number, max: number): number {
72:   const raw = Number(process.env[name]);
73:   if (!Number.isFinite(raw)) return fallback;
74:   return Math.min(max, Math.max(min, raw));
75: }
76: 
77: export function ayWebsQuoteTtlMs(): number {
78:   return numberEnv('AYWEBS_QUOTE_TTL_MS', DEFAULT_TTL_MS, MIN_TTL_MS, MAX_TTL_MS);
79: }
80: 
81: /** Âge au-delà duquel un devis n'est plus considéré « frais » → relecture. */
82: export function ayWebsQuoteFreshMs(): number {
83:   return numberEnv('AYWEBS_QUOTE_FRESH_MS', DEFAULT_FRESH_MS, MIN_TTL_MS, ayWebsQuoteTtlMs());
84: }
85: 
86: /** Montant (TND) au-delà duquel on relit le marchand même sur devis frais. */
87: export function ayWebsQuoteReverifyTnd(): number {
88:   return numberEnv('AYWEBS_QUOTE_REVERIFY_TND', DEFAULT_REVERIFY_TND, 0, 1_000_000);
89: }
90: 
91: /** Proportion d'ajouts relus pour audit (0 = jamais, 1 = toujours). */
92: export function ayWebsQuoteSampleRate(): number {
93:   return numberEnv('AYWEBS_QUOTE_REVERIFY_SAMPLE', DEFAULT_SAMPLE_RATE, 0, 1);
94: }
95: 
```

```text
121:  */
122: export function createAyWebsQuoteToken(
123:   claims: Omit<AyWebsQuoteClaims, 'v' | 'qid' | 'issuedAt' | 'expiresAt'>,
124:   ttlMs = ayWebsQuoteTtlMs(),
125: ): string | null {
126:   if (!claims.productId || !claims.storeId) return null;
127:   if (!Number.isFinite(claims.price) || claims.price <= 0) return null;
128:   if (!/^[A-Z]{3}$/.test(claims.currency)) return null;
129:   const issuedAt = Date.now();
130:   const full: AyWebsQuoteClaims = {
131:     v: 1,
132:     qid: randomBytes(6).toString('hex'),
133:     productId: String(claims.productId).slice(0, 64),
134:     storeId: String(claims.storeId).slice(0, 40),
135:     variantKey: String(claims.variantKey || '').slice(0, 400),
136:     price: Math.round(claims.price * 100) / 100,
137:     currency: claims.currency,
138:     evidenceHash: String(claims.evidenceHash || '').slice(0, 128),
139:     availability: String(claims.availability || '').slice(0, 24),
140:     issuedAt,
141:     expiresAt: issuedAt + ttlMs,
142:   };
143:   const payload = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
144:   return `${VERSION}.${payload}.${sign(payload)}`;
145: }
146: 
147: /**
```


<a id="s29"></a>
## S29 — `src/analytics/funnel.ts`

SHA256 `92c803f705208d27910db354710f0d642a7e58e03950159a75189dff142a0412` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/analytics/funnel.ts)

```text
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
64:   method?: string | null;
65:   deliveryMode?: string | null;
```

```text
117:       bounded(input.method, 40),
118:       bounded(input.deliveryMode, 40),
119:       bounded(input.locale, 12),
120:       Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null,
121:       bounded(input.visitorKey, 64),
122:       new Date().toISOString(),
123:     );
124:   } catch (error) {
125:     console.warn('[funnel]', error instanceof Error ? error.message : 'failed');
126:   }
127: }
128: 
129: export interface FunnelVisitors {
130:   carts: number;
131:   checkouts: number;
132:   orders: number;
133: }
134: 
135: export interface FunnelSummary {
136:   windowDays: number;
137:   /** Volume : lignes franchies (une tentative = une ligne), pour la cause et le rythme. */
138:   counts: Record<FunnelStep, number>;
139:   /** Visiteurs distincts par étape : la base honnête des taux. */
140:   visitors: FunnelVisitors;
141:   /** Commandes créées / visiteurs entrés en caisse — le chiffre qui manquait. */
142:   conversionRate: number | null;
```

```text
177:     )?.n ?? 0);
178: 
179:     const counts: Record<FunnelStep, number> = {
180:       cart_item_added: countOf('cart_item_added'),
181:       checkout_started: countOf('checkout_started'),
182:       checkout_failed: countOf('checkout_failed'),
183:       order_created: countOf('order_created'),
184:     };
185: 
186:     const visitorsOf = (step: FunnelStep): number => Number(db.get<{ n: number }>(
187:       `SELECT COUNT(DISTINCT visitor_key) AS n FROM funnel_events
188:        WHERE step=? AND created_at>=? AND visitor_key IS NOT NULL`, step, since,
189:     )?.n ?? 0);
190:     const visitors: FunnelVisitors = {
191:       carts: visitorsOf('cart_item_added'),
192:       checkouts: visitorsOf('checkout_started'),
193:       orders: visitorsOf('order_created'),
194:     };
195:     const { conversionRate, cartToCheckoutRate } = computeFunnelRates(visitors);
196: 
197:     const failures = db.all<{ code: string; count: number }>(
198:       `SELECT COALESCE(code,'INCONNU') AS code, COUNT(*) AS count FROM funnel_events
199:        WHERE step='checkout_failed' AND created_at>=? GROUP BY code ORDER BY count DESC, code ASC`, since,
200:     ).map((row) => ({ code: String(row.code), count: Number(row.count) }));
201: 
202:     const failuresByMethod = db.all<{ method: string; count: number }>(
203:       `SELECT COALESCE(method,'NON_PRECISE') AS method, COUNT(*) AS count FROM funnel_events
204:        WHERE step='checkout_failed' AND created_at>=? GROUP BY method ORDER BY count DESC, method ASC`, since,
205:     ).map((row) => ({ method: String(row.method), count: Number(row.count) }));
206: 
207:     const daily = db.all<any>(
```

```text
254:       recordFunnelEvent(db, 'checkout_failed', {
255:         ...context(),
256:         code: typeof payload?.code === 'string' ? payload.code : `HTTP_${res.statusCode}`,
257:       });
258:     });
259: 
260:     next();
261:   };
262: }
```


<a id="s30"></a>
## S30 — `src/analytics/preferenceTiming.ts`

SHA256 `456d8f9021de388183490a4fcd7e29b85ddb734bf63ac05610efdf3d38d7d071` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/analytics/preferenceTiming.ts)

```text
1: /** Bounded, process-local timings. No payloads, URLs, identities, tokens or error messages. */
2: import { performance } from 'node:perf_hooks';
3: import type { RequestHandler } from 'express';
4: const operations = ['publication_preference_write', 'publisher_follow_write'] as const;
5: type Operation = typeof operations[number];
6: type Totals = { completed: number; aborted: number; http4xx: number; http5xx: number; totalMs: number; maxMs: number };
7: export function createPreferenceTiming(options: { now?: () => number; log?: (line: string) => void; enabled?: () => boolean } = {}) {
8:   const now = options.now ?? (() => performance.now());
9:   const log = options.log ?? ((line: string) => console.info(line));
10:   const enabled = options.enabled ?? (() => process.env.ZAYROVI_PREFERENCE_TIMING_LOGS === 'true');
11:   const totals = new Map<Operation, Totals>();
12:   function observe(operation: Operation): RequestHandler {
13:     if (!operations.includes(operation)) throw new Error('Unsupported timing operation');
14:     return (_req, res, next) => {
15:       const start = now();
16:       let recorded = false;
17:       const record = (aborted: boolean) => {
18:         if (recorded) return;
19:         recorded = true;
20:         const durationMs = Math.max(0, Math.round((now()-start)*100)/100);
21:         const count = totals.get(operation) ?? { completed: 0, aborted: 0, http4xx: 0, http5xx: 0, totalMs: 0, maxMs: 0 };
22:         if (aborted) count.aborted++; else {
23:           count.completed++;
24:           if (res.statusCode >= 400 && res.statusCode < 500) count.http4xx++;
25:           if (res.statusCode >= 500) count.http5xx++;
26:         }
27:         count.totalMs += durationMs; count.maxMs = Math.max(count.maxMs,durationMs); totals.set(operation,count);
28:         try {
29:           if (enabled()) log(JSON.stringify({ event: 'preference_timing', operation, outcome: aborted ? 'aborted' : 'completed', status: aborted ? null : res.statusCode, durationMs }));
30:         } catch { /* Diagnostics must never fail a preference write or leak an error message. */ }
31:       };
32:       res.once('finish', () => record(false));
33:       res.once('close', () => record(!res.writableFinished));
34:       next();
35:     };
36:   }
37:   return { observe, snapshot: () => Object.fromEntries([...totals].map(([key,value]) => [key,{...value}])) };
38: }
39: export const preferenceTiming = createPreferenceTiming();
```


<a id="s31"></a>
## S31 — `src/erp-core/modules.ts`

SHA256 `56d915cfdbeb00b1ebec170c761a4017987c165dfa09742027a286123282a3d3` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/erp-core/modules.ts)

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
81: }
82: 
83: /** Module that owns a resource type (used by audit + permission resolution). */
84: const RESOURCE_TO_MODULE: Record<string, string> = {
85:   order: 'sales',
86:   order_item: 'sales',
87:   delivery: 'shipping',
88:   payment: 'finance',
89:   payment_transaction: 'finance',
90:   payment_proof: 'finance',
91:   invoice: 'finance',
92:   expense: 'finance',
93:   customer: 'customers',
94:   customer_account: 'customers',
95:   party: 'crm360',
96:   contact: 'crm360',
97:   activity: 'crm360',
98:   task: 'crm360',
99:   note: 'crm360',
100:   issue: 'crm360',
```


<a id="s32"></a>
## S32 — `src/erp-core/bootstrap.ts`

SHA256 `f6f9ca9c90f3e18db81568ad773860111c510ad7bdcdaace8cdc105f3bbc6373` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/erp-core/bootstrap.ts)

```text
1: /**
2:  * ZAYROVI ERP Core — boot sequence (P1).
3:  *
4:  * Called once from src/server.ts right after the database instance exists, and
5:  * idempotent so a test can call it again. It only creates tables, mirrors the
6:  * legacy role map and backfills employee identities — it never touches an
7:  * existing row of an existing table.
8:  */
9: import type { QatafoDatabase } from '../db/database';
10: import { ensureSequencesSchema } from './sequences';
11: import { ensureIdentitySchema, backfillEmployeesFromAdminUsers } from './identity';
12: import { ensureAuditSchema } from './audit';
13: import { ensureEventsSchemaIfMissing } from './events';
14: import { ensurePermissionSchema, seedLegacyPermissions } from './permissions';
15: import { ensureNotificationSchema } from './notifications';
16: import { ensureAyWebsSchema } from '../aywebs/schema';
17: 
18: export interface ErpCoreBootReport {
19:   employeesCreated: number;
20:   permissionGrantsSeeded: number;
21:   storage: { publicRoot: string; privateRoot: string; publicDirs: string[]; privateDirs: string[] };
22: }
23: 
24: let lastReport: ErpCoreBootReport | null = null;
25: 
26: /** DDL only — safe to call from QatafoDatabase's constructor and from tests. */
27: export function ensureErpCoreSchema(db: QatafoDatabase): void {
28:   ensureSequencesSchema(db);
29:   ensureEventsSchemaIfMissing(db);
30:   ensureIdentitySchema(db);
31:   ensureAuditSchema(db);
32:   ensurePermissionSchema(db);
33:   ensureNotificationSchema(db);
34:   // AYWEBs (Master Order §42) : tables `ayweb_*`, numérotation AYW- et grants
35:   // `aywebs:*` dans le moteur ERP. Additif, idempotent, jamais bloquant.
36:   try {
37:     ensureAyWebsSchema(db);
38:   } catch (error: any) {
39:     console.warn('[erp-core] aywebs schema skipped:', error?.message || error);
40:   }
41: }
42: 
43: export function bootstrapErpCore(db: QatafoDatabase): ErpCoreBootReport {
44:   ensureErpCoreSchema(db);
45:   const { created } = backfillEmployeesFromAdminUsers(db);
46:   const { inserted } = seedLegacyPermissions(db);
47:   lastReport = {
48:     employeesCreated: created,
49:     permissionGrantsSeeded: inserted,
50:     storage: {
51:       publicRoot: 'data/uploads (et data/uploads/hero)',
52:       privateRoot: 'data/private/documents',
53:       publicDirs: ['hero'],
54:       privateDirs: ['invoices', 'payment-proofs', 'employee-documents', 'arrival-sources'],
55:     },
56:   };
57:   return lastReport;
58: }
59: 
60: export function lastErpCoreBootReport(): ErpCoreBootReport | null {
61:   return lastReport;
62: }
```


<a id="s33"></a>
## S33 — `src/erp-core/events.ts`

SHA256 `66030ecfefbb257cb1872792255519d25d910e4831561f42f78d9f904c624751` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/erp-core/events.ts)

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


<a id="s34"></a>
## S34 — `src/erp-core/permissions.ts`

SHA256 `29f651fcb59d00176a578d5ca69f01e2a8a55abdf977d31f0a88f4a344031c97` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/erp-core/permissions.ts)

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
```

```text
155:   return { inserted };
156: }
157: 
158: export interface PermissionCheckInput {
159:   action: string;
160:   module: string;
161:   resourceType?: string | null;
162:   /** Record under evaluation, when the caller can provide it (for scoped checks). */
163:   record?: Record<string, unknown> | null;
164:   employee?: { id: string; branchId?: string | null; departmentId?: string | null; organizationId?: string | null } | null;
165: }
166: 
167: export interface PermissionDecision {
168:   allowed: boolean;
169:   /** Why the decision was made — surfaced in audit and in the debug endpoint. */
170:   reason: 'legacy-role' | 'erp-grant' | 'erp-denial' | 'no-grant' | 'denied-by-row';
171:   scope: string;
172:   grantId: string | null;
173: }
174: 
175: function scopeSatisfies(scope: string, grant: { scope: string }, check: PermissionCheckInput): boolean {
176:   if (grant.scope === 'all' || grant.scope === 'organization') return true;
177:   const employee = check.employee;
178:   if (!employee) return grant.scope === 'all';
179:   if (grant.scope === 'branch') return Boolean(employee.branchId) && String(employee.branchId) === String((check.record as any)?.branch_id ?? employee.branchId);
180:   if (grant.scope === 'department') return Boolean(employee.departmentId) && String(employee.departmentId) === String((check.record as any)?.department_id ?? employee.departmentId);
181:   if (grant.scope === 'team') return String((check.record as any)?.team_id ?? '') === String(employee.id ?? '');
182:   if (grant.scope === 'own') return !check.record
183:     || String((check.record as any)?.created_by ?? (check.record as any)?.owner_id ?? '') === String(employee.id ?? '')
184:     || ['created_by', 'owner_id'].some((field) => String((check.record as any)?.[field] ?? '') === String(employee.id ?? ''));
185:   return scope === 'all';
186: }
187: 
188: /** The engine. `legacyRole` is the role string carried by the current session. */
189: export function can(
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
```


<a id="s35"></a>
## S35 — `src/crm/bootstrap.ts`

SHA256 `8da96238ebd57562a9c1e5fd12573b96dab1328470d8b1167745d679313f1034` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/crm/bootstrap.ts)

```text
1: /**
2:  * ZAYROVI CRM 360 (E1) — schéma + amorçage du module relationnel.
3:  *
4:  * Règles identiques aux autres modules (aucun raccourci) :
5:  *  • additif uniquement : `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS` ;
6:  *    aucune table existante n'est modifiée (en particulier `customers`,
7:  *    `customer_accounts`, `suppliers`, `assistant_support_tickets`, `crm_arrival*`
8:  *    restent telles quelles) ;
9:  *  • DDL multi-instructions via `db.runSchema()` ;
10:  *  • idempotent : base fraîche, base existante et re-boot aboutissent à la même forme ;
11:  *  • numérotation depuis `erp_sequences`, permissions depuis `erp_role_permissions`,
12:  *    audit depuis `writeAuditEvent` : le module n'installe aucun second système ;
13:  *  • aucun contenu métier n'est fabriqué à l'amorçage (pas de fausses démos).
14:  *
15:  * Tables préfixées `crm360_` pour ne jamais se confondre avec les tables d'ingestion
16:  * d'arrivages `crm_*` (le registre ERP garde d'ailleurs `crm` = arrivages ; ce module
17:  * est déclaré sous la clé `crm360`).
18:  */
19: import type { QatafoDatabase } from '../db/database';
20: import { ensureSequencesSchema } from '../erp-core/sequences';
21: import {
22:   ACTIVITY_KINDS, ACTIVITY_STATUSES, COMM_CHANNELS, COMM_DIRECTIONS, CONTACT_STATUSES,
23:   ISSUE_PRIORITIES, ISSUE_STATUSES, PARTY_KINDS, PARTY_LINK_TYPES, PARTY_SOURCES,
24:   PARTY_STATUSES, PARTY_TYPES, RELATIONSHIP_TYPES, TASK_PRIORITIES, TASK_STATUSES,
25: } from './types';
26: import { seedCrmPermissions } from './permissions';
27: 
28: export const CRM_SEQUENCES = [
29:   { key: 'party_customer_code', prefix: 'CUS', padding: 6, yearScoped: false, description: 'Fiche relationnelle — client (code citable dans le CRM)' },
30:   { key: 'party_partner_code', prefix: 'PRT', padding: 6, yearScoped: false, description: 'Fiche relationnelle — partenaire' },
31:   { key: 'party_supplier_code', prefix: 'SUP', padding: 6, yearScoped: false, description: 'Fiche relationnelle — fournisseur' },
32:   { key: 'party_prospect_code', prefix: 'PRO', padding: 6, yearScoped: false, description: 'Fiche relationnelle — prospect' },
33:   { key: 'party_other_code', prefix: 'OTH', padding: 6, yearScoped: false, description: 'Fiche relationnelle — autre' },
34:   { key: 'crm_issue_no', prefix: 'ISU', padding: 6, yearScoped: true, description: 'Référence d’un dossier support/issue du CRM' },
35:   { key: 'crm_task_no', prefix: 'TSK', padding: 6, yearScoped: true, description: 'Référence d’une tâche CRM (citable dans une notification)' },
36: ] as const;
37: 
38: export const CRM360_TABLES = [
39:   'crm360_parties', 'crm360_contacts', 'crm360_relationships', 'crm360_activities',
40:   'crm360_tasks', 'crm360_notes', 'crm360_issues', 'crm360_communications',
41:   'crm360_party_links', 'crm360_status_events',
42: ] as const;
43: 
44: function quoteList(values: readonly string[]): string {
45:   return values.map((value) => `'${value}'`).join(',');
46: }
47: 
48: const PARTY_TYPES_LIST = quoteList(PARTY_TYPES);
49: const PARTY_KINDS_LIST = quoteList(PARTY_KINDS);
50: const PARTY_STATUSES_LIST = quoteList(PARTY_STATUSES);
51: const PARTY_SOURCES_LIST = quoteList(PARTY_SOURCES);
52: const CONTACT_STATUSES_LIST = quoteList(CONTACT_STATUSES);
53: const RELATIONSHIP_TYPES_LIST = quoteList(RELATIONSHIP_TYPES);
54: const PARTY_LINK_TYPES_LIST = quoteList(PARTY_LINK_TYPES);
55: const ACTIVITY_KINDS_LIST = quoteList(ACTIVITY_KINDS);
56: const ACTIVITY_STATUSES_LIST = quoteList(ACTIVITY_STATUSES);
57: const TASK_STATUSES_LIST = quoteList(TASK_STATUSES);
58: const TASK_PRIORITIES_LIST = quoteList(TASK_PRIORITIES);
59: const ISSUE_STATUSES_LIST = quoteList(ISSUE_STATUSES);
60: const ISSUE_PRIORITIES_LIST = quoteList(ISSUE_PRIORITIES);
61: const COMM_CHANNELS_LIST = quoteList(COMM_CHANNELS);
62: const COMM_DIRECTIONS_LIST = quoteList(COMM_DIRECTIONS);
63: 
64: export const CRM_SCHEMA_SQL = `
65: CREATE TABLE IF NOT EXISTS crm360_parties (
66:   id TEXT PRIMARY KEY,
67:   party_code TEXT NOT NULL UNIQUE,
68:   party_type TEXT NOT NULL CHECK (party_type IN (${PARTY_TYPES_LIST})),
69:   kind TEXT NOT NULL CHECK (kind IN (${PARTY_KINDS_LIST})),
70:   name TEXT NOT NULL,
```

```text
248: CREATE TABLE IF NOT EXISTS crm360_party_links (
249:   id TEXT PRIMARY KEY,
250:   party_id TEXT NOT NULL REFERENCES crm360_parties(id) ON DELETE CASCADE,
251:   ref_type TEXT NOT NULL CHECK (ref_type IN (${PARTY_LINK_TYPES_LIST})),
252:   ref_id TEXT NOT NULL,
253:   note TEXT NOT NULL DEFAULT '',
254:   created_by TEXT,
255:   created_at TEXT NOT NULL,
256:   UNIQUE (party_id, ref_type, ref_id)
257: );
258: CREATE INDEX IF NOT EXISTS idx_crm360_links_ref ON crm360_party_links(ref_type, ref_id);
259: 
260: -- Historique métier compact (créations, changements de statut, complétions, résolutions,
261: -- archivages…) qui alimente la timeline ET l'audit. audit_logs reste le registre de
262: -- sécurité (qui/quoi/avant/après), cette table porte l'événement lisible métier.
263: CREATE TABLE IF NOT EXISTS crm360_status_events (
264:   id TEXT PRIMARY KEY,
265:   entity_type TEXT NOT NULL,
266:   entity_id TEXT NOT NULL,
267:   verb TEXT NOT NULL,
268:   from_value TEXT,
269:   to_value TEXT,
270:   note TEXT NOT NULL DEFAULT '',
271:   actor_employee_id TEXT REFERENCES erp_employees(id) ON DELETE SET NULL,
272:   created_at TEXT NOT NULL
273: );
274: CREATE INDEX IF NOT EXISTS idx_crm360_events_party_lookup
275:   ON crm360_status_events(entity_type, entity_id, created_at DESC);
276: `;
277: 
278: /** DDL + lignes de numérotation. Appelé par le constructeur DB, les tests et le routeur. */
279: export function ensureCrmSchema(db: QatafoDatabase): void {
280:   db.runSchema(CRM_SCHEMA_SQL);
281:   ensureSequencesSchema(db);
```


<a id="s36"></a>
## S36 — `src/crm/routes.ts`

SHA256 `f9c28e76bf5b69ed0d17bf19bf6a9244777a9acaa8d525d61562031785cf09f5` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/crm/routes.ts)

```text
1: /**
2:  * ZAYROVI CRM 360 (E1/E2) — API du back-office.
3:  *
4:  * Monté sous `/api/admin/crm` par le routeur admin : hérite du cookie de session et
5:  * compose les deux gardes existantes — `requireAdmin(db)` (session + CSRF sur les
6:  * écritures) puis le moteur de permissions ERP `crm360:<action>` sur la ressource
7:  * (refus tracé). Chaque mutation passe par `recordCrmMutation` (audit unique + événement
8:  * de timeline) et les listes parlent le dialecte du framework (`{success,data,pagination}`).
9:  */
10: import { Router, type Request, type Response } from 'express';
11: import type { QatafoDatabase } from '../db/database';
12: import type { AdminIdentity } from '../admin/auth';
13: import { requireAdmin } from '../admin/auth';
14: import { bootstrapCrm } from './bootstrap';
15: import { canCrm, requireCrm } from './permissions';
16: import { crmContext } from './audit';
17: import { httpStatusFor } from './validation';
18: import {
19:   ACTIVITY_KINDS, ACTIVITY_STATUSES, COMM_CHANNELS, COMM_DIRECTIONS, CONTACT_STATUSES,
20:   ISSUE_PRIORITIES, ISSUE_STATUSES, PARTY_KINDS, PARTY_TYPES, PARTY_SOURCES, PARTY_STATUSES,
21:   RELATIONSHIP_TYPES, TASK_PRIORITIES, TASK_STATUSES, CRM_ACTIONS, CRM_RESOURCES,
22: } from './types';
23: import type { Outcome } from './parties';
24: import {
25:   addRelationship, archiveParty, cleanPartyPayload, createContact, createParty, deleteContact, duplicateCandidates,
26:   getParty360, linkParty, listContacts, listParties, listRelationships, removeRelationship,
27:   unlinkParty, updateContact, updateParty,
28: } from './parties';
29: import { createActivity, getActivity, listActivities, setActivityStatus, updateActivity } from './activities';
30: import { createTask, getTask, listTasks, transitionTask, updateTask, nextActionForParty } from './tasks';
31: import { createNote, deleteNote, listNotes, updateNote } from './notes';
32: import {
33:   createIssue, getIssue, listCommunications, listIssues, recordCommunication, transitionIssue, updateIssue,
34: } from './issues';
35: import { crmDashboard } from './dashboard';
36: import { crmRecentActivity, partyTimeline } from './timeline';
37: 
38: type CrmRequest = Request & {
39:   admin?: AdminIdentity;
40:   erpEmployee?: { id: string; firstName?: string | null; lastName?: string | null; employeeCode?: string | null } | null;
41: };
42: 
43: function answer(res: Response, result: Outcome) {
44:   if (result.ok) return res.json({ success: true, data: result.value ?? null });
45:   const failure = result as { code?: string; message?: string; details?: Array<{ field: string; reason: string }> };
46:   const code = failure.code || 'CRM_VALIDATION';
47:   const status = httpStatusFor(code);
48:   return res.status(status).json({
49:     success: false,
50:     code,
51:     error: failure.message || 'Requête refusée par le module relationnel.',
52:     ...(failure.details?.length ? { details: failure.details } : {}),
53:   });
54: }
55: 
56: function listResponse(res: Response, result: { items: any[]; total: number; page: number; pageSize: number }) {
57:   return res.json({
58:     success: true,
59:     data: result.items,
60:     pagination: { page: result.page, pageSize: result.pageSize, total: result.total, totalPages: Math.max(1, Math.ceil(result.total / result.pageSize)) },
61:   });
62: }
63: 
64: export function createCrmRouter(db: QatafoDatabase): Router {
65:   const router = Router();
66: 
67:   // Amorçage à la demande : schéma + numérotation + grants, une seule fois, jamais bloquant.
68:   let booted = false;
69:   router.use((_req, _res, next) => {
70:     if (booted) return next();
71:     booted = true;
72:     try { bootstrapCrm(db); } catch { /* déjà assuré au démarrage */ }
73:     return next();
74:   });
75: 
76:   const actorFor = (req: CrmRequest) => ({
77:     // L'acteur d'un événement de fiche est l'EMPLOYÉ (id dans erp_employees), jamais l'uuid de session :
78:     // les colonnes actor_employee_id/owner/audit en dépendent. Sans employé résolu (compte système),
79:     // l'acteur reste traçable par son nom mais son id est null (aucune FK faussée).
80:     id: req.erpEmployee?.id ?? null,
81:     name: req.erpEmployee ? `${req.erpEmployee.firstName ?? ''} ${req.erpEmployee.lastName ?? ''}`.trim() || (req.admin?.name ?? 'Système') : (req.admin?.name ?? 'Système'),
82:     ipAddress: req.ip || null,
83:   });
84:   const contextFor = (req: CrmRequest) => crmContext(db, req);
85: 
```


<a id="s37"></a>
## S37 — `src/arrival-ingestion/warehouseDispatchService.ts`

SHA256 `003569ebffdbd8b3ca0dbf6a8a1f993b38212eb91013a4aca5914cd7f49bbc5f` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/arrival-ingestion/warehouseDispatchService.ts)

```text
1: import { randomUUID } from 'node:crypto';
2: import type { QatafoDatabase } from '../db/database';
3: import { recordAdminAudit, type AdminAuditActor } from '../admin/audit';
4: import { ArrivalIngestionError } from './errors';
5: import type { CategoryClassificationService } from './categoryClassificationService';
6: 
7: /**
8:  * Sends a Customer Arrival Card to the Warehouse Core over its integration
9:  * API. This is a real server-to-server HTTPS call — never a mock. The Warehouse
10:  * stores the card as an EXPECTED arrival (goods are not physically received).
11:  *
12:  * Configuration (server-side environment only; never exposed to the frontend):
13:  *   WAREHOUSE_API_URL   e.g. https://warehouse.example.com
14:  *   WAREHOUSE_API_KEY   static integration secret (x-api-key)
15:  *
16:  * Idempotency: the card id is stable (`card_<arrivalClientId>`) and is also
17:  * sent as the `Idempotency-Key` header, so a retried double-send resolves to
18:  * the SAME Expected Arrival in the Warehouse.
19:  */
20: 
21: export type DispatchStatus = 'READY_TO_SEND' | 'SENDING' | 'SENT' | 'SEND_FAILED';
22: 
23: const ENDPOINT_PATH = '/api/v1/integrations/arrivals/customer-cards';
24: 
25: export class WarehouseDispatchError extends ArrivalIngestionError {
26:   constructor(
27:     public code: string,
28:     message: string,
29:     public httpStatus?: number,
30:   ) {
31:     // The upstream Warehouse rejecting a card is an EXTERNAL/upstream failure,
32:     // never an admin-session failure. We always surface HTTP 502 (Bad Gateway)
33:     // to the CRM admin UI so the global "401 => session expired => logout"
34:     // handler does NOT sign the admin out. The real upstream status (401/503/…)
35:     // is preserved separately in `httpStatus` / the dispatch record for audit.
36:     super(code, message, 502);
37:     this.name = 'WarehouseDispatchError';
38:   }
39: }
40: 
41: interface DispatchRow {
42:   id: string;
43:   arrival_id: string;
44:   arrival_client_id: string;
45:   card_id: string;
46:   status: DispatchStatus;
47:   warehouse_arrival_id: string | null;
48:   http_status: number | null;
49:   error_code: string | null;
50:   error_message: string | null;
51:   idempotency_key: string | null;
52:   sent_at: string | null;
53:   sent_by: string | null;
54:   attempts: number;
55:   payload_summary: string | null;
56:   created_at: string;
57:   updated_at: string;
58: }
59: 
60: export class WarehouseDispatchService {
61:   constructor(
62:     private readonly db: QatafoDatabase,
63:     /** Optional: blocks a Card whose new lines are not classified yet. */
64:     private readonly classifier?: CategoryClassificationService,
65:   ) {}
66: 
67:   isConfigured(): boolean {
68:     return Boolean(this.apiBaseUrl());
69:   }
70: 
71:   private apiBaseUrl(): string {
72:     return String(process.env.WAREHOUSE_API_URL || '').replace(/\/+$/, '');
73:   }
74: 
75:   private apiKey(): string {
76:     return String(process.env.WAREHOUSE_API_KEY || '').trim();
77:   }
78: 
79:   /** Stable card id — the idempotency anchor on both sides. */
80:   private cardId(arrivalClientId: string): string {
81:     return `card_${arrivalClientId}`;
82:   }
83: 
84:   /**
85:    * Build the structured Customer Arrival Card payload for ONE arrival client
```

```text
185:       );
186:     }
187: 
188:     const { payload, cardId, products } = this.buildCard(arrivalId, arrivalClientId);
189:     const arrival = this.db.get<any>('SELECT status FROM crm_arrivals WHERE id=?', arrivalId);
190:     if (!arrival) throw new ArrivalIngestionError('ARRIVAL_NOT_FOUND', 'Arrival introuvable.', 404);
191:     if (arrival.status !== 'CONFIRMED') {
192:       throw new ArrivalIngestionError(
193:         'ARRIVAL_NOT_CONFIRMED',
194:         'Confirmez l’Arrival avant d’envoyer la carte client vers l’entrepôt.',
195:         409,
196:       );
197:     }
198:     if (!products.length) {
199:       throw new ArrivalIngestionError('NO_EXTRACTED_PRODUCTS', 'Aucun produit extrait/approuvé à envoyer.', 409);
200:     }
201:     // Category gate: a Card holding lines that still lack an official Category
202:     // Master decision is not sendable. Manual review (or a re-run of the AI
203:     // classifier) must resolve them first. Legacy lines are exempt, and the gate
204:     // is inert while the official master is empty.
205:     const pendingClassification = this.classifier?.pendingRows(arrivalClientId) || [];
206:     if (pendingClassification.length) {
207:       throw new ArrivalIngestionError(
208:         'CARD_CLASSIFICATION_PENDING',
209:         `${pendingClassification.length} produit(s) n’ont pas encore de catégorie officielle valide. Complétez la revue manuelle avant l’envoi.`,
210:         409,
211:         { pendingCount: pendingClassification.length, products: pendingClassification.slice(0, 10) },
212:       );
213:     }
214: 
215:     const existing = this.getRow(arrivalClientId);
216:     if (existing?.status === 'SENT') {
217:       // Already sent — idempotent no-op returning the stored warehouse id.
218:       return existing;
219:     }
220: 
221:     const now = new Date().toISOString();
222:     const id = existing?.id ?? `crm_dispatch_${randomUUID()}`;
223:     const attempts = (existing?.attempts || 0) + 1;
224:     // Classification state is audited locally (never sent to the Warehouse).
225:     const classified = Number(this.db.get<any>(`SELECT COUNT(*) n FROM crm_extracted_products
226:       WHERE arrival_client_id=? AND is_current=1 AND classification_status='CLASSIFIED'`, arrivalClientId)?.n || 0);
227:     const summary = JSON.stringify({
228:       products: products.length,
229:       units: products.reduce((s, p) => s + (Number(p.quantity) || 0), 0),
230:       stores: [...new Set(products.map((p) => p.store_name).filter(Boolean))],
231:       classified,
232:     });
233: 
234:     this.db.transaction(() => {
235:       this.db.run(`INSERT INTO crm_warehouse_dispatches
236:         (id,arrival_id,arrival_client_id,card_id,status,attempts,payload_summary,created_at,updated_at)
237:         VALUES (?,?,?,?, 'SENDING',?,?,?,?)
238:         ON CONFLICT(card_id) DO UPDATE SET status='SENDING', attempts=?, updated_at=?`,
239:       id, arrivalId, arrivalClientId, cardId, attempts, summary, now, now,
240:       attempts, now);
241:     });
242: 
243:     let response: any;
244:     let httpStatus = 0;
245:     try {
246:       const controller = AbortSignal.timeout(20_000);
247:       const res = await fetch(`${this.apiBaseUrl()}${ENDPOINT_PATH}`, {
248:         method: 'POST',
249:         signal: controller as unknown as AbortSignal,
250:         headers: {
251:           'content-type': 'application/json',
252:           'x-api-key': this.apiKey(),
253:           'idempotency-key': cardId,
254:         },
255:         body: JSON.stringify(payload),
256:       });
257:       httpStatus = res.status;
258:       const text = await res.text().catch(() => '');
259:       try { response = text ? JSON.parse(text) : {}; } catch { response = {}; }
260:       if (!res.ok) {
261:         const message = String(response?.message || response?.error || `Warehouse HTTP ${res.status}`).slice(0, 500);
262:         throw new WarehouseDispatchError(response?.code || 'WAREHOUSE_REJECTED', message, res.status);
263:       }
264:     } catch (error) {
265:       if (error instanceof WarehouseDispatchError) {
```


<a id="s38"></a>
## S38 — `src/arrival-ingestion/shipmentDispatchService.ts`

SHA256 `7ccbed9631b95123f9cdb2f8e05cb4812899758a37610eb84fd5bcc94ca55edc` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/arrival-ingestion/shipmentDispatchService.ts)

```text
1: import { randomUUID } from 'node:crypto';
2: import type { QatafoDatabase } from '../db/database';
3: import { recordAdminAudit, type AdminAuditActor } from '../admin/audit';
4: import { ArrivalIngestionError } from './errors';
5: 
6: /**
7:  * Sends a Shipment Card to the Warehouse Core over the SAME integration
8:  * infrastructure used for Customer Arrival Cards (real server-to-server HTTPS,
9:  * x-api-key service auth, Idempotency-Key header). No mock.
10:  *
11:  * Configuration is shared with the customer-card sender:
12:  *   WAREHOUSE_API_URL, WAREHOUSE_API_KEY  (server-side only).
13:  *
14:  * Idempotency: the shipment code (SHP-...) is stable and is also sent as the
15:  * Idempotency-Key, so a double-send / retry resolves to the SAME Warehouse
16:  * Shipment (WSHP-...).
17:  */
18: 
19: export type ShipmentDispatchStatus = 'READY_TO_SEND' | 'SENDING' | 'SENT' | 'SEND_FAILED';
20: 
21: const ENDPOINT_PATH = '/api/v1/integrations/arrivals/shipments';
22: 
23: export class ShipmentDispatchError extends ArrivalIngestionError {
24:   constructor(public code: string, message: string, public httpStatus?: number) {
25:     // External/upstream failure -> never 401 to the admin UI (would force logout).
26:     super(code, message, 502);
27:     this.name = 'ShipmentDispatchError';
28:   }
29: }
30: 
31: export class ShipmentDispatchService {
32:   constructor(private readonly db: QatafoDatabase) {}
33: 
34:   isConfigured(): boolean {
35:     return Boolean(this.apiBaseUrl());
36:   }
37:   private apiBaseUrl(): string {
38:     return String(process.env.WAREHOUSE_API_URL || '').replace(/\/+$/, '');
39:   }
40:   private apiKey(): string {
41:     return String(process.env.WAREHOUSE_API_KEY || '').trim();
42:   }
43: 
44:   private getRow(shipmentCode: string) {
45:     return this.db.get<any>('SELECT * FROM crm_shipment_dispatches WHERE card_id=?', shipmentCode) ?? null;
46:   }
47: 
48:   status(shipmentId: string) {
49:     const s = this.db.get<any>('SELECT shipment_code FROM crm_shipments WHERE id=?', shipmentId);
50:     if (!s) return null;
51:     const row = this.getRow(s.shipment_code);
52:     return { configured: this.isConfigured(), ...(row || {}) };
53:   }
54: 
55:   /** Build the structured Shipment Card payload from the CRM shipment + cartons. */
56:   buildPayload(shipmentId: string) {
57:     const s = this.db.get<any>(
58:       `SELECT s.*, a.name arrival_name, a.status arrival_status
59:        FROM crm_shipments s JOIN crm_arrivals a ON a.id=s.arrival_id WHERE s.id=?`,
60:       shipmentId,
61:     );
62:     if (!s) throw new ArrivalIngestionError('SHIPMENT_NOT_FOUND', 'Envoi introuvable.', 404);
63:     const cartons = this.db.all<any>(
64:       'SELECT * FROM crm_shipment_cartons WHERE shipment_id=? ORDER BY carton_number ASC',
```

```text
170:       if (error instanceof ShipmentDispatchError) {
171:         this.markFailed(cardId, shipment.arrival_id, error.code, error.message, httpStatus, actor, shipmentId);
172:         throw error;
173:       }
174:       const message = (error instanceof Error ? error.message : 'Warehouse unavailable').slice(0, 500);
175:       const err = new ShipmentDispatchError('WAREHOUSE_UNAVAILABLE', message, 0);
176:       this.markFailed(cardId, shipment.arrival_id, err.code, message, 0, actor, shipmentId);
177:       throw err;
178:     }
179: 
180:     const warehouseShipmentId = String(response?.warehouse_shipment_id || response?.warehouseShipmentId || '').slice(0, 160);
181:     const sentAt = new Date().toISOString();
182:     this.db.transaction(() => {
183:       this.db.run(
184:         `UPDATE crm_shipment_dispatches SET status='SENT', warehouse_shipment_id=?, http_status=?,
185:            error_code=NULL, error_message=NULL, idempotency_key=?, sent_at=?, sent_by=?, updated_at=? WHERE card_id=?`,
186:         warehouseShipmentId || null, httpStatus, cardId, sentAt, actor.id, sentAt, cardId,
187:       );
188:       recordAdminAudit(this.db, actor, 'SHIPMENT_SENT_TO_WAREHOUSE', 'CRM_ARRIVALS', shipment.arrival_id, shipmentId, {
189:         shipmentCode: cardId, warehouseShipmentId, cartons: cartons.length, httpStatus,
190:       });
191:     });
192:     return this.getRow(cardId)!;
193:   }
194: 
195:   private markFailed(cardId: string, arrivalId: string, code: string, message: string, httpStatus: number, actor: AdminAuditActor, shipmentId: string) {
196:     const now = new Date().toISOString();
197:     this.db.transaction(() => {
198:       this.db.run(
199:         `UPDATE crm_shipment_dispatches SET status='SEND_FAILED', http_status=?, error_code=?, error_message=?, updated_at=? WHERE card_id=?`,
200:         httpStatus || null, code, message.slice(0, 500), now, cardId,
201:       );
202:       recordAdminAudit(this.db, actor, 'SHIPMENT_SEND_FAILED', 'CRM_ARRIVALS', arrivalId, shipmentId, {
203:         shipmentCode: cardId, errorCode: code, httpStatus,
204:       });
205:     });
206:   }
207: }
```


<a id="s39"></a>
## S39 — `src/arrival-ingestion/aiExtractionService.ts`

SHA256 `e1321474fc34c30db4480815b66ad871f3d4297f7b2de0d2aa1728c5c03b0fb0` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/arrival-ingestion/aiExtractionService.ts)

```text
1: import { randomUUID } from 'node:crypto';
2: import type { AiCompletionRequest, AiCompletionResult, AiResponsesProviderAdapter } from '../ai-core/contracts';
3: import { getZayroviAiCore } from '../ai-core/core';
4: import { AiProviderError } from '../ai-core/errors';
5: import { ARRIVAL_EXTRACTION_SCHEMA, ProductExtractionNormalizer } from './productExtractionNormalizer';
6: import { StoreExtractionStrategyRegistry } from './storeExtractionStrategy';
7: import type {
8:   AIExtractionService,
9:   ExtractionMessageParts,
10:   ExtractionRequestContext,
11: } from './types';
12: 
13: function buildMessageParts(
14:   context: ExtractionRequestContext,
15:   strategyRegistry = new StoreExtractionStrategyRegistry(),
16: ): ExtractionMessageParts {
17:   const instructions = strategyRegistry.resolve(context.store).buildInstructions(context);
18:   const content: ExtractionMessageParts['content'] = [{
19:     type: 'text',
20:     text: [
21:       `SOURCE_UNIT: ${context.unit.reference}`,
22:       `STORE: ${context.store.code}`,
23:       `SOURCE_TYPE: ${context.source.sourceType}`,
24:       context.unit.text ? `SOURCE_TEXT:\n${context.unit.text}` : 'SOURCE_TEXT: none; inspect the supplied visual source.',
25:     ].join('\n\n').slice(0, 240_000),
26:   }];
27:   for (const asset of context.unit.assets) {
28:     content.push({ type: 'text', text: `ASSET_ID: ${asset.id}\nASSET_LABEL: ${asset.label}` });
29:     content.push({
30:       type: 'image',
31:       id: asset.id,
32:       source: { type: 'base64', mediaType: asset.mimeType, data: asset.buffer.toString('base64') },
33:     });
34:   }
35:   return { instructions, content };
36: }
37: 
38: export class ZayroviAIExtractionService implements AIExtractionService {
39:   private readonly normalizer: ProductExtractionNormalizer;
40: 
41:   constructor(
42:     private readonly adapter: AiResponsesProviderAdapter = getZayroviAiCore().responses(),
43:     normalizer = new ProductExtractionNormalizer(),
44:     private readonly strategyRegistry = new StoreExtractionStrategyRegistry(),
45:   ) {
46:     this.normalizer = normalizer;
47:   }
48: 
49:   async extractUnit(context: ExtractionRequestContext, signal?: AbortSignal) {
50:     if (!this.adapter.isConfigured()) throw new Error('AI_EXTRACTION_NOT_CONFIGURED');
51:     const message = buildMessageParts(context, this.strategyRegistry);
52:     const request: AiCompletionRequest = {
53:       workload: 'arrival-ingestion',
54:       modelClass: 'default',
55:       context: {
56:         requestId: `arrival_extract_${randomUUID()}`,
57:         executionLane: 'active',
58:         sessionId: context.jobId,
59:         userIdHash: context.requestedByUserIdHash,
60:         promptVersion: 'arrival-ingestion-v1',
61:         policyVersion: 'evidence-required-v1',
62:       },
63:       instructions: message.instructions,
64:       messages: [{ role: 'user', content: message.content }],
65:       // Enough headroom for evidence-backed batches of ~50 line items without
66:       // forcing the model to summarize or silently truncate product records.
67:       maxOutputTokens: 20_000,
68:       temperature: 0,
69:       outputSchema: {
70:         name: 'zayrovi_arrival_product_extraction',
71:         schema: ARRIVAL_EXTRACTION_SCHEMA,
72:       },
73:     };
74:     const requestSignal = signal || AbortSignal.timeout(90_000);
75:     let result: AiCompletionResult;
76:     let compatibilityFallback = false;
77:     try {
78:       result = await this.adapter.complete(request, requestSignal);
79:     } catch (error) {
80:       // One bounded compatibility attempt is permitted only when the selected
81:       // runtime explicitly rejects structured-schema capability. Rate limits,
82:       // authentication, quota, model and transient errors are never retried.
83:       if (!(error instanceof AiProviderError) || error.code !== 'PROVIDER_CAPABILITY_UNSUPPORTED') throw error;
84:       compatibilityFallback = true;
85:       const fallbackRequest: AiCompletionRequest = {
86:         ...request,
87:         context: {
88:           ...request.context,
89:           requestId: `arrival_extract_compat_${randomUUID()}`,
90:           promptVersion: 'arrival-ingestion-v1-schema-instructions',
91:         },
92:         instructions: `${message.instructions}\n\nSTRUCTURED OUTPUT COMPATIBILITY MODE:\nReturn only one JSON object matching this exact JSON Schema. Do not add markdown or commentary.\n${JSON.stringify(ARRIVAL_EXTRACTION_SCHEMA)}`,
93:         outputSchema: undefined,
94:       };
95:       result = await this.adapter.complete(fallbackRequest, requestSignal);
96:     }
97:     const normalized = this.normalizer.parse(
98:       result.textBlocks.join(''),
99:       new Set(context.unit.assets.map((asset) => asset.id)),
100:       context.unit.text,
```


<a id="s40"></a>
## S40 — `src/purchasing/receipts.ts`

SHA256 `6d4d9144c68bf61d16a29f275721befba88499ac506c08db99d5fc53aa8be4c5` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/purchasing/receipts.ts)

```text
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
389: }
390: 
391: /** Le brouillon qui ne sera jamais affiché se jette à la corbeille *marquée*, pas supprimée. */
392: export function discardReceipt(db: QatafoDatabase, id: string, reason: string, actor: PurchasingActor, req?: any): Result<Record<string, any>> {
393:   const current = db.get<Record<string, any>>('SELECT * FROM goods_receipts WHERE id=?', String(id ?? '').trim());
394:   if (!current) return { ok: false, code: PURCHASING_ERRORS.RECEIPT_NOT_FOUND, message: 'Réception introuvable.' };
395:   if (current.status === 'POSTED') return { ok: false, code: PURCHASING_ERRORS.IMMUTABLE, message: RECEIPT_IMMUTABLE_MESSAGE };
396:   if (current.status === 'DISCARDED') return { ok: false, code: PURCHASING_ERRORS.ALREADY_DECIDED, message: 'Cette réception est déjà écartée : la décision n’est pas rejouable.' };
397:   const check = textField(reason, 'reason', 500);
```


<a id="s41"></a>
## S41 — `src/purchasing/orders.ts`

SHA256 `73ba040ce6ce627f9872f615c45875038c90e52294c97d2f2506be9e925b9829` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/purchasing/orders.ts)

```text
1: /**
2:  * ZAYROVI Purchasing (P2.3) — commandes d'achat et leurs lignes.
3:  *
4:  * Le cycle est celui d'un engagement, pas d'un brouillon partagé :
5:  * `DRAFT → SUBMITTED → APPROVED → (réceptions) → PARTIALLY_RECEIVED | RECEIVED`, avec
6:  * `CANCELLED` tant que rien n'est entré en stock. Quatre décisions de conception y sont écrites :
7:  *  • les totaux ne sont **jamais** stockés : `subtotal` / `total_tnd` sont des `SUM` lus sur les
8:  *  lignes — deux colonnes entretenues par deux écritures finissent fausses ;
9:  *  • une commande n'est éditable qu'en `DRAFT` : une commande soumise est ce que le fournisseur
10:  *  a vu, la modifier après coup serait réécrire l'engagement ;
11:  *  • le coût d'achat vit dans la **devise de la commande** avec un taux de conversion, et
12:  *  n'écrit jamais dans `products.final_price` (prérogative du moteur Prix, P1/P2.1) ;
13:  *  • chaque transition passe par `auditPurchasing` (donc `writeAuditEvent`) avec le verbe métier
14:  *  en note : `ACCESS_DENIED` et les décisions sont déjà dans le journal unique.
15:  */
16: import { randomUUID } from 'node:crypto';
17: import type { QatafoDatabase } from '../db/database';
18: import { nextSequenceNumber } from '../erp-core/sequences';
19: import { withSavepoint } from '../db/savepoint';
20: import { auditPurchasing, auditPurchasingTransition, purchasingContext, type PurchasingActor } from './audit';
21: import {
22:   MAX_LINES_PER_ORDER, PO_LINE_STATES, PO_STATUSES, PURCHASING_ERRORS, type PurchaseOrderStatus,
23: } from './types';
24: import {
25:   currencyField, exchangeRateField, invalid, isIdentifier, lineQuantityField, paginationOf,
26:   propagate, sortOf, textField, unitCostField,
27: } from './validation';
28: import { round2, type PurchasingResult } from './suppliers';
29: 
30: export type Result<T> = PurchasingResult<T>;
31: 
32: /** Une ligne d'achat = produit (+ variante optionnelle), quantité, coût unitaire, description libre. */
33: export interface OrderLineInput {
34:   product_id: string;
35:   variant_id: string | null;
36:   description: string;
37:   quantity_ordered: number;
38:   unit_cost: number;
39: }
40: 
41: /** Ce que la commande peut recevoir comme statut explicite ; le reste est dérivé par `receipts.ts`. */
42: export const PO_EDITABLE_STATUS: PurchaseOrderStatus = 'DRAFT';
43: 
44: const ORDER_SELECT = `
45:   SELECT po.id, po.po_number, po.supplier_id, po.status, po.currency, po.exchange_rate, po.note,
46:          po.arrival_id, po.requested_by, po.requested_at, po.approved_by, po.approved_at,
47:          po.cancelled_by, po.cancelled_at, po.cancellation_reason, po.rejection_reason, po.created_at, po.updated_at,
48:          s.name AS supplier_name, s.code AS supplier_code,
49:          a.name AS arrival_name, a.status AS arrival_status,
50:          (SELECT COUNT(*) FROM purchase_order_lines l WHERE l.purchase_order_id = po.id) AS lines_count,
51:          (SELECT COALESCE(SUM(l.quantity_ordered * l.unit_cost), 0) FROM purchase_order_lines l WHERE l.purchase_order_id = po.id) AS subtotal,
52:          (SELECT COALESCE(SUM(l.quantity_ordered), 0) FROM purchase_order_lines l WHERE l.purchase_order_id = po.id) AS ordered_units,
53:          (SELECT COALESCE(SUM(rl.quantity), 0)
54:             FROM goods_receipt_lines rl JOIN goods_receipts r ON r.id = rl.receipt_id AND r.status = 'POSTED'
55:             WHERE rl.purchase_order_line_id IN (SELECT id FROM purchase_order_lines WHERE purchase_order_id = po.id)
56:               AND rl.quality IN ('GOOD','DAMAGED')) AS received_units
57:   FROM purchase_orders po
58:   JOIN suppliers s ON s.id = po.supplier_id
59:   LEFT JOIN crm_arrivals a ON a.id = po.arrival_id`;
60: 
61: const ORDER_SORTS = ['po_number', 'status', 'created_at', 'updated_at', 'supplier_name', 'subtotal'] as const;
62: const ORDER_SORT_EXPRESSIONS: Record<string, string> = {
63:   po_number: 'po.po_number', status: 'po.status', created_at: 'po.created_at',
64:   updated_at: 'po.updated_at', supplier_name: 's.name', subtotal: 'subtotal',
65: };
66: 
```

```text
260:   if (body.po_number !== undefined && String(body.po_number) !== String(current.po_number)) {
261:     return { ok: false, code: PURCHASING_ERRORS.IMMUTABLE, message: '« po_number » est attribué par la numérotation et ne se modifie pas.', details: [{ field: 'po_number', reason: 'IMMUTABLE' }] };
262:   }
263:   const patch: Record<string, unknown> = {};
264:   if (body.supplier_id !== undefined) {
265:     const supplierId = String(body.supplier_id).trim();
266:     if (!isIdentifier(supplierId)) return invalid('« supplier_id » est un identifiant requis.', [{ field: 'supplier_id', reason: 'REQUIRED' }]);
267:     const supplier = db.get<{ id: string; status: string }>('SELECT id,status FROM suppliers WHERE id=?', supplierId);
268:     if (!supplier) return { ok: false, code: PURCHASING_ERRORS.SUPPLIER_NOT_FOUND, message: 'Fournisseur introuvable.', details: [{ field: 'supplier_id', reason: 'FK' }] };
269:     if (supplier.status !== 'ACTIVE') return { ok: false, code: PURCHASING_ERRORS.CONFLICT, message: 'Le fournisseur visé est inactif.', details: [{ field: 'supplier_id', reason: 'STATUS' }] };
270:     patch.supplier_id = supplier.id;
271:   }
272:   if (body.currency !== undefined) {
273:     const check = currencyField(body.currency);
274:     if (!check.ok) return propagate(check);
275:     patch.currency = check.value;
276:   }
277:   if (body.exchange_rate !== undefined) {
278:     const check = exchangeRateField(body.exchange_rate);
279:     if (!check.ok) return propagate(check);
280:     patch.exchange_rate = check.value;
281:   }
282:   if (body.note !== undefined) {
283:     const check = textField(body.note, 'note', 1000);
284:     if (!check.ok) return propagate(check);
285:     patch.note = check.value;
286:   }
287:   if (body.arrival_id !== undefined) {
288:     const check = resolveArrival(db, body.arrival_id);
289:     if (!check.ok) return propagate<Record<string, any>>(check);
290:     patch.arrival_id = check.value ?? null;
291:   }
292:   const linesCheck = body.lines !== undefined ? parseLines(db, body.lines) : null;
293:   if (linesCheck && !linesCheck.ok) return propagate<Record<string, any>>(linesCheck);
294:   const replacement = linesCheck ? (linesCheck.value as OrderLineInput[]) : null;
295: 
296:   const now = new Date().toISOString();
297:   patch.updated_at = now;
298:   patch.updated_by = actor.id;
299:   const before = db.get<Record<string, any>>('SELECT * FROM purchase_orders WHERE id=?', current.id);
300:   const beforeLines = db.all<any>('SELECT product_id,variant_id,quantity_ordered,unit_cost FROM purchase_order_lines WHERE purchase_order_id=?', current.id);
301:   withSavepoint(db, 'po_update', () => {
302:     const columns = Object.keys(patch);
303:     db.run(`UPDATE purchase_orders SET ${columns.map((column) => `${column}=?`).join(', ')} WHERE id=?`,
304:       ...columns.map((column) => patch[column]), current.id);
305:     if (replacement) {
306:       db.run('DELETE FROM purchase_order_lines WHERE purchase_order_id=?', current.id);
307:       insertLines(db, current.id, replacement, now);
308:     }
309:   });
310:   auditPurchasing(db, {
311:     actor, action: 'UPDATE', resourceType: 'purchase_order', resourceId: current.id,
312:     before, after: { ...(db.get<Record<string, any>>('SELECT * FROM purchase_orders WHERE id=?', current.id) ?? {}) },
313:     note: replacement ? { lines_replaced: replacement.length, lines_before: beforeLines.length } : null,
314:     context: purchasingContext(db, req),
315:   });
316:   return getOrder(db, current.id);
317: }
318: 
319: /** Table de ce qui est permis, sinon la raison du refus : aucune transition « par confiance ». */
320: const TRANSITIONS: Record<string, { from: PurchaseOrderStatus[]; to: PurchaseOrderStatus; verb: 'SUBMIT' | 'APPROVE' | 'REJECT' | 'CANCEL' }> = {
321:   submit: { from: ['DRAFT'], to: 'SUBMITTED', verb: 'SUBMIT' },
322:   approve: { from: ['SUBMITTED'], to: 'APPROVED', verb: 'APPROVE' },
323:   reject: { from: ['SUBMITTED'], to: 'DRAFT', verb: 'REJECT' },
324:   cancel: { from: ['DRAFT', 'SUBMITTED', 'APPROVED'], to: 'CANCELLED', verb: 'CANCEL' },
325: };
326: 
327: function runTransition(
328:   db: QatafoDatabase,
329:   id: string,
330:   verb: keyof typeof TRANSITIONS,
```


<a id="s42"></a>
## S42 — `src/inventory/stock.ts`

SHA256 `e97b22440f49b435a9ab29fa55b78f918a9e27c87f41fbb3e84565bc3ead1fb6` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/inventory/stock.ts)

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
```

```text
170:     : db.get<{ id: string; name: string }>('SELECT id, name FROM products WHERE product_code=? COLLATE NOCASE', String(input.productCode));
171:   if (!product) return fail(INVENTORY_ERRORS.PRODUCT_NOT_FOUND, 'Produit introuvable : le stock ne crée pas de fiche produit.');
172:   if (input.variantId) {
173:     const variant = db.get<{ id: string, product_id: string }>(
174:       'SELECT id, product_id FROM catalogue_variants WHERE id=?', String(input.variantId));
175:     if (!variant) return fail(INVENTORY_ERRORS.VALIDATION, 'Variante introuvable pour ce produit.');
176:     if (variant.product_id !== product.id) return fail(INVENTORY_ERRORS.VALIDATION, 'Cette variante n’appartient pas au produit indiqué.');
177:   }
178:   const location = String(input.location || 'MAIN').toUpperCase();
179:   const clash = db.get<{ id: string }>(
180:     `SELECT id FROM inventory_stock_items WHERE product_id=? AND COALESCE(variant_id,'')=? AND location=?`,
181:     product.id, input.variantId ?? '', location,
182:   );
183:   if (clash) return fail(INVENTORY_ERRORS.DUPLICATE, `Une ligne de stock existe déjà pour ce produit à l’emplacement ${location}.`);
184:   const now = new Date().toISOString();
185:   const id = `stki_${randomUUID()}`;
186:   const quantity = Math.max(0, Math.min(MAX_MOVEMENT_QUANTITY, Number(input.quantity) || 0));
187:   const reorderPoint = Math.max(0, Math.min(MAX_MOVEMENT_QUANTITY, Number(input.reorderPoint) || 0));
188:   withSavepoint(db, 'stock_create', () => {
189:     db.run(`INSERT INTO inventory_stock_items
190:       (id,product_id,variant_id,location,quantity,reorder_point,status,last_movement_at,created_at,updated_at,created_by,updated_by)
191:       VALUES (?,?,?,?,?,?, 'ACTIVE', ?,?,?,?,?)`,
192:     id, product.id, input.variantId ?? null, location, quantity, reorderPoint,
193:     quantity > 0 ? now : null, now, now, input.actor.id ?? null, input.actor.id ?? null);
194:     if (quantity > 0) {
195:       db.run(`INSERT INTO inventory_stock_movements
196:         (id,item_id,product_id,variant_id,location,direction,quantity,signed_quantity,balance_before,balance_after,
197:          reason,note,reference_type,reference_id,stocktake_id,idempotency_key,performed_by,performed_by_employee_id,created_at)
198:         VALUES (?,?,?,?,?, 'IN', ?,?,0,?, 'OPENING_BALANCE','Quantité d’ouverture de la ligne',NULL,NULL,NULL,NULL,?,NULL,?)`,
199:       `stkm_${randomUUID()}`, id, product.id, input.variantId ?? null, location, quantity, quantity, quantity,
200:       input.actor.id ?? null, now);
201:     }
202:   });
203:   const item = getStockItem(db, id);
204:   if (!item) return fail(INVENTORY_ERRORS.NOT_FOUND, 'Ligne créée mais relue vide : vérifier la base.');
205:   auditInventory(db, {
206:     actor: input.actor, action: 'CREATE', resourceType: 'stock_item', resourceId: id,
207:     before: null, after: { product_id: product.id, location, quantity, reorder_point: reorderPoint },
208:     context: input.context ?? null,
209:   });
210:   return { ok: true, value: item };
211: }
212: 
213: export interface UpdateItemInput {
214:   reorderPoint?: unknown;
215:   status?: unknown;
216:   actor: InventoryActor;
217:   context?: InventoryAuditInput['context'];
218: }
219: 
220: /**
221:  * Ce qu'une ligne accepte d'être édité à la main : le point de commande et l'archivage.
222:  * La quantité n'est PAS éditable ici (elle se meut), l'emplacement non plus (il fait
223:  * l'identité de la ligne — le changer serait créer une autre ligne).
224:  */
225: export function updateStockItem(db: QatafoDatabase, id: string, input: UpdateItemInput): Result<Record<string, any>> {
226:   const before = db.get<Record<string, any>>(
227:     'SELECT id, product_id, variant_id, location, quantity, reorder_point, status FROM inventory_stock_items WHERE id=?', id);
228:   if (!before) return fail(INVENTORY_ERRORS.ITEM_NOT_FOUND, 'Ligne de stock introuvable.');
229:   const patch: Record<string, unknown> = {};
230:   if (input.reorderPoint !== undefined) {
231:     const value = Number(input.reorderPoint);
232:     if (!Number.isInteger(value) || value < 0 || value > MAX_MOVEMENT_QUANTITY) {
233:       return fail(INVENTORY_ERRORS.VALIDATION, '« point_de_commande » doit être un entier positif ou nul.');
234:     }
235:     patch.reorder_point = value;
236:   }
237:   if (input.status !== undefined) {
238:     const status = String(input.status).trim().toUpperCase();
239:     if (status !== 'ACTIVE' && status !== 'ARCHIVED') return fail(INVENTORY_ERRORS.VALIDATION, '« statut » doit valoir ACTIVE ou ARCHIVED.');
240:     if (status === 'ARCHIVED' && Number(before.quantity) > 0) {
241:       return fail(INVENTORY_ERRORS.CONFLICT, 'Une ligne encore approvisionnée ne s’archive pas : soldez-la d’abord, l’historique reste intact.');
242:     }
243:     patch.status = status;
244:   }
245:   if (!Object.keys(patch).length) return { ok: true, value: before };
246:   const now = new Date().toISOString();
247:   db.run(`UPDATE inventory_stock_items SET ${Object.keys(patch).map((column) => `${column}=?`).join(', ')}, updated_at=?, updated_by=? WHERE id=?`,
248:     ...Object.values(patch), now, input.actor.id ?? null, id);
249:   auditInventory(db, {
250:     actor: input.actor, action: 'UPDATE', resourceType: 'stock_item', resourceId: id,
```


<a id="s43"></a>
## S43 — `src/catalogue/localSale.ts`

SHA256 `84b064b583185e3fd0cd829cebba9d09e3331e4889f9a449693f8f9229463ab1` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/catalogue/localSale.ts)

```text
1: import type { QatafoDatabase } from '../db/database';
2: import { recordMovement } from '../inventory/stock';
3: 
4: export class CatalogueSaleError extends Error {
5:   constructor(public code: string, message: string) {
6:     super(message);
7:   }
8: }
9: export const catalogId = (externalId?: string | null) =>
10:   externalId?.startsWith('catalog-') ? externalId.slice(8) : null;
11: 
12: /** Validate against the existing catalogue and inventory; never infer stock from an image. */
13: export function inspectCatalogueSale(
14:   db: QatafoDatabase,
15:   id: string,
16:   size = '',
17:   color = '',
18:   quantity = 1
19: ) {
20:   const product = db.get<any>(
21:     "SELECT * FROM products WHERE id=? AND status='ACTIVE'",
22:     id
23:   );
24:   if (!product || !(product.final_price > 0))
25:     throw new CatalogueSaleError(
26:       'PRODUCT_UNAVAILABLE',
27:       'Produit indisponible.'
28:     );
29:   if (product.stock_status === 'OUT_OF_STOCK')
30:     throw new CatalogueSaleError('OUT_OF_STOCK', 'Produit épuisé.');
31:   const variants = db.all<any>(
32:     "SELECT * FROM catalogue_variants WHERE product_id=? AND status='ACTIVE'",
33:     id
34:   );
35:   let variant: any = null;
36:   if (variants.length) {
37:     for (const [key, value] of [
38:       ['size', size],
39:       ['color', color],
40:     ]) {
41:       const choices = new Set(variants.map((v) => v[key]).filter(Boolean));
42:       if (choices.size > 1 && !value)
43:         throw new CatalogueSaleError(
44:           'SELECTION_REQUIRED',
45:           'Choisissez la taille et la couleur disponibles.'
46:         );
47:     }
48:     variant = variants.find(
49:       (v) => (!size || v.size === size) && (!color || v.color === color)
50:     );
51:     if (!variant)
52:       throw new CatalogueSaleError(
53:         'VARIANT_UNAVAILABLE',
54:         'Cette taille ou couleur n’est pas disponible.'
55:       );
56:   } else if (size || color) {
57:     throw new CatalogueSaleError(
58:       'VARIANT_UNAVAILABLE',
59:       'Cette sélection n’est pas déclarée dans le catalogue.'
60:     );
61:   }
62:   const stocks = db.all<any>(
63:     "SELECT * FROM inventory_stock_items WHERE product_id=? AND variant_id IS ? AND status='ACTIVE' ORDER BY location,id",
64:     id,
65:     variant?.id || null
66:   );
67:   const available = stocks.length
68:     ? stocks.reduce((sum, row) => sum + row.quantity, 0)
69:     : id.startsWith('product_official_')
70:     ? 0
71:     : null;
72:   if (available !== null && quantity > available)
73:     throw new CatalogueSaleError(
74:       'INSUFFICIENT_STOCK',
75:       `Quantité indisponible : ${available} pièce(s) restante(s) pour ce choix.`
76:     );
77:   return { product, variant, stocks, available };
78: }
79: 
80: /** Called inside the existing order transaction. OUT = reservation, not a paid/completed sale. */
81: export function reserveCatalogueSale(
82:   db: QatafoDatabase,
83:   item: {
84:     id?: string;
85:     externalId?: string | null;
```


<a id="s44"></a>
## S44 — `src/catalogue/bootstrap.ts`

SHA256 `bd5593bba90303aa1b136f48751be70d0bb0be229bab556d26b719f00fa2965e` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/catalogue/bootstrap.ts)

```text
1: /**
2:  * ZAYROVI Catalogue (P2.1) — schema + bootstrap.
3:  *
4:  * Database rules this file obeys (lessons already paid for in P1):
5:  *   • additive only: `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`,
6:  *     `ALTER TABLE … ADD COLUMN` on a column that is missing. Nothing is renamed,
7:  *     dropped or rewritten — the existing `products`/`brands` rows and every consumer
8:  *     of them (storefront, cart, promotions, AI search, order_items) keep working;
9:  *   • multi-statement DDL goes through `db.runSchema()` (`db.run()` is
10:  *     `prepare().run()`, i.e. ONE statement only — that silently created a single table
11:  *     in P1 and is exactly what this phase must not reintroduce);
12:  *   • idempotent: a fresh database, an existing database and a repeated boot all end in
13:  *     the same shape (asserted in tests/catalogue-foundation.test.ts);
14:  *   • ERP Core is reused, never duplicated: numbering from `erp_sequences`, grants from
15:  *     `erp_role_permissions`, audit from `writeAuditEvent`, events derived by that writer.
16:  *
17:  * `products` gains (all NULLable, so no existing row is rewritten):
18:  *   product_code (PRD-nnnnnn, unique), slug (unique), category_id (FK), product_type,
19:  *   created_by / updated_by (admin_users ids, for audit attribution).
20:  * A variant — not the product — carries the SKU, because a product is not the unit.
21:  */
22: import type { QatafoDatabase } from '../db/database';
23: import { ensureSequencesSchema } from '../erp-core/sequences';
24: import { seedCataloguePermissions } from './permissions';
25: 
26: /** Catalogue numbering, inside the shared sequence table (no second generator). */
27: export const CATALOGUE_SEQUENCES = [
28:   { key: 'product_code', prefix: 'PRD', padding: 6, yearScoped: 0, description: 'Code produit lisible, référencé par les autres modules' },
29:   { key: 'variant_sku', prefix: 'SKU', padding: 6, yearScoped: 0, description: 'SKU généré quand le catalogueur n’en impose pas un' },
30: ] as const;
31: 
32: export const CATALOGUE_SCHEMA_SQL = `
33: CREATE TABLE IF NOT EXISTS catalogue_categories (
34:   id TEXT PRIMARY KEY,
35:   name TEXT NOT NULL,
36:   slug TEXT NOT NULL UNIQUE,
37:   parent_id TEXT REFERENCES catalogue_categories(id) ON DELETE SET NULL,
38:   status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT','ACTIVE','ARCHIVED')),
39:   sort_order INTEGER NOT NULL DEFAULT 100,
40:   description TEXT NOT NULL DEFAULT '',
41:   created_at TEXT NOT NULL,
42:   updated_at TEXT NOT NULL
43: );
44: CREATE INDEX IF NOT EXISTS idx_catalogue_categories_parent ON catalogue_categories(parent_id, sort_order);
45: CREATE INDEX IF NOT EXISTS idx_catalogue_categories_status ON catalogue_categories(status, sort_order);
46: 
47: CREATE TABLE IF NOT EXISTS catalogue_variants (
48:   id TEXT PRIMARY KEY,
49:   product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
50:   sku TEXT NOT NULL,
51:   barcode TEXT,
52:   size TEXT,
53:   color TEXT,
54:   status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT','ACTIVE','ARCHIVED')),
55:   sort_order INTEGER NOT NULL DEFAULT 100,
56:   created_at TEXT NOT NULL,
57:   updated_at TEXT NOT NULL,
58:   created_by TEXT,
59:   updated_by TEXT
60: );
61: CREATE INDEX IF NOT EXISTS idx_catalogue_variants_product ON catalogue_variants(product_id, sort_order);
62: CREATE UNIQUE INDEX IF NOT EXISTS idx_catalogue_variants_sku ON catalogue_variants(sku COLLATE NOCASE);
63: 
64: CREATE TABLE IF NOT EXISTS catalogue_media (
65:   id TEXT PRIMARY KEY,
66:   product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
67:   variant_id TEXT REFERENCES catalogue_variants(id) ON DELETE CASCADE,
68:   media_type TEXT NOT NULL DEFAULT 'IMAGE' CHECK (media_type IN ('IMAGE','VIDEO','DOCUMENT')),
69:   url TEXT NOT NULL,
70:   alt_text TEXT NOT NULL DEFAULT '',
71:   sort_order INTEGER NOT NULL DEFAULT 100,
72:   is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0,1)),
73:   created_at TEXT NOT NULL,
74:   updated_at TEXT NOT NULL
75: );
76: CREATE INDEX IF NOT EXISTS idx_catalogue_media_product ON catalogue_media(product_id, is_primary DESC, sort_order);
77: CREATE INDEX IF NOT EXISTS idx_catalogue_media_variant ON catalogue_media(variant_id, sort_order);
78: 
79: CREATE TABLE IF NOT EXISTS catalogue_attributes (
80:   id TEXT PRIMARY KEY,
81:   attribute_key TEXT NOT NULL UNIQUE,
82:   label TEXT NOT NULL,
83:   data_type TEXT NOT NULL DEFAULT 'TEXT' CHECK (data_type IN ('TEXT','NUMBER','BOOLEAN','SELECT')),
84:   applies_to TEXT NOT NULL DEFAULT 'variant' CHECK (applies_to IN ('product','variant')),
85:   options TEXT NOT NULL DEFAULT '[]',
86:   status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT','ACTIVE','ARCHIVED')),
87:   sort_order INTEGER NOT NULL DEFAULT 100,
88:   created_at TEXT NOT NULL,
89:   updated_at TEXT NOT NULL
90: );
91: 
92: CREATE TABLE IF NOT EXISTS catalogue_attribute_values (
93:   id TEXT PRIMARY KEY,
94:   attribute_key TEXT NOT NULL,
95:   product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
96:   variant_id TEXT REFERENCES catalogue_variants(id) ON DELETE CASCADE,
97:   value_text TEXT NOT NULL DEFAULT '',
98:   created_at TEXT NOT NULL,
99:   updated_at TEXT NOT NULL,
100:   UNIQUE (attribute_key, product_id, variant_id)
```


<a id="s45"></a>
## S45 — `src/inventory/bootstrap.ts`

SHA256 `82d134d44e4362acdec545c01d2bb6a9b9e80fe283e1495f90419f92c1dc9c11` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/inventory/bootstrap.ts)

```text
33: 
34: export const INVENTORY_SCHEMA_SQL = `
35: CREATE TABLE IF NOT EXISTS inventory_stock_items (
36:   id TEXT PRIMARY KEY,
37:   product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
38:   variant_id TEXT REFERENCES catalogue_variants(id) ON DELETE SET NULL,
39:   location TEXT NOT NULL DEFAULT 'MAIN',
40:   quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
41:   reorder_point INTEGER NOT NULL DEFAULT 0 CHECK (reorder_point >= 0),
42:   status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','ARCHIVED')),
43:   last_movement_at TEXT,
44:   created_at TEXT NOT NULL,
45:   updated_at TEXT NOT NULL,
46:   created_by TEXT,
47:   updated_by TEXT
48: );
49: -- Une ligne par (produit, variante, emplacement). La variante est optionnelle, donc
50: -- l'unicité passe par un index d'expression : en SQL, deux NULL ne sont jamais égaux,
51: -- et un UNIQUE (…, variant_id, …) aurait laissé créer deux lignes « sans variante ».
52: CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_item_identity
53:   ON inventory_stock_items(product_id, COALESCE(variant_id, ''), location COLLATE NOCASE);
54: CREATE INDEX IF NOT EXISTS idx_inventory_item_location ON inventory_stock_items(location, status, updated_at);
55: CREATE INDEX IF NOT EXISTS idx_inventory_item_product ON inventory_stock_items(product_id, status);
56: CREATE TABLE IF NOT EXISTS inventory_stocktakes (
57:   id TEXT PRIMARY KEY,
58:   code TEXT NOT NULL UNIQUE,
59:   location TEXT NOT NULL DEFAULT 'MAIN',
60:   status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN (${quoteList(STOCKTAKE_STATUSES)})),
61:   note TEXT NOT NULL DEFAULT '',
62:   started_at TEXT,
63:   submitted_at TEXT,
64:   decided_at TEXT,
65:   created_by TEXT,
66:   decided_by TEXT,
67:   rejection_reason TEXT,
68:   created_at TEXT NOT NULL,
69:   updated_at TEXT NOT NULL
70: );
71: CREATE INDEX IF NOT EXISTS idx_inventory_stocktake_status ON inventory_stocktakes(status, created_at DESC);
72: CREATE INDEX IF NOT EXISTS idx_inventory_stocktake_location ON inventory_stocktakes(location, status);
73: CREATE TABLE IF NOT EXISTS inventory_stock_movements (
74:   id TEXT PRIMARY KEY,
75:   item_id TEXT NOT NULL REFERENCES inventory_stock_items(id) ON DELETE RESTRICT,
76:   product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
77:   variant_id TEXT REFERENCES catalogue_variants(id) ON DELETE SET NULL,
78:   location TEXT NOT NULL DEFAULT 'MAIN',
79:   direction TEXT NOT NULL CHECK (direction IN (${quoteList(MOVEMENT_DIRECTIONS)})),
80:   quantity INTEGER NOT NULL CHECK (quantity > 0),
81:   signed_quantity INTEGER NOT NULL,
82:   balance_before INTEGER NOT NULL,
83:   balance_after INTEGER NOT NULL,
84:   reason TEXT NOT NULL CHECK (reason IN (${quoteList(MOVEMENT_REASONS)})),
85:   note TEXT NOT NULL DEFAULT '',
86:   reference_type TEXT,
87:   reference_id TEXT,
88:   stocktake_id TEXT REFERENCES inventory_stocktakes(id) ON DELETE SET NULL,
89:   idempotency_key TEXT,
90:   performed_by TEXT,
91:   performed_by_employee_id TEXT,
92:   created_at TEXT NOT NULL
93: );
94: -- Un double-clic ne doit pas créer deux réceptions : la clé d'idempotence est unique
95: -- quand elle est fournie (les NULL restent multiples, comme pour les mouvements libres).
96: CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_movement_idempotency
97:   ON inventory_stock_movements(idempotency_key) WHERE idempotency_key IS NOT NULL;
98: CREATE INDEX IF NOT EXISTS idx_inventory_movement_item ON inventory_stock_movements(item_id, created_at DESC);
99: CREATE INDEX IF NOT EXISTS idx_inventory_movement_product ON inventory_stock_movements(product_id, created_at DESC);
100: CREATE INDEX IF NOT EXISTS idx_inventory_movement_stocktake ON inventory_stock_movements(stocktake_id);
101: CREATE TABLE IF NOT EXISTS inventory_stocktake_lines (
102:   id TEXT PRIMARY KEY,
103:   stocktake_id TEXT NOT NULL REFERENCES inventory_stocktakes(id) ON DELETE CASCADE,
104:   item_id TEXT NOT NULL REFERENCES inventory_stock_items(id) ON DELETE RESTRICT,
105:   expected_quantity INTEGER NOT NULL,
106:   counted_quantity INTEGER CHECK (counted_quantity IS NULL OR counted_quantity >= 0),
107:   variance INTEGER NOT NULL DEFAULT 0,
108:   comment TEXT NOT NULL DEFAULT '',
109:   counted_at TEXT,
110:   counted_by TEXT,
111:   created_at TEXT NOT NULL,
112:   updated_at TEXT NOT NULL,
113:   UNIQUE (stocktake_id, item_id)
114: );
```


<a id="s46"></a>
## S46 — `src/purchasing/bootstrap.ts`

SHA256 `2b2c720b026d8cf89f1869e4afb2741d98471a8b3a0744d52536401dc26a0b7f` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/purchasing/bootstrap.ts)

```text
32: 
33: export const PURCHASING_SCHEMA_SQL = `
34: CREATE TABLE IF NOT EXISTS suppliers (
35:   id TEXT PRIMARY KEY,
36:   code TEXT NOT NULL UNIQUE,
37:   name TEXT NOT NULL,
38:   contact_name TEXT NOT NULL DEFAULT '',
39:   phone TEXT NOT NULL DEFAULT '',
40:   email TEXT NOT NULL DEFAULT '',
41:   address TEXT NOT NULL DEFAULT '',
42:   currency TEXT NOT NULL DEFAULT 'TND' CHECK (currency IN (${quoteList(PURCHASE_CURRENCIES)})),
43:   payment_terms TEXT NOT NULL DEFAULT '',
44:   lead_time_days INTEGER NOT NULL DEFAULT 7 CHECK (lead_time_days BETWEEN 0 AND 3650),
45:   status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN (${quoteList(SUPPLIER_STATUSES)})),
46:   notes TEXT NOT NULL DEFAULT '',
47:   created_at TEXT NOT NULL,
48:   updated_at TEXT NOT NULL,
49:   created_by TEXT,
50:   updated_by TEXT
51: );
52: -- Deux fournisseurs au même nom (à la casse près) seraient deux fiches pour un seul
53: -- interlocuteur : l'unicité est une règle de base, pas une vérification d'écran.
54: CREATE UNIQUE INDEX IF NOT EXISTS idx_suppliers_name_unique ON suppliers(name COLLATE NOCASE);
55: CREATE INDEX IF NOT EXISTS idx_suppliers_status ON suppliers(status, name COLLATE NOCASE);
56: 
57: CREATE TABLE IF NOT EXISTS purchase_orders (
58:   id TEXT PRIMARY KEY,
59:   po_number TEXT NOT NULL UNIQUE,
60:   supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
61:   status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN (${quoteList(PO_STATUSES)})),
62:   currency TEXT NOT NULL DEFAULT 'TND' CHECK (currency IN (${quoteList(PURCHASE_CURRENCIES)})),
63:   exchange_rate REAL NOT NULL DEFAULT 1 CHECK (exchange_rate > 0),
64:   note TEXT NOT NULL DEFAULT '',
65:   -- Lien additif vers l'arrivage CRM : aucune colonne n'a été ajoutée côté CRM.
66:   arrival_id TEXT REFERENCES crm_arrivals(id) ON DELETE SET NULL,
67:   requested_by TEXT,
68:   requested_at TEXT,
69:   approved_by TEXT,
70:   approved_at TEXT,
71:   cancelled_by TEXT,
72:   cancelled_at TEXT,
73:   cancellation_reason TEXT,
74:   rejection_reason TEXT,
75:   created_at TEXT NOT NULL,
76:   updated_at TEXT NOT NULL,
77:   created_by TEXT,
78:   updated_by TEXT
79: );
80: CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON purchase_orders(status, created_at DESC);
81: CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier ON purchase_orders(supplier_id, status);
82: CREATE INDEX IF NOT EXISTS idx_purchase_orders_arrival ON purchase_orders(arrival_id);
83: 
84: CREATE TABLE IF NOT EXISTS purchase_order_lines (
85:   id TEXT PRIMARY KEY,
86:   purchase_order_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
87:   product_id TEXT REFERENCES products(id) ON DELETE RESTRICT,
88:   variant_id TEXT REFERENCES catalogue_variants(id) ON DELETE SET NULL,
89:   description TEXT NOT NULL DEFAULT '',
90:   quantity_ordered INTEGER NOT NULL CHECK (quantity_ordered > 0 AND quantity_ordered <= 100000),
91:   unit_cost REAL NOT NULL DEFAULT 0 CHECK (unit_cost >= 0 AND unit_cost <= 1000000),
92:   created_at TEXT NOT NULL,
93:   updated_at TEXT NOT NULL
94: );
95: CREATE INDEX IF NOT EXISTS idx_po_line_order ON purchase_order_lines(purchase_order_id, created_at);
96: -- Un produit (ou produit+variante) ne se commande pas deux fois dans la même commande : sans
97: -- cette contrainte, la réception devrait additionner des lignes à la main — et une colonne NULL
98: -- dans un UNIQUE ne protège rien, d'où l'index d'expression avec COALESCE (leçon P2.1/P2.2).
99: CREATE UNIQUE INDEX IF NOT EXISTS idx_po_line_product_unique
100:   ON purchase_order_lines(purchase_order_id, product_id, COALESCE(variant_id,''));
101: CREATE INDEX IF NOT EXISTS idx_po_line_product ON purchase_order_lines(product_id);
102: 
103: CREATE TABLE IF NOT EXISTS goods_receipts (
104:   id TEXT PRIMARY KEY,
105:   receipt_number TEXT NOT NULL UNIQUE,
106:   purchase_order_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE RESTRICT,
107:   arrival_id TEXT REFERENCES crm_arrivals(id) ON DELETE SET NULL,
108:   status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN (${quoteList(RECEIPT_STATUSES)})),
109:   location TEXT NOT NULL DEFAULT 'MAIN',
110:   note TEXT NOT NULL DEFAULT '',
111:   received_at TEXT,
112:   posted_at TEXT,
113:   posted_by TEXT,
114:   discard_reason TEXT,
115:   created_at TEXT NOT NULL,
116:   updated_at TEXT NOT NULL,
117:   created_by TEXT,
118:   updated_by TEXT
119: );
120: CREATE INDEX IF NOT EXISTS idx_goods_receipts_order ON goods_receipts(purchase_order_id, created_at DESC);
121: CREATE INDEX IF NOT EXISTS idx_goods_receipts_status ON goods_receipts(status, created_at DESC);
122: 
123: CREATE TABLE IF NOT EXISTS goods_receipt_lines (
124:   id TEXT PRIMARY KEY,
125:   receipt_id TEXT NOT NULL REFERENCES goods_receipts(id) ON DELETE CASCADE,
126:   purchase_order_line_id TEXT NOT NULL REFERENCES purchase_order_lines(id) ON DELETE RESTRICT,
127:   product_id TEXT REFERENCES products(id) ON DELETE RESTRICT,
128:   quantity INTEGER NOT NULL CHECK (quantity > 0 AND quantity <= 100000),
129:   quality TEXT NOT NULL DEFAULT 'GOOD' CHECK (quality IN (${quoteList(RECEIPT_QUALITIES)})),
130:   quality_note TEXT NOT NULL DEFAULT '',
131:   created_at TEXT NOT NULL,
132:   updated_at TEXT NOT NULL
133: );
134: CREATE INDEX IF NOT EXISTS idx_receipt_line_parent ON goods_receipt_lines(receipt_id);
135: -- Une ligne de commande ne se réceptionne qu'une fois par qualité dans un même bon : deux lignes
136: -- « GOOD » pour la même ligne commande seraient deux entrées comptables pour un seul carton.
137: CREATE UNIQUE INDEX IF NOT EXISTS idx_receipt_line_unique
138:   ON goods_receipt_lines(receipt_id, purchase_order_line_id, quality);
139: CREATE INDEX IF NOT EXISTS idx_receipt_line_po_line ON goods_receipt_lines(purchase_order_line_id);
140: `;
```


<a id="s47"></a>
## S47 — `src/shipping/dhlRoutes.ts`

SHA256 `bb63cf0a6bed4cbca5b0f92c7f38f488f69f74480f5d8246bb09b545009bcf45` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/shipping/dhlRoutes.ts)

```text
1: import type { Request, Router } from 'express';
2: import type { QatafoDatabase } from '../db/database';
3: import { requireAdmin, type AdminIdentity } from '../admin/auth';
4: import { auditActorFromRequest, auditContextFromAdminRequest, recordAdminAudit } from '../admin/audit';
5: import { hasConnectedTeam } from '../connections/routes';
6: import { trackingCarrier } from '../../shared/shippingTracking';
7: import { dhlKey, readDhlStatus } from './dhlRead';
8: 
9: const canUse = (db: QatafoDatabase, actor: AdminIdentity) => actor.mfaVerified && hasConnectedTeam(db, actor, 'erp');
10: function approved(db: QatafoDatabase) {
11:   return Boolean(db.get("SELECT provider FROM team_connection_requests WHERE provider='erp-dhl-tracking' AND status='APPROVED_FOR_SETUP'"));
12: }
13: const isTrackable = (status: string, carrier: string) => ['SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(status) && trackingCarrier(carrier) === 'DHL Express';
14: export function canOfferDhlTracking(db: QatafoDatabase, req: Request, status: string, carrier: string) {
15:   return isTrackable(status, carrier) && canUse(db, (req as Request & { admin: AdminIdentity }).admin) && Boolean(dhlKey()) && approved(db);
16: }
17: 
18: export function registerDhlTrackingRoute(router: Router, db: QatafoDatabase) {
19:   let lastCall = 0;
20:   let activeUntil = 0;
21:   let inFlight = false;
22:   router.post('/orders/:id/dhl-status', (req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); }, requireAdmin(db, 'orders:write'), async (req, res) => {
23:     const actor = (req as Request & { admin: AdminIdentity }).admin;
24:     const audit = (action: string, outcome: string, orderId: string | null = null) => recordAdminAudit(db, auditActorFromRequest(req), action, 'DELIVERIES', orderId, null,
25:       { provider: 'DHL_EXPRESS', outcome }, { resourceType: 'delivery', context: auditContextFromAdminRequest(req) });
26:     if (!canUse(db, actor)) {
27:       audit('ACCESS_DENIED', 'scope-or-mfa');
28:       return res.status(403).json({ success: false, error: 'Accès au suivi transporteur non autorisé.' });
29:     }
30:     if (req.body && Object.keys(req.body).length) return res.status(400).json({ success: false, error: 'Utilisez le numéro enregistré sur la livraison.' });
31:     const key = dhlKey();
32:     if (!key || !approved(db)) return res.status(409).json({ success: false, error: 'Raccordement DHL non activé.' });
33:     const row = db.get<{ status: string; carrier: string; tracking_number: string }>(`SELECT o.status,d.carrier,d.tracking_number FROM deliveries d JOIN orders o ON o.id=d.order_id WHERE o.id=?`, req.params.id);
34:     if (!row || !isTrackable(row.status, row.carrier) || !/^[A-Za-z0-9-]{4,64}$/.test(row.tracking_number)) return res.status(404).json({ success: false, error: 'Livraison DHL éligible introuvable.' });
35:     const now = Date.now();
36:     if (inFlight || now - lastCall < 3_000 || now < activeUntil) return res.set('Retry-After', String(Math.max(3, Math.ceil((activeUntil - now) / 1000)))).status(429).json({ success: false, error: 'Patientez avant une nouvelle consultation.' });
37:     inFlight = true;
38:     lastCall = now;
39:     try {
40:       const result = await readDhlStatus(row.tracking_number, key);
41:       audit('ACCESS', result.kind, String(req.params.id));
42:       if (result.kind === 'rate-limited') {
43:         activeUntil = Date.now() + 60_000;
44:         return res.set('Retry-After', '60').status(429).json({ success: false, error: 'Limite du transporteur atteinte.' });
45:       }
46:       if (result.kind === 'verified') return res.json({ success: true, data: result.data });
47:       if (result.kind === 'missing') return res.status(404).json({ success: false, error: 'Aucun résultat vérifié pour ce numéro.' });
48:       return res.status(502).json({ success: false, error: 'Le service transporteur ne répond pas avec un statut vérifiable.' });
49:     } finally { inFlight = false; }
50:   });
51: }
```


<a id="s48"></a>
## S48 — `src/finance/transactionRegister.ts`

SHA256 `f56e948d00c8c717bb83364541a6e22f5b2d0ce691eead4904191dcfdff61dc1` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/finance/transactionRegister.ts)

```text
1: import type { QatafoDatabase } from '../db/database';
2: import { FINANCE_REGISTER_PERIODS, FINANCE_TRANSACTION_STATUSES, type FinanceRegisterResult, type FinanceRegisterRow, type FinanceTransactionStatus } from '../../shared/financeTransactionRegister';
3: 
4: const PAGE_SIZE = 25;
5: export function parseRegisterQuery(query: Record<string, unknown>) {
6:   const days = query.days === undefined ? 30 : typeof query.days === 'string' ? Number(query.days) : NaN;
7:   const page = query.page === undefined ? 1 : typeof query.page === 'string' ? Number(query.page) : NaN;
8:   const status = query.status ?? '';
9:   const reference = query.reference ?? '';
10:   if (!FINANCE_REGISTER_PERIODS.some(value => value === days) || !Number.isSafeInteger(page) || page < 1 || page > 10_000 ||
11:       typeof status !== 'string' || (status && !FINANCE_TRANSACTION_STATUSES.some(value => value === status)) ||
12:       typeof reference !== 'string' || reference.length > 80 || !/^[A-Za-z0-9_-]*$/.test(reference.trim())) return null;
13:   return { days, page, status: status as FinanceTransactionStatus | '', reference: reference.trim().toUpperCase() };
14: }
15: 
16: export function readRegister(db: QatafoDatabase, filter: NonNullable<ReturnType<typeof parseRegisterQuery>>, now = new Date()): FinanceRegisterResult {
17:   const to = now.toISOString();
18:   const from = new Date(now.getTime() - filter.days * 86_400_000).toISOString();
19:   const where = ['t.created_at >= ?', 't.created_at <= ?'];
20:   const args: string[] = [from, to];
21:   if (filter.status) { where.push('t.status = ?'); args.push(filter.status); }
22:   if (filter.reference) { where.push('(t.transaction_number = ? OR o.order_number = ?)'); args.push(filter.reference, filter.reference); }
23:   const scope = `FROM payment_transactions t JOIN orders o ON o.id=t.order_id WHERE ${where.join(' AND ')}`;
24:   // Positive allowlist: no customer identity, provider payload, banking reference, or payment link.
25:   return db.transaction(() => {
26:     const total = Number(db.get<{ count: number }>(`SELECT COUNT(*) count ${scope}`, ...args)?.count ?? 0);
27:     const rows = db.all<FinanceRegisterRow>(`SELECT t.id,t.transaction_number AS transactionNumber,
28:       o.id AS orderId,o.order_number AS orderNumber,t.provider,t.status,t.amount_tnd AS amountTnd,
29:       t.created_at AS createdAt,t.confirmed_at AS confirmedAt ${scope}
30:       ORDER BY t.created_at DESC,t.id DESC LIMIT ? OFFSET ?`, ...args, PAGE_SIZE, (filter.page - 1) * PAGE_SIZE);
31:     return { rows, window: { from, to, basis: 'attempt_created_at' }, pagination: { page: filter.page, pageSize: PAGE_SIZE, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) } };
32:   });
33: }
```


<a id="s49"></a>
## S49 — `src/finance/giftCardLab.ts`

SHA256 `89b2cb1335d70ed4dcfb538a6ccf195273e53c84bb679678bc79bf4cf9cd4d0c` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/finance/giftCardLab.ts)

```text
1: import { createHash, randomBytes, randomUUID } from 'node:crypto';
2: import { Router } from 'express';
3: import { requireAdmin, type AdminIdentity } from '../admin/auth';
4: import { auditActorFromRequest, auditContextFromAdminRequest, recordAdminAudit } from '../admin/audit';
5: import type { QatafoDatabase } from '../db/database';
6: import { giftDesignsFor, giftFormats, parseGiftPreviewAmount, type GiftLabRow } from '../../shared/giftCardPreview';
7: 
8: const fields = `id, design, format, amount_millimes AS amountMillimes, status,
9:   created_by AS createdBy, created_at AS createdAt, reviewed_at AS reviewedAt`;
10: const auditModule = 'FINANCE';
11: const resourceType = 'gift_card_specimen';
12: 
13: /** Isolated rehearsal only. No order, wallet, email or payment handler consumes this table. */
14: export function createGiftCardLabRouter(db: QatafoDatabase) {
15:   db.run(`CREATE TABLE IF NOT EXISTS finance_gift_card_specimens (
16:     id TEXT PRIMARY KEY, design TEXT NOT NULL, format TEXT NOT NULL CHECK(format IN ('digital','physical')),
17:     amount_millimes INTEGER NOT NULL CHECK(typeof(amount_millimes)='integer' AND amount_millimes BETWEEN 10000 AND 200000),
18:     status TEXT NOT NULL CHECK(status IN ('DRAFT','APPROVED')),
19:     created_by TEXT NOT NULL, created_at TEXT NOT NULL,
20:     reviewed_by TEXT, reviewed_at TEXT, fingerprint TEXT UNIQUE,
21:     CHECK(format='digital' OR amount_millimes>=25000),
22:     CHECK((status='DRAFT' AND reviewed_by IS NULL AND reviewed_at IS NULL AND fingerprint IS NULL) OR
23:       (status='APPROVED' AND reviewed_by IS NOT NULL AND reviewed_by<>created_by AND reviewed_at IS NOT NULL AND fingerprint IS NOT NULL))
24:   )`);
25:   const router = Router();
26:   router.use((_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });
27:   router.get('/', requireAdmin(db, 'reports:read'), (req, res) => {
28:     const actor = (req as typeof req & { admin: AdminIdentity }).admin;
29:     const rows = db.all<GiftLabRow>(`SELECT ${fields} FROM finance_gift_card_specimens ORDER BY (status='DRAFT') DESC,created_at DESC,id DESC LIMIT 100`);
30:     res.json({ success: true, data: { rows, actorId: actor.id } });
31:   });
32:   router.post('/', requireAdmin(db, 'reports:write'), (req, res) => {
33:     const format = giftFormats.find(item => item === req.body?.format);
34:     const design = format && giftDesignsFor(format).find(item => item === req.body?.design);
35:     const amount = format && typeof req.body?.amount === 'string' && req.body.amount.length <= 16 ? parseGiftPreviewAmount(req.body.amount, format) : null;
36:     if (!format || !design || amount === null) return res.status(400).json({ success: false, error: 'Format, design ou montant de démonstration invalide.' });
37:     const actor = (req as typeof req & { admin: AdminIdentity }).admin;
38:     const item: GiftLabRow = { id: `specimen_${randomUUID()}`, format, design, amountMillimes: amount, status: 'DRAFT', createdBy: actor.id,
39:       createdAt: new Date().toISOString(), reviewedAt: null };
40:     db.transaction(() => {
41:       db.run(`INSERT INTO finance_gift_card_specimens (id,design,format,amount_millimes,status,created_by,created_at) VALUES (?,?,?,?,?,?,?)`,
42:         item.id, item.design, item.format, item.amountMillimes, item.status, actor.id, item.createdAt);
43:       recordAdminAudit(db, auditActorFromRequest(req), 'CREATE', auditModule, item.id, null, item, { resourceType, context: auditContextFromAdminRequest(req) });
44:     });
45:     return res.status(201).json({ success: true, data: item });
46:   });
47:   router.post('/:id/approve', requireAdmin(db, 'reports:write'), (req, res) => {
48:     const actor = (req as typeof req & { admin: AdminIdentity }).admin;
49:     const id = String(req.params.id);
50:     const context = { resourceType, context: auditContextFromAdminRequest(req) };
51:     const before = db.get<GiftLabRow>(`SELECT ${fields} FROM finance_gift_card_specimens WHERE id=?`, id);
52:     if (!before) return res.status(404).json({ success: false, error: 'Spécimen introuvable.' });
53:     if (before.createdBy === actor.id) {
54:       recordAdminAudit(db, auditActorFromRequest(req), 'ACCESS_DENIED', auditModule, id, null, { reason: 'SECOND_APPROVER_REQUIRED' }, context);
55:       return res.status(403).json({ success: false, error: 'L’approbation exige un autre administrateur habilité.' });
56:     }
57:     const result = db.transaction(() => {
58:       if (before.status !== 'DRAFT') return null;
59:       const specimen = `DEMO-${randomBytes(16).toString('hex').toUpperCase()}`;
60:       const reviewedAt = new Date().toISOString();
61:       const changed = db.run(`UPDATE finance_gift_card_specimens SET status='APPROVED',reviewed_by=?,reviewed_at=?,fingerprint=?
62:         WHERE id=? AND status='DRAFT' AND created_by<>?`, actor.id, reviewedAt, createHash('sha256').update(specimen).digest('hex'), id, actor.id);
63:       if (!changed.changes) return null;
64:       const row: GiftLabRow = { ...before, status: 'APPROVED', reviewedAt };
65:       recordAdminAudit(db, auditActorFromRequest(req), 'APPROVE', auditModule, id, { status: before.status },
66:         { status: row.status, reviewedAt, mode: 'specimen' }, context);
67:       return { row, specimen };
68:     });
69:     if (!result) return res.status(409).json({ success: false, error: 'Ce spécimen a déjà été approuvé.' });
70:     return res.json({ success: true, data: result });
71:   });
72:   return router;
73: }
```


<a id="s50"></a>
## S50 — `src/public/routes.ts`

SHA256 `d059375b608575a4ee58088743f93652eeb3e365d7271403438b930b5f7b4061` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/public/routes.ts)

```text
237:   router.get('/share/:kind/:id', (req, res) => {
238:     const { kind, id } = req.params;
239:     res.setHeader('Cache-Control', 'no-store');
240:     if ((kind !== 'product' && kind !== 'reel' && kind !== 'story') || !/^[A-Za-z0-9_-]{1,150}$/.test(id))
241:       return res.status(404).json({ success: false, error: 'Contenu introuvable.' });
242:     const card = readShareCard(db, kind, id, new Date().toISOString());
243:     if (!card) return res.status(404).json({ success: false, error: 'Contenu introuvable.' });
244:     return res.json({ success: true, data: card });
245:   });
246: 
247:   router.get('/commerce-config', (_req, res) => {
248:     res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
249:     res.json({ success: true, data: commerceConfig(), serverTime: new Date().toISOString() });
250:   });
251: 
252:   // ISOLATION D'ARRIÈRE-PLAN : fond studio uniforme → PNG transparent.
253:   // Les échecs ne redirigent jamais vers l'hôte externe : DNS/routage côté client
254:   // pourrait changer après la validation côté serveur (DNS rebinding).
255:   router.get('/media/isolated', async (req, res) => {
```

```text
605:   router.get('/catalog-search', (req, res) => {
606:     const search = parsePublicCatalogSearch(req.query);
607:     if (!search) return res.status(400).json({ success: false, error: 'Filtres invalides.' });
608:     const result = readCatalogSearch(db, search);
609:     res.json({ success: true, data: { ...result, updatedAt: search.offset === 0 ? result.items[0]?.updated_at ?? null : null, items: result.items.map(mapProduct) } });
610:   });
611: 
612:   router.get('/products', (req, res) => {
613:     const limit = Math.min(Math.max(Number(req.query.limit) || 12, 1), 50);
614:     const arrivalId = typeof req.query.arrivalId === 'string' ? req.query.arrivalId : '';
615:     const rows = readPublicProducts(db, { scope: 'catalog', limit, arrivalId });
616:     res.json({ success: true, data: rows.map(mapProduct) });
617:   });
618: 
619:   /**
620:    * Fiche d'un produit, par identifiant (page produit, « Découvrir » d'un contenu shoppable).
621:    * Catalogue : produit ACTIVE. Temporaire : ACTIVE ET lié à un contenu publié et daté.
622:    * Le reste (brouillon, archivé, contenu non publié) répond 404, comme un id inconnu.
623:    */
624:   /**
625:    * La grande fiche lit **une seule** réponse : galerie, choix (taille/couleur),
626:    * disponibilité par choix et état du stock, calculés par `productSheet.ts`.
627:    * Sans ça, l'écran devrait enchaîner trois appels (produit, variantes, stock)
628:    * et composer lui-même une disponibilité — donc la décider.
629:    */
630:   router.get('/products/:id', (req, res) => {
631:     const now = new Date().toISOString();
632:     const row = db.get<any>(`SELECT p.*,GROUP_CONCAT(pa.arrival_id) arrival_ids FROM products p
633:       LEFT JOIN product_arrivals pa ON pa.product_id=p.id WHERE p.id=? AND ${availableProductSql('p')} GROUP BY p.id`,
634:     req.params.id, ...availableProductParams(now));
635:     if (!row) return res.status(404).json({ success: false, error: 'Produit introuvable.' });
636:     /**
637:      * Les médias sont lus AVANT la feuille : chaque variante (couleur) porte ses
638:      * propres photos (`catalogue_media.variant_id`). Sans ça, l'écran ne pouvait
639:      * pas montrer « la photo du gris » et « la photo du rouge » sans les deviner.
640:      */
641:     const media = listMedia(db, row.id);
642:     const sheet = buildProductSheet(
643:       row,
```

```text
849:   router.get('/social/publication-feed', optionalCustomer(db), (req, res) => {
850:     res.setHeader('Cache-Control', 'private, no-store');
851:     const category = String(req.query.category || '');
852:     const q = String(req.query.q || '').trim();
853:     const post = String(req.query.post || '').trim();
854:     const linkedIds = parseLinkedPublicationProducts(req.query.linkedProducts);
855:     const limit = Number(req.query.limit || 12);
856:     if ((category && !PUBLICATION_CATEGORIES.includes(category as any)) || q.length > 100
857:         || linkedIds === null
858:         || (post && !/^[A-Za-z0-9_-]{1,120}$/.test(post)) || !Number.isInteger(limit) || limit < 1 || limit > 30) {
859:       return res.status(400).json({ success: false, error: 'Filtre Publication invalide.' });
860:     }
861:     const settings = readPublicationFeedSettings(db);
862:     if (!settings.enabled) return res.json({ success: true, data: { items: [], nextCursor: null } });
863:     if (category && !settings.categories.some(c => c.key === category && c.enabled)) {
864:       return res.status(400).json({ success: false, error: 'Catégorie masquée.' });
865:     }
866:     const filters = { type: String(req.query.type || ''), audience: String(req.query.audience || ''), topic: String(req.query.topic || '') };
867:     if ((filters.type && !['image','carousel','video','product','collection','editorial'].includes(filters.type))
868:       || !['','men','women','unisex'].includes(filters.audience) || !['','shoes','accessories','new-trends'].includes(filters.topic)) return res.status(400).json({ success: false, error: 'Filtres invalides.' });
869:     const where = ["pub.status='publie'", 'pub.publish_at<=?'];
870:     const args: any[] = [new Date().toISOString()];
871:     const account = (req as any).customer?.id || '';
872:     where.push("NOT EXISTS(SELECT 1 FROM publication_preferences pref WHERE pref.account_id=? AND pref.publication_id=pub.id AND pref.feedback!='')"); args.push(account);
873:     if (req.query.saved === '1') { where.push('EXISTS(SELECT 1 FROM publication_preferences pref WHERE pref.account_id=? AND pref.publication_id=pub.id AND pref.saved=1)'); args.push(account); }
874:     if (req.query.following === '1') { where.push('EXISTS(SELECT 1 FROM publication_follows f WHERE f.account_id=? AND f.publisher_id=pub.channel_id)'); args.push(account); }
875:     if (req.query.hasProducts === '1') where.push("EXISTS(SELECT 1 FROM content_products cp WHERE cp.content_kind='publication' AND cp.content_id=pub.id)");
876:     for (const [key, value] of Object.entries(filters)) if (value) { where.push(`pub.${key === 'type' ? 'post_type' : key}=?`); args.push(value); }
877: 
878:     if (linkedIds.length) {
879:       const filter = linkedPublicationProductFilter(linkedIds);
```

```text
931: 
932:   // Read the same persisted follow relation used by Publication; never guess from a local toggle.
933:   router.get('/social/publishers/:id/follow', optionalCustomer(db), (req, res) => {
934:     res.setHeader('Cache-Control', 'private, no-store');
935:     const result = readPublisherFollow(db, (req as any).customer?.id || '', req.params.id);
936:     if (result.status === 'not_found') return res.status(404).json({ success: false, error: 'Éditeur introuvable.' });
937:     res.json({ success: true, data: result.data });
938:   });
939: 
940:   router.put('/social/publishers/:id/follow', preferenceTiming.observe('publisher_follow_write'), requireCustomer(db), (req, res) => {
941:     const result = writePublisherFollow(db, (req as any).customer.id, req.params.id, req.body, new Date().toISOString());
942:     if (result.status === 'not_found') return res.status(404).json({ success: false, error: 'Éditeur introuvable.' });
943:     if (result.status === 'invalid') return res.status(400).json({ success: false, error: 'État invalide.' });
944:     res.json({ success: true, data: result.data });
945:   });
946:   router.put('/social/publications/:id/preferences', preferenceTiming.observe('publication_preference_write'), requireCustomer(db), (req, res) => {
947:     const result = writePublicationPreference(db, (req as any).customer.id, req.params.id, req.body, new Date().toISOString());
948:     if (result.status === 'not_found') return res.status(404).json({ success: false, error: 'Publication introuvable.' });
949:     if (result.status === 'invalid') return res.status(400).json({ success: false, error: 'Préférence invalide.' });
950:     res.json({ success: true, data: result.data });
951:   });
952:   router.get('/social/publications', (req, res) => {
953:     let page: ReturnType<typeof socialPage>;
954:     try { page = socialPage(req.query); }
955:     catch { return res.status(400).json({ success: false, code: 'INVALID_PAGE', error: 'Invalid page cursor or limit.' }); }
956:     const result = readPublishedSocial(db, 'publication', new Date().toISOString(), page);
957:     const rows = result.items.map(withLinkedProduct);
958:     attachContentProducts(db, 'publication', rows);
959:     res.json({ success: true, data: page ? { items: rows, nextCursor: result.nextCursor } : rows });
960:   });
961: 
962:   router.get('/social/reels', optionalCustomer(db), (req, res) => {
963:     let page: ReturnType<typeof socialPage>;
964:     try { page = socialPage(req.query); }
965:     catch { return res.status(400).json({ success: false, code: 'INVALID_PAGE', error: 'Invalid page cursor or limit.' }); }
966:     const result = readPublishedSocial(db, 'reel', new Date().toISOString(), page);
967:     const rows = result.items.map(withLinkedProduct);
968:     attachContentProducts(db, 'reel', rows);
969:     // Z-Reactions : la réaction du compte connecté arrive AVEC le Reel — le rail
970:     // s'ouvre sur le bon état (plus de « j'aime » perdu à chaque ouverture).
971:     const accountId = (req as any).customer?.id || '';
972:     if (accountId) {
973:       res.setHeader('Cache-Control', 'private, no-store');
974:       const mine = viewerContentReactions(db, accountId, rows.map((row: any) => String(row.id)));
975:       for (const row of rows as any[]) row.my_reaction = mine[row.id] ?? null;
```

```text
1011:   router.post('/social/interact', optionalCustomer(db), (req, res) => {
1012:     const result = writeSocialInteraction(db, req.body, (req as any).customer || null,
1013:       String(req.headers['x-session-id'] || '').trim(), new Date().toISOString());
1014:     switch (result.outcome) {
1015:       case 'invalid_interaction': return res.status(400).json({ success: false, code: 'INVALID_SOCIAL_INTERACTION', error: 'Interaction invalide.' });
1016:       case 'target_not_found': return res.status(404).json({ success: false, code: 'SOCIAL_TARGET_NOT_FOUND', error: 'Contenu introuvable.' });
1017:       case 'auth_required': return res.status(401).json({ success: false, code: 'AUTH_REQUIRED', error: 'Créez un compte ou connectez-vous pour interagir.' });
1018:       case 'guest_session_required': return res.status(400).json({ success: false, code: 'SOCIAL_SESSION_REQUIRED', error: 'Session visiteur invalide.' });
1019:       case 'invalid_reaction': return res.status(400).json({ success:false, error:'Réaction invalide.' });
1020:       case 'reaction_target_invalid': return res.status(400).json({ success:false, error:'Réaction réservée aux publications.' });
1021:       case 'comment_too_short': return res.status(400).json({ success: false, error: 'Commentaire trop court.' });
1022:       case 'comment_parent_invalid': return res.status(400).json({success:false,error:'Commentaire parent introuvable.'});
1023:       case 'comment_request_invalid': return res.status(400).json({success:false,error:'Identifiant de commentaire invalide.'});
1024:       case 'comment_conflict': return res.status(409).json({success:false,error:'Ce commentaire a déjà été envoyé avec un contenu différent.'});
1025:       case 'created': return res.status(201).json({ success: true, data: result.data });
1026:       case 'ok': return res.json({ success: true, data: result.data });
1027:     }
1028:   });
1029: 
1030:   router.post('/assistant-feedback', optionalCustomer(db), (req, res) => {
```


<a id="s51"></a>
## S51 — `src/social-commerce/feed.ts`

SHA256 `f73cf433a999e6a8fae43e1dfc106738fd5bda0f8ccbec9c64a27bd3fdb4c62b` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/social-commerce/feed.ts)

```text
1: import { createHash } from 'node:crypto';
2: import type { QatafoDatabase } from '../db/database';
3: import { readPublishedSocial } from '../magazine/publicSocialReads';
4: import { publicProductsByContent } from '../services/contentProducts';
5: import { linkedProductFromJoin, LINKED_PRODUCT_JOIN_SELECT } from '../services/shoppableContent';
6: import { isSocialFilter, isSocialId, type SocialEdition, type SocialFeedItem, type SocialFeedFilter, type SocialFeedPage, type SocialProduct } from '../../shared/socialCommerce';
7: import { activeEdition, readEditionState } from './editions';
8: 
9: const NEW_PRODUCT_DAYS = 30;
10: function isRecentProduct(createdAt: unknown, now: Date): boolean {
11:   const created = Date.parse(String(createdAt ?? ''));
12:   const age = now.getTime() - created;
13:   return age >= 0 && age <= NEW_PRODUCT_DAYS * 86_400_000;
14: }
15: 
16: const PAGE_SIZE = 8;
17: const SOURCE_LIMIT = 24;
18: const CURSOR_TTL_MS = 60 * 60 * 1000;
19: const sources = ['reel', 'editorial', 'story'] as const;
20: type Source = (typeof sources)[number];
21: type Position = { at: string; id: string };
22: type Cursor = {
23:   at: string; filter: SocialFeedFilter; edition: string;
24:   positions: Partial<Record<'reel' | 'story', Position>>; editorial: number;
25:   nextSource: number; lastKind: SocialFeedItem['kind'] | null; recentBrands: string[][];
26: };
27: type Candidate = { item: SocialFeedItem; position?: Position; brands: string[] };
28: 
29: export class SocialFeedRequestError extends Error {
30:   constructor(readonly code: 'INVALID_SOCIAL_PAGE' | 'SOCIAL_FEED_CHANGED') { super(code); }
31: }
32: const validAt = (at: unknown): at is string => typeof at === 'string' && at.length <= 40 && Number.isFinite(Date.parse(at));
33: const kinds = ['reel', 'story', 'article', 'look', 'pick'];
34: function parsePage(rawFilter: unknown, rawCursor: unknown, now: string, edition: string): Cursor {
35:   const filter = rawFilter ?? 'all';
36:   if (!isSocialFilter(filter)) throw new SocialFeedRequestError('INVALID_SOCIAL_PAGE');
37:   if (rawCursor === undefined) return { filter, edition, at: now, positions: {}, editorial: 0, nextSource: 0, lastKind: null, recentBrands: [] };
38:   try {
39:     if (typeof rawCursor !== 'string' || rawCursor.length > 5700 || !/^[\w-]+$/.test(rawCursor)) throw new Error();
40:     const cursor = JSON.parse(Buffer.from(rawCursor, 'base64url').toString('utf8')) as Cursor;
41:     if (!validAt(cursor.at) || cursor.at > now || cursor.filter !== filter || !Number.isInteger(cursor.editorial) || cursor.editorial < 0 || cursor.editorial > 32 ||
42:       !Number.isInteger(cursor.nextSource) || cursor.nextSource < 0 || cursor.nextSource > 2 || (cursor.lastKind !== null && !kinds.includes(cursor.lastKind)) ||
43:       !Array.isArray(cursor.recentBrands) || cursor.recentBrands.length > 9 || cursor.recentBrands.some((row) => !Array.isArray(row) || row.length > 6 || row.some((brand) => typeof brand !== 'string' || !/^[0-9a-f]{12}$/.test(brand))) ||
44:       !cursor.positions || Object.entries(cursor.positions).some(([key, val]) => !['reel', 'story'].includes(key) || !val || !isSocialId(val.id) || !validAt(val.at))) throw new Error();
45:     if (Date.parse(now) - Date.parse(cursor.at) > CURSOR_TTL_MS || cursor.edition !== edition) throw new SocialFeedRequestError('SOCIAL_FEED_CHANGED');
46:     return cursor;
47:   } catch (error) {
48:     if (error instanceof SocialFeedRequestError) throw error;
49:     throw new SocialFeedRequestError('INVALID_SOCIAL_PAGE');
50:   }
```

```text
88:   const entries = cursor.filter === 'all' || cursor.filter === 'magazine' ? (edition?.entries ?? []).slice(cursor.editorial) : [];
89:   const withPrimary = (row: Record<string, any>) => ({ ...row, product: linkedProductFromJoin(row) });
90:   const reelLinks = publicProductsByContent(db, 'reel', (reel?.items ?? []).map(withPrimary) as any);
91:   const storyLinks = publicProductsByContent(db, 'story', stories.slice(0, SOURCE_LIMIT).map(withPrimary) as any);
92:   const ids = new Set<string>();
93:   for (const map of [reelLinks, storyLinks]) for (const links of map.values()) for (const link of links.slice(0, 6)) ids.add(link.id);
94:   const articles = new Set<string>();
95:   for (const entry of entries) {
96:     if (entry.kind === 'article') articles.add(entry.newsId);
97:     else if (entry.kind === 'look') for (const pin of entry.pins) ids.add(pin.productId);
98:     else ids.add(entry.productId);
99:   }
100:   const productMap = catalogueCards(db, [...ids], now);
101:   const news = new Map<string, { id: string; title: string; summary: string; image: string; author: string }>();
102:   if (articles.size) for (const row of db.all<{ id: string; title: string; summary: string; image: string; author: string }>(
103:     `SELECT id,title,summary,image,author FROM news_items WHERE status='PUBLISHED' AND published_at<=? AND id IN (${[...articles].map(() => '?').join(',')})`, now, ...articles)) news.set(row.id, row);
104:   const available = (links: readonly { id: string }[] | undefined) => (links ?? []).slice(0, 6).flatMap(({ id }) => {
105:     const p = productMap.get(id); return p ? [p] : [];
106:   });
107:   const queues: Record<Source, Array<Candidate | null>> = {
108:     reel: (reel?.items ?? []).map((row) => {
109:       const products = available(reelLinks.get(row.id));
110:       const { id, title, channel_id, description, video_url, poster_url, duration_seconds, publish_at, views, likes } = row;
111:       return { position: { at: publish_at, id }, brands: brandKeys(products), item: { kind: 'reel', id, products,
112:         content: { id, title, channel_id, description, video_url, poster_url, duration_seconds, publish_at, views, likes } } };
113:     }),
114:     story: stories.slice(0, SOURCE_LIMIT).map((row) => {
115:       const products = available(storyLinks.get(row.id));
116:       const { id, title, description, title_ar, description_ar, media_type, media_url, arrival_id, promotion_id, publish_at, expires_at, priority, status } = row;
117:       // Never resurrect a dead product link via a legacy target_url on a shoppable story.
118:       const product = products[0];
119:       return { position: { at: publish_at, id }, brands: brandKeys(products), item: { kind: 'story', id,
120:         content: { id, title, description, title_ar, description_ar, media_type, media_url, arrival_id, promotion_id, publish_at, expires_at, priority, status,
121:           product_id: product?.id ?? null, product: product ?? null, cta: row.cta, target_url: row.product_id || row.content_mode === 'shoppable' ? '' : row.target_url } } };
122:     }),
123:     editorial: entries.map((entry) => {
124:       if (entry.kind === 'article') {
125:         const article = news.get(entry.newsId);
126:         return article ? { brands: [], item: { kind: 'article', id: entry.id, newsId: article.id, title: article.title, description: article.summary, image: article.image, author: article.author } } : null;
127:       }
128:       if (entry.kind === 'pick') {
129:         const product = productMap.get(entry.productId);
130:         return product ? { brands: brandKeys([product]), item: { kind: 'pick', id: entry.id, title: entry.title, description: entry.description, product } } : null;
131:       }
132:       const pins = entry.pins.flatMap(({ x, y, productId }) => {
133:         const product = productMap.get(productId);
134:         return product ? [{ x, y, product }] : [];
135:       });
136:       // An incomplete outfit is not published as a complete look.
137:       return pins.length === entry.pins.length ? { brands: brandKeys(pins.map((pin) => pin.product)), item: { kind: 'look', id: entry.id, title: entry.title, description: entry.description, image: entry.image, pins } } : null;
138:     }),
139:   };
140:   const items: SocialFeedItem[] = [];
141:   // Round robin across sources, preferring a different format. Progress, including skips for availability/diversity, travels in the cursor.
142:   while (items.length < PAGE_SIZE) {
143:     const ordered = sources.map((_, i) => (i + cursor.nextSource) % sources.length);
144:     const next = ordered.find(i => queues[sources[i]].length && queues[sources[i]][0]?.item.kind !== cursor.lastKind)
145:       ?? ordered.find(i => queues[sources[i]].length);
146:     if (next === undefined) break;
147:     const key = sources[next], candidate = queues[key].shift();
```


<a id="s52"></a>
## S52 — `src/magazine/publicSocialReads.ts`

SHA256 `70cac4d44ace1460a38bf532a0fd7d5af2b5b4674191941b345f3a40a682d2f8` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/magazine/publicSocialReads.ts)

```text
1: /** Public content read boundary. HTTP parsing and response/product mapping stay outside. */
2: import type { QatafoDatabase } from '../db/database';
3: import { LINKED_PRODUCT_JOIN_SELECT } from '../services/shoppableContent';
4: import { socialCursor, type SocialPage } from './socialPagination';
5: import { socialTotalSql } from '../db/socialTotals';
6: type ContentReader = Pick<QatafoDatabase, 'all' | 'get'>;
7: export type PublicSocialKind = 'publication' | 'reel';
8: export interface PublishedSocialRow { id: string; publish_at: string; [column: string]: any }
9: const sources = {
10:   publication: { table: 'publications', alias: 'pub', select: 'pub.id,pub.title,pub.subtitle,pub.channel_id,pub.image_url,pub.publish_at,pub.content_mode' },
11:   reel: { table: 'reels', alias: 'r', select: `r.id,r.title,r.channel_id,r.description,r.video_url,r.poster_url,r.duration_seconds,r.publish_at,r.content_mode,
12:     ${socialTotalSql('r.id', 'view')} views,
13:     ${socialTotalSql('r.id', 'like')} likes` },
14: } as const;
15: /** Plafond des lectures NON paginées (contrat historique : un tableau, les plus récents d'abord). */
16: export const LEGACY_UNPAGED_LIMIT = 100;
17: export function readPublishedSocial(db: ContentReader, kind: PublicSocialKind, now: string, page?: SocialPage): {
18:   items: PublishedSocialRow[]; nextCursor: string | null;
19: } {
20:   if (!Object.prototype.hasOwnProperty.call(sources, kind)) throw new RangeError('Invalid social content kind');
21:   if (page && (!Number.isInteger(page.limit) || page.limit < 1 || page.limit > 30 || (page.anchor && page.cursor)))
22:     throw new RangeError('Invalid social page');
23:   const { table, alias, select } = sources[kind];
24:   const params: unknown[] = [now];
25:   let position = page?.cursor;
26:   if (page?.anchor) {
27:     const anchor = db.get<{ id: string; publish_at: string }>(`SELECT id,publish_at FROM ${table} WHERE id=? AND status='publie' AND publish_at<=?`, page.anchor, now);
28:     if (anchor) position = { id: anchor.id, at: anchor.publish_at };
29:   }
30:   let seek = '';
31:   if (position) {
32:     seek = ` AND (${alias}.publish_at < ? OR (${alias}.publish_at = ? AND ${alias}.id ${page?.anchor ? '<=' : '<'} ?))`;
33:     params.push(position.at, position.at, position.id);
34:   }
35:   // Sans pagination (anciennes versions de l'app, ancien site) : plafond fixe des
36:   // contenus les plus récents. Avant le 12/11 la liste était ENTIÈRE — 250 Ko et
37:   // 148 req/s/vCPU à 300 publications, et elle grossissait à chaque publication.
38:   params.push(page ? page.limit + 1 : LEGACY_UNPAGED_LIMIT);
39:   const selected = db.all<PublishedSocialRow>(`SELECT ${select},${LINKED_PRODUCT_JOIN_SELECT}
40:     FROM ${table} ${alias} LEFT JOIN products p ON p.id=${alias}.product_id
41:     WHERE ${alias}.status='publie' AND ${alias}.publish_at<=?${seek}
42:     ORDER BY ${alias}.publish_at DESC,${alias}.id DESC LIMIT ?`, ...params);
43:   const items = page ? selected.slice(0, page.limit) : selected;
44:   return { items, nextCursor: page && selected.length > page.limit ? socialCursor(items[items.length - 1]) : null };
45: }
```


<a id="s53"></a>
## S53 — `src/back-office/resources.ts`

SHA256 `8ab18ac213be5ef1c4e0e4f78668ed85ae1d52633fac14c5063c76554db7b96c` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/back-office/resources.ts)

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
31:  */
32: export interface FrameworkResourceConfig {
33:   table: string;
34:   module: string;
35:   prefix: string;
36:   permission: string;
37:   readPermission?: string;
38:   fields: string[];
39:   required: string[];
40:   searchable: string[];
41:   sortable: string[];
42:   defaultSort: string;
43:   jsonFields?: string[];
44:   enums?: Record<string, string[]>;
45:   softDelete: Record<string, unknown>;
46: }
47: 
48: let frameworkConfigs: Record<string, FrameworkResourceConfig> | null = null;
49: 
50: /** Enregistrement par le moteur legacy, au chargement du router admin. Idempotent. */
51: export function registerFrameworkResources(configs: Record<string, FrameworkResourceConfig>): void {
52:   frameworkConfigs = configs;
53:   cache = null;
54:   BY_KEY.clear();
55:   BY_SECTION.clear();
56: }
57: 
58: export function frameworkResourceConfigs(): Record<string, FrameworkResourceConfig> {
59:   if (!frameworkConfigs) throw new Error('back-office: aucune ressource du moteur enregistrée — `registerFrameworkResources` doit être appelé au montage du router admin.');
60:   return frameworkConfigs;
61: }
62: 
63: export type BackOfficeDomain = 'ERP' | 'COMMERCE' | 'CRM' | 'CONTENT';
64: export type ResourceActionKey = 'list' | 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'assign';
65: export type ResourceSurface = 'framework' | 'custom';
```

```text
120:   fields: BackOfficeFieldDef[];
121:   actions: ResourceActionKey[];
122:   statusField?: string;
123:   statuses?: string[];
124:   /** Clé de vocabulaire partagé (src/domain/statuses.ts) — une seule source pour les libellés. */
125:   statusVocabulary?: string;
126:   audit: { module: string; resourceType: string };
127:   /** Ressource legacy dont le maître canonique est ailleurs (produits, marques). */
128:   canonicalOf?: string;
129:   /** Une ressource sans entrée de navigation doit dire où elle se voit (auto-test du framework). */
130:   navlessReason?: string;
131:   notes?: string;
132: }
133: 
134: /* ---------------------------------------------------------------------------------- */
135: /* Dérivation depuis le moteur générique — aucune colonne recopiée                    */
136: /* ---------------------------------------------------------------------------------- */
137: 
138: const FIELD_LABELS: Record<string, string> = {
139:   name: 'Nom', title: 'Titre', question: 'Question', text: 'Message', answer: 'Réponse',
140:   description: 'Description', summary: 'Résumé', content: 'Contenu', category: 'Catégorie',
141:   status: 'Statut', active: 'Actif', priority: 'Priorité', display_order: 'Ordre d’affichage',
142:   image: 'Image', logo: 'Logo', media_url: 'Média', main_image: 'Image principale', video: 'Vidéo',
143:   secondary_images: 'Images secondaires', additional_images: 'Images supplémentaires',
144:   type: 'Type', media_type: 'Type de média', url: 'URL', source_url: 'URL source',
145:   source_platform: 'Plateforme', brand_id: 'Marque', brand_name: 'Marque (texte)', product_id: 'Produit',
146:   arrival_id: 'Arrivage', promotion_id: 'Promotion', cta: 'Appel à l’action', target_url: 'Cible',
147:   badge: 'Badge', published_at: 'Publication', publish_at: 'Publication', expires_at: 'Expiration',
148:   ends_at: 'Fin', starts_at: 'Début', expected_arrival_at: 'Arrivée prévue', departure_at: 'Départ',
149:   created_at: 'Créé le', updated_at: 'Modifié le', author: 'Auteur', keywords: 'Mots-clés',
150:   original_price: 'Prix d’origine', final_price: 'Prix final', currency: 'Devise',
151:   discount_type: 'Type de remise', value: 'Valeur', promo_code: 'Code promo', usage_limit: 'Limite d’utilisation',
152:   usage_count: 'Utilisations', stock_status: 'État du stock', express_available: 'Disponible en express',
153:   label_fr: 'Libellé (français)', label_ar: 'Libellé (arabe)', destination: 'Destination',
154: };
155: 
156: /**
157:  * Aides de saisie par champ — affichées sous le champ dans le formulaire généré.
```


<a id="s54"></a>
## S54 — `src/customer/auth.ts`

SHA256 `42bb667c58519240def62b69504228e407adf77ab8c882e02129e0a47fb17a06` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/customer/auth.ts)

```text
26: }
27: 
28: function configuredSecret(): string {
29:   return (process.env.CUSTOMER_AUTH_SECRET || (process.env.NODE_ENV === 'production' ? '' : DEVELOPMENT_SECRET)).trim();
30: }
31: 
32: export function customerAuthReady(): boolean {
33:   return configuredSecret().length >= 32;
34: }
35: 
36: export function requireCustomerAuthSecret(): string {
37:   const secret = configuredSecret();
38:   if (secret.length < 32) throw new Error('CUSTOMER_AUTH_NOT_CONFIGURED');
39:   return secret;
40: }
41: 
42: export function hashToken(token: string): string {
43:   return createHash('sha256').update(token).digest('hex');
44: }
45: 
46: export function keyedHash(value: string): string {
47:   return createHash('sha256').update(`${requireCustomerAuthSecret()}\u0000${value}`).digest('hex');
48: }
49: 
50: export function safeEqualHash(value: string, expectedHash: string): boolean {
51:   const actual = Buffer.from(keyedHash(value), 'hex');
```

```text
98:   const token = randomBytes(32).toString('base64url');
99:   const csrfToken = randomBytes(24).toString('base64url');
100:   const now = new Date();
101:   const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
102:   db.run(`INSERT INTO customer_sessions
103:     (id,account_id,csrf_token,expires_at,created_at,last_seen_at,ip_address,user_agent)
104:     VALUES (?,?,?,?,?,?,?,?)`, hashToken(token), accountId, hashToken(csrfToken), expiresAt.toISOString(),
105:     now.toISOString(), now.toISOString(), req.ip || '', String(req.headers['user-agent'] || '').slice(0, 500));
106:   db.run('UPDATE customer_accounts SET last_login_at=?,updated_at=? WHERE id=?', now.toISOString(), now.toISOString(), accountId);
107:   return { token, csrfToken, expiresAt: expiresAt.toISOString() };
108: }
109: 
110: export function setCustomerCookie(res: Response, token: string) {
```

```text
119:  * Jeton de session client : cookie (web, same-origin) OU Bearer (application
120:  * native en mode paquet embarqué — les cookies tiers SameSite=Lax ne circulent
121:  * pas entre l'origine Capacitor et l'origine API). Le Bearer est un en-tête
122:  * secret non automatique : insensible au CSRF, aucun changement de modèle de
123:  * sécurité pour le web.
124:  */
125: export function sessionTokenFromRequest(req: Request): string {
126:   const cookie = parseCookie(req.headers.cookie, COOKIE_NAME);
127:   if (cookie) return cookie;
128:   const header = String(req.headers.authorization || '');
129:   return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
130: }
131: 
132: export function resolveCustomer(db: QatafoDatabase, req: Request): ResolvedCustomer | null {
133:   const token = sessionTokenFromRequest(req);
134:   if (!token) return null;
135:   const session = db.get<any>(`SELECT s.id session_id,s.account_id,s.expires_at,
136:       a.display_name,a.email,a.phone,a.avatar_url,a.email_verified_at,a.phone_verified_at,
137:       a.status,a.locale,a.marketing_opt_in
138:     FROM customer_sessions s JOIN customer_accounts a ON a.id=s.account_id
139:     WHERE s.id=? AND s.expires_at>?`, hashToken(token), new Date().toISOString());
140:   if (!session || session.status !== 'ACTIVE') return null;
141:   db.run('UPDATE customer_sessions SET last_seen_at=? WHERE id=?', new Date().toISOString(), session.session_id);
142:   return { ...mapAccount(session), sessionId: session.session_id, expiresAt: String(session.expires_at || '') };
143: }
144: 
145: export function rotateCustomerCsrf(db: QatafoDatabase, req: Request): string | null {
146:   const token = sessionTokenFromRequest(req);
147:   if (!token) return null;
148:   const csrfToken = randomBytes(24).toString('base64url');
149:   const result = db.run(`UPDATE customer_sessions SET csrf_token=?,last_seen_at=?
150:     WHERE id=? AND expires_at>?`, hashToken(csrfToken), new Date().toISOString(), hashToken(token), new Date().toISOString());
151:   return result.changes ? csrfToken : null;
152: }
153: 
154: export function requireCustomer(db: QatafoDatabase, options: { verifiedPhone?: boolean } = {}) {
155:   return (req: Request, res: Response, next: NextFunction) => {
156:     const customer = resolveCustomer(db, req);
157:     if (!customer) {
158:       clearCustomerCookie(res);
159:       return res.status(401).json({ success: false, code: 'AUTH_REQUIRED', error: 'Connectez-vous à votre compte ZAYROVI.' });
160:     }
161:     if (options.verifiedPhone && !customer.phoneVerified) {
162:       return res.status(403).json({ success: false, code: 'PHONE_VERIFICATION_REQUIRED', error: 'Vérifiez votre numéro de téléphone avant de confirmer la commande.' });
163:     }
164:     if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
165:       const token = sessionTokenFromRequest(req);
166:       const session = db.get<any>('SELECT csrf_token FROM customer_sessions WHERE id=?', hashToken(token));
167:       const supplied = String(req.headers['x-csrf-token'] || '');
168:       if (!session || !supplied || hashToken(supplied) !== session.csrf_token) {
169:         return res.status(403).json({ success: false, code: 'INVALID_CSRF', error: 'Session de sécurité invalide. Actualisez la page.' });
170:       }
171:     }
172:     (req as any).customer = customer;
173:     next();
174:   };
175: }
176: 
177: export function optionalCustomer(db: QatafoDatabase) {
178:   return (req: Request, res: Response, next: NextFunction) => {
179:     const customer = resolveCustomer(db, req);
180:     if (!customer) return next();
181:     if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
182:       const session = db.get<any>('SELECT csrf_token FROM customer_sessions WHERE id=?', customer.sessionId);
183:       const supplied = String(req.headers['x-csrf-token'] || '');
184:       if (!session || !supplied || hashToken(supplied) !== session.csrf_token) {
185:         return res.status(403).json({ success: false, code: 'INVALID_CSRF', error: 'Session de sécurité invalide. Actualisez la page.' });
186:       }
187:     }
```


<a id="s55"></a>
## S55 — `src/admin/auth.ts`

SHA256 `9b51d7fb9895a9a93c73a0c53b6f259c896cc52510efcbab7ba918cc24311cad` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/admin/auth.ts)

```text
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
```

```text
200:       const session = db.get<any>('SELECT csrf_token FROM admin_sessions WHERE id=?', hashToken(token));
201:       const supplied = String(req.headers['x-csrf-token'] || '');
202:       if (!session || !supplied || hashToken(supplied) !== session.csrf_token) {
203:         return res.status(403).json({ success: false, error: 'Jeton CSRF invalide.' });
204:       }
205:     }
206:     (req as any).admin = admin;
207:     next();
208:   };
209: }
210: 
211: /** An MFA change must not leave password-only sessions on other devices active. */
212: export function revokeOtherAdminSessions(db: QatafoDatabase, req: Request, userId: string) {
213:   const token = parseCookie(req.headers.cookie, COOKIE_NAME);
214:   db.run('DELETE FROM admin_sessions WHERE user_id=? AND id<>?', userId, hashToken(token));
215: }
216: 
217: export function destroySession(db: QatafoDatabase, req: Request) {
218:   const token = parseCookie(req.headers.cookie, COOKIE_NAME);
219:   if (token) db.run('DELETE FROM admin_sessions WHERE id=?', hashToken(token));
220: }
221: 
222: export function cleanupExpiredSessions(db: QatafoDatabase) {
223:   db.run('DELETE FROM admin_sessions WHERE expires_at<=?', new Date().toISOString());
224: }
225: 
226: export function sessionCookieName() {
227:   return COOKIE_NAME;
228: }
```


<a id="s56"></a>
## S56 — `src/config/productionConfig.ts`

SHA256 `59fefc7875df92b3833d0f8956e4e2287fbc7b32bdb3f9eedcb75e91b06c16bb` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/config/productionConfig.ts)

```text
1: import path from 'node:path';
2: 
3: /** Fail closed before opening SQLite or serving requests when production secrets
4:  * and persistent storage are missing or still contain sample values. */
5: export function assertProductionConfiguration(env: NodeJS.ProcessEnv = process.env): void {
6:   const production = env.NODE_ENV === 'production';
7:   if (env.RENDER && !production) {
8:     throw new Error('Unsafe deployment configuration: NODE_ENV must be production on Render.');
9:   }
10:   if (!production) return;
11: 
12:   const missing: string[] = [];
13:   const adminEmail = String(env.ADMIN_EMAIL || '').trim();
14:   const adminPassword = String(env.ADMIN_PASSWORD || '');
15:   const customerSecret = String(env.CUSTOMER_AUTH_SECRET || '');
16:   const databasePath = String(env.DATABASE_PATH || '').trim();
17:   const baseUrl = String(env.PUBLIC_BASE_URL || '').trim();
18:   if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) missing.push('ADMIN_EMAIL');
19:   if (adminPassword.length < 12 || /replace|placeholder|example|demo/i.test(adminPassword) || adminPassword === 'ZayroviBeta2026!') missing.push('ADMIN_PASSWORD');
20:   if (customerSecret.length < 32 || /replace|placeholder|example|demo/i.test(customerSecret)) missing.push('CUSTOMER_AUTH_SECRET');
21:   if (!databasePath || !path.isAbsolute(databasePath)) missing.push('DATABASE_PATH (absolute persistent path)');
22:   try {
23:     const parsed = new URL(baseUrl);
24:     if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
25:       missing.push('PUBLIC_BASE_URL (HTTPS origin only)');
26:     }
27:   } catch { missing.push('PUBLIC_BASE_URL (HTTPS origin only)'); }
28: 
29:   if (env.ADMIN_BOOTSTRAP_RESET?.trim() && env.ADMIN_BOOTSTRAP_RESET.trim().length < 32) {
30:     missing.push('ADMIN_BOOTSTRAP_RESET (one-time token, 32+ characters)');
31:   }
32:   if (env.TRUST_PROXY_HOPS != null && env.TRUST_PROXY_HOPS !== '') {
33:     const hops = Number(env.TRUST_PROXY_HOPS);
34:     if (!Number.isInteger(hops) || hops < 0 || hops > 5) missing.push('TRUST_PROXY_HOPS (integer 0..5)');
35:   }
36: 
37:   if (missing.length) throw new Error(`Unsafe production configuration. Fix: ${[...new Set(missing)].join(', ')}`);
38: }
```


<a id="s57"></a>
## S57 — `src/services/safeUrl.ts`

SHA256 `75c4efa79431ddf47f7b5d838f3a487221e65f1c2247e5f0a256f127f9f57b7e` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/services/safeUrl.ts)

```text
60: 
61: export function isUnsafeHostname(rawHostname: string): boolean {
62:   const hostname = unbracket(rawHostname);
63:   if (!hostname || hostname === 'localhost') return true;
64:   if (isIP(hostname)) return isUnsafeIpAddress(hostname);
65:   if (!hostname.includes('.') || BLOCKED_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) return true;
66:   return false;
67: }
68: 
69: function validatePort(url: URL): void {
70:   const expected = url.protocol === 'https:' ? '443' : '80';
71:   if (url.port && url.port !== expected) {
72:     throw new UnsafeUrlError('Les ports Web non standards ne sont pas autorisés.');
73:   }
74: }
75: 
76: export function parsePublicHttpUrl(raw: unknown): URL {
77:   if (typeof raw !== 'string' || !raw.trim() || raw.length > 4096) throw new UnsafeUrlError();
78:   let parsed: URL;
79:   try {
80:     parsed = new URL(raw.trim());
81:   } catch {
82:     throw new UnsafeUrlError('Veuillez fournir une URL Web valide.');
83:   }
84:   if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password || isUnsafeHostname(parsed.hostname)) {
85:     throw new UnsafeUrlError();
86:   }
87:   validatePort(parsed);
88:   return parsed;
89: }
90: 
91: /** Resolve every address before a server-side request and reject the whole host
92:  * if any answer is private/reserved. The validated address list is then pinned
93:  * into the socket lookup below; the HTTP client never resolves the hostname a
94:  * second time (closing the DNS-rebinding TOCTOU window). */
95: export async function resolveSafeHttpUrl(raw: unknown, resolver: HostResolver = systemResolver): Promise<ResolvedSafeUrl> {
96:   const url = parsePublicHttpUrl(raw);
97:   const hostname = unbracket(url.hostname);
98:   if (isIP(hostname)) return { url, addresses: [hostname] };
99: 
100:   let answers: Array<{ address: string; family: number }>;
101:   try {
102:     answers = await resolver(hostname);
103:   } catch {
104:     throw new UnsafeUrlError('Ce domaine est introuvable ou inaccessible.');
105:   }
106:   const addresses = [...new Set(answers.map((answer) => String(answer.address || '')))].filter(Boolean);
107:   if (!addresses.length || addresses.some(isUnsafeIpAddress)) throw new UnsafeUrlError();
108:   return { url, addresses };
109: }
110: 
111: /** Build a Node lookup callback that can return ONLY the DNS addresses that
112:  * were validated above. Supports Node's single-address and `all: true` forms. */
113: export function createPinnedLookup(addresses: string[]): (hostname: string, options: any, callback: (...args: any[]) => void) => void {
114:   if (!addresses.length || addresses.some(isUnsafeIpAddress)) throw new UnsafeUrlError();
115:   const checked = addresses.map((address) => ({ address, family: isIP(address) }));
116:   return (_hostname, options, callback) => {
117:     if (options && typeof options === 'object' && options.all) {
118:       const family = Number(options.family || 0);
119:       const selected = family ? checked.filter((entry) => entry.family === family) : checked;
120:       if (!selected.length) return callback(Object.assign(new Error('No validated address for requested family'), { code: 'ENOTFOUND' }));
121:       callback(null, selected);
122:       return;
```

```text
180:       const noBody = method === 'HEAD' || [204, 205, 304].includes(incoming.statusCode || 0);
181:       const body = noBody ? null : Readable.toWeb(incoming) as ReadableStream<Uint8Array>;
182:       if (noBody) incoming.resume();
183:       const cleanup = () => signal?.removeEventListener('abort', onAbort);
184:       incoming.once('end', cleanup);
185:       incoming.once('close', cleanup);
186:       resolve(new Response(body, {
187:         status: incoming.statusCode || 502,
188:         statusText: incoming.statusMessage,
189:         headers,
190:       }));
191:     });
192:     const onAbort = () => req.destroy(abortError(signal!));
193:     signal?.addEventListener('abort', onAbort, { once: true });
194:     req.once('error', (error) => {
195:       signal?.removeEventListener('abort', onAbort);
196:       reject(error);
197:     });
198:     req.end();
199:   });
200: }
201: 
202: export type SafeRemoteTransport = (target: ResolvedSafeUrl, init: RequestInit) => Promise<Response>;
203: 
204: const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
205: const MAX_SAFE_REMOTE_REQUEST_MS = 15_000;
206: const SENSITIVE_REDIRECT_HEADERS = new Set(['authorization', 'cookie', 'proxy-authorization']);
207: 
208: /** Validate DNS before each hop and pin each actual connection to that checked
209:  * address. Sensitive headers are stripped if a redirect changes origin. */
210: export async function fetchSafeRemote(
211:   raw: string,
212:   init: RequestInit = {},
213:   maxRedirects = 3,
214:   resolver: HostResolver = systemResolver,
215:   transport: SafeRemoteTransport = requestPinned,
216: ): Promise<Response> {
217:   if (!Number.isInteger(maxRedirects) || maxRedirects < 0 || maxRedirects > 10) {
218:     throw new UnsafeUrlError('Nombre de redirections invalide.');
219:   }
220:   const overallTimeout = AbortSignal.timeout(MAX_SAFE_REMOTE_REQUEST_MS);
221:   const suppliedSignal = init.signal || undefined;
222:   const signal = suppliedSignal ? AbortSignal.any([suppliedSignal, overallTimeout]) : overallTimeout;
223:   let current = raw;
224:   let currentInit: RequestInit = { ...init, signal };
225:   for (let redirect = 0; redirect <= maxRedirects; redirect += 1) {
226:     const safe = await resolveSafeHttpUrl(current, resolver);
227:     const response = await transport(safe, currentInit);
228:     if (!REDIRECT_STATUSES.has(response.status)) return response;
229:     const location = response.headers.get('location');
230:     await response.body?.cancel().catch(() => undefined);
231:     if (!location || redirect === maxRedirects) throw new UnsafeUrlError('Trop de redirections externes.');
232:     const next = new URL(location, safe.url);
233:     if (next.origin !== safe.url.origin) {
234:       const headers = new Headers(currentInit.headers);
235:       for (const header of SENSITIVE_REDIRECT_HEADERS) headers.delete(header);
236:       currentInit = { ...currentInit, headers };
237:     }
238:     current = next.toString();
239:   }
240:   throw new UnsafeUrlError();
```


<a id="s58"></a>
## S58 — `src/documents/fileAccess.ts`

SHA256 `b305eff686e73bbd22c6017453445e6199c6234ebc26008aed02bf077d495507` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/documents/fileAccess.ts)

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


<a id="s59"></a>
## S59 — `src/erp-core/storage.ts`

SHA256 `81bbebbdd73eedcdc25d2e31a1ea14a82287213bee1e73600d342841ecbcffb5` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/erp-core/storage.ts)

```text
1: /**
2:  * ZAYROVI ERP Core — Storage (P0 security foundation).
3:  *
4:  * One rule, enforced in code: a document under the private root is NEVER
5:  * reachable through a public URL. Public media keeps its existing shape
6:  * (`/uploads/<file>` and `/uploads/hero/*`) so no persisted content changes.
7:  *
8:  * Layout on disk (same volume as SQLite, so the existing backup covers it):
9:  *
10:  *   <data>/uploads/            PUBLIC   images/videos for CMS (unchanged)
11:  *   <data>/uploads/hero/       PUBLIC   hero visuals (unchanged)
12:  *   <data>/uploads/invoices/   PRIVATE  LEGACY location — grandfathered as private
13:  *   <data>/uploads/deposits/   PRIVATE  LEGACY location — grandfathered as private
14:  *   <data>/private/documents/            new canonical private root
15:  *     ├── invoices/
16:  *     ├── payment-proofs/
17:  *     └── employee-documents/
18:  *
19:  * Legacy rows store ABSOLUTE paths (orders.invoice_path, payment_proofs.file_path),
20:  * which is exactly why the private root is resolved relative to DATABASE_PATH —
21:  * the same rule `src/services/invoice.ts` already uses — so old and new files
22:  * live on the persisted volume either way.
23:  */
24: import fs from 'node:fs';
25: import path from 'node:path';
26: 
27: /** Sub-paths that are always private, wherever they appear under `uploads/`. */
28: export const LEGACY_PRIVATE_UPLOAD_DIRS = ['invoices', 'deposits'] as const;
29: /** Sub-paths explicitly published under `/uploads`. */
30: export const PUBLIC_UPLOAD_DIRS = ['hero', 'lens'] as const;
31: 
32: export interface PublicUploadsView {
33:   root: string;
34:   publicDirs: string[];
35: }
36: 
37: export function dataDirectory(): string {
38:   // Mirrors services/invoice.ts: uploads sit next to the database file so the
39:   // persisted Render disk (and scripts/backup-sqlite.mjs) always cover both.
40:   const dbPath = process.env.DATABASE_PATH || './data/qatafo_cart.sqlite';
41:   if (dbPath.trim() === ':memory:') return path.resolve(process.cwd(), 'data');
42:   return path.dirname(path.resolve(dbPath));
43: }
44: 
45: /**
46:  * Create a private directory AND assert its mode.
47:  *
48:  * `mkdir(mode)` only applies the mode to directories it actually creates: when the
49:  * target (or a parent) already exists — from an earlier process, a deploy script, or
50:  * another module — the mode of whoever got there first wins. A tree that holds
51:  * invoices, transfer proofs and employee documents must not inherit an accident, so
52:  * the mode is repaired on every use. Idempotent and cheap (one stat, a chmod only
53:  * when the mode drifted). On a read-only volume the chmod is skipped and the URL
54:  * guard in src/server.ts stays the primary control.
55:  */
56: function ensurePrivateDirectory(dir: string): string {
57:   fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
58:   try {
59:     if ((fs.statSync(dir).mode & 0o777) !== 0o700) fs.chmodSync(dir, 0o700);
60:   } catch {
61:     /* read-only or restricted volume: never fail a request over local permissions */
62:   }
63:   return dir;
64: }
65: 
66: function privateDocumentsRootPath(): string {
67:   const data = dataDirectory();
68:   return ensurePrivateDirectory(path.join(data, 'private', 'documents'));
69: }
70: 
71: /** Private document kinds. A new kind needs no other change than this list. */
72: export const PRIVATE_DOCUMENT_KINDS = ['invoices', 'payment-proofs', 'employee-documents'] as const;
73: export type PrivateDocumentKind = (typeof PRIVATE_DOCUMENT_KINDS)[number];
74: 
75: export function privateDocumentsRoot(): string {
76:   return privateDocumentsRootPath();
77: }
78: 
79: export function privateDirectory(kind: PrivateDocumentKind): string {
80:   const root = privateDocumentsRoot();
81:   const dir = path.join(root, kind);
82:   return ensurePrivateDirectory(dir);
83: }
84: 
85: /** True when an absolute path lives inside the private documents root or a legacy private dir. */
86: export function isPrivateDocumentPath(absolutePath: unknown): boolean {
87:   const target = typeof absolutePath === 'string' ? path.resolve(absolutePath) : '';
88:   if (!target) return false;
89:   const data = dataDirectory();
90:   const privateRoot = path.join(data, 'private');
91:   if (target === privateRoot || target.startsWith(privateRoot + path.sep)) return true;
92:   return LEGACY_PRIVATE_UPLOAD_DIRS.some((dir) => {
93:     const legacy = path.join(data, 'uploads', dir);
94:     return target.startsWith(legacy + path.sep);
95:   });
96: }
97: 
98: /**
99:  * Can this absolute path be reached through `/uploads`?
100:  * Only files directly in `uploads/` or in an explicitly public sub-dir.
101:  */
102: export function isPublicUploadPath(absolutePath: unknown): boolean {
103:   const target = typeof absolutePath === 'string' ? path.resolve(absolutePath) : '';
104:   if (!target || isPrivateDocumentPath(target)) return false;
105:   const root = path.resolve(dataDirectory(), 'uploads');
106:   if (!target.startsWith(root + path.sep)) return false;
107:   const relative = path.relative(root, target);
108:   const first = relative.split(path.sep)[0] ?? '';
109:   if (relative.includes('..')) return false;
110:   return !first.endsWith('.sqlite') && (relative.includes(path.sep) ? (PUBLIC_UPLOAD_DIRS as readonly string[]).includes(first) : true);
111: }
112: 
113: /** Public URL for a file written in the public uploads tree ('' when not publicable). */
114: export function publicUploadUrl(filename: string): string {
115:   const safe = String(filename || '').replace(/^[/\\]+/, '');
116:   return safe && !safe.includes('..') && !safe.includes(path.sep) ? `/uploads/${safe}` : '';
117: }
118: 
119: export function publicUploadsView(): PublicUploadsView {
120:   return { root: path.resolve(dataDirectory(), 'uploads'), publicDirs: [...PUBLIC_UPLOAD_DIRS] };
```


<a id="s60"></a>
## S60 — `src/services/imageWork.ts`

SHA256 `8f544612610dcc6a7d2595a63478e0875fcaf39407b52ebd0070dd2af94720f1` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/services/imageWork.ts)

```text
1: /** Process-local single-flight and bounded heavy work. Composition may call other
2:  * media helpers: only leaf pipelines acquire slots, preventing nested deadlocks. */
3: import fs from 'node:fs';
4: import { randomUUID } from 'node:crypto';
5: export class ImageBusyError extends Error {
6:   readonly code = 'IMAGE_BUSY';
7:   constructor() { super('Image processing queue is full'); }
8: }
9: export function createImageScheduler(concurrency = 2, maxQueued = 24, maxWaitMs = 8_000) {
10:   if (!Number.isInteger(concurrency) || concurrency < 1 || !Number.isInteger(maxQueued) || maxQueued < 0 || !Number.isFinite(maxWaitMs) || maxWaitMs < 1)
11:     throw new Error('Invalid image scheduler limits');
12:   const pending = new Map<string, Promise<unknown>>();
13:   const queue: Array<() => void> = [];
14:   let active = 0;
15:   function share<T>(key: string, work: () => Promise<T>): Promise<T> {
16:     const existing = pending.get(key);
17:     if (existing) return existing as Promise<T>;
18:     if (pending.size >= 128) return Promise.reject(new ImageBusyError());
19:     const task = Promise.resolve().then(work).finally(() => pending.delete(key));
20:     pending.set(key, task);
21:     return task;
22:   }
23:   async function limit<T>(work: () => Promise<T>): Promise<T> {
24:     if (active < concurrency) active++;
25:     else {
26:       if (queue.length >= maxQueued) throw new ImageBusyError();
27:       await new Promise<void>((resolve, reject) => {
28:         const grant = () => { clearTimeout(timer); resolve(); };
29:         const timer = setTimeout(() => {
30:           const index = queue.indexOf(grant);
31:           if (index !== -1) queue.splice(index, 1);
32:           reject(new ImageBusyError());
33:         }, maxWaitMs);
34:         queue.push(grant);
35:       });
36:     }
37:     try { return await work(); }
38:     finally {
39:       const next = queue.shift();
40:       if (next) next(); // transfer this slot, without a race with new arrivals
41:       else active--;
42:     }
43:   }
44:   return { share, limit };
45: }
46: export const imageWork = createImageScheduler();
47: /** Readers never see partially written cache files, including across processes. */
48: export function writeImageCache(file: string, bytes: Buffer | string): void {
49:   const temp = `${file}.${process.pid}.${randomUUID()}.tmp`;
50:   try {
51:     fs.writeFileSync(temp, bytes, { flag: 'wx' });
52:     fs.renameSync(temp, file);
53:   } finally {
54:     try { fs.unlinkSync(temp); } catch { /* rename already consumed it */ }
55:   }
56: }
```


<a id="s61"></a>
## S61 — `src/services/opsMetrics.ts`

SHA256 `30f7096603bf41415a92165e8369f1d425e24e4443c3ba4bd95a1f1179b09804` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/services/opsMetrics.ts)

```text
1: /**
2:  * MÉTRIQUES D'EXPLOITATION — « quand faut-il un serveur de plus ? » (12/11/2026).
3:  *
4:  * La question ne se tranche pas au nombre d'utilisateurs : elle se tranche sur
5:  * des MESURES soutenues. Ce module les produit, sans dépendance et sans service
6:  * externe :
7:  *
8:  *  • CPU du processus en % de la part ALLOUÉE (quota cgroup : 0,5 vCPU sur le
9:  *    plan Starter de Render, pas les cœurs de la machine hôte) ;
10:  *  • mémoire RSS / tas V8 en % de la limite du conteneur ;
11:  *  • retard de la boucle d'événements (p99) — LE signal propre à Node :
12:  *    SQLite (better-sqlite3), sharp en mode synchrone, JSDOM… bloquent tout le
13:  *    processus. Boucle bloquée = CPU/base ; boucle libre mais latence haute =
14:  *    attente d'un fournisseur externe ou du réseau (ajouter un serveur n'y
15:  *    changera RIEN) ;
16:  *  • débit, erreurs 5xx et latence p50/p95/p99 par famille de routes ;
17:  *  • disque : occupation du volume de données (base, médias, sauvegardes, caches).
18:  *
19:  * Fenêtres glissantes 1 / 5 / 15 / 60 min (seaux d'une minute en mémoire) et un
20:  * historique horaire persistant (`ops_metrics_hourly`, 90 jours) pour juger du
21:  * « soutenu » : un pic de 2 minutes ne justifie aucun achat.
22:  *
23:  * Les SIGNAUX appliquent la grille de l'audit d'architecture
24:  * (docs/ZAYROVI_ARCHITECTURE_SCALABLE_AR_2026-11-12.md, §5). Chaque signal dit
25:  * quoi CHERCHER avant de payer : la première réponse à une saturation est la
26:  * route qui la cause, pas une machine de plus.
27:  *
28:  * Plusieurs instances un jour : chaque instance publie ses propres chiffres
29:  * (`instance`) ; l'agrégation se fera dans l'outil de supervision (Prometheus :
30:  * `/api/ops/metrics`, protégé par `OPS_METRICS_TOKEN`).
31:  */
32: import fs from 'node:fs';
33: import os from 'node:os';
34: import path from 'node:path';
35: import { monitorEventLoopDelay } from 'node:perf_hooks';
36: import type { NextFunction, Request, Response } from 'express';
37: 
38: /** Bornes des seaux de latence (ms). Le dernier attrape tout le reste. */
39: export const LATENCY_BOUNDS_MS = [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10_000, Number.POSITIVE_INFINITY] as const;
40: 
41: /** Grille de décision (audit §5). Exportée pour les tests et l'écran CRM. */
42: export const OPS_THRESHOLDS = {
43:   cpuWarning: 85,
44:   cpuCritical: 95,
45:   memoryWarning: 85,
46:   memoryCritical: 95,
47:   latencyP95Ms: 800,
48:   eventLoopP99Ms: 200,
49:   errorRate: 0.01,
50:   diskWarning: 80,
51:   diskCritical: 90,
52:   /** En dessous, une fenêtre n'a pas assez de requêtes pour juger latence et erreurs. */
53:   minRequests: 50,
54: } as const;
55: 
56: const MAX_GROUPS = 60;
57: const WINDOW_MINUTES = 60;
58: 
59: interface GroupStat { requests: number; errors5xx: number; totalMs: number }
60: interface MinuteBucket {
61:   minute: number;
62:   requests: number;
63:   errors5xx: number;
64:   latency: number[];
65:   groups: Map<string, GroupStat>;
66:   cpuSum: number;
67:   cpuMax: number;
68:   cpuSamples: number;
69:   rssMax: number;
70:   heapMax: number;
71:   loopP99Max: number;
72: }
73: 
74: export interface OpsLimits { cpu: number; memoryBytes: number; source: { cpu: string; memory: string } }
75: 
76: function readText(file: string): string | null {
77:   try { return fs.readFileSync(file, 'utf8').trim(); } catch { return null; }
78: }
79: 
80: /**
81:  * Part de CPU et mémoire réellement ALLOUÉE au conteneur. Ordre : variable
82:  * explicite → cgroup v2 → cgroup v1 → machine. Render, Fly, Docker, Kubernetes
83:  * posent tous un quota cgroup : c'est lui qui compte, pas `os.cpus()`.
84:  */
85: export function detectLimits(env: NodeJS.ProcessEnv = process.env, read: (file: string) => string | null = readText): OpsLimits {
```

```text
480:         loopP99Ms: loop.percentile(99) / 1e6,
481:       });
482:       loop.reset();
483:     }, every);
484:     timer.unref?.();
485:   }
486:   function stop() { if (timer) clearInterval(timer); timer = null; }
487: 
488:   /** La base n'existe qu'après les middlewares : l'historique s'y branche ensuite. */
489:   function attachStore(store: HourlyStore | null) { options.store = store; }
490: 
491:   return { middleware, record, sample, summarize, topGroups, disk, snapshot, prometheus, history, start, stop, attachStore, limits };
492: }
493: 
494: export type OpsMetrics = ReturnType<typeof createOpsMetrics>;
495: 
496: /** Schéma de l'historique horaire. Idempotent. */
497: export function ensureOpsMetricsSchema(db: { exec(sql: string): unknown }) {
498:   db.exec(`CREATE TABLE IF NOT EXISTS ops_metrics_hourly (
499:     hour TEXT NOT NULL,
500:     instance TEXT NOT NULL,
501:     requests INTEGER NOT NULL DEFAULT 0,
502:     errors_5xx INTEGER NOT NULL DEFAULT 0,
503:     p95_ms INTEGER,
504:     cpu_avg INTEGER,
505:     cpu_max INTEGER,
506:     rss_max_mb INTEGER,
507:     event_loop_p99_ms INTEGER,
508:     disk_used_pct INTEGER,
509:     PRIMARY KEY (hour, instance)
510:   )`);
511: }
512: 
513: /** Identité d'instance (Render : RENDER_INSTANCE_ID ; ailleurs : nom d'hôte). */
514: export function instanceId(env: NodeJS.ProcessEnv = process.env): string {
515:   // `ZAYROVI_WORKER_ID` : posé par scripts/web-cluster.cjs (plusieurs processus sur la même machine) —
516:   // sans lui, les processus d'un même hôte écraseraient mutuellement leur historique horaire.
517:   const worker = /^\d{1,3}$/.test(String(env.ZAYROVI_WORKER_ID || '')) ? `#${env.ZAYROVI_WORKER_ID}` : '';
518:   return `${String(env.RENDER_INSTANCE_ID || env.HOSTNAME || os.hostname() || 'local').slice(0, 76)}${worker}`;
519: }
520: 
521: /**
522:  * Rôle du processus — préparation du passage à plusieurs instances.
523:  *  • `ZAYROVI_BACKGROUND_JOBS=off` : instance web pure (aucune tâche planifiée) ;
524:  *  • absent / `on` : comportement historique (le processus fait tout).
525:  * Avec SQLite il n'y a qu'UNE instance : la valeur par défaut ne change rien.
```


<a id="s62"></a>
## S62 — `src/services/pushDispatch.ts`

SHA256 `f55d64b9897a084a3d8f9f846119bdeea3f4b01032500de51613c2692e30a125` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/services/pushDispatch.ts)

```text
115: export function pendingPushTargets(db: QatafoDatabase, limit = PUSH_BATCH_LIMIT): PushTarget[] {
116:   const rows = db.all<{
117:     device_id: string; notification_id: string; token: string;
118:     title: string; message: string; action_url: string | null;
119:   }>(`SELECT d.id AS device_id, n.id AS notification_id, d.token,
120:         n.title, n.message, n.action_url
121:       FROM customer_notifications n
122:       JOIN customer_push_devices d
123:         ON d.account_id IS NOT NULL
124:        AND d.account_id = n.account_id
125:        AND d.enabled = 1
126:        AND d.platform = 'android'
127:       LEFT JOIN customer_push_dispatched p
128:         ON p.device_id = d.id AND p.notification_id = n.id
129:       WHERE p.id IS NULL
130:       ORDER BY n.created_at ASC
131:       LIMIT ?`, Math.max(1, Math.floor(limit)));
132: 
133:   return rows.map((row) => ({
134:     deviceId: String(row.device_id),
135:     notificationId: String(row.notification_id),
136:     token: String(row.token || ''),
137:     title: String(row.title || ''),
138:     body: String(row.message || ''),
139:     actionUrl: String(row.action_url || ''),
140:   }));
141: }
142: 
143: export interface DispatchSummary {
144:   sent: number;
145:   invalid: number;
146:   failed: number;
147:   skipped: string | null;
148: }
149: 
150: /**
151:  * Pousse les notifications en attente. Ne jette jamais : c'est une tâche de
152:  * fond, son échec ne doit pas faire tomber le serveur ni la requête en cours.
153:  */
154: export async function dispatchPushNotifications(
155:   db: QatafoDatabase,
156:   options: { limit?: number; config?: PushConfig; fetchImpl?: FetchImpl } = {},
157: ): Promise<DispatchSummary> {
158:   const summary: DispatchSummary = { sent: 0, invalid: 0, failed: 0, skipped: null };
159:   if (!pushConfigured(options.config)) {
160:     // Non configuré n'est pas « envoyé » : on le DIT, l'appelant n'annonce rien.
161:     summary.skipped = 'PUSH_NOT_CONFIGURED';
162:     return summary;
163:   }
164: 
165:   const targets = pendingPushTargets(db, options.limit ?? PUSH_BATCH_LIMIT);
166:   for (const target of targets) {
167:     const outcome = await sendFcmNotification(
168:       target.token,
169:       { title: target.title, body: target.body, data: target.actionUrl ? { actionUrl: target.actionUrl, notificationId: target.notificationId } : { notificationId: target.notificationId } },
170:       { config: options.config, fetchImpl: options.fetchImpl },
171:     );
172:     const now = new Date().toISOString();
173:     db.run(`INSERT OR IGNORE INTO customer_push_dispatched
174:       (id,device_id,notification_id,status,detail,created_at) VALUES (?,?,?,?,?,?)`,
175:       `push_${randomUUID()}`, target.deviceId, target.notificationId, outcome.status,
176:       'reason' in outcome ? outcome.reason : 'sent', now);
177: 
178:     if (outcome.status === 'sent') summary.sent += 1;
179:     else if (outcome.status === 'invalid') {
180:       summary.invalid += 1;
181:       // Le jeton n'existe plus chez Google : le garder actif ferait réessayer
182:       // pour rien à chaque passage. On le désactive, c'est le seul moment où
183:       // on apprend qu'un appareil est parti.
184:       db.run('UPDATE customer_push_devices SET enabled=0, updated_at=? WHERE id=?', now, target.deviceId);
185:     } else summary.failed += 1;
186:   }
187:   return summary;
188: }
```


<a id="s63"></a>
## S63 — `src/customer/accountMail.ts`

SHA256 `639c95176b31b96b6f33b3fa9545ddc110fa07b1539fb2a032ad6896b17c3bff` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/customer/accountMail.ts)

```text
1: import { FONT_STACK, BRAND, mailIdentityStyle } from '../services/brandDocuments';
2: /** Durable transactional mail. Sensitive payloads are encrypted at rest, never logged. */
3: import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
4: import { QatafoDatabase } from '../db/database';
5: import { MailInput, mailerReady, sendMail } from '../services/mailer';
6: import { customerAuthReady, requireCustomerAuthSecret } from './auth';
7: import { FROZEN_CRYPTO_LABELS } from '../../shared/formerBrand';
8: import { BRAND_LOGO_EMAIL } from '../../shared/brandLogo.generated';
9: 
10: export function customerPublicOrigin(): string {
11:   try {
12:     const url = new URL(process.env.PUBLIC_BASE_URL || process.env.RENDER_EXTERNAL_URL || '');
13:     const local = process.env.NODE_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(url.hostname);
14:     if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash || url.pathname !== '/') return '';
15:     return url.origin;
16:   } catch { return ''; }
17: }
18: export const passwordRecoveryReady = () => customerAuthReady() && mailerReady() && Boolean(customerPublicOrigin());
19: const escape = (value: string) => value.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]!));
20: const key = () => createHash('sha256').update(`${FROZEN_CRYPTO_LABELS.authMail}\0${requireCustomerAuthSecret()}`).digest();
21: function seal(input: MailInput): string {
22:   const iv = randomBytes(12);
23:   const cipher = createCipheriv('aes-256-gcm', key(), iv);
24:   const ciphertext = Buffer.concat([cipher.update(JSON.stringify(input), 'utf8'), cipher.final()]);
25:   return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString('base64');
26: }
27: function unseal(payload: string): MailInput {
28:   const buffer = Buffer.from(payload, 'base64');
29:   const decipher = createDecipheriv('aes-256-gcm', key(), buffer.subarray(0, 12));
30:   decipher.setAuthTag(buffer.subarray(12, 28));
31:   return JSON.parse(Buffer.concat([decipher.update(buffer.subarray(28)), decipher.final()]).toString('utf8'));
32: }
33: /** Mail header: the official logo (dark master on the black band) when the public origin is known; the name otherwise.
34:  *  The image's alt text keeps the brand readable when a client blocks images. */
35: function mailBrandHeader(): string {
36:   const origin = customerPublicOrigin();
37:   if (!origin) return 'ZAYROVI';
38:   return `<img src="${escape(origin + BRAND_LOGO_EMAIL.path)}" width="${BRAND_LOGO_EMAIL.width}" height="${BRAND_LOGO_EMAIL.height}" alt="ZAYROVI" style="display:inline-block;border:0;height:${BRAND_LOGO_EMAIL.height}px;width:auto;color:#FFFFFF;font-weight:bold;letter-spacing:3px">`;
39: }
40: 
41: export function authMailTemplate(ar: boolean, title: string, body: string, action?: { label: string; url: string }): string {
42:   return `<!doctype html><html lang="${ar ? 'ar' : 'fr'}" dir="${ar ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">${mailIdentityStyle()}</head><body style="margin:0;background:#FFFFFF;font-family:${FONT_STACK};color:#000000"><div style="max-width:520px;margin:32px auto;background:#fff;border-radius:24px;overflow:hidden"><div style="background:${BRAND.colors.ink};color:#FFFFFF;border-bottom:3px solid ${BRAND.colors.ink};padding:24px;text-align:center;font-weight:bold;letter-spacing:3px">${mailBrandHeader()}</div><div style="padding:32px;line-height:1.8"><h1 style="font-size:24px">${escape(title)}</h1>${body}${action ? `<p style="margin:28px 0"><a href="${escape(action.url)}" style="display:inline-block;background:${BRAND.colors.action};color:${BRAND.colors.onAction};padding:12px 24px;border-radius:24px;text-decoration:none;font-weight:bold">${escape(action.label)}</a></p>` : ''}<p style="font-size:12px;color:${BRAND.colors.muted}">${ar ? 'لن تطلب منك ZAYROVI كلمة المرور أو رمز التحقق عبر البريد.' : 'ZAYROVI ne vous demandera jamais votre mot de passe ou votre code de vérification par e-mail.'}</p></div></div></body></html>`;
43: }
44: export function enqueueAuthMail(db: QatafoDatabase, accountId: string, kind: string, input: MailInput, options: { dedupKey: string; expiresAt?: string; resetHash?: string }) {
45:   const now = new Date().toISOString();
46:   db.run(`INSERT OR IGNORE INTO customer_auth_mail_jobs (id,dedup_key,account_id,kind,reset_hash,payload,next_attempt_at,expires_at,created_at)
47:     VALUES (?,?,?,?,?,?,?,?,?)`, randomUUID(), options.dedupKey, accountId, kind, options.resetHash || null, seal(input), now,
48:     options.expiresAt || new Date(Date.now() + 7 * 86400_000).toISOString(), now);
49: }
50: export function enqueueWelcomeMail(db: QatafoDatabase, accountId: string) {
51:   const account = db.get<any>('SELECT * FROM customer_accounts WHERE id=?', accountId);
52:   if (!account?.email || account.status !== 'ACTIVE') return;
53:   const ar = account.locale?.startsWith('ar');
54:   const title = ar ? 'مرحبًا بك في ZAYROVI!' : 'Bienvenue chez ZAYROVI !';
55:   const name = escape(account.display_name || (ar ? 'عميلنا العزيز' : 'cher client'));
56:   const origin = customerPublicOrigin();
57:   enqueueAuthMail(db, accountId, 'WELCOME', { to: account.email, subject: title, html: authMailTemplate(ar, title,
58:     ar ? `<p>أهلًا ${name}،</p><p>تم إنشاء حسابك بنجاح. يمكنك الآن حفظ منتجاتك المفضلة ومتابعة طلباتك من حسابك.</p><p>شكرًا لاختيارك ZAYROVI.</p>`
59:       : `<p>Bonjour ${name},</p><p>Votre compte a été créé. Retrouvez vos favoris et suivez vos commandes depuis votre espace personnel.</p><p>Merci de rejoindre ZAYROVI.</p>`,
60:     origin ? { label: ar ? 'اكتشف ZAYROVI' : 'Découvrir ZAYROVI', url: origin } : undefined) }, { dedupKey: `welcome:${accountId}` });
61: }
62: 
63: /** Single-process guard + database leases for multiple workers. Provider acceptance != inbox delivery. */
64: const running = new WeakSet<QatafoDatabase>();
65: export async function processCustomerAuthMail(db: QatafoDatabase): Promise<void> {
66:   if (running.has(db) || !customerAuthReady()) return;
67:   running.add(db);
68:   try {
69:     const now = new Date().toISOString();
70:     db.run(`UPDATE customer_auth_mail_jobs SET status='CANCELLED',payload='' WHERE status IN ('PENDING','SENDING') AND expires_at<=?`, now);
71:     db.run(`DELETE FROM customer_auth_mail_jobs WHERE created_at<? AND status IN ('SENT','FAILED','CANCELLED')`, new Date(Date.now() - 30 * 86400_000).toISOString());
72:     db.run('DELETE FROM customer_password_resets WHERE expires_at<?', new Date(Date.now() - 86400_000).toISOString());
73:     db.run('DELETE FROM customer_auth_rate_limits WHERE expires_at<?', Date.now());
74:     if (!mailerReady()) return;
75:     const jobs = db.all<any>(`SELECT * FROM customer_auth_mail_jobs WHERE (status='PENDING' AND next_attempt_at<=?) OR (status='SENDING' AND lease_until<=?) ORDER BY created_at LIMIT 5`, now, now);
76:     for (const job of jobs) {
77:       const claimed = db.run(`UPDATE customer_auth_mail_jobs SET status='SENDING',lease_until=?,attempts=attempts+1 WHERE id=? AND (status='PENDING' OR (status='SENDING' AND lease_until<=?))`,
78:         new Date(Date.now() + 60_000).toISOString(), job.id, now);
79:       if (!claimed.changes) continue;
80:       try {
81:         const input = unseal(job.payload);
82:         const account = db.get<any>('SELECT email,status FROM customer_accounts WHERE id=?', job.account_id);
83:         const reset = job.reset_hash ? db.get<any>('SELECT * FROM customer_password_resets WHERE token_hash=? AND consumed_at IS NULL AND expires_at>?', job.reset_hash, new Date().toISOString()) : null;
84:         if (account?.status !== 'ACTIVE' || account.email?.toLowerCase() !== input.to.toLowerCase() || (job.reset_hash && !reset)) {
85:           db.run("UPDATE customer_auth_mail_jobs SET status='CANCELLED',payload='' WHERE id=?", job.id); continue;
86:         }
87:         const result = await sendMail({ ...input, idempotencyKey: job.id });
88:         if (result.delivered) db.run("UPDATE customer_auth_mail_jobs SET status='SENT',payload='',last_error=NULL,sent_at=? WHERE id=? AND status='SENDING'", new Date().toISOString(), job.id);
89:         else {
90:           const terminal = job.attempts + 1 >= 5;
```


<a id="s64"></a>
## S64 — `scripts/backup-sqlite.mjs`

SHA256 `6116e9d3eb7db8eaa77afaab39d53039eb842fe0412ca7b9c9093c6ffe66b2d1` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/scripts/backup-sqlite.mjs)

```text
1: import fs from 'node:fs';
2: import path from 'node:path';
3: import process from 'node:process';
4: import { createHash, createHmac } from 'node:crypto';
5: import { createRequire } from 'node:module';
6: 
7: const require = createRequire(import.meta.url);
8: const Database = require('better-sqlite3');
9: 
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
```

```text
63:     endpoint: String(process.env.BACKUP_S3_ENDPOINT || '').trim().replace(/\/$/, ''),
64:     bucket: String(process.env.BACKUP_S3_BUCKET || '').trim(),
65:     region: String(process.env.BACKUP_S3_REGION || 'auto').trim(),
66:     accessKeyId: String(process.env.BACKUP_S3_ACCESS_KEY_ID || '').trim(),
67:     secretAccessKey: String(process.env.BACKUP_S3_SECRET_ACCESS_KEY || '').trim(),
68:     prefix: String(process.env.BACKUP_S3_PREFIX || 'zayrovi/sqlite').trim().replace(/^\/+|\/+$/g, ''),
69:   };
70:   const values = [config.endpoint, config.bucket, config.accessKeyId, config.secretAccessKey];
71:   const configured = values.every(Boolean);
72:   const partiallyConfigured = values.some(Boolean) && !configured;
73:   const required = /^(1|true|yes)$/i.test(String(process.env.BACKUP_REQUIRE_EXTERNAL || ''));
74:   if (partiallyConfigured) throw new Error('BACKUP_S3_CONFIGURATION_INCOMPLETE');
75:   if (!configured) {
76:     if (required) throw new Error('BACKUP_EXTERNAL_REQUIRED_BUT_NOT_CONFIGURED');
77:     return null;
78:   }
79: 
80:   const endpoint = new URL(config.endpoint);
81:   if (endpoint.protocol !== 'https:') throw new Error('BACKUP_S3_ENDPOINT_MUST_USE_HTTPS');
82:   const now = new Date();
83:   const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
84:   const dateStamp = amzDate.slice(0, 8);
```

```text
142:     fs.rmSync(filePath, { force: true });
143:     removed += 1;
144:   }
145: }
146: 
147: console.log(JSON.stringify({
148:   success: true,
149:   database: databasePath,
150:   backup: destination,
151:   bytes: fs.statSync(destination).size,
152:   integrity,
153:   foreignKeyViolations,
154:   external,
155:   retentionDays,
156:   removed,
157: }, null, 2));
```


<a id="s65"></a>
## S65 — `scripts/verify-sqlite-backup.mjs`

SHA256 `e0c6e6ea0d40589f99655e3e060adce55d2be2bab2f8f966b9990efbb57a49c7` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/scripts/verify-sqlite-backup.mjs)

```text
1: /** Isolated restore drill; never overwrites a database or runs application migrations. */
2: import fs from 'node:fs';
3: import os from 'node:os';
4: import path from 'node:path';
5: import { createRequire } from 'node:module';
6: const Database = createRequire(import.meta.url)('better-sqlite3');
7: const input = process.argv[2];
8: if (!input) {
9:   console.error('Usage: npm run backup:verify -- /path/to/backup.sqlite');
10:   process.exit(1);
11: }
12: let root, source, restored;
13: try {
14:   source = new Database(path.resolve(input), { readonly: true, fileMustExist: true });
15:   root = fs.mkdtempSync(path.join(os.tmpdir(), 'zayrovi-restore-drill-'));
16:   fs.chmodSync(root, 0o700);
17:   const destination = path.join(root, 'restored.sqlite');
18:   // SQLite backup API includes committed WAL data; never copy an open main file alone.
19:   await source.backup(destination);
20:   source.close(); source = undefined;
21:   restored = new Database(destination, { readonly: true, fileMustExist: true });
22:   const integrity = restored.pragma('integrity_check');
23:   if (integrity.length !== 1 || integrity[0].integrity_check !== 'ok') throw new Error('RESTORE_INTEGRITY_FAILED');
24:   if (restored.pragma('foreign_key_check').length) throw new Error('RESTORE_FOREIGN_KEYS_FAILED');
25:   const tables = restored.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
26:   let rows = 0;
27:   for (const { name } of tables) {
28:     const quoted = '"' + name.replaceAll('"', '""') + '"';
29:     rows += Number(restored.prepare(`SELECT COUNT(*) n FROM ${quoted}`).get().n);
30:   }
31:   console.log(JSON.stringify({ success: true, integrity: 'ok', foreignKeyViolations: 0, tables: tables.length, rows, applicationBootTested: false, uploadsVerified: false }));
32: } catch {
33:   // Do not print database contents, SQL or external configuration in diagnostics.
34:   console.error('BACKUP_RESTORE_VERIFICATION_FAILED');
35:   process.exitCode = 1;
36: } finally {
37:   restored?.close(); source?.close();
38:   if (root) fs.rmSync(root, { recursive: true, force: true });
39: }
```


<a id="s66"></a>
## S66 — `render.yaml`

SHA256 `a73ab6bcc5d1c80b128d27105ae4ad4965b48924b62284777cb5a9710de72ba6` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/render.yaml)

```text
1: services:
2:   - type: web
3:     name: ayrovi
4:     runtime: node
5:     region: frankfurt
6:     plan: starter
7:     buildCommand: npm ci --include=dev && npm run build
8:     startCommand: npm start
9:     healthCheckPath: /api/ready
10:     disk:
11:       name: ayrovi-data
12:       mountPath: /opt/render/project/src/data
13:       sizeGB: 1
14:     envVars:
15:       - key: NODE_ENV
16:         value: production
17:       - key: NODE_VERSION
18:         value: 22.23.4
19:       - key: DATABASE_PATH
20:         value: /opt/render/project/src/data/qatafo.sqlite
21:       # Audit d'architecture 12/11 : les caches qui se RECALCULENT (vignettes, images
22:       # redimensionnées/détourées, variantes, enrichissement) quittent le disque
23:       # persistant de 1 Go — leurs plafonds additionnés dépassaient sa taille, et un
24:       # disque plein empêche SQLite d'écrire. Hors du point de montage `data/` :
25:       # système de fichiers du conteneur, vidé à chaque déploiement (voulu).
26:       - key: ZAYROVI_CACHE_ROOT
27:         value: /opt/render/project/src/.runtime-cache
28:       # Supervision externe (Prometheus) : /api/ops/metrics reste en 404 tant que ce
29:       # jeton (24 caractères minimum) n'est pas défini.
30:       - key: OPS_METRICS_TOKEN
```

```text
98:         sync: false
99:       - key: ZAYROVI_LENS_LIVE_STOCK
100:         value: 'true'
101:       - key: ZAYROVI_LENS_LIVE_BUDGET
102:         value: '24'
103:       - key: ZAYROVI_LENS_LIVE_CONCURRENCY
104:         value: '8'
105:       - key: ZAYROVI_LENS_LIVE_DEADLINE_MS
106:         value: '25000'
107:       - key: BACKUP_INTERVAL_HOURS
108:         value: 24
109:       - key: BACKUP_RETENTION_DAYS
110:         value: 14
111:       # Optional encrypted-at-rest S3-compatible destination (Cloudflare R2, B2 or S3).
112:       - key: BACKUP_S3_ENDPOINT
113:         sync: false
114:       - key: BACKUP_S3_BUCKET
115:         sync: false
116:       - key: BACKUP_S3_REGION
117:         value: auto
118:       - key: BACKUP_S3_ACCESS_KEY_ID
119:         sync: false
120:       - key: BACKUP_S3_SECRET_ACCESS_KEY
121:         sync: false
122:       - key: BACKUP_S3_PREFIX
123:         value: zayrovi/sqlite
124:       - key: BACKUP_REQUIRE_EXTERNAL
125:         value: 'false'
```


<a id="s67"></a>
## S67 — `web/runtime/start.mjs`

SHA256 `981a3dc4ad8be88f81f08172df2b6b62f2c1f5e8792d70f42dbbb03654096603` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/web/runtime/start.mjs)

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
```

```text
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
```


<a id="s68"></a>
## S68 — `web/landing/build.mjs`

SHA256 `f753d7a774b30d8d0d00d3afc07d9e670b5925288f90fa821102e12e9cec44ce` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/web/landing/build.mjs)

```text
1: import { access, cp, mkdir, rm, writeFile } from 'node:fs/promises';
2: import { fileURLToPath } from 'node:url';
3: import { landingHtml } from './lib/landing.mjs';
4: import { legalHtml, legalPaths } from './lib/legal.mjs';
5: import { originFrom } from '../runtime/config.mjs';
6: const drafts = process.env.NODE_ENV !== 'production' && !process.env.RENDER && process.env.ZAYROVI_LEGAL_DRAFTS === '1';
7: const origin = originFrom(process.env.ZAYROVI_WEB_ORIGIN || 'https://zayrovi.com', { local: process.env.NODE_ENV !== 'production' && !process.env.RENDER });
8: const root = new URL('../../dist/landing/', import.meta.url);
9: await rm(root, { recursive: true, force: true });
10: await cp(new URL('./assets/', import.meta.url), new URL('site-assets/', root), { recursive: true });
11: for (const locale of ['fr', 'ar']) {
12:   const dir = new URL(locale === 'ar' ? 'ar/' : './', root);
13:   await mkdir(dir, { recursive: true });
14:   const html = landingHtml(locale, origin, { drafts });
15:   for (const [, asset] of html.matchAll(/(?:src|href)="\/site-assets\/([^"?]+)"/g)) {
16:     await access(new URL(`site-assets/${asset}`, root));
17:   }
18:   await writeFile(new URL('index.html', dir), html);
19:   if (drafts) for (const slug of legalPaths) await writeFile(new URL(`${slug}.html`, dir), legalHtml(locale, slug, origin));
20: }
21: await writeFile(new URL('build-info.json', root), JSON.stringify({ origin, drafts }));
22: await writeFile(new URL('robots.txt', root), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
23: await writeFile(new URL('sitemap.xml', root), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url><url><loc>${origin}/ar/</loc></url></urlset>`);
24: console.log(`Public web built: ${fileURLToPath(root)} (FR, AR${drafts ? ', legal drafts' : ''})`);
```


<a id="s69"></a>
## S69 — `apps/mobile/package.json`

SHA256 `e37077fb288b72b94df086f69969762be41d05a730027e3381ab415e14d42fd4` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/apps/mobile/package.json)

```text
1: {
2:   "name": "zayrovi",
3:   "version": "2.0.8",
4:   "private": true,
5:   "main": "expo-router/entry",
6:   "scripts": {
7:     "start": "expo start",
8:     "android": "expo start --android",
9:     "ios": "expo start --ios",
10:     "web": "expo start --web",
11:     "typecheck": "tsc --noEmit",
12:     "test": "vitest run",
13:     "test:ui": "jest --config jest.config.js --forceExit",
14:     "copy:check": "vitest run tests/copy.test.ts",
15:     "release:preflight": "node scripts/release-preflight.mjs",
16:     "release:set-api-base": "node scripts/set-api-base.mjs",
17:     "device:acceptance": "node scripts/device-acceptance.mjs",
18:     "tokens:build": "node scripts/gen-tokens.mjs",
19:     "tokens:check": "node scripts/gen-tokens.mjs --check",
20:     "postinstall": "node scripts/patch-router-decoder.cjs"
21:   },
22:   "dependencies": {
23:     "@expo/vector-icons": "^15.1.1",
24:     "@infinitered/react-native-mlkit-object-detection": "5.0.0",
25:     "@react-native-async-storage/async-storage": "^2.2.0",
26:     "@react-native-google-signin/google-signin": "16.1.5",
27:     "@tanstack/react-query": "^5.104.1",
28:     "expo": "~57.0.27",
29:     "expo-audio": "~57.0.5",
30:     "expo-build-properties": "^57.0.10",
31:     "expo-camera": "~57.0.6",
32:     "expo-clipboard": "~57.0.2",
33:     "expo-constants": "~57.0.21",
34:     "expo-crypto": "~57.0.3",
35:     "expo-device": "^57.0.2",
36:     "expo-document-picker": "~57.0.3",
37:     "expo-file-system": "~57.0.7",
38:     "expo-font": "~57.0.4",
```


<a id="s70"></a>
## S70 — `apps/mobile/src/api/config.ts`

SHA256 `671647649298e6a161b20f3575033b31d575fd78acca44d0fdd4982963090245` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/apps/mobile/src/api/config.ts)

```text
1: /**
2:  * Configuration réseau — aucune dépendance à Expo ni à React Native.
3:  *
4:  * Volontairement isolée : la couche API doit rester testable en Node pur
5:  * (voir tests/api.test.ts), sans monter un moteur d'interface.
6:  *
7:  * Surcharge à la construction : EXPO_PUBLIC_API_BASE_URL.
8:  */
9: /**
10:  * الأصل الافتراضي = **الخادم اللي موجود فعلاً**، موش النطاق اللي نحلمو بيه.
11:  *
12:  * `zayrovi.com` ما فيهش خادم يجاوب (07/10/2026): أي حزمة تتبنى بالأصل هذا
13:  * تلقى «ما فماش شبكة» في كل شاشة. الأصل الحقيقي هو خدمة Render اللي يعلن
14:  * عليها الخادم نفسه (`client/src/services/apiOrigin.ts`، و
15:  * `android/app/build.gradle` قبلها).
16:  *
17:  * لمّا `zayrovi.com` يولّي حيّ، التبديل = سطر واحد + بناء جديد — موش أكثر.
18:  */
19: export const DEFAULT_API_BASE_URL = 'https://ayrovi-beta1-moo8.onrender.com';
20: 
21: const configured = String(process.env.EXPO_PUBLIC_API_BASE_URL ?? '').trim();
22: 
23: /**
24:  * Origine de l'API. En production : une origine absolue (`DEFAULT_API_BASE_URL`).
25:  * En développement : `/` — l'application parle à sa propre origine et le proxy
26:  * Metro relaie vers le serveur local (voir metro.config.js). C'est ce qui
27:  * permet à un navigateur hors de la machine de développement de fonctionner
28:  * sans rien connaître du réseau local.
29:  */
30: export const API_BASE_URL = configured.replace(/\/+$/, '');
31: 
32: /**
33:  * Version que l'application DÉCLARE au serveur (`x-zayrovi-client`).
34:  *
35:  * Le serveur refuse toute déclaration qui ne ressemble pas à `mobile/<chiffres>`
36:  * et retombe alors sur le cookie du web — silencieusement, du point de vue de
37:  * l'application. Cette constante est donc un élément du contrat d'authentification,
38:  * pas un libellé d'affichage : elle est vérifiée par un test contre `app.json`
39:  * (`version`), la source unique de la version du paquet.
40:  *
41:  * Surcharge : EXPO_PUBLIC_APP_VERSION (posée par la chaîne de construction).
42:  */
43: export const CLIENT_VERSION = String(process.env.EXPO_PUBLIC_APP_VERSION ?? '').trim() || '2.0.8';
44: 
45: /** En-tête exact attendu par le serveur : `mobile/<version du manifeste>`. */
46: export const CLIENT_HEADER = `mobile/${CLIENT_VERSION}`;
```


<a id="s71"></a>
## S71 — `package.json`

SHA256 `521da8f1b0fac1807ce79edc9eafe8210076dbf9ba7e3b707d7a582cbb3e475e` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/package.json)

```text
1: {
2:   "name": "zayrovi",
3:   "version": "3.10.4",
4:   "description": "ZAYROVI — Universal Cross-Border Shopping & Visual AI Platform (React + Vite + TypeScript)",
5:   "main": "dist/server.js",
6:   "scripts": {
7:     "start": "node dist/server.js",
8:     "dev": "npm run build && node dist/server.js",
9:     "build:client": "vite build",
10:     "build:server": "node -e 'require(\"esbuild\").buildSync({entryPoints:[\"src/server.ts\"],bundle:true,platform:\"node\",target:\"node20\",outfile:\"dist/server.js\",external:[\"better-sqlite3\",\"jsdom\",\"express\",\"compression\",\"cors\",\"dotenv\",\"multer\",\"sharp\",\"pdf-to-img\",\"tesseract.js\",\"mailparser\"]})'",
11:     "build": "npm run build:client && npm run build:landing && npm run build:server",
12:     "typecheck": "tsc --noEmit && tsc -p tsconfig.client.json --noEmit",
13:     "test": "vitest run",
14:     "gate": "bash scripts/prepush-gate.sh",
15:     "hooks:install": "git config core.hooksPath .githooks",
16:     "audit:design": "node verify/zalando-audit.mjs",
17:     "backup": "node scripts/backup-sqlite.mjs",
18:     "android:assetlinks": "node scripts/assetlinks.mjs",
19:     "android:assets": "node scripts/cap-assets.mjs && capacitor-assets generate --android --iconBackgroundColor '#0A0A0A' --iconBackgroundColorDark '#0A0A0A' --splashBackgroundColor '#0A0A0A' --splashBackgroundColorDark '#0A0A0A'",
20:     "android:sync": "cap sync android",
21:     "android:open": "cap open android",
22:     "design:inventory": "node scripts/inventory-customer-design.mjs",
23:     "aywebs:bundles": "node scripts/build-aywebs-capture-bundles.mjs",
24:     "aywebs:bundles:check": "node scripts/build-aywebs-capture-bundles.mjs --check",
25:     "aywebs:bundles:diff": "AYWEBS_BUNDLE_DIFF=1 vitest run tests/aywebs- tests/gallery-capture.test.ts",
26:     "aywebs:fixtures:update": "AYWEBS_FIXTURES_UPDATE=1 vitest run tests/aywebs-store-fixtures.test.ts",
27:     "design:build": "node scripts/build-editorial-design.mjs",
28:     "design:check": "node scripts/build-editorial-design.mjs --check && node scripts/inventory-customer-design.mjs --check && npm run icons:check && npm run identity:check",
29:     "design:browser": "node verify/editorial-system.mjs",
30:     "typography:check": "node scripts/check-zayrovi-typography.mjs",
31:     "verify:editorial-customer": "esbuild verify/editorial-customer-runner.ts --bundle --platform=node --format=cjs --packages=external --outfile=.cache/editorial-customer-runner.cjs && node .cache/editorial-customer-runner.cjs",
32:     "icons:check": "node scripts/check-icon-contract.mjs",
33:     "verify:editorial-states": "esbuild verify/editorial-states-runner.ts --bundle --platform=node --format=cjs --packages=external --outfile=.cache/editorial-states-runner.cjs && node .cache/editorial-states-runner.cjs",
34:     "verify:editorial-account": "esbuild verify/customer-account-functional.ts --bundle --platform=node --format=cjs --packages=external --outfile=.cache/editorial-account-runner.cjs && ZAYROVI_ACCOUNT_OUTPUT=screenshots/editorial/icon-correction/account node .cache/editorial-account-runner.cjs",
35:     "verify:sonim-actions": "node verify/sonim-actions-runner.mjs",
36:     "verify:sonim-history": "node verify/sonim-actions-runner.mjs verify/sonim-history.mjs",
37:     "verify:sonim-media": "node verify/sonim-actions-runner.mjs verify/sonim-media.mjs",
38:     "verify:sonim-playback": "node verify/sonim-actions-runner.mjs verify/sonim-playback.mjs",
39:     "verify:sonim-handsfree": "node verify/sonim-actions-runner.mjs verify/sonim-handsfree.mjs",
40:     "verify:variant-availability": "node verify/sonim-actions-runner.mjs verify/variant-availability.mjs verify/variant-availability-fixture.tsx",
41:     "verify:product-selection": "node verify/sonim-actions-runner.mjs verify/product-selection.mjs verify/product-selection-fixture.tsx",
42:     "verify:purchase-flow": "esbuild verify/purchase-flow-runner.ts --bundle --platform=node --format=cjs --packages=external --outfile=.cache/purchase-flow-runner.cjs && node .cache/purchase-flow-runner.cjs",
43:     "verify:product-variants": "esbuild verify/product-variants.ts --bundle --platform=node --format=cjs --packages=external --outfile=.cache/product-variants.cjs --log-level=error && node .cache/product-variants.cjs",
44:     "verify:image-composition": "esbuild verify/image-composition.ts --bundle --platform=node --format=cjs --packages=external --outfile=.cache/image-composition.cjs --log-level=error && node .cache/image-composition.cjs",
45:     "identity:check": "node scripts/build-editorial-design.mjs --check && node scripts/check-brand-identity.mjs",
46:     "identity:test": "vitest run tests/brand-identity.test.ts",
47:     "fonts:build": "python3 scripts/build-zayrovi-extracted-fonts.py",
```


<a id="s72"></a>
## S72 — `vitest.config.mts`

SHA256 `c782a48b52e87bc3d8ae54d8d788e64d6b13ecee61b3afc63d9893584178425e` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/vitest.config.mts)

```text
1: import { configDefaults, defineConfig } from 'vitest/config';
2: 
3: export default defineConfig({
4:   test: {
5:     globals: true,
6:     environment: 'node',
7:     // الحدّ: اختبارات الموقع/الخادم هنا، واختبارات التطبيق داخل apps/mobile بوحدها.
8:     // بلا هذا السطر، عدّاد الاختبارات هذا يلتقط ملفات التطبيق ويجرّبها ببيئة الخادم.
9:     exclude: [...configDefaults.exclude, 'apps/**'],
10:     // Contrats HTTP/SPA : coquille `public/index.html` temporaire si le build manque.
11:     globalSetup: ['tests/setup/spa-shell.ts'],
12:     // Lots de capture AYWEBs : inerte sauf AYWEBS_BUNDLE_DIFF=1 (cœur complet ≡ lot spécialisé, test par test).
13:     setupFiles: ['tests/setup/capture-bundle-diff.ts'],
14:     // Tests must be hermetic: pin the env BEFORE any module loads so a local
15:     // .env (dotenv n'écrase pas les variables déjà définies) cannot leak into the suite.
16:     env: {
17:       NODE_ENV: 'test',
18:       MAIL_PROVIDER: '',
19:       MAIL_API_KEY: '',
20:       MAIL_FROM: '',
21:       DATABASE_PATH: ':memory:',
22:       ADMIN_EMAIL: 'admin@zayrovi.com',
23:       ADMIN_PASSWORD: 'ZayroviBeta2026!',
24:       CUSTOMER_AUTH_SECRET: 'test-customer-auth-secret-0123456789abcdef0123456789abcdef',
25:       // OTP hermétique : un .env avec webhook placeholder ne doit pas casser la suite.
26:       CUSTOMER_OTP_PROVIDER: 'console',
27:       // Moteur de promotions : la grille DAY est semée inactive pour que les
28:       // montants des tests historiques restent sans remise (tests/promo-engine
29:       // l'active explicitement). Production : env absent = actif.
30:       PROMO_ENGINE_ENABLED: 'false',
31:       // ZAYROVIX : hermétique — aucune clé IA ne fuit dans la suite ; les tests la simulent.
32:       ANTHROPIC_API_KEY: '',
33:       SERPAPI_KEY: '',
34:       SCRAPERAPI_KEY: '',
35:       // S Base hermétique : la clé Apify ne fuit pas d'un .env local.
36:       APIFY_TOKEN: '',
37:       APIFY_1688_ACTOR: '',
38:       APIFY_IMAGE_ACTOR: '',
39:       APIFY_ALIEXPRESS_IMAGE_ACTOR: '',
40:       APIFY_IMAGE_MAX_RESULTS: '',
41:       APIFY_SEARCH_MAX_ITEMS: '',
42:       // S Base — حارس الميزانية (P1-A(a)): hermétique — السقف لا يتسرّب من .env محلي.
43:       SBASE_DAILY_BUDGET_USD: '',
44:       // Z Sourcing (28/11): مفتاح Nexscope وعَلَم المسار القديم — بيئة اختبار معزولة.
45:       NEXSCOPE_API_KEY: '',
46:       SBASE_APIFY_DISABLED: '',
47:       ZSOURCING_NEXSCOPE_TIMEOUT_MS: '',
48:       GROQ_API_KEY: '',
49:       GEMINI_API_KEY: '',
50:       GOOGLE_API_KEY: '',
51:       OPENAI_API_KEY: '',
52:       ZAYROVIX_AI_WEB_SEARCH: 'false',
53: 
54:     },
55:   },
56: });
```


<a id="s73"></a>
## S73 — `.github/workflows/ci.yml`

SHA256 `7a93ae92191550968382f802a09722fd6f08eb55d437d1b0cb8412aa615643dd` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/.github/workflows/ci.yml)

```text
1: name: CI
2: 
3: on:
4:   push:
5:     branches: [main]
6:   pull_request:
7:   # Déclenchable à la main : le workflow APK (mobile-android.yml) rallume les
8:   # vérifications PR sur le head après son commit bot « tailles mesurées ».
9:   workflow_dispatch:
10: 
11: jobs:
12:   typecheck-test:
13:     runs-on: ubuntu-latest
14:     timeout-minutes: 15
15:     permissions:
16:       contents: read
17:       pull-requests: write
18:       actions: write
19:     env:
20:       GH_TOKEN: ${{ github.token }}
21:     steps:
22:       - uses: actions/checkout@v4
23: 
24:       - name: Setup Node
25:         uses: actions/setup-node@v4
26:         with:
27:           node-version: 22.23.4
28:           cache: npm
29: 
30:       - name: Install dependencies
31:         run: npm ci
32: 
33:       # Root Vitest includes a contract test importing apps/mobile source; its
34:       # OXC transform follows apps/mobile/tsconfig.json -> expo/tsconfig.base.
35:       - name: Install mobile TypeScript config dependencies
36:         run: npm ci --prefix apps/mobile --ignore-scripts --no-audit --no-fund
37: 
38:       - name: Audit dependency advisories
39:         # High/critical advisories block; only reviewed, expiring exceptions in security/audit-allowlist.json pass.
40:         run: node scripts/audit-gate.mjs
41: 
42:       - name: Check generated identity and source inventory
43:         run: npm run design:check
44: 
45:       - name: Enforce official ZAYROVI identity
46:         run: npm run identity:check && npm run identity:test
47: 
48:       # Invariants de la coque Android (2026-10-03) : manifeste + tripwires Java.
49:       # Déterministe, sans SDK — donc toujours exécutable. La COMPILATION Java,
50:       # elle, tourne dans le job `android-shell` ci-dessous.
51:       - name: Verify Android shell invariants
52:         run: npm run android:check
53: 
54:       - name: Typecheck
55:         run: npm run typecheck
56: 
57:       # HTTP/SPA contract tests require the generated public/index.html.
58:       - name: Build
59:         run: npm run build
60: 
61:       - name: Test
62:         run: npx vitest run
63: 
64:       # Lots de capture AYWEBs par boutique : à jour, et ÉQUIVALENTS au cœur sur
65:       # chaque page de la suite de capture (rejeu différentiel).
```


<a id="s74"></a>
## S74 — `AGENTS.md`

SHA256 `774025c249121a4f8d28babdfd605aeb472ba0555b3a3fe7f8e6c9ada9a5fc2e` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/AGENTS.md)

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


<a id="s75"></a>
## S75 — `docs/design/zpim/D20-zpic-final-design-execution-plan.md`

SHA256 `77736495ce342eaae682511ff8ddc12c536ff8db83739dea2426c423aefd449c` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/docs/design/zpim/D20-zpic-final-design-execution-plan.md)

```text
48:    │ ① Connector Registry — سجل مركزي فوق discovery_sources        │
49:    │     مزوّدو ZPIC الحاليون: Apify(1688) فقط                     │
50:    │     مستقبل: Official API · Yiwugo · مزوّد ترجمة — كلها        │
51:    │     بconnectors يملكها ZPIC بنفسه (لا استعارة مزوّد منظومة)    │
52:    │ ② Acquisition Engine + Budget Guard                           │
53:    │ ③ Raw Store (بسياسة §5)   ④ Normalization → ProductIntel (§2) │
54:    │ ⑤ Translation (provider-adapter، §7)  ⑥ Image Line            │
55:    │ ⑦ Dedup  ⑧ Supplier Intel  ⑨ FX قراءة فقط (§3)  ⑩ Cache (§6) │
56:    │ ⑪ Quality & Validation                                        │
57:    └──────────────────────────────┬────────────────────────────────┘
58:                     خدمة الثقة السعرية الموحّدة (خارج ZPIC — §4)
59:                     مالكها: Commerce Core · موضعها: طبقة services
60:                     مستهلكوها: AYWEBS · zayrovix · Commerce Core
61:    Analytics ◄── بيانات مبيعات فعلية        Recommendations ◄── تفاعل + منتجات
62:    Best Sellers ◄── مبيعات فعلية            (الثلاثة تطلب من ZPIC بيانات منظمة فقط)
63: ```
64: 
65: **قواعد الاتجاه (تُقرأ مع §8):**
66: 1. اتجاه واحد دائماً: **المستهلك → ZPIC → مزوّد ZPIC الخارجي**. ZPIC لا يستدعي أي منظومة، ولا أحد يستدعي داخلها عكسياً.
67: 2. كل منظومة تبقى **مالك مزوّدها الحالي** (مزوّد = وصول/جلب فقط — **الاستخراج سكريبتات المنظومة نفسها**): SerpApi ملك Z Lens (للمدخل البصري فقط)، BrightData ملك AYWEBS، Apify-1688 ملك S BASE اليوم — وينتقل لـZPIC فقط عند بوّة P1-B كconnector يملكه ZPIC ويُستهلك به.
68: 3. AYWEBS تشارك ZPIC عبر **النشر** (push) عند ملامسة ميزات جديدة، لا عبر قيادة adaptersها من ZPIC.
69: 4. لا استعارة مزوّد بين المنظومات: من يحتاج مزوّداً جديداً يملك connectorه وميزانيته.
```

```text
100: |---|---|---|---|
101: | Connector Registry | **ZPIC** | كل مستهلكي ZPIC | `discovery_sources` + سجلات المنظومات عند الترحيل |
102: | Acquisition + Budget Guard | **ZPIC** | عبر ZPIC | مزوّدو ZPIC (Apify-1688 الآن) |
103: | Raw Store | **ZPIC** | التشخيص وإعادة المعالجة والبنش | استجابات مزوّدي ZPIC الخام (بسياسة §5) |
104: | Normalization → ProductIntel | **ZPIC** | S BASE · Z Lens · AYWEBS (push/pull) · لاحقاً Analytics | خام المزوّدين |
105: | Translation | **ZPIC** (العقد والمعجم) | كل المنظومات | adapter مزوّد خارجي (§7)؛ لاحقاً AI Core |
106: | Image Line | **ZPIC** | كل المنظومات | بنية imageIsolation/imageWork القائمة + مزوّدو الصور |
107: | Dedup · Quality · Catalog | **ZPIC** | كل المنظومات | ProductIntel |
108: | Cache Management | **ZPIC** (محرك السياسات) | كل المنظومات | — (سياسات §6، سياسات المنظومات القائمة تُحفظ كما هي عند الترحيل) |
109: | Supplier Intelligence | **ZPIC** | S BASE · CRM | خام المزوّدين |
110: | قراءة FX | **ZPIC** (قراءة) | محرك التسعير | `pricing_config.fx_extra_rates` |
111: | **Quote/Price Trust (توقيع وتحقق)** | **Commerce Core** — خدمة موحّدة خارج ZPIC (§4) | AYWEBS · zayrovix · Commerce Core | تواقيع موقعة + enforcement في cartPriceTrust |
112: | قرار التسعير التجاري (هوامش/عرض) | **محرك التسعير + Commerce Core** | السلة/الطلبات | ProductIntel (مدخلات) + سياسات تجارية |
113: | السلة/الطلبات/الدفع/العربون | **Commerce Core** | الجميع | — |
114: | تحليل المبيعات | **Analytics** | لوحات القرار | مبيعات فعلية |
115: | التوصيات | **Recommendation Engine** | الواجهات | تفاعل + بيانات منتج منظمة من ZPIC عند الطلب |
116: | Best Sellers | **Analytics/Commerce** | الواجهات | مبيعات فعلية (ليس بيانات ZPIC وحدها) |
117: | procurement/logistics | **CRM / arrival-ingestion / المستودعات** | الطلبات | مسار الطلب |
118: 
119: ## §4 · ملكية Quote-Token (قرار المالك مُطبَّق)
120: 
121: **الملاحظة صحيحة:** التكرار ×2 حقيقي (`zayrovix/priceQuote.ts` + `aywebs/quoteToken.ts`) وخطر انحراف أمني. **لكن الملكية ليست لـZPIC:** توقيع السعر والتحقق منه وظيفة ثقة تجارية مرتبطة بالمعاملة عند الطلب — **مالكها حد الثقة في Commerce Core**، ونقطة الإنفاذ القائمة `services/cartPriceTrust.ts` تبقى كما هي.
122: 
123: **القرار التصميمي:**
124: 1. تُوحَّد **تنفيذياً** في خدمة مشتركة واحدة (مقترح الموضع: طبقة `src/services/` — لا كود الآن).
125: 2. Commerce Core يملك **السياسة**: ماذا يُوقّع، مدة الصلاحية، متى يُتحقق (عند الطلب)، وماذا يحدث عند فشل التحقق.
126: 3. ZPIC **لا يوقّع أسعاراً أبداً** — قد يحمل في ProductIntel مرجع عرض موقّع إن وُجد، بلا أي منطق توقيع.
127: 4. الترحيل يبقى نقطة-نقطة خلف اختبارات cartPriceTrust (صفر تعطيل للسلة)، وتُحذف النسخ القديمة بعد اكتمال نقاط الاستدعاء.
```

```text
175: ## §9 · خطة التنفيذ المحدثة (بوّات صارمة)
176: 
177: | المرحلة | المحتوى | بوّة الخروج |
178: |---|---|---|
179: | **P0 — تم بجزئه** | D11–D18 + D19 v1.1 + D20 v1.1 | **المراجعة النهائية للمالك ثم الموافقة** (هذا الطلب) |
180: | **P1-A منقسمة (جديد)** | (أ) **Budget Guard — ضمن ZPIC**: سقف يومي لكل connector + env-gate موحّد + **سجل يومي محفوظ في جدول `settings` القائم بنمط check-and-reserve (D22 v1.1 — صفر migrations، يبقى عبر restart)**. (ب) **Quote-Token الموحّدة — ملكية Commerce Core، خارج ZPIC**: خدمة مشتركة واحدة + ترحيل نقاط الاستدعاء نقطة-نقطة | (أ) **تم 28/11** — `SOURCE_BUDGET_EXCEEDED` مُختبر + بقاء السجل عبر restart (tsc نظيف، sbase 53/53، budget 7/7، UI 23/23؛ e2e محجوب بيئياً — D22 §8)؛ (ب) اختبارات cartPriceTrust خضراء 100% بلا تغيير سلوك العميل |
181: | **P1-B** | ProductIntel v1 **بكامل حقول الإثبات (§2)** + تفعيل `discovery_sources` كسجل connectors + انتقال Apify-1688 ليكون connector يملكه ZPIC + S BASE أول مستهلك (Mapper لـSbaseItem) | E2E الثلاثي AYR-299819 أخضر + فحص اتجاه imports نظيف |
182: | **P1-C** | Raw Store (بسياسة §5 — جدوله عند هذه البوّة فقط) + Cache بمصفوفة §6 + Translation عبر adapter مستقل (§7) + خط الصور فوق imageIsolation | استرجاع حرفي من Raw Store؛ hit-rate مقيس؛ ترجمة «斤»→كغ باختبار؛ **بلا أي مرجع لai-core** |
183: | **P2** | Dedup عابر-المصادر + بنش المصدر الثاني (البروتوكول الخماسي) + كتالوج SEO + failover + بحث صورة موحّد + **انتقال Budget Guard لنقطة تنسيق مشتركة إذا دخل التوسع الأفقي (شرط مسجّل — D22 v1.1)** | قرار بأرقام D17 |
184: | **موازٍ دائم** | Commerce Core P1 (trio → T1 → Approval) + فجوة born-AWAITING_DEPOSIT في P2 له | لا يُؤخَّر لأجل ZPIC إطلاقاً |
185: 
186: ## §10 · ما لا تملكه ZPIC (حجب صريح — المبدأ §0)
187: 
188: توقيع/تحقق الأسعار (Commerce Core §4) · قرار التسعير التجاري (محرك التسعير) · السلة/الطلبات/الدفع/العربون (Commerce Core) · Analytics · التوصيات · Best Sellers (من مبيعات فعلية — ZPIC مزوّد بيانات منظمة لهم عند الطلب فقط) · procurement/logistics (CRM/المستودعات) · UX وأسواق Z Lens · دلالات الجملة وlanes وscoring في S BASE · adapters وسلوك متاجر AYWEBS.
189: 
190: ## §11 · معايير القبول المحدثة (قابلة للفحص)
191: 
192: 1. P1-A(أ): `SOURCE_BUDGET_EXCEEDED` مُختبر + سقوف env مقروءة في السجل.
193: 2. P1-A(ب): توقيع/تحقق من خدمة واحدة فقط (فحص grep لا يعيد ثانية) + اختبارات السلة خضراء.
194: 3. P1-B: كل عنصر ProductIntel يحمل `fetchedAt/verifiedAt/dataFreshness/fieldProvenance` (اختبار مطابقة لكل mapper) + E2E الثلاثي أخضر + فحص اتجاه imports (§8) نظيف في كل PR.
195: 4. P1-C: استرجاع Raw حرفي بـref + حذف بعد TTL مُختبر + سقف كتابة مُختبر؛ سياسات الكاش مطبقة من مصفوفة §6 (resolveCache وlens بأرقامها الأصلية)؛ ترجمة تعمل بadapter خارجي بلا أي import لai-core.
196: 5. عام: صفر تعديل في `src/aywebs/adapters/*` والداخليات (فحص git diff نصي)؛ ZPIC بلا أي منطق توقيع/سلة/دفع.
```


<a id="s76"></a>
## S76 — `docs/design/commerce-core-deposit-lifecycle-v0.2.md`

SHA256 `f7a0a5ee4d1bccf53b97f42188b0bae5876bc00f9866e65b4bf4ec4fc2e7f99f` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/docs/design/commerce-core-deposit-lifecycle-v0.2.md)

```text
1: # ZAYROVI Commerce Core — Deposit Lifecycle & Accounting Study v0.1
2: 
3: **v0.1 — 27/11/2026 · وثيقة مستقلة بطلب المالك (البند 1 من مراجعته الثانية).**
4: 
5: > **v0.2 — 27/11/2026** (تصحيحات المالك الثلاث على v0.1):
6: > **① قاعدة العربون**: يُحسب على **صافي قيمة المنتجات بعد التخفيضات، قبل الشحن
7: > والرسوم** — إلا إذا نصّت سياسة على غير ذلك (§3.0).
8: > **② مستوى الحساب**: العربون يُحسب على مستوى **Policy Group** (Line → Policy
9: > Group → SubOrder → Master) — لأن lane واحدة قد تحمل مصادر بنِسَب مختلفة (§3.0-ب).
10: > **③ دورة الاسترداد**: ست خطوات منضبطة — حالة `REFUNDED` ممنوعة بنيوياً بلا
11: > حركة نقدية منفَّذة تربطها (I8، §3.0-ج + §5.1).
12: **D4 يبقى مؤجلاً رسمياً حتى اعتماد هذه الدراسة — لا تنفيذ قبل ذلك.**
13: 
14: > مطلب المالك: مصفوفة لكل حدث (تخصيص العربون · الرصيد المتبقي · الاسترداد ·
15: > القيد المحاسبي)، مع التمييز الصريح بين ستة مبالغ، ودون افتراض أن المسارات
16: > لها النسبة نفسها من العربون.
17: >
18: > ملاحظة نطاق: الفئات المحاسبية هنا **تصميمية** (فئات عامة) — ربطها بشجرة
19: > الحسابات النهائية قرار الباك-أوفيس المحاسبي، لا هذا التصميم.
20: 
21: ---
22: 
23: ## 1. الكميات الست المميّزة (لا تُخلط أبداً)
24: 
25: | الكمية | الرمز | التعريف | أين تعيش |
26: |---|---|---|---|
27: | **المبلغ المدفوع فعلياً** | `paid` | مجموع حركات دفع العربون **المؤكدة** نقداً/تحويلاً | `deposit_payments` (حركات، لا حقول مشتقة) |
28: | **المبلغ المخصص** | `allocated` | ما خُصص **نشطاً** لكل وحدة تنفيذ (المرآة: = المطلوب) | `deposit_allocations` حالة ACTIVE |
29: | **المحرَّر (غير المستحق)** | `released` | ما فُتح تخصيصه بإلغاء/رفض — **ليس نقداً راجعاً بعد** | حالة RELEASED_PENDING |
30: | **الرصيد المتبقي** | `due` | ما يظل على العميل من صافي الطلب | مشتق بالثابت I3 |
31: | **قرار الاسترداد** | `refundDecided` | قرار صادر بفتور — **بلا نقد بعد** | `refund_movements` (القرار) |
32: | **المسترد فعلياً** | `refundExecuted` | نقد خرج فعلاً للعميل | `refund_movements` (التنفيذ) |
33: 
34: **قاعدة التدفق (I5):** التحرير يفتح **خيارين فقط** — تسوية على الرصيد
35: (`SETTLED_TO_BALANCE`) أو قرار استرداد ثم تنفيذ (`REFUNDED`). **لا تحرير
36: يتحول نقداً تلقائياً أبداً** — هذا هو الجواب المباشر على:
37: «تحرير تخصيص العربون محاسبياً ليس هو نفسه رد الأموال فعلياً».
38: 
39: ---
40: 
41: ## 2. الثوابت المحاسبية (تُختبر آلياً، لا تُراجَع يدوياً)
42: 
43: ```text
44: I1 (تجزئة العربون)  paid = allocated + settledToBalance + refundExecuted + releasedPending
45:                      (أجزاء منفصلة، كل جزء ≥ 0، تحوّل أحادي الاتجاه:
46:                       ACTIVE → RELEASED_PENDING → (SETTLED_TO_BALANCE | REFUNDED))
47: I2 (المرآة)         allocated_pg = required_pg  لكل Policy Group نشطة (تجميع الفرعية = Σ مجموعاتها)
48: I3 (الرصيد)         due = totalNet − paid + refundExecuted
49: I4 (النقد المقيّد)  refundExecuted ≤ refundDecided ≤ المُحرَّر غير المسوَّى
50: I5 (لا نقد تلقائي)  كل تحرير ينتهي بSETTLED أو REFUNDED خلال مهلة السياسة — لا مسار ثالث
51: I6 (بلا فلس)        Σ required_pg = الرقم المعروض للعميل بالضبط (باقي التقريب للمجموعة الأكبر)
52: I7 (قاعدة القاعدة)  العربون على صافي المنتجات بعد حصة التخفيض، قبل الشحن والرسوم —
53:                      إلا إذا فعّلت السياسة علم depositBase خلاف ذلك (GROSS / WITH_SHIPPING)
54: I8 (لا حالة بلا نقد) حالة REFUNDED على أي تخصيص تتطلب حركة refund_movements
55:                      بمرحلة EXECUTED مرتبطة — تغيير حالة بلا حركة مالية مرفوض بنيوياً
56: ```
57: 
58: **معيار الجاهزية:** أي سلسلة أحداث يولّدها الاختبار يجب أن تحفظ I1–I6 بعد كل
59: حدث — وإلا فالنموذج مرفوض، لا الاختبار.
60: 
61: ---
62: 
63: ## 3. مصفوفة دورة الحياة (أحداث المالك الثمانية + واحد من A.3)
64: 
65: > الأعمدة كما طلبها المالك: **التخصيص · الرصيد · الاسترداد · القيد المحاسبي**.
66: > القيود بفئات تصميمية: `نقد/بنك` · `ذمة عربون عملاء` (التزام) ·
67: > `ذمة رصيد مستحق` · `مطالبات استرداد` · `إيرادات` .
68: 
69: ### 3.0 [v0.2] القواعد الثلاث المُصحَّحة قبل قراءة المصفوفة
70: 
```


<a id="s77"></a>
## S77 — `docs/architecture/PUBLIC_WEB_SURFACES_AR.md`

SHA256 `b4c2fb72d36089dbef27dc0753e6a94b819f9127422b95a72682ff3cb179d133` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/docs/architecture/PUBLIC_WEB_SURFACES_AR.md)

```text
1: # الواجهات المستقلّة — عقد بناء ومعاينة، لا تغيير على الاستضافة
2: 
3: الموقع الجديد تعريف بالخدمة وليس نسخة متصفح من التطبيق. الواجهة الفرنسية في `/` والعربية التونسية في `/ar/` (RTL)، مع ملفات CSS وJS وصور وخطوط محلية. لا اتصال بالـAPI لعرض الصفحة الرئيسية، ولا أدوات قياس أو كوكيز جديدة فيها. شاشة Z Lens تعرض ستّ لقطات فعلية من Expo Web في وضع العرض؛ التبديل لا يشغّل بحثًا حقيقيًا. الإيصال حساب تجريبي مؤرخ وليس عرض سعر. لا وعود بوسيلة دفع أو أجل توصيل أو انتشار التطبيق في متجر.
4: 
5: الشعار في المعاينة هو `Za.` الإصدار 9 الموجود في الفرع (`316a783c`)، مع الأسود والبورغندي والخطوط البصرية المستوحاة من المرجع. وثيقة Zebra Z الموجودة في المستودع توثّق الإصدار 8 السابق، وليس الشعار الذي يستعمله التطبيق حاليًا. لم نعد نشر ملفات الإصدار المتقاعد أو نغيّر هوية التطبيق والإدارة في هذه الدفعة؛ يلزم حسم الشعار إن كان المطلوب إعادة v8 للموقع تحديدًا.
6: 
7: ## البناء والتشغيل
8: 
9: | الواجهة | بناء | ناتج/تشغيل |
10: |---|---|---|
11: | الموقع | `npm run build:landing` | `dist/landing/`، و`npm run serve:landing` لخدمة الصفحات ومسارات المشاركة عند تفعيلها |
12: | الإدارة | `npm run build:admin` | `dist/admin/`، و`npm run serve:admin`. JS/CSS في `/admin-build/assets/`، وطلبات الإدارة تبقى نسبية كما هي |
13: | التطبيق | أوامر Expo المعتادة داخل `apps/mobile` | لا استيراد من `web/` أو `dist/landing/`؛ سير عمل APK الحالي لم يتغيّر |
14: | الخادم والواجهة القديمة | `npm run build && npm start` كما كان | `dist/server.js` و`public/`؛ لم يتغيّر `render.yaml` أو SQLite أو تخزين الملفات |
15: 
16: يُضبط `ZAYROVI_WEB_ORIGIN` على أصل HTTPS الفعلي عند بناء الموقع (الافتراضي `https://zayrovi.com` ليس إثباتًا أن النطاق جاهز). هذا الأصل يحدد canonical وOpen Graph وsitemap، وليس Host القادم من الطلب. لا ترفع نواتج `dist/` إلى Git. الإدارة تحتاج نفس الـAPI ومسارات مواردها الحالية (الخطوط `/fonts/` والشعار/الوسائط `/media/` وغيرها) على نفس الأصل؛ لا حاجة إلى CORS جديد أو نقل الجلسات إلى local storage.
17: 
18: ## عقد الموجّه عند التجهيز للإطلاق
19: 
20: لا تستخدم وسيط المعاينة في الإنتاج. تُطبّق القواعد التالية عند نقطة الدخول الموثوقة، من دون redirect للرجوع أو للـAPI، مع تمرير الطريقة وquery string والجسم و`Set-Cookie` وسياسات التخزين كما هي:
21: 
22: 1. `/admin` ومقاطعها و`/admin-build/assets/*` إلى خدمة الإدارة. لا يُوسّع prefix ليشمل `/api/admin` أو أسماء مثل `/administrator`. أبق `frame-ancestors 'none'` و`X-Frame-Options: DENY` للإدارة في الإنتاج.
23: 2. الجذر `/?…` الذي يحوي أي مفتاح من `customerAuth`, `cardPayment`, `orderId`, `transaction`, `session_id` إلى الواجهة القديمة؛ امنع تخزينه في الـCDN أو فهرسته. افحص المفاتيح بعد فك ترميز query string. توجيه الصفحة العادية إلى الموقع الجديد **لا** يعني نقل callbacks.
24: 3. `/` و`/ar/` و`/site-assets/*` و`robots.txt` و`sitemap.xml` إلى الموقع. عند اعتماد روابط المشاركة، `/p/:id` و`/r/:id` و`/s/:id` (وأشكال `/ar/`) إليه أيضًا. اختياريًا، مرّر GET/HEAD القديم `/reels-viewer?id=...` إلى الموقع ليحيله إلى `/r/:id` بعد تفعيل صفحات المشاركة. لا توجّه إليه الروابط الإدارية أو الطلبات ذات التأثير على البيانات.
25: 4. الباقي إلى الخادم الحالي: كامل `/api/*` بما فيه JSON 404، `/auth/native-done.html`، `/reset-password` (بما فيها fragment في المتصفح و`no-store` / `no-referrer`)، `/publications?post=…`، السياسات القديمة `/privacy.html` و`/terms.html` و`/data-deletion.html`، `/.well-known/*`، `/uploads/*` و`/media/*` والأصول القديمة. لا تخدم مجلّد uploads كدليل عام؛ بوابة الخادم الحالية تبقى إلزامية للوثائق الخاصة. مرّر عنوان العميل عبر السلسلة الموثوقة نفسها حتى تبقى حدود المعدّل والعناوين سليمة.
26: 
27: ترتيب القواعد قابل للاختبار في `web/runtime/routes.mjs`. لا تطفئ الويب القديم قبل قبول الاختبارات على أصل الإنتاج؛ الرجوع عن التحويل يكون بإرجاع توجيه `/` و`/admin` إلى الخدمة الحالية، من دون تغيير تطبيق الجوال أو قاعدة البيانات. إذا شُغّلت الروابط الجديدة فعليًا قبل الرجوع، أبق مسارات `/p`, `/r`, `/s` عاملة لحماية الروابط التي خرجت فعلاً.
28: 
29: ## مشاركة وموافقات
30: 
31: - نقطة قراءة العرض `/api/public/share/:kind/:id` ترجع عنوانًا ووصفًا وصورة للمحتوى المتاح للعموم فقط، بلا سعر أو تفاصيل حساب. العناصر المحذوفة/غير المنشورة/المنتهية ترجع `404`؛ تعذّر الوصول إلى API يختلف ويظهر `503`. معاينة Web تعرض الملخّص وصورة إن وجدت؛ لا تحاول تشغيل الفيديو أو إرسال طلب تلقائي لفتح التطبيق.
32: - تفعيل الإنتاج يتطلب `ZAYROVI_SHARE_PAGES=1` و`ZAYROVI_API_ORIGIN` (أصل HTTPS) في خدمة الموقع. Media المعروفة على الأصل نفسه تبقى وراء بوابة `/media` و`/uploads`؛ إن لزم CDN خارجي، يُسمح بأصل واحد معتمد عن طريق `ZAYROVI_SHARE_MEDIA_ORIGIN`. لا يحمّل الخادم عناوين الوسائط المدخلة من CMS.
33: - `EXPO_PUBLIC_SHARE_WEB_ORIGIN` إعداد بناء منفصل للتطبيق. دونه تبقى مشاركة المنتج وReels كما كانت، ولا يظهر زر مشاركة Story الجديد. اضبطه فقط بعد اختبار صفحات الويب على أصلها المنشور: إرسال روابط قصيرة من التطبيق قبل تفعيل الموقع يخلق روابط ميتة.
34: - أزرار الويب تستعمل `zayrovi://` بنقرة صريحة. المسارات والمنطق مختبرة برمجيًا؛ **الفتح الفعلي على Android/iOS غير مؤكّد**. ملف Android الحالي يبقى تابعًا للخادم ويتطلب بصمات التوقيع الحقيقية. تهيئة iOS اختيارية ومطفأة افتراضيًا، راجع خطوات التفعيل أدناه. قبل الإعلان عن فتح HTTPS المباشر: اختبر النطاق والبصمة مع نسخة Android الموقّعة، وجهّز Associated Domains وAASA بمعرّف Apple الحقيقي ثم اختبر iOS. اختبر التثبيت وعدم التثبيت، الفتح البارد والدافئ، وعنصر Story منتهي.
35: - المسودات `/confidentialite`, `/conditions`, `/retours`, `/suppression-des-donnees`, `/contact` وترجماتها محلية فقط؛ لا تدخل نسخة الإنتاج. يتطلب البناء والتشغيل التجريبي تعيين `ZAYROVI_LEGAL_DRAFTS=1` في المرحلتين. إلى حين موافقة الفريق القانوني وتأكيد قنوات الدعم، تُستعمل الوثائق الحالية دون تغيير.
36: - لم يتغيّر دفع Stripe أو النشر. مطابقة عملة Stripe مع قيمة الدينار، قنوات الدعم، وسائل الدفع، آجال الشحن وحقوق استخدام وسائط التسويق: **غير مؤكّدة للإطلاق**. لا إعدادات متجر أو قياس إعلاني في هذه الدفعة.
37: 
38: ## وصفة اختبار محلية
39: 
40: 1. شغّل خادم API المحلي مع قاعدة اختبار أو نسخة احتياطية **منفصلة** على المنفذ `3000`. لا توجّه المعاينة إلى بيانات الإنتاج.
41: 2. `npm run build` لتجهيز الويب القديم والخادم، ثم `ZAYROVI_LEGAL_DRAFTS=1 npm run build:landing` و`npm run build:admin`.
42: 3. `ZAYROVI_LEGAL_DRAFTS=1 ZAYROVI_API_ORIGIN=http://127.0.0.1:3000 node web/runtime/start.mjs preview`. المنفذ الافتراضي `4173`، والأصل القديم الافتراضي `http://127.0.0.1:3000` (`ZAYROVI_PREVIEW_LEGACY_ORIGIN`). المتصفح يطلب نفس الأصل؛ الخادم في المعاينة وحده يتصل بـloopback.
43: 4. `npx vitest run tests/web-surfaces.test.ts tests/public-share.test.ts`، و`node verify/web-surfaces.mjs` للتحقق بالمتصفح (Playwright Chromium). `ZAYROVI_TEST_WEB_FIXTURES=1` يختبر أمثلة محتوى ملف قاعدة المعاينة (كتالوج، Reel من مجموعة المالك، Story)، و`ZAYROVI_TEST_WEB_OUTPUT=/tmp/zayrovi-web` لكتابة اللقطات خارج المستودع. تستعمل اختبارات الجوال `apps/mobile/tests/links.test.ts` و`tests/ui/reelsViewer.ui.test.tsx` داخل مشروع Expo.
44: 
45: 
46: ## تفعيل ربط HTTPS بدون خلطه مع إطلاق التطبيق
47: 
48: 1. بعد إعداد نقطة الدخول، مرّر `/.well-known/assetlinks.json` و`/.well-known/apple-app-site-association` إلى الخادم الحالي **دون redirect**. بالنسبة إلى iOS، على نقطة الدخول تمرير `Host` المطابق للنطاق الذي اتصل به Apple. إذا لم يستطع مزوّد الاستضافة حفظ `Host`، يلزم نشر نفس بيان AASA عبر نقطة الدخول بدل جعل الخادم يثق بترويسة `X-Forwarded-Host` عشوائية.
49: 2. Android: اضبط `ANDROID_APP_LINK_SHA256` ببصمات توقيع النسخ الموزّعة فعليًا. نسخة Google Play تستعمل بصمة **App signing**، موش Upload key فقط. لا تستعمل بصمة debug لحزمة الإنتاج. عند بناء التطبيق بخيار `share_web_origin` في إجراء Android اليدوي أو `EXPO_PUBLIC_SHARE_WEB_ORIGIN` محليًا، يبقى إعداد النطاقات القديمة كما هو، ويضاف النطاق الجديد — إن لزم — لمسارات المشاركة الستة فقط.
50: 3. iOS: اضبط `IOS_APP_LINK_APP_ID` في الخادم بقيمة `application-identifier` الفعلية من النسخة الموقّعة (App ID prefix ثم `app.zayrovi.mobile`) و`IOS_APP_LINK_HOSTS` بقائمة النطاقات المعتمدة مفصولة بفاصلة. بلا ضبط صحيح يرجع AASA `404` JSON. عند بناء iOS عيّن `ZAYROVI_IOS_UNIVERSAL_LINKS=1` و`EXPO_PUBLIC_SHARE_WEB_ORIGIN=https://…`؛ إعداد Expo يضيف entitlement `applinks` للنطاق المحدد فقط. الملف لا يطالب بمسارات الدخول والدفع أو Admin. لا حاجة لإرسال مفاتيح أو كلمات سر.
51: 4. فحص قراءة فقط بعد تجهيز بيئة HTTPS: `CUTOVER_PRODUCT_ID=… CUTOVER_REEL_ID=… CUTOVER_STORY_ID=… npm run verify:public-cutover -- https://<النطاق>`؛ أضف `IOS_APP_LINK_APP_ID` و`ANDROID_APP_LINK_SHA256` (و`CUTOVER_ANDROID_PACKAGE` إذا كانت التجربة لحزمة مختلفة) لاختبار بيانات الربط أيضًا. من دون القيم يعتبرها الفحص **لم تُختبر**، لا ناجحة. لا يستعمل الفحص حسابات أو عمليات دفع، ولا يصلح مكان اختبار أجهزة فعلية.
52: 5. على Android الموقّع، افحص `adb shell pm get-app-links app.zayrovi.mobile` ثم افتح الروابط من تطبيق رسائل. على iOS الموقّع اضغط الروابط من Messages أو Notes، وليس فقط من شريط Safari؛ قد تبقى روابط نفس النطاق داخل Safari. اختبر الرابط ألّا يعرض عنصرًا آخر، الفتح البارد والدافئ، التطبيق غير المثبّت، وروابط FR/AR. أعد الاختبار عند إعادة التوقيع أو تبديل النطاق. لا تفعل رابط المشاركة في إصدار الجوال قبل أن ينتهي فحص الموقع وملفات الربط.
53: 
54: ## استبدال الصفحة الرئيسية على الاستضافة الحالية
55: 
56: بناء الخدمة الحالي (`npm run build`) يجهّز أيضًا أصول الصفحة العامة. على Render في وضع الإنتاج يُخدم الموقع التعريفي على `/` و`/ar/`، ويتحوّل `/index.html` العادي إلى `/`. النسخة القديمة تبقى داخليًا لمسارات الرجوع بمعاملات الدخول أو الدفع وللمسارات الأخرى؛ لا تُحذف من البناء، ولا تتغيّر قاعدة البيانات. النسخة المنشورة لا تُضمّن المسودات القانونية ولا تُفعّل روابط التطبيق الموقّعة أو عرض المشاركة القصيرة تلقائيًا. يمكن الرجوع إلى الصفحة الرئيسية السابقة بتعيين `ZAYROVI_PUBLIC_SITE=legacy` وإعادة تشغيل الخدمة. هذا التحويل متوافق مع الاستضافة الحالية ولا يتطلّب نقل DNS أو فتح خدمة جديدة.
```


<a id="s78"></a>
## S78 — `apps/mobile/src/features/loyalty/loyaltyDemo.ts`

SHA256 `6c76546084e8bf3544ddfdf7180e71c93d4d7851defa061de28b329d6d8b7c9d` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/apps/mobile/src/features/loyalty/loyaltyDemo.ts)

```text
1: // Preview values only; never used to grant account points or change checkout.
2: export const missions = [
3:   { id: 'birthday', points: 10, image: 'gift' },
4:   { id: 'newsletter', points: 20, image: 'style' },
5:   { id: 'notifications', points: 20, image: 'banner' },
6:   { id: 'sizes', points: 50, image: 'style' },
7:   { id: 'sports', points: 20, image: 'banner' },
8:   { id: 'resale', points: 50, image: 'gift' },
9: ] as const;
10: export const levels = [{ id: 'light', minimum: 0 }, { id: 'shine', minimum: 100 }, { id: 'star', minimum: 200 }] as const;
11: export const rewards = [
12:   { id: 'partners', level: 0, image: 'style' }, { id: 'offers', level: 1, image: 'gift' },
13:   { id: 'delivery', level: 1, image: 'style' }, { id: 'express', level: 2, image: 'style' },
14:   { id: 'support', level: 2, image: 'style' }, { id: 'priority', level: 2, image: 'banner' }, { id: 'events', level: 2, image: 'gift' },
15:   { id: 'restock', level: 2, image: 'banner' },
16: ] as const;
17: export const privateRewards = [
18:   { id: 'privateOffers', level: 1, image: 'gift' }, { id: 'earlyOffers', level: 2, image: 'style' },
19: ] as const;
20: export type Mission = typeof missions[number];
21: export type Reward = typeof rewards[number] | typeof privateRewards[number];
22: export type LoyaltyDemo = { completed: readonly Mission['id'][]; purchase: 'none' | 'pending' | 'confirmed' | 'returned'; booster: boolean };
23: export const emptyDemo: LoyaltyDemo = { completed: [], purchase: 'none', booster: false };
24: export const samplePurchasePoints = 40;
25: export const sampleBoosterPoints = 20;
26: export type DemoAction = { type: 'mission'; id: Mission['id'] } | { type: 'booster' | 'purchase' | 'confirm' | 'return' | 'reset' };
27: export function updateDemo(state: LoyaltyDemo, action: DemoAction): LoyaltyDemo {
28:   switch (action.type) {
29:     case 'mission': return state.completed.includes(action.id) ? state : { ...state, completed: [...state.completed, action.id] };
30:     case 'booster': return !state.booster && state.purchase === 'none' ? { ...state, booster: true } : state;
31:     case 'purchase': return state.purchase === 'none' ? { ...state, purchase: 'pending' } : state;
32:     case 'confirm': return state.purchase === 'pending' ? { ...state, purchase: 'confirmed' } : state;
33:     case 'return': return state.purchase === 'pending' ? { ...state, purchase: 'returned' } : state;
34:     case 'reset': return emptyDemo;
35:   }
36: }
37: export function loyaltyProgress(state: LoyaltyDemo) {
38:   const purchasePoints = samplePurchasePoints + (state.booster ? sampleBoosterPoints : 0);
39:   const points = missions.reduce((sum, mission) => sum + (state.completed.includes(mission.id) ? mission.points : 0), 0) +
40:     (state.purchase === 'confirmed' ? purchasePoints : 0);
41:   const pending = state.purchase === 'pending' ? purchasePoints : 0;
42:   const index = points >= levels[2].minimum ? 2 : points >= levels[1].minimum ? 1 : 0;
43:   const level = levels[index]!;
44:   const next = levels[index + 1];
45:   return { points, pending, purchasePoints, index, level, next, progress: next ? (points - level.minimum) / (next.minimum - level.minimum) : 1 };
46: }
```


<a id="s79"></a>
## S79 — `apps/mobile/src/features/giftCards/GiftScreens.tsx`

SHA256 `6332a334f7ff582e7bd13bcd9dfc72cb638e5e03ca9ddb9097284f5997d15508` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/apps/mobile/src/features/giftCards/GiftScreens.tsx)

```text
1: import { useRef, useState, type ReactNode } from 'react';
2: import { Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
3: import { router, useLocalSearchParams } from 'expo-router';
4: import Ionicons from '@expo/vector-icons/Ionicons';
5: import { AppScreen } from '@/design/layout';
6: import { AppImage } from '@/design/appImage';
7: import { rowDirectionFor } from '@/design/layoutLogic';
8: import { useReduceMotion } from '@/design/motion';
9: import { useTheme } from '@/design/theme';
10: import { RADIUS } from '@/design/tokens.mobile';
11: import { AppText, Button, Field, Segmented } from '@/design/ui';
12: import { PersonalLayout } from '@/features/personal/PersonalLayout';
13: import { formatMoney } from '@/format/money';
14: import { useT } from '@/i18n';
15: import { useSession } from '@/state/session';
16: import { giftDeliveryModes, giftDesignsFor, giftFormats, giftPresets, giftPreviewMax, giftPreviewMin, parseGiftPreviewAmount,
17:   type GiftDeliveryMode, type GiftDesign, type GiftFormat } from '../../../../../shared/giftCardPreview';
18: import { GiftArt, GiftWalletArt } from './GiftArt';
19: import { giftDetail, giftShop } from './paths';
20: 
21: const brandHero = require('../../../assets/images/gift-cards-hero.jpg');
22: const modeIcons = { print: 'print-outline', email: 'mail-outline', link: 'link-outline' } as const;
23: const range = (format: GiftFormat) => `${formatMoney(giftPreviewMin(format))} – ${formatMoney(giftPreviewMax)}`;
24: 
25: function Section({ title, children }: { title: string; children: ReactNode }) {
26:   return <View style={styles.section}><AppText variant="h3" accessibilityRole="header">{title}</AppText>{children}</View>;
27: }
28: function Badge() {
29:   const theme = useTheme(); const t = useT();
30:   return <AppText variant="captionStrong" color={theme.colors.onAccentSoft} style={[styles.badge, { backgroundColor: theme.colors.accentSoft }]}>{t('gift.preview')}</AppText>;
31: }
32: 
33: function GiftInfo() {
34:   const t = useT(); const theme = useTheme();
35:   const [expanded, setExpanded] = useState(false);
36:   return <View style={[styles.info, { borderColor: theme.colors.line }]}>
37:     <Pressable accessibilityRole="button" accessibilityState={{ expanded }} style={[styles.inline, { flexDirection: rowDirectionFor(theme.isRTL) }]}
38:       onPress={() => setExpanded(value => !value)}>
39:       <Ionicons name="information-circle-outline" size={theme.iconSize.md} color={theme.colors.ink} />
40:       <AppText variant="bodyStrong" style={styles.grow}>{t('gift.info')}</AppText>
41:       <Ionicons name={expanded ? 'chevron-up-outline' : 'chevron-down-outline'} size={theme.iconSize.sm} color={theme.colors.ink} />
42:     </Pressable>
43:     {expanded ? <View style={styles.stack}>
44:       <AppText>{t('gift.purchaseOnly')}</AppText>
45:       <AppText>{t('gift.secureEmail')}</AppText>
46:       <AppText variant="bodySmall" color={theme.colors.muted}>{t('gift.noLive')}</AppText>
47:     </View> : null}
48:   </View>;
49: }
50: 
51: export function GiftCatalog() {
52:   const theme = useTheme(); const t = useT(); const reduced = useReduceMotion();
53:   const scroll = useRef<ScrollView>(null);
54:   const position = useRef(0);
55:   // Onglet local : le hub garde son hero et propose « Boutique | Mes cartes »
56:   // juste en dessous (remplace l'ancien onglet de la barre du bas).
57:   const [view, setView] = useState<'catalogue' | 'wallet'>('catalogue');
58:   const [favorites, setFavorites] = useState<string[]>([]);
59:   const mark = (key: string) => setFavorites(values => values.includes(key) ? values.filter(value => value !== key) : [...values, key]);
60:   const direction = rowDirectionFor(theme.isRTL);
61:   return <AppScreen scroll={false} chrome={false} hasBottomBar padded={false} keyboard={false}>
62:     <ScrollView ref={scroll} style={styles.fill} contentContainerStyle={styles.catalogFrame}>
63:       <View style={styles.hero}>
64:         <AppImage localSource={brandHero} decorative contentFit="cover" style={styles.heroImage} />
65:         <View style={styles.stack}>
```


<a id="s80"></a>
## S80 — `apps/mobile/src/features/returns/ReturnsScreens.tsx`

SHA256 `12f5d0af9f3877684888550d5bd36ccba2e27e19d3aa963137cc348d307544f8` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/apps/mobile/src/features/returns/ReturnsScreens.tsx)

```text
45: function useReturnOrders(accountId: string) {
46:   return useQuery({ queryKey: ['account', 'orders', accountId], queryFn: ({ signal }) => fetchOrders({ signal }), staleTime: 30_000 });
47: }
48: 
49: export function ReturnsHome() {
50:   const theme = useTheme();
51:   const t = useT();
52:   const [help, setHelp] = useState(false);
53:   return <Frame title={t('returns.title')} fallback="/(tabs)/account">
54:     <View style={[styles.notice, { backgroundColor: theme.colors.accentSoft }]}>
55:       <AppText variant="bodyStrong" color={theme.colors.onAccentSoft}>{t('returns.noticeTitle')}</AppText>
56:       <AppText color={theme.colors.onAccentSoft}>{t('returns.notice')}</AppText>
57:     </View>
58:     <AppText variant="h2" accessibilityRole="header">{t('returns.title')}</AppText>
59:     <RouteLink label={t('returns.guide')} href={returnsPaths.guide} />
60:     <View style={styles.history}>
61:       <View style={[styles.glyph, { borderColor: theme.colors.lineControl }]}>
62:         <Ionicons name="bag-handle-outline" size={theme.iconSize.xl} color={theme.colors.ink} />
63:       </View>
64:       <AppText variant="subtitle" align="center">{t('returns.historyTitle')}</AppText>
65:       <AppText align="center" color={theme.colors.muted}>{t('returns.historyUnavailable')}</AppText>
66:     </View>
67:     <Button label={t('orders.returnItem')} block size="lg" onPress={() => router.push(returnsPaths.request)} />
68:     <Button label={t('returns.followUp')} block tone="quiet" onPress={() => setHelp(true)} />
69:     <RouteLink label={t('orders.returnPolicy')} href={returnsPaths.policy} />
70:     {help ? <Help onClose={() => setHelp(false)} /> : null}
71:   </Frame>;
72: }
73: 
74: export function ReturnRequest() {
75:   const t = useT();
76:   const { status, account } = useSession();
77:   const accountId = status === 'signedIn' ? account?.id : undefined;
78:   const [generalHelp, setGeneralHelp] = useState(false);
79:   return <Frame title={t('orders.returnItem')}>
80:     <AppText variant="h2" accessibilityRole="header">{t('returns.requestTitle')}</AppText>
81:     <View>
82:       <RouteLink label={t('returns.guide')} href={returnsPaths.guide} />
83:       <RouteLink label={t('orders.returnPolicy')} href={returnsPaths.policy} />
84:     </View>
85:     {status === 'loading' ? <LoadingBlock /> : accountId ? <ReturnSelection key={accountId} accountId={accountId} /> : <>
```

```text
139: function ReturnItems({ accountId, order }: { accountId: string; order: RecentOrder }) {
140:   const theme = useTheme();
141:   const t = useT();
142:   const [selected, setSelected] = useState<string[]>([]);
143:   const [showError, setShowError] = useState(false);
144:   const [help, setHelp] = useState(false);
145:   const detail = useQuery({ queryKey: ['account', 'order', accountId, order.id], queryFn: ({ signal }) => fetchOrderDetail(order.id, { signal }), staleTime: 30_000 });
146:   const items = detail.data?.id === order.id && detail.data.status === 'DELIVERED' ? detail.data.items : [];
147:   const selection = items.filter(item => selected.includes(item.id));
148:   return <OrderSection title={t('returns.chooseItems')}>
149:     {detail.isPending ? <LoadingBlock /> : detail.isError ? <ErrorBlock error={detail.error} onRetry={() => void detail.refetch()} /> : items.length ? <>
150:       {items.map(item => <Pressable key={item.id} accessibilityRole="checkbox" accessibilityState={{ checked: selected.includes(item.id) }}
151:         accessibilityLabel={[item.title, item.variant].filter(Boolean).join(' · ')}
152:         style={[styles.choice, { borderColor: theme.colors.line, flexDirection: rowDirectionFor(theme.isRTL) }]}
153:         onPress={() => { setShowError(false); setSelected(value => value.includes(item.id) ? value.filter(id => id !== item.id) : [...value, item.id]); }}>
154:         <Ionicons name={selected.includes(item.id) ? 'checkbox-outline' : 'square-outline'} size={theme.iconSize.md} color={theme.colors.ink} />
155:         {item.imageUrl ? <AppImage uri={mediaUrl(item.imageUrl)} decorative contentFit="contain" style={styles.thumb} /> : null}
156:         <View style={styles.grow}>
157:           <AppText variant="bodyStrong">{item.title || '—'}</AppText>
158:           {item.variant ? <AppText variant="bodySmall">{item.variant}</AppText> : null}
159:         </View>
160:       </Pressable>)}
161:       <AppText variant="bodyStrong">{t('returns.selectedCount', { count: selection.length })}</AppText>
162:       <Button label={t('returns.contactForItems')} block size="lg" onPress={() => { if (selection.length) setHelp(true); else setShowError(true); }} />
163:       {showError ? <View style={[styles.notice, { backgroundColor: theme.status.danger.soft }]}>
164:         <AppText accessibilityRole="alert" color={theme.status.danger.fg}>{t('returns.selectError')}</AppText>
165:       </View> : null}
166:     </> : <>
167:       <AppText>{t('returns.noItems')}</AppText>
168:       <Button label={t('returns.contact')} tone="quiet" onPress={() => setHelp(true)} />
169:     </>}
170:     {help && !detail.isError ? <Help orderNumber={order.orderNumber || order.id} onClose={() => setHelp(false)}>
171:       {selection.map(item => <AppText key={item.id} variant="bodySmall">{[item.title, item.variant].filter(Boolean).join(' · ')}</AppText>)}
172:     </Help> : null}
```


<a id="s81"></a>
## S81 — `src/ocerex/pipeline.ts`

SHA256 `167a3c20c555b0f9c0421cd16cfec572f2640b381b9839d1800f5035852113cc` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/ocerex/pipeline.ts)

```text
1: import { InvalidImageError } from '../services/imageValidation';
2: import { getExchangeRate, type PricingRules } from '../services/pricing';
3: import { markStruckPrices, prepareOcerexImage } from './imageService';
4: import { tokensFromWords, type OcerexOcrReader } from './ocrService';
5: import { resolveOcerexPrices } from './priceResolver';
6: import type { OcerexDecision } from './types';
7: 
8: export async function analyzeOcerexImage(
9:   input: Buffer,
10:   declaredMimeType: string | undefined,
11:   reader: OcerexOcrReader,
12:   rules?: PricingRules,
13: ): Promise<{ decision: OcerexDecision; width: number; height: number }> {
14:   const prepared = await prepareOcerexImage(input, declaredMimeType);
15:   const read = await reader(prepared.analysis);
16:   const tokens = await markStruckPrices(prepared.analysis, tokensFromWords(read.words));
17:   const decision = resolveOcerexPrices(tokens, {
18:     currencySupported: (code) => !rules || getExchangeRate(rules, code) != null,
19:   });
20:   return { decision, width: prepared.width, height: prepared.height };
21: }
22: 
23: export function ocerexFailureCode(error: unknown): 'INVALID_IMAGE' | 'PROCESSING_ERROR' {
24:   if (error instanceof InvalidImageError || (error as { code?: string })?.code === 'INVALID_IMAGE') return 'INVALID_IMAGE';
25:   return 'PROCESSING_ERROR';
26: }
```


<a id="s82"></a>
## S82 — `src/ai-core/shadow.ts`

SHA256 `12ecb5d8089b963f60b63f125659af6869088a2b1d4a4a35c01e6555a7dda279` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/ai-core/shadow.ts)

```text
28: /**
29:  * Sanitized, correlated record for Shadow/probe audit storage. Deliberately no
30:  * prompt, response, image, provider diagnostic, tool arguments/results, or
31:  * side-effect field exists in this contract.
32:  */
33: export interface AiShadowRunRecord {
34:   recordId: string;
35:   runId: string;
36:   phase: AiShadowRunPhase;
37:   executionLane: AiAuditExecutionLane;
38:   occurredAt: string;
39:   requestId: string;
40:   conversationId?: string;
41:   turnId?: string;
42:   sessionId?: string;
43:   userIdHash?: string;
44:   workload: AiWorkload;
45:   active?: AiShadowProviderRef;
46:   candidate: AiShadowProviderRef;
47:   latencyMs?: number;
48:   usage?: AiUsage;
49:   cost?: AiMeasuredCost;
50:   comparison?: AiShadowComparison;
51:   errorCode?: string;
52:   retryable?: boolean;
53: }
54: 
55: export interface AiShadowDailyUsage {
56:   records: number;
57:   runs: number;
58:   inputTokens: number;
59:   outputTokens: number;
60:   amountUsd: number;
61: }
62: 
63: export interface AiShadowObservabilitySink {
64:   isAvailable(): Promise<boolean>;
65:   record(record: AiShadowRunRecord): Promise<void>;
66:   dailyUsage(day: string, executionLane?: AiAuditExecutionLane): Promise<AiShadowDailyUsage>;
67: }
68: 
69: const TOP_LEVEL_KEYS = new Set([
70:   'recordId', 'runId', 'phase', 'executionLane', 'occurredAt', 'requestId',
71:   'conversationId', 'turnId', 'sessionId', 'userIdHash', 'workload', 'active',
72:   'candidate', 'latencyMs', 'usage', 'cost', 'comparison', 'errorCode', 'retryable',
73: ]);
74: const PROVIDER_KEYS = new Set(['provider', 'model']);
75: const USAGE_KEYS = new Set([
76:   'inputTokens', 'outputTokens', 'cachedInputTokens', 'audioInputTokens',
77:   'audioOutputTokens', 'imageInputTokens', 'webSearchCalls',
78: ]);
79: const COST_KEYS = new Set(['amountUsd', 'source']);
80: const COMPARISON_KEYS = new Set([
```

```text
104:   assertOnlyKeys(value, PROVIDER_KEYS, label);
105:   assertIdentifier(value.provider, `${label}.provider`, 100);
106:   assertIdentifier(value.model, `${label}.model`, 180);
107: }
108: 
109: /** Runtime allowlist prevents `as any` or object spreading from persisting raw data. */
110: export function assertSanitizedShadowRunRecord(record: AiShadowRunRecord): void {
111:   assertOnlyKeys(record, TOP_LEVEL_KEYS, 'shadow');
112:   assertIdentifier(record.recordId, 'recordId');
113:   assertIdentifier(record.runId, 'runId');
114:   assertIdentifier(record.requestId, 'requestId');
115:   for (const [label, value] of [
116:     ['conversationId', record.conversationId],
117:     ['turnId', record.turnId],
118:     ['sessionId', record.sessionId],
119:     ['userIdHash', record.userIdHash],
120:   ] as const) {
121:     if (value !== undefined) assertIdentifier(value, label);
122:   }
123:   if (!['request', 'result', 'error', 'blocked'].includes(record.phase)) throw new Error('Invalid shadow phase.');
124:   if (!['shadow', 'probe'].includes(record.executionLane)) throw new Error('Invalid audit execution lane.');
125:   if (!['assistant', 'vision', 'research', 'stock-search', 'magazine', 'arrival-ingestion', 'voice-delegation'].includes(record.workload)) {
126:     throw new Error('Invalid shadow workload.');
127:   }
128:   if (!Number.isFinite(Date.parse(record.occurredAt))) throw new Error('Invalid occurredAt.');
129:   assertProviderRef(record.candidate, 'candidate');
130:   if (record.active) assertProviderRef(record.active, 'active');
131:   if (record.latencyMs !== undefined) assertNonNegative(record.latencyMs, 'latencyMs');
132:   if (record.usage) {
133:     assertOnlyKeys(record.usage, USAGE_KEYS, 'usage');
134:     for (const key of USAGE_KEYS) assertNonNegative((record.usage as any)[key], `usage.${key}`);
135:   }
136:   if (record.cost) {
137:     assertOnlyKeys(record.cost, COST_KEYS, 'cost');
138:     assertNonNegative(record.cost.amountUsd, 'cost.amountUsd');
139:     if (!['provider', 'metered', 'estimated'].includes(record.cost.source)) throw new Error('Invalid cost source.');
```


<a id="s83"></a>
## S83 — `src/connections/routes.ts`

SHA256 `273bcc880c02a61cc93a47ab3eef636c763d44ca8d7954a3bedb8f987600f82b` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/connections/routes.ts)

```text
1: import { Router, type Request } from 'express';
2: import { requireAdmin, type AdminIdentity } from '../admin/auth';
3: import { auditActorFromRequest, auditContextFromAdminRequest, recordAdminAudit } from '../admin/audit';
4: import { hasPermission } from '../admin/permissions';
5: import type { QatafoDatabase } from '../db/database';
6: import { CONNECTED_TEAMS, CONNECTION_CATALOG, type ConnectedAccess, type ConnectedTeam, type ConnectionStatus } from '../../shared/teamConnections';
7: 
8: const teams = Object.keys(CONNECTED_TEAMS) as ConnectedTeam[];
9: const who = (req: Request) => (req as Request & { admin: AdminIdentity }).admin;
10: function roleCovers(role: AdminIdentity['role'], team: ConnectedTeam) {
11:   const permission = { crm: 'commerce:read', erp: 'orders:write', finance: 'reports:read', cms: 'content:write', admin: 'settings:write' } as const;
12:   return hasPermission(role, permission[team]);
13: }
14: function scopedTeams(db: QatafoDatabase, actor: Pick<AdminIdentity, 'id' | 'role'>): ConnectedTeam[] {
15:   const manage = actor.role === 'SUPER_ADMIN';
16:   const assigned = new Set(db.all<{ team: ConnectedTeam }>('SELECT team FROM team_connection_members WHERE user_id=?', actor.id).map(row => row.team));
17:   return teams.filter(team => roleCovers(actor.role, team) && (manage || assigned.has(team)));
18: }
19: export function hasConnectedTeam(db: QatafoDatabase, actor: AdminIdentity, team: ConnectedTeam) {
20:   return roleCovers(actor.role, team) && (actor.role === 'SUPER_ADMIN' || Boolean(db.get('SELECT user_id FROM team_connection_members WHERE user_id=? AND team=?', actor.id, team)));
21: }
22: function access(db: QatafoDatabase, actor: AdminIdentity): ConnectedAccess {
23:   return { manage: actor.role === 'SUPER_ADMIN', teams: scopedTeams(db, actor), mfa: actor.mfaVerified };
24: }
25: const isTeam = (key: unknown): key is ConnectedTeam => typeof key === 'string' && teams.some(team => team === key);
26: const bodyIs = (body: unknown, key: string) => body !== null && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length === 1 && Object.hasOwn(body, key);
27: 
28: export function createConnectionsRouter(db: QatafoDatabase) {
29:   const router = Router();
30:   router.use((_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); }, requireAdmin(db));
31:   const journal = (req: Request, action: string, resourceType: string, id: string | null, metadata: unknown) =>
32:     recordAdminAudit(db, auditActorFromRequest(req), action, 'CONNECTIONS', id, null, metadata,
33:       { resourceType, context: auditContextFromAdminRequest(req) });
34:   const deny = (req: Request, res: import('express').Response, reason: string) => {
35:     journal(req, 'ACCESS_DENIED', 'team_connection', null, { reason });
36:     return res.status(403).json({ success: false, code: reason, error: reason === 'CONNECTION_MFA_REQUIRED' ? 'Activez la vérification en deux étapes, puis reconnectez-vous avec votre code.' : 'Accès Connected non autorisé.' });
37:   };
38:   router.get('/access', (req, res) => res.json({ success: true, data: access(db, who(req)) }));
39:   router.get('/teams/:team', (req, res) => {
40:     const team = req.params.team;
41:     if (!isTeam(team) || !access(db, who(req)).teams.includes(team)) return deny(req, res, 'CONNECTION_SCOPE_DENIED');
42:     const providers = CONNECTION_CATALOG.filter(provider => provider.team === team).map(provider => provider.id);
43:     const rows = db.all(`SELECT provider,status,updated_at AS updatedAt FROM team_connection_requests WHERE provider IN (${providers.map(() => '?').join(',')})`, ...providers);
44:     return res.json({ success: true, data: rows });
45:   });
46:   router.post('/teams/:team/:provider', (req, res) => {
47:     const team = req.params.team;
48:     const actor = access(db, who(req));
49:     if (!isTeam(team) || !actor.teams.includes(team)) return deny(req, res, 'CONNECTION_SCOPE_DENIED');
50:     if (!actor.mfa) return deny(req, res, 'CONNECTION_MFA_REQUIRED');
51:     const provider = CONNECTION_CATALOG.find(item => item.id === req.params.provider && item.team === team);
52:     const action: unknown = req.body?.action;
53:     if (!provider || !bodyIs(req.body, 'action') || (action !== 'REQUEST' && action !== 'APPROVE' && action !== 'CLOSE')) {
54:       return res.status(400).json({ success: false, error: 'Action ou service non pris en charge.' });
55:     }
56:     if (action !== 'REQUEST' && !actor.manage) return deny(req, res, 'CONNECTION_SCOPE_DENIED');
57:     const result = db.transaction(() => {
58:       const before = db.get<{ status: ConnectionStatus }>('SELECT status FROM team_connection_requests WHERE provider=?', provider.id)?.status;
59:       if (action === 'REQUEST' && before === 'REQUESTED') return true;
60:       if ((action === 'REQUEST' && before === 'APPROVED_FOR_SETUP') || (action === 'APPROVE' && before !== 'REQUESTED') || (action === 'CLOSE' && (!before || before === 'CLOSED'))) return false;
61:       const status: ConnectionStatus = action === 'REQUEST' ? 'REQUESTED' : action === 'APPROVE' ? 'APPROVED_FOR_SETUP' : 'CLOSED';
62:       db.run(`INSERT INTO team_connection_requests (provider,status,updated_at) VALUES (?,?,?)
63:         ON CONFLICT(provider) DO UPDATE SET status=excluded.status,updated_at=excluded.updated_at`, provider.id, status, new Date().toISOString());
64:       journal(req, 'STATUS_CHANGE', 'team_connection', provider.id, { team, from: before ?? null, status });
65:       return true;
66:     });
67:     return result ? res.json({ success: true }) : res.status(409).json({ success: false, error: 'État de demande incompatible.' });
68:   });
69:   router.get('/members', (req, res) => {
70:     if (!access(db, who(req)).manage) return deny(req, res, 'CONNECTION_SCOPE_DENIED');
71:     const query = typeof req.query.email === 'string' && req.query.email.length <= 254 ? req.query.email.trim().toLowerCase() : '';
72:     if (!query) return res.json({ success: true, data: null });
73:     const user = db.get<Pick<AdminIdentity, 'id' | 'role' | 'name'>>('SELECT id,role,name FROM admin_users WHERE email=? AND active=1', query);
74:     if (!user || user.role === 'SUPER_ADMIN') return res.json({ success: true, data: null });
75:     return res.json({ success: true, data: { ...user, eligible: teams.filter(team => roleCovers(user.role, team)), assigned: scopedTeams(db, user) } });
76:   });
77:   router.put('/members/:id/:team', (req, res) => {
78:     const actor = access(db, who(req));
79:     if (!actor.manage) return deny(req, res, 'CONNECTION_SCOPE_DENIED');
80:     if (!actor.mfa) return deny(req, res, 'CONNECTION_MFA_REQUIRED');
81:     const team = req.params.team;
82:     const user = db.get<{ id: string; role: AdminIdentity['role'] }>('SELECT id,role FROM admin_users WHERE id=? AND active=1', req.params.id);
83:     if (!user || user.role === 'SUPER_ADMIN' || !isTeam(team) || !bodyIs(req.body, 'granted') || typeof req.body.granted !== 'boolean' || (req.body.granted && !roleCovers(user.role, team))) {
84:       return res.status(400).json({ success: false, error: 'Affectation incompatible avec ce rôle.' });
85:     }
86:     const granted = req.body.granted as boolean;
87:     db.transaction(() => {
88:       const change = granted ? db.run('INSERT OR IGNORE INTO team_connection_members (user_id,team) VALUES (?,?)', user.id, team)
89:         : db.run('DELETE FROM team_connection_members WHERE user_id=? AND team=?', user.id, team);
90:       if (change.changes) journal(req, granted ? 'ASSIGN' : 'REVOKE', 'team_connection_membership', user.id, { team, granted });
91:     });
92:     return res.json({ success: true });
93:   });
94:   return router;
95: }
```


<a id="s84"></a>
## S84 — `tests/commerce-core-mixed-cart-e2e.test.ts`

SHA256 `1f7d632010ec37219a46a802c15483559ab93fa5d0b9ec0147f78b57f12afb58` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/tests/commerce-core-mixed-cart-e2e.test.ts)

```text
1: /**
2:  * E2E — Commerce Core الحالي: سلّة واحدة تجمع ثلاثة مداخل ثم checkout واحد.
3:  *
4:  * طلب المالك (27/11، قبل توقيع Approval v1.0): «نتائج اختبار فعلي يجمع منتجاً
5:  * محلياً وعالمياً وصينياً في سلة واحدة، ثم يمر بالـCheckout».
6:  *
7:  * ما يثبته هذا الاختبار بالدليل (v2.4 §13):
8:  *   1. السلّة موحّدة فعلاً: ثلاثة مداخل مختلفة (كتالوج CRM / Lens موقّع /
9:  *      S BASE خام) تدخل من نقاط `/api/cart/*` إلى جدول cart_items الواحد.
10:  *   2. الطلب موحّد: checkout واحد يُنشئ طلباً واحداً بثلاثة أصناف، كل صنف
11:  *      يحمل مصدره وحالة الثقة واختيارات الزبون (لون/مقاس/ملاحظة/كمية).
12:  *   3. سطر S BASE يصل بـPENDING_MANUAL بلا توكن — واللحاء الموقّع VERIFIED.
13:  *
14:  * ويوثّق الفجوتين المعروفتين (نطاق P1/P2، لا نقص في ما نُفِّذ):
15:  *   • العربون يُحسب اليوم على totals.total الكامل (شاملاً الشحن) — التصميم
16:  *     المعتمد D4 v0.2 I7: على صافي المنتجات بعد الخصم وقبل الشحن.
17:  *   • الطلب يولد بحالة AWAITING_DEPOSIT (العربون يُطلب عند checkout) —
18:  *     التسلسل المعتمد v2.5 للأسطر الخاضعة للمراجعة: المراجعة أولاً ثم العربون.
19:  */
20: import { afterAll, describe, expect, test } from 'vitest';
21: import request from 'supertest';
22: import { app, db } from '../src/server';
23: import { createCustomerSession } from '../src/customer/auth';
24: import { createZayrovixPriceToken } from '../src/zayrovix/priceQuote';
25: import { recordVariantContract } from '../src/zayrovix/services/variantAvailability';
26: 
27: const created: string[] = [];
28: const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
29: 
30: /** إعداد سعر الصرف (فعل باك-أوفيس مشروع): إن خلت البيئة من CNY نضيفه
31:  * نضيفاً نضيفاً — المحرك نفسه لا يُحايَل أبداً — ونعيد الحالة بعد الانتهاء. */
32: let previousFx = '{}';
33: let addedCny = false;
34: 
35: function ensureCnyRate(): void {
36:   const row = db.get<{ fx_extra_rates: string }>("SELECT fx_extra_rates FROM pricing_config WHERE id='default'");
37:   previousFx = row?.fx_extra_rates ?? '{}';
38:   const rates = JSON.parse(previousFx) as Record<string, number>;
39:   if (!rates.CNY || !(rates.CNY > 0)) {
40:     db.run("UPDATE pricing_config SET fx_extra_rates=? WHERE id='default'",
41:       JSON.stringify({ ...rates, CNY: 0.46 }));
42:     addedCny = true;
43:   }
44: }
45: 
46: function makeCatalogProduct(finalPrice: number): string {
47:   const id = `e2e-catalog-${uid()}`;
48:   const now = new Date().toISOString();
49:   db.run(
50:     `INSERT INTO products (id,name,description,image,additional_images,brand_id,brand_name,category,
51:       source_url,source_platform,original_price,currency,converted_price,customs_fee,shipping_fee,
52:       service_fee,final_price,express_available,stock_status,status,created_at,updated_at)
53:      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
54:     id, 'Produit local e2e', 'description e2e', '/uploads/p.jpg', '[]', null, 'SHEIN', 'MODE',
55:     'https://shein.example/p/e2e', 'SHEIN',
56:     20, 'EUR', 67, 10, 8, 5, finalPrice, 0, 'AVAILABLE', 'ACTIVE', now, now,
57:   );
58:   created.push(id);
59:   return id;
60: }
61: 
62: function makeCustomerAccount(): { accountId: string; token: string; csrfToken: string; email: string } {
63:   const now = new Date().toISOString();
64:   const accountId = `account-e2e-${uid()}`;
65:   const email = `e2e-${uid()}@zayrovi.test`;
66:   db.run(
67:     `INSERT INTO customer_accounts (id,display_name,email,status,email_verified_at,created_at,updated_at)
68:      VALUES (?,?,?,?,?,?,?)`,
69:     accountId, 'Client E2E', email, 'ACTIVE', now, now, now,
70:   );
71:   const session = createCustomerSession(db, accountId, { ip: '10.40.0.1', headers: {} } as never);
72:   return { accountId, token: session.token, csrfToken: session.csrfToken, email };
73: }
74: 
75: afterAll(() => {
76:   // تنظيف best-effort بترتيب الاعتماديات (اختبار على قاعدة البيانات الفعلية)
77:   const orderIds = db.all<{ id: string }>(
78:     `SELECT o.id FROM orders o WHERE o.account_id LIKE 'account-e2e-%'`,
79:   ).map((row) => row.id);
80:   for (const orderId of orderIds) {
81:     for (const table of ['order_items', 'order_status_history', 'payments']) {
82:       try { db.run(`DELETE FROM ${table} WHERE order_id=?`, orderId); } catch { /* best-effort */ }
83:     }
84:     try { db.run('DELETE FROM orders WHERE id=?', orderId); } catch { /* best-effort */ }
85:   }
```


<a id="s85"></a>
## S85 — `src/services/fxRates.ts`

SHA256 `27d1b024729aef04841051a5f40685a60e5f0f4a42e55cc6a557c1d11434d3be` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/services/fxRates.ts)

```text
1: /**
2:  * ZAYROVI · Taux de change LIVE (audit pricing 23/09/2026 — décision Issam).
3:  *
4:  * Pourquoi : les taux étaient des graines d'installation (EUR=4 → effectif 4.12)
5:  * jamais rafraîchies alors que le marché cotait ~3.38 TND/€, soit ~+20 % sur
6:  * chaque devis client. Ce service aligne pricing_config sur le marché :
7:  *
8:  *   1. Source par défaut : ExchangeRate-API (endpoint ouvert, sans clé, base EUR)
9:  *      — https://open.er-api.com/v6/latest/EUR — surchargeable via FX_RATES_URL.
10:  *   2. La marge change (exchangeBufferPercent, 3 %) reste LE seul markup appliqué
11:  *      au-dessus du taux de marché : aucun gonflement caché.
12:  *   3. `fx_source='manual'` (saisie admin d'un taux) SUSPEND la synchronisation
13:  *      automatique — les taux saisis à la main ne sont pas écrasés en silence.
14:  *   4. Bandes de sanité : une réponse API aberrante (TND à 50) est rejetée,
15:  *      les taux en place restent en vigueur. Le marché ne casse jamais la vente.
16:  *   5. Chaque application : version++ (les commandes passées gardent leur
17:  *      snapshot), re-tarification des produits en base, ligne d'audit ERP.
18:  *
19:  * Aucune clé par défaut n'est requise ; pour un fournisseur à clé (Fixer…),
20:  * intégrer la clé dans FX_RATES_URL.
21:  */
22: import type { QatafoDatabase } from '../db/database';
23: import { writeAuditEvent } from '../erp-core/audit';
24: import type { AdminAuditActor } from '../admin/audit';
25: import { fetchSafeRemote, parsePublicHttpUrl, readLimitedText } from './safeUrl';
26: 
27: export interface FxSnapshot {
28:   rateEUR: number;
29:   rateUSD: number;
30:   rateGBP: number;
31:   rateJPY: number;
32:   /** TND par unité pour les devises secondaires des boutiques AYWEBs (Amazon CA, PL, SE, TR, IN, EG, SA…). */
33:   extraRates?: Record<string, number>;
34:   provider: string;
35:   fetchedAt: string;
36: }
37: 
38: export type FxFetcher = () => Promise<unknown>;
39: 
40: export interface FxRefreshOutcome {
41:   applied: boolean;
42:   reason?: 'disabled' | 'manual' | 'fresh' | 'invalid' | 'error';
43:   provider?: string;
44:   repriced?: number;
45:   /** Produits sans prix source (prix saisi en dinars) : rien à re-tarifer. */
46:   skipped?: number;
47:   error?: string;
48: }
49: 
50: const DEFAULT_FX_URL = 'https://open.er-api.com/v6/latest/EUR';
51: 
52: /** Bandes de sanité par devise (TND par unité) — au-delà, la réponse API est jugée aberrante. */
53: const SANITY_BANDS: Array<[keyof Pick<FxSnapshot, 'rateEUR' | 'rateUSD' | 'rateGBP' | 'rateJPY'>, number, number]> = [
54:   ['rateEUR', 2, 6],
55:   ['rateUSD', 2, 6],
56:   ['rateGBP', 2, 7],
57:   ['rateJPY', 0.005, 0.1],
58: ];
59: 
60: const round6 = (value: number) => Math.round(value * 1e6) / 1e6;
61: 
62: /**
63:  * Devises secondaires cotées pour AYWEBs (boutiques dont la devise n'est ni EUR,
64:  * ni USD, ni GBP, ni JPY). Le taux vient de la MÊME réponse de marché que les
65:  * quatre principales ; une devise absente ou aberrante est simplement omise.
66:  */
67: export const FX_EXTRA_CURRENCIES = [
68:   // CNY (26/11/2026) : S Base lit 1688, qui cotise en yuans. Sans ce taux le
69:   // moteur de prix refusait de coter (comportement honnête) mais aucune fiche
70:   // 1688 n'avait d'estimation TND. Ajouté ici, pas codé en dur : il vient du
71:   // marché comme les autres devises secondaires.
72:   'CNY', 'CAD', 'AUD', 'NZD', 'SGD', 'MXN', 'BRL', 'PLN', 'SEK', 'TRY', 'INR', 'EGP', 'SAR', 'AED', 'CHF',
73: ] as const;
74: 
75: /** Bande large (TND par unité) : écarte un zéro, un infini ou une inversion de cotation. */
```


<a id="s86"></a>
## S86 — `src/scraper/brightData.ts`

SHA256 `7c85f83d310848fd59bb1da680ad4e06784a9a2ee58499daa19f53f6abb3e443` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/scraper/brightData.ts)

```text
1: /**
2:  * Bright Data Web Unlocker — المزوّد الوحيد للكشط المدفوع (يحلّ محلّ Jina).
3:  *
4:  * يُفعَّل فقط عند ضبط `BRIGHTDATA_API_KEY` و`BRIGHTDATA_ZONE` على الخادم.
5:  * بدونهما لا يُرسَل أي طلب، والدالة تُرجع `null` بصمت (لا تقديرات ولا تكلفة).
6:  *
7:  * العقد (وثائق Bright Data) :
8:  *   POST https://api.brightdata.com/request
9:  *   Authorization: Bearer <BRIGHTDATA_API_KEY>
10:  *   { zone, url, format: 'raw', render?: 'true' }
11:  *
12:  * `render` يُفعَّل للمتاجر المرسومة بـJavaScript (Shein، Temu) فقط، لأن الرندر
13:  * أغلى من الطلب العادي. الرابط المستهدف يُتحقَّق منه (عام وآمن) قبل الإرسال.
14:  */
15: import { resolveSafeHttpUrl, readLimitedText } from '../services/safeUrl';
16: 
17: const ENDPOINT = 'https://api.brightdata.com/request';
18: 
19: /** المتاجر التي لا يظهر سعرها إلا بعد تنفيذ JavaScript. */
20: const JS_RENDERED_STORES = new Set(['shein', 'temu']);
21: 
22: export function brightDataConfig(): { apiKey: string; zone: string } | null {
23:   const apiKey = (process.env.BRIGHTDATA_API_KEY || '').trim();
24:   const zone = (process.env.BRIGHTDATA_ZONE || '').trim();
25:   return apiKey && zone ? { apiKey, zone } : null;
26: }
27: 
28: export function brightDataReady(): boolean {
29:   return brightDataConfig() !== null;
30: }
31: 
32: /**
33:  * يجلب HTML الصفحة عبر Bright Data. `null` = غير مفعّل أو صفحة فارغة.
34:  * يرمي خطأ بكود واضح عند فشل الاتصال أو رفض الخدمة (يُسجَّل كـ failureCode).
35:  */
36: export async function fetchBrightDataHtml(
37:   url: string,
38:   storeType: string,
39:   signal: AbortSignal,
40: ): Promise<string | null> {
41:   const config = brightDataConfig();
42:   if (!config) return null;
43: 
44:   // لا نرسل إلى Bright Data إلا رابطاً عاماً وآمناً (نفس قاعدة الكشط المباشر).
45:   const safe = await resolveSafeHttpUrl(url);
46: 
47:   const body: Record<string, string> = { zone: config.zone, url: safe.url.toString(), format: 'raw' };
48:   if (JS_RENDERED_STORES.has(storeType)) body.render = 'true';
49: 
50:   const response = await fetch(ENDPOINT, {
51:     method: 'POST',
52:     signal,
53:     headers: {
54:       'Content-Type': 'application/json',
55:       Authorization: `Bearer ${config.apiKey}`,
56:     },
57:     body: JSON.stringify(body),
58:   });
59:   if (!response.ok) {
60:     await response.body?.cancel().catch(() => undefined);
61:     throw new Error(`BRIGHTDATA_HTTP_${response.status}`);
62:   }
63:   const html = await readLimitedText(response, 2_000_000);
64:   if (!html.trim() || !/<(?:html|body|script|meta)\b/i.test(html)) return null;
65:   return html;
66: }
```


<a id="s87"></a>
## S87 — `src/finance/routes.ts`

SHA256 `08a5297f833d47bade01a6a43ae198edf86239b65d019a56ef5015fac2b9b534` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/finance/routes.ts)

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


<a id="s88"></a>
## S88 — `src/assistant/tools.ts`

SHA256 `74df78576cfbc978d18d3b812ef2f4978723a0136bd8117fe96adc3660a734e2` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/assistant/tools.ts)

```text
1: import { createHash, randomUUID } from 'node:crypto';
2: import type { QatafoDatabase } from '../db/database';
3: import type { AiExecutionLane, CanonicalToolAudit } from '../ai-core/contracts';
4: import type { CustomerIdentity } from '../customer/auth';
5: import type { SmartLinkScraper } from '../scraper/scraper';
6: import { calculatePrice } from '../services/pricing';
7: import { createZayrovixPriceToken, type ZayrovixQuoteStatus } from '../zayrovix/priceQuote';
8: import { extractProductFromUrl, sanitizeProductUrl } from '../zayrovix/services/product';
9: import { externalProductSearch, catalogSearch, scoreCandidate } from '../zayrovix/services/search';
10: import { serpApiVisualSearch, serpApiVisualSearchUrl } from '../zayrovix/services/visualSearch';
11: import { identifyProduct } from '../zayrovix/services/ai';
12: import { runLensPipeline, type LensStandardResult } from '../zayrovix/services/lensPipeline';
13: import { recordLearningEvent } from './learning';
14: import { scanCodeFromImage, type ZayrovixScannedCode } from '../zayrovix/services/codeScanner';
15: import type { ZayrovixCandidate, ZayrovixProduct } from '../zayrovix/types';
16: import { filterDisplayableCandidates, hasValidProductUrl, withDisplayRating } from '../zayrovix/services/candidatePolicy';
17: 
18: export type AssistantToolName =
19:   | 'get_order_status'
20:   | 'calculate_price'
21:   | 'search_products'
22:   | 'lens_search'
23:   | 'identify_product'
24:   | 'match_product'
25:   | 'detect_products'
26:   | 'decode_product_code'
27:   | 'extract_product_from_url'
28:   | 'search_similar_products'
29:   | 'escalate_to_human';
30: 
31: export interface AssistantImageAttachment {
32:   id: string;
33:   mediaType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';
34:   data?: string;
35:   url?: string;
36: }
37: 
38: export interface AssistantConversationLine {
39:   role: 'user' | 'assistant';
40:   text: string;
41:   attachments?: AssistantImageAttachment[];
42: }
43: 
44: export interface AssistantToolContext {
45:   db: QatafoDatabase;
46:   scraper: SmartLinkScraper;
47:   customer: CustomerIdentity | null;
48:   sessionId: string;
49:   conversationId: string;
50:   requestId: string;
51:   turnId: string;
52:   executionLane: AiExecutionLane;
53:   toolApproval?: {
54:     toolName: AssistantToolName;
55:     canonicalCallId: string;
56:     approvalId: string;
57:     approvedBy: string;
58:     expiresAt: string;
59:   };
60:   messages: AssistantConversationLine[];
61:   imageAttachments: AssistantImageAttachment[];
62:   webSearchEnabled: boolean;
63: }
64: 
65: export interface AssistantToolExecution {
66:   modelResult: Record<string, any>;
67:   presentation?: Record<string, any>;
68:   audit?: CanonicalToolAudit;
69: }
70: 
71: export const ASSISTANT_TOOLS = [
72:   {
73:     name: 'get_order_status',
74:     description: 'Retrieve real ZAYROVI order status. For guests, both order_id and the matching delivery phone are required. Never guess an order status.',
75:     input_schema: {
76:       type: 'object',
77:       properties: {
78:         order_id: { type: 'string', description: 'ZAYROVI order number or internal order id. May be omitted only for a signed-in customer asking for recent orders.' },
79:         phone: { type: 'string', description: 'Delivery phone used on the order. Required for guests.' },
80:       },
81:     },
82:   },
83:   {
84:     name: 'calculate_price',
85:     description: 'Calculate the real ZAYROVI all-inclusive TND price with the current backend pricing rules (Core Pricing Engine). Always use this tool for exchange rates, totals, duties or fees.',
```

```text
300:   if (candidate.priceTnd != null || candidate.price == null || !candidate.currency) return candidate;
301:   const breakdown = calculatePrice(db.getPricingRules(), candidate.price, candidate.currency);
302:   return breakdown ? { ...candidate, priceTnd: breakdown.totalTND } : candidate;
303: }
304: 
305: function quoteCandidate(candidate: ZayrovixCandidate): ZayrovixCandidate {
306:   const normalized = withDisplayRating(candidate);
307:   const status: ZayrovixQuoteStatus = normalized.kind === 'catalog' ? 'VERIFIED' : 'PENDING_MANUAL';
308:   return {
309:     ...normalized,
310:     priceVerificationStatus: status,
311:     priceToken: candidate.price != null && candidate.currency
312:       ? createZayrovixPriceToken({ price: candidate.price, currency: candidate.currency, title: candidate.title, referenceUrl: candidate.sourceUrl, status })
313:       : null,
314:   };
315: }
316: 
317: function quoteProduct(product: ZayrovixProduct): ZayrovixProduct {
318:   const status: ZayrovixQuoteStatus = product.priceVerified ? 'VERIFIED' : 'PENDING_MANUAL';
319:   const token = (price: number | null, currency: string | null) => price != null && currency
320:     ? createZayrovixPriceToken({ price, currency, title: product.title, referenceUrl: product.sourceUrl, status })
321:     : null;
322:   return {
323:     ...product,
324:     priceVerificationStatus: status,
325:     priceToken: token(product.price, product.currency),
326:     variantOptions: product.variantOptions?.map((option) => ({
327:       ...option,
328:       priceToken: token(option.price, option.currency),
329:     })),
330:   };
331: }
332: 
333: function modelProduct(product: ZayrovixProduct) {
334:   const { priceToken: _token, images: _images, image: _image, variantOptions, ...safe } = product;
335:   return {
336:     ...safe,
337:     variants: variantOptions?.map(({ priceToken: _variantToken, ...option }) => option).slice(0, 40),
338:   };
339: }
340: 
341: function publicProductUrl(raw: unknown): string {
342:   const safe = sanitizeProductUrl(raw);
343:   if (!safe) return '';
344:   try {
345:     const parsed = new URL(safe);
346:     return parsed.username || parsed.password ? '' : parsed.toString();
347:   } catch { return ''; }
348: }
349: 
350: function productUrlFromText(raw: unknown): string {
351:   const text = cleanText(raw, 4096);
352:   const match = text.match(/https?:\/\/[^\s"'<>]+/i)?.[0]?.replace(/[).,;!?]+$/, '');
353:   return publicProductUrl(match || '');
354: }
355: 
```


<a id="s89"></a>
## S89 — `src/erp-core/audit.ts`

SHA256 `25b9c43508a6a35bb133d51425582ae6d36b7af87b148fd89dd4e7a931603284` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/erp-core/audit.ts)

```text
1: /**
2:  * ZAYROVI ERP Core — ONE audit system (P0/P1).
3:  *
4:  * Audit findings this file closes:
5:  *   • two writers on `audit_logs` (`audit()` inside src/admin/routes.ts and
6:  *     `recordAdminAudit()` in src/admin/audit.ts) → one writer here, both kept
7:  *     as thin wrappers so no call site breaks;
8:  *   • no session / request-id / user-agent / entity-type on audit rows
9:  *     → additive columns via the project's own idempotent `ensureColumn` pattern;
10:  *   • before/after stored as opaque blobs, no field-level view
11:  *     → `erp_audit_changes` gives one row per changed field;
12:  *   • 16 admin write endpoints unlogged → `finalizeRequestAudit()` audits a
13:  *     mutation from its own response payload, so coverage is a route-level
14:  *     concern instead of per-handler discipline.
15:  *
16:  * Nothing is deleted and `audit_logs` keeps its exact existing shape: any
17:  * existing query, test or screen keeps working.
18:  */
19: import { randomUUID } from 'node:crypto';
20: import type { Request, Response } from 'express';
21: import type { QatafoDatabase } from '../db/database';
22: import type { AdminAuditActor } from '../admin/audit';
23: import { emitErpEvent } from './events';
24: import { moduleForResourceType } from './modules';
25: import { backfillEmployeesFromAdminUsers, employeeLabel, ensureIdentitySchema, resolveEmployee } from './identity';
26: 
27: /** Every mutation verb the back office can perform. Unknown verbs stay free text. */
28: export const ERP_AUDIT_ACTIONS = [
29:   'CREATE', 'UPDATE', 'DELETE', 'ARCHIVE', 'STATUS_CHANGE', 'APPROVE', 'REJECT',
30:   'CONFIRM', 'SEND', 'RESET', 'UPLOAD', 'DOWNLOAD', 'ACCESS', 'ACCESS_DENIED',
31:   'LOGIN', 'LOGIN_FAILED', 'LOGOUT',
32: ] as const;
33: 
34: const RESOURCE_BY_MODULE: Record<string, string> = {
35:   ORDERS: 'order', PRODUCTS: 'product', PROMOTIONS: 'promotion', ARRIVALS: 'cms_arrival',
36:   BRANDS: 'brand', STORIES: 'story', NEWS: 'news',
37:   AI_KNOWLEDGE: 'ai_knowledge', SETTINGS: 'setting', USERS: 'admin_user', EXPENSES: 'expense',
38:   PAYMENT_PROOFS: 'payment_proof', INVOICES: 'invoice', MEDIA: 'media',
39:   LENS_LAB: 'lens_lab_run', AI_SUGGESTIONS: 'magazine_draft', ASSISTANT_SUPPORT: 'assistant_support_ticket',
40:   HERO_SLIDES: 'hero_slide', HOME_BLOCKS: 'home_blocks',
41:   LENS_HERO: 'lens_hero_settings',
42:   SOCIAL_PUBLICATIONS: 'publication', SOCIAL_REELS: 'reel', SOCIAL_PUBLISHERS: 'story_publisher',
43:   CUSTOMERS: 'customer', CUSTOMER_ACCOUNTS: 'customer_account', PRICING: 'pricing_config',
44:   CRM_ARRIVALS: 'crm_arrival',
45: };
46: 
47: export function resourceTypeForModule(module: string): string {
48:   return RESOURCE_BY_MODULE[String(module || '').toUpperCase()] ?? String(module || '').toLowerCase();
49: }
50: 
51: export const AUDIT_TABLE_SQL = `
52:   CREATE TABLE IF NOT EXISTS erp_audit_changes (
53:     id TEXT PRIMARY KEY,
54:     audit_id TEXT NOT NULL REFERENCES audit_logs(id) ON DELETE CASCADE,
55:     field_name TEXT NOT NULL,
56:     old_value TEXT,
57:     new_value TEXT,
58:     value_kind TEXT NOT NULL DEFAULT 'SCALAR' CHECK(value_kind IN ('SCALAR','LIST','OBJECT','NULL_TO_VALUE','VALUE_TO_NULL')),
59:     created_at TEXT NOT NULL
60:   );
61:   CREATE INDEX IF NOT EXISTS idx_erp_audit_changes_audit ON erp_audit_changes(audit_id, field_name);
62:   CREATE INDEX IF NOT EXISTS idx_erp_audit_changes_created ON erp_audit_changes(created_at DESC);
63: `;
64: 
65: /** Additive columns only — existing rows keep NULL, no backfill is attempted. */
66: const AUDIT_COLUMN_ADDITIONS: Array<[string, string]> = [
67:   ['session_id', 'TEXT'],
68:   ['request_id', 'TEXT'],
69:   ['employee_id', 'TEXT'],
70:   ['employee_code', 'TEXT'],
71:   ['organization_id', 'TEXT'],
72:   ['branch_id', 'TEXT'],
73:   ['department_id', 'TEXT'],
74:   ['user_agent', 'TEXT'],
75:   ['resource_type', 'TEXT'],
76:   ['resource_id', 'TEXT'],
77:   ['changed_fields', "TEXT NOT NULL DEFAULT '[]'"],
78: ];
79: 
80: export function ensureAuditSchema(db: QatafoDatabase): void {
81:   // employee_id / employee_code are filled from the identity tables: guarantee their
82:   // existence before the audit columns (and the first backfill) are written.
83:   ensureIdentitySchema(db);
84:   db.runSchema(AUDIT_TABLE_SQL);
85:   const columns = new Set((db.all<{ name: string }>('PRAGMA table_info(audit_logs)') || []).map((column) => String(column.name)));
```


<a id="s90"></a>
## S90 — `src/social-commerce/cart.ts`

SHA256 `8817877e677011ddc532fbf046e14c9a53b301921e894d5901f7d236d4f8d5ee` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/social-commerce/cart.ts)

```text
1: import { createHash } from 'node:crypto';
2: import { isSocialId } from '../../shared/socialCommerce';
3: import { addCatalogueLine, CartCatalogueError } from '../catalogue/cartAdd';
4: import type { QatafoDatabase } from '../db/database';
5: import { activeEdition, readEditionState } from './editions';
6: 
7: const WINDOW = 24 * 60 * 60 * 1000;
8: const sha = (value: string) => createHash('sha256').update(value).digest('hex');
9: const invalid = () => new CartCatalogueError(400, 'INVALID_LOOK', 'Sélection de look invalide.');
10: const changed = () => new CartCatalogueError(409, 'LOOK_CHANGED', 'Le look a changé. Rechargez le fil.');
11: 
12: export function addPublishedLook(db: QatafoDatabase, sessionId: string, resolveAccount: () => string | null, body: unknown, now = new Date().toISOString()) {
13:   if (!body || typeof body !== 'object') throw invalid();
14:   const { lookId, editionNumber, requestId, selections } = body as Record<string, unknown>;
15:   if (!isSocialId(lookId) || !Number.isSafeInteger(editionNumber) || typeof requestId !== 'string'
16:     || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(requestId) || !Array.isArray(selections) || selections.length < 1 || selections.length > 6) throw invalid();
17:   const parsed = new Map<string, { productId: string; requestedColor: string; requestedSize: string; expectedPrice: number }>();
18:   for (const entry of selections) {
19:     if (!entry || typeof entry !== 'object') throw invalid();
20:     const { productId, size, color, price } = entry;
21:     const validChoice = (value: unknown): value is string => typeof value === 'string' && value.length <= 100 && !/[\u0000-\u001f\u007f]/.test(value);
22:     if (!isSocialId(productId) || parsed.has(productId) || !validChoice(size) || !validChoice(color) || typeof price !== 'number' || !Number.isFinite(price) || price <= 0) throw invalid();
23:     parsed.set(productId, { productId, requestedColor: color.trim(), requestedSize: size.trim(), expectedPrice: price });
24:   }
25:   const hash = sha(JSON.stringify([editionNumber, lookId, [...parsed.values()].sort((a, b) => a.productId.localeCompare(b.productId))]));
26:   return db.transaction(() => {
27:     const accountId = resolveAccount();
28:     const owner = sha(accountId ? `account:${accountId}` : `session:${sessionId}`);
29:     db.run('DELETE FROM social_cart_requests WHERE expires_at<=?', now);
30:     const existing = db.get<{ input_hash: string }>('SELECT input_hash FROM social_cart_requests WHERE owner_hash=? AND request_id=?', owner, requestId);
31:     if (existing) {
32:       if (existing.input_hash !== hash) throw new CartCatalogueError(409, 'LOOK_REQUEST_REUSED', 'Cette confirmation ne correspond plus à la sélection.');
33:       return { accountId, addedCount: parsed.size, replay: true };
34:     }
35:     const edition = activeEdition(readEditionState(db), now);
36:     const look = edition?.entries.find(entry => entry.kind === 'look' && entry.id === lookId);
37:     if (edition?.number !== editionNumber || look?.kind !== 'look' || look.pins.length !== parsed.size || look.pins.some(pin => !parsed.has(pin.productId))) throw changed();
38:     for (const pin of look.pins) addCatalogueLine(db, { ...parsed.get(pin.productId)!, sessionId, accountId, now, quantity: 1, customerNote: '' });
39:     db.run('INSERT INTO social_cart_requests (owner_hash,request_id,input_hash,expires_at) VALUES (?,?,?,?)',
40:       owner, requestId, hash, new Date(Date.parse(now) + WINDOW).toISOString());
41:     return { accountId, addedCount: look.pins.length, replay: false };
42:   });
43: }
```


<a id="s91"></a>
## S91 — `src/aywebs/cart.ts`

SHA256 `4f387fde73ff63c493b6e81c4f8f0a2cd15c8dd3b723462f3abb844f6f760078` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/aywebs/cart.ts)

```text
780:     storeId: input.storeId?.trim().toLowerCase() || null,
781:     variantAttributes: attributes,
782:     quantity: input.quantity,
783:     customerNote: input.customerNote,
784:   })).digest('hex');
785: }
786: 
787: function idempotencyScopeKey(input: Pick<AddAyWebsCartItemInput, 'sessionId' | 'accountId'>): string {
788:   return input.accountId ? `account:${input.accountId}` : `session:${input.sessionId}`;
789: }
790: 
791: function readAddRequestRow(
792:   db: QatafoDatabase,
793:   input: Pick<AddAyWebsCartItemInput, 'sessionId' | 'accountId'>,
794:   idempotencyKey: string,
795: ): any | null {
796:   const scopes = [...new Set([
797:     idempotencyScopeKey(input),
798:     `session:${input.sessionId}`,
799:   ])];
800:   const placeholders = scopes.map(() => '?').join(',');
801:   return db.get<any>(
802:     `SELECT * FROM ayweb_cart_add_requests WHERE scope_key IN (${placeholders}) AND idempotency_key=? ORDER BY created_at DESC LIMIT 1`,
803:     ...scopes, idempotencyKey,
804:   ) || null;
805: }
806: 
807: function replayAddRequest(
808:   db: QatafoDatabase,
809:   input: AddAyWebsCartItemInput,
810:   idempotencyKey: string,
811:   requestHash: string,
812: ): AddAyWebsCartItemResult | null {
813:   const row = readAddRequestRow(db, input, idempotencyKey);
814:   if (!row) return null;
815:   if (String(row.request_hash) !== requestHash) {
816:     throw new AyWebsDomainError('IDEMPOTENCY_CONFLICT', {
817:       technicalMessage: `Idempotency-Key reused with different add payload (${idempotencyKey.slice(0, 24)})`,
818:     });
819:   }
820: 
821:   try {
822:     const snapshot = JSON.parse(String(row.result_json || '{}'));
823:     if (!snapshot?.item || !snapshot?.cart) throw new Error('invalid add result snapshot');
824:     return {
825:       item: snapshot.item as AyWebsCartItem,
826:       cart: snapshot.cart as AyWebsCart,
827:       duplicate: Boolean(snapshot.duplicate),
828:       message: String(snapshot.message || 'Ajout au panier AyWebs confirmé.'),
829:       view: snapshot.view && typeof snapshot.view === 'object'
830:         ? snapshot.view as AyWebsCartView
831:         : readAyWebsCartView(db, input.sessionId, input.accountId),
832:       idempotentReplay: true,
833:       zayrovi: snapshot.zayrovi && typeof snapshot.zayrovi === 'object' ? snapshot.zayrovi : null,
834:       // Un rejeu renvoie l'état exact enregistré : on ne rejuge pas l'origine du prix.
835:       quoteUsed: Boolean(snapshot.quoteUsed),
```


<a id="s92"></a>
## S92 — `docs/architecture/DATABASE_STRUCTURE_INVENTORY_AR.md`

SHA256 `92683f19c00363134241a29605065ece58e246eed4c2b2685f662154acb3f208` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/docs/architecture/DATABASE_STRUCTURE_INVENTORY_AR.md)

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
44: | `ai_shadow_run_records` | 34 | 7 | 0 | 0 |
45: | `applied_data_migrations` | 2 | 1 | 0 | 0 |
46: | `arrivals` | 14 | 2 | 0 | 0 |
47: | `assistant_feedback` | 10 | 4 | 1 | 0 |
48: | `assistant_support_tickets` | 14 | 4 | 2 | 1 |
49: | `assistant_tool_audit` | 19 | 4 | 0 | 0 |
50: | `assistant_tool_idempotency` | 9 | 3 | 0 | 0 |
51: | `audit_logs` | 21 | 6 | 0 | 0 |
52: | `zayrovix_lens_traces` | 4 | 2 | 0 | 0 |
53: | `ayweb_audit_logs` | 11 | 3 | 0 | 0 |
54: | `ayweb_cart_add_requests` | 8 | 3 | 0 | 0 |
55: | `ayweb_cart_zayrovi_links` | 6 | 3 | 0 | 0 |
56: | `ayweb_cart_items` | 23 | 3 | 2 | 1 |
57: | `ayweb_carts` | 8 | 3 | 1 | 0 |
58: | `ayweb_checkout_fees` | 9 | 2 | 1 | 0 |
59: | `ayweb_consolidations` | 5 | 2 | 2 | 1 |
60: | `ayweb_domain_events` | 8 | 3 | 2 | 2 |
61: | `ayweb_evidence` | 17 | 3 | 3 | 2 |
62: | `ayweb_order_items` | 21 | 2 | 3 | 2 |
63: | `ayweb_order_links` | 7 | 2 | 1 | 0 |
64: | `ayweb_orders` | 28 | 4 | 3 | 2 |
65: | `ayweb_packages` | 10 | 3 | 1 | 0 |
```


<a id="s93"></a>
## S93 — `docs/architecture/DEVELOPMENT_AND_EVOLUTION_AR.md`

SHA256 `7143384d8c4cb8e64356d97bbc1e3a7f7101f30e334532f258252dace6ae3d9f` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/docs/architecture/DEVELOPMENT_AND_EVOLUTION_AR.md)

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


<a id="s94"></a>
## S94 — `apps/mobile/app/(tabs)/_layout.tsx`

SHA256 `aa6597628b1e9b47cdee1c58b2fdaaebabd7c030617686eb2011697564b72e3b` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/apps/mobile/app/(tabs)/_layout.tsx)

```text
1: /**
2:  * Barre d'onglets principale — 6 destinations visibles dans une barre opaque
3:  * pleine largeur posée bord à bord en bas de l'écran (aucune transparence,
4:  * aucun vide sous la barre) :
5:  *
6:  *   `Accueil` · `Lens` · `Clean` · `AYWEBs` · `S Base` · `Profil`
7:  *
8:  *   • Aucun libellé visuel; les noms accessibles sont conservés.
9:  *   • Accueil utilise notre symbole (noir/blanc même actif). Les autres icônes appartiennent à la famille unique officielle (`Ionicons`
10:  *     `-outline` via `TabNavIcons`, grille `24 × 24` pt).
11:  *   • `AYWEBs` occupe l'emplacement central avec l'icône recherche avec étoile
12:  *     en noir/blanc, comme les autres icônes monochromes, sans libellé.
13:  *   • `cart` reste une route valide (`href: null`) pour l'icône panier.
14:  */
15: import { useEffect, useRef, useState } from 'react';
16: import { Animated, Easing, StyleSheet, type LayoutChangeEvent } from 'react-native';
17: import { Tabs, router, usePathname } from 'expo-router';
18: import { BottomTabBar, type BottomTabBarProps } from 'expo-router/js-tabs';
19: import { useSafeAreaInsets } from 'react-native-safe-area-context';
20: 
21: import { revealChrome, useChromeHidden } from '@/design/chrome';
22: import { requestScrollToTop } from '@/features/shell/scrollToTop';
23: import { useSession } from '@/state/session';
24: import {
25:   TabAywebsPawIcon,
26:   NAV_ICON_SIZE,
27:   TabHomeIcon,
28:   TabGiftIcon,
29:   TabLensIcon,
30:   TabProfileIcon,
31:   TabSonimIcon,
32:   TabSocialIcon,
33:   TabSourcingIcon,
34: } from '@/design/TabNavIcons';
35: import { useTheme } from '@/design/theme';
36: import { TAB_BAR_SURFACE } from '@/design/tokens.mobile';
37: import { useI18n } from '@/i18n';
38: import { useReduceMotion } from '@/design/motion';
39: import { tabMotion } from '@/design/navigationMotion';
40: 
41: export { RouteErrorBoundary as ErrorBoundary } from '@/design/AppErrorBoundary';
42: 
43: /** Glissement de la barre : court à la sortie, un peu plus doux au retour. */
44: export const TAB_BAR_HIDE_MS = 200;
45: export const TAB_BAR_SHOW_MS = 240;
46: 
47: /**
48:  * Barre d'onglets qui GLISSE (12/11/2026). La barre de React Navigation est
49:  * rendue telle quelle (mêmes options, mêmes icônes) dans un calque posé en bas
50:  * de l'écran ; seul son `translateY` bouge, sur le fil natif — aucune hauteur
51:  * d'écran ne change, donc rien ne saute ni ne clignote. L'écran réserve la
52:  * place de la barre (`AppScreen hasBottomBar`). Mouvement réduit : bascule
53:  * immédiate.
54:  */
55: export function SlidingTabBar(props: BottomTabBarProps) {
56:   const hidden = useChromeHidden();
57:   const reduceMotion = useReduceMotion();
58:   const progress = useRef(new Animated.Value(hidden ? 1 : 0)).current;
59:   const [height, setHeight] = useState(0);
60: 
61:   useEffect(() => {
62:     const animation = Animated.timing(progress, {
63:       toValue: hidden ? 1 : 0,
64:       duration: reduceMotion ? 0 : hidden ? TAB_BAR_HIDE_MS : TAB_BAR_SHOW_MS,
65:       easing: Easing.out(Easing.cubic),
66:       useNativeDriver: true,
67:     });
68:     animation.start();
69:     return () => animation.stop();
70:   }, [hidden, progress, reduceMotion]);
71: 
72:   const onLayout = (event: LayoutChangeEvent) => {
73:     const next = Math.ceil(event.nativeEvent.layout.height);
74:     if (next !== height) setHeight(next);
75:   };
76: 
77:   return (
78:     <Animated.View
79:       testID="tab-bar-slider"
80:       onLayout={onLayout}
81:       pointerEvents={hidden ? 'none' : 'box-none'}
82:       style={[
83:         styles.slider,
84:         { transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, height + 1] }) }] },
85:       ]}
86:     >
87:       <BottomTabBar {...props} />
88:     </Animated.View>
89:   );
90: }
```


<a id="s95"></a>
## S95 — `src/zsourcing/fx.ts`

SHA256 `dc9ace3438969a3171a02bbf8b103ab7aec478969abd5fdf8a9c2bdb8553e972` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/zsourcing/fx.ts)

```text
1: /**
2:  * Z Sourcing — سعر الصرف المرجعي «≈ TND» (قرار المالك 29/11: استعمال API الصرف
3:  * الموجود في النظام — لا سعر ثابت مُختلَع مثل 0.43).
4:  *
5:  * المصدر: `pricing_config.fx_extra_rates.CNY` الذي يملؤه `src/services/fxRates.ts`
6:  * (ExchangeRate-API الحي + إعادة التحميل admin «Actualiser les taux»). القيمة
7:  * معدّل السوق الخام بلا أي هامش تجاري: بطاقة التوريد أداة قراءة للمشتري، والهوامش
8:  * تبقى في محرك `calculatePrice` حصراً — و«≈» في الواجهة تُعلن أنّها تقريب.
9:  * غياب CNY (بنية قديمة أو فشل مزوّد الصرف) ⇒ null بصدق — الواجهة تخفي السطر.
10:  */
11: import type { QatafoDatabase } from '../db/database';
12: import type { ZSourcingFx } from './types';
13: 
14: const CNY_SANITY_BAND: [number, number] = [0.001, 20];
15: 
16: export function zsourcingFx(db: QatafoDatabase): ZSourcingFx {
17:   try {
18:     const rules = db.getPricingRules();
19:     const rate = rules.extraRates?.CNY;
20:     const parsed = Number(rate);
21:     if (!Number.isFinite(parsed) || parsed <= 0 || parsed < CNY_SANITY_BAND[0] || parsed > CNY_SANITY_BAND[1]) {
22:       return { tndPerCny: null, source: 'absent', fetchedAt: null };
23:     }
24:     return {
25:       tndPerCny: Math.round(parsed * 1e6) / 1e6,
26:       source: 'pricing_config',
27:       fetchedAt: rules.fxUpdatedAt ? String(rules.fxUpdatedAt) : null,
28:     };
29:   } catch {
30:     return { tndPerCny: null, source: 'absent', fetchedAt: null };
31:   }
32: }
```


<a id="s96"></a>
## S96 — `src/zsourcing/translation.ts`

SHA256 `f38078eab90ae702854c4a27162ea9850c8814dcc3bdcf3f08c8e7319e74d6da` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/zsourcing/translation.ts)

```text
1: /**
2:  * Z Sourcing — تحضير كلمة البحث (تصحيح المالك 28/11: **لا AI في البحث إطلاقاً**).
3:  *
4:  * AI Core لمحادثة CLEAN حصراً ولم يُفعَّل بعد — لا يُستهلك في البحث بالكلمات
5:  * ولا بالصور. كلمة البحث تمرّ إلى المزوّد **كما هي**؛ zhQuery الصريحة لها
6:  * الأولوية. الموثّق رسمياً: keyWord صيني مبسّط ≤50 حرفاً — وما زاد يُرفض
7:  * بصدق قبل كلفة المزوّد. سلوك المزوّد مع غير الصينية يُرصد حيّاً بالجامع
8:  * (LIVE-EVIDENCE.md) ويُعلن كما هو — لا تخمين ولا ترجمة عندنا.
9:  */
10: import { ZSourcingError } from './nexscope';
11: 
12: /** الموثّق رسمياً من Nexscope: keyWord ≤50 حرفاً. */
13: export const ZS_KEYWORD_MAX_LENGTH = 50;
14: 
15: /** الأغلبية صينية؟ — شفافية للواجهة (تلميح المستعمل)، لا قرار ترجمة. */
16: export function looksChinese(query: string): boolean {
17:   const trimmed = query.trim();
18:   if (!trimmed) return false;
19:   const cjk = (trimmed.match(/[\u4e00-\u9fff]/g) ?? []).length;
20:   return cjk * 2 >= trimmed.length;
21: }
22: 
23: export interface PreparedSearchQuery {
24:   /** الكلمة التي تُرسل فعلاً إلى المزوّد — كما أدخلها المستعمل، بلا تحويل. */
25:   effective: string;
26:   /** مصدرها: صينية صريحة من المتصل (zhQuery) أو مرور مباشر للكلمة الأصلية. */
27:   source: 'explicit-zh' | 'as-is';
28: }
29: 
30: /**
31:  * التحضير الوحيد: صينية صريحة تُقدَّم، وإلا الكلمة تمر كما هي.
32:  * ما زاد عن الموثّق (≤50) يُرفض بصدق قبل نداء المزوّد — لا هدر credits
33:  * ولا كلمة مقتطعة لا يعرفها المستعمل.
34:  */
35: export function prepareSearchQuery(query: string, zhQuery?: string): PreparedSearchQuery {
36:   const explicit = typeof zhQuery === 'string' ? zhQuery.trim() : '';
37:   if (explicit) {
38:     if (explicit.length > ZS_KEYWORD_MAX_LENGTH) {
39:       throw new ZSourcingError(
40:         'ZS_QUERY_TOO_LONG',
41:         `zhQuery تتجاوز الموثّق (${ZS_KEYWORD_MAX_LENGTH} حرفاً) — أرسل صينية ≤${ZS_KEYWORD_MAX_LENGTH}.`,
42:         400,
43:       );
44:     }
45:     return { effective: explicit, source: 'explicit-zh' };
46:   }
47:   const trimmed = query.trim();
48:   if (trimmed.length > ZS_KEYWORD_MAX_LENGTH) {
49:     throw new ZSourcingError(
50:       'ZS_QUERY_TOO_LONG',
51:       `كلمة البحث تتجاوز الموثّق (${ZS_KEYWORD_MAX_LENGTH} حرفاً) — ابحث بكلمة أقصر أو استعمل بحث الصورة.`,
52:       400,
53:     );
54:   }
55:   return { effective: trimmed, source: 'as-is' };
56: }
57: 
```


<a id="s97"></a>
## S97 — `src/scraper/scraper.ts`

SHA256 `a6be1611df8874451dbea14554dbff5c6a9a764404d02861cb504eeea235e58b` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/scraper/scraper.ts)

```text
1: import { createHash } from 'node:crypto';
2: import { ScrapedProduct, StoreType, ProductVariants } from '../types';
3: import { resolveSafeHttpUrl } from '../services/safeUrl';
4: import { parseProductPageHtml, type ParsedProductPage } from './productPageParser';
5: import { detectMerchantStore } from './merchantDomains';
6: import { brightDataReady, fetchBrightDataHtml } from './brightData';
7: 
8: /** Entier d'environnement borné : une valeur absurde ne doit pas geler une lecture. */
9: function positiveIntEnv(key: string, fallback: number, min: number, max: number): number {
10:   const configured = Number(process.env[key]);
11:   if (!Number.isFinite(configured)) return fallback;
12:   return Math.min(max, Math.max(min, Math.trunc(configured)));
13: }
14: 
15: /**
16:  * Options de lecture d'une fiche. `pageHtml` : HTML de la fiche TEL QUE RENDU
17:  * chez le client (WebView / navigateur), utilisé en priorité comme source de
18:  * lecture. `pageUrl` : l'URL réellement ouverte chez le client, si elle diffère
19:  * de l'URL demandée (redirections marchand).
20:  */
21: /**
22:  * Journal d'une lecture (une ligne par lien). Hôte seulement : ni chemin ni
23:  * requête, pour ne jamais journaliser de jeton ou d'identifiant de session.
24:  */
25: function logReadOutcome(url: string, storeType: StoreType, result: MerchantScrapeResult, ms: number): void {
26:   let host = 'invalid-url';
27:   try { host = new URL(url).hostname; } catch { /* URL déjà rejetée en amont */ }
28:   console.info('[scraper] read', JSON.stringify({
29:     host,
30:     store: storeType,
31:     ok: Boolean(result.data && result.verified),
32:     partial: Boolean(result.data && !result.verified),
33:     price: result.data?.price ?? null,
34:     failureCode: result.failureCode,
35:     ms,
36:   }));
37: }
38: 
39: export interface ScrapeOptions {
40:   pageHtml?: string | null;
41:   pageUrl?: string | null;
42: }
43: 
44: export interface MerchantScrapeResult {
45:   data: ParsedProductPage | null;
46:   verified: boolean;
47:   /**
48:    * Origine de la lecture. `webview` (04/10/2026) = HTML de la fiche fourni par
49:    * le client, pris sur la page qu'il a RÉELLEMENT sous les yeux (WebView
50:    * Android / navigateur). Amazon sert aux IP de centre de données une page
51:    * sans prix ni variantes : la seule source fiable est alors la page rendue
52:    * côté client, re-parsée ici par le MÊME parseur, et non une donnée fabriquée
53:    * par le client. Le prix reste calculé côté serveur (§45).
54:    */
55:   provider: 'direct' | 'none' | 'brightdata' | 'webview';
56:   method: ParsedProductPage['priceSource'] | 'none';
57:   failureCode: string | null;
58: }
59: 
60: export class SmartLinkScraper {
61:   /*
62:    * ── PLUS AUCUN TAUX DE CHANGE ICI (Phase 0, suite — 07/10/2026) ────────────
63:    *
64:    * Ce fichier portait une table EN DUR (EUR 4.00, USD 4.00, JPY 0.0265…) et
65:    * convertissait lui-même : `RATES_TO_TND[currency] || 4.00`. Trois défauts,
66:    * tous démontrables :
67:    *   1. **Un taux inventé pour toute devise absente de la table** (le `|| 4.00`) :
68:    *      un article en SEK ou en CAD non listé était converti à 4 dinars pour 1,
69:    *      sans que rien ne le signale ;
70:    *   2. **Deux vérités pour un même produit** : le calculateur ZAYROVI applique
```

```text
400:     };
401:   }
402: 
403:   /**
404:    * Lecture d'une fiche : UNIQUEMENT via Bright Data Web Unlocker.
405:    *
406:    * Décision (12/10/2026) : aucun lien marchand n'est plus lu directement depuis
407:    * le serveur. Sans BRIGHTDATA_API_KEY + BRIGHTDATA_ZONE, aucun appel n'est
408:    * fait et la lecture échoue proprement (BRIGHTDATA_NOT_CONFIGURED).
409:    * Budget : ZAYROVIX_BRIGHTDATA_TIMEOUT_MS (25 s par défaut).
410:    */
411:   private async scrapeWithHttp(url: string, storeType: StoreType, options: ScrapeOptions = {}): Promise<MerchantScrapeResult> {
412:     // ── 0. Page fournie par le client (WebView) : lecture locale, zéro réseau ──
413:     // (le chemin AYWEBs reste « lien seul » ; cette entrée sert les parcours qui
414:     // joignent la page réellement rendue sous les yeux du client).
415:     const providedPage = typeof options.pageHtml === 'string' ? options.pageHtml.trim() : '';
416:     if (providedPage) {
417:       const parsed = parseProductPageHtml(providedPage, options.pageUrl || url, storeType);
418:       if (parsed.price > 0 || parsed.title || parsed.images.length) {
419:         return {
420:           data: parsed,
421:           verified: parsed.price > 0,
422:           provider: 'webview',
423:           method: parsed.priceSource,
424:           failureCode: parsed.price > 0 ? null : 'PRICE_NOT_FOUND_IN_PROVIDED_PAGE',
425:         };
426:       }
427:     }
428: 
429:     const brightDataTimeoutMs = positiveIntEnv('ZAYROVIX_BRIGHTDATA_TIMEOUT_MS', 25_000, 250, 60_000);
430:     const startedAt = Date.now();
431:     const outcome = await this.readViaBrightData(url, storeType, brightDataTimeoutMs);
432:     logReadOutcome(url, storeType, outcome, Date.now() - startedAt);
433:     return outcome;
434:   }
435: 
436:   private async readViaBrightData(url: string, storeType: StoreType, timeoutMs: number): Promise<MerchantScrapeResult> {
437:     if (!brightDataReady()) {
438:       return { data: null, verified: false, provider: 'none', method: 'none', failureCode: 'BRIGHTDATA_NOT_CONFIGURED' };
439:     }
440:     try {
441:       const result = await this.probeBrightData(url, storeType, AbortSignal.timeout(timeoutMs));
442:       if (result) return result;
443:       return { data: null, verified: false, provider: 'none', method: 'none', failureCode: 'BRIGHTDATA_EMPTY_PAGE' };
444:     } catch (error) {
445:       const message = error instanceof Error ? error.message : '';
446:       const failureCode = error instanceof Error && error.name === 'TimeoutError'
447:         ? 'BRIGHTDATA_TIMEOUT'
448:         : message.startsWith('BRIGHTDATA_') ? message : 'BRIGHTDATA_FAILED';
449:       return { data: null, verified: false, provider: 'none', method: 'none', failureCode };
450:     }
451:   }
452: 
453:   /** Bright Data Web Unlocker : seul chemin de lecture d'une fiche marchande. */
454:   private async probeBrightData(
455:     url: string,
456:     storeType: StoreType,
457:     signal: AbortSignal,
458:   ): Promise<MerchantScrapeResult | null> {
459:     const html = await fetchBrightDataHtml(url, storeType, signal);
460:     if (!html) return null;
461:     const parsed = parseProductPageHtml(html, url, storeType);
462:     if (parsed.price > 0) {
463:       return { data: parsed, verified: true, provider: 'brightdata', method: parsed.priceSource, failureCode: null };
464:     }
465:     return parsed.title || parsed.images.length
```


<a id="s98"></a>
## S98 — `src/aywebs/adapters/base.ts`

SHA256 `7bb17e676006e6963b01b38586d80bd2d678b519af31606b2905f4291a3faa25` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/aywebs/adapters/base.ts)

```text
1: import type { ScrapeOptions, SmartLinkScraper } from '../../scraper/scraper';
2: import type { ScrapedProduct } from '../../types';
3: import type { AyWebsAdapterId, AyWebsStoreDefinition } from '../../../shared/aywebsStores';
4: import { ayWebsHostnameMatches, ayWebsSourceDomain, findAyWebsStore } from '../../../shared/aywebsStores';
5: import type { AyWebsIntegrationType, AyWebsPageType, AyWebsPurchaseMode } from '../../../shared/aywebsTypes';
6: import {
7:   AyWebsCaptureError,
8:   AYWEBS_URL_PAGE_HINTS,
9:   type AyWebsAvailabilityCheck,
10:   type AyWebsPageClassification,
11:   type AyWebsPurchasePreparation,
12:   type AyWebsSourceProduct,
13:   type AyWebsStoreAdapter,
14: } from './contract';
15: import {
16:   ayWebsAvailabilityFromMerchant,
17:   ayWebsSourceProductFromScraped,
18:   ayWebsSplitVariantSelection,
19:   ayWebsVariantFromSelection,
20:   ayWebsVariantKey,
21: } from '../productNormalizer';
22: 
23: /**
24:  * AYWEBs — base partagée de tous les adaptateurs.
25:  *
26:  * Ce que chaque adaptateur possède EN PROPRE : la reconnaissance d'URL
27:  * (`isProductPage`) et l'identité source. Tout le reste est commun :
28:  *  • la chaîne d'extraction reste `SmartLinkScraper` (structured data / état
29:  *    embarqué → DOM/meta → Bright Data (rendu, si configuré)) : aucune
30:  *    seconde chaîne d'extraction n'est créée ;
31:  *  • la classification de page partage les indices d'URL (login, CAPTCHA,
32:  *    checkout) et n'invente jamais un type de page sans preuve ;
33:  *  • l'achat n'est PAS simulé : tant qu'aucune intégration d'achat marchand
34:  *    n'existe, `preparePurchase` répond `PENDING_INTEGRATION` (§48), ce qui
35:  *    force la revue humaine au lieu d'un faux succès.
36:  */
37: export abstract class BaseStoreAdapter implements AyWebsStoreAdapter {
38:   abstract readonly id: AyWebsAdapterId;
39: 
40:   constructor(protected readonly scraper: SmartLinkScraper) {}
41: 
42:   get store(): AyWebsStoreDefinition | null {
43:     return findAyWebsStore(this.id);
44:   }
45: 
46:   get integrationType(): AyWebsIntegrationType {
47:     return this.store?.integrationType || 'GENERIC';
48:   }
49: 
50:   get purchaseMode(): AyWebsPurchaseMode {
51:     if (!this.store) return 'NOT_IMPLEMENTED';
52:     if (this.store.capabilities.includes('purchase')) return 'SUPPORTED';
53:     if (this.store.integrationType === 'SUPPORTED' || this.store.integrationType === 'PARTIALLY_SUPPORTED') return 'MANUAL_REVIEW';
54:     if (this.store.integrationType === 'URL_REQUEST') return 'URL_REQUEST';
55:     return 'NOT_IMPLEMENTED';
56:   }
57: 
58:   /** Domaines du registre : un adaptateur ne décide jamais seul de son périmètre. */
59:   canHandle(url: string | URL): boolean {
60:     const domains = this.store?.domains || [];
```

```text
150:     if (variantAttributes && Object.keys(variantAttributes).length) {
151:       // Une sélection explicite non reconnue n'hérite jamais du stock produit :
152:       // des listes d'options seules ne prouvent pas que cette variante existe.
153:       return {
154:         state: 'UNKNOWN',
155:         reason: `variante_absente_de_la_source:${ayWebsVariantKey(variantAttributes)}`,
156:         checkedAt,
157:         source: `${this.id}:variant`,
158:         quantityHint: null,
159:         variantAvailable: null,
160:       };
161:     }
162: 
163:     const productAvailability = ayWebsAvailabilityFromMerchant(product.scrapedProduct?.availability);
164:     return {
165:       state: product.availability || productAvailability.state,
166:       reason: product.availabilityReason || productAvailability.reason,
167:       checkedAt,
168:       source: `${this.id}:product`,
169:       quantityHint: null,
170:       variantAvailable: null,
171:     };
172:   }
173: 
174:   /**
175:    * Préparation d'achat (§22). Aucune intégration d'achat marchand automatisé
176:    * n'existe encore dans ZAYROVI : l'état le dit explicitement, la commande
177:    * part en revue humaine. Simuler un achat réussi est interdit (§48).
178:    */
179:   async preparePurchase(): Promise<AyWebsPurchasePreparation> {
180:     return this.pendingIntegration('preparePurchase');
181:   }
182: 
183:   async getPurchaseStatus(): Promise<AyWebsPurchasePreparation> {
184:     return this.pendingIntegration('getPurchaseStatus');
185:   }
186: 
187:   protected pendingIntegration(operation: string): AyWebsPurchasePreparation {
188:     return {
189:       status: 'PENDING_INTEGRATION',
190:       reason: `${operation}: aucune intégration d'achat marchand automatisée pour ${this.id}`,
191:       requiredAction: 'MANUAL_REVIEW',
192:       adapter: this.id,
193:     };
194:   }
195: 
196:   /* ---- Contrat V1 ---- */
197: 
198:   async capture(url: string, options: ScrapeOptions = {}): Promise<ScrapedProduct> {
199:     const product = await this.scraper.scrapeProduct(url, options);
200:     if (product.store !== this.id) {
201:       throw new AyWebsCaptureError('STORE_MISMATCH', `Le lien ne correspond pas à une fiche ${this.id} prise en charge.`);
202:     }
203:     return product;
204:   }
205: }
206: 
207: /**
208:  * Adaptateur générique : il ne revendique AUCUNE boutique précise. Il sert les
209:  * domaines du registre marqués GENERIC/URL_REQUEST et refuse honnêtement la
210:  * capture quand rien ne permet de lire le produit.
211:  */
212: export class GenericStoreAdapter extends BaseStoreAdapter {
213:   readonly id = 'generic' as const;
214: 
215:   canHandle(url: string | URL): boolean {
216:     try {
217:       const parsed = typeof url === 'string' ? new URL(url) : url;
218:       return ['http:', 'https:'].includes(parsed.protocol) && Boolean(ayWebsSourceDomain(parsed.toString()));
219:     } catch {
220:       return false;
221:     }
222:   }
223: 
224:   /**
225:    * Sans connaissance du marchand, on ne peut PAS affirmer qu'une URL est une
226:    * fiche produit. La classification reste UNKNOWN et la capture passe par la
227:    * chaîne générique : si elle ne trouve ni titre ni prix, l'échec est explicite.
228:    */
229:   isProductPage(): boolean {
230:     return false;
231:   }
232: 
233:   classifyPage(url: string | URL): AyWebsPageClassification {
234:     const base = super.classifyPage(url);
235:     return { ...base, storeId: null, pageType: base.pageType === 'UNKNOWN' ? 'UNKNOWN' as AyWebsPageType : base.pageType };
```


<a id="s99"></a>
## S99 — `src/ai-observability/sqliteShadowSink.ts`

SHA256 `673c5fd584ad741aad3bcfef6bedbb24dbaa3be08c74ff42c834a0a18dd03322` · [immutable source](https://github.com/issamweldlatifa-gif/ayrovi_beta1/blob/227f38de481a2f71c39b9660ad0cbec9f75e2b34/src/ai-observability/sqliteShadowSink.ts)

```text
1: import type { QatafoDatabase } from '../db/database';
2: import {
3:   assertSanitizedShadowRunRecord,
4:   type AiAuditExecutionLane,
5:   type AiShadowDailyUsage,
6:   type AiShadowObservabilitySink,
7:   type AiShadowRunRecord,
8: } from '../ai-core/shadow';
9: 
10: const boolOrNull = (value: boolean | undefined): number | null => (
11:   value === undefined ? null : value ? 1 : 0
12: );
13: 
14: /** Durable, queryable sink dedicated to sanitized Shadow/probe metadata. */
15: export class SqliteShadowObservabilitySink implements AiShadowObservabilitySink {
16:   constructor(private readonly db: QatafoDatabase) {}
17: 
18:   async isAvailable(): Promise<boolean> {
19:     try {
20:       const table = this.db.get<{ name: string }>(
21:         "SELECT name FROM sqlite_master WHERE type='table' AND name='ai_shadow_run_records'",
22:       );
23:       this.db.get('SELECT 1 AS ready');
24:       return table?.name === 'ai_shadow_run_records';
25:     } catch {
26:       return false;
27:     }
28:   }
29: 
30:   async record(record: AiShadowRunRecord): Promise<void> {
31:     // Validate before preparing any persistence statement. Unexpected fields
32:     // (for example rawPrompt/providerDiagnostic) fail closed rather than being ignored.
33:     assertSanitizedShadowRunRecord(record);
34:     const usage = record.usage;
35:     const comparison = record.comparison;
36:     this.db.run(`INSERT INTO ai_shadow_run_records (
37:       record_id,run_id,phase,execution_lane,occurred_at,request_id,
38:       conversation_id,turn_id,session_id,user_id_hash,workload,
39:       active_provider,active_model,candidate_provider,candidate_model,latency_ms,
40:       input_tokens,output_tokens,cached_input_tokens,audio_input_tokens,audio_output_tokens,image_input_tokens,web_search_calls,
41:       cost_usd,cost_source,comparison_status,comparison_schema_version,active_output_hash,candidate_output_hash,
42:       text_similarity,tool_call_match,schema_valid,error_code,retryable
43:     ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
44:     record.recordId,
45:     record.runId,
46:     record.phase,
47:     record.executionLane,
48:     record.occurredAt,
49:     record.requestId,
50:     record.conversationId || '',
51:     record.turnId || '',
52:     record.sessionId || '',
53:     record.userIdHash || '',
54:     record.workload,
55:     record.active?.provider || '',
56:     record.active?.model || '',
57:     record.candidate.provider,
58:     record.candidate.model,
59:     record.latencyMs ?? null,
60:     usage?.inputTokens ?? null,
61:     usage?.outputTokens ?? null,
62:     usage?.cachedInputTokens ?? null,
63:     usage?.audioInputTokens ?? null,
64:     usage?.audioOutputTokens ?? null,
65:     usage?.imageInputTokens ?? null,
66:     usage?.webSearchCalls ?? null,
67:     record.cost?.amountUsd ?? null,
68:     record.cost?.source ?? null,
69:     comparison?.status ?? null,
70:     comparison?.schemaVersion ?? null,
71:     comparison?.activeOutputHash ?? null,
72:     comparison?.candidateOutputHash ?? null,
73:     comparison?.textSimilarity ?? null,
74:     boolOrNull(comparison?.toolCallMatch),
75:     boolOrNull(comparison?.schemaValid),
76:     record.errorCode ?? null,
77:     boolOrNull(record.retryable));
78:   }
79: 
80:   async dailyUsage(day: string, executionLane?: AiAuditExecutionLane): Promise<AiShadowDailyUsage> {
81:     if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error('Invalid observability day.');
82:     const laneClause = executionLane ? ' AND execution_lane=?' : '';
83:     const params = executionLane ? [day, executionLane] : [day];
84:     const row = this.db.get<any>(`SELECT
85:       COUNT(*) records,
86:       COUNT(DISTINCT run_id) runs,
87:       COALESCE(SUM(input_tokens),0) input_tokens,
88:       COALESCE(SUM(output_tokens),0) output_tokens,
89:       COALESCE(SUM(cost_usd),0) amount_usd
90:       FROM ai_shadow_run_records
91:       WHERE substr(occurred_at,1,10)=?${laneClause}`, ...params);
92:     return {
93:       records: Number(row?.records || 0),
94:       runs: Number(row?.runs || 0),
95:       inputTokens: Number(row?.input_tokens || 0),
96:       outputTokens: Number(row?.output_tokens || 0),
97:       amountUsd: Number(row?.amount_usd || 0),
98:     };
99:   }
100: }
```

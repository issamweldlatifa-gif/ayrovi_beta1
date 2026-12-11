// En premier : les anciennes variables d'environnement deviennent `ZAYROVI_…` avant toute lecture.
import './config/formerBrandEnv';
import { formerBrandCompat } from './services/formerBrandCompat';
import { publicationShareHtml } from './services/publicationShare';
import 'dotenv/config';
import { validateQuoteSecret } from './zayrovix/priceQuote';
import { recordVariantContract } from './zayrovix/services/variantAvailability';
validateQuoteSecret();
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import compression from 'compression';
import path from 'path';
import fs from 'fs';
import { KNOWN_PAGE_PATHS, isKnownPagePath, sitemapRoutes } from '../shared/publicSeo';
import { appleAppLinksForHost } from '../shared/appleAppLinks';
import { ANDROID_APP_LINK_ENV, appLinksDiagnostics, appLinksForDeployment } from '../shared/appLinks';
import { deploymentIdentity } from './services/deploymentIdentity';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Server } from 'node:http';
import { spawn } from 'node:child_process';
import { QatafoDatabase as ZayroviDatabase } from './db/database';
import { refreshStaleHeroPalettes } from './services/heroPalette';
import { SmartLinkScraper } from './scraper/scraper';
import { VisualProductExtractor } from './services/vision';
import { createApiRouter } from './api/routes';
import { observeCheckoutFunnel } from './analytics/funnel';
import { createZayrovixRouter } from './zayrovix/routes';
import { createAdminRouter } from './admin/routes';
import { mountIndependentSystems } from './independent-systems/routes';
import { requireAdmin } from './admin/auth';
import { createPublicRouter } from './public/routes';
import { isLegacyReturn, publicHomepageRouter } from './public/homepage';
import { createCustomerRouter } from './customer/routes';
import { processCustomerAuthMail } from './customer/accountMail';
import { startFxRatesScheduler } from './services/fxRates';
import { startPriceWatchScheduler } from './zayrovix/services/priceWatch';
import { createAssistantRouter } from './assistant/routes';
import { createOcerexRouter } from './ocerex/routes';
import { createAyWebsRouter } from './aywebs/routes';
import { createSbaseRouter } from './sbase/routes';
import { createSbaseBudgetGuard, readSbaseBudgetCapUsd } from './sbase/budget';
import { createZSourcingRouter } from './zsourcing/routes';
import { createWhsInboundRouter } from './commerce-cycle/routes';
import { retryDueWarehouseDispatches } from './commerce-cycle/whsDispatch';
import { createZsourcingMcpRouter } from './zsourcing/mcp';
import { ensureAyWebsSchema } from './aywebs/schema';
import { ERP_MODULES } from './erp-core/modules';
import { bootstrapErpCore } from './erp-core/bootstrap';
import { isPublicUploadPath } from './erp-core/storage';
import { assertProductionConfiguration } from './config/productionConfig';
import { pruneCanonicalLensCache } from './zayrovix/services/lensCache';
import { dispatchPushNotifications } from './services/pushDispatch';
import { pushConfigured } from './services/push';
import { clientRateLimitKey } from './services/rateKey';
import { backgroundJobsEnabled, createOpsMetrics, ensureOpsMetricsSchema } from './services/opsMetrics';

// Invoked only while serving requests, after the session store is initialized.
function authenticatedRateLimitKey(req: Request): string {
  return clientRateLimitKey(req, db);
}
import { stripeDiagnostics } from './services/paymentGateway';
import { applyHttpTimeouts } from './services/httpTimeouts';

const app = express();
const PORT = process.env.PORT || 3000;

assertProductionConfiguration();

app.disable('x-powered-by');
const configuredProxyHops = Number(process.env.TRUST_PROXY_HOPS);
const trustProxyHops = Number.isInteger(configuredProxyHops) && configuredProxyHops >= 0 && configuredProxyHops <= 5
  ? configuredProxyHops
  : (process.env.RENDER ? 1 : 0);
app.set('trust proxy', trustProxyHops);
// Ancien nom (liens, applications installées, sessions ouvertes) → ZAYROVI, avant toute route.
app.use(formerBrandCompat);
app.use((req, res, next) => {
  const isProd = process.env.NODE_ENV === 'production' || !!process.env.RENDER;
  // La console d'exploitation ne doit JAMAIS être affichée dans un cadre : une page du site
  // (ou un contenu CMS) suffirait sinon à superposer des boutons d'admin invisibles sur un
  // écran de connexion — le clic de l'administrateur partirait dans la console. C'est le seul
  // durcissement spécifique à la console ; les pages publiques restent encadrables en same-origin.
  // D-10 (ratifié 30/11) : la coquille de gouvernance /console est une surface administrative
  // additive — elle hérite du même durcissement cadre que /admin (jamais encadrée, XFO DENY).
  const isAdminSurface = /^\/(?:admin|console|superadmin)(\/|$)/.test(req.path);
  // Une politique unique, déclarée avant toutes les routes. Les vidéos CMS peuvent
  // provenir d'un CDN HTTPS; object-src reste interdit et l'iframe est same-origin.
  //
  // Mise en cadre : la console est la seule surface qui décide des prix et des remboursements.
  // En production elle n'est donc encadrable par PERSONNE (`'none'` + `X-Frame-Options: DENY`).
  // Hors production, l'aperçu de développement est lui-même rendu DANS un cadre : y appliquer la
  // règle de production rendrait la console simplement invisible. On n'y émet donc pas de
  // `frame-ancestors` — la contrainte de cadre reste une garantie de production, et elle est
  // projetée plus bas dans le rapport d'audit pour ne jamais être présentée comme vérifiée en dev.
  const frameAncestors = !isProd ? '' : (isAdminSurface ? "frame-ancestors 'none';" : "frame-ancestors 'self';");
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https:",
    // Lecteurs embarqués pour les vidéos CMS (LENS) — domaines d'intégration fermés.
    "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    frameAncestors.replace(/;$/, ''),
  ].filter(Boolean).join('; ') + ';');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(), payment=()');
  const suppliedRequestId = String(req.headers['x-request-id'] || '');
  const requestId = /^[A-Za-z0-9._:-]{8,100}$/.test(suppliedRequestId) ? suppliedRequestId : randomUUID();
  res.setHeader('X-Request-ID', requestId);
  (req as any).requestId = requestId;
  // L'en-tête complémentaire (navigateurs qui n'appliquent pas la CSP) suit la même règle : DENY
  // sur la console, SAMEORIGIN sur le site public, rien hors production (aperçu encadré).
  if (isProd) {
    res.setHeader('X-Frame-Options', isAdminSurface ? 'DENY' : 'SAMEORIGIN');
    res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  }
  next();
});

// Métriques d'exploitation (audit d'architecture 12/11) : posées AVANT les limiteurs
// et les routes pour mesurer TOUTE requête, y compris celles refusées en 429.
const opsMetrics = createOpsMetrics({
  dataRoot: path.resolve(process.cwd(), 'data'),
  databasePath: process.env.NODE_ENV === 'test' ? ':memory:' : (process.env.DATABASE_PATH || path.resolve(process.cwd(), 'data', 'qatafo.sqlite')),
  sampleMs: process.env.NODE_ENV === 'test' ? 0 : 5_000,
});
app.use(opsMetrics.middleware);
opsMetrics.start();

// Compress JSON, JavaScript, CSS and other text responses. Hashed assets keep
// their immutable cache policy while transferring at a fraction of the size.
app.use(compression({ threshold: 1024 }));

// ===== Limitation de débit (endpoints sensibles) — en mémoire, sans dépendance =====
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const MAX_RATE_BUCKETS = 50_000;
const rateSweeper = setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets) if (bucket.resetAt <= now) rateBuckets.delete(key);
}, 5 * 60_000);
rateSweeper.unref?.();
export function rateLimit(name: string, limit: number, windowMs: number, keyFn?: (req: Request) => string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${name}:${keyFn ? keyFn(req) : req.ip || 'unknown'}`;
    const now = Date.now();
    let bucket = rateBuckets.get(key);
    if (!bucket && rateBuckets.size >= MAX_RATE_BUCKETS) {
      // Expire old entries on demand. Never evict a live authentication bucket
      // to make room: under key-flood pressure, fail closed until a window expires.
      for (const [storedKey, storedBucket] of rateBuckets) {
        if (storedBucket.resetAt <= now) rateBuckets.delete(storedKey);
      }
      if (rateBuckets.size >= MAX_RATE_BUCKETS) {
        res.setHeader('Retry-After', '60');
        return res.status(503).json({ success: false, code: 'RATE_LIMIT_CAPACITY', error: 'Service momentanément occupé.' });
      }
      bucket = { count: 0, resetAt: now + windowMs };
    }
    bucket ||= { count: 0, resetAt: now + windowMs };
    if (bucket.resetAt <= now) { bucket.count = 0; bucket.resetAt = now + windowMs; }
    bucket.count += 1;
    rateBuckets.set(key, bucket);
    if (bucket.count > limit) {
      res.setHeader('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
      return res.status(429).json({ success: false, code: 'RATE_LIMITED', error: 'Trop de tentatives — réessayez dans quelques instants.' });
    }
    next();
  };
}
// Authentification & endpoints coûteux — plafonds volontairement généreux pour l'usage réel
app.use('/api/admin/auth/login',
  rateLimit('admin-login-global', process.env.NODE_ENV === 'test' ? 10_000 : 120, 5 * 60_000, () => 'process'),
  rateLimit('admin-login', process.env.NODE_ENV === 'test' ? 1_000 : 10, 5 * 60_000),
);
app.use('/api/admin/magazine-agent/generate', rateLimit('magazine-agent', process.env.NODE_ENV === 'test' ? 1_000 : 20, 10 * 60_000));
app.use('/api/admin/arrival-ingestion/sources', (req, res, next) => {
  if (req.method === 'POST' && req.path.endsWith('/extractions')) {
    return rateLimit('arrival-ingestion-extraction', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000)(req, res, next);
  }
  return next();
});
/*
 * Connexion par SMS — dimensionnée pour la Tunisie.
 *
 * Le contrôle qui protège réellement du coût (et du harcèlement) est
 * PAR NUMÉRO : 3 demandes / 15 min et 5 / minute, plus le plafond technique du
 * fournisseur. Le plafond par IP n'est qu'un garde-fou de débit : à 20/min il
 * punissait un opérateur entier (CGNAT) au lieu d'un attaquant. On le monte,
 * et on ajoute un plafond GLOBAL au processus — lui seul borne la dépense SMS
 * face à une attaque distribuée, qu'aucun compteur par IP ne peut arrêter.
 */
app.use('/api/customer/auth/otp/request', rateLimit('otp-request-global', process.env.NODE_ENV === 'test' ? 10_000 : 300, 15 * 60_000, () => 'process'));
app.use('/api/customer/auth/otp/request', rateLimit('otp-request-ip', process.env.NODE_ENV === 'test' ? 1_000 : 120, 60_000));
/**
 * Clé du plafond PAR NUMÉRO — volontairement SANS l'IP.
 *
 * Avec l'IP dans la clé, un attaquant disposant de plusieurs adresses
 * multipliait son quota contre la même victime ; et un abonné derrière un
 * CGNAT partageait son quota avec ses voisins. Sans l'IP, le quota protège le
 * numéro, d'où qu'on l'attaque — c'est la bonne dimension pour des SMS payants.
 * Le téléphone n'est jamais stocké : seul un hachage tronqué sert de clé.
 */
export function otpRateLimitKey(req: Pick<Request, 'ip' | 'body'>): string {
  let digits = String(req.body?.phone || '').replace(/\D/g, '').slice(0, 20);
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 8) digits = `216${digits}`; // local Tunisian notation → E.164 digits
  return `phone:${createHash('sha256').update(digits).digest('hex').slice(0, 16)}`;
}
const otpRequestTargetRateLimit = rateLimit('otp-request-target', process.env.NODE_ENV === 'test' ? 1_000 : 5, 60_000, otpRateLimitKey);
// Le garde-fou utile est PAR DÉFI (voir `otpVerifyChallengeRateLimit` plus bas,
// enregistré après la lecture du corps) ; le compteur par IP ne sert qu'à
// absorber une rafale. Le garder bas rendait la connexion impossible aux heures
// de pointe derrière un même opérateur (une adresse = des milliers d'abonnés).
app.use('/api/customer/auth/otp/verify', rateLimit('otp-verify-ip', process.env.NODE_ENV === 'test' ? 1_000 : 120, 5 * 60_000));
app.use('/api/customer/auth/google', rateLimit('google-oauth', 30, 10 * 60_000));
app.use('/api/customer/auth/facebook', rateLimit('facebook-oauth', 30, 10 * 60_000));
app.use('/api/customer/auth/apple', rateLimit('apple-oauth', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000));
// Remise de session native (04/10/2026) : l'application interroge en boucle
// pendant que l'utilisateur termine Google dans le navigateur système. La
// limite doit autoriser cette attente SANS ouvrir un oracle de devinette — le
// code fait 32+ caractères aléatoires et vit dix minutes.
app.use('/api/customer/auth/native/claim', rateLimit('native-handoff', process.env.NODE_ENV === 'test' ? 1_000 : 90, 10 * 60_000));
// Connexion Google native : chaque appel déclenche une vérification chez
// Google. Sans plafond, un tiers pourrait s'en servir comme amplificateur.
app.use('/api/customer/auth/google/native', rateLimit('google-native', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000));
app.use('/api/checkout', rateLimit('checkout', process.env.NODE_ENV === 'test' ? 1_000 : 15, 5 * 60_000, authenticatedRateLimitKey));
app.use('/api/customer/account/orders', (req, res, next) => req.path.includes('/payments/card/')
  ? rateLimit('card-payment', process.env.NODE_ENV === 'test' ? 1_000 : 20, 5 * 60_000)(req, res, next)
  : next());
app.use('/api/customer/payments/konnect/webhook', rateLimit('stripe-webhook', process.env.NODE_ENV === 'test' ? 1_000 : 120, 5 * 60_000));
app.use('/api/customer/payments/stripe/webhook', rateLimit('stripe-webhook', process.env.NODE_ENV === 'test' ? 1_000 : 120, 5 * 60_000));
app.use('/api/extract-image', rateLimit('vision', 25, 10 * 60_000));
app.use('/api/ocerex', rateLimit('ocerex', process.env.NODE_ENV === 'test' ? 1_000 : 20, 10 * 60_000));
app.use('/api/scrape', rateLimit('scrape', 30, 10 * 60_000));
app.use('/api/v1/aywebs/capture', rateLimit('aywebs-capture', process.env.NODE_ENV === 'test' ? 1_000 : 20, 10 * 60_000, authenticatedRateLimitKey));
app.use('/api/v1/aywebs/product/resolve', rateLimit('aywebs-resolve', process.env.NODE_ENV === 'test' ? 1_000 : 20, 10 * 60_000, authenticatedRateLimitKey));
app.use('/api/v1/aywebs/product/variants', rateLimit('aywebs-variants', process.env.NODE_ENV === 'test' ? 1_000 : 40, 10 * 60_000, authenticatedRateLimitKey));
app.use('/api/v1/aywebs/page/analyze', rateLimit('aywebs-analyze', process.env.NODE_ENV === 'test' ? 1_000 : 120, 10 * 60_000, authenticatedRateLimitKey));
app.use('/api/v1/aywebs/price-quote', rateLimit('aywebs-quote', process.env.NODE_ENV === 'test' ? 1_000 : 60, 10 * 60_000, authenticatedRateLimitKey));
app.use('/api/v1/aywebs/events', rateLimit('aywebs-events', process.env.NODE_ENV === 'test' ? 1_000 : 120, 10 * 60_000, authenticatedRateLimitKey));
// Écritures propriétaires du domaine AYWEBs : panier, commande, paiement, demandes.
app.use('/api/v1/aywebs/cart', rateLimit('aywebs-cart', process.env.NODE_ENV === 'test' ? 1_000 : 60, 10 * 60_000, authenticatedRateLimitKey));
app.use('/api/v1/aywebs/checkout', rateLimit('aywebs-checkout', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000, authenticatedRateLimitKey));
app.use('/api/v1/aywebs/orders', rateLimit('aywebs-orders', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000, authenticatedRateLimitKey));
app.use('/api/v1/aywebs/payments', rateLimit('aywebs-payments', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000, authenticatedRateLimitKey));
app.use('/api/v1/aywebs/purchase-requests', rateLimit('aywebs-purchase-requests', process.env.NODE_ENV === 'test' ? 1_000 : 20, 10 * 60_000, authenticatedRateLimitKey));
app.use('/api/v1/aywebs/store-requests', rateLimit('aywebs-store-requests', process.env.NODE_ENV === 'test' ? 1_000 : 20, 10 * 60_000, authenticatedRateLimitKey));
app.use('/api/public/assistant-feedback', rateLimit('assistant-feedback', process.env.NODE_ENV === 'test' ? 1_000 : 40, 10 * 60_000));
app.use('/api/assistant/chat', rateLimit('assistant-chat', process.env.NODE_ENV === 'test' ? 1_000 : 25, 10 * 60_000, authenticatedRateLimitKey));
// Aliases must share counters: switching a URL is not a new allowance.
app.use(['/api/assistant/transcribe', '/api/assistant/voice/transcribe'],
  rateLimit('assistant-voice', process.env.NODE_ENV === 'test' ? 1_000 : 20, 10 * 60_000, authenticatedRateLimitKey));
export const ASSISTANT_VOICE_OUTPUT_PATHS = [
  '/api/assistant/voice/tts', '/api/assistant/voice/live-audio',
  '/api/assistant/tts', '/api/assistant/live-audio',
];
export const assistantVoiceOutputRateLimit = rateLimit('assistant-voice-output', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000, authenticatedRateLimitKey);
app.use(ASSISTANT_VOICE_OUTPUT_PATHS, assistantVoiceOutputRateLimit);
app.use(['/api/assistant/voice/session', '/api/assistant/session'],
  rateLimit('assistant-voice-session', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000, authenticatedRateLimitKey));
app.use('/api/public/media', rateLimit('public-media-proxy', process.env.NODE_ENV === 'test' ? 1_000 : 300, 10 * 60_000));
app.use('/api/public/hero-events', rateLimit('public-hero-events', process.env.NODE_ENV === 'test' ? 1_000 : 120, 60_000));
const zayrovixRateLimit = rateLimit('zayrovix', process.env.NODE_ENV === 'test' ? 1_000 : 12, 10 * 60_000, authenticatedRateLimitKey);
const configuredLensDailyLimit = Number(process.env.ZAYROVIX_LENS_IP_DAILY_LIMIT);
const lensDailyLimit = process.env.NODE_ENV === 'test' ? 1_000
  : Number.isInteger(configuredLensDailyLimit) ? Math.max(5, Math.min(200, configuredLensDailyLimit)) : 40;
const zayrovixDailyCostLimit = rateLimit('zayrovix-daily-cost', lensDailyLimit, 24 * 60 * 60_000, authenticatedRateLimitKey);
const costlyZayrovixPaths = new Set(['/analyze-image', '/analyze-url', '/analyze-code', '/analyze-barcode', '/analyze-text']);
/* S Base (Apify) — recherche marchande indépendante : plafond par utilisateur/IP,
 * indépendant du quota Z Lens. Chaque appel coûte de l'argent chez le fournisseur. */
const sbaseSearchRateLimit = rateLimit('sbase-search', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000, authenticatedRateLimitKey);
const sbaseSourcesRateLimit = rateLimit('sbase-sources', process.env.NODE_ENV === 'test' ? 1_000 : 240, 10 * 60_000, authenticatedRateLimitKey);
const sbaseImageRateLimit = rateLimit('sbase-image', process.env.NODE_ENV === 'test' ? 1_000 : 12, 10 * 60_000, authenticatedRateLimitKey);
const zsourcingRateLimit = rateLimit('zsourcing', process.env.NODE_ENV === 'test' ? 1_000 : 30, 10 * 60_000, authenticatedRateLimitKey);
app.use('/api/sbase/search', sbaseSearchRateLimit);
app.use('/api/sbase/image', sbaseImageRateLimit);
app.use('/api/sbase/sources', sbaseSourcesRateLimit);
/* Z Sourcing (أمر المالك 28/11): مسار مستقل للمزوّد الجديد Nexscope —
   بلا مفتاح على الخادم يرفض 503 صادقاً، ولا يلمس sbase/AYWEBS/Z Lens. */
app.use('/api/zsourcing', zsourcingRateLimit);
/* Commerce Cycle (WP05/WP06, أمر المالك 09/12/2026): بوابة أحداث WHS الواردة —
   مسار الدخل الوحيد للنظام (Customer App ⇄ CRM ⇄ WHS). التوقيع HMAC على الجسم
   الخام + Idempotency + Audit + سجل مزامنة؛ حد صارم لأنه نقطة تقاطع خارجية. */
app.use('/api/v1/integrations/whs', rateLimit('whs-inbound', process.env.NODE_ENV === 'test' ? 1_000 : 60, 5 * 60_000));
// Z Lens mobile : la détection seule (cadre de sélection + Live) a son PROPRE
// compteur. Live interroge la caméra quand le téléphone se stabilise : sur le
// compteur général (12 / 10 min, partagé avec les recherches), quelques visées
// suffiraient à bloquer la recherche elle-même. Plafond journalier par client
// pour borner la dépense vision (réglable : ZAYROVIX_DETECT_DAILY_LIMIT).
const zayrovixDetectRateLimit = rateLimit('zayrovix-detect', process.env.NODE_ENV === 'test' ? 1_000 : 90, 10 * 60_000, authenticatedRateLimitKey);
const configuredDetectDailyLimit = Number(process.env.ZAYROVIX_DETECT_DAILY_LIMIT);
const detectDailyLimit = process.env.NODE_ENV === 'test' ? 1_000
  : Number.isInteger(configuredDetectDailyLimit) ? Math.max(20, Math.min(2_000, configuredDetectDailyLimit)) : 400;
const zayrovixDetectDailyLimit = rateLimit('zayrovix-detect-daily', detectDailyLimit, 24 * 60 * 60_000, authenticatedRateLimitKey);
// Z Lens : le repérage des produits d'une photo (`/localize`, secours de ML Kit
// sur le téléphone) a lui aussi SON compteur (11/11/2026). Il partageait celui
// des recherches (12 / 10 min, 40 / jour) : chaque photo en consommait deux
// (repérage + recherche), si bien qu'après ~6 photos le repérage tombait en
// 429 — « Sélection automatique indisponible » par intermittence.
// Plafond journalier réglable : ZAYROVIX_LOCALIZE_DAILY_LIMIT.
const zayrovixLocalizeRateLimit = rateLimit('zayrovix-localize', process.env.NODE_ENV === 'test' ? 1_000 : 60, 10 * 60_000, authenticatedRateLimitKey);
const configuredLocalizeDailyLimit = Number(process.env.ZAYROVIX_LOCALIZE_DAILY_LIMIT);
const localizeDailyLimit = process.env.NODE_ENV === 'test' ? 1_000
  : Number.isInteger(configuredLocalizeDailyLimit) ? Math.max(20, Math.min(2_000, configuredLocalizeDailyLimit)) : 300;
const zayrovixLocalizeDailyLimit = rateLimit('zayrovix-localize-daily', localizeDailyLimit, 24 * 60 * 60_000, authenticatedRateLimitKey);
app.use('/api/zayrovix', (req, res, next) => {
  // Reading compact history is free. Costly analyses also have a daily client
  // ceiling so a long rolling 10-minute series cannot create unbounded vendor spend.
  if (req.method === 'GET' && req.path === '/history') return next();
  if (req.method === 'POST' && req.path === '/localize') {
    return zayrovixLocalizeDailyLimit(req, res, () => zayrovixLocalizeRateLimit(req, res, next));
  }
  if (req.method === 'POST' && req.path === '/detect') {
    return zayrovixDetectDailyLimit(req, res, () => zayrovixDetectRateLimit(req, res, next));
  }
  if (costlyZayrovixPaths.has(req.path)) {
    return zayrovixDailyCostLimit(req, res, () => zayrovixRateLimit(req, res, next));
  }
  return zayrovixRateLimit(req, res, next);
});

// Les lectures sociales restent publiques; toutes les mutations partagent une
// limite par IP + session navigateur. Ce middleware doit précéder PublicRouter.
const socialMutationIpRateLimit = rateLimit('social-mutation-ip', process.env.NODE_ENV === 'test' ? 1_000 : 180, 10 * 60_000);
const socialMutationRateLimit = rateLimit(
  'social-mutation',
  process.env.NODE_ENV === 'test' ? 12 : 120,
  10 * 60_000,
  (req) => {
    const rawSession = String(req.headers['x-session-id'] || '').trim();
    const session = /^[A-Za-z0-9._:-]{8,160}$/.test(rawSession)
      ? createHash('sha256').update(rawSession).digest('hex').slice(0, 24)
      : 'no-session';
    return `${req.ip || 'unknown'}:${session}`;
  },
);
app.use('/api/public/social', (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  // First enforce an IP-only ceiling, then the lower session bucket. The
  // caller-controlled x-session-id can no longer multiply the IP allowance.
  return socialMutationIpRateLimit(req, res, () => socialMutationRateLimit(req, res, next));
});

// أصول Capacitor القياسية (التطبيق الأصلي بوضع الحزمة المضمّنة) مسموحة دائمًا مع
// credentials: الواجهة المحلية تستدعي الـ API عبر الجسر الوحيد nativeApiOrigin.
const NATIVE_SHELL_ORIGINS = ['https://localhost', 'capacitor://localhost', 'http://localhost'];
const allowedOrigins = new Set([
  ...NATIVE_SHELL_ORIGINS,
  ...(process.env.CORS_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean),
]);
app.use(cors({
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-session-id', 'x-requested-with', 'x-csrf-token', 'x-zayrovi-native'],
}));
app.use('/api/admin/uploads', express.json({ limit: '15mb' }));
app.use(express.json({
  limit: '10mb',
  verify: (req: any, _res, buf) => { req.rawBody = buf; },
}));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
// Phone target is in the parsed body: enforce this second factor only after parsing,
// while the independent IP ceiling above still runs before the request body is read.
app.use('/api/customer/auth/otp/request', otpRequestTargetRateLimit);
/*
 * Balayage d'un même défi (le corps doit être lu : le défi en vient).
 * Deviner le code d'un défi plus de dix fois en cinq minutes n'est pas une
 * connexion ; le compteur en base coupe de toute façon à cinq essais.
 * Une requête sans défi partage la clé « sans-defi » : on n'échappe pas au
 * plafond en omettant simplement le champ.
 */
app.use('/api/customer/auth/otp/verify', rateLimit('otp-verify-challenge', 10, 5 * 60_000,
  (req) => String(req.body?.challengeId || 'sans-defi').slice(0, 80)));

// Database, Scraper & Vision Engine
// Tests must always be hermetic: never let a local .env DATABASE_PATH hijack the test run.
const databasePath = process.env.NODE_ENV === 'test' ? ':memory:' : (process.env.DATABASE_PATH || undefined);
const db = new ZayroviDatabase(databasePath);
try {
  ensureOpsMetricsSchema({ exec: (sql: string) => db.runSchema(sql) });
  opsMetrics.attachStore(db);
} catch (error: any) { console.warn('[ops-metrics] historique horaire désactivé:', error?.message || 'unknown'); }
// Rôle du processus : `ZAYROVI_BACKGROUND_JOBS=off` = instance web pure (préparation
// multi-instances, voir docs/ZAYROVI_ARCHITECTURE_SCALABLE_AR_2026-11-12.md §6).
const runBackgroundJobs = backgroundJobsEnabled();
if (!runBackgroundJobs) console.log('[jobs] ZAYROVI_BACKGROUND_JOBS=off — tâches planifiées confiées à une autre instance.');
try { pruneCanonicalLensCache(db); } catch (error: any) { console.warn('[Lens cache] startup prune failed:', error?.message || 'unknown'); }
/*
 * Répartiteur de notifications push.
 *
 * Pourquoi une tâche de fond plutôt qu'un envoi dans la requête : une commande
 * confirmée ne doit pas attendre — ni dépendre — d'un appel à Google. On
 * balaie la table toutes les vingt secondes ; toute notification écrite finit
 * par partir, quel que soit le chemin qui l'a écrite.
 *
 * Désactivé silencieusement tant que Firebase n'est pas configuré : un
 * répartiteur qui tourne à vide n'apprend rien à personne.
 */
const pushDispatcher = setInterval(() => {
  if (!runBackgroundJobs || !pushConfigured()) return;
  void dispatchPushNotifications(db).catch((error: any) => {
    console.warn('[Push] dispatch failed:', error?.message || 'unknown');
  });
}, 20_000);
pushDispatcher.unref?.();

// Durable, bounded Purchase Card outbox retry. The receiver's idempotency key
// makes timeout-after-commit and process restarts safe to replay.
const whsOutboxRetryTimer = setInterval(() => {
  if (!runBackgroundJobs || process.env.NODE_ENV === 'test') return;
  void retryDueWarehouseDispatches(db).then((result) => {
    if (result.considered) console.info(`[WHS Outbox] considered=${result.considered} accepted=${result.sent} failed=${result.failed}`);
  }).catch((error: any) => console.warn('[WHS Outbox] retry sweep failed:', error?.message || 'unknown'));
}, 30_000);
whsOutboxRetryTimer.unref?.();

const lensCacheCleanupTimer = setInterval(() => {
  if (!runBackgroundJobs) return;
  try { pruneCanonicalLensCache(db); } catch (error: any) { console.warn('[Lens cache] scheduled prune failed:', error?.message || 'unknown'); }
}, 60 * 60_000);
lensCacheCleanupTimer.unref?.();
// Persistence guardrail: in production a relative DATABASE_PATH usually means the
// SQLite file sits on the ephemeral container filesystem — every deploy/restart
// would then boot a fresh database and orders/CMS content would appear "lost".
if (process.env.NODE_ENV === 'production' && databasePath && !path.isAbsolute(databasePath)) {
  console.warn(`[database] WARNING: DATABASE_PATH=${databasePath} is relative in production. ` +
    'Point it at an ABSOLUTE path on persistent storage (Render: /opt/render/project/src/data/qatafo.sqlite), ' +
    'otherwise the database is lost on restart.');
}
// ERP Core foundation (P1): sequences, employees, audit columns, permission grants,
// event log, notification payload columns. Idempotent, additive only, never drops anything.
const erpCoreBoot = bootstrapErpCore(db);
// AYWEBs (Master Order §42) : fondation additive au démarrage — tables `ayweb_*`
// et clés de numérotation AYW-/AYWITEM-/AYWREQ- dans le moteur erp_sequences.
try {
  ensureAyWebsSchema(db);
} catch (error: any) {
  console.error('[aywebs] schema initialization failed:', error?.message || error);
  console.error('[aywebs] shopping layer unavailable until this is fixed');
}
if (process.env.NODE_ENV !== 'test') {
  console.info(`[erp-core] employés créés=${erpCoreBoot.employeesCreated} grants miroir=${erpCoreBoot.permissionGrantsSeeded} modules=${ERP_MODULES.length}`);
}
// Controlled rollout: explicit memberships only; no legacy role/session migration.
// Default off until this additive schema and scoped entries pass release gates.
mountIndependentSystems(app, db);
const scraper = new SmartLinkScraper();
const visionExtractor = new VisualProductExtractor();

// Static Assets (React Vite build outputs to public/)
const publicDir = path.resolve(process.cwd(), 'public');
app.use('/reset-password', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});
// Keep the historical SPA handling for auth/payment returns, but keep their
// query strings out of indexing, shared caches, and referrer headers.
app.use((req, res, next) => {
  if (['/', '/index.html'].includes(req.path) && isLegacyReturn(req.originalUrl)) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  }
  next();
});
// Use the existing Render service for the approved homepage cutover. The
// standalone site/Admin artifacts remain available for a future ingress split.
const publishHomepage = process.env.ZAYROVI_PUBLIC_SITE === 'landing' ||
  (process.env.ZAYROVI_PUBLIC_SITE !== 'legacy' && process.env.NODE_ENV === 'production' && Boolean(process.env.RENDER));
if (publishHomepage) {
  app.use(publicHomepageRouter(process.env.ZAYROVI_WEB_ORIGIN || process.env.PUBLIC_BASE_URL || 'https://zayrovi.com',
    path.resolve(process.cwd(), 'dist/landing')));
}

// Sitemap : engendré depuis le contrat partagé `shared/publicSeo.ts`, jamais depuis un fichier
// statique recopié à la main (l'ancien `public/sitemap.xml` ne listait qu'une seule URL et
// pouvait diverger sans que rien ne le signale).
app.get('/sitemap.xml', (_req, res) => {
  const urls = sitemapRoutes().map((route) => [
    '  <url>',
    `    <loc>https://zayrovi.com${route.path}</loc>`,
    `    <changefreq>${route.changeFrequency}</changefreq>`,
    `    <priority>${route.priority.toFixed(1)}</priority>`,
    '  </url>',
  ].join('\n')).join('\n');
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
});

// App Links (P6) : النصف الثاني لـ`android.intentFilters` في `apps/mobile/app.json`.
// أندرويد ما يفتحش روابط النطاق في التطبيق كان ما لقاش هذا الملف وبصمة صحيحة فيه.
// إنتاج/Play يجي دائماً من البيئة. نشر `arena/*` يزيد وحده شهادة الـdebug العمومية
// لحزمة `.demo` فقط؛ بهذا الـAPK المنشور يتجرّب من غير ما نخترع بصمة إنتاج أو
// نعطي شهادة debug صلاحية `app.zayrovi.mobile`. خارج العرض، ضبط ناقص ⇒ 404 صريح:
// ملف غالط أسوأ من ملف غايب، لأنه يوهم بالعمل ثم يُرفض بلا إشارة.
app.get('/.well-known/assetlinks.json', (_req, res) => {
  const statement = appLinksForDeployment(process.env);
  if (!statement) {
    /* الرسالة تسمّي المتغيّر الناقص بالاسم. قول «زيد البصمات» والبصمات موجودة
       (الناقص أسماء الحزم) يعطي 404 بلا تفسير — والناس تحسب الروابط مكسورة. */
    const { missingEnv } = appLinksDiagnostics(process.env);
    res.status(404).json({
      error: 'APP_LINK_FINGERPRINT_NOT_CONFIGURED',
      expectedEnv: ANDROID_APP_LINK_ENV,
      missingEnv,
      message: `Variables manquantes ou invalides : ${missingEnv.join(', ')}.`,
    });
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json(statement);
});

// iOS fetches a JSON file without an extension. Do not let the legacy SPA
// claim this path or advertise a synthetic App ID when signing is unconfigured.
app.get(['/.well-known/apple-app-site-association', '/apple-app-site-association'], (req, res) => {
  const statement = appleAppLinksForHost(process.env, req.get('host'));
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Cache-Control', statement ? 'public, max-age=300' : 'no-store');
  if (!statement) return res.status(404).json({ error: 'IOS_APP_LINK_NOT_CONFIGURED' });
  return res.json(statement);
});

app.use(express.static(publicDir, {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-store');
    } else if (path.basename(filePath) === 'identity.css' || filePath.includes(`${path.sep}fonts${path.sep}`)) {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  },
}));

// Uploads static directory — P0: PUBLIC MEDIA ONLY.
// `data/uploads` used to be served whole, which also exposed `<uploads>/invoices/*.pdf`
// (file name = invoice number) and `<uploads>/deposits/*` (customer transfer proofs).
// Public media keeps its exact URL shape; private documents are readable only through
// authorized endpoints (see src/documents/fileAccess.ts).
const uploadsDir = path.resolve(process.cwd(), 'data/uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
const uploadsStatic = express.static(uploadsDir, { maxAge: '7d', immutable: true });
app.use('/uploads', (req, res, next) => {
  const relative = decodeURIComponent(String(req.path || '').replace(/^\/+/, ''));
  // Directory traversal and non-public trees never reach the static handler.
  if (!relative || relative.includes('..') || !isPublicUploadPath(path.join(uploadsDir, relative))) {
    return res.status(403).json({ success: false, code: 'PRIVATE_DOCUMENT_NOT_PUBLIC', error: 'Ce document n’est pas accessible publiquement.' });
  }
  return uploadsStatic(req, res, next);
});

/**
 * MÉDIAS DU CATALOGUE LIVRÉS AVEC LE CODE (`assets/media`, URL `/media/...`).
 *
 * Pourquoi un second dossier : `data/uploads` est ignoré par git (photos
 * téléversées, jamais versionnées) et n'existe pas sur une installation neuve.
 * Les visuels qui DOIVENT être là — le produit de test, ses trois photos — sont
 * donc versionnés et servis ici, sans écriture possible : lecture seule, cache
 * long, aucune remontée de chemin.
 */
const mediaDir = path.resolve(process.cwd(), 'assets/media');
app.use('/media', (req, res, next) => {
  const relative = decodeURIComponent(String(req.path || '').replace(/^\/+/, ''));
  if (!relative || relative.includes('..') || relative.includes('\\') || relative.startsWith('.')) {
    return res.status(403).json({ success: false, code: 'MEDIA_NOT_PUBLIC', error: 'Média introuvable.' });
  }
  res.setHeader('Cache-Control', 'public, max-age=86400');
  return express.static(mediaDir, { maxAge: '1d' })(req, res, next);
});

// API Routes
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
// L'observateur du parcours d'achat est monté AVANT les routeurs : il voit la réponse réelle
// de la caisse, donc il compte chaque refus — celui qu'on a prévu comme celui qu'on ajoutera
// demain sans y penser. C'est la seule mesure de ce fichier qui ne dépend d'aucune liste.
app.use('/api/checkout', observeCheckoutFunnel(db));
/*
 * Capacité & santé de l'infrastructure (audit d'architecture 12/11) — lecture seule.
 * CRM : Modules & environnement → « Capacité du serveur ». Aucune donnée personnelle.
 */
app.get('/api/admin/ops/metrics', requireAdmin(db, 'settings:read'), (_req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({ success: true, data: opsMetrics.snapshot() });
});
/*
 * Supervision externe (Prometheus / Grafana Cloud / Better Stack) : fermée tant que
 * `OPS_METRICS_TOKEN` n'est pas défini, puis jeton porteur obligatoire (comparaison
 * à temps constant). Aucun identifiant, aucune URL : des agrégats seulement.
 */
app.get('/api/ops/metrics', (req, res) => {
  const expected = String(process.env.OPS_METRICS_TOKEN || '').trim();
  const supplied = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const a = Buffer.from(createHash('sha256').update(supplied).digest('hex'));
  const b = Buffer.from(createHash('sha256').update(expected).digest('hex'));
  if (expected.length < 24 || !timingSafeEqual(a, b)) {
    return res.status(404).json({ success: false, code: 'API_NOT_FOUND', error: 'Route API introuvable.' });
  }
  res.setHeader('Cache-Control', 'no-store');
  res.type('text/plain; version=0.0.4').send(opsMetrics.prometheus());
});
app.use('/api/admin', createAdminRouter(db));
app.use('/api/zayrovix', createZayrovixRouter(db, scraper));
app.use('/api/ocerex', createOcerexRouter(db, scraper));
app.use('/api/customer', createCustomerRouter(db));
app.use('/api/assistant', createAssistantRouter(db, scraper));
app.use('/api/voice', createAssistantRouter(db, scraper));
app.use('/api/public', createPublicRouter(db));
app.use('/api/v1/aywebs', createAyWebsRouter(db, scraper));
/*
 * S Base — recherche marchande 1688 via Apify (fournisseur unique depuis le
 * 26/11/2026), volontairement SÉPARÉE d'AYWEBs et de Z Lens. Le moteur de prix est celui de la
 * maison : on lui passe seulement de quoi lire ses règles (aucune écriture, aucune
 * commande créée par S Base).
 */
app.use('/api/sbase', createSbaseRouter({
  getPricingRules: () => db.getPricingRules(),
  /* عقد توفر المتغيّرات: ما تثبته فiche S Base من المصدر يُسجَّل — فيُقبل
     اختيار الزبون (لون/مقاس) عند الإضافة لأن التوفر قرأ فعلاً، لا تساهلاً. */
  recordVariantContract: (productKey, contract, checkedAt) =>
    recordVariantContract(productKey, contract, checkedAt),
  /* حارس الميزانية اليومية (P1-A(a) — D22 v1.1، اعتماد المالك 28/11/2026):
     سجل يومي محفوظ في جدول `settings` القائم (صفر migrations) بنمط
     check-and-reserve — يبقى عبر restart. بلا SBASE_DAILY_BUDGET_USD (أو
     قيمة ≤ 0): لا حارس — السلوك مطابق لما قبل التنفيذ حرفياً. */
  ...(readSbaseBudgetCapUsd(process.env.SBASE_DAILY_BUDGET_USD) !== null
    ? { checkBudget: createSbaseBudgetGuard(db, { capUsd: readSbaseBudgetCapUsd(process.env.SBASE_DAILY_BUDGET_USD) as number }) }
    : {}),
}));
app.use('/api', createApiRouter(db, scraper, visionExtractor));

app.use('/api/zsourcing', createZSourcingRouter(db));
// بوابة أحداث WHS الواردة (WP06) — توقيع HMAC عبر rawBody الملتقط في المحلل العام.
app.use('/api/v1/integrations/whs', createWhsInboundRouter(db));
/* المرحلة 9 من أمر Z Sourcing: أدوات MCP لCLEAN فوق خدماتنا — JSON-RPC 2.0
   على /api/zsourcing/mcp، والمفتاح يبقى على الخادم، والمزوّد قابل للتبديل. */
app.use('/api/zsourcing/mcp', createZsourcingMcpRouter());

/*
 * Diagnostic passerelle carte — LECTURE SEULE, SANS SECRET.
 *
 * Une clé Stripe manquante ne casse rien bruyamment : le bouton « carte » se
 * grise et la commande part en virement. Ce point d'entrée dit donc exactement
 * quelle variable manque et quelle URL enregistrer dans le Dashboard Stripe.
 * Aucun appel sortant, aucune clé renvoyée (même tronquée).
 */
app.get('/api/payments/gateway-status', (_req, res) => {
  res.json({ success: true, data: stripeDiagnostics() });
});

// Liveness: le processus HTTP répond. Readiness: SQLite est réellement lisible;
// les fournisseurs externes restent des capacités optionnelles clairement signalées.
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'ZAYROVI Universal Shopping & Vision Platform',
    version: '3.10.4',
    framework: 'React 19 + Vite + TypeScript + Express',
  });
});
// Liveness: le processus HTTP répond. Readiness: SQLite est réellement lisible;
// les fournisseurs externes restent des capacités optionnelles clairement signalées.
app.get('/api/ready', (_req, res) => {
  try {
    db.get('SELECT 1 AS ready');
    const arrivalMultistoreMigration = db.arrivalMultistoreMigrationReadiness();
    if (!arrivalMultistoreMigration.ready) throw new Error('Arrival multi-store migration is incomplete.');
    // Empreinte de déploiement (04/10/2026) : permet de vérifier depuis un
    // téléphone QUEL code tourne réellement en production (déployé périmé ?).
    // `deploymentIdentity` lit les variables Render RÉELLES (`RENDER_GIT_COMMIT`,
    // `RENDER_GIT_BRANCH`) : l'ancien nom `RENDER_GIT_COMMIT_SHA` n'existe pas
    // chez Render, d'où un `local` permanent qui rendait la question — « quelle
    // branche tourne ? » — impossible à trancher de l'extérieur.
    const deployment = deploymentIdentity();
    res.json({
      status: 'ready',
      database: 'ok',
      version: process.env.npm_package_version || 'unknown',
      commit: deployment.commit,
      branch: deployment.branch,
    });
  } catch (error: any) {
    console.error(`[ready] request=${( _req as any).requestId || 'unknown'}`, error?.message || 'dependency unavailable');
    res.status(503).json({ status: 'not_ready', database: 'error', code: 'SERVICE_NOT_READY', requestId: ( _req as any).requestId || null });
  }
});

// Les erreurs du parseur JSON arrivent avant les routers et doivent elles aussi
// respecter le contrat JSON de l'API.
app.use((error: any, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(error);
  if (!req.path.startsWith('/api')) return next(error);
  const tooLarge = error?.type === 'entity.too.large' || error?.status === 413;
  const invalidJson = error instanceof SyntaxError && Number((error as any)?.status) === 400;
  const status = tooLarge ? 413 : invalidJson ? 400 : Number(error?.status) || 500;
  if (status >= 500) {
    console.error(JSON.stringify({ level: 'error', requestId: (req as any).requestId, method: req.method, path: req.originalUrl, error: String(error?.message || error) }));
  }
  res.status(status).json({
    success: false,
    code: tooLarge ? 'PAYLOAD_TOO_LARGE' : invalidJson ? 'INVALID_JSON' : 'INTERNAL_ERROR',
    error: tooLarge ? 'Requête trop volumineuse.' : invalidJson ? 'Corps JSON invalide.' : 'Erreur interne du service.',
  });
});

// Une API inconnue doit rester une 404 JSON et ne jamais tomber sur index.html.
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, code: 'API_NOT_FOUND', error: `Route API introuvable: ${req.method} ${req.originalUrl}` });
});

/*
 * Repli SPA — mais plus de faux « 200 » pour une page qui n'existe pas.
 *
 * Une adresse de PAGE (sans extension, hors médias) qui n'est pas au contrat
 * `shared/publicSeo.ts` n'existe pas : le serveur répond 404 ET renvoie l'application, pour
 * que le visiteur voie une page « introuvable » honnête au lieu d'une accueil trompeuse.
 * Les requêtes de type fichier (médias absents, `/uploads/...`) gardent leur comportement
 * historique, documenté par les tests de la politique d'uploads : ce sont des ressources,
 * pas des pages, et le 404 du garde-fou documentaire ne doit pas changer leur absence.
 */
const looksLikeAssetRequest = (pathname: string): boolean =>
  pathname.startsWith('/uploads/') || path.extname(pathname) !== '';

// Share fallback only; the native route and its existing home entry remain unchanged.
app.get('/publications', (req, res) => {
  const html = publicationShareHtml(db, String(req.query.post || ''));
  res.setHeader('Cache-Control', 'no-store');
  if (!html) { res.status(404).type('html').send('<!doctype html><html lang="fr"><title>Publication introuvable</title><h1>Publication introuvable</h1><a href="/">Accueil ZAYROVI</a></html>'); return; }
  res.type('html').send(html);
});

app.get('*', (req, res) => {
  const indexPath = path.join(publicDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    res.status(404).send('ZAYROVI Frontend build not found.');
    return;
  }
  const pathname = req.path.replace(/\/+$/, '') || '/';
  const knownPage = isKnownPagePath(pathname) || KNOWN_PAGE_PATHS.includes(pathname);
  const missingPage = !knownPage && !looksLikeAssetRequest(pathname);
  res.setHeader('Cache-Control', 'no-store');
  if (missingPage) {
    res.status(404);
    res.setHeader('X-Robots-Tag', 'noindex, follow');
  }
  res.sendFile(indexPath);
});

// Nettoyage périodique : sessions clients expirées + défis OTP consommés/périmés.
const housekeeping = setInterval(() => {
  if (!runBackgroundJobs) return;
  try {
    const now = new Date().toISOString();
    db.run(`DELETE FROM customer_sessions WHERE expires_at <= ?`, now);
    db.run(`DELETE FROM customer_otp_challenges WHERE expires_at <= ?`, now);
  } catch (error: any) { console.warn('[housekeeping]', error?.message || 'failed'); }
}, 3600_000);
housekeeping.unref?.();

// Sauvegarde SQLite périodique dans le même processus Render afin d'accéder au
// disque persistant. Le script peut ensuite pousser la copie vers S3/R2/B2.
const backupIntervalHours = Math.max(0, Math.min(168, Number(process.env.BACKUP_INTERVAL_HOURS || 0)));
const backupIntervalMs = backupIntervalHours * 60 * 60 * 1000;
let backupTimer: NodeJS.Timeout | null = null;
let backupRunning = false;
function runBackupIfDue() {
  if (!backupIntervalMs || backupRunning || process.env.NODE_ENV === 'test') return;
  const backupDir = path.resolve(process.cwd(), process.env.BACKUP_DIR || 'data/backups');
  const newest = fs.existsSync(backupDir)
    ? fs.readdirSync(backupDir).filter((name) => /^zayrovi-.*\.sqlite$/.test(name))
      .map((name) => fs.statSync(path.join(backupDir, name)).mtimeMs).reduce((max, value) => Math.max(max, value), 0)
    : 0;
  if (newest && Date.now() - newest < backupIntervalMs) return;
  backupRunning = true;
  const child = spawn(process.execPath, [path.resolve(process.cwd(), 'scripts/backup-sqlite.mjs')], {
    cwd: process.cwd(), env: process.env, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (chunk) => { output = `${output}${String(chunk)}`.slice(-4000); });
  child.stderr.on('data', (chunk) => { output = `${output}${String(chunk)}`.slice(-4000); });
  child.once('error', (error) => { console.error('[backup] تعذر تشغيل النسخ المجدول:', error.message); });
  child.once('close', (code) => {
    backupRunning = false;
    if (code === 0) console.info(`[backup] اكتملت النسخة المجدولة: ${output.trim()}`);
    else console.error(`[backup] فشلت النسخة المجدولة (exit=${code}): ${output.trim()}`);
  });
}
if (runBackgroundJobs && backupIntervalMs && process.env.NODE_ENV !== 'test') {
  const initial = setTimeout(runBackupIfDue, 60_000);
  initial.unref?.();
  backupTimer = setInterval(runBackupIfDue, Math.min(backupIntervalMs, 60 * 60 * 1000));
  backupTimer.unref?.();
}

// Durable welcome/reset mail: retries survive process restarts. Never run delivery in tests.
const customerMailTimer = runBackgroundJobs && process.env.NODE_ENV !== 'test'
  ? setInterval(() => { void processCustomerAuthMail(db).catch(() => console.warn('[Customer Auth Mail] Worker unavailable')); }, 15_000)
  : null;
customerMailTimer?.unref();

// Taux de change LIVE (audit pricing 23/09/2026) : aligne pricing_config sur le
// marché (ExchangeRate-API par défaut), version++ et re-tarification inclus.
// Jamais en test ; se suspend quand un admin saisit un taux manuellement.
if (runBackgroundJobs && process.env.NODE_ENV !== 'test') {
  startFxRatesScheduler(db);
  startPriceWatchScheduler(db, scraper);
}

// Start Server
let httpServer: Server | null = null;
let shutdownStarted = false;

function shutdown(exitCode: number, reason: string) {
  if (shutdownStarted) return;
  shutdownStarted = true;
  console.error(`[shutdown] ${reason} — fermeture propre…`);
  clearInterval(housekeeping);
  if (customerMailTimer) clearInterval(customerMailTimer);
  clearInterval(rateSweeper);
  opsMetrics.stop();
  if (backupTimer) clearInterval(backupTimer);
  const finish = () => {
    try { db.close(); } catch { /* already closed */ }
    process.exit(exitCode);
  };
  const force = setTimeout(finish, 5_000);
  force.unref?.();
  if (httpServer) httpServer.close(() => { clearTimeout(force); finish(); });
  else finish();
}

if (process.env.NODE_ENV !== 'test') {
  httpServer = app.listen(Number(PORT), '0.0.0.0', () => {
    console.log('====================================================');
    console.log('🚀 ZAYROVI React + Vite Platform running');
    console.log(`📍 Web Application: http://0.0.0.0:${PORT}/`);
    console.log('====================================================');
    // Palettes Hero antérieures à la version 2 : recalcul en arrière-plan, une fois.
    refreshStaleHeroPalettes(db)
      .then((count) => { if (count) console.log(`[hero] palettes recalculées : ${count}`); })
      .catch((error) => console.error('[hero] recalcul des palettes échoué:', error instanceof Error ? error.message : error));
  });
  applyHttpTimeouts(httpServer); // keep-alive > délai du proxy : pas de 502 intermittents (src/services/httpTimeouts.ts)
  process.once('SIGTERM', () => shutdown(0, 'SIGTERM reçu'));
  process.once('SIGINT', () => shutdown(0, 'SIGINT reçu'));
  process.once('unhandledRejection', (reason) => {
    const detail = reason instanceof Error ? reason.stack || reason.message : String(reason);
    console.error('[unhandledRejection]', detail);
    shutdown(1, 'promesse non gérée');
  });
  process.once('uncaughtException', (error) => {
    console.error('[uncaughtException]', error.stack || error.message);
    shutdown(1, 'exception non gérée');
  });
}

export { app, db, scraper, visionExtractor };

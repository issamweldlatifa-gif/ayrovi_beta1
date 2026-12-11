import { syncStoryAlerts } from '../services/storyAlerts';
import { availableProductParams, availableProductSql } from '../catalogue/contentProducts';
import { createHmac, createSign, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { nextSequenceNumber } from '../erp-core/sequences';
import { customerParcelsView } from '../commerce-cycle/customerView';
import { SERVICE_REQUEST_KINDS } from '../commerce-cycle/types';
import { createAndDispatchSourcingCard } from '../commerce-cycle/autoProcurement';
import { ensureFulfillmentGroupsSchema, listFulfillmentGroups } from '../commerce-cycle/fulfillmentGroups';

/** هوية الحريف المرجعية (customers.id) من حساب الجلسة — قناة واحدة معتمدة (WP02). */
function referenceCustomerIdForAccount(db: QatafoDatabase, accountId: string): string | null {
  const row = db.get<{ id: string }>(`SELECT c.id FROM customers c
    JOIN customer_accounts a ON (a.phone = c.phone OR (a.phone != '' AND c.normalized_phone != '' AND a.phone = c.normalized_phone))
    WHERE a.id=? LIMIT 1`, accountId);
  return row?.id ?? null;
}
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import { Request, Router } from 'express';
import { QatafoDatabase } from '../db/database';
import { invoiceAbsolutePath, depositWriteDir, proofRoots, invoiceRoots } from '../services/invoice';
import { servePrivateDocument } from '../documents/fileAccess';
import { mailerReady, sendMail } from '../services/mailer';
import { createAccountSettingsRouter } from './accountSettings';
import { createAccountSecurityRouter } from './accountSecurity';
import { burnPasswordCheck, hashPassword, verifyPassword } from './passwords';
import { enqueueWelcomeMail, passwordRecoveryReady } from './accountMail';
import { createPasswordRecoveryRouter, customerAuthRateAllowed, customerAuthRateCount, customerAuthRateReset } from './passwordRecovery';
import { cardGatewayAvailable, initiateStripeCardPayment, verifyStripeCardPayment, verifyStripeWebhookSignature } from '../services/paymentGateway';
import { normalizeTunisianPhone } from './phone';
import {
  cleanupCustomerAuth,
  clearCustomerCookie,
  createCustomerSession,
  customerAuthReady,
  customerFromRequest,
  destroyCustomerSession,
  hashToken,
  keyedHash,
  requireCustomer,
  requireCustomerAuthSecret,
  optionalCustomer,
  resolveCustomer,
  rotateCustomerCsrf,
  safeEqualHash,
  setCustomerCookie,
} from './auth';
import { attachDevicesToAccount, registerPushDevice, revokePushDevice } from '../services/pushDispatch';
import { pushConfigured } from '../services/push';
import { sessionExchangeFields } from './sessionExchange';
import {
  EMAIL_CODE_MAX_ATTEMPTS, EMAIL_CODE_PER_ADDRESS_MAX, EMAIL_CODE_PER_IP_MAX, EMAIL_CODE_TTL_MS, EMAIL_CODE_WINDOW_MS,
  displayNameFromEmail, emailCodeHtml, emailCodeSubject, maskEmail,
} from './emailCode';
import { deliverOtp, otpProviderName, phoneOtpAvailable, verifyProviderOtp } from './otp';

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_PHONE_WINDOW_MS = 15 * 60 * 1000;
const OTP_IP_WINDOW_MS = 15 * 60 * 1000;
const GOOGLE_OAUTH_COOKIE = 'zayrovi_customer_oauth';
const APPLE_OAUTH_COOKIE = 'zayrovi_customer_apple_oauth';
const FACEBOOK_OAUTH_COOKIE = 'zayrovi_customer_facebook_oauth';

function requestCookie(req: Request, name: string): string {
  const header = req.headers.cookie;
  if (!header) return '';
  for (const item of header.split(';')) {
    const [key, ...value] = item.trim().split('=');
    if (key !== name) continue;
    try {
      return decodeURIComponent(value.join('='));
    } catch {
      return '';
    }
  }
  return '';
}

function oauthCookie(name: string, routePath: string, value: string, maxAgeSeconds: number): string {
  const secure = process.env.NODE_ENV === 'production' || process.env.RENDER ? '; Secure' : '';
  return `${name}=${encodeURIComponent(value)}; Path=${routePath}; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

function googleOauthCookie(value: string, maxAgeSeconds: number): string {
  return oauthCookie(GOOGLE_OAUTH_COOKIE, '/api/customer/auth/google', value, maxAgeSeconds);
}

function appleOauthCookie(value: string, maxAgeSeconds: number): string {
  return oauthCookie(APPLE_OAUTH_COOKIE, '/api/customer/auth/apple', value, maxAgeSeconds);
}

function facebookOauthCookie(value: string, maxAgeSeconds: number): string {
  return oauthCookie(FACEBOOK_OAUTH_COOKIE, '/api/customer/auth/facebook', value, maxAgeSeconds);
}

export { normalizeTunisianPhone } from './phone';

function validCartSession(value: unknown): string {
  const session = String(value || '').trim();
  return /^[a-zA-Z0-9_-]{8,128}$/.test(session) ? session : '';
}

function validReturnTo(value: unknown): string {
  const path = String(value || '/').trim();
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return '/';
  return path.slice(0, 500);
}

function oauthBaseUrl(): string {
  return String(process.env.PUBLIC_BASE_URL || process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/$/, '');
}

/**
 * Remise de session à l'APPLICATION NATIVE (04/10/2026) — pourquoi elle existe.
 *
 * Symptôme signalé : « connexion Google ⇒ erreur 404 dans l'application ».
 * Cause réelle : dans l'APK, l'interface est servie depuis `https://localhost`
 * (paquet Capacitor embarqué). Le bouton Google était un lien RELATIF
 * (`/api/customer/auth/google/start`). Or le pont `nativeApiOrigin` ne réécrit
 * que `fetch`/XHR : une NAVIGATION reste sur l'origine de la coque, où aucun
 * serveur n'écoute → 404. Deux obstacles suivaient immédiatement :
 *   • Google REFUSE les WebView embarquées (`disallowed_useragent`) ;
 *   • le cookie de session posé sur l'origine de l'API n'atteindrait jamais
 *     `https://localhost` (origines différentes).
 *
 * Donc : l'application ouvre le flux dans le NAVIGATEUR SYSTÈME avec un code de
 * remise à usage unique qu'elle a générée, puis réclame son jeton. On conserve
 * le HACHAGE du code, le jeton est remis UNE fois et la ligne est détruite.
 */
const NATIVE_HANDOFF_TTL_MS = 10 * 60 * 1000;

/** Hachage du code transmis par l'app ; chaîne vide pour tout flux web. */
function hashOptionalHandoff(value: unknown): string {
  const handoff = validNativeHandoff(value);
  return handoff ? hashToken(handoff) : '';
}

function validNativeHandoff(value: unknown): string {
  const handoff = String(value || '').trim();
  return /^[A-Za-z0-9_-]{32,128}$/.test(handoff) ? handoff : '';
}

function storeNativeHandoff(
  db: QatafoDatabase,
  handoffId: string,
  accountId: string,
  session: { token: string; csrfToken: string; expiresAt: string },
): void {
  const now = new Date();
  db.run('DELETE FROM customer_native_handoffs WHERE id=? OR expires_at<=?', handoffId, now.toISOString());
  db.run(`INSERT INTO customer_native_handoffs (id,account_id,session_token,csrf_token,session_expires_at,expires_at,created_at)
    VALUES (?,?,?,?,?,?,?)`, handoffId, accountId, session.token, session.csrfToken, session.expiresAt,
  new Date(now.getTime() + NATIVE_HANDOFF_TTL_MS).toISOString(), now.toISOString());
}

function googleConfig() {
  const clientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.GOOGLE_CLIENT_SECRET || '').trim();
  const baseUrl = oauthBaseUrl();
  const callbackUrl = String(process.env.GOOGLE_CALLBACK_URL || (baseUrl ? `${baseUrl}/api/customer/auth/google/callback` : '')).trim();
  return { clientId, clientSecret, callbackUrl, ready: Boolean(clientId && clientSecret && callbackUrl.startsWith('https://')) };
}

function facebookConfig() {
  const appId = String(process.env.FACEBOOK_APP_ID || '').trim();
  const appSecret = String(process.env.FACEBOOK_APP_SECRET || '').trim();
  const baseUrl = oauthBaseUrl();
  const callbackUrl = String(process.env.FACEBOOK_CALLBACK_URL || (baseUrl ? `${baseUrl}/api/customer/auth/facebook/callback` : '')).trim();
  const configuredVersion = String(process.env.FACEBOOK_GRAPH_VERSION || 'v26.0').trim();
  const graphVersion = /^v\d{1,2}\.\d{1,2}$/.test(configuredVersion) ? configuredVersion : 'v26.0';
  return { appId, appSecret, callbackUrl, graphVersion, ready: Boolean(appId && appSecret && callbackUrl.startsWith('https://')) };
}

export function googleOAuthAvailable(): boolean {
  return googleConfig().ready;
}

export function facebookOAuthAvailable(): boolean {
  return facebookConfig().ready;
}

/** Apple Sign in — requiert des clés Apple Developer (Services ID + clé ES256). */
function appleConfig() {
  const clientId = String(process.env.APPLE_CLIENT_ID || '').trim();
  const teamId = String(process.env.APPLE_TEAM_ID || '').trim();
  const keyId = String(process.env.APPLE_KEY_ID || '').trim();
  const privateKey = String(process.env.APPLE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  const baseUrl = String(process.env.PUBLIC_BASE_URL || '').trim();
  const callbackUrl = String(process.env.APPLE_CALLBACK_URL || (baseUrl ? `${baseUrl}/api/customer/auth/apple/callback` : '')).trim();
  return { clientId, teamId, keyId, privateKey, callbackUrl, ready: Boolean(clientId && teamId && keyId && privateKey && callbackUrl) };
}

export function appleOAuthAvailable(): boolean {
  return appleConfig().ready;
}

/** Client-secret JWT ES256 exigé par le point d'échange de jetons Apple. */
function appleClientSecretJwt(apple: ReturnType<typeof appleConfig>): string {
  const header = { alg: 'ES256', kid: apple.keyId };
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = { iss: apple.teamId, iat: nowSec, exp: nowSec + 30 * 60, aud: 'https://appleid.apple.com', sub: apple.clientId };
  const b64url = (input: string | Buffer) => Buffer.from(input).toString('base64url');
  const signingInput = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const signer = createSign('SHA256');
  signer.update(signingInput);
  // JWT ES256 attend la signature brute r||s (64 octets), pas l'enveloppe DER de Node.
  const der = signer.sign(apple.privateKey);
  let offset = 2;
  if (der[1] & 0x80) offset += der[1] & 0x7f;
  const readInteger = (): Buffer => {
    const length = der[offset + 1];
    const start = offset + 2;
    offset = start + length;
    let value = der.slice(start, start + length);
    let i = 0;
    while (i < value.length - 1 && value[i] === 0) i++;
    value = value.slice(i);
    return Buffer.concat([Buffer.alloc(32 - value.length), value]);
  };
  const rawSignature = Buffer.concat([readInteger(), readInteger()]);
  return `${signingInput}.${rawSignature.toString('base64url')}`;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

function normalizedEmail(value: any): string {
  return String(value || '').trim().toLowerCase().slice(0, 180);
}

/** Limiteur mémoire simple : 5 échecs de connexion e-mail par IP sur 15 minutes. */
const emailLoginFailures = new Map<string, number[]>();
const EMAIL_LOGIN_WINDOW_MS = 15 * 60 * 1000;
const EMAIL_LOGIN_MAX_FAILURES = 5;
/** Échecs tolérés par ADRESSE sur 15 minutes, toutes IP confondues. */
const EMAIL_LOGIN_MAX_ACCOUNT_FAILURES = 10;

function emailLoginAllowed(ip: string): boolean {
  const since = Date.now() - EMAIL_LOGIN_WINDOW_MS;
  const failures = (emailLoginFailures.get(ip) || []).filter((stamp) => stamp > since);
  emailLoginFailures.set(ip, failures);
  return failures.length < EMAIL_LOGIN_MAX_FAILURES;
}

function registerEmailFailure(ip: string): void {
  const failures = emailLoginFailures.get(ip) || [];
  failures.push(Date.now());
  emailLoginFailures.set(ip, failures);
}

function publicAccount(row: any) {
  return {
    id: row.id || row.account_id,
    displayName: String(row.display_name || row.displayName || ''),
    email: row.email || null,
    phone: row.phone || null,
    avatarUrl: String(row.avatar_url || row.avatarUrl || ''),
    emailVerified: Boolean(row.email_verified_at ?? row.emailVerified),
    phoneVerified: Boolean(row.phone_verified_at ?? row.phoneVerified),
    status: row.status,
    locale: String(row.locale || 'fr-TN'),
    marketingOptIn: Boolean(row.marketing_opt_in ?? row.marketingOptIn),
  };
}

function accountRow(db: QatafoDatabase, accountId: string) {
  return db.get<any>('SELECT * FROM customer_accounts WHERE id=?', accountId);
}

/**
 * Refuse d'ouvrir une session sur un compte bloqué. `resolveCustomer` ignore
 * déjà ces sessions, mais les fournisseurs (Google, Facebook, Apple)
 * annonçaient « connexion réussie » puis la session mourait au premier appel :
 * on refuse franchement, avant d'émettre quoi que ce soit.
 */
function assertActiveAccount(db: QatafoDatabase, accountId: string): void {
  const row = accountRow(db, accountId);
  if (!row || row.status !== 'ACTIVE') throw new Error('ACCOUNT_BLOCKED');
}

function notification(db: QatafoDatabase, accountId: string, type: string, title: string, message: string, actionUrl = '') {
  db.run(`INSERT INTO customer_notifications (id,account_id,type,title,message,action_url,created_at)
    VALUES (?,?,?,?,?,?,?)`, `notification_${randomUUID()}`, accountId, type, title, message, actionUrl, new Date().toISOString());
}

function mergeAccounts(db: QatafoDatabase, sourceId: string, targetId: string): string {
  if (sourceId === targetId) return targetId;
  return db.transaction(() => {
    const source = accountRow(db, sourceId);
    const target = accountRow(db, targetId);
    if (!source || !target) throw new Error('ACCOUNT_MERGE_FAILED');
    // Un compte bloqué ne se fond JAMAIS dans un autre (ni l'inverse) : sinon il
    // suffirait d'ouvrir un compte neuf puis d'y rattacher le numéro, l'identité
    // Google ou Facebook du compte bloqué pour récupérer commandes et accès.
    if (source.status !== 'ACTIVE' || target.status !== 'ACTIVE') throw new Error('ACCOUNT_BLOCKED');
    if (source.phone && target.phone && source.phone !== target.phone) throw new Error('ACCOUNT_PHONE_CONFLICT');
    const now = new Date().toISOString();
    const email = target.email || source.email || null;
    const emailVerifiedAt = target.email
      ? (target.email === source.email ? (target.email_verified_at || source.email_verified_at) : target.email_verified_at)
      : source.email_verified_at;
    const phone = target.phone || source.phone || null;
    const phoneVerifiedAt = target.phone
      ? (target.phone === source.phone ? (target.phone_verified_at || source.phone_verified_at) : target.phone_verified_at)
      : source.phone_verified_at;
    // Release unique account values before copying them to the surviving account.
    db.run('UPDATE customer_accounts SET email=NULL,phone=NULL,updated_at=? WHERE id=?', now, sourceId);
    db.run(`UPDATE customer_accounts SET
      display_name=CASE WHEN display_name='' OR display_name='Client ZAYROVI' THEN ? ELSE display_name END,
      email=?,phone=?,avatar_url=CASE WHEN avatar_url='' THEN ? ELSE avatar_url END,
      email_verified_at=?,phone_verified_at=?,marketing_opt_in=CASE WHEN marketing_opt_in=1 OR ?=1 THEN 1 ELSE 0 END,
      updated_at=? WHERE id=?`, source.display_name, email, phone, source.avatar_url,
    emailVerifiedAt, phoneVerifiedAt, source.marketing_opt_in, now, targetId);
    db.run('UPDATE OR IGNORE customer_auth_identities SET account_id=? WHERE account_id=?', targetId, sourceId);
    db.run('DELETE FROM customer_auth_identities WHERE account_id=?', sourceId);
    db.run('UPDATE customer_sessions SET account_id=? WHERE account_id=?', targetId, sourceId);
    db.run('UPDATE customer_oauth_states SET account_id=? WHERE account_id=?', targetId, sourceId);
    db.run('UPDATE orders SET account_id=? WHERE account_id=?', targetId, sourceId);
    for (const item of db.all<any>('SELECT * FROM cart_items WHERE account_id=? ORDER BY created_at', sourceId)) {
      const existing = item.external_id
        ? db.get<any>(`SELECT * FROM cart_items WHERE account_id=? AND store=? AND external_id=? AND source_url=?
            AND IFNULL(variant,'')=IFNULL(?,'') AND requested_size=? AND requested_color=? AND customer_note=?`,
          targetId, item.store, item.external_id, item.source_url, item.variant || '', item.requested_size || '', item.requested_color || '', item.customer_note || '')
        : db.get<any>(`SELECT * FROM cart_items WHERE account_id=? AND store=? AND source_url=? AND title=?
            AND IFNULL(variant,'')=IFNULL(?,'') AND requested_size=? AND requested_color=? AND customer_note=?`,
          targetId, item.store, item.source_url, item.title, item.variant || '', item.requested_size || '', item.requested_color || '', item.customer_note || '');
      if (existing) {
        db.run('UPDATE cart_items SET quantity=?,updated_at=? WHERE id=?', Math.min(99, Number(existing.quantity) + Number(item.quantity)), now, existing.id);
        db.run('DELETE FROM cart_items WHERE id=?', item.id);
      } else db.run('UPDATE cart_items SET account_id=?,updated_at=? WHERE id=?', targetId, now, item.id);
    }
    const preferredAddress = db.get<any>('SELECT id FROM customer_addresses WHERE account_id=? AND is_default=1 ORDER BY created_at DESC LIMIT 1', targetId)
      || db.get<any>('SELECT id FROM customer_addresses WHERE account_id=? AND is_default=1 ORDER BY created_at DESC LIMIT 1', sourceId)
      || db.get<any>('SELECT id FROM customer_addresses WHERE account_id IN (?,?) ORDER BY created_at DESC LIMIT 1', targetId, sourceId);
    db.run('UPDATE customer_addresses SET account_id=?,is_default=0,updated_at=? WHERE account_id=?', targetId, now, sourceId);
    if (preferredAddress) db.run('UPDATE customer_addresses SET is_default=CASE WHEN id=? THEN 1 ELSE 0 END,updated_at=? WHERE account_id=?', preferredAddress.id, now, targetId);
    for (const favorite of db.all<any>('SELECT * FROM customer_favorites WHERE account_id=?', sourceId)) {
      db.run(`INSERT OR IGNORE INTO customer_favorites
        (id,account_id,product_id,source_url,title,image_url,price_tnd,created_at) VALUES (?,?,?,?,?,?,?,?)`,
      favorite.id, targetId, favorite.product_id, favorite.source_url, favorite.title, favorite.image_url, favorite.price_tnd, favorite.created_at);
    }
    db.run('DELETE FROM customer_favorites WHERE account_id=?', sourceId);
    db.run('UPDATE customer_notifications SET account_id=? WHERE account_id=?', targetId, sourceId);
    if (db.get<any>("SELECT 1 FROM sqlite_master WHERE type='table' AND name='zayrovix_search_history'")) {
      db.run('UPDATE zayrovix_search_history SET account_id=? WHERE account_id=?', targetId, sourceId);
    }
    if (db.get<any>("SELECT 1 FROM sqlite_master WHERE type='table' AND name='assistant_feedback'")) {
      db.run('UPDATE assistant_feedback SET account_id=? WHERE account_id=?', targetId, sourceId);
    }
    if (db.get<any>("SELECT 1 FROM sqlite_master WHERE type='table' AND name='assistant_support_tickets'")) {
      db.run('UPDATE assistant_support_tickets SET account_id=? WHERE account_id=?', targetId, sourceId);
    }
    db.run('DELETE FROM customer_accounts WHERE id=?', sourceId);
    return targetId;
  });
}

function linkHistoricalOrders(db: QatafoDatabase, accountId: string, verifiedPhone: string): number {
  return db.transaction(() => {
    let linked = 0;
    for (const order of db.all<any>('SELECT id,phone FROM orders WHERE account_id IS NULL')) {
      if (normalizeTunisianPhone(order.phone) === verifiedPhone) {
        linked += db.run('UPDATE orders SET account_id=? WHERE id=? AND account_id IS NULL', accountId, order.id).changes;
      }
    }
    if (!linked) return 0;
    const latest = db.get<any>(`SELECT o.*,COALESCE(NULLIF(o.recipient_name,''),c.name) customer_name FROM orders o
      JOIN customers c ON c.id=o.customer_id WHERE o.account_id=? ORDER BY o.created_at DESC LIMIT 1`, accountId);
    const current = accountRow(db, accountId);
    const now = new Date().toISOString();
    if (latest && current && (!current.display_name || current.display_name === 'Client ZAYROVI')) {
      db.run('UPDATE customer_accounts SET display_name=?,updated_at=? WHERE id=?', latest.customer_name || 'Client ZAYROVI', now, accountId);
    }
    const count = db.get<any>('SELECT COUNT(*) count FROM customer_addresses WHERE account_id=?', accountId)?.count || 0;
    if (!count && latest?.address && latest?.governorate) {
      db.run(`INSERT INTO customer_addresses
        (id,account_id,label,recipient_name,phone,governorate,city,postal_code,address_line,delivery_notes,is_default,created_at,updated_at)
        VALUES (?,?, 'Adresse précédente',?,?,?,?, '',?, '',1,?,?)`,
      `address_${randomUUID()}`, accountId, latest.customer_name || 'Client ZAYROVI', verifiedPhone,
      latest.governorate, latest.governorate, latest.address, now, now);
    }
    notification(db, accountId, 'ACCOUNT', 'Historique retrouvé', `${linked} commande${linked > 1 ? 's ont' : ' a'} été rattachée${linked > 1 ? 's' : ''} à votre compte.`, '/compte/commandes');
    return linked;
  });
}

function ensurePhoneIdentity(db: QatafoDatabase, accountId: string, phone: string) {
  db.run(`INSERT OR IGNORE INTO customer_auth_identities (id,account_id,provider,provider_subject,created_at)
    VALUES (?,?,'PHONE',?,?)`, `identity_${randomUUID()}`, accountId, phone, new Date().toISOString());
}

function completePhoneVerification(db: QatafoDatabase, req: Request, phone: string) {
  const current = resolveCustomer(db, req);
  const byPhone = db.get<any>('SELECT * FROM customer_accounts WHERE phone=?', phone);
  if (current?.phone && current.phone !== phone) throw new Error('PHONE_CHANGE_NOT_SUPPORTED');
  // Audit auth 11/11/2026 : la vérification SMS remettait `status='ACTIVE'` sans
  // condition — un compte bloqué par l'administration se débloquait tout seul en
  // redemandant un code. Le blocage est une décision du back-office, pas un état
  // qu'un SMS peut lever.
  if (byPhone && byPhone.status !== 'ACTIVE') throw new Error('ACCOUNT_BLOCKED');
  let accountId: string;
  let created = false;
  if (current && byPhone && current.id !== byPhone.id) accountId = mergeAccounts(db, current.id, byPhone.id);
  else if (current) accountId = current.id;
  else if (byPhone) accountId = byPhone.id;
  else {
    accountId = `account_${randomUUID()}`;
    const now = new Date().toISOString();
    db.run(`INSERT INTO customer_accounts
      (id,display_name,phone,phone_verified_at,status,created_at,updated_at)
      VALUES (?,'Client ZAYROVI',?,?,'ACTIVE',?,?)`, accountId, phone, now, now, now);
    created = true;
  }
  const now = new Date().toISOString();
  db.run('UPDATE customer_accounts SET phone=?,phone_verified_at=?,last_login_at=?,updated_at=? WHERE id=?', phone, now, now, now, accountId);
  ensurePhoneIdentity(db, accountId, phone);
  const linked = linkHistoricalOrders(db, accountId, phone);
  if (created && !linked) notification(db, accountId, 'ACCOUNT', 'Bienvenue chez ZAYROVI', 'Votre compte est actif. Votre panier et vos commandes sont maintenant accessibles sur tous vos appareils.', '/compte');
  return { accountId, linked };
}

function validateAddress(body: any) {
  const address = {
    label: String(body?.label || 'Maison').trim().slice(0, 40),
    recipientName: String(body?.recipientName || '').trim().slice(0, 100),
    phone: normalizeTunisianPhone(body?.phone),
    governorate: String(body?.governorate || '').trim().slice(0, 80),
    city: String(body?.city || '').trim().slice(0, 100),
    postalCode: String(body?.postalCode || '').trim().slice(0, 20),
    addressLine: String(body?.addressLine || '').trim().slice(0, 500),
    deliveryNotes: String(body?.deliveryNotes || '').trim().slice(0, 500),
    isDefault: Boolean(body?.isDefault),
  };
  if (!address.recipientName || !address.phone || !address.governorate || !address.addressLine) return null;
  return address;
}

export function createCustomerRouter(db: QatafoDatabase): Router {
  ensureFulfillmentGroupsSchema(db);
  const router = Router();
  router.use(createPasswordRecoveryRouter(db));
  router.use(createAccountSettingsRouter(db, publicAccount));
  // Appareils connectés, « tout déconnecter », confirmation de l'adresse (12/11/2026).
  router.use(createAccountSecurityRouter(db));
  cleanupCustomerAuth(db);

  // Stripe Checkout — la passerelle envoie un event signé. ZAYROVI refait toujours
  // une vérification server-to-server (montant, devise, identité commande).
  // GET /payments/konnect/webhook conservé pour compatibilité (query payment_ref).
  const handoffConfirmedSourcingOrder = async (orderId: string) => {
    try {
      const result = await createAndDispatchSourcingCard(db, orderId);
      if (result.eligible && result.dispatch && !result.dispatch.ok) {
        console.warn(`[commerce-cycle] WHS handoff pending order=${orderId} card=${result.cardId || '-'} code=${result.dispatch.code || '-'}`);
      }
    } catch (error) {
      // Payment is authoritative and already committed. Handoff failure is retained for retry; never reverse payment.
      console.error('[commerce-cycle] sourcing handoff failed', error instanceof Error ? error.message : error);
    }
  };

  const handleStripeWebhookByRef = async (paymentRef: string) => {
    if (!/^[A-Za-z0-9_\-]{8,200}$/.test(paymentRef)) throw new Error('CARD_REFERENCE_INVALID');
    const transaction = db.get<any>(`SELECT t.*,o.order_number FROM payment_transactions t
      JOIN orders o ON o.id=t.order_id WHERE t.provider='STRIPE' AND t.provider_reference=?`, paymentRef);
    if (!transaction) throw new Error('TRANSACTION_NOT_FOUND');
    if (['PAID','FAILED'].includes(String(transaction.status))) return { already: true };
    const verification = await verifyStripeCardPayment({
      paymentRef,
      expectedAmountTnd: Number(transaction.amount_tnd),
      expectedOrderNumber: String(transaction.order_number),
      expectedTransactionNumber: String(transaction.transaction_number),
    });
    if (verification.state === 'PAID') {
      db.confirmCardTransaction(transaction.id, verification.auditPayload);
      await handoffConfirmedSourcingOrder(String(transaction.order_id));
    }
    else if (verification.state === 'FAILED') db.markCardTransactionFailed(transaction.id, 'Paiement refusé ou expiré par la passerelle.', verification.auditPayload);
    return { already: false, state: verification.state };
  };

  router.get('/payments/konnect/webhook', async (req, res) => {
    const paymentRef = String(req.query.payment_ref || req.query.paymentRef || '').trim();
    if (!/^[A-Za-z0-9_\-]{8,200}$/.test(paymentRef)) return res.status(400).json({ success: false, error: 'Référence de paiement invalide.' });
    try {
      await handleStripeWebhookByRef(paymentRef);
      return res.json({ success: true });
    } catch (error: any) {
      if (error?.message === 'TRANSACTION_NOT_FOUND') return res.status(404).json({ success: false, error: 'Transaction introuvable.' });
      if (error?.message === 'CARD_REFERENCE_INVALID') return res.status(400).json({ success: false, error: 'Référence de paiement invalide.' });
      console.error('[Stripe webhook GET]', error);
      return res.status(502).json({ success: false, error: 'Vérification de la passerelle indisponible.' });
    }
  });

  // Legacy alias — ancien callback Konnect (GET) désormais porté par Stripe
  router.get('/payments/stripe/webhook', async (req, res) => {
    const paymentRef = String(req.query.payment_ref || req.query.session_id || req.query.sessionId || '').trim();
    if (!paymentRef) return res.status(400).json({ success: false, error: 'Référence de paiement invalide.' });
    try {
      await handleStripeWebhookByRef(paymentRef);
      return res.json({ success: true });
    } catch (error: any) {
      if (error?.message === 'TRANSACTION_NOT_FOUND') return res.status(404).json({ success: false, error: 'Transaction introuvable.' });
      console.error('[Stripe webhook GET alias]', error);
      return res.status(502).json({ success: false, error: 'Vérification de la passerelle indisponible.' });
    }
  });

  /*
   * Webhook Stripe (POST, signé).
   *
   * Deux garanties, indépendantes l'une de l'autre :
   *  1. la signature `stripe-signature` prouve que l'appel vient de Stripe ;
   *  2. même signé, l'événement n'est jamais cru sur parole : on relit la session
   *     chez Stripe et on compare montant/devise/référence (handleStripeWebhookByRef).
   * Si STRIPE_WEBHOOK_SECRET est configuré, la signature devient OBLIGATOIRE :
   * un POST non signé ne peut donc pas provoquer d'appels sortants en boucle.
   */
  router.post('/payments/stripe/webhook', async (req: any, res) => {
    const signature = String(req.headers['stripe-signature'] || '').trim();
    const webhookSecret = String(process.env.STRIPE_WEBHOOK_SECRET || '').trim();
    if (webhookSecret && (!signature || !req.rawBody)) {
      return res.status(400).json({ success: false, error: 'Signature webhook manquante.' });
    }
    if (webhookSecret && signature && req.rawBody) {
      try {
        const event = verifyStripeWebhookSignature(req.rawBody, signature);
        const object: any = (event as any).data?.object || {};
        const sessionId = String(object.object === 'checkout.session' || String(object.id || '').startsWith('cs_') ? object.id || '' : '');
        if (sessionId && /^[A-Za-z0-9_\-]{8,200}$/.test(sessionId)) {
          try { await handleStripeWebhookByRef(sessionId); } catch (error: any) {
            // On répond 200 à Stripe pour éviter des rejeux infinis ; l'état reste
            // récupérable par le client via /payments/card/verify.
            console.error('[Stripe webhook] vérification différée :', error?.message || error);
          }
        }
        return res.json({ received: true, id: (event as any).id || null });
      } catch (error: any) {
        console.error('[Stripe webhook signature]', error?.message || error);
        return res.status(400).json({ success: false, error: 'Signature webhook invalide.' });
      }
    }
    // Développement uniquement (aucun STRIPE_WEBHOOK_SECRET) : référence explicite.
    const body = req.body || {};
    const paymentRef = String(body.payment_ref || body.paymentRef || body.session_id || body.sessionId || body.id || '').trim();
    if (!paymentRef || !/^[A-Za-z0-9_\-]{8,200}$/.test(paymentRef)) return res.json({ received: true });
    try {
      await handleStripeWebhookByRef(paymentRef);
      return res.json({ success: true });
    } catch (error: any) {
      if (error?.message === 'TRANSACTION_NOT_FOUND') return res.status(404).json({ success: false, error: 'Transaction introuvable.' });
      console.error('[Stripe webhook POST non signé]', error);
      return res.status(502).json({ success: false, error: 'Vérification indisponible.' });
    }
  });

  router.get('/auth/config', (_req, res) => {
    const google = googleConfig();
    const facebook = facebookConfig();
    const apple = appleConfig();
    res.json({ success: true, data: {
      phoneOtp: { enabled: customerAuthReady() && phoneOtpAvailable() },
      google: { enabled: customerAuthReady() && google.ready },
      // Google natif (sélecteur dans l'application) : seul l'identifiant Web est nécessaire,
      // le secret ne sert qu'au flux navigateur.
      googleNative: { enabled: customerAuthReady() && Boolean(google.clientId) },
      facebook: { enabled: customerAuthReady() && facebook.ready },
      apple: { enabled: customerAuthReady() && apple.ready },
      email: { enabled: customerAuthReady() },
      emailCode: { enabled: customerAuthReady() && (mailerReady() || process.env.NODE_ENV !== 'production') },
      passwordReset: { enabled: passwordRecoveryReady() },
      checkoutRequiresAuthentication: true,
    } });
  });

  router.get('/auth/me', (req, res) => {
    const customer = resolveCustomer(db, req);
    if (!customer) {
      clearCustomerCookie(res);
      return res.status(401).json({ success: false, code: 'AUTH_REQUIRED', error: 'Non authentifié.' });
    }
    const cartSession = validCartSession(req.headers['x-session-id']);
    if (cartSession) db.attachCartToAccount(cartSession, customer.id);
    const csrfToken = rotateCustomerCsrf(db, req);
    // `expiresAt` permet à l'application de savoir quand sa session mourra
    // sans attendre un 401 : elle peut alors redemander une connexion au bon
    // moment au lieu de faire échouer une commande en pleine confirmation.
    return res.json({ success: true, data: {
      account: publicAccount(accountRow(db, customer.id)),
      csrfToken,
      expiresAt: customer.expiresAt,
    } });
  });

  router.post('/auth/otp/request', async (req, res) => {
    if (!customerAuthReady() || !phoneOtpAvailable()) return res.status(503).json({ success: false, code: 'OTP_UNAVAILABLE', error: 'La connexion par SMS n’est pas encore configurée.' });
    const phone = normalizeTunisianPhone(req.body?.phone);
    if (!phone) return res.status(400).json({ success: false, error: 'Saisissez un numéro tunisien valide.' });
    const now = new Date();
    const phoneSince = new Date(now.getTime() - OTP_PHONE_WINDOW_MS).toISOString();
    const ipSince = new Date(now.getTime() - OTP_IP_WINDOW_MS).toISOString();
    const ip = req.ip || '';
    const phoneCount = Number(db.get<any>('SELECT COUNT(*) count FROM customer_otp_challenges WHERE phone=? AND created_at>=?', phone, phoneSince)?.count || 0);
    const ipCount = Number(db.get<any>('SELECT COUNT(*) count FROM customer_otp_challenges WHERE request_ip=? AND created_at>=?', ip, ipSince)?.count || 0);
    /*
     * Le plafond par NUMÉRO reste serré (3 / 15 min) : c'est lui qui protège la
     * personne et la facture SMS. Le plafond par IP passe à 100 / 15 min : à 10,
     * une seule adresse d'opérateur (CGNAT) bloquait des centaines d'abonnés
     * légitimes aux heures de pointe. Le plafond global du processus
     * (`otp-request-global`) reste le garde-fou de dépense.
     */
    if (phoneCount >= 3 || ipCount >= 100) return res.status(429).json({ success: false, error: 'Trop de demandes. Réessayez dans 15 minutes.' });

    const challengeId = `otp_${randomUUID()}`;
    const code = String(randomInt(100000, 1000000));
    const provider = otpProviderName();
    const expiresAt = new Date(now.getTime() + OTP_TTL_MS).toISOString();
    db.run('UPDATE customer_otp_challenges SET consumed_at=? WHERE phone=? AND consumed_at IS NULL', now.toISOString(), phone);
    db.run(`INSERT INTO customer_otp_challenges
      (id,phone,code_hash,provider,expires_at,max_attempts,request_ip,created_at) VALUES (?,?,?,?,?,5,?,?)`,
    challengeId, phone, keyedHash(`${challengeId}:${phone}:${code}`), provider || 'local', expiresAt, ip, now.toISOString());
    try {
      const delivery = await deliverOtp(phone, code);
      return res.status(201).json({ success: true, data: {
        challengeId,
        maskedPhone: `${phone.slice(0, 7)} ** *** ${phone.slice(-2)}`,
        expiresInSeconds: OTP_TTL_MS / 1000,
        ...(delivery.developmentCode ? { developmentCode: delivery.developmentCode } : {}),
      } });
    } catch (error: any) {
      db.run('DELETE FROM customer_otp_challenges WHERE id=?', challengeId);
      console.error('[Customer OTP Delivery]', error?.message || error);
      if (error?.message === 'OTP_RATE_LIMITED') {
        return res.status(429).json({ success: false, code: 'OTP_RATE_LIMITED', error: 'Trop de demandes SMS. Réessayez plus tard.' });
      }
      return res.status(503).json({ success: false, code: 'OTP_DELIVERY_FAILED', error: 'Le SMS n’a pas pu être envoyé. Réessayez.' });
    }
  });

  router.post('/auth/otp/verify', async (req, res) => {
    if (!customerAuthReady()) return res.status(503).json({ success: false, error: 'Authentification client non configurée.' });
    const challengeId = String(req.body?.challengeId || '');
    const code = String(req.body?.code || '').replace(/\D/g, '');
    const challenge = db.get<any>('SELECT * FROM customer_otp_challenges WHERE id=?', challengeId);
    const now = new Date().toISOString();
    if (!challenge || challenge.consumed_at || challenge.expires_at <= now) return res.status(400).json({ success: false, code: 'OTP_EXPIRED', error: 'Ce code a expiré. Demandez un nouveau SMS.' });
    if (Number(challenge.attempts) >= Number(challenge.max_attempts)) return res.status(429).json({ success: false, error: 'Trop de tentatives. Demandez un nouveau code.' });
    if (code.length !== 6) {
      db.run('UPDATE customer_otp_challenges SET attempts=attempts+1 WHERE id=?', challengeId);
      return res.status(400).json({ success: false, code: 'OTP_INVALID', error: 'Le code saisi est incorrect.' });
    }

    let approved = false;
    try {
      const providerResult = await verifyProviderOtp(String(challenge.provider || 'local'), challenge.phone, code);
      approved = providerResult ?? safeEqualHash(`${challengeId}:${challenge.phone}:${code}`, challenge.code_hash);
    } catch (error: any) {
      console.error('[Customer OTP Provider Verification]', error?.message || error);
      if (error?.message === 'OTP_RATE_LIMITED') {
        return res.status(429).json({ success: false, code: 'OTP_RATE_LIMITED', error: 'Trop de tentatives chez le fournisseur SMS. Réessayez plus tard.' });
      }
      return res.status(503).json({ success: false, code: 'OTP_VERIFICATION_FAILED', error: 'Le service SMS ne répond pas. Réessayez.' });
    }
    if (!approved) {
      db.run('UPDATE customer_otp_challenges SET attempts=attempts+1 WHERE id=?', challengeId);
      return res.status(400).json({ success: false, code: 'OTP_INVALID', error: 'Le code saisi est incorrect.' });
    }

    try {
      const claimed = db.run('UPDATE customer_otp_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL', now, challengeId);
      if (!claimed.changes) return res.status(409).json({ success: false, code: 'OTP_ALREADY_USED', error: 'Ce code a déjà été utilisé.' });
      const { accountId, linked } = completePhoneVerification(db, req, challenge.phone);
      const cartSession = validCartSession(req.body?.cartSessionId || req.headers['x-session-id']);
      if (cartSession) db.attachCartToAccount(cartSession, accountId);
      const prior = resolveCustomer(db, req) as any;
      if (prior?.sessionId) db.run('DELETE FROM customer_sessions WHERE id=?', prior.sessionId);
      const session = createCustomerSession(db, accountId, req);
      setCustomerCookie(res, session.token);
      return res.json({ success: true, data: {
        account: publicAccount(accountRow(db, accountId)),
        csrfToken: session.csrfToken,
        expiresAt: session.expiresAt,
        linkedHistoricalOrders: linked,
        ...sessionExchangeFields(req, session),
      } });
    } catch (error: any) {
      if (error?.message === 'PHONE_CHANGE_NOT_SUPPORTED') return res.status(409).json({ success: false, error: 'Ce compte possède déjà un autre numéro vérifié.' });
      if (error?.message === 'ACCOUNT_BLOCKED') return res.status(403).json({ success: false, code: 'ACCOUNT_BLOCKED', error: 'Ce compte est bloqué. Contactez le support.' });
      console.error('[Customer OTP Verification]', error);
      return res.status(500).json({ success: false, error: 'La connexion n’a pas pu être finalisée.' });
    }
  });

  /*
   * Connexion par code e-mail, entièrement dans l'application (façon ChatGPT) :
   *   1. /auth/email-code/request : envoie un code à 6 chiffres à l'adresse saisie ;
   *   2. /auth/email-code/verify  : vérifie le code, crée le compte si l'adresse est
   *      nouvelle, ouvre la session. Le code prouve la possession de l'adresse :
   *      `email_verified_at` est renseigné.
   * La réponse à la demande est identique qu'un compte existe ou non (pas
   * d'énumération d'adresses).
   */
  // Branchement de l'écran de connexion (parité Zalando, demandé par le
  // propriétaire le 10/11) : adresse connue ⇒ formulaire « mot de passe »,
  // adresse inconnue ⇒ inscription. La référence Zalando fait le même choix
  // d'affichage ; la demande de RÉCUPÉRATION, elle, reste non-révélante.
  router.post('/auth/email/lookup', (req, res) => {
    if (!customerAuthReady()) return res.status(503).json({ success: false, code: 'LOOKUP_UNAVAILABLE', error: 'Authentification client non configurée.' });
    const email = normalizedEmail(req.body?.email);
    if (!EMAIL_PATTERN.test(email)) return res.status(400).json({ success: false, code: 'EMAIL_INVALID', error: 'Adresse e-mail invalide.' });
    // Plafond large (60 / 15 min / IP) : un écran de connexion légitime ne
    // l'atteint jamais, un robot d'énumération si.
    if (!customerAuthRateAllowed(db, 'lookup-ip', req.ip || '', 60)) {
      return res.status(429).json({ success: false, code: 'LOOKUP_RATE_LIMITED', error: 'Trop de demandes. Réessayez dans 15 minutes.' });
    }
    const account = db.get<any>('SELECT status FROM customer_accounts WHERE email=? COLLATE NOCASE', email);
    // Seul le fait d'avoir un compte ACTIF est répondu — jamais le reste.
    return res.json({ success: true, data: { registered: account?.status === 'ACTIVE' } });
  });
  router.post('/auth/email-code/request', async (req, res) => {
    if (!customerAuthReady()) return res.status(503).json({ success: false, code: 'EMAIL_CODE_UNAVAILABLE', error: 'Authentification client non configurée.' });
    const email = normalizedEmail(req.body?.email);
    if (!EMAIL_PATTERN.test(email)) return res.status(400).json({ success: false, code: 'EMAIL_INVALID', error: 'Adresse e-mail invalide.' });
    const ready = mailerReady();
    const production = process.env.NODE_ENV === 'production';
    // Sans service d'envoi : en production, refus clair ; en développement, le code
    // est renvoyé à l'application (même principe que le SMS sans fournisseur).
    if (!ready && production) return res.status(503).json({ success: false, code: 'EMAIL_CODE_UNAVAILABLE', error: 'La connexion par code e-mail n’est pas encore configurée.' });

    const ip = req.ip || '';
    const since = new Date(Date.now() - EMAIL_CODE_WINDOW_MS).toISOString();
    const addressCount = Number(db.get<any>('SELECT COUNT(*) count FROM customer_email_code_challenges WHERE email=? AND created_at>=?', email, since)?.count || 0);
    const ipCount = Number(db.get<any>('SELECT COUNT(*) count FROM customer_email_code_challenges WHERE request_ip=? AND created_at>=?', ip, since)?.count || 0);
    if (addressCount >= EMAIL_CODE_PER_ADDRESS_MAX || ipCount >= EMAIL_CODE_PER_IP_MAX) {
      return res.status(429).json({ success: false, code: 'EMAIL_CODE_RATE_LIMITED', error: 'Trop de demandes. Réessayez dans 15 minutes.' });
    }

    const now = new Date();
    const challengeId = `ecode_${randomUUID()}`;
    const code = String(randomInt(100000, 1000000));
    const ar = req.body?.locale === 'ar';
    db.run('UPDATE customer_email_code_challenges SET consumed_at=? WHERE email=? AND consumed_at IS NULL', now.toISOString(), email);
    db.run(`INSERT INTO customer_email_code_challenges
      (id,email,code_hash,expires_at,max_attempts,request_ip,created_at) VALUES (?,?,?,?,?,?,?)`,
    challengeId, email, keyedHash(`${challengeId}:${email}:${code}`), new Date(now.getTime() + EMAIL_CODE_TTL_MS).toISOString(),
    EMAIL_CODE_MAX_ATTEMPTS, ip, now.toISOString());

    try {
      const delivery = ready
        ? await sendMail({ to: email, subject: emailCodeSubject(ar, code), html: emailCodeHtml(ar, code), idempotencyKey: challengeId })
        : null;
      if (delivery && !delivery.delivered) throw new Error(delivery.error || 'EMAIL_DELIVERY_FAILED');
      if (!ready && production) throw new Error('EMAIL_CODE_UNAVAILABLE');
      if (!ready && process.env.NODE_ENV !== 'test') console.info(`[Customer Email Code] ${email}: ${code}`);
      return res.status(201).json({ success: true, data: {
        challengeId,
        maskedEmail: maskEmail(email),
        expiresInSeconds: EMAIL_CODE_TTL_MS / 1000,
        ...(!ready ? { developmentCode: code } : {}),
      } });
    } catch (error: any) {
      db.run('DELETE FROM customer_email_code_challenges WHERE id=?', challengeId);
      console.error('[Customer Email Code Delivery]', error?.message || error);
      return res.status(503).json({ success: false, code: 'EMAIL_DELIVERY_FAILED', error: 'Le courriel n’a pas pu être envoyé. Réessayez dans un instant.' });
    }
  });

  router.post('/auth/email-code/verify', (req, res) => {
    if (!customerAuthReady()) return res.status(503).json({ success: false, error: 'Authentification client non configurée.' });
    const challengeId = String(req.body?.challengeId || '');
    const code = String(req.body?.code || '').replace(/\D/g, '');
    const challenge = db.get<any>('SELECT * FROM customer_email_code_challenges WHERE id=?', challengeId);
    const now = new Date().toISOString();
    if (!challenge || challenge.consumed_at || challenge.expires_at <= now) return res.status(400).json({ success: false, code: 'EMAIL_CODE_EXPIRED', error: 'Ce code a expiré. Demandez un nouveau code.' });
    if (Number(challenge.attempts) >= Number(challenge.max_attempts)) return res.status(429).json({ success: false, code: 'EMAIL_CODE_LOCKED', error: 'Trop de tentatives. Demandez un nouveau code.' });
    if (code.length !== 6 || !safeEqualHash(`${challengeId}:${challenge.email}:${code}`, challenge.code_hash)) {
      db.run('UPDATE customer_email_code_challenges SET attempts=attempts+1 WHERE id=?', challengeId);
      return res.status(400).json({ success: false, code: 'EMAIL_CODE_INVALID', error: 'Le code saisi est incorrect.' });
    }
    try {
      const claimed = db.run('UPDATE customer_email_code_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL', now, challengeId);
      if (!claimed.changes) return res.status(409).json({ success: false, code: 'EMAIL_CODE_ALREADY_USED', error: 'Ce code a déjà été utilisé.' });
      const email: string = challenge.email;
      let account = db.get<any>('SELECT * FROM customer_accounts WHERE email=? COLLATE NOCASE', email);
      /*
       * Audit auth 11/11/2026 — pré-appropriation de compte.
       *
       * Une adresse NON vérifiée sur un compte ne prouve rien : n'importe qui peut
       * s'inscrire (ou modifier son profil) avec l'adresse d'autrui. Avant ce
       * correctif, le code e-mail du vrai propriétaire « validait » ce compte en
       * l'état — mot de passe, téléphone et sessions de l'auteur compris : les deux
       * personnes partageaient ensuite le même compte.
       *   • compte qui porte d'autres moyens de connexion (téléphone vérifié,
       *     Google, Facebook, Apple) : on ne peut pas savoir à qui il est ; on lui
       *     RETIRE l'adresse et le propriétaire prouvé reçoit un compte neuf
       *     (même règle que la connexion Google) ;
       *   • compte à mot de passe seul : le code prouve la possession de
       *     l'adresse, pas celle du mot de passe. On garde le compte, mais le mot
       *     de passe et toutes les sessions existantes sont révoqués.
       */
      if (account && !account.email_verified_at) {
        const unverified = account;
        const otherCredential = Boolean(unverified.phone_verified_at)
          || Boolean(db.get<any>('SELECT 1 FROM customer_auth_identities WHERE account_id=? LIMIT 1', unverified.id));
        if (otherCredential) {
          db.run('UPDATE customer_accounts SET email=NULL,updated_at=? WHERE id=? AND email_verified_at IS NULL', now, unverified.id);
          notification(db, unverified.id, 'ACCOUNT', 'Adresse e-mail retirée', 'Une adresse e-mail non vérifiée a été retirée de votre profil car son propriétaire l’a vérifiée.', '/compte/profil');
          account = undefined;
        } else if (unverified.status === 'ACTIVE') {
          db.transaction(() => {
            db.run('UPDATE customer_accounts SET email_verified_at=?,password_hash=NULL,updated_at=? WHERE id=?', now, now, unverified.id);
            db.run('DELETE FROM customer_sessions WHERE account_id=?', unverified.id);
            db.run('DELETE FROM customer_native_handoffs WHERE account_id=?', unverified.id);
            db.run('UPDATE customer_password_resets SET consumed_at=? WHERE account_id=? AND consumed_at IS NULL', now, unverified.id);
            if (unverified.password_hash) {
              notification(db, unverified.id, 'ACCOUNT', 'Adresse e-mail vérifiée', 'Votre adresse est confirmée. Par sécurité, l’ancien mot de passe a été désactivé : définissez-en un nouveau depuis « Mot de passe oublié ».', '/compte/profil');
            }
          });
          account = db.get<any>('SELECT * FROM customer_accounts WHERE id=?', unverified.id);
        }
      }
      if (account && account.status !== 'ACTIVE') return res.status(403).json({ success: false, code: 'ACCOUNT_BLOCKED', error: 'Ce compte est bloqué. Contactez le support.' });
      let accountId: string;
      if (account) {
        accountId = account.id;
      } else {
        accountId = `account_${randomUUID()}`;
        db.transaction(() => {
          db.run(`INSERT INTO customer_accounts
            (id,display_name,email,email_verified_at,password_hash,marketing_opt_in,status,last_login_at,created_at,updated_at)
            VALUES (?,?,?,?,NULL,0,'ACTIVE',?,?,?)`,
            accountId, displayNameFromEmail(email), email, now, now, now, now);
          db.run('UPDATE customer_accounts SET locale=? WHERE id=?', req.body?.locale === 'ar' ? 'ar-TN' : 'fr-TN', accountId);
          enqueueWelcomeMail(db, accountId);
          notification(db, accountId, 'ACCOUNT', 'Bienvenue chez ZAYROVI', 'Votre compte est actif. Votre panier, vos commandes et vos favoris vous suivent sur tous vos appareils.', '/compte');
        });
        account = db.get<any>('SELECT * FROM customer_accounts WHERE id=?', accountId);
      }
      const cartSession = validCartSession(req.body?.cartSessionId || req.headers['x-session-id']);
      if (cartSession) db.attachCartToAccount(cartSession, accountId);
      const prior = resolveCustomer(db, req) as any;
      if (prior?.sessionId) db.run('DELETE FROM customer_sessions WHERE id=?', prior.sessionId);
      const session = createCustomerSession(db, accountId, req);
      setCustomerCookie(res, session.token);
      return res.json({ success: true, data: {
        account: publicAccount(accountRow(db, accountId)),
        csrfToken: session.csrfToken,
        expiresAt: session.expiresAt,
        linkedHistoricalOrders: 0,
        ...sessionExchangeFields(req, session),
      } });
    } catch (error: any) {
      console.error('[Customer Email Code Verification]', error?.message || error);
      return res.status(500).json({ success: false, error: 'La connexion n’a pas pu être finalisée.' });
    }
  });

  const emailRegisterHandler = (req: any, res: any) => {
    if (!customerAuthReady()) return res.status(503).json({ success: false, error: 'Authentification client non configurée.' });
    if (!customerAuthRateAllowed(db, 'register-ip', req.ip || '', 10)) return res.status(429).json({ success: false, code: 'REGISTER_RATE_LIMITED', error: 'Trop de créations de compte. Réessayez dans 15 minutes.' });
    const displayName = String(req.body?.displayName || '').trim().slice(0, 100);
    const email = normalizedEmail(req.body?.email);
    const password = String(req.body?.password || '');
    const marketingOptIn = Boolean(req.body?.marketingOptIn);
    if (displayName.length < 2) return res.status(400).json({ success: false, code: 'NAME_INVALID', error: 'Indiquez votre nom complet.' });
    if (!EMAIL_PATTERN.test(email)) return res.status(400).json({ success: false, code: 'EMAIL_INVALID', error: 'Adresse e-mail invalide.' });
    if (password.length < 8 || password.length > 100) return res.status(400).json({ success: false, code: 'PASSWORD_WEAK', error: 'Le mot de passe doit contenir au moins 8 caractères.' });
    const existing = db.get<any>('SELECT id FROM customer_accounts WHERE email=? COLLATE NOCASE', email);
    if (existing) return res.status(409).json({ success: false, code: 'EMAIL_TAKEN', error: 'Un compte existe déjà avec cette adresse e-mail.' });
    try {
      const now = new Date().toISOString();
      const accountId = `account_${randomUUID()}`;
      const session = db.transaction(() => {
        db.run(`INSERT INTO customer_accounts
          (id,display_name,email,password_hash,marketing_opt_in,status,last_login_at,created_at,updated_at)
          VALUES (?,?,?,?,?,'ACTIVE',?,?,?)`,
          accountId, displayName, email, hashPassword(password), marketingOptIn ? 1 : 0, now, now, now);
        db.run('UPDATE customer_accounts SET locale=? WHERE id=?', req.body?.locale === 'ar' ? 'ar-TN' : 'fr-TN', accountId);
        enqueueWelcomeMail(db, accountId);
        notification(db, accountId, 'ACCOUNT', 'Bienvenue chez ZAYROVI', 'Votre compte est actif. Votre panier, vos commandes et vos favoris vous suivent sur tous vos appareils.', '/compte');
        const cartSession = validCartSession(req.body?.cartSessionId || req.headers['x-session-id']);
        if (cartSession) db.attachCartToAccount(cartSession, accountId);
        const prior = resolveCustomer(db, req) as any;
        if (prior?.sessionId) db.run('DELETE FROM customer_sessions WHERE id=?', prior.sessionId);
        return createCustomerSession(db, accountId, req);
      });
      setCustomerCookie(res, session.token);
      return res.json({ success: true, data: {
        account: publicAccount(accountRow(db, accountId)),
        csrfToken: session.csrfToken,
        expiresAt: session.expiresAt,
        ...sessionExchangeFields(req, session),
      } });
    } catch (error) {
      console.error('[Customer Email Register]', error);
      return res.status(500).json({ success: false, error: 'La création du compte a échoué.' });
    }
  };
  router.post('/auth/email/register', emailRegisterHandler);
  router.post('/auth/register', emailRegisterHandler);
  router.post('/register', emailRegisterHandler);

  // Alias historiques (04/10/2026) : d'anciens APK embarqués appelaient
  // `/api/customer/login` ou `/api/customer/auth/login` — routes supprimées ou
  // jamais existantes → « تسجيل دخول يرجع خطأ 404 » sur téléphone. Le même
  // gestionnaire est désormais servi sous les trois chemins : aucune version
  // installée ne peut recevoir une 404 pour se connecter.
  const emailLoginHandler = (req: any, res: any) => {
    if (!customerAuthReady()) return res.status(503).json({ success: false, error: 'Authentification client non configurée.' });
    const email = normalizedEmail(req.body?.email);
    const password = String(req.body?.password || '');
    const fail = () => res.status(401).json({ success: false, code: 'INVALID_CREDENTIALS', error: 'E-mail ou mot de passe incorrect.' });
    if (!EMAIL_PATTERN.test(email) || password.length < 8 || password.length > 100) return fail();
    if (!emailLoginAllowed(req.ip || '')) return res.status(429).json({ success: false, code: 'LOGIN_RATE_LIMITED', error: 'Trop de tentatives. Réessayez dans un quart d’heure.' });
    // Plafond PAR ADRESSE, persistant (audit 11/11/2026) : le plafond par IP, en
    // mémoire, ne freinait pas un essai de mots de passe réparti sur des milliers
    // d'adresses IP, et s'effaçait à chaque redémarrage. L'adresse est hachée
    // (clé HMAC) : la table ne contient aucune adresse en clair.
    if (customerAuthRateCount(db, 'login-account', email) >= EMAIL_LOGIN_MAX_ACCOUNT_FAILURES) {
      return res.status(429).json({ success: false, code: 'LOGIN_RATE_LIMITED', error: 'Trop de tentatives. Réessayez dans un quart d’heure.' });
    }
    const account = db.get<any>('SELECT * FROM customer_accounts WHERE email=? COLLATE NOCASE', email);
    const passwordOk = account?.password_hash ? verifyPassword(password, account.password_hash) : burnPasswordCheck(password);
    if (!account || !passwordOk) {
      registerEmailFailure(req.ip || '');
      customerAuthRateAllowed(db, 'login-account', email, Number.MAX_SAFE_INTEGER);
      return fail();
    }
    customerAuthRateReset(db, 'login-account', email);
    if (account.status !== 'ACTIVE') return res.status(403).json({ success: false, code: 'ACCOUNT_BLOCKED', error: 'Ce compte est bloqué. Contactez le support.' });
    const cartSession = validCartSession(req.body?.cartSessionId || req.headers['x-session-id']);
    if (cartSession) db.attachCartToAccount(cartSession, account.id);
    const prior = resolveCustomer(db, req) as any;
    if (prior?.sessionId) db.run('DELETE FROM customer_sessions WHERE id=?', prior.sessionId);
    const session = createCustomerSession(db, account.id, req);
    setCustomerCookie(res, session.token);
    return res.json({ success: true, data: {
      account: publicAccount(accountRow(db, account.id)),
      csrfToken: session.csrfToken,
      expiresAt: session.expiresAt,
      ...sessionExchangeFields(req, session),
    } });
  };
  router.post('/auth/email/login', emailLoginHandler);
  router.post('/auth/login', emailLoginHandler);
  router.post('/login', emailLoginHandler);

  router.get('/auth/apple/start', (req, res) => {
    const apple = appleConfig();
    if (!customerAuthReady() || !apple.ready) return res.status(503).send('Connexion Apple non configurée.');
    const state = randomBytes(32).toString('base64url');
    const stateId = hashToken(state);
    const now = new Date();
    const current = resolveCustomer(db, req);
    db.run(`INSERT INTO customer_oauth_states (id,account_id,provider,cart_session_id,return_to,native_handoff_id,expires_at,created_at)
      VALUES (?,?,'APPLE',?,?,?,?,?)`, stateId, current?.id || null, validCartSession(req.query.cartSessionId), validReturnTo(req.query.returnTo),
    hashOptionalHandoff(req.query.nativeHandoff),
    new Date(now.getTime() + 10 * 60 * 1000).toISOString(), now.toISOString());
    const params = new URLSearchParams({
      client_id: apple.clientId,
      redirect_uri: apple.callbackUrl,
      response_type: 'code',
      scope: 'name email',
      state,
      // Apple REFUSE `response_mode=query` dès qu'un scope (name, email) est
      // demandé : seul `form_post` est accepté. Avec `query`, le bouton Apple
      // aboutissait à une page d'erreur chez Apple (audit 11/11/2026).
      response_mode: 'form_post',
    });
    res.append('Set-Cookie', appleOauthCookie(state, 10 * 60));
    return res.redirect(`https://appleid.apple.com/auth/authorize?${params}`);
  });

  /*
   * Retour `form_post` d'Apple : un POST INTER-SITES. Le cookie d'état
   * (SameSite=Lax) n'y voyage pas. On renvoie donc le navigateur, en 303, vers le
   * GET ci-dessous — une navigation de premier niveau qui, elle, porte le cookie.
   * Seuls `code` et `state` sont relayés, après contrôle de forme.
   */
  router.post('/auth/apple/callback', (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const stateValue = typeof req.body?.state === 'string' ? req.body.state : '';
    if (!/^[A-Za-z0-9._-]{1,512}$/.test(code) || !/^[A-Za-z0-9_-]{20,128}$/.test(stateValue)) {
      return res.redirect(303, '/?customerAuth=error');
    }
    const params = new URLSearchParams({ code, state: stateValue });
    return res.redirect(303, `/api/customer/auth/apple/callback?${params}`);
  });

  router.get('/auth/apple/callback', async (req, res) => {
    const apple = appleConfig();
    const stateValue = String(req.query.state || '');
    const stateHash = hashToken(stateValue);
    // Liaison au navigateur (comme Google et Facebook) : sans elle, un tiers
    // pouvait faire ouvrir à sa victime SA propre session Apple (CSRF de connexion).
    const browserState = requestCookie(req, APPLE_OAUTH_COOKIE);
    const browserStateMatches = Boolean(stateValue && browserState && hashToken(browserState) === stateHash);
    res.append('Set-Cookie', appleOauthCookie('', 0));
    const state = db.get<any>("SELECT * FROM customer_oauth_states WHERE id=? AND provider='APPLE' AND expires_at>?", stateHash, new Date().toISOString());
    const failure = () => res.redirect('/?customerAuth=error');
    if (!customerAuthReady() || !apple.ready || !state || !browserStateMatches || typeof req.query.code !== 'string') {
      if (state) db.run('DELETE FROM customer_oauth_states WHERE id=?', state.id);
      return failure();
    }
    db.run('DELETE FROM customer_oauth_states WHERE id=?', state.id);
    try {
      const tokenResponse = await fetch('https://appleid.apple.com/auth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: req.query.code,
          client_id: apple.clientId,
          client_secret: appleClientSecretJwt(apple),
          grant_type: 'authorization_code',
          redirect_uri: apple.callbackUrl,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!tokenResponse.ok) throw new Error('APPLE_TOKEN_FAILED');
      const tokens: any = await tokenResponse.json();
      const [, payloadB64] = String(tokens.id_token || '').split('.');
      const payload = payloadB64 ? JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) : {};
      // Le jeton vient DIRECTEMENT du point d'échange Apple, en TLS, contre notre
      // secret client (OIDC Core §3.1.3.7) ; on contrôle tout de même qu'il nous
      // est destiné, qu'il vient d'Apple et qu'il n'est pas périmé.
      const audience = Array.isArray(payload.aud) ? payload.aud.map(String) : [String(payload.aud || '')];
      if (!audience.includes(apple.clientId)) throw new Error('APPLE_ID_TOKEN_AUDIENCE');
      if (String(payload.iss || '') !== 'https://appleid.apple.com') throw new Error('APPLE_ID_TOKEN_ISSUER');
      if (Number(payload.exp || 0) * 1000 <= Date.now()) throw new Error('APPLE_ID_TOKEN_EXPIRED');
      const subject = String(payload.sub || '');
      if (!subject) throw new Error('APPLE_IDENTITY_INVALID');
      const email = String(payload.email || '').trim().toLowerCase();
      const emailVerifiedHere = Boolean(payload.email_verified === true || payload.email_verified === 'true');
      const nowIso = new Date().toISOString();
      const identityOwnerId = db.get<any>(`SELECT account_id FROM customer_auth_identities WHERE provider='APPLE' AND provider_subject=?`, subject)?.account_id as string | undefined;
      // L'adresse ne sert de preuve de rattachement que si Apple la déclare vérifiée.
      const emailOwner = email && emailVerifiedHere
        ? db.get<any>('SELECT id,email_verified_at FROM customer_accounts WHERE email=? COLLATE NOCASE', email)
        : undefined;
      const verifiedEmailOwnerId = emailOwner?.email_verified_at ? emailOwner.id as string : undefined;
      let accountId = (state.account_id || identityOwnerId || verifiedEmailOwnerId) as string | undefined;
      if (!accountId) {
        accountId = `account_${randomUUID()}`;
        db.run(`INSERT INTO customer_accounts
          (id,display_name,email,email_verified_at,status,last_login_at,created_at,updated_at)
          VALUES (?,?,?,?, 'ACTIVE', ?, ?, ?)`,
          accountId, 'Client ZAYROVI', emailVerifiedHere ? email : null, emailVerifiedHere ? nowIso : null, nowIso, nowIso, nowIso);
        enqueueWelcomeMail(db, accountId);
        notification(db, accountId, 'ACCOUNT', 'Bienvenue chez ZAYROVI', 'Votre compte Apple est actif. Votre panier, vos commandes et vos favoris vous suivent sur tous vos appareils.', '/compte');
      } else {
        const currentAccount = accountRow(db, accountId);
        if (!currentAccount) throw new Error('ACCOUNT_MISSING');
        const adoptAppleEmail = email && emailVerifiedHere && (!currentAccount.email || !currentAccount.email_verified_at)
          && !db.get<any>('SELECT 1 FROM customer_accounts WHERE email=? COLLATE NOCASE AND id!=?', email, accountId);
        db.run(`UPDATE customer_accounts SET
          email=CASE WHEN ?!='' AND ? THEN ? ELSE email END,
          email_verified_at=CASE WHEN ?!='' AND ? THEN ? ELSE email_verified_at END,
          last_login_at=?,updated_at=? WHERE id=?`,
          email, adoptAppleEmail ? 1 : 0, email,
          email, adoptAppleEmail ? 1 : 0, nowIso,
          nowIso, nowIso, accountId);
      }
      db.run(`INSERT OR IGNORE INTO customer_auth_identities (id,account_id,provider,provider_subject,created_at)
        VALUES (?,?,'APPLE',?,?)`, `identity_${randomUUID()}`, accountId, subject, nowIso);
      assertActiveAccount(db, accountId);
      if (state.cart_session_id) db.attachCartToAccount(state.cart_session_id, accountId);
      const prior = resolveCustomer(db, req) as any;
      if (prior?.sessionId) db.run('DELETE FROM customer_sessions WHERE id=?', prior.sessionId);
      const session = createCustomerSession(db, accountId, req);
      setCustomerCookie(res, session.token);
      const returnTo = validReturnTo(state.return_to);
      if (state.native_handoff_id) {
        storeNativeHandoff(db, String(state.native_handoff_id), accountId, session);
        return res.redirect('/auth/native-done.html');
      }
      return res.redirect(`${returnTo}${returnTo.includes('?') ? '&' : '?'}customerAuth=success`);
    } catch (error) {
      console.error('[Customer Apple OAuth]', error);
      return failure();
    }
  });

/**
 * Rattachement d'un profil Google a un compte ZAYROVI.
 *
 * Extrait tel quel du callback OAuth (04/10/2026) pour etre reutilise par la
 * connexion NATIVE : les deux chemins doivent fusionner les comptes, arbitrer
 * les conflits d'adresse et adopter l'avatar EXACTEMENT de la meme maniere.
 * Deux copies de cette logique divergeraient, et la divergence se paierait en
 * comptes dedoubles — un defaut qu'on ne decouvre qu'une fois les clients
 * dedans.
 */
function linkGoogleProfile(db: QatafoDatabase, profile: any, linkToAccountId?: string | null): string {
  const subject = String(profile.sub || '');
  const email = String(profile.email || '').trim().toLowerCase();
  if (!subject || !email || profile.email_verified !== true) throw new Error('GOOGLE_IDENTITY_INVALID');
  const now = new Date().toISOString();
  const identityOwnerId = db.get<any>(`SELECT account_id FROM customer_auth_identities WHERE provider='GOOGLE' AND provider_subject=?`, subject)?.account_id as string | undefined;
  const emailOwner = db.get<any>('SELECT id,email_verified_at FROM customer_accounts WHERE email=? COLLATE NOCASE', email);
  const emailOwnerGoogleIdentity = emailOwner
    ? db.get<any>(`SELECT provider_subject FROM customer_auth_identities WHERE account_id=? AND provider='GOOGLE' LIMIT 1`, emailOwner.id)
    : null;
  const verifiedLegacyEmailOwnerId = emailOwner?.email_verified_at && !emailOwnerGoogleIdentity ? emailOwner.id as string : undefined;
  if (emailOwner && !emailOwner.email_verified_at && emailOwner.id !== linkToAccountId && emailOwner.id !== identityOwnerId) {
    // An unverified profile address must never pre-hijack a later verified Google login.
    db.run('UPDATE customer_accounts SET email=NULL,email_verified_at=NULL,updated_at=? WHERE id=? AND email_verified_at IS NULL', now, emailOwner.id);
    notification(db, emailOwner.id, 'ACCOUNT', 'Adresse e-mail retirée', 'Une adresse e-mail non vérifiée a été retirée de votre profil car elle a été vérifiée sur un autre compte.', '/compte/profil');
  }
  if (emailOwner?.email_verified_at && emailOwnerGoogleIdentity && emailOwner.id !== identityOwnerId) {
    throw new Error('GOOGLE_EMAIL_CONFLICT');
  }
  // A flow started while authenticated explicitly links into that account. For a
  // normal sign-in, the stable Google subject takes precedence over a legacy email.
  let accountId = (linkToAccountId || identityOwnerId || verifiedLegacyEmailOwnerId) as string | undefined;
  if (!accountId) {
    accountId = `account_${randomUUID()}`;
    db.run(`INSERT INTO customer_accounts
      (id,display_name,email,avatar_url,email_verified_at,status,last_login_at,created_at,updated_at)
      VALUES (?,?,?,?,?,'ACTIVE',?,?,?)`, accountId, String(profile.name || 'Client ZAYROVI').slice(0, 100), email,
    String(profile.picture || '').slice(0, 1000), now, now, now, now);
    enqueueWelcomeMail(db, accountId);
    notification(db, accountId, 'ACCOUNT', 'Bienvenue chez ZAYROVI', 'Votre compte Google est actif. Votre panier, vos commandes et vos favoris vous suivent sur tous vos appareils.', '/compte');
  } else {
    for (const ownerId of new Set([identityOwnerId, verifiedLegacyEmailOwnerId].filter((id): id is string => Boolean(id)))) {
      if (ownerId !== accountId && accountRow(db, ownerId)) accountId = mergeAccounts(db, ownerId, accountId);
    }
    const currentAccount = accountRow(db, accountId);
    if (!currentAccount) throw new Error('ACCOUNT_MERGE_FAILED');
    const adoptGoogleEmail = !currentAccount.email || !currentAccount.email_verified_at || currentAccount.email.toLowerCase() === email;
    db.run(`UPDATE customer_accounts SET display_name=CASE WHEN display_name='' OR display_name='Client ZAYROVI' THEN ? ELSE display_name END,
      email=?,avatar_url=CASE WHEN avatar_source='provider' AND ?!='' THEN ? ELSE avatar_url END,email_verified_at=?,last_login_at=?,updated_at=? WHERE id=?`,
    String(profile.name || 'Client ZAYROVI').slice(0, 100), adoptGoogleEmail ? email : currentAccount.email,
    String(profile.picture || ''), String(profile.picture || '').slice(0, 1000),
    adoptGoogleEmail ? now : currentAccount.email_verified_at, now, now, accountId);
  }
  db.run(`INSERT OR IGNORE INTO customer_auth_identities (id,account_id,provider,provider_subject,created_at)
    VALUES (?,?,'GOOGLE',?,?)`, `identity_${randomUUID()}`, accountId, subject, now);
  assertActiveAccount(db, accountId);
  return accountId;
}

  router.get('/auth/google/start', (req, res) => {
    const google = googleConfig();
    if (!customerAuthReady() || !google.ready) return res.status(503).send('Connexion Google non configurée.');
    const state = randomBytes(32).toString('base64url');
    const stateId = hashToken(state);
    const now = new Date();
    const current = resolveCustomer(db, req);
    // `nativeHandoff` n'est présent que dans l'application : le web l'ignore et
    // garde EXACTEMENT son parcours par cookie (aucune régression).
    db.run(`INSERT INTO customer_oauth_states (id,account_id,provider,cart_session_id,return_to,native_handoff_id,expires_at,created_at)
      VALUES (?,?,'GOOGLE',?,?,?,?,?)`, stateId, current?.id || null, validCartSession(req.query.cartSessionId), validReturnTo(req.query.returnTo),
    hashOptionalHandoff(req.query.nativeHandoff),
    new Date(now.getTime() + 10 * 60 * 1000).toISOString(), now.toISOString());
    const params = new URLSearchParams({
      client_id: google.clientId,
      redirect_uri: google.callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });
    res.append('Set-Cookie', googleOauthCookie(state, 10 * 60));
    return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
  });

  router.get('/auth/google/callback', async (req, res) => {
    const google = googleConfig();
    const stateValue = String(req.query.state || '');
    const browserState = requestCookie(req, GOOGLE_OAUTH_COOKIE);
    const stateHash = hashToken(stateValue);
    const browserStateMatches = Boolean(stateValue && browserState && hashToken(browserState) === stateHash);
    const state = browserStateMatches
      ? db.get<any>("SELECT * FROM customer_oauth_states WHERE id=? AND provider='GOOGLE' AND expires_at>?", stateHash, new Date().toISOString())
      : null;
    res.append('Set-Cookie', googleOauthCookie('', 0));
    const failure = () => res.redirect('/?customerAuth=error');
    if (!customerAuthReady() || !google.ready || !state || typeof req.query.code !== 'string') return failure();
    db.run('DELETE FROM customer_oauth_states WHERE id=?', state.id);
    try {
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: req.query.code,
          client_id: google.clientId,
          client_secret: google.clientSecret,
          redirect_uri: google.callbackUrl,
          grant_type: 'authorization_code',
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!tokenResponse.ok) throw new Error('GOOGLE_TOKEN_FAILED');
      const tokens: any = await tokenResponse.json();
      const userResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (!userResponse.ok) throw new Error('GOOGLE_USERINFO_FAILED');
      const profile: any = await userResponse.json();
      const accountId = linkGoogleProfile(db, profile, state.account_id);
      if (state.cart_session_id) db.attachCartToAccount(state.cart_session_id, accountId);
      const prior = resolveCustomer(db, req) as any;
      if (prior?.sessionId) db.run('DELETE FROM customer_sessions WHERE id=?', prior.sessionId);
      const session = createCustomerSession(db, accountId, req);
      setCustomerCookie(res, session.token);
      const returnTo = validReturnTo(state.return_to);
      // Flux natif : le navigateur système n'est pas l'application. On dépose
      // la session sous le code de remise et on affiche une page de retour ;
      // l'application la réclame et referme l'onglet côté utilisateur.
      if (state.native_handoff_id) {
        storeNativeHandoff(db, String(state.native_handoff_id), accountId, session);
        return res.redirect('/auth/native-done.html');
      }
      return res.redirect(`${returnTo}${returnTo.includes('?') ? '&' : '?'}customerAuth=success`);
    } catch (error) {
      console.error('[Customer Google OAuth]', error);
      return failure();
    }
  });

  /**
   * Réclamation du jeton par l'application native — UNE seule fois.
   *
   * Pas de session côté appelant (il n'en a pas encore) : l'autorisation est le
   * code de remise lui-même, à usage unique, lié au flux OAuth qui vient de
   * réussir et valable dix minutes. Tant que le flux n'a pas abouti, la réponse
   * est 404 `HANDOFF_PENDING` — l'application continue d'attendre sans
   * inventer d'état connecté.
   */
  router.post('/auth/native/claim', (req, res) => {
    const handoff = validNativeHandoff(req.body?.handoff);
    if (!handoff) return res.status(400).json({ success: false, code: 'HANDOFF_INVALID', error: 'Code de reprise invalide.' });
    const id = hashToken(handoff);
    const now = new Date().toISOString();
    db.run('DELETE FROM customer_native_handoffs WHERE expires_at<=?', now);
    const row = db.get<any>('SELECT * FROM customer_native_handoffs WHERE id=? AND expires_at>?', id, now);
    if (!row) return res.status(404).json({ success: false, code: 'HANDOFF_PENDING', error: 'Connexion non terminée.' });
    db.run('DELETE FROM customer_native_handoffs WHERE id=?', id);
    const account = accountRow(db, row.account_id);
    if (!account) return res.status(404).json({ success: false, code: 'HANDOFF_PENDING', error: 'Connexion non terminée.' });
    setCustomerCookie(res, row.session_token);
    return res.json({
      success: true,
      data: {
        account: publicAccount(account),
        csrfToken: row.csrf_token,
        expiresAt: row.session_expires_at,
        native_session_token: row.session_token,
      },
    });
  });

  /**
   * Connexion Google NATIVE — sans navigateur, sans onglet, sans redirection.
   *
   * Pourquoi cette route existe : le flux OAuth par redirection suppose un
   * navigateur. Dans l'application, ce navigateur est précisément ce que le
   * client refuse de voir apparaître. Android sait afficher lui-même le
   * sélecteur de compte (Credential Manager) et en rendre un jeton d'identité
   * signé par Google ; il ne reste qu'à le VÉRIFIER ici.
   *
   * La vérification n'est pas une formalité : un jeton d'identité est public
   * une fois émis. On exige donc de Google lui-même qu'il confirme la
   * signature, puis on contrôle que `aud` est bien NOTRE client et que
   * l'adresse est vérifiée. Sans ces trois contrôles, n'importe qui enverrait
   * le jeton d'une autre application et prendrait le compte de son porteur.
   */
  router.post('/auth/google/native', async (req, res) => {
    const google = googleConfig();
    if (!customerAuthReady() || !google.clientId) {
      return res.status(503).json({ success: false, code: 'GOOGLE_UNCONFIGURED', error: 'Connexion Google non configurée.' });
    }
    const idToken = String(req.body?.idToken || '').trim();
    // Un jeton JWT fait trois segments ; au-delà de 4 Ko ce n'en est pas un.
    if (!idToken || idToken.length > 4096 || idToken.split('.').length !== 3) {
      return res.status(400).json({ success: false, code: 'ID_TOKEN_INVALID', error: 'Jeton Google invalide.' });
    }
    try {
      const check = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, {
        signal: AbortSignal.timeout(10_000),
      });
      if (!check.ok) throw new Error('ID_TOKEN_REJECTED');
      const claims: any = await check.json();
      // `aud` = le client À QUI Google a délivré ce jeton. S'il n'est pas le
      // nôtre, le jeton appartient à une autre application : le refuser est la
      // seule réponse correcte.
      if (String(claims.aud || '') !== google.clientId) throw new Error('ID_TOKEN_AUDIENCE');
      if (String(claims.iss || '').replace('https://', '') !== 'accounts.google.com') throw new Error('ID_TOKEN_ISSUER');
      if (Number(claims.exp || 0) * 1000 <= Date.now()) throw new Error('ID_TOKEN_EXPIRED');
      const profile = {
        sub: String(claims.sub || ''),
        email: String(claims.email || ''),
        email_verified: claims.email_verified === true || claims.email_verified === 'true',
        name: String(claims.name || ''),
        picture: String(claims.picture || ''),
      };
      if (!profile.sub || !profile.email || !profile.email_verified) throw new Error('GOOGLE_IDENTITY_INVALID');
      const current = resolveCustomer(db, req) as any;
      const accountId = linkGoogleProfile(db, profile, current?.id || null);
      const cartSessionId = validCartSession(req.body?.cartSessionId);
      if (cartSessionId) db.attachCartToAccount(cartSessionId, accountId);
      if (current?.sessionId) db.run('DELETE FROM customer_sessions WHERE id=?', current.sessionId);
      const session = createCustomerSession(db, accountId, req);
      setCustomerCookie(res, session.token);
      const account = accountRow(db, accountId);
      return res.json({
        success: true,
        data: {
          account: account ? publicAccount(account) : null,
          csrfToken: session.csrfToken,
          expiresAt: session.expiresAt,
          // Le jeton n'est remis dans le corps qu'à un client DÉCLARÉ
          // (`x-zayrovi-client: mobile/…` → session_token ; ancienne coque
          // `x-zayrovi-native: 1` → native_session_token). Un appel depuis le
          // site n'a que son cookie HttpOnly : un script injecté ne peut plus
          // lire un jeton de 30 jours dans la réponse (audit 11/11/2026).
          ...sessionExchangeFields(req, session),
        },
      });
    } catch (error) {
      console.error('[Customer Google native]', error);
      if ((error as Error)?.message === 'ACCOUNT_BLOCKED') {
        return res.status(403).json({ success: false, code: 'ACCOUNT_BLOCKED', error: 'Ce compte est bloqué. Contactez le support.' });
      }
      return res.status(401).json({ success: false, code: 'GOOGLE_NATIVE_FAILED', error: 'Connexion Google refusée.' });
    }
  });

  router.get('/auth/facebook/start', (req, res) => {
    const facebook = facebookConfig();
    if (!customerAuthReady() || !facebook.ready) return res.status(503).send('Connexion Facebook non configurée.');
    const state = randomBytes(32).toString('base64url');
    const stateId = hashToken(state);
    const now = new Date();
    const current = resolveCustomer(db, req);
    db.run(`INSERT INTO customer_oauth_states (id,account_id,provider,cart_session_id,return_to,native_handoff_id,expires_at,created_at)
      VALUES (?,?,'FACEBOOK',?,?,?,?,?)`, stateId, current?.id || null, validCartSession(req.query.cartSessionId), validReturnTo(req.query.returnTo),
    hashOptionalHandoff(req.query.nativeHandoff),
    new Date(now.getTime() + 10 * 60 * 1000).toISOString(), now.toISOString());
    const params = new URLSearchParams({
      client_id: facebook.appId,
      redirect_uri: facebook.callbackUrl,
      response_type: 'code',
      scope: 'public_profile,email',
      state,
    });
    res.append('Set-Cookie', facebookOauthCookie(state, 10 * 60));
    return res.redirect(`https://www.facebook.com/${facebook.graphVersion}/dialog/oauth?${params}`);
  });

  router.get('/auth/facebook/callback', async (req, res) => {
    const facebook = facebookConfig();
    const stateValue = String(req.query.state || '');
    const browserState = requestCookie(req, FACEBOOK_OAUTH_COOKIE);
    const stateHash = hashToken(stateValue);
    const browserStateMatches = Boolean(stateValue && browserState && hashToken(browserState) === stateHash);
    const state = browserStateMatches
      ? db.get<any>("SELECT * FROM customer_oauth_states WHERE id=? AND provider='FACEBOOK' AND expires_at>?", stateHash, new Date().toISOString())
      : null;
    res.append('Set-Cookie', facebookOauthCookie('', 0));
    const failure = () => res.redirect('/?customerAuth=facebook_error');
    if (!customerAuthReady() || !facebook.ready || !state || typeof req.query.code !== 'string') return failure();
    db.run('DELETE FROM customer_oauth_states WHERE id=?', state.id);
    try {
      const tokenUrl = new URL(`https://graph.facebook.com/${facebook.graphVersion}/oauth/access_token`);
      tokenUrl.search = new URLSearchParams({
        client_id: facebook.appId,
        client_secret: facebook.appSecret,
        redirect_uri: facebook.callbackUrl,
        code: req.query.code,
      }).toString();
      const tokenResponse = await fetch(tokenUrl, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      });
      if (!tokenResponse.ok) throw new Error('FACEBOOK_TOKEN_FAILED');
      const tokens: any = await tokenResponse.json();
      const accessToken = String(tokens.access_token || '');
      if (!accessToken) throw new Error('FACEBOOK_TOKEN_INVALID');

      // Confirm that Meta issued the token for this exact ZAYROVI app before trusting /me.
      const debugUrl = new URL(`https://graph.facebook.com/${facebook.graphVersion}/debug_token`);
      debugUrl.search = new URLSearchParams({
        input_token: accessToken,
        access_token: `${facebook.appId}|${facebook.appSecret}`,
      }).toString();
      const debugResponse = await fetch(debugUrl, { signal: AbortSignal.timeout(10_000) });
      if (!debugResponse.ok) throw new Error('FACEBOOK_TOKEN_DEBUG_FAILED');
      const debugPayload: any = await debugResponse.json();
      const debugData = debugPayload?.data || {};
      if (debugData.is_valid !== true || String(debugData.app_id || '') !== facebook.appId || !debugData.user_id) {
        throw new Error('FACEBOOK_TOKEN_REJECTED');
      }

      const profileUrl = new URL(`https://graph.facebook.com/${facebook.graphVersion}/me`);
      profileUrl.searchParams.set('fields', 'id,name,email,picture.width(256).height(256)');
      const userResponse = await fetch(profileUrl, {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      });
      if (!userResponse.ok) throw new Error('FACEBOOK_USERINFO_FAILED');
      const profile: any = await userResponse.json();
      const subject = String(profile.id || '');
      if (!subject || subject !== String(debugData.user_id) || !/^[A-Za-z0-9._-]{1,128}$/.test(subject)) {
        throw new Error('FACEBOOK_IDENTITY_INVALID');
      }
      const rawEmail = String(profile.email || '').trim().toLowerCase();
      const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail.slice(0, 254) : '';
      const displayName = String(profile.name || 'Client ZAYROVI').trim().slice(0, 100) || 'Client ZAYROVI';
      const rawAvatar = profile.picture?.data?.is_silhouette ? '' : String(profile.picture?.data?.url || '');
      const avatarUrl = rawAvatar.startsWith('https://') ? rawAvatar.slice(0, 1000) : '';
      const now = new Date().toISOString();
      const identityOwnerId = db.get<any>(`SELECT account_id FROM customer_auth_identities WHERE provider='FACEBOOK' AND provider_subject=?`, subject)?.account_id as string | undefined;

      // Facebook email is optional and is not used as proof to merge accounts. A
      // signed-in user may explicitly link; otherwise only the stable app-scoped ID
      // can reopen an existing Facebook account.
      let accountId = (state.account_id || identityOwnerId) as string | undefined;
      if (state.account_id && identityOwnerId && state.account_id !== identityOwnerId) {
        accountId = mergeAccounts(db, identityOwnerId, state.account_id);
      }
      if (!accountId) {
        accountId = `account_${randomUUID()}`;
        const emailOwner = email ? db.get<any>('SELECT id FROM customer_accounts WHERE email=? COLLATE NOCASE', email) : null;
        db.run(`INSERT INTO customer_accounts
          (id,display_name,email,avatar_url,status,last_login_at,created_at,updated_at)
          VALUES (?,?,?,?, 'ACTIVE',?,?,?)`, accountId, displayName, email && !emailOwner ? email : null, avatarUrl, now, now, now);
        enqueueWelcomeMail(db, accountId);
        notification(db, accountId, 'ACCOUNT', 'Bienvenue chez ZAYROVI', 'Votre compte Facebook est actif. Vous pouvez ajouter un téléphone à votre profil à tout moment.', '/compte');
      } else {
        const currentAccount = accountRow(db, accountId);
        if (!currentAccount) throw new Error('ACCOUNT_MERGE_FAILED');
        const emailOwner = email
          ? db.get<any>('SELECT id FROM customer_accounts WHERE email=? COLLATE NOCASE AND id!=?', email, accountId)
          : null;
        const nextEmail = !currentAccount.email && email && !emailOwner ? email : currentAccount.email;
        const nextAvatar = currentAccount.avatar_source === 'provider' ? currentAccount.avatar_url || avatarUrl : currentAccount.avatar_url;
        db.run(`UPDATE customer_accounts SET
          display_name=CASE WHEN display_name='' OR display_name='Client ZAYROVI' THEN ? ELSE display_name END,
          email=?,avatar_url=?,last_login_at=?,updated_at=? WHERE id=?`,
        displayName, nextEmail || null, nextAvatar, now, now, accountId);
      }
      db.run(`INSERT OR IGNORE INTO customer_auth_identities (id,account_id,provider,provider_subject,created_at)
        VALUES (?,?,'FACEBOOK',?,?)`, `identity_${randomUUID()}`, accountId, subject, now);
      assertActiveAccount(db, accountId);
      if (state.cart_session_id) db.attachCartToAccount(state.cart_session_id, accountId);
      const prior = resolveCustomer(db, req) as any;
      if (prior?.sessionId) db.run('DELETE FROM customer_sessions WHERE id=?', prior.sessionId);
      const session = createCustomerSession(db, accountId, req);
      setCustomerCookie(res, session.token);
      const returnTo = validReturnTo(state.return_to);
      if (state.native_handoff_id) {
        storeNativeHandoff(db, String(state.native_handoff_id), accountId, session);
        return res.redirect('/auth/native-done.html');
      }
      return res.redirect(`${returnTo}${returnTo.includes('?') ? '&' : '?'}customerAuth=facebook_success`);
    } catch (error) {
      console.error('[Customer Facebook OAuth]', error);
      return failure();
    }
  });

  router.post('/auth/logout', requireCustomer(db), (req, res) => {
    destroyCustomerSession(db, req);
    clearCustomerCookie(res);
    return res.json({ success: true });
  });

  router.delete('/account', requireCustomer(db), (req, res) => {
    if (String(req.body?.confirmation || '') !== 'SUPPRIMER') {
      return res.status(400).json({ success: false, code: 'DELETION_CONFIRMATION_REQUIRED', error: 'Confirmez explicitement la suppression du compte.' });
    }
    const account = customerFromRequest(req);
    db.transaction(() => {
      // Les commandes et documents comptables restent dissociés du compte pour
      // respecter les obligations opérationnelles; le profil, les identités OAuth,
      // sessions, adresses, favoris et données personnelles de compte sont supprimés.
      db.run('UPDATE orders SET account_id=NULL WHERE account_id=?', account.id);
      db.run('DELETE FROM story_interactions WHERE account_id=?', account.id);
      if (db.get<any>("SELECT 1 FROM sqlite_master WHERE type='table' AND name='assistant_feedback'")) {
        db.run('DELETE FROM assistant_feedback WHERE account_id=?', account.id);
      }
      if (db.get<any>("SELECT 1 FROM sqlite_master WHERE type='table' AND name='assistant_support_tickets'")) {
        db.run('DELETE FROM assistant_support_tickets WHERE account_id=?', account.id);
      }
      db.run('DELETE FROM customer_accounts WHERE id=?', account.id);
    });
    clearCustomerCookie(res);
    return res.json({ success: true, data: { deleted: true } });
  });

  router.get('/account/overview', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    res.setHeader('Cache-Control', 'private, no-store');
    syncStoryAlerts(db, account.id, new Date().toISOString(), req.get('Accept-Language')?.startsWith('ar') ? 'ar' : 'fr');
    const summary = db.get<any>(`SELECT COUNT(*) order_count,COALESCE(SUM(CASE WHEN status!='CANCELLED' THEN total_tnd ELSE 0 END),0) total_spent
      FROM orders WHERE account_id=?`, account.id);
    const unread = Number(db.get<any>('SELECT COUNT(*) count FROM customer_notifications WHERE account_id=? AND read_at IS NULL', account.id)?.count || 0);
    const addressCount = Number(db.get<any>('SELECT COUNT(*) count FROM customer_addresses WHERE account_id=?', account.id)?.count || 0);
    const favoriteCount = Number(db.get<any>('SELECT COUNT(*) count FROM customer_favorites WHERE account_id=?', account.id)?.count || 0);
    const cartCount = Number(db.get<any>('SELECT COALESCE(SUM(quantity),0) count FROM cart_items WHERE account_id=?', account.id)?.count || 0);
    const recentOrders = db.all<any>(`SELECT o.id,o.order_number,o.status,o.payment_status,o.total_tnd,o.created_at,
      (SELECT image_url FROM order_items WHERE order_id=o.id ORDER BY created_at LIMIT 1) image_url,
      (SELECT COUNT(*) FROM order_items WHERE order_id=o.id) item_count
      FROM orders o WHERE o.account_id=? ORDER BY o.created_at DESC LIMIT 3`, account.id);
    // Pending checkout and cancelled/refunded orders never populate the purchase shelf.
    const purchasedItems = db.all(`SELECT i.id, o.id AS orderId, i.product_name AS name, i.image_url AS imageUrl
      FROM orders o JOIN order_items i ON i.order_id=o.id
      WHERE o.account_id=? AND o.status NOT IN ('CANCELLED','REFUNDED','RETURNED')
        AND o.payment_status NOT IN ('REFUNDED','FAILED')
        AND (o.payment_status='PAID' OR o.status='DELIVERED')
      ORDER BY o.created_at DESC, i.created_at DESC, i.id LIMIT 4`, account.id);
    return res.json({ success: true, data: {
      account: publicAccount(accountRow(db, account.id)),
      counts: { orders: Number(summary?.order_count || 0), addresses: addressCount, favorites: favoriteCount, cartItems: cartCount, unreadNotifications: unread },
      totalSpent: Number(summary?.total_spent || 0),
      recentOrders,
      purchasedItems,
    } });
  });

  router.put('/account/profile', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const displayName = String(req.body?.displayName || '').trim().slice(0, 100);
    const email = req.body?.email ? String(req.body.email).trim().toLowerCase().slice(0, 254) : null;
    if (!displayName) return res.status(400).json({ success: false, error: 'Le nom est obligatoire.' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, error: 'Adresse e-mail invalide.' });
    const existingEmail = email ? db.get<any>('SELECT id FROM customer_accounts WHERE email=? COLLATE NOCASE AND id!=?', email, account.id) : null;
    if (existingEmail) return res.status(409).json({ success: false, error: 'Cette adresse e-mail est déjà utilisée.' });
    const current = accountRow(db, account.id);
    if (current?.password_hash && !email) return res.status(400).json({success:false,error:'Une adresse e-mail est nécessaire pour vous connecter avec votre mot de passe.'});
    const emailChanged = String(current?.email || '') !== String(email || '');
    db.run(`UPDATE customer_accounts SET display_name=?,email=?,email_verified_at=CASE WHEN ? THEN NULL ELSE email_verified_at END,
      marketing_opt_in=?,updated_at=? WHERE id=?`, displayName, email, emailChanged ? 1 : 0, req.body?.marketingOptIn ? 1 : 0, new Date().toISOString(), account.id);
    return res.json({ success: true, data: publicAccount(accountRow(db, account.id)) });
  });

  // The newsletter setting is a partial account write; never overwrite a name or email from a stale client.
  router.patch('/account/profile', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    res.set('Cache-Control', 'private, no-store');
    const consent = req.body?.marketingOptIn;
    if (typeof consent !== 'boolean') return res.status(400).json({ success: false, error: 'Préférence non valide.' });
    db.run('UPDATE customer_accounts SET marketing_opt_in=?,updated_at=? WHERE id=?', consent ? 1 : 0, new Date().toISOString(), account.id);
    return res.json({ success: true, data: publicAccount(accountRow(db, account.id)) });
  });

  router.get('/account/addresses', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    return res.json({ success: true, data: db.all<any>('SELECT * FROM customer_addresses WHERE account_id=? ORDER BY is_default DESC,created_at DESC', account.id) });
  });

  router.post('/account/addresses', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const address = validateAddress(req.body);
    if (!address) return res.status(400).json({ success: false, error: 'Complétez le destinataire, le téléphone, le gouvernorat et l’adresse.' });
    const now = new Date().toISOString();
    const count = Number(db.get<any>('SELECT COUNT(*) count FROM customer_addresses WHERE account_id=?', account.id)?.count || 0);
    const makeDefault = address.isDefault || count === 0;
    const id = `address_${randomUUID()}`;
    db.transaction(() => {
      if (makeDefault) db.run('UPDATE customer_addresses SET is_default=0,updated_at=? WHERE account_id=?', now, account.id);
      db.run(`INSERT INTO customer_addresses
        (id,account_id,label,recipient_name,phone,governorate,city,postal_code,address_line,delivery_notes,is_default,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`, id, account.id, address.label, address.recipientName, address.phone,
      address.governorate, address.city, address.postalCode, address.addressLine, address.deliveryNotes, makeDefault ? 1 : 0, now, now);
    });
    return res.status(201).json({ success: true, data: db.get<any>('SELECT * FROM customer_addresses WHERE id=?', id) });
  });

  router.put('/account/addresses/:id', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const existing = db.get<any>('SELECT * FROM customer_addresses WHERE id=? AND account_id=?', req.params.id, account.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Adresse introuvable.' });
    const address = validateAddress(req.body);
    if (!address) return res.status(400).json({ success: false, error: 'Adresse incomplète.' });
    const now = new Date().toISOString();
    const makeDefault = address.isDefault || Boolean(existing.is_default);
    db.transaction(() => {
      if (makeDefault) db.run('UPDATE customer_addresses SET is_default=0,updated_at=? WHERE account_id=?', now, account.id);
      db.run(`UPDATE customer_addresses SET label=?,recipient_name=?,phone=?,governorate=?,city=?,postal_code=?,
        address_line=?,delivery_notes=?,is_default=?,updated_at=? WHERE id=? AND account_id=?`, address.label, address.recipientName,
      address.phone, address.governorate, address.city, address.postalCode, address.addressLine, address.deliveryNotes,
      makeDefault ? 1 : 0, now, existing.id, account.id);
    });
    return res.json({ success: true, data: db.get<any>('SELECT * FROM customer_addresses WHERE id=?', existing.id) });
  });

  router.delete('/account/addresses/:id', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const existing = db.get<any>('SELECT * FROM customer_addresses WHERE id=? AND account_id=?', req.params.id, account.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Adresse introuvable.' });
    db.run('DELETE FROM customer_addresses WHERE id=? AND account_id=?', existing.id, account.id);
    if (existing.is_default) {
      const next = db.get<any>('SELECT id FROM customer_addresses WHERE account_id=? ORDER BY created_at DESC LIMIT 1', account.id);
      if (next) db.run('UPDATE customer_addresses SET is_default=1,updated_at=? WHERE id=?', new Date().toISOString(), next.id);
    }
    return res.json({ success: true });
  });

  router.get('/account/orders', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const rows = db.all<any>(`SELECT o.id,o.order_number,o.status,o.payment_status,o.payment_method,o.total_tnd,o.governorate,o.created_at,
      COALESCE((SELECT SUM(quantity) FROM order_items WHERE order_id=o.id),0) item_count,
      preview.image_url,preview.product_name AS preview_name,preview.requested_size AS preview_size
      FROM orders o LEFT JOIN order_items preview ON preview.id=(
        SELECT id FROM order_items WHERE order_id=o.id ORDER BY created_at,id LIMIT 1
      ) WHERE o.account_id=? ORDER BY o.created_at DESC,o.id DESC`, account.id);
    return res.json({ success: true, data: rows });
  });

  /*
   * Commerce Cycle (WP07, أمر المالك 09/12/2026): «Mes colis en France» — كل
   * طرود الحريف بصورة موحدة عبر طبقة CRM (order_parcels) — WHS لا يتصل بالتطبيق
   * مباشرة، والحالة تخرج من هنا فقط. العزل عبر account_id الخاص بالطلبية.
   */
  router.get('/account/parcels', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    return res.json({ success: true, data: { orders: customerParcelsView(db, account.id) } });
  });

  /*
   * Commerce Cycle (WP08): طلبات خدمة الحريف (صور إضافية، مراجعة، فحص، إرجاع،
   * إعادة تغليف، تجميع طرود) — تمر عبر CRM ثم إلى WHS عند الحاجة. لا أسعار:
   * أي خدمة مدفوعة تحتاج إعدادات تجارية معتمدة — الغائب غائب.
   */
  router.post('/account/service-requests', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const kind = String(req.body?.kind || '');
    if (!(SERVICE_REQUEST_KINDS as readonly string[]).includes(kind)) {
      return res.status(400).json({ success: false, code: 'SERVICE_REQUEST_KIND', error: 'نوع طلب غير معروف.' });
    }
    const orderId = typeof req.body?.orderId === 'string' && req.body.orderId ? req.body.orderId : null;
    if (orderId) {
      const order = db.get<any>('SELECT id FROM orders WHERE id=? AND account_id=?', orderId, account.id);
      if (!order) return res.status(404).json({ success: false, error: 'الطلبية لا تنتمي إلى حسابك.' });
    }
    const parcelId = typeof req.body?.parcelId === 'string' && req.body.parcelId ? req.body.parcelId : null;
    if (parcelId) {
      const parcel = db.get<any>(`SELECT p.id FROM order_parcels p JOIN orders o ON o.id=p.order_id
        WHERE p.id=? AND o.account_id=?`, parcelId, account.id);
      if (!parcel) return res.status(404).json({ success: false, error: 'الطرد لا ينتمي إلى حسابك.' });
    }
    const customer = referenceCustomerIdForAccount(db, account.id);
    if (!customer) {
      return res.status(409).json({ success: false, code: 'CUSTOMER_IDENTITY_MISSING', error: 'لا هوية حريف مرجعية مرتبطة بهذا الحساب بعد — الوصول عند اكتمال الربط.' });
    }
    const stamp = new Date().toISOString();
    const id = `srvreq_${randomUUID()}`;
    const requestNumber = nextSequenceNumber(db, 'service_request_number');
    db.run(`INSERT INTO customer_service_requests (id, request_number, customer_id, order_id, parcel_id, kind, note, status, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?, 'SUBMITTED', ?, ?)`,
    id, requestNumber, customer, orderId, parcelId, kind,
    String(req.body?.note || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 1000), stamp, stamp);
    return res.status(201).json({ success: true, data: db.get<any>('SELECT id, request_number, kind, status, created_at FROM customer_service_requests WHERE id=?', id) });
  });

  router.get('/account/service-requests', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const customer = referenceCustomerIdForAccount(db, account.id);
    if (!customer) return res.json({ success: true, data: [] });
    const rows = db.all<any>(`SELECT id, request_number, kind, status, decision_note, created_at, updated_at
      FROM customer_service_requests WHERE customer_id=? ORDER BY created_at DESC LIMIT 100`, customer);
    return res.json({ success: true, data: rows });
  });

  router.get('/account/orders/:id', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const order = db.get<any>('SELECT * FROM orders WHERE id=? AND account_id=?', req.params.id, account.id);
    if (!order) return res.status(404).json({ success: false, error: 'Commande introuvable.' });
    const payment = db.get<any>('SELECT * FROM payments WHERE order_id=?', order.id);
    const deliveryRow = db.get<any>('SELECT * FROM deliveries WHERE order_id=?', order.id);
    const trackingVisible = ['SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED'].includes(String(order.status));
    const delivery = deliveryRow ? {
      ...deliveryRow,
      carrier: trackingVisible ? deliveryRow.carrier : '',
      tracking_number: trackingVisible ? deliveryRow.tracking_number : '',
      tracking_url: trackingVisible ? deliveryRow.tracking_url : '',
      shipped_at: trackingVisible ? deliveryRow.shipped_at : null,
    } : null;
    const paidAmount = payment?.status === 'PAID' ? Number(payment.amount_tnd) : 0;
    const setting = (key: string) => String(db.get<any>('SELECT setting_value FROM settings WHERE setting_key=?', key)?.setting_value || '');
    return res.json({ success: true, data: {
      ...order,
      deposit_proof_path: undefined,
      paid_amount_tnd: paidAmount,
      remainder_tnd: Math.max(0, Math.round((Number(order.total_tnd) - paidAmount) * 1000) / 1000),
      items: db.all<any>('SELECT * FROM order_items WHERE order_id=? ORDER BY created_at', order.id),
      fulfillmentGroups: listFulfillmentGroups(db, order.id),
      history: db.all<any>('SELECT * FROM order_status_history WHERE order_id=? ORDER BY created_at', order.id),
      payment,
      transactions: db.all<any>(`SELECT id,transaction_number,provider,provider_reference,amount_tnd,currency,status,failure_reason,confirmed_at,created_at
        FROM payment_transactions WHERE order_id=? AND account_id=? ORDER BY created_at DESC`, order.id, account.id),
      proofs: db.all<any>(`SELECT id,original_name,mime_type,size_bytes,transfer_reference,status,submitted_at,reviewed_at,rejection_reason
        FROM payment_proofs WHERE order_id=? AND account_id=? ORDER BY submitted_at DESC`, order.id, account.id),
      invoice: db.get<any>(`SELECT id,invoice_number,status,issued_at FROM invoices WHERE order_id=? AND account_id=?`, order.id, account.id) || null,
      refunds: db.listOrderRefunds(order.id),
      refunded_tnd: db.orderRefundBalance(order.id).refundedTnd,
      delivery,
      paymentOptions: {
        choices: ['CARD','BANK_TRANSFER','POSTE'],
        cardGatewayAvailable: cardGatewayAvailable(),
        transfer: {
          companyName: setting('company_legal_name') || setting('company_name') || 'ZAYROVI',
          bankRib: setting('bank_rib'),
          posteAccount: setting('poste_account'),
          reviewDelay: setting('deposit_review_delay'),
        },
      },
    } });
  });

  router.post('/account/orders/:id/deposit/method', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const requested = String(req.body?.method || '').trim().toUpperCase();
    if (!['CARD','BANK_TRANSFER','POSTE'].includes(requested)) return res.status(400).json({ success: false, error: 'Choisissez carte bancaire, virement bancaire ou transfert postal.' });
    if (requested === 'BANK_TRANSFER' || requested === 'POSTE') {
      const settingKey = requested === 'POSTE' ? 'poste_account' : 'bank_rib';
      const coordinates = String(db.get<any>('SELECT setting_value FROM settings WHERE setting_key=?', settingKey)?.setting_value || '').trim();
      if (!coordinates) return res.status(503).json({ success: false, code: 'TRANSFER_DETAILS_UNAVAILABLE', error: 'Les coordonnées officielles de ce moyen de paiement ne sont pas encore publiées par ZAYROVI.' });
    }
    try {
      const selected = db.selectDepositMethod(req.params.id, requested as 'CARD' | 'BANK_TRANSFER' | 'POSTE', account.id);
      return res.json({ success: true, data: {
        method: requested,
        paymentStatus: selected.payment.status,
        quote: selected.quote,
        cardGatewayAvailable: cardGatewayAvailable(),
      } });
    } catch (error: any) {
      if (error?.message === 'ORDER_NOT_FOUND') return res.status(404).json({ success: false, error: 'Commande introuvable.' });
      return res.status(409).json({ success: false, error: 'Le mode de paiement ne peut plus être modifié pour cette commande.' });
    }
  });

  router.post('/account/orders/:id/payments/card/initiate', requireCustomer(db), async (req, res) => {
    const account = customerFromRequest(req);
    if (!cardGatewayAvailable()) return res.status(503).json({ success: false, code: 'CARD_GATEWAY_UNAVAILABLE', error: 'La passerelle carte n’est pas configurée. Aucun débit n’a été tenté.' });
    let created: any;
    try {
      created = db.createCardTransaction(req.params.id, account.id);
      if (created.reused) return res.json({ success: true, data: {
        payUrl: created.transaction.checkout_url,
        transactionNumber: created.transaction.transaction_number,
        amountTnd: created.transaction.amount_tnd,
        status: 'PENDING',
      } });
      const names = String(account.displayName || 'Client ZAYROVI').trim().split(/\s+/);
      const gateway = await initiateStripeCardPayment({
        orderId: String(created.order.id),
        orderNumber: String(created.order.order_number),
        transactionNumber: String(created.transaction.transaction_number),
        amountTnd: Number(created.transaction.amount_tnd),
        firstName: names.shift() || 'Client',
        lastName: names.join(' ') || 'ZAYROVI',
        phone: String(created.order.phone || account.phone || ''),
        email: String(created.order.contact_email || account.email || ''),
      });
      db.bindCardGatewayReference(created.transaction.id, gateway.paymentRef, gateway.payUrl);
      return res.status(201).json({ success: true, data: {
        payUrl: gateway.payUrl,
        transactionNumber: created.transaction.transaction_number,
        amountTnd: created.transaction.amount_tnd,
        status: 'PENDING',
      } });
    } catch (error: any) {
      if (created?.transaction?.id && !created?.reused) db.markCardTransactionFailed(created.transaction.id, error?.message || 'Gateway initiation failed');
      if (error?.message === 'ORDER_NOT_FOUND') return res.status(404).json({ success: false, error: 'Commande introuvable.' });
      if (error?.message === 'CARD_TRANSACTION_PENDING') return res.status(409).json({ success: false, error: 'Un démarrage de paiement est déjà en cours. Réessayez dans un instant.' });
      if (error?.message === 'PAYMENT_METHOD_NOT_SELECTABLE') return res.status(409).json({ success: false, error: 'Cette commande ne peut plus être payée.' });
      console.error('[Card initiation]', error);
      return res.status(502).json({ success: false, code: 'CARD_GATEWAY_ERROR', error: 'La passerelle carte n’a pas pu démarrer le paiement. Aucun succès n’a été enregistré.' });
    }
  });

  router.get('/account/orders/:id/payments/card/verify', requireCustomer(db), async (req, res) => {
    const account = customerFromRequest(req);
    const transactionNumber = String(req.query.transaction || '').trim();
    const transaction = db.get<any>(`SELECT t.*,o.order_number FROM payment_transactions t
      JOIN orders o ON o.id=t.order_id WHERE t.order_id=? AND t.account_id=? AND t.transaction_number=? AND t.provider='STRIPE'`,
    req.params.id, account.id, transactionNumber);
    if (!transaction) return res.status(404).json({ success: false, error: 'Transaction carte introuvable.' });
    if (transaction.status === 'PAID') return res.json({ success: true, data: { status: 'PAID', transactionNumber } });
    if (transaction.status === 'FAILED') return res.json({ success: true, data: { status: 'FAILED', transactionNumber } });
    if (!transaction.provider_reference) return res.status(409).json({ success: false, error: 'La passerelle n’a pas encore fourni de référence.' });
    try {
      const verification = await verifyStripeCardPayment({
        paymentRef: String(transaction.provider_reference),
        expectedAmountTnd: Number(transaction.amount_tnd),
        expectedOrderNumber: String(transaction.order_number),
        expectedTransactionNumber: String(transaction.transaction_number),
      });
      if (verification.state === 'PAID') {
        db.confirmCardTransaction(transaction.id, verification.auditPayload);
        await handoffConfirmedSourcingOrder(String(transaction.order_id));
      }
      else if (verification.state === 'FAILED') db.markCardTransactionFailed(transaction.id, 'Paiement carte refusé ou expiré.', verification.auditPayload);
      return res.json({ success: true, data: { status: verification.state, transactionNumber } });
    } catch (error) {
      console.error('[Card verification]', error);
      return res.status(502).json({ success: false, error: 'La vérification bancaire est temporairement indisponible.' });
    }
  });

  router.get('/account/payments', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const payments = db.all<any>(`SELECT p.id,p.payment_number,p.order_id,o.order_number,p.method,p.status,p.amount_tnd,p.currency,p.reference,
      p.provider,p.confirmed_at,p.created_at,p.updated_at FROM payments p JOIN orders o ON o.id=p.order_id
      WHERE o.account_id=? ORDER BY p.created_at DESC`, account.id);
    const transactions = db.all<any>(`SELECT t.id,t.transaction_number,t.payment_id,t.order_id,o.order_number,t.provider,t.provider_reference,
      t.amount_tnd,t.currency,t.status,t.failure_reason,t.confirmed_at,t.created_at FROM payment_transactions t JOIN orders o ON o.id=t.order_id
      WHERE t.account_id=? ORDER BY t.created_at DESC`, account.id);
    return res.json({ success: true, data: { payments, transactions } });
  });

  router.get('/account/invoices', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    return res.json({ success: true, data: db.all<any>(`SELECT i.id,i.invoice_number,i.order_id,o.order_number,i.status,i.issued_at
      FROM invoices i JOIN orders o ON o.id=i.order_id WHERE i.account_id=? ORDER BY i.issued_at DESC`, account.id) });
  });

  router.get('/account/tracking', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    return res.json({ success: true, data: db.all<any>(`SELECT d.id,d.order_id,o.order_number,o.status,d.status delivery_status,d.carrier,
      d.tracking_number,d.tracking_url,d.shipped_at,d.expected_at,d.delivered_at FROM deliveries d JOIN orders o ON o.id=d.order_id
      WHERE o.account_id=? AND o.status IN ('SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED')
        AND d.tracking_number!='' ORDER BY d.shipped_at DESC`, account.id) });
  });

  router.get('/account/security', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const row = accountRow(db, account.id);
    return res.json({ success: true, data: {
      emailVerified: Boolean(row?.email_verified_at), phoneVerified: Boolean(row?.phone_verified_at),
      hasPassword: Boolean(row?.password_hash),
      identities: db.all<any>('SELECT provider,created_at FROM customer_auth_identities WHERE account_id=? ORDER BY created_at', account.id),
      activeSessions: Number(db.get<any>('SELECT COUNT(*) count FROM customer_sessions WHERE account_id=? AND expires_at>?', account.id, new Date().toISOString())?.count || 0),
      lastLoginAt: row?.last_login_at || null,
    } });
  });

  router.get('/account/preferences', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const preferences = db.get<any>('SELECT * FROM customer_preferences WHERE account_id=?', account.id);
    return res.json({ success: true, data: preferences || {
      account_id: account.id, dark_mode: 0, order_updates: 1, payment_updates: 1, shipping_updates: 1, invoice_updates: 1,
    } });
  });

  router.put('/account/preferences', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const previous = db.get<any>('SELECT * FROM customer_preferences WHERE account_id=?', account.id);
    const keys = ['darkMode','orderUpdates','paymentUpdates','shippingUpdates','invoiceUpdates'];
    if (keys.some(key => req.body?.[key] !== undefined && typeof req.body[key] !== 'boolean')) return res.status(400).json({ success: false, error: 'Préférence invalide.' });
    const columns: Record<string,string> = { darkMode:'dark_mode', orderUpdates:'order_updates', paymentUpdates:'payment_updates', shippingUpdates:'shipping_updates', invoiceUpdates:'invoice_updates' };
    const value = (key: string, fallback = true) => req.body?.[key] === undefined ? (previous?.[columns[key]] ?? (fallback ? 1 : 0)) : (req.body[key] ? 1 : 0);
    const now = new Date().toISOString();
    db.run(`INSERT INTO customer_preferences (account_id,dark_mode,order_updates,payment_updates,shipping_updates,invoice_updates,updated_at)
      VALUES (?,?,?,?,?,?,?) ON CONFLICT(account_id) DO UPDATE SET dark_mode=excluded.dark_mode,order_updates=excluded.order_updates,
      payment_updates=excluded.payment_updates,shipping_updates=excluded.shipping_updates,invoice_updates=excluded.invoice_updates,updated_at=excluded.updated_at`,
    account.id, value('darkMode', false), value('orderUpdates'), value('paymentUpdates'), value('shippingUpdates'), value('invoiceUpdates'), now);
    return res.json({ success: true, data: db.get<any>('SELECT * FROM customer_preferences WHERE account_id=?', account.id) });
  });

  // ===== Justificatif du virement bancaire/postal (upload != paiement) =====
  const proofUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  });
  const PROOF_SIGNATURES: Array<{ ext: string; mime: string; test: (b: Buffer) => boolean }> = [
    { ext: 'jpg', mime: 'image/jpeg', test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
    { ext: 'png', mime: 'image/png', test: (b) => b.length > 8 && b.readUInt32BE(0) === 0x89504e47 },
    { ext: 'pdf', mime: 'application/pdf', test: (b) => b.length > 5 && b.toString('ascii', 0, 5) === '%PDF-' },
  ];

  router.post('/account/orders/:id/deposit-proof', requireCustomer(db), proofUpload.single('proof'), (req: Request, res) => {
    const account = customerFromRequest(req);
    const order = db.get<any>('SELECT id,account_id,status,payment_status,payment_method,deposit_status,order_number FROM orders WHERE id=?', req.params.id);
    if (!order || order.account_id !== account.id) return res.status(404).json({ success: false, error: 'Commande introuvable.' });
    if (order.status !== 'AWAITING_DEPOSIT' || !['BANK_TRANSFER','POSTE'].includes(String(order.payment_method))
      || !['PENDING','FAILED','REJECTED'].includes(String(order.payment_status))) {
      return res.status(409).json({ success: false, error: 'Cette commande n’accepte pas de justificatif de virement.' });
    }
    const coordinateKey = order.payment_method === 'POSTE' ? 'poste_account' : 'bank_rib';
    const coordinates = String(db.get<any>('SELECT setting_value FROM settings WHERE setting_key=?', coordinateKey)?.setting_value || '').trim();
    if (!coordinates) return res.status(503).json({ success: false, code: 'TRANSFER_DETAILS_UNAVAILABLE', error: 'Les coordonnées officielles de ce moyen de paiement ne sont pas publiées.' });
    const transferReference = String(req.body?.transferReference || '').trim().slice(0, 120);
    if (!transferReference) return res.status(400).json({ success: false, error: 'Indiquez la référence du virement ou du versement postal.' });
    const file = req.file;
    if (!file || !file.buffer?.length) return res.status(400).json({ success: false, error: 'Fichier de preuve manquant (JPG, PNG ou PDF, 10 Mo max).' });
    const signature = PROOF_SIGNATURES.find((candidate) => candidate.test(file.buffer));
    if (!signature) return res.status(415).json({ success: false, error: 'Format non supporté : JPG, PNG ou PDF uniquement.' });

    const filename = `${order.id}-${Date.now()}-${randomInt(1000, 9999)}.${signature.ext}`;
    // P0: proofs are written under the ERP private root (never reachable by URL).
    const absolute = path.join(depositWriteDir(), filename);
    fs.writeFileSync(absolute, file.buffer);
    try {
      const updated = db.attachDepositProof(order.id, {
        path: absolute,
        accountId: account.id,
        originalName: file.originalname || filename,
        mimeType: signature.mime,
        sizeBytes: file.size,
        transferReference,
      });
      // تنبيه بريدي اختياري للإدارة (وصل جديد بانتظار المراجعة) — لا يُفشل الطلب إن تعذّر
      const alertEmail = String(db.get<any>("SELECT setting_value FROM settings WHERE setting_key='admin_alert_email'")?.setting_value || '').trim();
      if (alertEmail) {
        void sendMail({
          to: alertEmail,
          subject: `🔔 Acompte à vérifier — commande ${order.order_number}`,
          html: `<p>Un justificatif vient d'être téléversé pour la commande <strong>${order.order_number}</strong> (${Number(updated.order.deposit_amount_tnd).toFixed(3)} DT).</p><p>Ouvrez le tableau des commandes pour le vérifier.</p>`,
        }).catch(() => undefined);
      }
      res.json({ success: true, data: { paymentStatus: updated.order.payment_status, proofStatus: updated.proof.status, submittedAt: updated.proof.submitted_at } });
    } catch (error: any) {
      fs.rmSync(absolute, { force: true });
      res.status(error?.message === 'DEPOSIT_NOT_SUBMITTABLE' ? 409 : 500).json({ success: false, error: 'La preuve n’a pas pu être enregistrée.' });
    }
  });

  // ===== تحميل الفاتورة الإلكترونية (مالك الطلب فقط) =====
  router.get('/account/orders/:id/invoice', requireCustomer(db), (req: Request, res) => {
    const account = customerFromRequest(req);
    const order = db.get<any>('SELECT id,account_id FROM orders WHERE id=?', req.params.id);
    if (!order || order.account_id !== account.id) return res.status(404).json({ success: false, error: 'Commande introuvable.' });
    const invoice = db.get<any>("SELECT * FROM invoices WHERE order_id=? AND account_id=? AND status='ISSUED'", order.id, account.id);
    if (!invoice?.invoice_number || !invoice?.file_path) return res.status(404).json({ success: false, error: 'Facture non émise ou fichier pas encore disponible.' });
    // P0: the path comes from the invoice row (never from the URL) and must sit inside a
    // private invoice root. The access is recorded (DOWNLOAD / ACCESS_DENIED) in the ERP audit.
    const target = invoiceAbsolutePath(String(invoice.invoice_number));
    const served = servePrivateDocument(db, req, res, {
      filePath: target, allowedRoots: invoiceRoots(), module: 'INVOICES',
      resourceType: 'invoice', resourceId: invoice.id, contentType: 'application/pdf',
      filename: String(invoice.invoice_number).replace(/[^A-Z0-9-]/gi, '') + '.pdf',
    });
    if (served.served) return;
    return res.status(served.status).json({ success: false, code: served.code, error: served.message });
  });

  /**
   * Lien de téléchargement court pour le PDF, afin que le téléphone puisse
   * l'ouvrir dans son lecteur : un lien `Linking.openURL` ne porte pas d'en-tête
   * d'authentification. Le jeton est signé (HMAC), lié à LA facture et expire en
   * dix minutes ; il n'ouvre rien d'autre.
   */
  router.post('/account/orders/:id/invoice/link', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const order = db.get<any>('SELECT id,account_id FROM orders WHERE id=?', req.params.id);
    if (!order || order.account_id !== account.id) return res.status(404).json({ success: false, error: 'Commande introuvable.' });
    const invoice = db.get<any>("SELECT id,file_path FROM invoices WHERE order_id=? AND account_id=? AND status='ISSUED'", order.id, account.id);
    if (!invoice) return res.status(404).json({ success: false, error: 'Facture non émise pour cette commande.' });
    if (!invoice.file_path) return res.status(409).json({ success: false, code: 'INVOICE_PDF_NOT_READY', error: 'Le PDF de la facture est en préparation.' });
    const expiresAt = Date.now() + 10 * 60_000;
    const signature = createHmac('sha256', requireCustomerAuthSecret()).update(`${invoice.id}.${expiresAt}`).digest('base64url');
    res.set('Cache-Control', 'private, no-store');
    return res.json({ success: true, data: { url: `/api/customer/public/invoices/${invoice.id}/${expiresAt}.${signature}`, expiresAt: new Date(expiresAt).toISOString() } });
  });

  // Sans session : le jeton EST la capacité, bornée dans le temps et à une facture.
  router.get('/public/invoices/:invoiceId/:token', (req, res) => {
    const invoice = db.get<any>("SELECT id,account_id,file_path,invoice_number FROM invoices WHERE id=? AND status='ISSUED'", req.params.invoiceId);
    if (!invoice) {
      return res.status(404).json({ success: false, error: 'Facture introuvable.' });
    }
    const match = /^(\d{10,16})\.([A-Za-z0-9_-]{20,})$/.exec(String(req.params.token));
    if (!match) return res.status(403).json({ success: false, error: 'Lien de téléchargement invalide.' });
    const expiresAt = Number(match[1]);
    if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
      return res.status(410).json({ success: false, code: 'INVOICE_LINK_EXPIRED', error: 'Ce lien a expiré. Ouvrez la commande pour en demander un nouveau.' });
    }
    const expected = createHmac('sha256', requireCustomerAuthSecret()).update(`${invoice.id}.${expiresAt}`).digest('base64url');
    const given = match[2];
    const valid = given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
    if (!valid) return res.status(403).json({ success: false, error: 'Lien de téléchargement invalide.' });
    if (!invoice.file_path) return res.status(404).json({ success: false, error: 'Le PDF de la facture est en préparation.' });
    const served = servePrivateDocument(db, req, res, {
      filePath: invoiceAbsolutePath(String(invoice.invoice_number)), allowedRoots: invoiceRoots(), module: 'INVOICES',
      resourceType: 'invoice', resourceId: invoice.id, contentType: 'application/pdf',
      filename: String(invoice.invoice_number).replace(/[^A-Z0-9-]/gi, '') + '.pdf',
    });
    if (served.served) return;
    return res.status(served.status).json({ success: false, code: served.code, error: served.message });
  });

  router.get('/account/favorites', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    return res.json({ success: true, data: db.all<any>('SELECT * FROM customer_favorites WHERE account_id=? ORDER BY created_at DESC', account.id) });
  });

  router.post('/account/favorites', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const productId = req.body?.productId ? String(req.body.productId) : null;
    const product = productId
      ? db.get<any>(`SELECT * FROM products WHERE id=? AND ${availableProductSql('products')}`, productId, ...availableProductParams(new Date().toISOString()))
      : null;
    const sourceUrl = String(req.body?.sourceUrl || product?.source_url || '').trim().slice(0, 2000);
    const title = String(req.body?.title || product?.name || '').trim().slice(0, 250);
    if (!title || (!sourceUrl && !product)) return res.status(400).json({ success: false, error: 'Produit favori invalide.' });
    const existing = product
      ? db.get<any>('SELECT * FROM customer_favorites WHERE account_id=? AND product_id=?', account.id, product.id)
      : db.get<any>('SELECT * FROM customer_favorites WHERE account_id=? AND source_url=?', account.id, sourceUrl);
    if (existing) return res.json({ success: true, data: existing });
    const id = `favorite_${randomUUID()}`;
    try {
      db.run(`INSERT INTO customer_favorites (id,account_id,product_id,source_url,title,image_url,price_tnd,created_at)
        VALUES (?,?,?,?,?,?,?,?)`, id, account.id, product?.id || null, sourceUrl, title,
      String(req.body?.imageUrl || product?.image || '').slice(0, 2000), Number(req.body?.priceTND ?? product?.final_price) || null, new Date().toISOString());
    } catch (error: any) {
      // 16/11 : deux appuis simultanés sur le même cœur — on renvoie le favori déjà créé, jamais un 500.
      if (!String(error?.code || '').startsWith('SQLITE_CONSTRAINT')) throw error;
      const raced = product
        ? db.get<any>('SELECT * FROM customer_favorites WHERE account_id=? AND product_id=?', account.id, product.id)
        : db.get<any>("SELECT * FROM customer_favorites WHERE account_id=? AND source_url=? AND source_url<>''", account.id, sourceUrl);
      if (raced) return res.json({ success: true, data: raced });
      return res.status(409).json({ success: false, error: 'Favori déjà enregistré.' });
    }
    return res.status(201).json({ success: true, data: db.get<any>('SELECT * FROM customer_favorites WHERE id=?', id) });
  });

  router.delete('/account/favorites/:id', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const removed = db.run('DELETE FROM customer_favorites WHERE id=? AND account_id=?', req.params.id, account.id).changes;
    return removed ? res.json({ success: true }) : res.status(404).json({ success: false, error: 'Favori introuvable.' });
  });

  router.get('/account/notifications', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    res.setHeader('Cache-Control', 'private, no-store');
    syncStoryAlerts(db, account.id, new Date().toISOString(), req.get('Accept-Language')?.startsWith('ar') ? 'ar' : 'fr');
    return res.json({ success: true, data: db.all<any>('SELECT * FROM customer_notifications WHERE account_id=? ORDER BY created_at DESC LIMIT 100', account.id) });
  });

  router.put('/account/notifications/read', requireCustomer(db), (req, res) => {
    const account = customerFromRequest(req);
    const now = new Date().toISOString();
    if (req.body?.id) db.run('UPDATE customer_notifications SET read_at=? WHERE id=? AND account_id=?', now, String(req.body.id), account.id);
    else db.run('UPDATE customer_notifications SET read_at=? WHERE account_id=? AND read_at IS NULL', now, account.id);
    return res.json({ success: true });
  });

  /**
   * Inscription d'un appareil aux notifications push.
   *
   * ── Volontairement SANS `requireCustomer` ────────────────────────────────
   * Exiger une session connectée rendait muette la notification la plus
   * attendue : celle de la commande passée EN VISITEUR. L'appareil est donc
   * enregistré d'abord avec son identifiant de session, puis rattaché au
   * compte dès que la personne se connecte.
   *
   * ── Ce que la réponse dit ────────────────────────────────────────────────
   * `pushEnabled` vient du SERVEUR (`pushConfigured()`), pas de l'appareil :
   * l'application doit pouvoir afficher « les notifications ne sont pas encore
   * activées » au lieu de faire croire qu'un jeton enregistré suffit à être
   * prévenu. C'est la même règle que `google.enabled` sur les fournisseurs.
   */
  router.post('/account/devices', optionalCustomer(db), (req, res) => {
    const token = String(req.body?.token || '').trim();
    if (!token || token.length > 4096) {
      return res.status(400).json({ success: false, code: 'PUSH_TOKEN_INVALID', error: 'Jeton d\'appareil invalide.' });
    }
    const current = resolveCustomer(db, req) as { id?: string; sessionId?: string } | null | undefined;
    const accountId = current?.id ? String(current.id) : null;
    const sessionId = String(req.body?.sessionId || current?.sessionId || '').trim();
    try {
      const deviceId = registerPushDevice(db, {
        token,
        platform: String(req.body?.platform || 'android'),
        locale: String(req.body?.locale || 'fr'),
        accountId,
        sessionId,
      });
      // Un appareil inscrit AVANT la connexion gardait `account_id` NULL. Le
      // rattacher maintenant rattrape ce cas sans attendre une réinscription.
      if (accountId && sessionId) attachDevicesToAccount(db, sessionId, accountId);
      return res.json({
        success: true,
        data: { deviceId, attached: Boolean(accountId), pushEnabled: pushConfigured() },
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        code: 'PUSH_REGISTER_FAILED',
        error: String(error?.message || 'Inscription impossible.'),
      });
    }
  });

  /** Retrait volontaire : désactivation, jamais effacement (traçabilité). */
  router.delete('/account/devices', optionalCustomer(db), (req, res) => {
    revokePushDevice(db, String(req.body?.token || ''));
    return res.json({ success: true });
  });

  return router;
}

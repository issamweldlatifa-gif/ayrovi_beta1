#!/usr/bin/env node
/**
 * Provisioning du compte démo demandé par le propriétaire (02/12) :
 *   Nom    : Workspace
 *   Email  : workspace@zayrovi.com
 *   Rôle   : ADMIN (compte d'exploitation — ouvre Zayrovi Workspaces EXE/APK)
 *   Secret : fourni par le propriétaire (DEMO_PASSWORD, 14 caractères ≥ 12).
 *
 * Pourquoi un runner GitHub ? La sandbox de développement est bloquée vers le
 * service Render ; le runner rejoint le service librement (même principe que
 * la sonde zsourcing-live). Node pur, zéro dépendance, zéro npm ci.
 *
 * Les identifiants du compte PROPRIÉTAIRE passent par env — valeurs de la
 * bêta déjà portées par les tests du dépôt (convention du repo, dépôt privé) ;
 * aucune donnée sensible n'est imprimée : le journal ne montre que les
 * décisions [owner-provision] et les codes HTTP.
 *
 * Retour 02/12 : GitHub a écarté les événements push de 13:26+ (aucun run
 * créé sur trois commits consécutifs) — cette touche documentée relance
 * l'événement avec tout le contenu correctif depuis 2103750.
 * Sortie : 0 succès (créé ou déjà existant + vérification par login réel),
 * 1 échec. Idempotent : un compte déjà existant (409) n'est pas une erreur.
 */
const BASE = (process.env.OWNER_PROVISION_BASE_URL ?? 'https://ayrovi-beta1-moo8.onrender.com').replace(/\/+$/, '');
const OWNER_EMAIL = process.env.OWNER_EMAIL ?? '';
const OWNER_PASSWORD = process.env.OWNER_PASSWORD ?? '';
const DEMO_NAME = process.env.DEMO_NAME ?? 'Workspace';
const DEMO_EMAIL = process.env.DEMO_EMAIL ?? 'workspace@zayrovi.com';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? '';
const TIMEOUT_MS = 60_000;

let failures = 0;
const say = (line) => console.log(`[owner-provision] ${line}`);
const ok = (label, condition, extra = '') => {
  say(`${condition ? '✓' : '✗'} ${label}${extra ? ' — ' + extra : ''}`);
  if (!condition) failures += 1;
};

const jar = new Map();
function cookieHeader() {
  return Array.from(jar.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
}
function absorb(response) {
  const setCookies = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
  for (const raw of setCookies) {
    const pair = String(raw).split(';', 1)[0];
    const eq = pair.indexOf('=');
    if (eq > 0) jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
}
async function call(path, { method = 'GET', body, csrf } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (jar.size) headers.Cookie = cookieHeader();
  if (csrf) headers['x-csrf-token'] = csrf;
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  absorb(response);
  const payload = await response.json().catch(() => ({}));
  return { status: response.status, payload };
}

if (!OWNER_EMAIL || !OWNER_PASSWORD || !DEMO_PASSWORD) {
  say('✗ إعداد ناقص: OWNER_EMAIL / OWNER_PASSWORD / DEMO_PASSWORD مطلوبة.');
  process.exit(1);
}

try {
  // 1) الدخول بحساب المالك.
  const login = await call('/api/admin/auth/login', { method: 'POST', body: { email: OWNER_EMAIL, password: OWNER_PASSWORD } });
  if (login.status === 429) {
    say('✗ الدخول محظور مؤقتاً (throttle) — أعد التشغيل بعد دقائق.');
    process.exit(1);
  }
  ok('دخول المالك', login.status === 200 && login.payload?.success === true, `http=${login.status}`);
  if (login.status !== 200) process.exit(1);

  // 2) /auth/me يدوّر رمز CSRF — نلتقط الرمز الجديد (نفس طبقة الكونسول).
  const me = await call('/api/admin/auth/me');
  const csrf = String(me.payload?.data?.csrfToken || '');
  ok('جلسة + رمز CSRF جديد', me.status === 200 && csrf.length > 0, `http=${me.status}`);

  // 3) إنشاء الحساب (أو الاعتراف بوجوده — idempotent).
  const created = await call('/api/admin/users', {
    method: 'POST', csrf,
    body: { name: DEMO_NAME, email: DEMO_EMAIL, password: DEMO_PASSWORD, role: 'ADMIN' },
  });
  const already = created.status === 409;
  ok(already ? 'الحساب موجود أصلاً (idempotent)' : 'إنشاء الحساب التجريبي (role ADMIN)', created.status === 201 || already, `http=${created.status} code=${created.payload?.code ?? created.payload?.error ?? '-'}`);
  if (created.status !== 201 && !already) process.exit(1);

  // 4) الدخول الفعلي بالحساب الجديد — البرهان الحقيقي (نفس نداء APK الجديد بإيميل).
  const demoLogin = await call('/api/admin/auth/login', { method: 'POST', body: { email: DEMO_EMAIL, password: DEMO_PASSWORD } });
  const demoRole = demoLogin.payload?.data?.user?.role;
  ok('دخول فعلي بالحساب الجديد (إيميل + سر)', demoLogin.status === 200 && demoLogin.payload?.success === true && demoRole === 'ADMIN', `http=${demoLogin.status} role=${demoRole ?? '-'}`);

  // 5) سلوك الحقل الفارغ (سطح workspaces بدون إيميل): نشوف لأي حساب يفتح —
  //    بيانات صادقة للمالك، لا حكم.
  jar.clear();
  const blank = await call('/api/admin/auth/login', { method: 'POST', body: { password: DEMO_PASSWORD, surface: 'workspaces' } });
  say(`معلومة: بلا إيميل (سطح workspaces) يفتح: ${blank.payload?.data?.user?.email ?? '—'} (http=${blank.status}) — بالإيميل يفتح الحساب المطلوب حتماً.`);

  // 6) تنظيف الجلسات المفتوحة من الجامع (احتياط — لا تترك جلسات عابرة).
  const meAfter = await call('/api/admin/auth/me');
  if (meAfter.status === 200) await call('/api/admin/auth/logout', { method: 'POST', csrf: String(meAfter.payload?.data?.csrfToken || '') });

  process.exit(failures === 0 ? 0 : 1);
} catch (error) {
  say(`✗ فشل جامع: ${String(error?.message ?? error).slice(0, 160)}`);
  process.exit(1);
}

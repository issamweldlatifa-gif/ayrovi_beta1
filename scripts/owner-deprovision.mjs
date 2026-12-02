#!/usr/bin/env node
/**
 * Deprovisioning du compte démo (propriétaire : « من بعد تو نفسخو » —
 * après la vérification, le compte est retiré).
 *
 * Ce que « retirer » veut dire honnêtement : le serveur n'expose pas de
 * DELETE sur /api/admin/users — la voie officielle est la DÉSACTIVATION
 * (PUT /users/:id {active:false}), qui ferme immédiatement toutes les
 * sessions du compte (comportement documenté de la console). La preuve est
 * faite ici : un login avec les identifiants démo doit revenir 401.
 *
 * Déclenchement : toute touche sur ce script ou son workflow (le dispatch
 * manuel n'est pas accessible à l'agent). Le secret du propriétaire ne passe
 * jamais par le chat : OWNER_PASSWORD vient des secrets du dépôt.
 * Annotations GitHub pour chaque décision — lisibles depuis la sandbox.
 */
const BASE = (process.env.OWNER_PROVISION_BASE_URL ?? 'https://ayrovi-beta1-moo8.onrender.com').replace(/\/+$/, '');
const OWNER_EMAIL = process.env.OWNER_EMAIL ?? '';
const OWNER_PASSWORD = process.env.OWNER_PASSWORD ?? '';
const DEMO_EMAIL = process.env.DEMO_EMAIL ?? 'workspace@zayrovi.com';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? '54255849@####';
const TIMEOUT_MS = 60_000;

let failures = 0;
const say = (line) => {
  console.log(`[owner-deprovision] ${line}`);
  console.log(`::notice title=owner-deprovision::${line.replace(/%/g, '').slice(0, 180)}`);
};
const fatal = (line) => {
  console.log(`[owner-deprovision] ✗ ${line}`);
  console.log(`::error title=owner-deprovision-fatal::${line.replace(/%/g, '').slice(0, 180)}`);
};
const ok = (label, condition, extra = '') => {
  say(`${condition ? '✓' : '✗'} ${label}${extra ? ' — ' + extra : ''}`);
  if (!condition) failures += 1;
};

const jar = new Map();
const cookieHeader = () => Array.from(jar.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
function absorb(response) {
  const setCookies = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
  for (const raw of setCookies) {
    const pair = String(raw).split(';', 1)[0];
    const eq = pair.indexOf('=');
    if (eq > 0) jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
}
async function callOnce(path, { method = 'GET', body, csrf } = {}) {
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
async function call(path, options = {}) {
  try {
    const result = await callOnce(path, options);
    if ([502, 503, 504].includes(result.status) && !options._retried) {
      say(`الخدمة تبرد (http=${result.status}) — نجرب بعد 20 ثانية.`);
      await new Promise((resolve) => setTimeout(resolve, 20_000));
      return callOnce(path, { ...options, _retried: true });
    }
    return result;
  } catch (error) {
    if (!options._retried) {
      say(`الشبكة ما وصلتش (${String(error?.message ?? error).slice(0, 80)}) — نجرب بعد 20 ثانية.`);
      await new Promise((resolve) => setTimeout(resolve, 20_000));
      return callOnce(path, { ...options, _retried: true });
    }
    throw error;
  }
}

if (!OWNER_EMAIL || !OWNER_PASSWORD) {
  fatal('إعداد ناقص: OWNER_EMAIL / OWNER_PASSWORD (سكرتات المستودع).');
  process.exit(1);
}

try {
  const login = await call('/api/admin/auth/login', { method: 'POST', body: { email: OWNER_EMAIL, password: OWNER_PASSWORD } });
  ok('دخول المالك', login.status === 200 && login.payload?.success === true, `http=${login.status}`);
  if (login.status !== 200) process.exit(1);

  const me = await call('/api/admin/auth/me');
  const csrf = String(me.payload?.data?.csrfToken || '');
  ok('جلسة + رمز CSRF', me.status === 200 && csrf.length > 0, `http=${me.status}`);

  const list = await call('/api/admin/users', { csrf });
  const account = Array.isArray(list.payload?.data)
    ? list.payload.data.find((row) => String(row.email).toLowerCase() === DEMO_EMAIL.toLowerCase())
    : null;
  if (!account?.id) {
    say(`معلومة: الحساب ${DEMO_EMAIL} غير موجود أصلاً — لا شيء لنفسخو (نجاح).`);
    process.exit(0);
  }

  const deactivated = await call(`/api/admin/users/${account.id}`, {
    method: 'PUT', csrf,
    body: { active: false },
  });
  ok('إيقاف الحساب التجريبي (active=false — الجلسات تغلق فوراً)', deactivated.status === 200, `http=${deactivated.status} code=${deactivated.payload?.error ?? '-'}`);

  // البرهان: الدخول بالحساب الموقوف لازم يرجّع 401.
  jar.clear();
  const proof = await call('/api/admin/auth/login', { method: 'POST', body: { email: DEMO_EMAIL, password: DEMO_PASSWORD } });
  ok('الدخول بالحساب الموقوف مرفوض (401) — النفسخ ثابت', proof.status === 401, `http=${proof.status}`);

  process.exit(failures === 0 ? 0 : 1);
} catch (error) {
  fatal(`فشل جامع: ${String(error?.message ?? error).slice(0, 150)}`);
  process.exit(1);
}

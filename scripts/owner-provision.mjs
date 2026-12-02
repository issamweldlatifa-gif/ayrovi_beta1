#!/usr/bin/env node
/**
 * Provisioning du compte démo demandé par le propriétaire (02/12) :
 *   Nom    : Workspace
 *   Email  : workspace@zayrovi.com
 *   Rôle   : ADMIN (compte d'exploitation — ouvre Zayrovi Workspaces EXE/APK)
 *   Secret : fourni par le propriétaire (dans l'env du workflow).
 *
 * v2 (02/12, après le premier run en échec dont le journal brut est illisible
 * depuis la sandbox) ; le propriétaire a transféré OWNER_PASSWORD dans les
 * secrets du dépôt — ce re-déclenchement provisionne le compte démo et le
 * PROUVE par un login réel (annotations pour chaque décision) :
 *  • chaque décision devient une ANNOTATION GitHub (`::notice` / `::error`) —
 *    lisibles depuis la sandbox via l'API check-runs, contrairement aux logs ;
 *  • CRÉER-OU-ACTUALISER : si l'email existe déjà (409 — le propriétaire a
 *    peut-être créé le compte lui-même avec un autre secret), le compte est
 *    trouvé via GET /users puis actualisé (PUT /users/:id : secret demandé,
 *    rôle ADMIN, actif) — puis PROUVÉ par un login réel ;
 *  • un service Render froid ou un throttle sont nommés explicitement (429) ;
 *  • idempotent, sans session résiduelle, sans écriture dans le dépôt.
 */
const BASE = (process.env.OWNER_PROVISION_BASE_URL ?? 'https://ayrovi-beta1-moo8.onrender.com').replace(/\/+$/, '');
const OWNER_EMAIL = process.env.OWNER_EMAIL ?? '';
const OWNER_PASSWORD = process.env.OWNER_PASSWORD ?? '';
const DEMO_NAME = process.env.DEMO_NAME ?? 'Workspace';
const DEMO_EMAIL = process.env.DEMO_EMAIL ?? 'workspace@zayrovi.com';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? '';
const TIMEOUT_MS = 60_000;

let failures = 0;
const say = (line) => {
  console.log(`[owner-provision] ${line}`);
  console.log(`::notice title=owner-provision::${line.replace(/%/g, '').slice(0, 180)}`);
};
const fatal = (line) => {
  console.log(`[owner-provision] ✗ ${line}`);
  console.log(`::error title=owner-provision-fatal::${line.replace(/%/g, '').slice(0, 180)}`);
};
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
/** Service froid (Render) → un essai de plus après 20 s ; le throttle est nommé. */
async function call(path, options = {}) {
  try {
    const result = await callOnce(path, options);
    if ((result.status === 502 || result.status === 503 || result.status === 504) && !options._retried) {
      say(`الخدمة تبرد أو تعاود تبدا (http=${result.status}) — نجرب بعد 20 ثانية.`);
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

if (!OWNER_EMAIL || !OWNER_PASSWORD || !DEMO_PASSWORD) {
  fatal('إعداد ناقص: OWNER_EMAIL / OWNER_PASSWORD / DEMO_PASSWORD مطلوبة.');
  process.exit(1);
}

try {
  // 1) الدخول بحساب المالك.
  const loginBody = { email: OWNER_EMAIL, password: OWNER_PASSWORD };
  // Second facteur OPTIONAL (secret OWNER_SECOND_FACTOR — code de récupération
  // ou TOTP frais) : envoyé tel quel dans le champ `otp` du endpoint standard.
  // Vide → comportement inchangé. Jamais de secret brut dans les annotations.
  const secondFactor = String(process.env.OWNER_SECOND_FACTOR ?? '').trim();
  if (secondFactor) loginBody.otp = secondFactor;
  const login = await call('/api/admin/auth/login', { method: 'POST', body: loginBody });
  if (login.status === 429) {
    fatal('الدخول محظور مؤقتاً (throttle) — أعد تشغيل الworkflow بعد دقائق.');
    process.exit(1);
  }
  const reason = String(login.payload?.error ?? '').slice(0, 80);
  const code2fa = login.payload?.code ? String(login.payload.code) : '';
  ok('دخول المالك', login.status === 200 && login.payload?.success === true,
     `http=${login.status}${reason ? ` — السبب: ${reason}` : ''}${code2fa ? ` [${code2fa}]` : ''}`);
  if (login.status !== 200) {
    const secretSet = String(process.env.OWNER_PASSWORD_IS_SECRET ?? '') === 'true';
    if (!secretSet) {
      say('تشخيص: السكرت OWNER_PASSWORD ما زال ما ضبطوش في المستودع — الجامع جرّب بيانات الاختبار (fallback) وهي مرفوضة على الحيّ. اضبط السكرت أولاً ثم أعد التشغيل.');
    } else if (code2fa === 'TOTP_REQUIRED' || code2fa === 'TOTP_INVALID') {
      say('تشخيص: السكرت مضبوط ✓ والحساب فيه الحماية الثنائية (2FA). الحل: سكرت OWNER_SECOND_FACTOR بكود استرجاع واحد، أو إنشاء الحساب يدوياً من الداش بورد.');
    } else if (reason.includes('mot de passe')) {
      say('تشخيص: السكرت مضبوط ✓ لكن قيمتو ما تطابقتش (خطأ كتابة/فراغ/سرّ آخر). أعد ضبط السكرت بالقيمة الحقيقية.');
    }
    process.exit(1);
  }

  // 2) /auth/me يدوّر رمز CSRF — نلتقط الرمز الجديد (نفس طبقة الكونسول).
  const me = await call('/api/admin/auth/me');
  const csrf = String(me.payload?.data?.csrfToken || '');
  ok('جلسة + رمز CSRF جديد', me.status === 200 && csrf.length > 0, `http=${me.status}`);

  // 3) إنشاء الحساب — أو تحديثه كان موجوداً بكلمة سر أخرى.
  const created = await call('/api/admin/users', {
    method: 'POST', csrf,
    body: { name: DEMO_NAME, email: DEMO_EMAIL, password: DEMO_PASSWORD, role: 'ADMIN' },
  });
  if (created.status === 201) {
    ok('إنشاء الحساب التجريبي (role ADMIN)', true, 'http=201');
  } else if (created.status === 409) {
    const list = await call('/api/admin/users', { csrf });
    const existing = Array.isArray(list.payload?.data) ? list.payload.data.find((row) => String(row.email).toLowerCase() === DEMO_EMAIL.toLowerCase()) : null;
    if (!existing?.id) {
      fatal('الإيميل موجود (409) لكن ما تلقاش في القائمة — أعد التشغيل.');
      process.exit(1);
    }
    const updated = await call(`/api/admin/users/${existing.id}`, {
      method: 'PUT', csrf,
      body: { name: existing.name || DEMO_NAME, password: DEMO_PASSWORD, role: 'ADMIN', active: true },
    });
    ok('الحساب موجود أصلاً — تم تحديث السر والدور (PUT)', updated.status === 200, `http=${updated.status} code=${updated.payload?.error ?? '-'}`);
  } else {
    ok('إنشاء الحساب التجريبي (role ADMIN)', false, `http=${created.status} code=${created.payload?.error ?? created.payload?.code ?? '-'}`);
  }

  // 4) البرهان الحقيقي: دخول فعلي بالإيميل والسر المطلوبين.
  jar.clear();
  const demoLogin = await call('/api/admin/auth/login', { method: 'POST', body: { email: DEMO_EMAIL, password: DEMO_PASSWORD } });
  const demoRole = demoLogin.payload?.data?.user?.role;
  ok('دخول فعلي بالحساب (إيميل + سر) ودوره ADMIN', demoLogin.status === 200 && demoLogin.payload?.success === true && demoRole === 'ADMIN', `http=${demoLogin.status} role=${demoRole ?? '-'}`);

  // 5) معلومة للمالك: بلا إيميل، سطح workspaces يفتح أول ADMIN نشط.
  jar.clear();
  const blank = await call('/api/admin/auth/login', { method: 'POST', body: { password: DEMO_PASSWORD, surface: 'workspaces' } });
  say(`معلومة: بلا إيميل (سطح workspaces) يفتح: ${blank.payload?.data?.user?.email ?? '—'} (http=${blank.status}) — بالإيميل يفتح الحساب المطلوب حتماً.`);

  // 6) تنظيف أي جلسة عابرة.
  const meAfter = await call('/api/admin/auth/me');
  if (meAfter.status === 200) await call('/api/admin/auth/logout', { method: 'POST', csrf: String(meAfter.payload?.data?.csrfToken || '') });

  process.exit(failures === 0 ? 0 : 1);
} catch (error) {
  fatal(`فشل جامع: ${String(error?.message ?? error).slice(0, 150)}`);
  process.exit(1);
}

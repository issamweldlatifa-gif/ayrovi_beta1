import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { QatafoDatabase } from '../db/database';
import { AdminPermission, AdminRole, hasPermission, permissionsForRole } from './permissions';
import { backfillEmployeesFromAdminUsers } from '../erp-core/identity';
// (erp-core/identity is loaded lazily above: it imports this module through the admin audit helpers)

const COOKIE_NAME = 'zayrovi_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export interface AdminIdentity {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  permissions: AdminPermission[];
  csrfToken: string;
  mfaVerified: boolean;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function hashPassword(password: string): string {
  if (typeof password !== 'string' || password.length < 12 || password.length > 1024) {
    throw new Error('Password must contain between 12 and 1024 characters');
  }
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, encoded: string): boolean {
  if (typeof password !== 'string' || password.length > 1024 || typeof encoded !== 'string' || encoded.length > 180) return false;
  const [scheme, salt, storedHex, extra] = encoded.split('$');
  if (extra !== undefined || scheme !== 'scrypt' || !/^[0-9a-f]{32}$/i.test(salt || '') || !/^[0-9a-f]{128}$/i.test(storedHex || '')) return false;
  const candidate = scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHex, 'hex');
  return candidate.length === stored.length && timingSafeEqual(candidate, stored);
}

function parseCookie(header: string | undefined, name: string): string {
  if (!header) return '';
  for (const item of header.split(';')) {
    const [key, ...value] = item.trim().split('=');
    if (key === name) {
      try { return decodeURIComponent(value.join('=')); } catch { return ''; }
    }
  }
  return '';
}

function cookieValue(token: string, maxAgeSeconds: number): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSeconds}${secure}`;
}

export function ensureBootstrapAdmin(db: QatafoDatabase) {
  const email = (process.env.ADMIN_EMAIL || 'admin@zayrovi.com').trim().toLowerCase();
  const configuredPassword = process.env.ADMIN_PASSWORD;
  const resetToken = String(process.env.ADMIN_BOOTSTRAP_RESET || '').trim();
  const forceReset = resetToken.length > 0;
  const existing = db.get<{ count: number }>('SELECT COUNT(*) AS count FROM admin_users');
  const hasAdmins = (existing?.count ?? 0) > 0;

  // Comportement normal : ne créer un compte que s'il n'existe aucun administrateur.
  if (hasAdmins && !forceReset) return;

  const password = configuredPassword || (process.env.NODE_ENV === 'production' ? '' : 'ZayroviBeta2026!');
  if (!password) {
    console.warn('[Admin] Aucun compte créé. Définissez ADMIN_EMAIL et ADMIN_PASSWORD puis redémarrez.');
    return;
  }
  if (password.length < 12) throw new Error('ADMIN_PASSWORD must contain at least 12 characters');
  const now = new Date().toISOString();

  // Mode réinitialisation d'urgence (ADMIN_BOOTSTRAP_RESET=yes) : ré-applique le couple
  // ADMIN_EMAIL/ADMIN_PASSWORD sur le compte existant (ou le crée s'il n'existe pas).
  // Utile quand la base persistante contient déjà un administrateur dont le mot de passe est inconnu.
  if (forceReset && process.env.NODE_ENV === 'production' && resetToken.length < 32) {
    throw new Error('ADMIN_BOOTSTRAP_RESET must be a unique one-time token of at least 32 characters in production.');
  }
  if (hasAdmins && forceReset) {
    db.run(`CREATE TABLE IF NOT EXISTS admin_bootstrap_reset_usage (
      token_hash TEXT PRIMARY KEY,
      used_at TEXT NOT NULL
    )`);
    const tokenHash = hashToken(resetToken);
    const previouslyUsed = db.get<{ token_hash: string }>(
      'SELECT token_hash FROM admin_bootstrap_reset_usage WHERE token_hash=?', tokenHash,
    );
    if (previouslyUsed) {
      console.warn('[Admin] ADMIN_BOOTSTRAP_RESET token already consumed; no reset repeated. Remove the variable.');
      return;
    }
    const target = db.get<{ id: string }>('SELECT id FROM admin_users WHERE email=? LIMIT 1', email)
      || db.get<{ id: string }>('SELECT id FROM admin_users ORDER BY created_at ASC LIMIT 1');
    if (target) {
      db.transaction(() => {
        const claimed = db.run('INSERT OR IGNORE INTO admin_bootstrap_reset_usage (token_hash,used_at) VALUES (?,?)', tokenHash, now);
        if (!claimed.changes) throw new Error('ADMIN_BOOTSTRAP_RESET token already consumed.');
        db.run('UPDATE admin_users SET email=?, password_hash=?, active=1, updated_at=? WHERE id=?',
          email, hashPassword(password), now, target.id);
        // Récupération d'urgence : la double authentification du compte est aussi levée
        // (téléphone perdu), à réactiver ensuite depuis « Sécurité du compte ».
        try {
          db.run("UPDATE admin_users SET totp_enabled=0, totp_secret=NULL, totp_pending=NULL, totp_last_step=0, totp_recovery='[]' WHERE id=?", target.id);
        } catch { /* base sans colonnes TOTP : rien à lever */ }
        db.run('DELETE FROM admin_sessions WHERE user_id=?', target.id);
      });
      console.info(`[Admin] Mot de passe réinitialisé une seule fois pour ${email}. Retirez ADMIN_BOOTSTRAP_RESET immédiatement.`);
      return;
    }
  }

  if (forceReset) {
    db.run(`CREATE TABLE IF NOT EXISTS admin_bootstrap_reset_usage (
      token_hash TEXT PRIMARY KEY,
      used_at TEXT NOT NULL
    )`);
  }
  db.transaction(() => {
    if (forceReset) {
      const claimed = db.run('INSERT OR IGNORE INTO admin_bootstrap_reset_usage (token_hash,used_at) VALUES (?,?)', hashToken(resetToken), now);
      if (!claimed.changes) throw new Error('ADMIN_BOOTSTRAP_RESET token already consumed.');
    }
    db.run(`INSERT INTO admin_users (id,email,name,password_hash,role,active,created_at,updated_at)
      VALUES (?,?,?,?, 'SUPER_ADMIN',1,?,?)`, `admin_${randomUUID()}`, email, 'ZAYROVI Admin', hashPassword(password), now, now);
  });
  // Every login credential gets an employee identity immediately, so audit rows
  // written by the very first session already carry an EMP- code.
  try {
    backfillEmployeesFromAdminUsers(db);
  } catch { /* identity is additive: never block the login bootstrap over it */ }
  if (!configuredPassword) console.warn('[Admin] Compte de développement créé: admin@zayrovi.com (changez ADMIN_PASSWORD avant production).');
  if (forceReset) console.info(`[Admin] Compte administrateur créé en mode reset pour ${email}.`);
}

/**
 * Compte owner SUPER_ADMIN additionnel, créé une seule fois, sur commande explicite
 * du propriétaire (additif : ne touche jamais au compte bootstrap existant).
 * Activation : définir ZAYROVI_OWNER_EMAIL + ZAYROVI_OWNER_PASSWORD (12+ caractères)
 * puis redémarrer. Idempotent : si l'email existe déjà, rien n'est créé ni modifié.
 * Aucun secret dans le code — les variables viennent de l'environnement de déploiement.
 */
export function ensureOwnerSuperAdmin(db: QatafoDatabase) {
  const email = (process.env.ZAYROVI_OWNER_EMAIL || '').trim().toLowerCase();
  const password = process.env.ZAYROVI_OWNER_PASSWORD || '';
  if (!email && !password) return;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || password.length < 12) {
    console.warn('[Admin] ZAYROVI_OWNER_EMAIL/PASSWORD invalides (email valide + 12 caractères min) — compte owner non créé.');
    return;
  }
  const existing = db.get<{ count: number }>('SELECT COUNT(*) AS count FROM admin_users WHERE email=?', email);
  if ((existing?.count ?? 0) > 0) return;
  const now = new Date().toISOString();
  db.transaction(() => {
    db.run(`INSERT INTO admin_users (id,email,name,password_hash,role,active,created_at,updated_at)
      VALUES (?,?,?,?, 'SUPER_ADMIN',1,?,?)`, `admin_${randomUUID()}`, email, 'ZAYROVI Owner', hashPassword(password), now, now);
  });
  try {
    backfillEmployeesFromAdminUsers(db);
  } catch { /* identité additive : ne bloque jamais la création du compte */ }
  console.info(`[Admin] Compte owner SUPER_ADMIN créé pour ${email}. Retirez ZAYROVI_OWNER_PASSWORD après vérification de connexion.`);
}

export function createAdminSession(db: QatafoDatabase, user: any, mfaVerified = false) {
  const token = randomBytes(32).toString('base64url');
  const csrfToken = randomBytes(24).toString('base64url');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  db.run(`INSERT INTO admin_sessions (id,user_id,csrf_token,expires_at,created_at,last_seen_at,mfa_verified)
    VALUES (?,?,?,?,?,?,?)`, hashToken(token), user.id, hashToken(csrfToken), expiresAt.toISOString(), now.toISOString(), now.toISOString(), mfaVerified ? 1 : 0);
  db.run('UPDATE admin_users SET last_login_at=?, updated_at=? WHERE id=?', now.toISOString(), now.toISOString(), user.id);
  return { token, csrfToken, expiresAt: expiresAt.toISOString() };
}

export function rotateCsrfToken(db: QatafoDatabase, req: Request): string | null {
  const token = parseCookie(req.headers.cookie, COOKIE_NAME);
  if (!token) return null;
  const csrfToken = randomBytes(24).toString('base64url');
  const result = db.run('UPDATE admin_sessions SET csrf_token=?, last_seen_at=? WHERE id=? AND expires_at>?',
    hashToken(csrfToken), new Date().toISOString(), hashToken(token), new Date().toISOString());
  return result.changes > 0 ? csrfToken : null;
}

export function setAdminCookie(res: Response, token: string) {
  res.setHeader('Set-Cookie', cookieValue(token, Math.floor(SESSION_TTL_MS / 1000)));
}

export function clearAdminCookie(res: Response) {
  res.setHeader('Set-Cookie', cookieValue('', 0));
}

/** `touchSession:false` lets a scoped guard finish authorization before activity writes. */
export function resolveAdmin(db: QatafoDatabase, req: Request, options: { touchSession?: boolean } = {}): AdminIdentity | null {
  const token = parseCookie(req.headers.cookie, COOKIE_NAME);
  if (!token) return null;
  const session = db.get<any>(`SELECT s.*,u.email,u.name,u.role,u.active,u.totp_enabled
    FROM admin_sessions s JOIN admin_users u ON u.id=s.user_id
    WHERE s.id=? AND s.expires_at>?`, hashToken(token), new Date().toISOString());
  if (!session || !session.active) return null;
  const csrfToken = String(req.headers['x-csrf-token'] || '');
  if (options.touchSession !== false) {
    db.run('UPDATE admin_sessions SET last_seen_at=? WHERE id=?', new Date().toISOString(), session.id);
  }
  return {
    id: session.user_id,
    email: session.email,
    name: session.name,
    role: session.role,
    permissions: permissionsForRole(session.role),
    csrfToken,
    mfaVerified: session.mfa_verified === 1 && session.totp_enabled === 1,
  };
}

export function requireAdmin(db: QatafoDatabase, permission?: AdminPermission, options: { touchSession?: boolean } = {}) {
  return (req: Request, res: Response, next: NextFunction) => {
    const admin = resolveAdmin(db, req, options);
    if (!admin) {
      clearAdminCookie(res);
      return res.status(401).json({ success: false, error: 'Session administrateur invalide ou expirée.' });
    }
    if (permission && !hasPermission(admin.role, permission)) {
      return res.status(403).json({ success: false, error: 'Vous ne disposez pas de cette permission.' });
    }
    if (!['GET','HEAD','OPTIONS'].includes(req.method)) {
      const token = parseCookie(req.headers.cookie, COOKIE_NAME);
      const session = db.get<any>('SELECT csrf_token FROM admin_sessions WHERE id=?', hashToken(token));
      const supplied = String(req.headers['x-csrf-token'] || '');
      if (!session || !supplied || hashToken(supplied) !== session.csrf_token) {
        return res.status(403).json({ success: false, error: 'Jeton CSRF invalide.' });
      }
    }
    (req as any).admin = admin;
    next();
  };
}

/** An MFA change must not leave password-only sessions on other devices active. */
export function revokeOtherAdminSessions(db: QatafoDatabase, req: Request, userId: string) {
  const token = parseCookie(req.headers.cookie, COOKIE_NAME);
  db.run('DELETE FROM admin_sessions WHERE user_id=? AND id<>?', userId, hashToken(token));
}

export function destroySession(db: QatafoDatabase, req: Request) {
  const token = parseCookie(req.headers.cookie, COOKIE_NAME);
  if (token) db.run('DELETE FROM admin_sessions WHERE id=?', hashToken(token));
}

export function cleanupExpiredSessions(db: QatafoDatabase) {
  db.run('DELETE FROM admin_sessions WHERE expires_at<=?', new Date().toISOString());
}

export function sessionCookieName() {
  return COOKIE_NAME;
}

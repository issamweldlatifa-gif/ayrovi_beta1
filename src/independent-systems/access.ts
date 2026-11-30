import { createHash, randomBytes } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { QatafoDatabase } from '../db/database';
import { independentSystem, systemCapabilities, type SystemKey } from '../../shared/independentSystems';
import { writeAuditEvent } from '../erp-core/audit';

export const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const token = () => randomBytes(32).toString('base64url');
export const identityFingerprint = (user: any) => hash(JSON.stringify([user.password_hash, Number(user.totp_enabled) || 0, String(user.totp_secret || '')]));
export const cookieName = (key: SystemKey) => `zayrovi_system_${key.replace(/-/g, '_')}_v1`;
export const apiPath = (key: SystemKey) => `/api/systems/${key}`;
export function ensureSystemAccessSchema(db: QatafoDatabase) {
  // Additive, no seeding, no user conversion and no automatic SUPER_ADMIN membership.
  db.runSchema(`
    CREATE TABLE IF NOT EXISTS system_memberships (
      system_key TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE RESTRICT,
      active INTEGER NOT NULL CHECK(active IN (0,1)), capabilities_json TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL,
      PRIMARY KEY(system_key,user_id)
    );
    CREATE INDEX IF NOT EXISTS idx_system_memberships_user ON system_memberships(user_id);
    CREATE TABLE IF NOT EXISTS system_sessions (
      id TEXT PRIMARY KEY, system_key TEXT NOT NULL, user_id TEXT NOT NULL,
      membership_version INTEGER NOT NULL, identity_fingerprint TEXT NOT NULL,
      csrf_hash TEXT NOT NULL, mfa_verified INTEGER NOT NULL CHECK(mfa_verified IN (0,1)),
      created_at TEXT NOT NULL, expires_at TEXT NOT NULL, revoked_at TEXT,
      FOREIGN KEY(system_key,user_id) REFERENCES system_memberships(system_key,user_id) ON DELETE RESTRICT
    );
    CREATE INDEX IF NOT EXISTS idx_system_sessions_membership ON system_sessions(system_key,user_id);
    CREATE INDEX IF NOT EXISTS idx_system_sessions_user ON system_sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_system_sessions_expiry ON system_sessions(expires_at);
  `);
}
export function auditAccess(db: QatafoDatabase, actor: { id: string; name: string; ipAddress?: string | null } | null, action: string, system: SystemKey, detail: Record<string, unknown>) {
  writeAuditEvent(db, { actor: actor ? { ipAddress: null, ...actor } : null, action, module: 'SYSTEM_ACCESS', resource: { type: 'system_membership', id: system }, newValues: detail });
}
export function membership(db: QatafoDatabase, key: SystemKey, userId: string) {
  return db.get<any>('SELECT * FROM system_memberships WHERE system_key=? AND user_id=? AND active=1', key, userId) ?? null;
}
export function capabilitiesOf(row: any): string[] {
  try { const values = JSON.parse(row.capabilities_json); return Array.isArray(values) ? values.filter(v => typeof v === 'string' && systemCapabilities(row.system_key).includes(v)) : []; }
  catch { return []; }
}
export function setMembership(db: QatafoDatabase, actor: { id: string; name: string; ipAddress?: string | null }, input: any) {
  const system = independentSystem(input?.systemKey);
  if (!system || typeof input?.userId !== 'string' || ![true, false].includes(input?.active)
    || !Array.isArray(input?.capabilities) || input.capabilities.length > 16 || input.capabilities.some((c: unknown) => typeof c !== 'string' || !systemCapabilities(system.key).includes(c))
    || typeof input.reason !== 'string' || input.reason.trim().length < 5 || input.reason.length > 500) throw new Error('INVALID_MEMBERSHIP');
  if (!db.get('SELECT id FROM admin_users WHERE id=?', input.userId)) throw new Error('USER_NOT_FOUND');
  return db.transaction(() => {
    const at = new Date().toISOString();
    db.run(`INSERT INTO system_memberships(system_key,user_id,active,capabilities_json,version,updated_at) VALUES (?,?,?,?,1,?)
      ON CONFLICT(system_key,user_id) DO UPDATE SET active=excluded.active,capabilities_json=excluded.capabilities_json,version=system_memberships.version+1,updated_at=excluded.updated_at`,
      system.key, input.userId, input.active ? 1 : 0, JSON.stringify([...new Set(input.capabilities)].sort()), at);
    db.run('UPDATE system_sessions SET revoked_at=? WHERE system_key=? AND user_id=? AND revoked_at IS NULL', at, system.key, input.userId);
    auditAccess(db, actor, 'SYSTEM_MEMBERSHIP_CHANGED', system.key, { userId: input.userId, active: input.active, capabilities: input.capabilities, reason: input.reason });
    return { systemKey: system.key, userId: input.userId, active: input.active, capabilities: input.capabilities };
  });
}
export function issueSystemSession(db: QatafoDatabase, key: SystemKey, user: any, m: any) {
  const raw = token(), csrf = token(), created = new Date(), expires = new Date(created.getTime() + 8 * 60 * 60_000).toISOString();
  db.run(`INSERT INTO system_sessions(id,system_key,user_id,membership_version,identity_fingerprint,csrf_hash,mfa_verified,created_at,expires_at) VALUES (?,?,?,?,?,?,?,?,?)`,
    hash(raw), key, user.id, m.version, identityFingerprint(user), hash(csrf), Number(user.totp_enabled) === 1 ? 1 : 0, created.toISOString(), expires);
  return { token: raw, csrfToken: csrf, expiresAt: expires };
}
export function setSystemCookie(res: Response, key: SystemKey, raw: string, clear = false) {
  res.cookie(cookieName(key), raw, { path: apiPath(key), httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge: clear ? 0 : 8 * 60 * 60_000 });
}
export function resolveSystemSession(db: QatafoDatabase, req: Request, key: SystemKey) {
  const values = String(req.headers.cookie || '').split(';').map(v => v.trim()).filter(v => v.startsWith(cookieName(key) + '='));
  if (values.length !== 1) return null; // never borrow a legacy cookie, another system or duplicate cookie.
  const raw = values[0].slice(cookieName(key).length + 1);
  if (!/^[A-Za-z0-9_-]{43}$/.test(raw)) return null;
  const row = db.get<any>(`SELECT s.*,u.name,u.email,u.role,u.password_hash,u.totp_enabled,u.totp_secret,m.capabilities_json
    FROM system_sessions s JOIN admin_users u ON u.id=s.user_id
    JOIN system_memberships m ON m.system_key=s.system_key AND m.user_id=s.user_id
    WHERE s.id=? AND s.system_key=? AND s.revoked_at IS NULL AND s.expires_at>? AND u.active=1 AND m.active=1 AND m.version=s.membership_version`, hash(raw), key, new Date().toISOString());
  if (!row || identityFingerprint(row) !== row.identity_fingerprint || Number(row.totp_enabled) === 1 && row.mfa_verified !== 1) return null;
  return row;
}
export function sameOrigin(req: Request): boolean {
  try {
    const origin = new URL(String(req.headers.origin || ''));
    return ['http:', 'https:'].includes(origin.protocol) && origin.origin === `${req.protocol}://${req.get('host')}`
      && (!req.headers['sec-fetch-site'] || ['same-origin', 'none'].includes(String(req.headers['sec-fetch-site'])));
  } catch { return false; }
}
export function requireSystem(db: QatafoDatabase, capability?: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const system = independentSystem(req.params.systemKey); if (!system) return res.status(404).json({ code: 'SYSTEM_NOT_FOUND' });
    const session = resolveSystemSession(db, req, system.key);
    if (!session) return res.status(401).json({ code: 'SYSTEM_SESSION_REQUIRED' });
    if (capability && !capabilitiesOf({ ...session, system_key: system.key }).includes(capability)) return res.status(403).json({ code: 'SYSTEM_CAPABILITY_REQUIRED' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && (!sameOrigin(req) || hash(String(req.headers['x-csrf-token'] || '')) !== session.csrf_hash)) return res.status(403).json({ code: 'SYSTEM_CSRF_INVALID' });
    (req as any).systemSession = session; next();
  };
}
export function rotateSystemCsrf(db: QatafoDatabase, session: any) {
  const csrf = token(); db.run('UPDATE system_sessions SET csrf_hash=? WHERE id=?', hash(csrf), session.id); return csrf;
}

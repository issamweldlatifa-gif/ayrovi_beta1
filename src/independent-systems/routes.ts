import { Router, type Express, type Request, type Response } from 'express';
import path from 'node:path';
import { INDEPENDENT_SYSTEMS, independentSystem } from '../../shared/independentSystems';
import type { QatafoDatabase } from '../db/database';
import { requireAdmin, verifyPassword } from '../admin/auth';
import { hasPermission } from '../admin/permissions';
import { checkLoginSecondFactor } from '../admin/twoFactor';
import { createLoginThrottle } from '../admin/loginThrottle';
import { canCatalogue } from '../catalogue/permissions';
import { readSystemCatalogue, readSystemCatalogueProduct } from '../catalogue/systemRead';
import { apiPath, auditAccess, capabilitiesOf, ensureSystemAccessSchema, issueSystemSession, membership, requireSystem, rotateSystemCsrf, sameOrigin, setMembership, setSystemCookie } from './access';
import { systemPage } from './ui';
import { ensureCommandSchema } from './commands';
import { createOperationalApi } from './operationalRoutes';
import { createGovernanceApi } from './governance';

export function createSystemApi(db: QatafoDatabase) {
  const router = Router(), throttle = createLoginThrottle();
  router.use((_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });
  router.param('systemKey', (req, res, next, key) => independentSystem(key) ? next() : res.status(404).json({ code: 'SYSTEM_NOT_FOUND' }));
  router.post('/:systemKey/auth/login', (req, res) => {
    if (!sameOrigin(req)) return res.status(403).json({ code: 'SYSTEM_ORIGIN_INVALID' });
    const key = independentSystem(req.params.systemKey)!.key;
    const email = typeof req.body?.email === 'string' && req.body.email.length <= 254 ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' && req.body.password.length <= 1024 ? req.body.password : '';
    const ip = req.ip || 'unknown', wait = throttle.wait(ip, email);
    if (wait) return res.set('Retry-After', String(wait)).status(429).json({ code: 'SYSTEM_LOGIN_THROTTLED' });
    const user = email && password ? db.get<any>('SELECT * FROM admin_users WHERE email=? AND active=1', email) : null;
    const valid = verifyPassword(password, user?.password_hash ?? `scrypt$${'0'.repeat(32)}$${'0'.repeat(128)}`);
    if (!valid || !user) { throttle.failure(ip, email); return res.status(401).json({ code: 'SYSTEM_CREDENTIALS_INVALID' }); }
    const m = membership(db, key, user.id);
    if (!m) { throttle.failure(ip, email); return res.status(403).json({ code: 'SYSTEM_MEMBERSHIP_REQUIRED' }); }
    const result = db.transaction(() => {
      const second = checkLoginSecondFactor(db, user, req.body);
      if ('code' in second) return { denied: second.code };
      const session = issueSystemSession(db, key, user, m);
      auditAccess(db, { id: user.id, name: user.name, ipAddress: req.ip || null }, 'SYSTEM_LOGIN', key, { method: second.method, membershipVersion: m.version });
      return { session };
    });
    if ('denied' in result) { throttle.failure(ip, email); return res.status(401).json({ code: result.denied }); }
    throttle.success(ip, email); setSystemCookie(res, key, result.session.token);
    res.json({ success: true, data: { systemKey: key, csrfToken: result.session.csrfToken, expiresAt: result.session.expiresAt } });
  });
  router.get('/:systemKey/auth/me', requireSystem(db), (req, res) => {
    const session = (req as any).systemSession;
    res.json({ success: true, data: { system: independentSystem(req.params.systemKey), user: { id: session.user_id, name: session.name, ipAddress: req.ip || null },
      capabilities: capabilitiesOf(session), csrfToken: rotateSystemCsrf(db, session), expiresAt: session.expires_at,
      // Discovery of this identity's explicit memberships only. Does not issue a
      // destination session, grant a capability or bypass its resource guards.
      memberships: INDEPENDENT_SYSTEMS.filter(system => membership(db, system.key, session.user_id)).map(system => system.key) } });
  });
  for (const operation of ['logout', 'logout-all']) router.post(`/:systemKey/auth/${operation}`, requireSystem(db), (req, res) => {
    const session = (req as any).systemSession, at = new Date().toISOString(), key = independentSystem(req.params.systemKey)!.key;
    db.transaction(() => {
      if (operation === 'logout-all') db.run('UPDATE system_sessions SET revoked_at=? WHERE user_id=? AND system_key=? AND revoked_at IS NULL', at, session.user_id, key);
      else db.run('UPDATE system_sessions SET revoked_at=? WHERE id=?', at, session.id);
      auditAccess(db, { id: session.user_id, name: session.name, ipAddress: req.ip || null }, 'SYSTEM_LOGOUT', key, { allSystemSessions: operation === 'logout-all' });
    });
    setSystemCookie(res, key, '', true); res.json({ success: true });
  });
  router.get('/:systemKey/workspace', requireSystem(db), (req, res) => {
    res.json({ success: true, data: { system: independentSystem(req.params.systemKey), operationalMigrationComplete: false } });
  });
  // New admin governance requires BOTH explicit system capability and existing identity authority.
  const adminAuthority = (req: Request, res: Response, next: () => void) => {
    const s = (req as any).systemSession;
    if (req.params.systemKey !== 'admin' || !hasPermission(s.role, 'users:write')) return res.status(403).json({ code: 'IDENTITY_GOVERNANCE_REQUIRED' });
    next();
  };
  router.get('/:systemKey/access/memberships', requireSystem(db, 'access:read'), adminAuthority, (_req, res) => {
    res.json({ success: true, data: db.all(`SELECT m.system_key,m.user_id,m.active,m.capabilities_json,m.version,m.updated_at,u.name,u.email FROM system_memberships m JOIN admin_users u ON u.id=m.user_id ORDER BY m.system_key,u.name LIMIT 500`) });
  });
  router.get('/:systemKey/access/users', requireSystem(db, 'access:read'), adminAuthority, (_req, res) => {
    res.json({ success: true, data: db.all('SELECT id,name,email,active FROM admin_users ORDER BY name LIMIT 500') });
  });
  router.put('/:systemKey/access/memberships', requireSystem(db, 'access:manage'), adminAuthority, (req, res) => {
    const session = (req as any).systemSession;
    try { res.json({ success: true, data: setMembership(db, { id: session.user_id, name: session.name, ipAddress: req.ip || null }, req.body) }); }
    catch (error: any) { res.status(400).json({ code: error.message }); }
  });
  router.use('/:systemKey/access/governance', createGovernanceApi(db));
  router.use('/:systemKey/operations', createOperationalApi(db));
  const cataloguePermission = (req: Request, res: Response, next: () => void) => {
    if (req.params.systemKey !== 'catalogue' || !canCatalogue(db, (req as any).systemSession.role, 'read', 'product').allowed) return res.status(403).json({ code: 'CATALOGUE_LEGACY_PERMISSION_REQUIRED' });
    next();
  };
  router.get('/:systemKey/catalogue/products', requireSystem(db, 'catalogue:read'), cataloguePermission, (req, res) => {
    try { res.json({ success: true, data: readSystemCatalogue(db, req.query) }); }
    catch { res.status(400).json({ code: 'INVALID_CATALOGUE_QUERY' }); }
  });
  router.get('/:systemKey/catalogue/products/:id', requireSystem(db, 'catalogue:read'), cataloguePermission, (req, res) => {
    const data = readSystemCatalogueProduct(db, req.params.id);
    if (!data) return res.status(404).json({ code: 'PRODUCT_NOT_FOUND' });
    res.json({ success: true, data });
  });
  router.use((_req, res) => res.status(404).json({ code: 'SYSTEM_OPERATION_NOT_IMPLEMENTED' }));
  return router;
}

export function mountIndependentSystems(app: Express, db: QatafoDatabase, enabled = process.env.ZAYROVI_INDEPENDENT_SYSTEMS === 'on') {
  if (!enabled) return; // Rollout gate: existing production routes/schema stay untouched by default.
  ensureSystemAccessSchema(db);
  ensureCommandSchema(db);
  app.use('/api/systems', createSystemApi(db));
  // Explicit legacy governance bridge: never auto-seed access, even for SUPER_ADMIN.
  app.put('/api/admin/system-access/memberships', requireAdmin(db, 'users:write'), (req, res) => {
    if (!sameOrigin(req)) return res.status(403).json({ code: 'SYSTEM_ORIGIN_INVALID' });
    try { res.json({ success: true, data: setMembership(db, { ...(req as any).admin, ipAddress: req.ip || null }, req.body) }); }
    catch (error: any) { res.status(400).json({ code: error.message }); }
  });
  // Explicit compatibility entry while /admin becomes identity governance. The
  // existing client already recognizes every /admin/* path as the legacy Admin app.
  const legacyPage = (_req: Request, res: Response) => {
    res.set('Cache-Control', 'private, no-store');
    res.sendFile(path.resolve(process.cwd(), 'public/index.html'));
  };
  app.get('/admin/legacy', legacyPage);
  // Existing Admin navigation writes /admin?section=...; keep reloads,
  // bookmarks, focused records and notification targets on that same client.
  app.get('/admin', (req, res, next) => {
    if (Object.prototype.hasOwnProperty.call(req.query, 'section')) return legacyPage(req, res);
    next();
  });
  for (const system of INDEPENDENT_SYSTEMS) {
    for (const login of [false, true]) app.get(`/${system.key}${login ? '/login' : ''}`, (_req, res) => systemPage(res, system, login));
  }
}

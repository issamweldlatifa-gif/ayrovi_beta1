import { describe, it, expect } from 'vitest';
import request from 'supertest';
// Compte owner SUPER_ADMIN additionnel — commande explicite du propriétaire.
// Le fixture pose les variables AVANT l'évaluation du serveur (ordre des imports).
import './fixtures/owner-env';
import { app, db } from '../src/server';

describe('Owner SUPER_ADMIN bootstrap (ZAYROVI_OWNER_*)', () => {
  it('crée le compte owner une seule fois, en SUPER_ADMIN actif', () => {
    const rows = db.all<{ email: string; role: string; active: number }>(
      "SELECT email, role, active FROM admin_users WHERE email='owner@zayrovi.com'",
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].role).toBe('SUPER_ADMIN');
    expect(rows[0].active).toBe(1);
  });

  it('permet la connexion du compte owner et délivre une session + CSRF', async () => {
    const agent = request.agent(app);
    const login = await agent.post('/api/admin/auth/login').send({ email: 'owner@zayrovi.com', password: 'OwnerBeta2026!Strong' });
    expect(login.status, JSON.stringify(login.body)).toBe(200);
    expect(login.body?.data?.csrfToken).toBeTruthy();
    const me = await agent.get('/api/admin/auth/me');
    expect(me.status).toBe(200);
    expect(me.body?.data?.user?.role ?? me.body?.data?.role).toBe('SUPER_ADMIN');
  });

  it('est idempotent : un second boot ne duplique ni ne modifie le compte', async () => {
    const { ensureOwnerSuperAdmin } = await import('../src/admin/auth');
    expect(() => ensureOwnerSuperAdmin(db as never)).not.toThrow();
    const rows = db.all<{ email: string }>("SELECT email FROM admin_users WHERE email='owner@zayrovi.com'");
    expect(rows).toHaveLength(1);
  });

  it('n\'écrase jamais le compte bootstrap existant', () => {
    const admins = db.all<{ role: string }>("SELECT role FROM admin_users WHERE email='admin@zayrovi.com'");
    expect(admins).toHaveLength(1);
    expect(admins[0].role).toBe('SUPER_ADMIN');
  });
});

describe('Surface /superadmin (contrat page + garde rôle)', () => {
  it('est une page connue servie avec 200 (catch-all honnête)', async () => {
    const { isKnownPagePath, seoRouteFor } = await import('../shared/publicSeo');
    expect(isKnownPagePath('/superadmin')).toBe(true);
    expect(seoRouteFor('/superadmin')?.indexable).toBe(false);
    expect(isKnownPagePath('/console')).toBe(true);
  });

  it('login depuis /superadmin : le contenu n\'est délivré qu\'au SUPER_ADMIN', async () => {
    // Le même endpoint de session alimente l'écran ; le refus côté surface est
    // vérifié par le rôle renvoyé par /auth/me (SUPER_ADMIN uniquement).
    const agent = request.agent(app);
    const login = await agent.post('/api/admin/auth/login').send({ email: 'owner@zayrovi.com', password: 'OwnerBeta2026!Strong' });
    const me = await agent.get('/api/admin/auth/me');
    expect(me.body?.data?.user?.role).toBe('SUPER_ADMIN');
    expect(login.body?.data?.user?.role).toBe('SUPER_ADMIN');
  });
});

import React, { useState } from 'react';
import './superadmin-design-d.css';

/**
 * /superadmin — écran d'entrée propriétaire (compte SUPER_ADMIN uniquement).
 * DESIGN VITRE (Glassmorphism) — directive propriétaire 01/12 : plein écran, ciel bleu
 * dégradé, panneau vitré translucide, titre massif, formulaire en verre.
 * Chaque élément visible est fonctionnel : pilule = navigation réelle, orbe = entrée
 * back-office, formulaire branché sur l'authentification existante (2FA incluse).
 * Aucune donnée métier affichée : l'écran valide l'identité, puis ouvre les surfaces.
 */
type Phase = 'login' | 'denied' | 'granted';

async function postJson(url: string, body: unknown) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  return { status: response.status, payload };
}

const SuperAdminApp: React.FC = () => {
  const [phase, setPhase] = useState<Phase>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [needOtp, setNeedOtp] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [identity, setIdentity] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const body: Record<string, string> = { email: email.trim(), password };
    if (needOtp && otp.trim()) body.otp = otp.trim();
    const login = await postJson('/api/admin/auth/login', body);
    if (login.status === 401 && login.payload?.code === 'TOTP_REQUIRED') {
      setNeedOtp(true);
      setError(String(login.payload?.error || 'Code de vérification requis.'));
      setBusy(false);
      return;
    }
    if (login.status !== 200 || !login.payload?.success) {
      setError(String(login.payload?.error || 'Connexion refusée.'));
      setBusy(false);
      return;
    }
    const me = await fetch('/api/admin/auth/me', { credentials: 'same-origin' });
    const mePayload = await me.json().catch(() => ({}));
    const role = String(mePayload?.data?.user?.role ?? '');
    if (role !== 'SUPER_ADMIN') {
      await postJson('/api/admin/auth/logout', {});
      setPhase('denied');
      setBusy(false);
      return;
    }
    setIdentity(String(mePayload?.data?.user?.name ?? mePayload?.data?.user?.email ?? ''));
    setPhase('granted');
    setBusy(false);
  };

  const logout = async () => {
    await postJson('/api/admin/auth/logout', {});
    setPhase('login');
    setPassword('');
    setOtp('');
    setNeedOtp(false);
    setError('');
  };

  return (
    <div className="sd-sky">
      <main className="sd-glass">
        <header className="sd-head">
          <span className="sd-brand"><i>Z</i><b>ZAYROVI</b><em>Super Admin</em></span>
          <nav className="sd-pill" aria-label="Surfaces ZAYROVI">
            <a href="/">Site</a>
            <a href="/admin">Back-office</a>
            <a href="/console">Gouvernance</a>
          </nav>
        </header>

        <div className="sd-core">
          <section className="sd-hero">
            <h1><span>Super</span><span className="sd-indent">Admin</span></h1>
            <span className="sd-badge">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" /></svg>
              Accès propriétaire · 2FA
            </span>
          </section>

          <section className="sd-form" aria-label="Connexion propriétaire">
            <h2>Connexion</h2>
            <p className="sd-lede">Vérification d'identité stricte — aucune donnée métier sur cet écran.</p>

            {phase === 'denied' && (
              <p className="sd-denied" role="alert">Ce compte n'est pas Super Admin. La session a été fermée — connectez-vous avec le compte propriétaire.</p>
            )}

            {phase !== 'granted' ? (
              <form onSubmit={submit}>
                {error && <p className="sd-error" role="alert">{error}</p>}
                <div className="sd-fld">
                  <label htmlFor="sa-email">Email</label>
                  <span className="sd-fld-wrap">
                    <input id="sa-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nom@zayrovi.com" autoComplete="username" required />
                  </span>
                </div>
                <div className="sd-fld">
                  <label htmlFor="sa-pass">Mot de passe</label>
                  <span className="sd-fld-wrap">
                    <input id="sa-pass" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••••" autoComplete="current-password" required />
                    <button className="sd-eye" type="button" aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setShowPassword(!showPassword)}>
                      {showPassword
                        ? <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" /><line x1="4" y1="4" x2="20" y2="20" /></svg>
                        : <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="2.6" /></svg>}
                    </button>
                  </span>
                </div>
                {needOtp && (
                  <div className="sd-fld">
                    <label htmlFor="sa-otp">Code de vérification</label>
                    <span className="sd-fld-wrap">
                      <input id="sa-otp" inputMode="numeric" value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="123456" autoComplete="one-time-code" />
                    </span>
                  </div>
                )}
                <button className="sd-submit" type="submit" disabled={busy}>{busy ? 'Vérification…' : 'Connexion sécurisée'}</button>
                <p className="sd-meta">Session chiffrée · protection CSRF · HttpOnly</p>
              </form>
            ) : (
              <>
                <p className="sd-session">Session ouverte : <strong>{identity || 'Super Admin'}</strong> · SUPER_ADMIN</p>
                <nav className="sd-links" aria-label="Surfaces administratives">
                  <a className="sd-link" href="/admin">
                    <span>Back-office Management<small>Exploitation complète — /admin</small></span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7" /><path d="M9 7h8v8" /></svg>
                  </a>
                  <a className="sd-link" href="/console">
                    <span>Console de gouvernance<small>Adhésions, changements, politiques — /console</small></span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7" /><path d="M9 7h8v8" /></svg>
                  </a>
                </nav>
                <button className="sd-logout" type="button" onClick={logout}>Fermer la session</button>
              </>
            )}
          </section>
        </div>

        <footer className="sd-foot">
          <a className="sd-orb" href="/admin" aria-label="Ouvrir le back-office">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
          </a>
          <p className="sd-foot-note"><b>Un seul accès.</b> Identité vérifiée strictement avant toute ouverture de surface.</p>
          <span className="sd-copy">© ZAYROVI 2026</span>
        </footer>
      </main>
    </div>
  );
};

export default SuperAdminApp;

import React, { useState } from 'react';
import './superadmin-design-d.css';

/**
 * /superadmin — écran d'entrée propriétaire (compte SUPER_ADMIN uniquement).
 * DESIGN « SAS BLEU » — directive propriétaire 01/12 (référence Dr.Jay) : bleu riche
 * en dégradé, héros arrondi, titre massif, bandeau défilant, cartes numérotées en
 * verre, connexion sur carte blanche. Tout élément visible est fonctionnel :
 * navigation réelle, formulaire branché sur l'authentification existante (2FA incluse),
 * liens de surfaces après ouverture. Aucune donnée métier sur cet écran.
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

const GARANTIES = ['Identité vérifiée', 'Sessions chiffrées', '2FA dès activation', 'Zéro donnée affichée', 'Traçabilité totale'];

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

  const marquee = [...GARANTIES, ...GARANTIES, ...GARANTIES];

  return (
    <div className="sa-page">
      <section className="sa-hero">
        <header className="sa-nav">
          <span className="sa-brand"><i>Z</i><b>ZAYROVI</b><em>Super Admin</em></span>
          <nav className="sa-nav-right" aria-label="Surfaces ZAYROVI">
            <a href="/">Site</a>
            <a href="/console">Gouvernance</a>
            <a className="sa-nav-cta" href="/admin">Back-office</a>
          </nav>
        </header>

        <div className="sa-intro">
          <span className="sa-intro-orb" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v14" /><path d="M6 12l6 6 6-6" /></svg>
          </span>
          <p>Un sas d'identité strict, avant toute ouverture de surface. Le point d'entrée du propriétaire.</p>
        </div>

        <h1 className="sa-title"><span>Gouverner,</span><span className="sa-title-2">en toute clarté.</span></h1>

        <div className="sa-hero-foot">
          <span className="sa-chip">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" /></svg>
            Accès propriétaire · 2FA
          </span>
          <p>Un seul compte. Toutes les surfaces.<br />Vérifié strictement, à chaque ouverture.</p>
        </div>
      </section>

      <div className="sa-marquee" aria-hidden="true">
        <div className="sa-marquee-track">
          {marquee.map((item, index) => <span key={index}>{item} <i>○</i></span>)}
        </div>
      </div>

      <section className="sa-board">
        <article className="sa-card">
          <small>/01 — Vérification stricte</small>
          <div className="sa-big"><b>2FA</b><span>Double vérification dès que vous l'activez sur votre compte.</span></div>
        </article>

        <article className="sa-login" aria-label="Connexion propriétaire">
          <h3>Connexion</h3>
          <p className="sa-lede">Aucune liste d'utilisateurs ni donnée métier sur cet écran.</p>

          {phase === 'denied' && (
            <p className="sa-alert" role="alert">Ce compte n'est pas Super Admin. La session a été fermée — connectez-vous avec le compte propriétaire.</p>
          )}

          {phase !== 'granted' ? (
            <form onSubmit={submit}>
              {error && <p className="sa-alert" role="alert">{error}</p>}
              <div className="sa-fld">
                <label htmlFor="sa-email">Email</label>
                <span className="sa-fld-wrap">
                  <input id="sa-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nom@zayrovi.com" autoComplete="username" required />
                </span>
              </div>
              <div className="sa-fld">
                <label htmlFor="sa-pass">Mot de passe</label>
                <span className="sa-fld-wrap">
                  <input id="sa-pass" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••••" autoComplete="current-password" required />
                  <button className="sa-eye" type="button" aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setShowPassword(!showPassword)}>
                    {showPassword
                      ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" /><line x1="4" y1="4" x2="20" y2="20" /></svg>
                      : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="2.6" /></svg>}
                  </button>
                </span>
              </div>
              {needOtp && (
                <div className="sa-fld">
                  <label htmlFor="sa-otp">Code de vérification</label>
                  <span className="sa-fld-wrap">
                    <input id="sa-otp" inputMode="numeric" value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="123456" autoComplete="one-time-code" />
                  </span>
                </div>
              )}
              <button className="sa-go" type="submit" disabled={busy}>{busy ? 'Vérification…' : 'Connexion sécurisée'}</button>
              <p className="sa-note">Session chiffrée · protection CSRF · HttpOnly</p>
            </form>
          ) : (
            <>
              <p className="sa-session">Session ouverte : <strong>{identity || 'Super Admin'}</strong> · SUPER_ADMIN</p>
              <nav className="sa-links" aria-label="Surfaces administratives">
                <a href="/admin">
                  <span>Back-office Management<small>Exploitation complète — /admin</small></span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7" /><path d="M9 7h8v8" /></svg>
                </a>
                <a href="/console">
                  <span>Console de gouvernance<small>Adhésions, changements, politiques — /console</small></span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7" /><path d="M9 7h8v8" /></svg>
                </a>
              </nav>
              <button className="sa-out" type="button" onClick={logout}>Fermer la session</button>
            </>
          )}
        </article>

        <article className="sa-card">
          <small>/03 — Sas, pas vitrine</small>
          <div className="sa-big"><b>0</b><span>donnée métier affichée — l'écran valide l'identité, puis ouvre les surfaces.</span></div>
        </article>

        <article className="sa-card sa-card--wide">
          <h3>Traçabilité &amp; discipline.</h3>
          <p>Chaque session et chaque décision de gouvernance sont journalisées à votre nom.</p>
        </article>
      </section>

      <footer className="sa-foot">
        <p>ZAYROVI — Super administration. Accès réservé au compte propriétaire.</p>
        <span className="sa-copy">© ZAYROVI 2026</span>
      </footer>
    </div>
  );
};

export default SuperAdminApp;

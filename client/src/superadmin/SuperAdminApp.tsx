import React, { useState } from 'react';
import './superadmin-design-d.css';
import towerBackground from './superadmin-bg.jpg';

/**
 * /superadmin — écran d'entrée propriétaire (compte SUPER_ADMIN uniquement).
 * DESIGN D « Console Nuit » — approuvé par le propriétaire (proposition D v3) :
 * châssis sombre flottant, photo verre urbain DANS la carte (moitié gauche, fondu
 * vers le panneau), barre supérieure, récit à gauche, formulaire sécurisé à droite.
 * La photo est intégrée au bundle (aucune URL distante, CSP respectée).
 * Aucune donnée n'est affichée ici : l'écran valide l'identité, puis ouvre les
 * surfaces existantes (/admin exploitation, /console gouvernance).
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
    <div className="sd-body" style={{ '--sd-bg': `url(${towerBackground})` } as React.CSSProperties}>
      <main className="sd-board">
        <header className="sd-top">
          <span className="sd-logo"><i>Z</i> ZAYROVI</span>
          <nav aria-hidden="true">
            <a href="/superadmin" onClick={(e) => e.preventDefault()}>Accueil</a>
            <a href="/superadmin" onClick={(e) => e.preventDefault()}>Connexion</a>
            <a href="/superadmin" className="on" onClick={(e) => e.preventDefault()}>Super Admin</a>
            <a href="/superadmin" onClick={(e) => e.preventDefault()}>À propos</a>
          </nav>
          <span className="sd-search" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input type="text" placeholder="Recherche" tabIndex={-1} readOnly />
          </span>
        </header>

        <div className="sd-cols">
          {/* Récit propriétaire — posé sur la photo */}
          <section className="sd-story">
            <p className="sd-eyebrow">Super administration</p>
            <h1>Un seul accès. <b>Le contrôle total</b>, vérifié deux fois.</h1>
            <p>L'entrée propriétaire de ZAYROVI : gouverne des adhésions, des changements et des politiques — avec une identité vérifiée strictement avant toute ouverture de surface.</p>
            <div className="sd-cta-row">
              <a className="sd-btn-ghost" href="/console">Console gouvernance</a>
              <a className="sd-btn-blue" href="/admin">Back-office</a>
            </div>
          </section>

          {/* Entrée sécurisée */}
          <section className="sd-entry">
            <h2>Espace Super Admin<i>.</i></h2>

            {phase === 'denied' && (
              <p className="sd-denied" role="alert">
                Ce compte n'est pas Super Admin. La session a été fermée — connectez-vous avec le compte propriétaire.
              </p>
            )}

            {phase !== 'granted' ? (
              <form className="sd-fields" onSubmit={submit}>
                {error && <p className="sd-error" role="alert">{error}</p>}
                <div className="sd-fld">
                  <span className="sd-txt"><small>Email</small>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nom@zayrovi.com" autoComplete="username" required /></span>
                  <span className="sd-ic" aria-hidden="true">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3.5 7l8.5 6 8.5-6" /></svg>
                  </span>
                </div>
                <div className="sd-fld">
                  <span className="sd-txt"><small>Mot de passe</small>
                    <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••••" autoComplete="current-password" required /></span>
                  <button className="sd-eye" type="button" aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setShowPassword(!showPassword)}>
                    {showPassword
                      ? <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" /><line x1="4" y1="4" x2="20" y2="20" /></svg>
                      : <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="2.6" /></svg>}
                  </button>
                </div>
                {needOtp && (
                  <div className="sd-fld sd-fld--otp">
                    <span className="sd-txt"><small>Code de vérification</small>
                      <input inputMode="numeric" value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="123456" autoComplete="one-time-code" /></span>
                  </div>
                )}
                <div className="sd-meta-row">Accès réservé au propriétaire · 2FA si activée</div>
                <button className="sd-btn-submit" type="submit" disabled={busy}>{busy ? 'Vérification…' : 'Connexion sécurisée'}</button>
              </form>
            ) : (
              <>
                <p className="sd-session">Session ouverte : <strong>{identity || 'Super Admin'}</strong> · SUPER_ADMIN</p>
                <nav className="sd-links" aria-label="Surfaces administratives">
                  <a className="sd-link" href="/admin">
                    <span>Back-office Management<small>Exploitation complète — /admin</small></span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7" /><path d="M9 7h8v8" /></svg>
                  </a>
                  <a className="sd-link" href="/console">
                    <span>Console de gouvernance<small>Adhésions, changements, politiques — /console</small></span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7" /><path d="M9 7h8v8" /></svg>
                  </a>
                </nav>
                <button className="sd-logout" type="button" onClick={logout}>Fermer la session</button>
              </>
            )}
            <p className="sd-safe-line">Session chiffrée · protection CSRF · HttpOnly</p>
          </section>
        </div>
      </main>
    </div>
  );
};

export default SuperAdminApp;

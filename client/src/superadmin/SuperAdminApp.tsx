import React, { useEffect, useState } from 'react';
import { BRAND_MARK } from '../design/brandSymbol';
import './superadmin-design-d.css';

/**
 * /superadmin — LOGIN « SESSION OS » (directive propriétaire 01/12, référence
 * Windows sign-in) : fond flouté, avatar circulaire, UNE saisie à la fois avec
 * flèche de continuation, rangée d'options réelles, coins inférieurs fonctionnels.
 * Flux : email → mot de passe → (code 2FA si le compte l'exige) → surfaces.
 * Coin bas-droit : état système réel via /api/ready (pas une décoration).
 * Aucune donnée métier sur cet écran.
 */
type Phase = 'login' | 'denied' | 'granted';
type Step = 'email' | 'password' | 'otp';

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
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [identity, setIdentity] = useState('');
  const [systemUp, setSystemUp] = useState<boolean | null>(null);

  // État système réel — comme l'icône réseau de l'écran de session : vivant ou pas.
  useEffect(() => {
    let active = true;
    fetch('/api/ready', { credentials: 'omit' })
      .then((r) => { if (active) setSystemUp(r.ok); })
      .catch(() => { if (active) setSystemUp(false); });
    return () => { active = false; };
  }, []);

  const submit = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (busy) return;
    if (step === 'email') {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setError('Saisissez une adresse email valide.'); return; }
      setError('');
      setStep('password');
      return;
    }
    setBusy(true);
    setError('');
    const body: Record<string, string> = { email: email.trim(), password };
    if (step === 'otp' && otp.trim()) body.otp = otp.trim();
    const login = await postJson('/api/admin/auth/login', body);
    if (login.status === 401 && login.payload?.code === 'TOTP_REQUIRED') {
      setBusy(false);
      setStep('otp');
      setError('Ce compte exige un code de vérification — saisissez-le.');
      return;
    }
    if (login.status !== 200 || !login.payload?.success) {
      setBusy(false);
      setError(String(login.payload?.error || 'Connexion refusée.'));
      return;
    }
    const me = await fetch('/api/admin/auth/me', { credentials: 'same-origin' });
    const mePayload = await me.json().catch(() => ({}));
    const role = String(mePayload?.data?.user?.role ?? '');
    if (role !== 'SUPER_ADMIN') {
      await postJson('/api/admin/auth/logout', {});
      setBusy(false);
      setPhase('denied');
      return;
    }
    setIdentity(String(mePayload?.data?.user?.name ?? mePayload?.data?.user?.email ?? ''));
    setPhase('granted');
    setBusy(false);
  };

  const back = () => {
    setError('');
    if (step === 'otp') setStep('password');
    else if (step === 'password') { setStep('email'); setPassword(''); }
  };

  const logout = async () => {
    await postJson('/api/admin/auth/logout', {});
    setPhase('login');
    setStep('email');
    setPassword('');
    setOtp('');
    setError('');
  };

  const onKeyDown = (event: React.KeyboardEvent) => { if (event.key === 'Enter') void submit(); };

  const prompt = step === 'email'
    ? 'Saisissez l\'adresse du compte propriétaire.'
    : step === 'password'
      ? 'Saisissez le mot de passe du compte.'
      : 'Saisissez le code à 6 chiffres de votre application d\'authentification.';

  return (
    <div className="sa-wall">
      <div className="sa-scrim" aria-hidden="true" />
      <div className="sa-beam" aria-hidden="true" />

      <main className="sa-session-col">
        <span className="sa-avatar" aria-hidden="true">
          <svg viewBox={BRAND_MARK.viewBox} width="72" height="72" role="img" aria-label="ZAYROVI">
            <path d={BRAND_MARK.d} fill="#0A0A0A" />
          </svg>
        </span>

        {phase === 'granted' ? (
          <>
            <h1 className="sa-name">{identity || 'Super Admin'}</h1>
            <p className="sa-prompt">SUPER_ADMIN — session ouverte. Choisissez la surface :</p>
            <nav className="sa-surfaces" aria-label="Surfaces administratives">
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
        ) : (
          <>
            <h1 className="sa-name">Super Admin</h1>
            <p className="sa-prompt">{phase === 'denied'
              ? 'Ce compte n\'est pas Super Admin — la session a été fermée.'
              : prompt}</p>

            {error && <p className="sa-alert" role="alert">{error}</p>}

            <div className="sa-entry">
              {step === 'email' && (
                <form className="sa-entry-row" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={onKeyDown}
                    placeholder="Email" autoComplete="username" required autoFocus />
                  <button className="sa-arrow" type="submit" disabled={busy} aria-label="Continuer">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
                  </button>
                </form>
              )}
              {step === 'password' && (
                <form className="sa-entry-row" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
                  <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={onKeyDown}
                    placeholder="Mot de passe" autoComplete="current-password" required autoFocus />
                  <button className="sa-arrow" type="submit" disabled={busy} aria-label="Se connecter">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
                  </button>
                </form>
              )}
              {step === 'otp' && (
                <form className="sa-entry-row" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
                  <input inputMode="numeric" value={otp} onChange={(e) => setOtp(e.target.value)} onKeyDown={onKeyDown}
                    placeholder="Code 2FA" autoComplete="one-time-code" autoFocus />
                  <button className="sa-arrow" type="submit" disabled={busy} aria-label="Se connecter">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
                  </button>
                </form>
              )}
            </div>
            <span className="sa-step-label">Étape {step === 'email' ? '1 · Identité' : step === 'password' ? '2 · Secret' : '3 · Double vérification'}</span>
            {step !== 'email' && <button className="sa-back" type="button" onClick={back}>Retour</button>}

            <p className="sa-options-title">Options de connexion</p>
            <div className="sa-options" role="group" aria-label="Options de connexion">
              <button className={`sa-opt${step !== 'email' ? ' on' : ''}`} type="button" title="Mot de passe" aria-label="Continuer vers le mot de passe" onClick={() => { if (step === 'email') void submit(); else setStep('password'); }}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="10.5" width="16" height="9.5" rx="2" /><path d="M8 10.5V8a4 4 0 018 0v2.5" /></svg>
              </button>
              <button className={`sa-opt${showPassword ? ' on' : ''}`} type="button" title={showPassword ? 'Masquer le secret' : 'Afficher le secret'} aria-label="Afficher ou masquer le mot de passe" onClick={() => setShowPassword(!showPassword)}>
                {showPassword
                  ? <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" /><line x1="4" y1="4" x2="20" y2="20" /></svg>
                  : <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="2.6" /></svg>}
              </button>
              <button className="sa-opt" type="button" title="Effacer et recommencer" aria-label="Effacer et recommencer" onClick={() => { setEmail(''); setPassword(''); setOtp(''); setStep('email'); setError(''); }}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16" /><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2" /><path d="M6 7l1 13a2 2 0 002 2h6a2 2 0 002-2l1-13" /></svg>
              </button>
            </div>
          </>
        )}
      </main>

      <span className="sa-corner sa-corner--left">
        <a className="sa-switch" href="/admin">Connexion classique</a>
      </span>
      <span className="sa-corner sa-corner--right">
        <span className="sa-status">
          <span className={`sa-dot${systemUp === false ? ' sa-dot--down' : ''}`} aria-hidden="true" />
          {systemUp === null ? 'Vérification…' : systemUp ? 'Système opérationnel' : 'Service indisponible'}
        </span>
      </span>
    </div>
  );
};

export default SuperAdminApp;

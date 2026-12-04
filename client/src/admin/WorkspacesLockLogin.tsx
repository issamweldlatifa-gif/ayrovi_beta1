import { apiJson } from '../services/apiJson';
import { BUILD_INFO } from './buildInfo';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, loginWorkspaces } from './api';
import type { Permission } from './back-office/resource-ui';
import './workspaces-lock.css';

/**
 * /admin — ÉCRAN DE SESSION « Aurore » (mockup 75 ratifié par le propriétaire
 * 05/12 : « moafiq, applique »). L'atmosphère est dessinée EN CODE — aurore de
 * gradients lents, vignette, carte de verre à bordure lumineuse, monogramme Z
 * jaune/noir glow — AUCUNE photo chargée (l'ancienne œuvre « bloom » sort du
 * bundle). Monde du travail unilingue français (décision propriétaire 05/12).
 * Pas de case « session mémorisée » — tuée par le propriétaire. Porte unique (mockup 74
 * ratifié) : le propriétaire (SUPER_ADMIN) et le compte d'exploitation (ADMIN)
 * entrent par ce verrou — le serveur les résout (sans e-mail ou avec l'e-mail
 * optionnel). Le secret n'est JAMAIS validé côté client : POST
 * /api/admin/auth/login — même throttle, mêmes erreurs génériques, second
 * facteur (TOTP) sur la même saisie. Puce systèmes RÉELLE (GET /api/ready déjà
 * contractuelle), batterie/réseau RÉELS, secousse à chaque échec, voile
 * « Bienvenue », boutons d'alimentation RÉELS (Shut Down coupe la session,
 * Restart recharge). Aucune aide « mot de passe oublié », aucune inscription,
 * aucun fournisseur externe.
 */

type Phase = 'lock' | 'welcome' | 'off';
type Mode = 'password' | 'otp';
type Theme = 'dark' | 'light';

// Ouvert depuis l'application Windows officielle : le système affiche déjà sa propre
// barre d'états réelle — l'écran ne duplique pas la sienne. Reconnaissance par
// user-agent (Electron) ou par ?embedded=1.
const EMBEDDED = typeof window !== 'undefined'
  && (/Electron/i.test(navigator.userAgent)
    || new URLSearchParams(window.location.search).get('embedded') === '1');

const DEFAULT_HINT = 'Votre mot de passe est requis pour ouvrir la session.';
const OTP_HINT = 'Saisissez le code à 6 chiffres de votre application d\u2019authentification.';

type WorkspacesUser = { id: string; email: string; name: string; role: string; permissions: Permission[] };

const WorkspacesLockLogin: React.FC<{ onAuthenticated: (user: WorkspacesUser) => void }> = ({ onAuthenticated }) => {
  const [phase, setPhase] = useState<Phase>('lock');
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [value, setValue] = useState('');
  const [hint, setHint] = useState({ text: DEFAULT_HINT, error: false });
  const [busy, setBusy] = useState(false);
  const [systemUp, setSystemUp] = useState<boolean | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [online, setOnline] = useState(() => navigator.onLine);
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(null);
  const [showSecret, setShowSecret] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    try { return localStorage.getItem('wl-theme') === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
  });
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingSecret = useRef('');

  // Thème ratifié par le mockup 75 — sombre d'abord, choix persistant.
  useEffect(() => {
    try { localStorage.setItem('wl-theme', theme); } catch { /* stockage indisponible */ }
  }, [theme]);

  // Horloge — mise à jour chaque seconde, comme l'écran de session macOS.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // État système réel — la puce d'en-tête affiche GET /api/ready au moment présent.
  useEffect(() => {
    let active = true;
    apiJson('/api/ready', undefined, 'GET')
      .then((r) => { if (active) setSystemUp(r.status === 200); })
      .catch(() => { if (active) setSystemUp(false); });
    return () => { active = false; };
  }, []);

  // Réseau et batterie réels — l'indicateur disparaît si l'API n'existe pas.
  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; charging: boolean }>;
    };
    let cancelled = false;
    nav.getBattery?.().then((b) => { if (!cancelled) setBattery({ level: b.level, charging: b.charging }); }).catch(() => {});
    return () => {
      cancelled = true;
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Re-déclenchement de la secousse : on retire la classe, on force un reflow,
  // on la remet — l'animation repart à chaque échec.
  const shakeField = () => {
    const el = fieldRef.current;
    if (!el) return;
    el.classList.remove('wl-shake');
    void el.offsetWidth;
    el.classList.add('wl-shake');
  };

  const fail = useCallback((message: string) => {
    shakeField();
    setHint({ text: message, error: true });
    setValue('');
    setBusy(false);
    inputRef.current?.focus();
  }, []);

  const resetEntry = () => {
    pendingSecret.current = '';
    setValue('');
    setMode('password');
    setShowSecret(false);
    setHint({ text: DEFAULT_HINT, error: false });
  };

  const submit = async () => {
    if (busy || !value.trim()) return;
    setBusy(true);
    try {
      const user = mode === 'password'
        ? await loginWorkspaces(value, undefined, email)
        : await loginWorkspaces(pendingSecret.current, value);
      // Porte unique (mockup 74 ratifié par le propriétaire 05/12) : le même verrou
      // ouvre les DEUX mondes — le propriétaire (SUPER_ADMIN : son e-mail + mot de
      // passe + second facteur ; le serveur le résout aussi sans e-mail) et le
      // compte d'exploitation (ADMIN, résolu sans e-mail). Après la porte, le shell
      // dessine selon le rôle avec les permissions ratifiées — la salle de contrôle
      // ne s'affiche que pour son titulaire (v6-superadmin-host). Serveur intact :
      // même POST, même throttle, mêmes erreurs génériques.
      const role = String(user?.role ?? '');
      if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') {
        return fail('Connexion refusée.');
      }
      pendingSecret.current = '';
      setPhase('welcome');
      window.setTimeout(() => onAuthenticated(user), 1100);
    } catch (reason: unknown) {
      if (reason instanceof ApiError && (reason.code === 'TOTP_REQUIRED' || reason.code === 'TOTP_INVALID')) {
        if (mode === 'password') pendingSecret.current = value;
        setMode('otp');
        setValue('');
        setShowSecret(false);
        setBusy(false);
        setHint({ text: OTP_HINT, error: false });
        inputRef.current?.focus();
        return;
      }
      if (reason instanceof ApiError && reason.status === 429) {
        return fail('Trop de tentatives. Réessayez dans quelques minutes.');
      }
      return fail(reason instanceof ApiError ? reason.message : 'Mot de passe incorrect.');
    }
  };

  const shutDown = async () => {
    setPhase('off');
    resetEntry();
  };

  const restart = () => {
    resetEntry();
    window.location.reload();
  };

  const dateLabel = (() => {
    const raw = now.toLocaleDateString('fr-FR', { weekday: 'short', month: 'short', day: 'numeric' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  })();
  const timeLabel = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

  return (
    <div className="wl-screen" data-theme={theme}>
      {/* Aurore — dessinée en code, aucune image chargée */}
      <div className="wl-aurora" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="wl-vignette" aria-hidden="true" />

      {phase !== 'off' && (
        <>
          {!EMBEDDED && (
          <div className="wl-topbar">
            <span
              className={`wl-chip${systemUp === false ? ' wl-chip--down' : ''}`}
              role="status"
              title={systemUp === false ? 'Service indisponible' : 'État des systèmes'}
            >
              <i className="wl-dot" aria-hidden="true" />
              <span>{systemUp === null ? 'Vérification…' : systemUp ? 'Tous les systèmes fonctionnent' : 'Systèmes indisponibles'}</span>
            </span>
            <span className="wl-topbar-right">
              {battery && (
                <span title={`Batterie ${Math.round(battery.level * 100)} %`}>
                  <svg width="26" height="12" viewBox="0 0 26 12">
                    <rect x=".75" y=".75" width="21" height="10.5" rx="3" strokeWidth="1.2" opacity=".6" />
                    <rect x="2" y="2" width={Math.max(2, 12 * battery.level)} height="8" rx="1.8" fill="currentColor" stroke="none" />
                    <rect x="23.2" y="4" width="1.8" height="4" rx=".9" fill="currentColor" stroke="none" opacity=".6" />
                  </svg>
                </span>
              )}
              <span title={online ? 'En ligne' : 'Hors ligne'} className={online ? undefined : 'wl-offline'}>
                <svg width="18" height="14" viewBox="0 0 18 14" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M1.5 5a11 11 0 0 1 15 0" />
                  <path d="M4.5 8.2a6.7 6.7 0 0 1 9 0" />
                  <circle cx="9" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
                </svg>
              </span>
              <button type="button" className="wl-theme-btn" aria-label="Basculer le thème clair ou sombre"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                Clair / Sombre
              </button>
            </span>
          </div>
          )}

          <div className="wl-clock">
            <div className="wl-date">{dateLabel}</div>
            <div className="wl-time">{timeLabel}</div>
          </div>
        </>
      )}

      {phase === 'lock' && (
        <main className="wl-login">
          <div className="wl-brandline">
            <div className="wl-mono" aria-hidden="true">Z</div>
            <div className="wl-brandtext">
              <b>ZAYROVI</b>
              <span>Plateforme de travail</span>
            </div>
          </div>

          <div className="wl-card">
            <h1>Connexion</h1>
            <p className="wl-lead">Accédez à votre espace de travail. Chaque tentative est journalisée.</p>

            <form className="wl-form" onSubmit={(e) => { e.preventDefault(); void submit(); }} autoComplete="off">
              {mode === 'password' ? (
                <div className="wl-field wl-email-field">
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="Email (optionnel)"
                    aria-label="Email du compte (optionnel)"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={busy}
                  />
                </div>
              ) : null}
              <div className={`wl-field${value.length > 0 ? ' has-text' : ''}`} ref={fieldRef}>
                <input
                  ref={inputRef}
                  type={mode === 'otp' ? 'text' : showSecret ? 'text' : 'password'}
                  inputMode={mode === 'otp' ? 'numeric' : undefined}
                  autoComplete={mode === 'otp' ? 'one-time-code' : 'current-password'}
                  placeholder={mode === 'otp' ? 'Code de vérification' : 'Mot de passe'}
                  aria-label={mode === 'otp' ? 'Code de vérification' : 'Mot de passe'}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  autoFocus
                  disabled={busy}
                />
                {mode === 'password' ? (
                  <button className="wl-eye" type="button" aria-label="Afficher le mot de passe"
                    onClick={() => setShowSecret((v) => !v)}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" style={{ opacity: showSecret ? .45 : 1 }}>
                      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
                      <circle cx="12" cy="12" r="2.6" />
                    </svg>
                  </button>
                ) : null}
                <button className="wl-go" type="submit" aria-label="Se connecter" disabled={busy}>
                  <svg width="18" height="18" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" /></svg>
                </button>
              </div>
            </form>
            <p className={`wl-hint${hint.error ? ' wl-hint-error' : ''}`} role="status">{hint.text}</p>
            <p className="wl-build">build {BUILD_INFO.id}{BUILD_INFO.at ? ` · ${BUILD_INFO.at}` : ''}</p>
          </div>
        </main>
      )}

      {phase === 'welcome' && (
        <main className="wl-login wl-session" aria-live="polite">
          <div className="wl-brandline">
            <div className="wl-mono" aria-hidden="true">Z</div>
            <div className="wl-brandtext">
              <b>ZAYROVI</b>
              <span>Plateforme de travail</span>
            </div>
          </div>
          <div className="wl-card wl-card--session">
            <h1>Bienvenue</h1>
            <span className="wl-state">
              <span className={`wl-state-dot${systemUp === false ? ' wl-state-dot--down' : ''}`} aria-hidden="true" />
              {systemUp === null ? 'Vérification…' : systemUp ? 'Système opérationnel' : 'Service indisponible'}
            </span>
          </div>
        </main>
      )}

      {phase === 'off' && (
        <main className="wl-off">
          <button className="wl-power-on" type="button" aria-label="Rallumer" onClick={() => { setPhase('lock'); inputRef.current?.focus(); }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 3v8" /><path d="M6.4 6.8a8 8 0 1 0 11.2 0" /></svg>
          </button>
        </main>
      )}

      {phase !== 'off' && (
        <div className="wl-power">
          <button type="button" onClick={() => void shutDown()}>
            <span className="circ">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M12 3v8" /><path d="M6.4 6.8a8 8 0 1 0 11.2 0" /></svg>
            </span>
            Shut Down
          </button>
          <button type="button" onClick={restart}>
            <span className="circ">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 4v4.5h-4.5" /></svg>
            </span>
            Restart
          </button>
        </div>
      )}
    </div>
  );
};

export default WorkspacesLockLogin;

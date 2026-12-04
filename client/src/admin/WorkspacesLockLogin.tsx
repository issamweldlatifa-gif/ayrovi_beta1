import { BUILD_INFO } from './buildInfo';
import React, { useCallback, useRef, useState } from 'react';
import { ApiError, loginWorkspaces } from './api';
import type { Permission } from './back-office/resource-ui';
import './workspaces-lock.css';

/**
 * /admin — ÉCRAN DE CONNEXION FINAL — décision du propriétaire (05/12, capture
 * « User Login » à l'appui) : UNE carte propre et simple, RIEN de plus.
 * Un champ « E-mail ou ID » + « Mot de passe » — le champ unique transmet à la
 * résolution serveur existante (POST /api/admin/auth/login — même throttle,
 * mêmes erreurs génériques, second facteur TOTP). Serveur INTACT. Porte unique
 * (mockup 74 ratifié) : champ vide = résolution automatique du compte, champ
 * rempli = compte exact. COUPÉ À LA RACINE (verdict propriétaire sur Aurore) :
 * aucune icône, aucune horloge, aucune puce systèmes, aucune batterie/réseau,
 * aucun « mot de passe oublié », aucune case de session mémorisée, aucun
 * sélecteur de thème, aucun bouton dans le champ. La mise en page est 100% FLUX
 * (aucun position:absolute dans la feuille) : le clavier mobile ne peut RIEN
 * recouvrir — le formulaire défile naturellement. Responsive bureau + téléphone.
 */

type Phase = 'lock' | 'welcome' | 'off';
type Mode = 'password' | 'otp';

const OTP_HINT = 'Saisissez le code à 6 chiffres de votre application d\u2019authentification.';

type WorkspacesUser = { id: string; email: string; name: string; role: string; permissions: Permission[] };

const WorkspacesLockLogin: React.FC<{ onAuthenticated: (user: WorkspacesUser) => void }> = ({ onAuthenticated }) => {
  const [phase, setPhase] = useState<Phase>('lock');
  const [mode, setMode] = useState<Mode>('password');
  const [identifier, setIdentifier] = useState('');
  const [value, setValue] = useState('');
  const [hint, setHint] = useState({ text: '', error: false });
  const [busy, setBusy] = useState(false);
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingSecret = useRef('');

  // Secousse à chaque échec : on retire la classe, on force un reflow, on la remet.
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
    setIdentifier('');
    setValue('');
    setMode('password');
    setHint({ text: '', error: false });
  };

  const submit = async () => {
    if (busy || !value.trim()) return;
    setBusy(true);
    try {
      const user = mode === 'password'
        ? await loginWorkspaces(value, undefined, identifier)
        : await loginWorkspaces(pendingSecret.current, value);
      // Porte unique (mockup 74 ratifié par le propriétaire 05/12) : le même verrou
      // ouvre les DEUX mondes — le propriétaire (SUPER_ADMIN) et le compte
      // d'exploitation (ADMIN). Après la porte, le shell dessine selon le rôle
      // avec les permissions ratifiées. Serveur intact : même POST, même
      // throttle, mêmes erreurs génériques.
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
        setBusy(false);
        setHint({ text: OTP_HINT, error: false });
        inputRef.current?.focus();
        return;
      }
      if (reason instanceof ApiError && reason.status === 429) {
        return fail('Trop de tentatives. Réessayez dans quelques minutes.');
      }
      return fail(reason instanceof ApiError ? reason.message : 'Email ou mot de passe incorrect.');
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

  return (
    <div className="wl-screen">
      {phase === 'lock' && (
        <main className="wl-login">
          <div className="wl-card">
            <div className="wl-mark" aria-hidden="true">Z</div>
            <h1>Connexion</h1>

            <form className="wl-form" onSubmit={(e) => { e.preventDefault(); void submit(); }} autoComplete="off">
              <label className="wl-lbl" htmlFor="wl-id">E-mail ou ID</label>
              <input
                id="wl-id"
                type="text"
                inputMode="email"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                disabled={busy}
              />

              <label className="wl-lbl" htmlFor="wl-secret">{mode === 'otp' ? 'Code de vérification' : 'Mot de passe'}</label>
              <div className="wl-field" ref={fieldRef}>
                <input
                  id="wl-secret"
                  ref={inputRef}
                  type={mode === 'otp' ? 'text' : 'password'}
                  inputMode={mode === 'otp' ? 'numeric' : undefined}
                  autoComplete={mode === 'otp' ? 'one-time-code' : 'current-password'}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  autoFocus
                  disabled={busy}
                />
              </div>

              <button className="wl-go" type="submit" disabled={busy}>
                {mode === 'otp' ? 'Confirmer' : 'Se connecter'}
              </button>
            </form>

            {hint.text ? (
              <p className={`wl-hint${hint.error ? ' wl-hint-error' : ''}`} role="status">{hint.text}</p>
            ) : null}
            <p className="wl-build">build {BUILD_INFO.id}{BUILD_INFO.at ? ` · ${BUILD_INFO.at}` : ''}</p>
          </div>
        </main>
      )}

      {phase === 'welcome' && (
        <main className="wl-login" aria-live="polite">
          <div className="wl-card wl-card--center">
            <h1>Bienvenue</h1>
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
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 3v8" /><path d="M6.4 6.8a8 8 0 1 0 11.2 0" /></svg>
            </span>
            Shut Down
          </button>
          <button type="button" onClick={restart}>
            <span className="circ">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 4v4.5h-4.5" /></svg>
            </span>
            Restart
          </button>
        </div>
      )}
    </div>
  );
};

export default WorkspacesLockLogin;

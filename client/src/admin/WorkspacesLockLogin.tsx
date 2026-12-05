import { BUILD_INFO } from './buildInfo';
import React, { useCallback, useRef, useState } from 'react';
import { ApiError, loginWorkspaces } from './api';
import type { Permission } from './back-office/resource-ui';
import brandMark from './zayrovi-a-mark.png';
import './workspaces-lock.css';

/**
 * /admin — SYSTÈME DE CONNEXION RATIFIÉ — LES DEUX VARIANTES DU PROPRIÉTAIRE,
 * LITTÉRALEMENT (05/12 : « j'ai donné un nouveau modèle — sur téléphone comment
 * il doit être, et sur bureau/version ordinateur comment il doit être »).
 * - BUREAU (zayrovi-login-desktop-2.html) ≥ 881px : SPLIT — à gauche « Zayrovi »
 *   bleu 56px + « Un espace pour motiver vos équipes et faire avancer le travail,
 *   ensemble. », à droite la CARTE blanche (rayon 28px, champs 60px, bouton 56px),
 *   gap 96px, max 1040px.
 * - TÉLÉPHONE (zayrovi-login-mobile-2.html) ≤ 880px : le logo « a. » centré à
 *   ~25,7% de la hauteur (variable --u = min(100vw,520px)/720 — 1u = 1px de la
 *   maquette 720px), champs 118u commençant à ~40,9%, bouton 88u, PAS de carte
 *   (les champs flottent sur le dégradé), safe-area respectée.
 * Un seul DOM : l'intro texte et le logo a. coexistent, le CSS montre celui de
 * la variante ; la carte devient transparente sur téléphone. VRAIE logique
 * intacte : POST /api/admin/auth/login via loginWorkspaces (même throttle,
 * mêmes erreurs), TOTP sur le même champ, porte unique ratifiée (74 :
 * SUPER_ADMIN + ADMIN), Bienvenue, alimentation RÉELLE en flux, build id au
 * pied (le propriétaire vérifie ses déploiements par cette ligne). Le champ
 * unique transmet à la résolution serveur existante — vide = résolution
 * automatique, rempli = compte exact ; un « numéro mobile » réel exigerait une
 * décision serveur (ligne rouge auth) — NON fait. Police : var(--font-primary)
 * (porte d'identité CI — l'unique écart documenté au modèle).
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
  const [showSecret, setShowSecret] = useState(false);
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingSecret = useRef('');

  // Secousse à chaque échec (retour d'échec réel — le modèle est visuel, ceci est fonctionnel).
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
    setShowSecret(false);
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
      // d'exploitation (ADMIN). Après la porte, le shell dessine selon le rôle.
      // Serveur intact : même POST, même throttle, mêmes erreurs génériques.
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
      {phase !== 'off' && (
        <main className="wl-split">
          <section className="wl-intro">
            <h1>Zayrovi</h1>
            <p>Un espace pour motiver vos équipes et faire avancer le travail, ensemble.</p>
          </section>

          <section className="wl-card" aria-label="Connexion">
            {phase === 'lock' ? (
              <>
                <div className="wl-mbrand">
                  <img alt="Zayrovi" src={brandMark} />
                </div>
                <form className="wl-form" onSubmit={(e) => { e.preventDefault(); void submit(); }} autoComplete="on">
                  <input
                    className="wl-field"
                    type="text"
                    inputMode="email"
                    name="identifiant"
                    placeholder="Numéro mobile ou e-mail"
                    autoComplete="username"
                    aria-label="Numéro mobile ou e-mail"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    disabled={busy}
                  />
                  <div className="wl-pw">
                    <input
                      className="wl-field"
                      id="wl-secret"
                      ref={inputRef}
                      type={mode === 'otp' ? 'text' : showSecret ? 'text' : 'password'}
                      inputMode={mode === 'otp' ? 'numeric' : undefined}
                      name="mot_de_passe"
                      placeholder={mode === 'otp' ? 'Code de vérification' : 'Mot de passe'}
                      autoComplete={mode === 'otp' ? 'one-time-code' : 'current-password'}
                      aria-label={mode === 'otp' ? 'Code de vérification' : 'Mot de passe'}
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      autoFocus
                      disabled={busy}
                    />
                    {mode === 'password' ? (
                      <button
                        className="wl-eye"
                        type="button"
                        aria-label={showSecret ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                        aria-pressed={showSecret}
                        onClick={() => setShowSecret((v) => !v)}
                      >
                        <svg className="on" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
                        <svg className="off" viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.8 8.3 2 12 2 12s3.5 7 10 7c1.6 0 3-.4 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
                      </button>
                    ) : null}
                  </div>
                  <button className="wl-submit" type="submit" disabled={busy}>
                    {mode === 'otp' ? 'Confirmer' : 'Se connecter'}
                  </button>
                  {hint.text ? (
                    <p className={`wl-hint${hint.error ? ' wl-hint-error' : ''}`} role="status">{hint.text}</p>
                  ) : null}
                </form>
              </>
            ) : (
              <p className="wl-welcome">Bienvenue</p>
            )}
          </section>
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
        <div className="wl-bottom">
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
          <p className="wl-foot">© 2026 Zayrovi · build {BUILD_INFO.id}{BUILD_INFO.at ? ` · ${BUILD_INFO.at}` : ''}</p>
        </div>
      )}
    </div>
  );
};

export default WorkspacesLockLogin;

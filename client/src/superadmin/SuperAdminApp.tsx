import React, { useEffect, useRef, useState } from 'react';
import wallpaper from './lock-wallpaper.jpg';
import wallpaperWide from './lock-wallpaper-wide.jpg';
import './superadmin-macos.css';

/**
 * /superadmin — ÉCRAN DE SESSION « macOS lock screen » (directive propriétaire,
 * transcription fidèle de mac-login-bigsur.html) : photo plein cadre, horloge
 * géante à la seconde, avatar, UNE saisie de mot de passe (verre dépoli),
 * flèche visible dès la première frappe, aide « ? », Shake à chaque échec,
 * voile « Welcome » puis session ouverte. Boutons d'alimentation RÉELS :
 * Shut Down coupe la session (écran noir + rallumage), Restart la recharge.
 * Le secret n'est JAMAIS validé côté client : POST /api/admin/auth/login
 * (sans email → le serveur cible le compte propriétaire SUPER_ADMIN unique ;
 * même throttle, mêmes erreurs génériques, 2FA gérée sur la même saisie).
 */

type Phase = 'lock' | 'welcome' | 'granted' | 'off';
type Mode = 'password' | 'otp';

// Ouvert depuis l'application Windows officielle : le système affiche déjà sa
// propre barre d'états réelle — l'écran ne duplique pas la sienne. La fenêtre
// est reconnue par son user-agent (Electron) ou par ?embedded=1 : même une
// ancienne copie de l'application se corrige seule au chargement de la page.
const EMBEDDED = typeof window !== 'undefined'
  && (/Electron/i.test(navigator.userAgent)
    || new URLSearchParams(window.location.search).get('embedded') === '1');

// L'écran reste PLEIN CADRE, comme un vrai lock screen : l'œuvre paysage 16:9
// (même composition, prolongée par continuation) couvre les écrans paysages sans
// zoom destructeur ni bandes ; l'original 9:16 couvre les écrans verticaux (mobile).
const wallpaperFor = (w: number, h: number) => (w / h >= 1 ? wallpaperWide : wallpaper);

const DEFAULT_HINT = 'Votre mot de passe est requis pour ouvrir la session.';
const OTP_HINT = 'Saisissez le code à 6 chiffres de votre application d\u2019authentification.';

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
  const [phase, setPhase] = useState<Phase>('lock');
  const [mode, setMode] = useState<Mode>('password');
  const [value, setValue] = useState('');
  const [identity, setIdentity] = useState('');
  const [hint, setHint] = useState({ text: DEFAULT_HINT, error: false });
  const [busy, setBusy] = useState(false);
  const [systemUp, setSystemUp] = useState<boolean | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [wallpaperSrc, setWallpaperSrc] = useState(() => wallpaperFor(window.innerWidth, window.innerHeight));
  const [online, setOnline] = useState(() => navigator.onLine);
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingSecret = useRef('');

  // Fond : suit l'orientation de la fenêtre (bascule sans rechargement).
  useEffect(() => {
    const onResize = () => setWallpaperSrc(wallpaperFor(window.innerWidth, window.innerHeight));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Horloge — mise à jour chaque seconde, comme l'écran de session macOS.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // État système réel (coin réseau de la barre d'état : vivant ou pas).
  useEffect(() => {
    let active = true;
    fetch('/api/ready', { credentials: 'omit' })
      .then((r) => { if (active) setSystemUp(r.ok); })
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
  // on la remet — l'animation repart à chaque échec (astuce de la maquette).
  const shakeField = () => {
    const el = fieldRef.current;
    if (!el) return;
    el.classList.remove('mc-shake');
    void el.offsetWidth;
    el.classList.add('mc-shake');
  };

  const fail = (message: string) => {
    shakeField();
    setHint({ text: message, error: true });
    setValue('');
    setBusy(false);
    inputRef.current?.focus();
  };

  const resetEntry = () => {
    pendingSecret.current = '';
    setValue('');
    setMode('password');
    setHint({ text: DEFAULT_HINT, error: false });
  };

  const submit = async () => {
    if (busy || !value.trim()) return;
    setBusy(true);
    const body: Record<string, string> = mode === 'password'
      ? { password: value }
      : { password: pendingSecret.current, otp: value.trim() };
    const login = await postJson('/api/admin/auth/login', body);
    if (login.status === 401 && login.payload?.code === 'TOTP_REQUIRED') {
      pendingSecret.current = value;
      setMode('otp');
      setValue('');
      setBusy(false);
      setHint({ text: OTP_HINT, error: false });
      inputRef.current?.focus();
      return;
    }
    if (login.status !== 200 || !login.payload?.success) {
      return fail(String(login.payload?.error || 'Mot de passe incorrect.'));
    }
    const me = await fetch('/api/admin/auth/me', { credentials: 'same-origin' });
    const mePayload = await me.json().catch(() => ({}));
    const user = mePayload?.data?.user;
    if (String(user?.role ?? '') !== 'SUPER_ADMIN') {
      await postJson('/api/admin/auth/logout', {});
      return fail('Connexion refusée.');
    }
    pendingSecret.current = '';
    setIdentity(String(user?.name || user?.email || 'Super Admin'));
    setPhase('welcome');
    window.setTimeout(() => setPhase('granted'), 1500);
    setBusy(false);
  };

  const logout = async () => {
    await postJson('/api/admin/auth/logout', {});
    resetEntry();
    setIdentity('');
    setPhase('lock');
    inputRef.current?.focus();
  };

  const shutDown = async () => {
    await postJson('/api/admin/auth/logout', {});
    resetEntry();
    setIdentity('');
    setPhase('off');
  };

  const restart = async () => {
    await postJson('/api/admin/auth/logout', {});
    window.location.reload();
  };

  const dateLabel = (() => {
    const raw = now.toLocaleDateString('fr-FR', { weekday: 'short', month: 'short', day: 'numeric' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  })();
  const timeLabel = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

  return (
    <div className="mc-screen" style={{ backgroundImage: `url(${wallpaperSrc})` }}>
      {phase !== 'off' && (
        <>
          {!EMBEDDED && (
          <div className="mc-status" aria-hidden="true">
            <span>Français – AZERTY</span>
            {battery && (
              <span title={`Batterie ${Math.round(battery.level * 100)} %`}>
                <svg width="26" height="12" viewBox="0 0 26 12">
                  <rect x=".75" y=".75" width="21" height="10.5" rx="3" strokeWidth="1.2" opacity=".6" />
                  <rect x="2" y="2" width={Math.max(2, 12 * battery.level)} height="8" rx="1.8" fill="currentColor" stroke="none" />
                  <rect x="23.2" y="4" width="1.8" height="4" rx=".9" fill="currentColor" stroke="none" opacity=".6" />
                </svg>
              </span>
            )}
            <span title={online ? 'En ligne' : 'Hors ligne'} className={online ? undefined : 'mc-offline'}>
              <svg width="18" height="14" viewBox="0 0 18 14" strokeWidth="1.8" strokeLinecap="round">
                <path d="M1.5 5a11 11 0 0 1 15 0" />
                <path d="M4.5 8.2a6.7 6.7 0 0 1 9 0" />
                <circle cx="9" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
              </svg>
            </span>
          </div>
          )}

          <div className="mc-clock">
            <div className="mc-date">{dateLabel}</div>
            <div className="mc-time">{timeLabel}</div>
          </div>
        </>
      )}

      {phase === 'lock' && (
        <main className="mc-login">
          <div className="mc-avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.2" /><path d="M3.5 22c.6-4.6 4.2-7 8.5-7s7.9 2.4 8.5 7z" /></svg>
          </div>
          <div className="mc-name">Super Admin</div>

          <form className="mc-form" onSubmit={(e) => { e.preventDefault(); void submit(); }} autoComplete="off">
            <div className={`mc-field${value.length > 0 ? ' has-text' : ''}`} ref={fieldRef}>
              <input
                ref={inputRef}
                type={mode === 'otp' ? 'text' : 'password'}
                inputMode={mode === 'otp' ? 'numeric' : undefined}
                autoComplete={mode === 'otp' ? 'one-time-code' : 'current-password'}
                placeholder={mode === 'otp' ? 'Code de vérification' : 'Mot de passe'}
                aria-label={mode === 'otp' ? 'Code de vérification' : 'Mot de passe'}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                autoFocus
                disabled={busy}
              />
              <button className="mc-go" type="submit" aria-label="Se connecter" disabled={busy}>
                <svg width="18" height="18" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" /></svg>
              </button>
            </div>
            <button className="mc-help" type="button" aria-label="Aide mot de passe"
              onClick={() => setHint({ text: mode === 'otp' ? OTP_HINT : 'Le secret est vérifié côté serveur — aucune donnée n\u2019est stockée ici.', error: false })}>
              ?
            </button>
          </form>
          <p className={`mc-hint${hint.error ? ' mc-hint-error' : ''}`} role="status">{hint.text}</p>
        </main>
      )}

      {phase === 'granted' && (
        <main className="mc-login mc-session">
          <div className="mc-avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.2" /><path d="M3.5 22c.6-4.6 4.2-7 8.5-7s7.9 2.4 8.5 7z" /></svg>
          </div>
          <div className="mc-name">{identity || 'Super Admin'}</div>
          <span className="mc-state">
            <span className={`mc-state-dot${systemUp === false ? ' mc-state-dot--down' : ''}`} aria-hidden="true" />
            {systemUp === null ? 'Vérification…' : systemUp ? 'Système opérationnel' : 'Service indisponible'}
          </span>
          <button className="mc-logout" type="button" onClick={() => void logout()}>Fermer la session</button>
        </main>
      )}

      {phase === 'off' && (
        <main className="mc-off">
          <button className="mc-power-on" type="button" aria-label="Rallumer" onClick={() => { setPhase('lock'); inputRef.current?.focus(); }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 3v8" /><path d="M6.4 6.8a8 8 0 1 0 11.2 0" /></svg>
          </button>
        </main>
      )}

      {phase !== 'off' && (
        <div className="mc-power">
          <button type="button" onClick={() => void shutDown()}>
            <span className="circ">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M12 3v8" /><path d="M6.4 6.8a8 8 0 1 0 11.2 0" /></svg>
            </span>
            Shut Down
          </button>
          <button type="button" onClick={() => void restart()}>
            <span className="circ">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 4v4.5h-4.5" /></svg>
            </span>
            Restart
          </button>
        </div>
      )}

      <div className={`mc-welcome${phase === 'welcome' ? ' show' : ''}`}>Welcome</div>
    </div>
  );
};

export default SuperAdminApp;

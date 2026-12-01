import React, { useState } from 'react';
import { AlertCircle, ArrowUpRight, LogOut, ShieldCheck } from '../components/QatafoIcons';
import './superadmin.css';

/**
 * /superadmin — écran d'entrée propriétaire (compte SUPER_ADMIN uniquement).
 * Base fonctionnelle sobre ; la direction design finale de cet écran reste une
 * directive explicite du propriétaire (commande ZADM-UIX). Aucune donnée n'est
 * affichée ici : l'écran valide l'identité, puis ouvre les surfaces existantes.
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
    <div className="sa-surface">
      <main className="sa-card">
        <div className="sa-mark"><ShieldCheck size={26} aria-hidden="true" /></div>
        <p className="sa-eyebrow">ZAYROVI · Super administration</p>
        <h1 className="sa-title">Accès propriétaire</h1>
        <p className="sa-subtitle">Entrée réservée au compte Super Admin. Vérification d'identité stricte, aucune liste d'utilisateurs ni donnée métier sur cet écran.</p>

        {phase === 'denied' && (
          <div className="sa-denied" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>Ce compte n'est pas Super Admin. La session a été fermée ; connectez-vous depuis <a href="/admin" style={{ color: '#f2b8bd' }}>/admin</a> avec un compte autorisé.</span>
          </div>
        )}

        {phase !== 'granted' ? (
          <form onSubmit={submit}>
            {error && <p className="sa-error" role="alert">{error}</p>}
            <div className="sa-field">
              <label htmlFor="sa-email">Adresse email</label>
              <input id="sa-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>
            <div className="sa-field">
              <label htmlFor="sa-password">Mot de passe</label>
              <input id="sa-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            </div>
            {needOtp && (
              <div className="sa-field">
                <label htmlFor="sa-otp">Code de vérification (6 chiffres)</label>
                <input id="sa-otp" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(event) => setOtp(event.target.value)} />
              </div>
            )}
            <button className="sa-submit" type="submit" disabled={busy}>{busy ? 'Vérification…' : 'Ouvrir la session'}</button>
            <span className="sa-chip">Base fonctionnelle · design final : directive propriétaire</span>
          </form>
        ) : (
          <>
            <p className="sa-session">Session ouverte : <strong>{identity || 'Super Admin'}</strong> · SUPER_ADMIN</p>
            <nav className="sa-links" aria-label="Surfaces administratives">
              <a className="sa-link" href="/admin">
                <span>Back-office Management<small>Exploitation complète — /admin</small></span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <a className="sa-link" href="/console">
                <span>Console de gouvernance<small>Adhésions, changements, politiques — /console</small></span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </nav>
            <button className="sa-logout" type="button" onClick={logout}><LogOut size={14} aria-hidden="true" /> Fermer la session</button>
          </>
        )}
      </main>
    </div>
  );
};

export default SuperAdminApp;

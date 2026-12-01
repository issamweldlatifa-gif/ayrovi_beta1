import React, { useCallback, useEffect, useState } from 'react';
import { consoleApi, getConsoleCsrf, consoleList } from '../api';
import { Badge, Btn, Card, dateTime, EmptyRow, ErrorBox, Field, OkLine } from '../ui';

/**
 * COMPTES — Phase 2 (directive propriétaire 01/12) : la gestion des comptes
 * d'exploitation qui ouvrent « Zayrovi Workspaces ». Création (rôles opérateurs
 * uniquement — le compte propriétaire est unique), activation/désactivation
 * (les sessions de l'agent sont coupées par le serveur), réinitialisation de
 * mot de passe, changement de rôle, remise à zéro de la 2FA. Tout repose sur
 * les contrats existants (users:write) — aucune nouvelle prérogative.
 */

type UserRow = { id: string; email: string; name: string; role: string; active: number; totp_enabled: number; last_login_at?: string; created_at: string };

const OPERATOR_ROLES = ['ADMIN', 'CONTENT_MANAGER', 'ORDER_MANAGER'] as const;
const ROLE_LABELS: Record<string, string> = { ADMIN: 'Exploitation', CONTENT_MANAGER: 'Contenu', ORDER_MANAGER: 'Commandes' };

const AccountsSection: React.FC<{ selfId: string }> = ({ selfId }) => {
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'ADMIN' as (typeof OPERATOR_ROLES)[number] });
  const [resetFor, setResetFor] = useState('');
  const [resetPassword, setResetPassword] = useState('');

  const load = useCallback(async () => {
    setError('');
    try { setRows(await consoleList<UserRow>('/users').then((result) => result.rows)); }
    catch (reason: any) { setError(reason?.message || 'Comptes indisponibles.'); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const run = async (id: string, action: () => Promise<unknown>, message: string) => {
    setBusy(id);
    setError('');
    setNotice('');
    try { await action(); setNotice(message); await load(); }
    catch (reason: any) { setError(reason?.message || 'Action refusée.'); }
    finally { setBusy(''); }
  };

  const create = async () => {
    setBusy('new');
    setError('');
    setNotice('');
    try {
      await consoleApi('/users', { method: 'POST', body: form });
      setNotice(`Compte « ${form.name} » créé — il ouvre Zayrovi Workspaces.`);
      setForm({ name: '', email: '', password: '', role: 'ADMIN' });
      setCreating(false);
      await load();
    } catch (reason: any) { setError(reason?.message || 'Création refusée.'); }
    finally { setBusy(''); }
  };

  return (
    <div className="sa-section">
      <Card title="Comptes d'exploitation" aside={<Btn tone="accent" onClick={() => setCreating((current) => !current)}>+ Nouveau compte</Btn>}>
        {notice && <OkLine>{notice}</OkLine>}
        {error && <ErrorBox message={error} />}
        {!error && rows === null && <EmptyRow>Chargement des comptes…</EmptyRow>}
        {rows && rows.length > 0 && (
          <table className="sa-table">
            <thead><tr><th>Compte</th><th>Rôle</th><th>État</th><th>2FA</th><th>Dernière connexion</th><th /></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.name}</strong>{row.id === selfId && <Badge tone="accent">vous</Badge>}<span className="sa-sub">{row.email}</span></td>
                  <td>
                    <select
                      className="sa-select"
                      value={row.role}
                      disabled={row.id === selfId || busy === row.id}
                      onChange={(e) => void run(row.id, () => consoleApi(`/users/${row.id}`, { method: 'PUT', body: { role: e.target.value } }), 'Rôle mis à jour.')}
                      aria-label={`Rôle de ${row.name}`}
                    >
                      {row.role === 'SUPER_ADMIN' && <option value="SUPER_ADMIN">Propriétaire</option>}
                      {OPERATOR_ROLES.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
                    </select>
                  </td>
                  <td>{Number(row.active) === 1 ? <Badge tone="ok">Actif</Badge> : <Badge tone="off">Désactivé</Badge>}</td>
                  <td>{Number(row.totp_enabled) === 1 ? <Badge tone="ok">Active</Badge> : <Badge tone="off">—</Badge>}</td>
                  <td>{dateTime(row.last_login_at)}</td>
                  <td className="sa-actions">
                    {row.id !== selfId && (
                      <>
                        <Btn
                          disabled={busy === row.id}
                          onClick={() => void run(row.id, () => consoleApi(`/users/${row.id}`, { method: 'PUT', body: { active: Number(row.active) !== 1 } }), Number(row.active) === 1 ? 'Compte désactivé — sessions coupées.' : 'Compte réactivé.')}
                        >{Number(row.active) === 1 ? 'Désactiver' : 'Activer'}</Btn>
                        {resetFor === row.id ? (
                          <span className="sa-inline-form">
                            <input
                              type="password"
                              value={resetPassword}
                              onChange={(e) => setResetPassword(e.target.value)}
                              placeholder="Nouveau mot de passe (12+)"
                              aria-label="Nouveau mot de passe"
                            />
                            <Btn
                              tone="accent"
                              disabled={busy === row.id || resetPassword.length < 12}
                              onClick={() => void run(row.id, () => consoleApi(`/users/${row.id}`, { method: 'PUT', body: { password: resetPassword } }), 'Mot de passe réinitialisé — sessions coupées.').then(() => { setResetFor(''); setResetPassword(''); })}
                            >Enregistrer</Btn>
                            <Btn onClick={() => { setResetFor(''); setResetPassword(''); }}>Annuler</Btn>
                          </span>
                        ) : <Btn onClick={() => setResetFor(row.id)}>Mot de passe</Btn>}
                        {Number(row.totp_enabled) === 1 && (
                          <Btn
                            tone="danger"
                            disabled={busy === row.id}
                            onClick={() => void run(row.id, () => consoleApi(`/users/${row.id}`, { method: 'PUT', body: { resetTwoFactor: true } }), '2FA réinitialisée — l\u2019agent la reconfigure à sa prochaine connexion.')}
                          >Reset 2FA</Btn>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {creating && (
          <form
            className="sa-form"
            onSubmit={(e) => { e.preventDefault(); void create(); }}
          >
            <h4>Nouveau compte d'exploitation</h4>
            <div className="sa-form-grid">
              <Field label="Nom"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={100} placeholder="Nom complet" /></Field>
              <Field label="Email"><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required placeholder="agent@zayrovi.tn" /></Field>
              <Field label="Mot de passe (12 caractères minimum)"><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={12} autoComplete="new-password" /></Field>
              <Field label="Rôle">
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as (typeof OPERATOR_ROLES)[number] })}>
                  {OPERATOR_ROLES.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]} ({role})</option>)}
                </select>
              </Field>
            </div>
            <footer>
              <Btn tone="accent" type="submit" disabled={busy === 'new' || !form.name || !form.email || form.password.length < 12}>Créer le compte</Btn>
              <Btn onClick={() => setCreating(false)}>Annuler</Btn>
            </footer>
          </form>
        )}
      </Card>
      <p className="sa-note">Les comptes d'exploitation ouvrent « Zayrovi Workspaces » (/admin). Le compte propriétaire ouvre Super Admin et conserve toutes les prérogatives. Désactiver un compte ou changer son mot de passe ferme immédiatement ses sessions.</p>
    </div>
  );
};

export default AccountsSection;

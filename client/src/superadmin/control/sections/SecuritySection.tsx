import React, { useCallback, useEffect, useState } from 'react';
import { consoleApi, consoleList } from '../api';
import { Badge, Btn, Card, dateTime, EmptyRow, ErrorBox, OkLine } from '../ui';

/**
 * SÉCURITÉ — Phase 4 (directive propriétaire 01/12) :
 *   • 2FA des comptes : état réel par agent + remise à zéro (l'agent la
 *     reconfigure à sa prochaine connexion) — contrats existants ;
 *   • plateforme en lecture : environnement (répertoires) et auto-test du
 *     noyau — aucun lancement, aucun provider payant ;
 *   • sauvegarde manuelle : instantané JSON téléchargé LOCALEMENT (comptes,
 *     réglages, 100 dernières entrées d'audit, finance du mois) — aucun
 *     serveur nouveau, aucun service distant.
 */

type UserRow = { id: string; email: string; name: string; role: string; active: number; totp_enabled: number };
type EnvPayload = { dataDirectory?: string; readiness?: Record<string, unknown> };

const SecuritySection: React.FC = () => {
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [env, setEnv] = useState<EnvPayload | null>(null);
  const [selfTest, setSelfTest] = useState<{ ok: boolean | null; detail: string }>({ ok: null, detail: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try { setUsers((await consoleList<UserRow>('/users')).rows); }
    catch (reason: any) { setError(reason?.message || 'Comptes indisponibles.'); }
    try { setEnv(await consoleApi<EnvPayload>('/core/environment')); }
    catch { setEnv(null); }
    try {
      const detail = await consoleApi<any>('/core/environment/self-test');
      setSelfTest({ ok: true, detail: String(detail?.status ?? detail?.result ?? 'ok') });
    } catch (reason: any) { setSelfTest({ ok: false, detail: reason?.message || 'auto-test indisponible' }); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const resetTwoFactor = async (row: UserRow) => {
    setBusy(row.id);
    setError('');
    setNotice('');
    try { await consoleApi(`/users/${row.id}`, { method: 'PUT', body: { resetTwoFactor: true } }); setNotice(`2FA réinitialisée pour « ${row.name} ».`); await load(); }
    catch (reason: any) { setError(reason?.message || 'Action refusée.'); }
    finally { setBusy(''); }
  };

  const exportSnapshot = async () => {
    setExporting(true);
    setError('');
    try {
      const [usersRows, settings, audit, finance] = await Promise.all([
        consoleList('/users'),
        consoleList('/settings').catch(() => ({ rows: [], total: 0 })),
        consoleList('/audit-logs?pageSize=100&page=1').catch(() => ({ rows: [], total: 0 })),
        consoleApi(`/reports/finance?from=${new Date().toISOString().slice(0, 7)}-01&to=${new Date().toISOString().slice(0, 10)}`).catch(() => null),
      ]);
      const snapshot = {
        kind: 'zayrovi-superadmin-snapshot',
        exported_at: new Date().toISOString(),
        accounts: usersRows.rows,
        settings: settings.rows.map((row: any) => ({ setting_key: row.setting_key, setting_value: row.setting_value })),
        audit_recent: audit.rows.slice(0, 100).map((row: any) => ({ created_at: row.created_at, action: row.action, module: row.module, user_name: row.user_name })),
        finance_current_month: finance,
      };
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `zayrovi-superadmin-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setNotice('Instantané exporté localement (JSON) — aucun serveur nouveau, aucun service distant.');
    } catch (reason: any) {
      setError(reason?.message || 'Export refusé.');
    } finally { setExporting(false); }
  };

  return (
    <div className="sa-section">
      {notice && <OkLine>{notice}</OkLine>}
      {error && <ErrorBox message={error} />}
      <div className="sa-grid sa-grid--2">
        <Card title="Double authentification des comptes">
          {users === null && !error && <EmptyRow>Chargement…</EmptyRow>}
          {users && (
            <table className="sa-table">
              <thead><tr><th>Compte</th><th>Rôle</th><th>2FA</th><th /></tr></thead>
              <tbody>
                {users.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.name}</strong><span className="sa-sub">{row.email}</span></td>
                    <td><Badge tone="accent">{row.role}</Badge></td>
                    <td>{Number(row.totp_enabled) === 1 ? <Badge tone="ok">Active</Badge> : <Badge tone="off">Non configurée</Badge>}</td>
                    <td>{Number(row.totp_enabled) === 1 && <Btn tone="danger" disabled={busy === row.id} onClick={() => void resetTwoFactor(row)}>Réinitialiser</Btn>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="sa-note">Un compte avec 2FA active exige le code à sa connexion (TOTP). « Réinitialiser » annule sa configuration : l'agent la refait à sa prochaine ouverture de session.</p>
        </Card>

        <Card title="Plateforme — lecture">
          <dl className="sa-kv">
            <div><dt>Répertoire des données</dt><dd className="sa-mono">{env?.dataDirectory ?? '—'}</dd></div>
            <div><dt>Auto-test du noyau</dt><dd>{selfTest.ok === null ? '…' : selfTest.ok ? <Badge tone="ok">{selfTest.detail}</Badge> : <Badge tone="warn">{selfTest.detail}</Badge>}</dd></div>
          </dl>
          <footer><Btn onClick={() => void load()}>Revérifier</Btn></footer>
          <p className="sa-note">Lecture seule : aucun lancement d'action d'exploitation depuis cette console.</p>
        </Card>
      </div>

      <Card title="Sauvegarde manuelle">
        <p className="sa-note">Télécharge un instantané JSON (comptes, réglages, 100 dernières entrées d'audit, finance du mois). Le fichier est enregistré LOCALEMENT — aucun serveur nouveau, aucun service distant.</p>
        <footer><Btn tone="accent" disabled={exporting} onClick={() => void exportSnapshot()}>{exporting ? 'Export en cours…' : 'Exporter l\u2019instantané (JSON)'}</Btn></footer>
        <p className="sa-note">Programmes suivants (sur décision du propriétaire) : adhésions et sauvegardes planifiées — sans engagement payant sans accord exprès.</p>
      </Card>
    </div>
  );
};

export default SecuritySection;

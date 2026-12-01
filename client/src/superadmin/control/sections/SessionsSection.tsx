import React, { useCallback, useEffect, useState } from 'react';
import { consoleApi } from '../api';
import { Badge, Btn, Card, dateTime, EmptyRow, ErrorBox } from '../ui';

/**
 * SESSIONS — directive propriétaire 01/12 (§4) : les sessions actives de la
 * plateforme, révocables à distance. Section dédiée (le journal d'audit reste
 * dans « Audit Explorer »). Deux étapes pour la révocation : « Fermer »
 * devient « Confirmer » — aucune action irréversible au premier clic.
 */

type SessionRow = { id: string; user_name: string; user_email: string; user_role: string; created_at: string; last_seen_at: string; mfa_verified: number };

const SessionsSection: React.FC = () => {
  const [rows, setRows] = useState<SessionRow[] | null>(null);
  const [error, setError] = useState('');
  const [armed, setArmed] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setError('');
    try { setRows(await consoleApi<SessionRow[]>('/auth/sessions')); }
    catch (reason: any) { setRows(null); setError(reason?.message || 'Sessions indisponibles.'); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const revoke = async (id: string) => {
    setBusy(id);
    try { await consoleApi(`/auth/sessions/${id}`, { method: 'DELETE' }); setArmed(''); await load(); }
    catch (reason: any) { setError(reason?.message || 'Révocation refusée.'); }
    finally { setBusy(''); }
  };

  return (
    <div className="sa-section">
      <Card title="Sessions actives" aside={<Btn onClick={() => void load()}>Rafraîchir</Btn>}>
        {error && <ErrorBox message={error} />}
        {!error && rows === null && <EmptyRow>Chargement des sessions…</EmptyRow>}
        {!error && rows?.length === 0 && <EmptyRow>Aucune session ouverte.</EmptyRow>}
        {rows && rows.length > 0 && (
          <table className="sa-table">
            <thead><tr><th>Compte</th><th>Rôle</th><th>Ouverte</th><th>Dernière activité</th><th>2FA</th><th /></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.user_name}</strong><span className="sa-sub">{row.user_email}</span></td>
                  <td><Badge tone="accent">{row.user_role}</Badge></td>
                  <td>{dateTime(row.created_at)}</td>
                  <td>{dateTime(row.last_seen_at)}</td>
                  <td>{Number(row.mfa_verified) === 1 ? <Badge tone="ok">Actif</Badge> : <Badge tone="off">—</Badge>}</td>
                  <td>
                    {armed === row.id
                      ? <Btn tone="danger" disabled={busy === row.id} onClick={() => void revoke(row.id)}>Confirmer</Btn>
                      : <Btn onClick={() => setArmed(row.id)}>Fermer</Btn>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="sa-note">Les identifiants affichés sont des préfixes tronqués du hachage de session — jamais le cookie. La fermeture est audité (REVOKE_SESSION).</p>
      </Card>
    </div>
  );
};

export default SessionsSection;

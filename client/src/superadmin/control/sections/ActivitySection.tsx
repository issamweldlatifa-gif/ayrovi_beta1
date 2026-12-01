import React, { useCallback, useEffect, useState } from 'react';
import { consoleList } from '../api';
import { Badge, Btn, Card, dateTime, EmptyRow, ErrorBox } from '../ui';

/**
 * ACTIVITÉ — Phase 1 (directive propriétaire 01/12) : le journal d'audit réel
 * (qui a fait quoi, quand — filtrable par module) et les sessions ouvertes,
 * révocables à distance. Deux étapes pour la révocation : « Fermer » devient
 * « Confirmer » — aucune action irréversible au premier clic.
 */

type AuditRow = { id: string; action: string; module: string; entity_id?: string; user_name?: string; created_at: string; ip_address?: string };
type SessionRow = { id: string; user_name: string; user_email: string; user_role: string; created_at: string; last_seen_at: string; mfa_verified: number };

const MODULES = ['', 'USERS', 'SETTINGS', 'ORDERS', 'CMS', 'FINANCE', 'AI_KNOWLEDGE', 'BACK_OFFICE'] as const;

const Journal: React.FC = () => {
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [error, setError] = useState('');
  const [module, setModule] = useState<string>('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');

  const load = useCallback(async (targetModule: string, targetPage: number) => {
    setBusy(true);
    setError('');
    try {
      const query = `pageSize=20&page=${targetPage}${targetModule ? `&module=${targetModule}` : ''}`;
      const result = await consoleList<AuditRow>(`/audit-logs?${query}`);
      setRows(result.rows);
      setTotalPages(Math.max(1, Math.ceil(result.total / 20)));
    } catch (reason: any) {
      setRows(null);
      setError(reason?.message || 'Journal indisponible.');
    } finally { setBusy(false); }
  }, []);

  useEffect(() => { void load(module, page); }, [load, module, page]);

  return (
    <Card title="Journal d'activité" aside={(
      <select className="sa-select" value={module} onChange={(e) => { setModule(e.target.value); setPage(1); }} aria-label="Filtrer par module">
        {MODULES.map((value) => <option key={value} value={value}>{value ? value : 'Tous les modules'}</option>)}
      </select>
    )}>
      <input
        className="sa-search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Rechercher : utilisateur, action, IP…"
        aria-label="Rechercher dans le journal"
      />
      {error && <ErrorBox message={error} />}
      {!error && rows === null && <EmptyRow>Chargement du journal…</EmptyRow>}
      {!error && rows?.length === 0 && <EmptyRow>Aucune activité pour ce filtre.</EmptyRow>}
      {rows && rows.length > 0 && (
        <table className="sa-table">
          <thead><tr><th>Quand</th><th>Qui</th><th>Action</th><th>Module</th><th>IP</th></tr></thead>
          <tbody>
            {rows
              .filter((row) => {
                const needle = query.trim().toLowerCase();
                if (!needle) return true;
                return [row.action, row.user_name, row.module, row.ip_address, row.entity_id]
                  .some((field) => String(field ?? '').toLowerCase().includes(needle));
              })
              .map((row) => (
              <tr key={row.id}>
                <td>{dateTime(row.created_at)}</td>
                <td>{row.user_name || '—'}</td>
                <td className="sa-mono">{row.action}</td>
                <td><Badge tone="accent">{row.module}</Badge></td>
                <td className="sa-mono">{row.ip_address || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <footer className="sa-pager">
        <Btn onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={busy || page <= 1}>Précédent</Btn>
        <span>Page {page} / {totalPages}</span>
        <Btn onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={busy || page >= totalPages}>Suivant</Btn>
      </footer>
    </Card>
  );
};

const AuditSection: React.FC = () => (
  <div className="sa-section">
    <Journal />
  </div>
);

export default AuditSection;

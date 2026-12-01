import React, { useCallback, useEffect, useState } from 'react';
import { LayoutGrid, User, ArrowRightLeft, ShieldCheck, LogOut, ExternalLink, RefreshCw } from '../components/QatafoIcons';
import officialLogo from './zayrovi-logo.svg';
import './superadmin-design-d.css';

/**
 * /superadmin — CONSOLE INTERNE « SESSION OS » (post-connexion SUPER_ADMIN).
 * Le bureau qui s'ouvre après la session : lecture vivante de la gouvernance
 * (/api/admin/governance/*), même langage visuel que l'écran de session —
 * panneaux acryliques flottants sur le fond « Session OS », accent violet mg.
 * `source` est injectable : l'aperçu design passe des données fictives étiquetées,
 * la production utilise `liveGovernanceSource` (aucune donnée inventée).
 */
export interface MembershipRow {
  id: string;
  employee_id: string;
  system_key: string;
  status: string;
  scope: string;
  granted_by?: string | null;
  granted_at?: string | null;
  reason?: string;
  updated_at?: string;
  employee_code?: string | null;
  full_name?: string | null;
}

export interface ChangeRow {
  id: string;
  kind: string;
  status: string;
  proposed_by: string;
  proposed_at: string;
  proposal_reason: string;
  approved_by?: string | null;
  approved_at?: string | null;
  applied_at?: string | null;
  receipt?: string | null;
}

export interface PolicyRow {
  key: string;
  value: string;
  updated_by?: string | null;
  updated_at?: string;
}

export interface GovernanceSource {
  memberships: () => Promise<MembershipRow[]>;
  changes: () => Promise<ChangeRow[]>;
  policies: () => Promise<PolicyRow[]>;
}

async function fetchGovernance<T>(url: string): Promise<T[]> {
  const response = await fetch(url, { credentials: 'same-origin' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const payload = (await response.json().catch(() => null)) as { data?: T[] } | null;
  return Array.isArray(payload?.data) ? payload.data : [];
}

export const liveGovernanceSource: GovernanceSource = {
  memberships: () => fetchGovernance<MembershipRow>('/api/admin/governance/memberships'),
  changes: () => fetchGovernance<ChangeRow>('/api/admin/governance/changes'),
  policies: () => fetchGovernance<PolicyRow>('/api/admin/governance/policies'),
};

type Section = 'overview' | 'memberships' | 'changes' | 'policies';
type LoadState = 'loading' | 'ready' | 'error';

const SECTION_TITLE: Record<Section, string> = {
  overview: 'Vue d’ensemble',
  memberships: 'Adhésions système',
  changes: 'File des changements',
  policies: 'Politiques déclarées',
};

const KIND_LABEL: Record<string, string> = {
  MEMBERSHIP_GRANT: 'Octroi d’accès',
  MEMBERSHIP_REVOKE: 'Révocation d’accès',
  POLICY_CHANGE: 'Changement de politique',
};

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Actif', PENDING: 'En attente', SUSPENDED: 'Suspendu', REVOKED: 'Révoqué',
  PROPOSED: 'Proposé', APPROVED: 'Approuvé', APPLIED: 'Appliqué', REJECTED: 'Rejeté', EXPIRED: 'Expiré',
};

const badgeClass = (status: string) =>
  status === 'ACTIVE' || status === 'APPLIED' ? ' sc-badge--ok'
    : status === 'APPROVED' ? ' sc-badge--info'
      : status === 'PENDING' || status === 'PROPOSED' ? ' sc-badge--idle'
        : ' sc-badge--bad';

const fmtDate = (value?: string | null, withTime = false) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return withTime
    ? date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
};

const Badge: React.FC<{ status: string }> = ({ status }) => (
  <span className={`sc-badge${badgeClass(status)}`}>{STATUS_LABEL[status] ?? status}</span>
);

interface ConsoleProps {
  identity: string;
  systemUp: boolean | null;
  onLogout: () => void;
  source?: GovernanceSource;
}

export const SuperAdminConsole: React.FC<ConsoleProps> = ({ identity, systemUp, onLogout, source = liveGovernanceSource }) => {
  const [section, setSection] = useState<Section>('overview');
  const [state, setState] = useState<LoadState>('loading');
  const [memberships, setMemberships] = useState<MembershipRow[]>([]);
  const [changes, setChanges] = useState<ChangeRow[]>([]);
  const [policies, setPolicies] = useState<PolicyRow[]>([]);

  const load = useCallback(() => {
    setState('loading');
    Promise.all([source.memberships(), source.changes(), source.policies()])
      .then(([m, c, p]) => { setMemberships(m); setChanges(c); setPolicies(p); setState('ready'); })
      .catch(() => setState('error'));
  }, [source]);

  useEffect(() => { void load(); }, [load]);

  const pendingChanges = changes.filter((c) => c.status === 'PROPOSED' || c.status === 'APPROVED').length;
  const activeMemberships = memberships.filter((m) => m.status === 'ACTIVE').length;

  const nav: Array<{ key: Section; label: string; icon: React.ReactNode; chip?: number }> = [
    { key: 'overview', label: 'Vue d’ensemble', icon: <LayoutGrid size={15} /> },
    { key: 'memberships', label: 'Adhésions', icon: <User size={15} />, chip: memberships.length },
    { key: 'changes', label: 'Changements', icon: <ArrowRightLeft size={15} />, chip: pendingChanges || undefined },
    { key: 'policies', label: 'Politiques', icon: <ShieldCheck size={15} />, chip: policies.length },
  ];

  return (
    <div className="sc-shell">
      <aside className="sc-side">
        <img className="sa-logo sc-logo" src={officialLogo} alt="ZAYROVI" width="150" height="95" />

        <nav className="sc-nav" aria-label="Sections de la console">
          {nav.map((item) => (
            <button key={item.key} type="button"
              className={`sc-nav-item${section === item.key ? ' on' : ''}`}
              onClick={() => setSection(item.key)}>
              {item.icon}
              <span>{item.label}</span>
              {item.chip !== undefined && <em className="sc-chip">{item.chip}</em>}
            </button>
          ))}
        </nav>

        <div className="sc-side-foot">
          <span className="sa-status">
            <span className={`sa-dot${systemUp === false ? ' sa-dot--down' : ''}`} aria-hidden="true" />
            {systemUp === null ? 'Vérification…' : systemUp ? 'Système opérationnel' : 'Service indisponible'}
          </span>
          <div className="sc-side-links">
            <a href="/admin"><ExternalLink size={13} /> Back-office</a>
            <a href="/console"><ExternalLink size={13} /> Console</a>
          </div>
          <button className="sc-logout" type="button" onClick={onLogout}>
            <LogOut size={15} />Fermer la session
          </button>
        </div>
      </aside>

      <section className="sc-main">
        <header className="sc-topbar">
          <h1>{SECTION_TITLE[section]}</h1>
          <div className="sc-topbar-right">
            <button className="sc-refresh" type="button" onClick={() => void load()}>
              <RefreshCw size={13} />Actualiser
            </button>
            <span className="sc-id">{identity || 'Super Admin'} · SUPER_ADMIN</span>
          </div>
        </header>

        <div className="sc-body">
          {state === 'error' ? (
            <div className="sc-panel sc-state">
              <p>Service indisponible — les données de gouvernance n’ont pas pu être lues.</p>
              <button className="sc-refresh" type="button" onClick={() => void load()}><RefreshCw size={13} />Réessayer</button>
            </div>
          ) : state === 'loading' ? (
            <div className="sc-panel sc-state"><p>Chargement des données de gouvernance…</p></div>
          ) : section === 'overview' ? (
            <>
              <div className="sc-tiles">
                <div className="sc-tile"><small>Adhésions actives</small><strong>{activeMemberships}<em>/{memberships.length}</em></strong></div>
                <div className="sc-tile"><small>Changements en attente</small><strong>{pendingChanges}</strong></div>
                <div className="sc-tile"><small>Politiques déclarées</small><strong>{policies.length}</strong></div>
              </div>
              <div className="sc-overview-grid">
                <div className="sc-panel">
                  <h2>Derniers changements</h2>
                  {changes.length === 0 ? <p className="sc-empty">Aucun changement enregistré.</p> : (
                    <ul className="sc-feed">
                      {changes.slice(0, 6).map((c) => (
                        <li key={c.id}>
                          <span className="sc-feed-kind">{KIND_LABEL[c.kind] ?? c.kind}</span>
                          <span className="sc-feed-reason">{c.proposal_reason}</span>
                          <span className="sc-feed-meta">{fmtDate(c.proposed_at, true)}</span>
                          <Badge status={c.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="sc-panel">
                  <h2>Politiques</h2>
                  {policies.length === 0 ? <p className="sc-empty">Aucune politique déclarée.</p> : (
                    <ul className="sc-policies">
                      {policies.slice(0, 6).map((p) => (
                        <li key={p.key}><strong>{p.key}</strong><code>{p.value}</code></li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </>
          ) : section === 'memberships' ? (
            <div className="sc-panel sc-table-panel">
              {memberships.length === 0 ? <p className="sc-empty">Aucune adhésion enregistrée.</p> : (
                <table className="sc-table">
                  <thead><tr><th>Employé</th><th>Système</th><th>Périmètre</th><th>Statut</th><th>Accordée le</th><th>Mise à jour</th></tr></thead>
                  <tbody>
                    {memberships.map((m) => (
                      <tr key={m.id}>
                        <td><strong>{m.full_name || m.employee_id}</strong><small>{m.employee_code || ''}</small></td>
                        <td><code>{m.system_key}</code></td>
                        <td>{m.scope}</td>
                        <td><Badge status={m.status} /></td>
                        <td>{fmtDate(m.granted_at)}</td>
                        <td>{fmtDate(m.updated_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : section === 'changes' ? (
            <div className="sc-panel sc-table-panel">
              {changes.length === 0 ? <p className="sc-empty">Aucun changement enregistré.</p> : (
                <table className="sc-table">
                  <thead><tr><th>Type</th><th>Motif</th><th>Proposé par</th><th>Proposé le</th><th>Statut</th><th>Reçu</th></tr></thead>
                  <tbody>
                    {changes.map((c) => (
                      <tr key={c.id}>
                        <td>{KIND_LABEL[c.kind] ?? c.kind}</td>
                        <td className="sc-cell-reason">{c.proposal_reason}</td>
                        <td><code>{c.proposed_by}</code></td>
                        <td>{fmtDate(c.proposed_at, true)}</td>
                        <td><Badge status={c.status} /></td>
                        <td>{c.receipt ? <span className="sc-receipt">Généré</span> : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : (
            <div className="sc-panel sc-table-panel">
              {policies.length === 0 ? <p className="sc-empty">Aucune politique déclarée.</p> : (
                <table className="sc-table">
                  <thead><tr><th>Clé</th><th>Valeur</th><th>Mise à jour par</th><th>Mise à jour le</th></tr></thead>
                  <tbody>
                    {policies.map((p) => (
                      <tr key={p.key}>
                        <td><code>{p.key}</code></td>
                        <td>{p.value}</td>
                        <td><code>{p.updated_by || '—'}</code></td>
                        <td>{fmtDate(p.updated_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default SuperAdminConsole;

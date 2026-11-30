import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ADMIN_SESSION_EXPIRED_EVENT, adminApi, ApiError, loadIdentity, login, logout } from '../admin/api';
import { INDEPENDENT_SYSTEMS } from '../../../shared/independentSystems';
import { ALL_ADMIN_PERMISSIONS, hasPermission, type AdminPermission, type AdminRole } from '../../../src/admin/permissions';
import '../design/console-tokens.css';
import './console.css';

/*
 * ZADM-UIX-EXEC-01 Phase 6 — Console de gouvernance centrale (D-10 : /console).
 * Surface ADDITIVE : aucune route /api, aucun écran de /admin et aucun modèle de
 * données existant n'est modifié. Toutes les données viennent des endpoints existants
 * (src/erp-core/routes.ts) — un panneau sans source réelle est affiché « Non activé »
 * avec sa porte de ratification (jamais simulé). Lecture seule : la direction
 * fonctionnelle est « questions de gouvernance » (Design System Pack §9), pas
 * d'exécution de domaine métier.
 */

type UserIdentity = { id: string; email: string; name?: string; role: AdminRole | string };

type Panel<T> =
  | { status: 'loading' }
  | { status: 'ok'; data: T }
  | { status: 'restricted'; gate: string }
  | { status: 'error'; message: string };

const ROLES: AdminRole[] = ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'ORDER_MANAGER'];

/** Panel loader: 403 => état « Restreint » conforme (le gate est affiché, jamais contourné). */
async function loadPanel<T>(path: string): Promise<Panel<T>> {
  try {
    const result = await adminApi<any>(path);
    return { status: 'ok', data: result.data ?? result };
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) {
      return { status: 'restricted', gate: String(error.code || 'PERMISSION_DENIED') };
    }
    return { status: 'error', message: error instanceof Error ? error.message : 'Erreur inconnue' };
  }
}

/** rowsOf — même convention que les écrans ERP ({ data: rows[], pagination }). */
const rowsOf = (value: any): any[] => (Array.isArray(value?.data) ? value.data : Array.isArray(value) ? value : []);

/** Aplati honnête : seules les valeurs primitives réelles de la réponse sont affichées. */
function flattenPrimitives(value: any, prefix = ''): Array<{ key: string; value: string }> {
  const out: Array<{ key: string; value: string }> = [];
  if (value === null || value === undefined) return out;
  if (['string', 'number', 'boolean'].includes(typeof value)) return [{ key: prefix || 'valeur', value: String(value) }];
  if (Array.isArray(value)) return [{ key: prefix || 'liste', value: `${value.length} élément(s)` }];
  for (const [key, child] of Object.entries(value)) {
    const label = prefix ? `${prefix}.${key}` : key;
    if (child === null || child === undefined) continue;
    if (['string', 'number', 'boolean'].includes(typeof child)) out.push({ key: label, value: String(child) });
    else if (Array.isArray(child)) out.push({ key: label, value: `${child.length} élément(s)` });
    else if (typeof child === 'object') out.push(...flattenPrimitives(child, label));
  }
  return out.slice(0, 40);
}

/* ------------------------------------------------------------------ */
/* Panneau générique : états loading / ok / restricted / error         */
/* ------------------------------------------------------------------ */

function PanelFrame<T>({ panel, children, empty }: { panel: Panel<T>; children: (data: T) => React.ReactNode; empty?: string }) {
  if (panel.status === 'loading') {
    return <div className="cn-skel" aria-busy="true"><i /><i /><i /><i /></div>;
  }
  if (panel.status === 'restricted') {
    return (
      <div className="cn-statebox" role="status">
        <b>Restreint — comportement conforme</b>
        Ce panneau exige un droit que le rôle actuel ne détient pas. Aucune donnée n&apos;est masquée côté client :
        c&apos;est la porte serveur qui décide.
        <span className="cn-gate"><code className="cn-chip cn-chip--info cn-mono">{panel.gate}</code></span>
      </div>
    );
  }
  if (panel.status === 'error') {
    return <div className="cn-statebox" role="alert"><b>Erreur de chargement</b>{panel.message}</div>;
  }
  const content = children(panel.data);
  if (empty && content === null) return <div className="cn-statebox">{empty}</div>;
  return <>{content}</>;
}

/* ------------------------------------------------------------------ */
/* Sections — chaque panneau = un endpoint existant, lu en lecture      */
/* ------------------------------------------------------------------ */

function OverviewSection({ role }: { role: string }) {
  const [modules, setModules] = useState<Panel<{ sections: any[]; total: number }>>({ status: 'loading' });
  const [mine, setMine] = useState<Panel<any>>({ status: 'loading' });
  const [coverage, setCoverage] = useState<Panel<any>>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    loadPanel<any>('/core/modules').then((p) => alive && setModules(p));
    loadPanel<any>('/core/permissions/me').then((p) => alive && setMine(p));
    loadPanel<any>('/core/audit/coverage?days=30').then((p) => alive && setCoverage(p));
    return () => { alive = false; };
  }, []);
  const mineList = mine.status === 'ok' ? (Array.isArray(mine.data?.permissions) ? mine.data.permissions : []) : [];
  return (
    <>
      <div className="cn-grid">
        <div className="cn-kpi"><small>Modules du registre ERP</small><b>{modules.status === 'ok' ? modules.data.total ?? modules.data.sections?.length ?? '—' : '—'}</b><span className="cn-kpi-src">GET /api/admin/core/modules</span></div>
        <div className="cn-kpi"><small>Droits effectifs du rôle {role}</small><b>{mineList.length || '—'}</b><span className="cn-kpi-src">GET /api/admin/core/permissions/me</span></div>
        <div className="cn-kpi"><small>Couverture d&apos;audit (30 j)</small><b>{coverage.status === 'ok' ? (coverage.data?.total ?? coverage.data?.events ?? '—') : coverage.status === 'restricted' ? 'restreint' : '—'}</b><span className="cn-kpi-src">GET /api/admin/core/audit/coverage</span></div>
      </div>
      <div className="cn-card">
        <h2>Réponse du registre</h2>
        <p className="cn-sub">Sections déclarées par le moteur ERP — lecture directe, sans interprétation.</p>
        <PanelFrame panel={modules}>
          {(data) => {
            const rows = rowsOf(data);
            return rows.length ? (
              <div className="cn-tw"><table>
                <thead><tr><th>Section</th><th>Clé</th><th>Détail</th></tr></thead>
                <tbody>{rows.map((row: any, index: number) => (
                  <tr key={row.key ?? row.id ?? index}><td>{row.name ?? row.title ?? row.key ?? '—'}</td><td className="cn-mono">{row.key ?? '—'}</td><td>{flattenPrimitives(row).slice(0, 4).map((f) => `${f.key}=${f.value}`).join(' · ') || '—'}</td></tr>
                ))}</tbody>
              </table></div>
            ) : null;
          }}
        </PanelFrame>
      </div>
      <div className="cn-card">
        <h2>Couverture d&apos;audit — 30 derniers jours</h2>
        <p className="cn-sub">Valeurs primitives telles que renvoyées par /core/audit/coverage (gate audit:read).</p>
        <PanelFrame panel={coverage} empty="Aucune donnée de couverture.">
          {(data) => {
            const flat = flattenPrimitives(data);
            return flat.length ? <div className="cn-chip-row">{flat.map((f) => <span key={f.key} className="cn-chip cn-mono">{f.key} = {f.value}</span>)}</div> : null;
          }}
        </PanelFrame>
      </div>
    </>
  );
}

function RegistrySection() {
  return (
    <div className="cn-card">
      <h2>Registre des 16 systèmes</h2>
      <p className="cn-sub">Identités approuvées par le propriétaire (shared/independentSystems.ts) — une entrée n&apos;est pas une migration terminée.</p>
      <div className="cn-tw"><table>
        <thead><tr><th>ID</th><th>Système</th><th>Rôle fonctionnel</th><th>Détient</th><th>Lit</th><th>Stade</th></tr></thead>
        <tbody>{INDEPENDENT_SYSTEMS.map((system) => (
          <tr key={system.id}>
            <td className="cn-mono">{system.id}</td>
            <td><b>{system.name}</b></td>
            <td>{system.purpose}</td>
            <td>{system.owns}</td>
            <td>{system.reads}</td>
            <td><span className={`cn-chip ${system.stage === 'future-boundary' ? 'cn-chip--na' : 'cn-chip--info'}`}>{system.stage}</span></td>
          </tr>
        ))}</tbody>
      </table></div>
    </div>
  );
}

function IdentitySection() {
  const [list, setList] = useState<Panel<any>>({ status: 'loading' });
  useEffect(() => { loadPanel<any>('/core/employees?page=1&pageSize=50').then(setList); }, []);
  return (
    <div className="cn-card">
      <h2>Annuaire des identités internes</h2>
      <p className="cn-sub">Employés déclarés — GET /core/employees (gate users:write). Lecture seule ici ; la gestion reste dans /admin.</p>
      <PanelFrame panel={list} empty="Aucun employé déclaré.">
        {(data) => {
          const rows = rowsOf(data);
          return rows.length ? (
            <>
              <div className="cn-tw"><table>
                <thead><tr><th>Code</th><th>Nom</th><th>Email</th><th>Rôle</th><th>Statut</th></tr></thead>
                <tbody>{rows.map((row: any, index: number) => (
                  <tr key={row.id ?? index}>
                    <td className="cn-mono">{row.employeeCode ?? '—'}</td>
                    <td>{row.fullName ?? row.name ?? '—'}</td>
                    <td>{row.email ?? '—'}</td>
                    <td><span className="cn-chip">{row.role ?? '—'}</span></td>
                    <td><span className={`cn-chip ${row.status === 'ACTIVE' ? 'cn-chip--ok' : row.status === 'TERMINATED' || row.status === 'SUSPENDED' ? 'cn-chip--danger' : 'cn-chip--warn'}`}>{row.status ?? '—'}</span></td>
                  </tr>
                ))}</tbody>
              </table></div>
              {data?.pagination?.total ? <p className="cn-sub" style={{ marginTop: 8 }}>Total annuaire : {data.pagination.total}</p> : null}
            </>
          ) : null;
        }}
      </PanelFrame>
    </div>
  );
}

function OrganizationSection() {
  const [tree, setTree] = useState<Panel<any>>({ status: 'loading' });
  useEffect(() => { loadPanel<any>('/core/organization').then(setTree); }, []);
  const unitTable = (title: string, units: any[]) => units.length ? (
    <div className="cn-card" style={{ padding: 14 }}>
      <h3 style={{ margin: '0 0 8px', fontSize: 13 }}>{title} <span className="cn-chip">{units.length}</span></h3>
      <div className="cn-tw"><table>
        <thead><tr><th>Nom</th><th>Détail</th></tr></thead>
        <tbody>{units.map((unit: any, index: number) => (
          <tr key={unit.id ?? index}><td>{unit.name ?? unit.label ?? '—'}</td><td className="cn-mono">{flattenPrimitives(unit).filter((f) => f.key !== 'name').slice(0, 3).map((f) => `${f.key}=${f.value}`).join(' · ') || '—'}</td></tr>
        ))}</tbody>
      </table></div>
    </div>
  ) : null;
  return (
    <>
      <div className="cn-card">
        <h2>Organisation &amp; équipes</h2>
        <p className="cn-sub">GET /core/organization (gate users:write) — structure réelle telle que déclarée.</p>
        <PanelFrame panel={tree} empty="Aucune unité d&apos;organisation déclarée.">
          {(data) => (
            <>
              {unitTable('Organisations', rowsOf(data?.organizations).length ? rowsOf(data.organizations) : Array.isArray(data?.organizations) ? data.organizations : [])}
              {unitTable('Branches', Array.isArray(data?.branches) ? data.branches : [])}
              {unitTable('Départements', Array.isArray(data?.departments) ? data.departments : [])}
              {unitTable('Équipes', Array.isArray(data?.teams) ? data.teams : [])}
            </>
          )}
        </PanelFrame>
      </div>
    </>
  );
}

function CatalogSection({ role }: { role: string }) {
  const [mine, setMine] = useState<Panel<any>>({ status: 'loading' });
  useEffect(() => { loadPanel<any>('/core/permissions/me').then(setMine); }, []);
  const mineSet = useMemo(() => {
    if (mine.status !== 'ok') return null;
    const list = mine.data?.permissions ?? mine.data;
    if (Array.isArray(list)) {
      return new Set(list.map((entry: any) => typeof entry === 'string' ? entry : entry?.permission ?? entry?.module_key ? `${entry.module_key ?? entry.module}:${entry.action ?? 'read'}` : null).filter(Boolean) as string[]);
    }
    return null;
  }, [mine]);
  return (
    <>
      <div className="cn-card">
        <h2>Catalogue des rôles &amp; permissions (modèle réel)</h2>
        <p className="cn-sub">Matrice dérivée directement du modèle serveur (src/admin/permissions.ts importé — aucune copie manuelle). La seed ERP reflète ce modèle.</p>
        <div className="cn-tw"><table>
          <thead><tr><th>Permission</th>{ROLES.map((r) => <th key={r} style={r === role ? { color: '#1728F5' } : undefined}>{r}{r === role ? ' ●' : ''}</th>)}</tr></thead>
          <tbody>{ALL_ADMIN_PERMISSIONS.map((permission: AdminPermission) => (
            <tr key={permission}>
              <td className="cn-mono">{permission}</td>
              {ROLES.map((r) => (
                <td key={r}>{hasPermission(r, permission) ? <span className="cn-chip cn-chip--ok">✓</span> : <span className="cn-chip cn-chip--na">—</span>}</td>
              ))}
            </tr>
          ))}</tbody>
        </table></div>
        <p className="cn-sub" style={{ marginTop: 8 }}>17 chaînes nommées depuis le correctif G1 (D-09, 30/11) : catalog:read nomme un accès déjà exercé, sans élargir CONTENT_MANAGER ni ORDER_MANAGER.</p>
      </div>
      <div className="cn-card">
        <h2>Mes droits effectifs (réponse serveur)</h2>
        <p className="cn-sub">GET /core/permissions/me — la décision effective du moteur (inclut la seed ERP), pas une copie locale.</p>
        <PanelFrame panel={mine} empty="Aucune permission retournée.">
          {(data) => {
            const list = Array.isArray(data?.permissions) ? data.permissions : Array.isArray(data) ? data : [];
            return list.length ? <div className="cn-chip-row">{list.map((entry: any, index: number) => (
              <span key={index} className="cn-chip cn-mono">{typeof entry === 'string' ? entry : entry?.permission ?? `${entry.module_key ?? entry.module ?? '?'}:${entry.action ?? '?'}`}</span>
            ))}</div> : null;
          }}
        </PanelFrame>
      </div>
    </>
  );
}

function SessionsSection() {
  const [events, setEvents] = useState<Panel<any>>({ status: 'loading' });
  useEffect(() => { loadPanel<any>('/core/events?limit=30').then(setEvents); }, []);
  return (
    <div className="cn-card">
      <h2>Journal d&apos;événements (sécurité opérationnelle)</h2>
      <p className="cn-sub">GET /core/events (gate audit:read) — 30 dernières lignes réelles, dont les lignes financières.</p>
      <PanelFrame panel={events} empty="Aucun événement journalisé.">
        {(data) => {
          const rows = rowsOf(data);
          return rows.length ? (
            <div className="cn-tw"><table>
              <thead><tr><th>Date</th><th>Événement</th><th>Module</th></tr></thead>
              <tbody>{rows.map((row: any, index: number) => (
                <tr key={row.id ?? index}>
                  <td className="cn-mono">{row.created_at ?? row.createdAt ?? '—'}</td>
                  <td>{row.event_name ?? row.eventName ?? row.name ?? '—'}</td>
                  <td><span className="cn-chip">{row.module_key ?? row.moduleKey ?? '—'}</span></td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : null;
        }}
      </PanelFrame>
    </div>
  );
}

function AuditSection() {
  const [query, setQuery] = useState('');
  const [list, setList] = useState<Panel<any>>({ status: 'loading' });
  const [coverage, setCoverage] = useState<Panel<any>>({ status: 'loading' });
  useEffect(() => {
    const suffix = query.trim() ? `&module=${encodeURIComponent(query.trim())}` : '';
    setList({ status: 'loading' });
    loadPanel<any>(`/core/audit?page=1&pageSize=25${suffix}`).then(setList);
  }, [query]);
  useEffect(() => { loadPanel<any>('/core/audit/coverage?days=30').then(setCoverage); }, []);
  return (
    <>
      <div className="cn-card">
        <h2>Audit d&apos;accès &amp; gouvernance</h2>
        <p className="cn-sub">GET /core/audit (gate audit:read) — filtre par module côté serveur ; aucune ligne n&apos;est fabriquée.</p>
        <label style={{ display: 'block', fontSize: 12, margin: '0 0 6px', color: '#3A4152', fontWeight: 600 }}>Filtre module</label>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ex. EMPLOYEES, PERMISSIONS, ORGANIZATION…"
          style={{ border: '1px solid #C9CEDC', borderRadius: 8, padding: '8px 12px', fontSize: 13, width: 320, maxWidth: '100%' }}
        />
        <div style={{ height: 12 }} />
        <PanelFrame panel={list} empty="Aucune entrée d&apos;audit pour ce filtre.">
          {(data) => {
            const rows = rowsOf(data);
            return rows.length ? (
              <>
                <div className="cn-tw"><table>
                  <thead><tr><th>Date</th><th>Action</th><th>Module</th><th>Ressource</th><th>Détail</th></tr></thead>
                  <tbody>{rows.map((row: any, index: number) => (
                    <tr key={row.id ?? index}>
                      <td className="cn-mono">{row.created_at ?? row.createdAt ?? '—'}</td>
                      <td><span className="cn-chip">{row.action ?? '—'}</span></td>
                      <td>{row.module ?? row.module_key ?? '—'}</td>
                      <td>{row.resourceType ?? row.resource_type ?? '—'}{row.resourceId ?? row.resource_id ? ` · ${row.resourceId ?? row.resource_id}` : ''}</td>
                      <td className="cn-mono">{row.employeeName ?? row.employee_name ?? row.employeeCode ?? row.employee_code ?? '—'}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
                {data?.pagination?.total ? <p className="cn-sub" style={{ marginTop: 8 }}>Total : {data.pagination.total} entrée(s)</p> : null}
              </>
            ) : null;
          }}
        </PanelFrame>
      </div>
      <div className="cn-card">
        <h2>Couverture</h2>
        <PanelFrame panel={coverage} empty="Aucune donnée.">
          {(data) => {
            const flat = flattenPrimitives(data);
            return flat.length ? <div className="cn-chip-row">{flat.map((f) => <span key={f.key} className="cn-chip cn-mono">{f.key} = {f.value}</span>)}</div> : null;
          }}
        </PanelFrame>
      </div>
    </>
  );
}

function EnvironmentSection() {
  const [env, setEnv] = useState<Panel<any>>({ status: 'loading' });
  useEffect(() => { loadPanel<any>('/core/environment').then(setEnv); }, []);
  return (
    <div className="cn-card">
      <h2>Environnement d&apos;exploitation</h2>
      <p className="cn-sub">GET /core/environment (gate settings:read) — installation réelle : stockage, readiness, politique d&apos;URL.</p>
      <PanelFrame panel={env} empty="Réponse vide.">
        {(data) => {
          const flat = flattenPrimitives(data);
          return flat.length ? <div className="cn-chip-row">{flat.map((f) => <span key={f.key} className="cn-chip cn-mono">{f.key} = {f.value}</span>)}</div> : null;
        }}
      </PanelFrame>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Phase 9 (spécification ratifiée 30/11) — Adhésions / File / Politiques */
/* ------------------------------------------------------------------ */

const SYSTEM_KEYS_UI = INDEPENDENT_SYSTEMS.map((s) => ({ key: s.key, id: s.id, name: s.name }));
const SCOPE_OPTIONS = ['all', 'organization', 'branch', 'department', 'team', 'own'];

function ChangeCenterModal({ onClose, onDone, employeeOptions }: {
  onClose: () => void;
  onDone: (message: string, kind: 'ok' | 'bad') => void;
  employeeOptions: Array<{ id: string; label: string }>;
}) {
  const [mode, setMode] = useState<'grant' | 'revoke' | 'policy'>('grant');
  const [employeeId, setEmployeeId] = useState(employeeOptions[0]?.id ?? '');
  const [systemKey, setSystemKey] = useState('catalogue');
  const [scope, setScope] = useState('all');
  const [policyKey, setPolicyKey] = useState('memberships_enforced');
  const [policyValue, setPolicyValue] = useState('true');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!reason.trim()) { setError('La raison est obligatoire (400 côté serveur).'); return; }
    setBusy(true); setError('');
    try {
      const payload = mode === 'policy' ? { key: policyKey, value: policyValue } : { employeeId, systemKey, scope };
      const result = await adminApi<any>('/governance/changes', { method: 'POST', body: JSON.stringify({ kind: mode === 'grant' ? 'MEMBERSHIP_GRANT' : mode === 'revoke' ? 'MEMBERSHIP_REVOKE' : 'POLICY_CHANGE', payload, reason }) });
      onDone(`Proposition ${result.data?.id} créée — en attente d'un second approbateur (72 h)`, 'ok');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Proposition refusée');
      setBusy(false);
    }
  };
  return (
    <div className="cn-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cn-modal" role="dialog" aria-modal="true">
        <h3>Proposer un changement gouverné</h3>
        <p className="cn-sub">Maker ≠ checker : un second SUPER_ADMIN devra approuver sous 72 h. Raison journalisée.</p>
        <label>Type</label>
        <select value={mode} onChange={(e) => setMode(e.target.value as 'grant' | 'revoke' | 'policy')}>
          <option value="grant">Octroi d&apos;adhésion (MEMBERSHIP_GRANT)</option>
          <option value="revoke">Retrait d&apos;adhésion (MEMBERSHIP_REVOKE)</option>
          <option value="policy">Changement de politique (POLICY_CHANGE)</option>
        </select>
        {mode !== 'policy' && (
          <>
            <label>Employé</label>
            <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
              {employeeOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
            <label>Système (parmi les 16 approuvés)</label>
            <select value={systemKey} onChange={(e) => setSystemKey(e.target.value)}>
              {SYSTEM_KEYS_UI.map((s) => <option key={s.key} value={s.key}>{s.id} · {s.name}</option>)}
            </select>
            {mode === 'grant' && (
              <>
                <label>Portée (scope ERP existant)</label>
                <select value={scope} onChange={(e) => setScope(e.target.value)}>
                  {SCOPE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </>
            )}
          </>
        )}
        {mode === 'policy' && (
          <>
            <label>Politique</label>
            <select value={policyKey} onChange={(e) => setPolicyKey(e.target.value)}>
              <option value="memberships_enforced">memberships_enforced</option>
              <option value="mfa_stage">mfa_stage</option>
              <option value="session_idle_governance_days">session_idle_governance_days</option>
              <option value="session_idle_finance_hours">session_idle_finance_hours</option>
            </select>
            <label>Valeur</label>
            <input value={policyValue} onChange={(e) => setPolicyValue(e.target.value)} />
          </>
        )}
        <label>Raison (obligatoire, journalisée)</label>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex. onboarding CMS — mandat du 30/11" />
        {error && <div className="cn-login-err" role="alert">{error}</div>}
        <div className="cn-row">
          <button className="cn-out" style={{ color: '#12141D', border: '1px solid #C9CEDC', background: '#fff' }} type="button" onClick={onClose}>Annuler</button>
          <button className="cn-out" type="button" disabled={busy || !employeeOptions.length} onClick={submit}>{busy ? 'Envoi…' : 'Proposer'}</button>
        </div>
      </div>
    </div>
  );
}

function DecideModal({ change, onClose, onDone, kind }: {
  change: { id: string; kind: string; proposal_reason: string };
  onClose: () => void;
  onDone: (message: string, kind: 'ok' | 'bad') => void;
  kind: 'approve' | 'reject';
}) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async () => {
    setBusy(true); setError('');
    try {
      await adminApi(`/governance/changes/${change.id}/${kind}`, { method: 'POST', body: JSON.stringify({ note }) });
      onDone(kind === 'approve' ? `Changement ${change.id} appliqué — reçu généré` : `Changement ${change.id} rejeté`, kind === 'approve' ? 'ok' : 'bad');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Décision refusée');
      setBusy(false);
    }
  };
  return (
    <div className="cn-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cn-modal" role="dialog" aria-modal="true">
        <h3>{kind === 'approve' ? 'Approuver' : 'Rejeter'} — {change.kind}</h3>
        <p className="cn-sub">Motif du proposant : « {change.proposal_reason} » · votre note est journalisée.</p>
        <label>Note de décision</label>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex. vérifié contre la matrice approuvée" />
        {error && <div className="cn-login-err" role="alert">{error}</div>}
        <div className="cn-row">
          <button className="cn-out" style={{ color: '#12141D', border: '1px solid #C9CEDC', background: '#fff' }} type="button" onClick={onClose}>Annuler</button>
          <button className="cn-out" style={{ background: kind === 'approve' ? '#17744E' : '#B42318', borderColor: 'transparent' }} type="button" disabled={busy} onClick={submit}>{busy ? '…' : kind === 'approve' ? 'Approuver & appliquer' : 'Rejeter'}</button>
        </div>
      </div>
    </div>
  );
}

function MembershipsSection({ isSuper, notify }: { isSuper: boolean; notify: (message: string, kind: 'ok' | 'bad') => void }) {
  const [list, setList] = useState<Panel<any>>({ status: 'loading' });
  const [employees, setEmployees] = useState<Panel<any>>({ status: 'loading' });
  const [modal, setModal] = useState(false);
  useEffect(() => {
    loadPanel<any>('/governance/memberships').then(setList);
    loadPanel<any>('/core/employees?page=1&pageSize=100').then(setEmployees);
  }, []);
  const employeeOptions = employees.status === 'ok'
    ? rowsOf(employees.data).map((row: any) => ({ id: String(row.id), label: `${row.employeeCode ?? '—'} · ${row.fullName ?? row.name ?? '—'}` }))
    : [];
  return (
    <>
      <div className="cn-card">
        <h2>Adhésions aux systèmes</h2>
        <p className="cn-sub">Liens explicites identité ↔ système (Phase 9, table vide au démarrage). L&apos;octroi et le retrait passent par la file maker-checker.</p>
        <PanelFrame panel={list} empty="Aucune adhésion enregistrée — la table démarre vide (M5).">
          {(data) => {
            const rows = rowsOf(data);
            return rows.length ? (
              <div className="cn-tw"><table>
                <thead><tr><th>Employé</th><th>Système</th><th>Statut</th><th>Scope</th><th>Raison</th><th>Octroyé</th></tr></thead>
                <tbody>{rows.map((row: any, index: number) => (
                  <tr key={row.id ?? index}>
                    <td>{row.employeeCode ?? '—'} · {row.fullName ?? '—'}</td>
                    <td className="cn-mono">{row.system_key}</td>
                    <td><span className={`cn-chip ${row.status === 'ACTIVE' ? 'cn-chip--ok' : row.status === 'REVOKED' ? 'cn-chip--danger' : 'cn-chip--warn'}`}>{row.status}</span></td>
                    <td className="cn-mono">{row.scope}</td>
                    <td>{row.reason}</td>
                    <td className="cn-mono">{row.granted_at ?? '—'}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            ) : null;
          }}
        </PanelFrame>
        {isSuper && <div style={{ marginTop: 10 }}><button className="cn-out" type="button" onClick={() => setModal(true)}>Proposer un changement (octroi / retrait / politique)</button></div>}
      </div>
      {modal && <ChangeCenterModal employeeOptions={employeeOptions} onClose={() => setModal(false)} onDone={notify} />}
    </>
  );
}

function ChangesSection({ isSuper, notify }: { isSuper: boolean; notify: (message: string, kind: 'ok' | 'bad') => void }) {
  const [list, setList] = useState<Panel<any>>({ status: 'loading' });
  const [decide, setDecide] = useState<{ change: any; kind: 'approve' | 'reject' } | null>(null);
  const load = useCallback(() => { loadPanel<any>('/governance/changes').then(setList); }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <>
      <div className="cn-card">
        <h2>Centre changements &amp; approbations</h2>
        <p className="cn-sub">File maker-checker : PROPOSED → (second SUPER_ADMIN) → APPLIED avec reçu · REJECTED · EXPIRED 72 h.</p>
        <PanelFrame panel={list} empty="Aucun changement dans la file.">
          {(data) => {
            const rows = rowsOf(data);
            return rows.length ? (
              <div className="cn-tw"><table>
                <thead><tr><th>ID</th><th>Type</th><th>Payload</th><th>Statut</th><th>Proposé par</th><th>Raison</th><th>Expire</th>{isSuper && <th>Décision</th>}</tr></thead>
                <tbody>{rows.map((row: any) => (
                  <tr key={row.id}>
                    <td className="cn-mono">{row.id.slice(0, 14)}…</td>
                    <td><span className="cn-chip">{row.kind}</span></td>
                    <td className="cn-mono" style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.payload}</td>
                    <td><span className={`cn-chip ${row.status === 'APPLIED' ? 'cn-chip--ok' : row.status === 'PROPOSED' ? 'cn-chip--info' : row.status === 'REJECTED' || row.status === 'EXPIRED' ? 'cn-chip--danger' : 'cn-chip--warn'}`}>{row.status}</span></td>
                    <td className="cn-mono">{row.proposed_by?.slice(0, 10)}…</td>
                    <td>{row.proposal_reason}</td>
                    <td className="cn-mono">{row.expires_at?.slice(0, 16).replace('T', ' ')}</td>
                    {isSuper && (
                      <td>
                        {row.status === 'PROPOSED' && (
                          <div className="cn-chip-row">
                            <button className="cn-out" style={{ padding: '4px 10px' }} type="button" onClick={() => setDecide({ change: row, kind: 'approve' })}>Approuver</button>
                            <button className="cn-out" style={{ padding: '4px 10px', background: '#B42318', borderColor: 'transparent' }} type="button" onClick={() => setDecide({ change: row, kind: 'reject' })}>Rejeter</button>
                          </div>
                        )}
                        {row.receipt && <span className="cn-mono" style={{ fontSize: 10 }}>reçu ✓</span>}
                      </td>
                    )}
                  </tr>
                ))}</tbody>
              </table></div>
            ) : null;
          }}
        </PanelFrame>
        {!isSuper && <p className="cn-sub" style={{ marginTop: 8 }}>La décision finale est réservée aux SUPER_ADMIN (R-IAM-3, spécification ratifiée).</p>}
      </div>
      {decide && <DecideModal change={decide.change} kind={decide.kind} onClose={() => setDecide(null)} onDone={(m, k) => { notify(m, k); load(); }} />}
    </>
  );
}

function PoliciesSection() {
  const [list, setList] = useState<Panel<any>>({ status: 'loading' });
  useEffect(() => { loadPanel<any>('/governance/policies').then(setList); }, []);
  return (
    <div className="cn-card">
      <h2>Politiques déclarées</h2>
      <p className="cn-sub">Configuration gouvernée — toute modification passe par un POLICY_CHANGE dans la file (jamais d&apos;écriture directe).</p>
      <PanelFrame panel={list} empty="Aucune politique déclarée.">
        {(data) => {
          const rows = rowsOf(data);
          return rows.length ? <div className="cn-chip-row">{rows.map((row: any) => (
            <span key={row.key} className="cn-chip cn-mono">{row.key} = <b>{row.value}</b></span>
          ))}</div> : null;
        }}
      </PanelFrame>
      <p className="cn-sub" style={{ marginTop: 10 }}>MFA : mfa_stage M0 (auto-enrôlement TOTP actif) → M1/M2 s&apos;activent par changement gouverné avec délai de grâce (spécification §5).</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sections « Non activé » — portes de ratification, jamais simulées   */
/* ------------------------------------------------------------------ */

const NOT_ENABLED: Array<{ id: string; title: string; why: string; gate: string }> = [
  { id: 'integrations', title: 'Gouvernance des intégrations', why: 'Aucun registre d\'intégrations n\'existe encore côté serveur — aucune liste ne sera fabriquée.', gate: 'Future scope — no endpoint' },
  { id: 'devices', title: 'Appareils (MDM)', why: 'Frontière future du dossier (IS12/IS13) : périmètre réservé, aucune opération déclarée.', gate: 'Future-boundary — Not enabled' },
];

function NotEnabledSection({ activeId }: { activeId: string | null }) {
  const cards = activeId ? NOT_ENABLED.filter((card) => card.id === activeId) : NOT_ENABLED;
  return (
    <div className="cn-grid">
      {cards.map((card) => (
        <div key={card.id} className="cn-na-card">
          <h3>{card.title}</h3>
          <p>{card.why}</p>
          <span className="cn-chip cn-chip--na">{card.gate}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Coquille : rail noir + topbar cobalt + routage de sections           */
/* ------------------------------------------------------------------ */

type SectionDef = { id: string; label: string; kind: 'live' | 'na' };

const SECTIONS: SectionDef[] = [
  { id: 'overview', label: 'Vue gouvernance', kind: 'live' },
  { id: 'registry', label: 'Registre des systèmes', kind: 'live' },
  { id: 'identity', label: 'Annuaire identités', kind: 'live' },
  { id: 'organization', label: 'Organisation & équipes', kind: 'live' },
  { id: 'catalog', label: 'Rôles & permissions', kind: 'live' },
  { id: 'memberships', label: 'Adhésions & accès (Phase 9)', kind: 'live' },
  { id: 'changes', label: 'Changements & approbations (Phase 9)', kind: 'live' },
  { id: 'policy', label: 'Politiques (Phase 9)', kind: 'live' },
  { id: 'sessions', label: 'Sessions & sécurité', kind: 'live' },
  { id: 'audit', label: 'Audit accès & gouvernance', kind: 'live' },
  { id: 'environment', label: 'Environnement', kind: 'live' },
  { id: 'integrations', label: 'Intégrations', kind: 'na' },
  { id: 'devices', label: 'Appareils (MDM)', kind: 'na' },
];

function sectionFromLocation(): string {
  const params = new URLSearchParams(window.location.search);
  const section = params.get('section');
  return section && SECTIONS.some((s) => s.id === section) ? section : 'overview';
}

function LoginGate({ onAuthenticated }: { onAuthenticated: (user: UserIdentity) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpNeeded, setOtpNeeded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      onAuthenticated(await login(email, password, otpNeeded ? otp : undefined) as UserIdentity);
    } catch (reason) {
      if (reason instanceof ApiError && (reason.code === 'TOTP_REQUIRED' || reason.code === 'TOTP_INVALID')) {
        setOtpNeeded(true);
        setError(reason.code === 'TOTP_REQUIRED' && !otp ? '' : reason.message);
      } else {
        setError(reason instanceof Error ? reason.message : 'Connexion refusée');
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="cn-login">
      <form className="cn-login-card" onSubmit={submit}>
        <div className="cn-brand-mark" aria-hidden="true">Z</div>
        <h1>Console de gouvernance</h1>
        <p className="cn-sub">Accès interne — lecture seule. La session est la même que la console d&apos;exploitation.</p>
        <label htmlFor="cn-email">Email</label>
        <input id="cn-email" type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} />
        <label htmlFor="cn-password">Mot de passe</label>
        <input id="cn-password" type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        {otpNeeded && (
          <>
            <label htmlFor="cn-otp">Code TOTP (6 chiffres ou code de secours)</label>
            <input id="cn-otp" inputMode="text" autoComplete="one-time-code" value={otp} onChange={(event) => setOtp(event.target.value)} />
          </>
        )}
        {error && <div className="cn-login-err" role="alert">{error}</div>}
        <button className="cn-go" type="submit" disabled={busy}>{busy ? 'Vérification…' : 'Ouvrir la console'}</button>
        <p className="cn-login-note">ZADM-UIX Phase 6 (D-10) — surface additive, /api inchangée, aucune opération métier ici.</p>
      </form>
    </div>
  );
}

export function ConsoleApp() {
  const [identity, setIdentity] = useState<UserIdentity | null>(null);
  const [checking, setChecking] = useState(true);
  const [section, setSection] = useState<string>(() => sectionFromLocation());
  const [query_, setQuery_] = useState('');
  const [toastMsg, setToastMsg] = useState<{ text: string; kind: 'ok' | 'bad' } | null>(null);
  const notify = useCallback((text: string, kind: 'ok' | 'bad') => {
    setToastMsg({ text, kind });
    window.setTimeout(() => setToastMsg(null), 5000);
  }, []);

  useEffect(() => {
    let alive = true;
    loadIdentity().then((user) => alive && setIdentity(user as UserIdentity)).catch(() => alive && setIdentity(null)).finally(() => alive && setChecking(false));
    const onExpired = () => { setIdentity(null); };
    window.addEventListener(ADMIN_SESSION_EXPIRED_EVENT, onExpired);
    return () => { alive = false; window.removeEventListener(ADMIN_SESSION_EXPIRED_EVENT, onExpired); };
  }, []);

  const openSection = useCallback((id: string) => {
    setSection(id);
    const url = new URL(window.location.href);
    url.searchParams.set('section', id);
    window.history.replaceState(null, '', url.toString());
  }, []);

  if (checking) {
    return <div className="cn-login" aria-busy="true"><div className="cn-skel" style={{ width: 300 }}><i /><i /><i /></div></div>;
  }
  if (!identity) return <LoginGate onAuthenticated={setIdentity} />;

  const role = String(identity.role || '—');
  const current = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];
  const filtered = query_ === '' ? SECTIONS : SECTIONS.filter((s) => s.label.toLowerCase().includes(query_.toLowerCase()));
  return (
    <div className="console-root">
      {toastMsg && <div className="cn-toast" role="status" style={{ borderInlineStartColor: toastMsg.kind === 'ok' ? '#17744E' : '#B42318' }}>{toastMsg.text}</div>}
      <aside className="cn-side">
        <div className="cn-brand">
          <div className="cn-brand-mark" aria-hidden="true">Z</div>
          <div><b>Gouvernance</b><small>ZAYROVI · /console</small></div>
        </div>
        <div className="cn-side-title">Gouvernance centrale</div>
        {filtered.map((s) => (
          <button key={s.id} className={`cn-nav${s.kind === 'na' ? ' cn-nav--na' : ''}`} data-active={s.id === current.id} onClick={() => openSection(s.id)} type="button">
            <span className="cn-dot" aria-hidden="true" />
            {s.label}
            <span className="cn-state">{s.kind === 'na' ? 'non activé' : 'lecture'}</span>
          </button>
        ))}
      </aside>
      <div className="cn-main">
        <header className="cn-top">
          <h1>{current.label}</h1>
          <div className="cn-search">
            <input
              aria-label="Filtrer les sections"
              placeholder="Filtrer les sections…"
              value={query_}
              onChange={(event) => setQuery_(event.target.value)}
            />
          </div>
          <div className="cn-id">
            <span><b>{identity.name || identity.email}</b></span>
            <span className="cn-role">{role}</span>
            <button className="cn-out" type="button" onClick={async () => { await logout(); setIdentity(null); }}>Déconnexion</button>
          </div>
        </header>
        <main className="cn-body">
          <div className="cn-crumbs">Console de gouvernance <span aria-hidden="true">›</span> <b>{current.label}</b> <span className="cn-chip cn-chip--info" style={{ marginInlineStart: 10 }}>Phase 9 · spécification ratifiée 30/11</span></div>
          {current.id === 'overview' && <OverviewSection role={role} />}
          {current.id === 'registry' && <RegistrySection />}
          {current.id === 'identity' && <IdentitySection />}
          {current.id === 'organization' && <OrganizationSection />}
          {current.id === 'catalog' && <CatalogSection role={role} />}
          {current.id === 'memberships' && <MembershipsSection isSuper={role === 'SUPER_ADMIN'} notify={notify} />}
          {current.id === 'changes' && <ChangesSection isSuper={role === 'SUPER_ADMIN'} notify={notify} />}
          {current.id === 'policy' && <PoliciesSection />}
          {current.id === 'sessions' && <SessionsSection />}
          {current.id === 'audit' && <AuditSection />}
          {current.id === 'environment' && <EnvironmentSection />}
          {current.kind === 'na' && <NotEnabledSection activeId={current.id} />}
        </main>
      </div>
    </div>
  );
}

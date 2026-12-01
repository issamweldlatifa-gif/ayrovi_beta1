import React, { useCallback, useEffect, useState } from 'react';
import { consoleApi, consoleList } from '../api';
import { Badge, Btn, Card, dateTime, EmptyRow, ErrorBox, Field, OkLine } from '../ui';
import { SYSTEMS, SYSTEM_STATUS_LABELS } from '../systems-catalog';

/**
 * IDENTITÉ, GOUVERNANCE ET SÉCURITÉ — directive propriétaire 01/12
 * (§1.C, §1.D, §1.E, §1.F). Les membres sont liés à l'organisation et à des
 * périmètres PAR SYSTÈME (jamais un rôle général « tout voir ») ; aucune
 * clé ou secret brut n'est affiché ; les décisions de gouvernance portent
 * leur preuve. Le compte propriétaire n'est ni désactivable ni rétrogradable
 * (contrats existants).
 */

/* ───────────── ORGANIZATIONS & TEAMS — §4 ───────────── */

const OrganizationsSection: React.FC = () => {
  const [tree, setTree] = useState<any>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try { setTree(await consoleApi<any>('/core/organization')); }
    catch (reason: any) { setError(reason?.message || 'Organisation indisponible.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const counts = tree ? {
    organizations: tree.organizations?.length ?? 0,
    branches: tree.branches?.length ?? 0,
    departments: tree.departments?.length ?? 0,
    teams: tree.teams?.length ?? 0,
  } : null;

  return (
    <div className="sa-section">
      {error && <ErrorBox message={error} />}
      <div className="sa-grid sa-grid--4">
        {counts && Object.entries(counts).map(([key, value]) => (
          <div className="sa-kpi" key={key}><strong>{Number(value).toLocaleString('fr-FR')}</strong><span>{key}</span></div>
        ))}
      </div>
      <Card title="Organisations" aside={<Btn onClick={() => void load()}>Rafraîchir</Btn>}>
        {tree === null && !error && <EmptyRow>Chargement…</EmptyRow>}
        {tree?.organizations?.length
          ? tree.organizations.map((row: any) => (
            <div className="sa-feed-row" key={row.id}>
              <span><strong>{row.name}</strong> <span className="sa-mono sa-sub-inline">{row.code}</span></span>
              <Badge tone={row.status === 'ACTIVE' ? 'ok' : 'off'}>{row.status}</Badge>
            </div>
          ))
          : tree && <EmptyRow>Aucune organisation enregistrée — la création se fait dans Workspaces → Administration.</EmptyRow>}
      </Card>
      <div className="sa-grid sa-grid--2">
        <Card title="Branches">
          {tree?.branches?.length
            ? tree.branches.map((row: any) => (
              <div className="sa-feed-row" key={row.id}><span><strong>{row.name}</strong>{row.city ? ` · ${row.city}` : ''}</span><Badge tone={row.status === 'ACTIVE' ? 'ok' : 'off'}>{row.status}</Badge></div>
            ))
            : tree && <EmptyRow>Aucune branche.</EmptyRow>}
        </Card>
        <Card title="Départements & équipes">
          {tree?.departments?.length || tree?.teams?.length ? (
            <>
              {tree.departments.map((row: any) => (
                <div className="sa-feed-row" key={row.id}><span><strong>{row.name}</strong> · département</span><Badge tone={row.status === 'ACTIVE' ? 'ok' : 'off'}>{row.status}</Badge></div>
              ))}
              {tree.teams.map((row: any) => (
                <div className="sa-feed-row" key={row.id}><span><strong>{row.name}</strong> · équipe</span><Badge tone={row.status === 'ACTIVE' ? 'ok' : 'off'}>{row.status}</Badge></div>
              ))}
            </>
          ) : tree && <EmptyRow>Aucun département ni équipe.</EmptyRow>}
        </Card>
      </div>
      <p className="sa-note">Lecture de gouvernance : la création et l'édition des unités restent dans Workspaces → Administration (pas de duplication de logique — directive §6).</p>
    </div>
  );
};

/* ───────────── MEMBERSHIPS — §4 ───────────── */

const MembershipsSection: React.FC = () => {
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string; role: string; active: number }> | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    consoleList('/users').then((result) => setUsers(result.rows)).catch((reason: any) => setError(reason?.message || 'Comptes indisponibles.'));
  }, []);

  return (
    <div className="sa-section">
      {error && <ErrorBox message={error} />}
      <Card title="Membres par système — adhésions de gouvernance">
        {users === null && !error && <EmptyRow>Chargement…</EmptyRow>}
        {users && (
          <table className="sa-table">
            <thead><tr><th>Membre</th><th>Rôle central</th><th>Systèmes ouverts selon le périmètre</th></tr></thead>
            <tbody>
              {users.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.name}</strong><span className="sa-sub">{row.email}</span></td>
                  <td><Badge tone={row.role === 'SUPER_ADMIN' ? 'accent' : 'off'}>{row.role}</Badge></td>
                  <td>{row.role === 'SUPER_ADMIN'
                    ? SYSTEMS.filter((s) => s.status !== 'planned').map((s) => s.name).join(' · ')
                    : <span className="sa-sub">Zayrovi Workspaces — périmètres par module selon son rôle (voir Roles & Permissions)</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="sa-note">Une adhésion n'ouvre jamais un système entier : les périmètres réels sont la matrice de droits (§1.D). Les adhésions payantes restent gelées sur décision du propriétaire.</p>
      </Card>
    </div>
  );
};

/* ───────────── ROLES & PERMISSIONS — §1.D ───────────── */

const RolesSection: React.FC = () => {
  const [matrix, setMatrix] = useState<Record<string, string[]> | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    consoleApi<Record<string, string[]>>('/core/permissions/matrix')
      .then(setMatrix)
      .catch((reason: any) => setError(reason?.message || 'Matrice indisponible.'));
  }, []);

  const roles = matrix ? Object.keys(matrix) : [];
  const allPermissions = matrix ? Array.from(new Set(roles.flatMap((role) => matrix[role]))).sort() : [];

  return (
    <div className="sa-section">
      {error && <ErrorBox message={error} />}
      <Card title="Matrice des droits — rôles centraux" aside={matrix ? <Badge tone="ok">{allPermissions.length} droits</Badge> : undefined}>
        {matrix === null && !error && <EmptyRow>Chargement de la matrice…</EmptyRow>}
        {matrix && (
          <div className="sa-matrix-wrap">
            <table className="sa-table sa-matrix">
              <thead>
                <tr><th>Droit</th>{roles.map((role) => <th key={role}>{role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : role.replace('_', ' ')}</th>)}</tr>
              </thead>
              <tbody>
                {allPermissions.map((permission) => (
                  <tr key={permission}>
                    <td className="sa-mono">{permission}</td>
                    {roles.map((role) => (
                      <td key={role}>{matrix[role].includes(permission) ? <Badge tone="ok">✓</Badge> : <Badge tone="off">—</Badge>}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="sa-note">Détenu par le rôle central seulement : settings:* , audit:read , ai:* , users:* sont propriétaires depuis la directive Workspaces (01/12). Une permission dans un système n'en ouvre aucun autre (directive §1.D).</p>
      </Card>
      <Card title="Systèmes et périmètres — rappel">
        <dl className="sa-kv">
          <div><dt>Workspaces (ADMIN)</dt><dd>modules opérationnels uniquement — l'administration lui est retirée</dd></div>
          <div><dt>Comptes contenus / commandes</dt><dd>CONTENT_MANAGER · ORDER_MANAGER — périmètres fins</dd></div>
          <div><dt>Propriétaire</dt><dd>l'ensemble, sans exception</dd></div>
        </dl>
      </Card>
    </div>
  );
};

/* ───────────── SECURITY CENTER — §1.E ───────────── */

const SECURITY_ACTIONS = ['LOGIN_RECOVERY_CODE', 'CHANGE_PASSWORD', 'REVOKE_SESSION', 'RESET_2FA', 'GOVERNANCE_REQUEST', 'GOVERNANCE_DECIDE'];

const SecurityCenterSection: React.FC = () => {
  const [events, setEvents] = useState<Array<{ id: string; action: string; user_name?: string; created_at: string; ip_address?: string }> | null>(null);
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string; totp_enabled: number }> | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try { setEvents((await consoleList('/audit-logs?pageSize=40&page=1&module=USERS')).rows.filter((row: any) => SECURITY_ACTIONS.includes(row.action))); }
    catch (reason: any) { setError(reason?.message || 'Journal indisponible.'); }
    try { setUsers((await consoleList('/users')).rows); }
    catch { setUsers(null); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  return (
    <div className="sa-section">
      {error && <ErrorBox message={error} />}
      <div className="sa-grid sa-grid--2">
        <Card title="Événements de sécurité" aside={<Btn onClick={() => void load()}>Rafraîchir</Btn>}>
          {events === null && !error && <EmptyRow>Chargement…</EmptyRow>}
          {events?.length === 0 && <EmptyRow>Aucun événement de sécurité récent.</EmptyRow>}
          {events && events.length > 0 && (
            <div className="sa-feed">
              {events.map((row) => (
                <div className="sa-feed-row" key={row.id}>
                  <span className="sa-mono">{row.action}</span>
                  <span className="sa-feed-meta">{row.user_name || '—'} · {dateTime(row.created_at)}{row.ip_address ? ` · ${row.ip_address}` : ''}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title="MFA des comptes">
          {users === null && !error && <EmptyRow>Chargement…</EmptyRow>}
          {users && (
            <table className="sa-table">
              <thead><tr><th>Compte</th><th>MFA</th></tr></thead>
              <tbody>
                {users.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.name}</strong><span className="sa-sub">{row.email}</span></td>
                    <td>{Number(row.totp_enabled) === 1 ? <Badge tone="ok">Active</Badge> : <Badge tone="warn">Non configurée</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="sa-note">Politique de mots de passe : 12 caractères minimum, hachage scrypt, session HttpOnly + CSRF (contrats serveur). La réinitialisation d'un MFA se fait dans Comptes / Sécurité — jamais ici.</p>
        </Card>
      </div>
      <Card title="Politiques et limites connues">
        <dl className="sa-kv">
          <div><dt>Anti-rafale connexion</dt><dd>throttle réseau par IP + identité — réponses génériques</dd></div>
          <div><dt>Journalisation des tentatives refusées</dt><dd><Badge tone="warn">planifié</Badge> — compteur mémoire actuel, enregistrement persistant à venir</dd></div>
          <div><dt>Secrets / clés de connexion</dt><dd>jamais affichés dans cette interface (directive §1.E)</dd></div>
        </dl>
      </Card>
    </div>
  );
};

/* ───────────── GOVERNANCE — §1.F ───────────── */

const GOVERNANCE_KINDS = [
  { value: 'ROLE_CHANGE', label: 'Changement de rôle' },
  { value: 'MEMBERSHIP_CHANGE', label: 'Adhésion à un système' },
  { value: 'ACCESS_REVOKE', label: 'Annulation d\u2019accès' },
  { value: 'POLICY_CHANGE', label: 'Changement de politique' },
  { value: 'INTEGRATION_APPROVAL', label: 'Approbation d\u2019intégration' },
  { value: 'ADMIN_CHANGE', label: 'Changement administratif' },
];

const GovernanceSection: React.FC = () => {
  const [rows, setRows] = useState<Array<any> | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ kind: 'ROLE_CHANGE', subject: '', reason: '', impact: '' });
  const [deciding, setDeciding] = useState('');
  const [decisionNote, setDecisionNote] = useState('');
  const [proofRef, setProofRef] = useState('');

  const load = useCallback(async () => {
    setError('');
    try { setRows(await consoleApi<any[]>('/governance/requests')); }
    catch (reason: any) { setError(reason?.message || 'File indisponible.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const create = async () => {
    setError('');
    setNotice('');
    try {
      await consoleApi('/governance/requests', { method: 'POST', body: form });
      setNotice('Demande enregistrée — elle attend la décision.');
      setForm({ kind: 'ROLE_CHANGE', subject: '', reason: '', impact: '' });
      setCreating(false);
      await load();
    } catch (reason: any) { setError(reason?.message || 'Création refusée.'); }
  };

  const decide = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    setError('');
    setNotice('');
    try {
      await consoleApi(`/governance/requests/${id}/decide`, { method: 'POST', body: { decision, decision_note: decisionNote, proof_ref: proofRef } });
      setNotice(decision === 'APPROVED' ? 'Approbation enregistrée avec sa preuve.' : 'Refus enregistré.');
      setDeciding('');
      setDecisionNote('');
      setProofRef('');
      await load();
    } catch (reason: any) { setError(reason?.message || 'Décision refusée.'); }
  };

  return (
    <div className="sa-section">
      {notice && <OkLine>{notice}</OkLine>}
      {error && <ErrorBox message={error} />}
      <Card title="File des opérations sensibles" aside={<Btn tone="accent" onClick={() => setCreating((current) => !current)}>+ Nouvelle demande</Btn>}>
        {rows === null && !error && <EmptyRow>Chargement de la file…</EmptyRow>}
        {rows?.length === 0 && <EmptyRow>Aucune demande — la file est vide.</EmptyRow>}
        {rows && rows.length > 0 && rows.map((row) => (
          <div className="sa-gov-row" key={row.id}>
            <header>
              <strong>{row.subject}</strong>
              <Badge tone={row.status === 'PENDING' ? 'warn' : row.status === 'APPROVED' ? 'ok' : 'off'}>{row.status}</Badge>
            </header>
            <dl className="sa-kv">
              <div><dt>Type</dt><dd>{GOVERNANCE_KINDS.find((kind) => kind.value === row.kind)?.label ?? row.kind}</dd></div>
              <div><dt>Raison</dt><dd>{row.reason}</dd></div>
              <div><dt>Impact</dt><dd>{row.impact}</dd></div>
              <div><dt>Demandé par</dt><dd>{row.requested_by_name} · {dateTime(row.requested_at)}</dd></div>
              {row.decided_by_name && <div><dt>Décision</dt><dd>{row.decided_by_name} · {dateTime(row.decided_at)}{row.proof_ref ? ` · preuve ${row.proof_ref}` : ''}</dd></div>}
            </dl>
            {row.status === 'PENDING' && (
              deciding === row.id ? (
                <div className="sa-gov-decide">
                  <Field label="Note de décision"><input value={decisionNote} onChange={(e) => setDecisionNote(e.target.value)} placeholder="Motif de la décision" /></Field>
                  <Field label="Référence d'exécution (preuve) — exigée pour approuver"><input value={proofRef} onChange={(e) => setProofRef(e.target.value)} placeholder="ex. audit:USERS:UPDATE:123" /></Field>
                  <footer>
                    <Btn tone="accent" disabled={!proofRef.trim()} onClick={() => void decide(row.id, 'APPROVED')}>Approuver</Btn>
                    <Btn tone="danger" onClick={() => void decide(row.id, 'REJECTED')}>Refuser</Btn>
                    <Btn onClick={() => setDeciding('')}>Annuler</Btn>
                  </footer>
                </div>
              ) : (
                <footer><Btn onClick={() => { setDeciding(row.id); setDecisionNote(''); setProofRef(''); }}>Trancher</Btn></footer>
              )
            )}
          </div>
        ))}
        <p className="sa-note">Phase 1 honnête : cette file ENREGISTRE et TRAÇE les décisions ; l'exécution automatique de l'opération sous-jacente est une phase suivante (pas de duplication de la logique des consoles propriétaires — directive §6). L'approbation exige la référence d'exécution réalisée.</p>
        {creating && (
          <form className="sa-form" onSubmit={(e) => { e.preventDefault(); void create(); }}>
            <h4>Nouvelle demande</h4>
            <div className="sa-form-grid">
              <Field label="Type">
                <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                  {GOVERNANCE_KINDS.map((kind) => <option key={kind.value} value={kind.value}>{kind.label}</option>)}
                </select>
              </Field>
              <Field label="Sujet"><input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required maxLength={300} placeholder="Quoi, pour qui" /></Field>
            </div>
            <div className="sa-form-grid">
              <Field label="Raison (10 caractères minimum)"><textarea value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required minLength={10} rows={3} /></Field>
              <Field label="Impact attendu"><textarea value={form.impact} onChange={(e) => setForm({ ...form, impact: e.target.value })} rows={3} /></Field>
            </div>
            <footer><Btn tone="accent" type="submit" disabled={form.subject.length < 3 || form.reason.length < 10}>Enregistrer la demande</Btn><Btn onClick={() => setCreating(false)}>Annuler</Btn></footer>
          </form>
        )}
      </Card>
    </div>
  );
};

/* ───────────── NOTIFICATIONS — §4 ───────────── */

const NotificationsSection: React.FC = () => {
  const [rows, setRows] = useState<Array<{ id: string; action: string; module: string; user_name?: string; created_at: string }> | null>(null);
  const [up, setUp] = useState<boolean | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const result = await consoleList('/audit-logs?pageSize=80&page=1');
      setRows(result.rows.filter((row: any) => SECURITY_ACTIONS.includes(row.action) || row.module === 'GOVERNANCE'));
    } catch (reason: any) { setError(reason?.message || 'Flux indisponible.'); }
    try {
      const response = await fetch('/api/ready', { credentials: 'omit' });
      setUp(response.ok);
    } catch { setUp(false); }
  }, []);
  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 60_000); return () => window.clearInterval(timer); }, [load]);

  return (
    <div className="sa-section">
      <Card title="Alertes et événements sensibles" aside={<span>{up === null ? '' : up ? <Badge tone="ok">plateforme saine</Badge> : <Badge tone="warn">plateforme indisponible</Badge>}</span>}>
        {error && <ErrorBox message={error} />}
        {rows === null && !error && <EmptyRow>Chargement du flux…</EmptyRow>}
        {rows?.length === 0 && <EmptyRow>Aucune alerte — tout est calme.</EmptyRow>}
        {rows && rows.length > 0 && (
          <div className="sa-feed">
            {rows.map((row) => (
              <div className="sa-feed-row" key={row.id}>
                <span className="sa-mono">{row.action}</span>
                <span className="sa-feed-meta">{row.module} · {row.user_name || '—'} · {dateTime(row.created_at)}</span>
              </div>
            ))}
          </div>
        )}
        <p className="sa-note">Flux dérivé du journal réel — pas d'alerte synthétique qui ne repose pas sur un événement.</p>
      </Card>
    </div>
  );
};

/* ───────────── SETTINGS — §4 ───────────── */

type ConsolePrefs = { autoRefresh: boolean; journalPageSize: number };

const SETTINGS_KEY = 'zayrovi-superadmin-prefs';

const loadPrefs = (): ConsolePrefs => {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw) return { autoRefresh: Boolean((JSON.parse(raw) as ConsolePrefs).autoRefresh), journalPageSize: 20 };
  } catch { /* préférences absentes : défauts */ }
  return { autoRefresh: true, journalPageSize: 20 };
};

const SettingsSection: React.FC = () => {
  const [prefs, setPrefs] = useState<ConsolePrefs>(() => loadPrefs());
  const [saved, setSaved] = useState(false);

  const update = (next: ConsolePrefs) => {
    setPrefs(next);
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1600);
    } catch { /* stockage indisponible — préférence de session uniquement */ }
  };

  return (
    <div className="sa-section">
      <Card title="Préférences de la console">
        <dl className="sa-kv">
          <div><dt>Rafraîchissement automatique des compteurs</dt><dd>
            <button type="button" className="sa-btn" onClick={() => update({ ...prefs, autoRefresh: !prefs.autoRefresh })}>
              {prefs.autoRefresh ? 'Activé (60 s) — désactiver' : 'Désactivé — activer'}
            </button>
          </dd></div>
          <div><dt>Taille de page du journal</dt><dd className="sa-mono">{prefs.journalPageSize} lignes</dd></div>
        </dl>
        {saved && <OkLine>Préférences enregistrées localement.</OkLine>}
        <p className="sa-note">Stockées dans ce navigateur uniquement — aucun réglage serveur n'est modifié depuis cette console (directive §6).</p>
      </Card>
      <Card title="À propos de cette console">
        <dl className="sa-kv">
          <div><dt>Périmètre</dt><dd>Gouvernance, identité, sécurité, surveillance — jamais la gestion du jour</dd></div>
          <div><dt>Comptes qui l'ouvrent</dt><dd>le propriétaire (SUPER_ADMIN) exclusivement</dd></div>
          <div><dt>Source des données</dt><dd>le service live — aucune copie locale</dd></div>
        </dl>
      </Card>
    </div>
  );
};

export { OrganizationsSection, MembershipsSection, RolesSection, SecurityCenterSection, GovernanceSection, NotificationsSection, SettingsSection };

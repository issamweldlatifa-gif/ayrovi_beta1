import React, { useCallback, useEffect, useState } from 'react';
import { consoleApi, consoleList } from '../api';
import { Badge, Card, dateTime, EmptyRow, ErrorBox, StateLine } from '../ui';
import { INTEGRATIONS, SYSTEMS, SYSTEM_STATUS_LABELS, type SystemStatus } from '../systems-catalog';

/**
 * ÉCOSYSTÈME — directive propriétaire 01/12 (§1.A, §1.B, §1.H, §2, §3) :
 * le propriétaire comprend l'état de la plateforme DEPUIS LE TABLEAU DE BORD,
 * sans entrer dans chaque système. Les statuts affichés sont ceux du registre
 * (systems-catalog.ts) — enregistrer un système ne signifie jamais que ses
 * fonctions existent. Le Customer App n'est PAS géré ici : sa santé est
 * surveillée, son expérience reste chez elle.
 */

const STATUS_TONE: Record<SystemStatus, 'ok' | 'accent' | 'warn'> = {
  verified: 'ok',
  implemented: 'accent',
  planned: 'warn',
};

/* ─────────────────────────── DASHBOARD — §1.A ─────────────────────────── */

type GovernanceRow = { id: string; kind: string; subject: string; status: string; requested_at: string; requested_by_name: string };

const DashboardSection: React.FC = () => {
  const [up, setUp] = useState<boolean | null>(null);
  const [commit, setCommit] = useState('');
  const [activeUsers, setActiveUsers] = useState<number | null>(null);
  const [pending, setPending] = useState<GovernanceRow[] | null>(null);
  const [recentChanges, setRecentChanges] = useState<Array<{ id: string; action: string; user_name?: string; created_at: string; module: string }> | null>(null);
  const [orders24, setOrders24] = useState<number | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/ready', { credentials: 'omit' });
      const payload = await response.json().catch(() => ({}));
      setUp(response.ok && payload?.status === 'ready');
      setCommit(payload?.commit ? String(payload.commit).slice(0, 12) : '—');
    } catch { setUp(false); }
    try { setActiveUsers((await consoleList('/users')).rows.filter((row: any) => Number(row?.active) === 1).length); }
    catch { setActiveUsers(null); }
    try { setPending((await consoleApi<GovernanceRow[]>('/governance/requests')).filter((row) => row.status === 'PENDING')); }
    catch { setPending(null); }
    try { setOrders24((await consoleList('/orders?page=1&pageSize=1&days=7')).total); }
    catch { setOrders24(null); }
    try {
      setRecentChanges((await consoleList('/audit-logs?pageSize=6&page=1&module=USERS')).rows);
    } catch { setRecentChanges(null); }
  }, []);

  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 60_000); return () => window.clearInterval(timer); }, [load]);

  const verified = SYSTEMS.filter((s) => s.status === 'verified').length;
  const implemented = SYSTEMS.filter((s) => s.status === 'implemented').length;
  const planned = SYSTEMS.filter((s) => s.status === 'planned').length;
  const alerts = pending?.length ?? 0;

  return (
    <div className="sa-section">
      <div className="sa-grid sa-grid--4">
        <div className="sa-kpi"><strong>{up === null ? '…' : up ? 'Opérationnel' : 'Indisponible'}</strong><span>État de la plateforme</span></div>
        <div className="sa-kpi"><strong>{`${verified} / ${implemented} / ${planned}`}</strong><span>Systèmes — vérifiés / implémentés / planifiés</span></div>
        <div className="sa-kpi"><strong>{activeUsers === null ? '…' : activeUsers.toLocaleString('fr-FR')}</strong><span>Comptes internes actifs</span></div>
        <div className="sa-kpi"><strong>{pending === null ? '…' : String(alerts)}</strong><span>Demandes de gouvernance en attente</span></div>
      </div>
      {error && <ErrorBox message={error} />}

      <Card title="Santé des systèmes" aside={<StateLine up={up} />}>
        <div className="sa-systems-mini">
          {SYSTEMS.map((system) => (
            <div className="sa-systems-mini-row" key={system.key}>
              <span className="sa-systems-mini-name">{system.name}</span>
              <Badge tone={STATUS_TONE[system.status]}>{SYSTEM_STATUS_LABELS[system.status]}</Badge>
            </div>
          ))}
        </div>
        <p className="sa-note">Statuts dérivés du registre réel — un système enregistré « planifié » n'a aucune fonction construite. Détails par système dans « Systems ».</p>
      </Card>

      <div className="sa-grid sa-grid--2">
        <Card title="Indicateurs d'usage (agrégats)">
          <dl className="sa-kv">
            <div><dt>Commandes (7 jours — vue d'ensemble)</dt><dd>{orders24 === null ? '…' : orders24.toLocaleString('fr-FR')}</dd></div>
            <div><dt>Version déployée</dt><dd className="sa-mono">{commit || '—'}</dd></div>
          </dl>
          <p className="sa-note">Agrégats de surveillance uniquement — le détail commercial reste dans Workspaces (directive §2).</p>
        </Card>
        <Card title="Dernières modifications administratives">
          {recentChanges === null && <EmptyRow>Journal indisponible.</EmptyRow>}
          {recentChanges?.length === 0 && <EmptyRow>Aucun événement récent.</EmptyRow>}
          {recentChanges && recentChanges.length > 0 && (
            <div className="sa-feed">
              {recentChanges.map((row) => (
                <div className="sa-feed-row" key={row.id}>
                  <span className="sa-mono">{row.action}</span>
                  <span className="sa-feed-meta">{row.user_name || '—'} · {dateTime(row.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

/* ─────────────────────────── SYSTEMS — §1.B ─────────────────────────── */

const SystemsSection: React.FC = () => {
  const [up, setUp] = useState<boolean | null>(null);
  useEffect(() => {
    fetch('/api/ready', { credentials: 'omit' })
      .then((r) => r.json().then((p: any) => setUp(r.ok && p?.status === 'ready')).catch(() => setUp(r.ok)))
      .catch(() => setUp(false));
  }, []);
  const [selected, setSelected] = useState(SYSTEMS[0]?.key ?? '');
  const current = SYSTEMS.find((system) => system.key === selected) ?? SYSTEMS[0];

  return (
    <div className="sa-section">
      <Card title={`Registre des systèmes — ${SYSTEMS.length} systèmes`} aside={<StateLine up={up} />}>
        <div className="sa-systems-table">
          {SYSTEMS.map((system) => (
            <button
              key={system.key}
              type="button"
              className={`sa-systems-row${system.key === selected ? ' sa-systems-row--active' : ''}`}
              onClick={() => setSelected(system.key)}
            >
              <span className="sa-systems-name">{system.name}</span>
              <Badge tone={STATUS_TONE[system.status]}>{SYSTEM_STATUS_LABELS[system.status]}</Badge>
            </button>
          ))}
        </div>
      </Card>

      {current && (
        <Card title={`${current.name} — fiche du système`}>
          <dl className="sa-kv">
            <div><dt>Description</dt><dd>{current.description}</dd></div>
            <div><dt>Rôle dans la plateforme</dt><dd>{current.role}</dd></div>
            <div><dt>État réel</dt><dd><Badge tone={STATUS_TONE[current.status]}>{SYSTEM_STATUS_LABELS[current.status]}</Badge></dd></div>
            <div><dt>Accès</dt><dd className="sa-mono">{current.accessPath}</dd></div>
            <div><dt>Systèmes liés</dt><dd>{current.relations.join(' · ')}</dd></div>
            <div><dt>Intégration</dt><dd>{current.integrationNote}</dd></div>
          </dl>
          <p className="sa-note">La gestion du contenu de ce système se fait dans SA console propriétaire — SUPER ADMIN l'observe et en gouverne l'accès (jamais l'inverse).</p>
        </Card>
      )}
    </div>
  );
};

/* ─────────────────────── INTEGRATIONS — §1.H ─────────────────────── */

const IntegrationsSection: React.FC = () => {
  const [readiness, setReadiness] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    consoleApi<any>('/core/environment')
      .then((data) => setReadiness((data?.readiness ?? null) as Record<string, unknown>))
      .catch((reason: any) => setError(reason?.message || 'Environnement indisponible.'));
  }, []);
  return (
    <div className="sa-section">
      <Card title="Intégrations internes déclarées">
        <table className="sa-table">
          <thead><tr><th>De</th><th>Vers</th><th>Contrat</th><th>État</th></tr></thead>
          <tbody>
            {INTEGRATIONS.map((link) => (
              <tr key={`${link.from}->${link.to}`}>
                <td><strong>{link.from}</strong></td>
                <td>{link.to}</td>
                <td>{link.contract}</td>
                <td><Badge tone={STATUS_TONE[link.status]}>{SYSTEM_STATUS_LABELS[link.status]}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="sa-note">Les relations sont directes entre systèmes quand c'est nécessaire — tout ne transite pas par SUPER ADMIN (directive §8).</p>
      </Card>
      <Card title="Services externes (lecture)">
        {error && <ErrorBox message={error} />}
        {readiness === null && !error && <EmptyRow>Chargement de l'état des services…</EmptyRow>}
        {readiness && (
          <dl className="sa-kv">
            {Object.entries(readiness).map(([key, value]) => (
              <div key={key}><dt>{key}</dt><dd>{typeof value === 'boolean' ? (value ? 'prêt' : 'indisponible') : String(value)}</dd></div>
            ))}
          </dl>
        )}
        <p className="sa-note">Aucun secret ni clé de connexion brute n'est affiché ici (directive §1.E).</p>
      </Card>
    </div>
  );
};

/* ─────────────────────── PLATFORM — §1.H ─────────────────────── */

const PlatformSection: React.FC = () => {
  const [env, setEnv] = useState<any>(null);
  const [selfTest, setSelfTest] = useState<{ ok: boolean | null; detail: string }>({ ok: null, detail: '' });
  const [events, setEvents] = useState<number | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try { setEnv(await consoleApi<any>('/core/environment')); }
    catch (reason: any) { setError(reason?.message || 'Environnement indisponible.'); }
    try {
      const detail = await consoleApi<any>('/core/environment/self-test');
      setSelfTest({ ok: true, detail: String(detail?.status ?? detail?.result ?? 'ok') });
    } catch (reason: any) { setSelfTest({ ok: false, detail: reason?.message || 'auto-test indisponible' }); }
    try { setEvents((await consoleList('/core/events?limit=500')).rows.length); }
    catch { setEvents(null); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="sa-section">
      {error && <ErrorBox message={error} />}
      <Card title="Infrastructure — lecture">
        <dl className="sa-kv">
          <div><dt>Répertoire des données</dt><dd className="sa-mono">{env?.dataDirectory ?? '—'}</dd></div>
          <div><dt>Uploads publics</dt><dd className="sa-mono">{env?.publicUploads ? 'configuré' : '—'}</dd></div>
          <div><dt>Documents privés</dt><dd className="sa-mono">{env?.privateDocumentsRoot ? 'configuré' : '—'}</dd></div>
          <div><dt>Auto-test du noyau</dt><dd>{selfTest.ok === null ? '…' : selfTest.ok ? <Badge tone="ok">{selfTest.detail}</Badge> : <Badge tone="warn">{selfTest.detail}</Badge>}</dd></div>
          <div><dt>Événements du noyau (500 derniers)</dt><dd>{events === null ? '—' : events.toLocaleString('fr-FR')}</dd></div>
        </dl>
        <footer style={{ marginTop: 10 }}><button type="button" className="sa-btn" onClick={() => void load()}>Revérifier</button></footer>
      </Card>
      <Card title="Sauvegardes">
        <dl className="sa-kv">
          <div><dt>Scripts npm</dt><dd className="sa-mono">backup · backup:media · backup:all · backup:verify</dd></div>
          <div><dt>Exécution</dt><dd>manuelle, scriptée — aucun service distant</dd></div>
        </dl>
        <p className="sa-note">La planification automatique reste une décision du propriétaire (sans engagement payant sans son mot) — statut réel : scripts prêts, planification non construite.</p>
      </Card>
    </div>
  );
};

export { DashboardSection, SystemsSection, IntegrationsSection, PlatformSection };

import React, { useCallback, useEffect, useState } from 'react';
import { Bank, Bell, ChartLine, Clipboard, FileText, Globe2, History, LayoutGrid, Lock, LogOut, Person, Plug, RefreshCw, ScanSearch, Settings, ShieldCheck } from '../../components/QatafoIcons';
import { apiJson } from '../../services/apiJson';
import { consoleApi, setConsoleCsrf } from './api';
import { StateLine } from './ui';
import AuditSection from './sections/ActivitySection';
import SessionsSection from './sections/SessionsSection';
import AccountsSection from './sections/AccountsSection';
import { DashboardSection, SystemsSection, IntegrationsSection, PlatformSection } from './sections/EcosystemSections';
import { OrganizationsSection, MembershipsSection, RolesSection, SecurityCenterSection, GovernanceSection, NotificationsSection, SettingsSection } from './sections/IdentityGovSections';
import './superadmin-console.css';

/**
 * CONSOLE SUPER ADMIN — « Central Administration & Ecosystem Governance »
 * (directive propriétaire 01/12, §4) : quatorze postes, quatre familles.
 * Chaque poste lit le service live à la demande ; en cas d'indisponibilité,
 * la carte l'affiche — aucune valeur figée, aucun cache mensonger. La gestion
 * du jour reste dans Workspaces : cette console gouverne, surveille et contrôle
 * l'accès (jamais l'inverse).
 */

type SectionKey =
  | 'dashboard' | 'systems' | 'integrations' | 'platform'
  | 'users' | 'organizations' | 'memberships' | 'roles'
  | 'security' | 'sessions' | 'governance' | 'audit'
  | 'notifications' | 'settings';

const CLUSTERS: Array<{ label: string; items: Array<{ key: SectionKey; label: string; icon: React.ComponentType<{ size?: number }> }> }> = [
  {
    label: 'Coordination',
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: Globe2 },
      { key: 'systems', label: 'Systems', icon: LayoutGrid },
      { key: 'integrations', label: 'Integrations', icon: Plug },
      { key: 'platform', label: 'Platform', icon: ChartLine },
    ],
  },
  {
    label: 'Identité',
    items: [
      { key: 'users', label: 'Users & Identity', icon: Person },
      { key: 'organizations', label: 'Organizations', icon: Bank },
      { key: 'memberships', label: 'Memberships', icon: Clipboard },
      { key: 'roles', label: 'Roles & Permissions', icon: Lock },
    ],
  },
  {
    label: 'Sécurité & Gouvernance',
    items: [
      { key: 'security', label: 'Security Center', icon: ShieldCheck },
      { key: 'sessions', label: 'Sessions', icon: History },
      { key: 'governance', label: 'Governance', icon: FileText },
      { key: 'audit', label: 'Audit Explorer', icon: ScanSearch },
    ],
  },
  {
    label: 'Console',
    items: [
      { key: 'notifications', label: 'Notifications', icon: Bell },
      { key: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

const SECTION_LABELS: Record<SectionKey, string> = Object.fromEntries(
  CLUSTERS.flatMap((cluster) => cluster.items.map((item) => [item.key, item.label])),
) as Record<SectionKey, string>;

const SuperAdminConsole: React.FC<{ userName: string; onLogout: () => void }> = ({ userName, onLogout }) => {
  const [section, setSection] = useState<SectionKey>('dashboard');
  const [selfId, setSelfId] = useState('');
  const [up, setUp] = useState<boolean | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Identité + jeton CSRF à jour (/auth/me le fait tourner — la couche api.ts
  // capture le nouveau jeton de cette réponse pour toutes les écritures).
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const me = await consoleApi<{ id: string }>('/auth/me');
        if (active) setSelfId(String(me?.id ?? ''));
      } catch { /* la session a expiré : le verrou reprendra la main. */ }
    })();
    fetch('/api/ready', { credentials: 'omit' })
      .then((r) => r.json().then((p: any) => ({ ok: r.ok && p?.status === 'ready' })).catch(() => ({ ok: r.ok })))
      .then(({ ok }) => { if (active) setUp(Boolean(ok)); })
      .catch(() => { if (active) setUp(false); });
    return () => { active = false; };
  }, []);

  const logout = useCallback(async () => {
    await apiJson('/api/admin/auth/logout', {});
    onLogout();
  }, [onLogout]);

  return (
    <div className="sa-console">
      <nav className="sa-rail" aria-label="Postes de contrôle">
        <div className="sa-rail-brand">ZAYROVI<span>Super Admin</span></div>
        {CLUSTERS.map((cluster) => (
          <div className="sa-rail-cluster" key={cluster.label}>
            <div className="sa-rail-cluster-label">{cluster.label}</div>
            {cluster.items.map(({ key, label, icon: Icon }) => (
              <button key={key} type="button" className={`sa-rail-item${section === key ? ' sa-rail-item--active' : ''}`} onClick={() => setSection(key)}>
                <Icon size={16} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        ))}
        <button type="button" className="sa-rail-logout" onClick={() => void logout()}>
          <LogOut size={16} />
          <span>Fermer la session</span>
        </button>
      </nav>

      <main className="sa-main">
        <header className="sa-head">
          <div className="sa-head-title">
            <h2>{SECTION_LABELS[section]}</h2>
            <StateLine up={up} />
          </div>
          <div className="sa-head-side">
            <span className="sa-identity">{userName}</span>
            <button type="button" className="sa-refresh" onClick={() => setReloadKey((current) => current + 1)} aria-label="Actualiser">
              <RefreshCw size={15} />
            </button>
          </div>
        </header>
        <div className="sa-body" key={`${section}-${reloadKey}`}>
          {section === 'dashboard' && <DashboardSection />}
          {section === 'systems' && <SystemsSection />}
          {section === 'integrations' && <IntegrationsSection />}
          {section === 'platform' && <PlatformSection />}
          {section === 'users' && <AccountsSection selfId={selfId} />}
          {section === 'organizations' && <OrganizationsSection />}
          {section === 'memberships' && <MembershipsSection />}
          {section === 'roles' && <RolesSection />}
          {section === 'security' && <SecurityCenterSection />}
          {section === 'sessions' && <SessionsSection />}
          {section === 'governance' && <GovernanceSection />}
          {section === 'audit' && <AuditSection />}
          {section === 'notifications' && <NotificationsSection />}
          {section === 'settings' && <SettingsSection />}
        </div>
      </main>
    </div>
  );
};

export default SuperAdminConsole;

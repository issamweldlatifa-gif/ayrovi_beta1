import React, { useCallback, useEffect, useState } from 'react';
import { ChartLine, Globe2, History, LogOut, RefreshCw, ShieldCheck, User } from '../../components/QatafoIcons';
import { apiJson } from '../../services/apiJson';
import { consoleApi, setConsoleCsrf } from './api';
import { StateLine } from './ui';
import StateSection from './sections/StateSection';
import ActivitySection from './sections/ActivitySection';
import AccountsSection from './sections/AccountsSection';
import PerformanceSection from './sections/PerformanceSection';
import SecuritySection from './sections/SecuritySection';
import './superadmin-console.css';

/**
 * CONSOLE SUPER ADMIN (directive propriétaire 01/12 — « مركز الرقابة ») :
 * après l'écran de session, le propriétaire retrouve SES cinq postes de
 * contrôle — État, Activité, Comptes, Performances, Sécurité. Rail latéral
 * (logiciel Windows et web), fond montagne atténué, accent violet #4B25DB
 * (identité du propriétaire — aucun mélange avec le bleu Workspaces).
 * Chaque poste lit le service live à la demande ; en cas d'indisponibilité,
 * la carte l'affiche — aucune valeur figée, aucun cache mensonger.
 */

type SectionKey = 'state' | 'activity' | 'accounts' | 'performance' | 'security';

const SECTIONS: Array<{ key: SectionKey; label: string; icon: React.ComponentType<{ size?: number }> }> = [
  { key: 'state', label: 'État du service', icon: Globe2 },
  { key: 'activity', label: 'Activité', icon: History },
  { key: 'accounts', label: 'Comptes', icon: User },
  { key: 'performance', label: 'Performances', icon: ChartLine },
  { key: 'security', label: 'Sécurité', icon: ShieldCheck },
];

const SuperAdminConsole: React.FC<{ userName: string; onLogout: () => void }> = ({ userName, onLogout }) => {
  const [section, setSection] = useState<SectionKey>('state');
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
        {SECTIONS.map(({ key, label, icon: Icon }) => (
          <button key={key} type="button" className={`sa-rail-item${section === key ? ' sa-rail-item--active' : ''}`} onClick={() => setSection(key)}>
            <Icon size={17} />
            <span>{label}</span>
          </button>
        ))}
        <button type="button" className="sa-rail-logout" onClick={() => void logout()}>
          <LogOut size={16} />
          <span>Fermer la session</span>
        </button>
      </nav>

      <main className="sa-main">
        <header className="sa-head">
          <div className="sa-head-title">
            <h2>{SECTIONS.find(({ key }) => key === section)?.label}</h2>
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
          {section === 'state' && <StateSection />}
          {section === 'activity' && <ActivitySection />}
          {section === 'accounts' && <AccountsSection selfId={selfId} />}
          {section === 'performance' && <PerformanceSection />}
          {section === 'security' && <SecuritySection />}
        </div>
      </main>
    </div>
  );
};

export default SuperAdminConsole;

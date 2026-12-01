import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { FONT_STACK } from '../../../shared/brand.generated';
import WorkspacesLockLogin from './WorkspacesLockLogin';
import { apiJson } from '../services/apiJson';
import { SurfaceCrashGuard } from '../services/surfaceCrashGuard';
import wallpaper from './workspaces-bloom.webp';
import '../surface-shell.css';

/**
 * Entrée de la SURFACE EMBARQUÉE (application Windows « Zayrovi Workspaces »,
 * directive propriétaire 01/12 : logiciel réel — interface locale, données du
 * service live). L'écran de session est exactement celui de la surface web
 * /admin ; après ouverture de session, le logiciel affiche la vue de session
 * (identité + état réel du service + fermeture) — aucune console interne,
 * périmètre inchangé. Transport des appels : services/apiJson (pont IPC).
 * Pile typographique sous licence posée sur la racine — aucune déclaration
 * @font-face ici (contrat d'identité ZAYROVI).
 */
document.documentElement.style.setProperty('--font-primary', FONT_STACK);

/** Vue de session ouverte : même facture que la phase « granted » du Super Admin. */
const WorkspacesSession: React.FC<{ name: string; onLogout: () => void }> = ({ name, onLogout }) => {
  const [systemUp, setSystemUp] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    apiJson('/api/ready', undefined, 'GET')
      .then((r) => { if (active) setSystemUp(r.status === 200 && r.payload?.status === 'ready'); })
      .catch(() => { if (active) setSystemUp(false); });
    return () => { active = false; };
  }, []);
  return (
    <div className="wl-screen" style={{ backgroundImage: `url(${wallpaper})` }}>
      <main className="wl-login wl-session">
        <div className="wl-avatar" aria-hidden="true">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.2" /><path d="M3.5 22c.6-4.6 4.2-7 8.5-7s7.9 2.4 8.5 7z" /></svg>
        </div>
        <div className="wl-name">{name}</div>
        <span className="wl-state">
          <span className={`wl-state-dot${systemUp === false ? ' wl-state-dot--down' : ''}`} aria-hidden="true" />
          {systemUp === null ? 'Vérification…' : systemUp ? 'Système opérationnel' : 'Service indisponible'}
        </span>
        <button className="wl-logout" type="button" onClick={onLogout}>Fermer la session</button>
      </main>
    </div>
  );
};

const WorkspacesSurface: React.FC = () => {
  const [userName, setUserName] = useState('');
  if (!userName) {
    return <WorkspacesLockLogin onAuthenticated={(user) => setUserName(String(user?.name || user?.email || 'ZAYROVI Workspace (Management)'))} />;
  }
  return (
    <WorkspacesSession
      name={userName}
      onLogout={() => {
        void apiJson('/api/admin/auth/logout', {}).finally(() => setUserName(''));
      }}
    />
  );
};

const container = document.getElementById('root');
if (!container) throw new Error('surface: root missing');
createRoot(container).render(<SurfaceCrashGuard><WorkspacesSurface /></SurfaceCrashGuard>);

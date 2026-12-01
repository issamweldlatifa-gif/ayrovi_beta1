import { createRoot } from 'react-dom/client';
import { SurfaceCrashGuard } from '../services/surfaceCrashGuard';
import { FONT_STACK } from '../../../shared/brand.generated';
import SuperAdminApp from './SuperAdminApp';
import '../surface-shell.css';

/**
 * Entrée de la SURFACE EMBARQUÉE (application Windows « Super Admin », directive
 * propriétaire 01/12 : logiciel réel — interface locale, données du service live).
 * Exactement les mêmes composants que la surface web /superadmin ; le transport
 * des appels passe par services/apiJson (pont IPC du processus principal).
 * Pile typographique sous licence posée sur la racine — aucune déclaration
 * @font-face ici (contrat d'identité ZAYROVI).
 */
document.documentElement.style.setProperty('--font-primary', FONT_STACK);

const container = document.getElementById('root');
if (!container) throw new Error('surface: root missing');
createRoot(container).render(<SurfaceCrashGuard><SuperAdminApp /></SurfaceCrashGuard>);

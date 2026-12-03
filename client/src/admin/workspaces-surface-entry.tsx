import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { FONT_STACK } from '../../../shared/brand.generated';
import WorkspacesSurfaceV5 from './workspaces-surface-v5';
import { SurfaceCrashGuard } from '../services/surfaceCrashGuard';

/**
 * Entrée de la SURFACE EMBARQUÉE (application Windows « Zayrovi Workspaces »)
 * — v5 : le modèle adopté par le propriétaire (02/12/2026) devient la surface
 * réelle. Interface locale (vite.surface), données du service live via le pont
 * IPC (services/apiJson) — aucun écran décoratif : chaque espace non câblé le
 * dit honnêtement. Le verrou v5 garde le contrat d'authentification exact
 * (loginWorkspaces — email optionnel + 2FA, rôle ADMIN requis).
 */
document.documentElement.style.setProperty('--font-primary', FONT_STACK);

const container = document.getElementById('root');
if (!container) throw new Error('surface: root missing');
createRoot(container).render(<SurfaceCrashGuard><WorkspacesSurfaceV5 /></SurfaceCrashGuard>);

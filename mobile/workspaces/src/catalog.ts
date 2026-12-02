/**
 * ZAYROVI Workspaces — carte des 12 espaces (ZWS-01).
 * Chaque espace « live » appelle les MÊMES endpoints GET que la console web
 * (/api/admin/*) — aucune copie de données, aucun écran décoratif : les
 * espaces non encore câblés nativement le disent honnêtement (gérés depuis
 * la console web). Z Sourcing reste en LECTURE SEULE (pouls d'exploitation) —
 * aucun transfert du moteur, aucune fusion (limites propriétaire).
 */
export type ResourceKind = 'list' | 'pairs';

export type ResourceSpec = {
  key: string;
  label: string;
  endpoint: string;
  kind: ResourceKind;
};

export type WorkspaceSpec = {
  id: string;
  code: string;
  label: string;
  live: boolean;
  resources?: ResourceSpec[];
  hint?: string;
};

const WEB_HINT = 'Géré depuis la console web (/admin) dans cette version — câblage natif planifié.';

export const WORKSPACES: WorkspaceSpec[] = [
  {
    id: 'ws01', code: 'WS01', label: 'Command Center', live: true,
    resources: [{key: 'dashboard', label: 'Tableau de bord', endpoint: '/api/admin/dashboard', kind: 'pairs'}],
  },
  {
    id: 'ws02', code: 'WS02', label: 'Commerce', live: true,
    resources: [{key: 'orders', label: 'Commandes', endpoint: '/api/admin/orders', kind: 'list'}],
  },
  {
    id: 'ws03', code: 'WS03', label: 'Finance', live: true,
    resources: [{key: 'finance', label: 'Rapports financiers', endpoint: '/api/admin/reports/finance', kind: 'pairs'}],
  },
  {id: 'ws04', code: 'WS04', label: 'Catalogue', live: false, hint: WEB_HINT},
  {id: 'ws05', code: 'WS05', label: 'Inventory', live: false, hint: WEB_HINT},
  {id: 'ws06', code: 'WS06', label: 'Purchasing', live: false, hint: WEB_HINT},
  {id: 'ws07', code: 'WS07', label: 'Logistics & Shipping', live: false, hint: WEB_HINT},
  {
    id: 'ws08', code: 'WS08', label: 'CRM & Customer Care', live: true,
    resources: [
      {key: 'customers', label: 'Clients', endpoint: '/api/admin/customers', kind: 'list'},
      {key: 'support', label: 'Support assistant', endpoint: '/api/admin/assistant-support', kind: 'list'},
    ],
  },
  {
    id: 'ws09', code: 'WS09', label: 'Discovery & Sourcing', live: true,
    // Lecture seule — le moteur Z Sourcing reste autonome (aucune fusion, aucun transfert).
    resources: [{key: 'zsourcing', label: 'Z Sourcing — pouls (lecture seule)', endpoint: '/api/admin/zsourcing/operations', kind: 'pairs'}],
  },
  {
    id: 'ws10', code: 'WS10', label: 'Content & Social Commerce', live: true,
    resources: [{key: 'publications', label: 'Publications', endpoint: '/api/admin/publications', kind: 'list'}],
  },
  {id: 'ws11', code: 'WS11', label: 'Analytics & Intelligence', live: false, hint: WEB_HINT},
  {id: 'ws12', code: 'WS12', label: 'Platform Operations', live: false, hint: WEB_HINT},
];

export const LIVE_WORKSPACE_COUNT = WORKSPACES.filter((ws) => ws.live).length;

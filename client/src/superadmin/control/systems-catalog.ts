/**
 * REGISTRE DES SYSTÈMES — SUPER ADMIN (directive propriétaire 01/12, §1.B).
 *
 * Source de vérité de la carte des systèmes de la plateforme. Les statuts sont
 * HONNÊTES et dérivés du code réel du dépôt (commits vérifiés par la suite de
 * tests) — enregistrer un système ici ne signifie jamais que ses fonctions
 * existent : le statut le dit explicitement.
 *
 *   verified   — implémenté ET couvert par la suite de tests (contrats figés)
 *   implemented— implémenté et vivant, vérification humaine en cours
 *   planned    — enregistré pour la gouvernance, non encore construit
 *
 * Aucune donnée métier ici : ce registre décrit des SYSTÈMES et leurs
 * relations, pas leur contenu (celui-ci reste chez ses systèmes propriétaires).
 */

export type SystemStatus = 'verified' | 'implemented' | 'planned';

export interface SystemEntry {
  key: string;
  name: string;
  description: string;
  role: string;
  accessPath: string;
  relations: string[];
  integrationNote: string;
  status: SystemStatus;
}

export const SYSTEMS: SystemEntry[] = [
  {
    key: 'management',
    name: 'ZAYROVI Management',
    description: 'Console d\u2019exploitation commerciale — « Zayrovi Workspaces » : la commande, le client, le contenu et les opérations du jour.',
    role: 'Centre de gestion des affaires (pas de gouvernance)',
    accessPath: '/admin',
    relations: ['Commerce', 'CRM', 'Finance', 'Catalogue', 'Inventory', 'Purchasing', 'CMS'],
    integrationNote: 'Reçoit les identités et périmètres du centre d\u2019identité (SUPER ADMIN) ; n\u2019y écrit jamais en retour.',
    status: 'verified',
  },
  {
    key: 'commerce',
    name: 'Commerce',
    description: 'Commandes, factures, tarification, promotions — le parcours de l\u2019argent de la commande confirmée à l\u2019encaissement.',
    role: 'Moteur commercial',
    accessPath: 'Workspaces → Commerce & commandes',
    relations: ['Management', 'CRM', 'Finance', 'Customer App'],
    integrationNote: 'Le Customer App passe par les routes commerce approuvées ; aucune écriture directe depuis SUPER ADMIN.',
    status: 'verified',
  },
  {
    key: 'crm',
    name: 'CRM',
    description: 'Relation client, contacts, activités, tâches et réclamations — la mémoire de la relation, jamais fusionnée au téléphone.',
    role: 'Relation client',
    accessPath: 'Workspaces → CRM & support',
    relations: ['Commerce', 'Customer App', 'Management'],
    integrationNote: 'Détient les données client ; les autres systèmes appellent, ne dupliquent pas.',
    status: 'verified',
  },
  {
    key: 'erp',
    name: 'ERP Core',
    description: 'Identité interne : employés, organisation, unités, permissions données et journal d\u2019exploitation.',
    role: 'Cœur d\u2019identité et d\u2019organisation',
    accessPath: 'Workspaces → Administration',
    relations: ['SUPER ADMIN', 'Management'],
    integrationNote: 'La matrice des droits est la source des périmètres de chaque console.',
    status: 'verified',
  },
  {
    key: 'catalogue',
    name: 'Catalogue',
    description: 'Identités produit : produits, variantes, catégories, marques, médias — tarifé exclusivement par le moteur.',
    role: 'Référentiel produit',
    accessPath: 'Workspaces → Catalogue',
    relations: ['Commerce', 'Customer App', 'AYWEBS'],
    integrationNote: 'Les achats AYWEBS alimentent le catalogue via la file d\u2019achat approuvée.',
    status: 'verified',
  },
  {
    key: 'inventory',
    name: 'Inventory',
    description: 'Quantités possédées, mouvements et inventaires — le stock possédé, séparé de la commande client.',
    role: 'Stock possédé',
    accessPath: 'Workspaces → Inventory',
    relations: ['Commerce', 'Purchasing', 'Shipping'],
    integrationNote: 'Les réceptions Purchasing alimentent le stock possédé.',
    status: 'verified',
  },
  {
    key: 'purchasing',
    name: 'Purchasing',
    description: 'Fournisseurs, ordres d\u2019achat et réceptions — séparé de la commande client (SYS06).',
    role: 'Achats',
    accessPath: 'Workspaces → Purchasing',
    relations: ['Inventory', 'Catalogue', 'AYWEBS'],
    integrationNote: 'Séparation stricte commande client / commande fournisseur.',
    status: 'verified',
  },
  {
    key: 'finance',
    name: 'Finance',
    description: 'Paiements, transactions et dépenses — les actions d\u2019argent restent appelées chez leurs propriétaires.',
    role: 'Finance',
    accessPath: 'Workspaces → Finance',
    relations: ['Commerce', 'Management'],
    integrationNote: 'SUPER ADMIN n\u2019y effectue aucune opération commerciale (directive §2).',
    status: 'verified',
  },
  {
    key: 'cms',
    name: 'CMS & Magazine',
    description: 'Contenus, magazine, stories, hero — la vitrine éditoriale reliée aux produits.',
    role: 'Contenus',
    accessPath: 'Workspaces → CMS & contenus',
    relations: ['Catalogue', 'Customer App'],
    integrationNote: 'Publication vers la vitrine publique ; révision humaine avant diffusion.',
    status: 'verified',
  },
  {
    key: 'social-commerce',
    name: 'Social Commerce',
    description: 'Publications, reels, éditions sociales — le commerce social officiel.',
    role: 'Commerce social',
    accessPath: 'Workspaces → Social',
    relations: ['CMS', 'Catalogue'],
    integrationNote: 'Aucun checkout implicite : le panier reste au Commerce.',
    status: 'implemented',
  },
  {
    key: 'zlens',
    name: 'Z Lens',
    description: 'Recherche visuelle par photo (ZXing + orchestration) — le moteur de découverte.',
    role: 'Découverte',
    accessPath: 'Customer App → Z Lens',
    relations: ['Catalogue', 'Customer App'],
    integrationNote: 'Les résultats pointent le catalogue ; aucun prix calculé ici.',
    status: 'implemented',
  },
  {
    key: 'aywebs',
    name: 'AYWEBS',
    description: 'Capture multi-boutiques et file d\u2019achat des demandes — l\u2019amont d\u2019approvisionnement.',
    role: 'Approvisionnement',
    accessPath: 'Workspaces → AYWEBS Ops',
    relations: ['Catalogue', 'Purchasing'],
    integrationNote: 'La file d\u2019achat est la seule passerelle vers le catalogue.',
    status: 'implemented',
  },
  {
    key: 'zsourcing',
    name: 'Z Sourcing',
    description: 'Sourcing et detail produit (FX, fiche source) — en construction active.',
    role: 'Sourcing',
    accessPath: 'Interne — en construction',
    relations: ['AYWEBS', 'Catalogue'],
    integrationNote: 'Statut réel : premiers modules ; rien n\u2019est exposé au client.',
    status: 'implemented',
  },
  {
    key: 'shipping',
    name: 'Shipping & Arrivages',
    description: 'Arrivages Standard/Express, suivi transporteurs et préparation.',
    role: 'Logistique',
    accessPath: 'Workspaces → Logistics',
    relations: ['Inventory', 'Commerce'],
    integrationNote: 'Le suivi carriers est partagé (shared/shippingTracking) — source unique.',
    status: 'implemented',
  },
  {
    key: 'analytics',
    name: 'Analytics',
    description: 'Mesure d\u2019usage et agrégats internes — sans données personnelles inutiles.',
    role: 'Mesure',
    accessPath: 'Workspaces → Intelligence',
    relations: ['Management', 'SUPER ADMIN'],
    integrationNote: 'SUPER ADMIN n\u2019y lit que des agrégats.',
    status: 'implemented',
  },
  {
    key: 'clean-ai',
    name: 'CLEAN AI (ai-core)',
    description: 'Noyau IA et assistant — la compréhension produit et les suggestions.',
    role: 'Intelligence artificielle',
    accessPath: 'Workspaces → Discovery',
    relations: ['Catalogue', 'CMS'],
    integrationNote: 'La base de connaissances IA est détenue par le propriétaire depuis la directive Workspaces.',
    status: 'implemented',
  },
  {
    key: 'customer-app',
    name: 'Customer App',
    description: 'Application Android du client final (Capacitor) — découverte, panier, commandes, support.',
    role: 'Interface client final',
    accessPath: 'Play Store / APK interne',
    relations: ['Commerce', 'CRM', 'Catalogue', 'Z Lens'],
    integrationNote: 'SUPER ADMIN ne gère PAS l\u2019expérience du client : il surveille la santé du système qui la porte (directive §3).',
    status: 'implemented',
  },
  {
    key: 'platform',
    name: 'Platform Services',
    description: 'Exploitation : environnement, événements du noyau, sauvegardes manuelles scriptées.',
    role: 'Exploitation',
    accessPath: 'SUPER ADMIN → Platform',
    relations: ['Tous'],
    integrationNote: 'Surveillance et actions autorisées uniquement — pas un outil DevOps spécialisé.',
    status: 'implemented',
  },
  {
    key: 'whs',
    name: 'WHS — entreposage avancé',
    description: 'Gestion d\u2019entrepôts avancée (emplacements, vagues, capacité).',
    role: 'Entreposage avancé',
    accessPath: '—',
    relations: ['Inventory'],
    integrationNote: 'Statut réel : ENREGISTRÉ POUR LA GOUVERNANCE — non construit. Rien n\u2019est fonctionnel.',
    status: 'planned',
  },
  {
    key: 'ads',
    name: 'ZAYROVI Ads',
    description: 'Régie publicitaire propre — cadre futur (D08), jamais une redésignation des promotions.',
    role: 'Publicité',
    accessPath: '—',
    relations: ['Management'],
    integrationNote: 'Statut réel : ENREGISTRÉ POUR LA GOUVERNANCE — non construit.',
    status: 'planned',
  },
  {
    key: 'memberships',
    name: 'Memberships (payantes)',
    description: 'Adhésions payantes — suspendu à la décision expresse du propriétaire (aucun engagement payant sans son mot).',
    role: 'Programme client',
    accessPath: '—',
    relations: ['Commerce', 'CRM'],
    integrationNote: 'Statut réel : GELÉ PAR LE PROPRIÉTAIRE — aucune construction tant qu\u2019il n\u2019en décide pas.',
    status: 'planned',
  },
];

export const SYSTEM_STATUS_LABELS: Record<SystemStatus, string> = {
  verified: 'Vérifié (tests)',
  implemented: 'Implémenté',
  planned: 'Planifié — non construit',
};

/** Relations déclarées entre systèmes (carte d\u2019intégration, directive §1.H). */
export const INTEGRATIONS: Array<{ from: string; to: string; contract: string; status: SystemStatus }> = [
  { from: 'Customer App', to: 'Commerce', contract: 'Routes /api/public/commerce approuvées — panier et commande', status: 'verified' },
  { from: 'Customer App', to: 'CRM', contract: 'Support client via CRM — jamais de base client parallèle', status: 'verified' },
  { from: 'AYWEBS', to: 'Catalogue', contract: 'File d\u2019achat approuvée — seule passerelle produit', status: 'implemented' },
  { from: 'Purchasing', to: 'Inventory', contract: 'Réceptions → stock possédé', status: 'verified' },
  { from: 'Commerce', to: 'Finance', contract: 'Encaissements et preuves — actions chez le propriétaire', status: 'verified' },
  { from: 'CMS', to: 'Catalogue', contract: 'Contenus reliés aux produits — révision humaine', status: 'verified' },
  { from: 'Z Lens', to: 'Catalogue', contract: 'Résultats pointant le référentiel — aucun prix local', status: 'implemented' },
  { from: 'SUPER ADMIN', to: 'ERP Core', contract: 'Identités et périmètres — source du centre d\u2019identité', status: 'implemented' },
  { from: 'Shipping', to: 'Commerce', contract: 'shared/shippingTracking — source unique du suivi', status: 'implemented' },
];

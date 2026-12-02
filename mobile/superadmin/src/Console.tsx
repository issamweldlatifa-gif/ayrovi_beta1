import React, {useCallback, useEffect, useRef, useState} from 'react';
import {BUILD_INFO} from './buildInfo';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SERVICE_ORIGIN} from './config';
import Svg, {Path as SvgPath, Circle as SvgCircle, Rect as SvgRect, Polyline as SvgPolyline} from 'react-native-svg';

/**
 * CONSOLE SUPER ADMIN — mobile (directive propriétaire 01/12, §4 : « Central
 * Administration & Ecosystem Governance »). Quatorze sections réparties en
 * quatre familles — exactement comme le rail de la console web/EXE :
 *
 *   Pilotage   : Dashboard · Systems · Intégrations · Platform
 *   Identité   : Users · Organisations · Adhésions · Rôles
 *   Sécurité   : Security · Sessions · Governance · Audit
 *   Console    : Notifications · Réglages
 *
 * Chaque onglet = une famille (gros doigts) ; les sections de la famille sont
 * des chips au-dessus du contenu. Toutes les valeurs proviennent du service
 * live à la demande ; en cas d'indisponibilité, chaque section l'affiche —
 * aucune valeur figée, aucun cache mensonger. Le jeton CSRF suit la rotation
 * du serveur (GET /auth/me). La gestion du jour reste dans Zayrovi Workspaces :
 * cette console gouverne, surveille et contrôle l'accès — jamais l'inverse.
 */

type ConsoleApiError = {message: string; status: number};

const dateTime = (value: unknown) => {
  if (!value) {
    return '—';
  }
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleString('fr-FR', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'});
};

type SectionKey =
  | 'dashboard' | 'systems' | 'integrations' | 'platform'
  | 'users' | 'organizations' | 'memberships' | 'roles'
  | 'security' | 'sessions' | 'governance' | 'audit'
  | 'notifications' | 'settings';

type ClusterIcon = 'pulse' | 'person' | 'shield' | 'bell';

const CLUSTERS: Array<{key: string; label: string; icon: ClusterIcon; sections: Array<{key: SectionKey; label: string}>}> = [
  {
    key: 'pilotage',
    label: 'Pilotage',
    icon: 'pulse',
    sections: [
      {key: 'dashboard', label: 'Dashboard'},
      {key: 'systems', label: 'Systems'},
      {key: 'integrations', label: 'Intégrations'},
      {key: 'platform', label: 'Platform'},
    ],
  },
  {
    key: 'identite',
    label: 'Identité',
    icon: 'person',
    sections: [
      {key: 'users', label: 'Users'},
      {key: 'organizations', label: 'Organisations'},
      {key: 'memberships', label: 'Adhésions'},
      {key: 'roles', label: 'Rôles'},
    ],
  },
  {
    key: 'securite',
    label: 'Sécurité',
    icon: 'shield',
    sections: [
      {key: 'security', label: 'Security'},
      {key: 'sessions', label: 'Sessions'},
      {key: 'governance', label: 'Governance'},
      {key: 'audit', label: 'Audit'},
    ],
  },
  {
    key: 'consolecl',
    label: 'Console',
    icon: 'bell',
    sections: [
      {key: 'notifications', label: 'Notifications'},
      {key: 'settings', label: 'Réglages'},
    ],
  },
];

const ALL_SECTIONS: Array<{key: SectionKey; label: string; cluster: string}> = CLUSTERS.flatMap((cluster) =>
  cluster.sections.map((section) => ({...section, cluster: cluster.label})),
);

/** Icônes de la barre de navigation — traits nets, cibles tactiles larges. */
const TabIcon: React.FC<{name: ClusterIcon; color: string}> = ({name, color}) => {
  const common = {fill: 'none' as const, stroke: color, strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  return (
    <Svg width={23} height={23} viewBox="0 0 24 24">
      {name === 'pulse' ? (
        <SvgPolyline points="3 12 7 12 10 5 14 19 17 12 21 12" {...common} />
      ) : name === 'person' ? (
        <>
          <SvgCircle cx={12} cy={8} r={3.6} {...common} />
          <SvgPath d="M5 20c.6-4.2 3.6-6.4 7-6.4s6.4 2.2 7 6.4" {...common} />
        </>
      ) : name === 'shield' ? (
        <>
          <SvgPath d="M12 3.5l7 2.6v5.2c0 4.6-3 7.8-7 9.2-4-1.4-7-4.6-7-9.2V6.1z" {...common} />
          <SvgPath d="M9 12l2.2 2.2L15.5 10" {...common} />
        </>
      ) : (
        <>
          <SvgPath d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" {...common} />
          <SvgPath d="M13.7 21a2 2 0 0 1-3.4 0" {...common} />
        </>
      )}
    </Svg>
  );
};

const RefreshIcon = ({size}: {size: number}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <SvgPath d="M20 12a8 8 0 1 1-2.6-5.9" />
    <SvgPath d="M20 4v4.5h-4.5" />
  </Svg>
);

const LogoutIcon = ({color}: {color: string}) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
    <SvgPath d="M14 4h-8a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8" />
    <SvgPath d="M10 12h10" />
    <SvgPath d="M17 9l3 3-3 3" />
  </Svg>
);

const Console: React.FC<{identity: string; onLogout: () => void}> = ({identity, onLogout}) => {
  const insets = useSafeAreaInsets();
  const [cluster, setCluster] = useState('pilotage');
  const [section, setSection] = useState<SectionKey>('dashboard');
  // Navigation cohérente : le contenu suit l'onglet — chaque onglet se souvient
  // de la dernière section visitée (الوجهة تتبع التاب، والتاب يتذكّر آخر وجهة).
  const lastSectionByCluster = useRef<Record<string, SectionKey>>({pilotage: 'dashboard'});
  const switchCluster = useCallback((key: string) => {
    const target = CLUSTERS.find(item => item.key === key);
    if (!target || target.sections.length === 0) {
      return;
    }
    const remembered = lastSectionByCluster.current[key];
    const valid = remembered && target.sections.some(item => item.key === remembered) ? remembered : target.sections[0].key;
    setCluster(key);
    setSection(valid);
  }, []);
  const [reloadKey, setReloadKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const csrf = useRef('');

  const apiRaw = useCallback(async (
    path: string,
    options: {method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown} = {},
  ): Promise<{status: number; payload: any}> => {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (csrf.current) {
      headers['x-csrf-token'] = csrf.current;
    }
    const response = await fetch(SERVICE_ORIGIN + '/api/admin' + path, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: AbortSignal.timeout(45_000),
    });
    const payload = await response.json().catch(() => ({}));
    if (payload?.data?.csrfToken) {
      csrf.current = String(payload.data.csrfToken);
    }
    return {status: response.status, payload};
  }, []);

  // Contrat serveur revérifié de bout en bout le 02/12 (login → rotation CSRF
  // → POST /users = 201 ; jeton périmé = message honnête) — ces couches
  // soignent uniquement la couche APK.
  // Couches de résilience (retours propriétaire 02/12 : « Requête refusée » sans
  // explication à la création d'un compte) :
  //  • jeton CSRF périmé (le serveur le fait tourner à chaque /auth/me) → on
  //    réchauffe puis on retente UNE fois — l'écriture passe sans action manuelle ;
  //  • 502/503/504 (le service Render redémarre — le proxy répond alors du HTML,
  //    d'où l'ancien message muet) → une seconde tentative après un court délai ;
  //  • tout échec reste explicitement nommé : plus jamais un « refus » anonyme.
  const apiCall = useCallback(async (
    path: string,
    options: {method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown} = {},
    attempt = 0,
  ): Promise<{status: number; payload: any}> => {
    let result: {status: number; payload: any};
    try {
      result = await apiRaw(path, options);
    } catch {
      throw {message: 'Réseau injoignable — vérifiez la connexion internet.', status: 0} as ConsoleApiError;
    }
    const errorText = String(result.payload?.error || '');
    if (result.status === 403 && /CSRF/i.test(errorText) && attempt < 1) {
      const warmed = await apiRaw('/auth/me').catch(() => null);
      if (warmed?.payload?.data?.csrfToken) {
        return apiCall(path, options, attempt + 1);
      }
    }
    if ((result.status === 502 || result.status === 503 || result.status === 504) && attempt < 1) {
      await new Promise<void>((resolve) => setTimeout(() => resolve(), 2500));
      return apiCall(path, options, attempt + 1);
    }
    return result;
  }, [apiRaw]);

  const messageFor = (status: number, payload: any) => {
    if (payload?.error) return String(payload.error);
    if (status === 401) return 'Session expirée — reconnectez-vous.';
    if (status === 502 || status === 503 || status === 504) return 'Service injoignable (le serveur redémarre) — réessayez dans quelques secondes.';
    return `Requête refusée (HTTP ${status}).`;
  };

  const api = useCallback(async <T = any,>(
    path: string,
    options: {method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown} = {},
  ): Promise<T> => {
    const {status, payload} = await apiCall(path, options);
    if (status !== 200 || payload?.success !== true) {
      throw {message: messageFor(status, payload), status} as ConsoleApiError;
    }
    return payload.data as T;
  }, [apiCall]);

  // Lignes + total réel de la pagination (payload.pagination.total) — pas un
  // total inventé : les endpoints paginés disent leur vrai total.
  const list = useCallback(async <T = any,>(
    path: string,
    options: {method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown} = {},
  ): Promise<{rows: T[]; total: number}> => {
    const {status, payload} = await apiCall(path, options);
    if (status !== 200 || payload?.success !== true) {
      throw {message: messageFor(status, payload), status} as ConsoleApiError;
    }
    const data = payload.data;
    const rows = Array.isArray(data) ? data : Array.isArray(data?.rows) ? data.rows : [];
    return {rows: rows as T[], total: Number(payload?.pagination?.total ?? rows.length)};
  }, [apiCall]);

  const activeCluster = CLUSTERS.find((item) => item.key === cluster) ?? CLUSTERS[0];
  const activeSection = ALL_SECTIONS.find((item) => item.key === section) ?? ALL_SECTIONS[0];

  // Réchauffe le jeton CSRF dès l'ouverture : /auth/me fait tourner le jeton et
  // la couche le capture — toute écriture (governance, sessions, comptes)
  // part donc avec un jeton à jour, même si elle est la première.
  useEffect(() => {
    void apiRaw('/auth/me').catch(() => undefined);
  }, [apiRaw]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setReloadKey((current) => current + 1);
    setRefreshing(false);
  }, []);

  return (
    <View style={styles.console}>
      <View style={[styles.header, {paddingTop: Math.max(16, insets.top)}]}>
        <View>
          <Text style={styles.headerTitle}>{activeSection.label}</Text>
          <Text style={styles.headerBrand}>{activeSection.cluster} · Super Admin · {identity || 'Propriétaire'}</Text>
          <Text style={styles.headerBuild}>build {BUILD_INFO.id}{BUILD_INFO.at ? ` · ${BUILD_INFO.at}` : ''}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Actualiser"
          style={({pressed}) => [styles.refresh, pressed && styles.pressed]}
          onPress={() => void refresh()}>
          <RefreshIcon size={18} />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.clusterChips}
        contentContainerStyle={{gap: 8, paddingHorizontal: 18, paddingVertical: 10}}>
        {activeCluster.sections.map((item) => (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityState={{selected: section === item.key}}
            onPress={() => {
              lastSectionByCluster.current[cluster] = item.key;
              setSection(item.key);
            }}
            style={[styles.chip, section === item.key && styles.chipActive]}>
            <Text style={[styles.chipText, section === item.key && styles.chipTextActive]}>{item.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        key={`${section}-${reloadKey}`}
        removeClippedSubviews={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor="#c9b6ff" />}
      >
        {section === 'dashboard' && <DashboardSection api={api} />}
        {section === 'systems' && <SystemsSection />}
        {section === 'integrations' && <IntegrationsSection />}
        {section === 'platform' && <PlatformSection api={api} list={list} />}
        {section === 'users' && <UsersSection api={api} list={list} />}
        {section === 'organizations' && <OrganizationsSection api={api} />}
        {section === 'memberships' && <MembershipsSection list={list} />}
        {section === 'roles' && <RolesSection api={api} />}
        {section === 'security' && <SecuritySection api={api} list={list} />}
        {section === 'sessions' && <SessionsSection api={api} />}
        {section === 'governance' && <GovernanceSection api={api} />}
        {section === 'audit' && <AuditSection />}
        {section === 'notifications' && <NotificationsSection />}
        {section === 'settings' && <SettingsSection api={api} />}
      </ScrollView>

      <View style={[styles.tabbar, {paddingBottom: Math.max(10, insets.bottom - 4)}]}>
        {CLUSTERS.map((item) => {
          const active = cluster === item.key;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityState={{selected: active}}
              style={({pressed}) => [styles.tab, active && styles.tabActive, pressed && styles.pressed]}
              onPress={() => switchCluster(item.key)}>
              <TabIcon name={item.icon} color={active ? '#c9b6ff' : 'rgba(255,255,255,0.62)'} />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{item.label}</Text>
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer la session"
          style={({pressed}) => [styles.tab, pressed && styles.pressed]}
          onPress={onLogout}>
          <LogoutIcon color="#f5c56e" />
          <Text style={styles.tabLabelLogout}>Sortir</Text>
        </Pressable>
      </View>
    </View>
  );
};

/* ───── briques ───── */

const Card: React.FC<{title?: string; children: React.ReactNode}> = ({title, children}) => (
  <View style={styles.card}>
    {title ? <Text style={styles.cardTitle}>{title}</Text> : null}
    {children}
  </View>
);

const Badge: React.FC<{tone: 'ok' | 'off' | 'warn' | 'accent'; label: string}> = ({tone, label}) => (
  <View style={[styles.badge, styles[`badge_${tone}`]]}>
    <Text style={styles.badgeText}>{label}</Text>
  </View>
);

const Kv: React.FC<{label: string; value: string}> = ({label, value}) => (
  <View style={styles.kv}>
    <Text style={styles.kvLabel}>{label}</Text>
    <Text style={styles.kvValue}>{value}</Text>
  </View>
);

const ErrorBox: React.FC<{message: string}> = ({message}) => (
  <View style={styles.errorBox}>
    <Text style={styles.errorText}>{message}</Text>
  </View>
);

const OkBox: React.FC<{message: string}> = ({message}) => (
  <View style={styles.okBox}>
    <Text style={styles.okText}>{message}</Text>
  </View>
);

const Note: React.FC<{children: string}> = ({children}) => <Text style={styles.note}>{children}</Text>;

const Btn: React.FC<{label: string; onPress: () => void; tone?: 'accent' | 'danger' | 'ghost'; disabled?: boolean}> = ({label, onPress, tone = 'ghost', disabled}) => (
  <Pressable
    disabled={disabled}
    style={({pressed}) => [styles.btn, styles[`btn_${tone}`], pressed && styles.pressed, disabled && styles.disabled]}
    onPress={onPress}
  >
    <Text style={styles.btnText}>{label}</Text>
  </Pressable>
);

/* ───── registre des systèmes — miroir de client/src/superadmin/control/
       systems-catalog.ts (données de présentation, pas de logique) ───── */

type SystemStatus = 'verified' | 'implemented' | 'planned';

const STATUS_LABEL: Record<SystemStatus, string> = {
  verified: 'Vérifié (tests)',
  implemented: 'Implémenté',
  planned: 'Planifié — non construit',
};
const STATUS_TONE: Record<SystemStatus, 'ok' | 'accent' | 'off'> = {
  verified: 'ok',
  implemented: 'accent',
  planned: 'off',
};

const SYSTEMS: Array<{key: string; name: string; description: string; role: string; accessPath: string; relations: string[]; status: SystemStatus}> = [
  {key: 'management', name: 'ZAYROVI Management', description: 'Console d\u2019exploitation commerciale — « Zayrovi Workspaces » : la commande, le client, le contenu et les opérations du jour.', role: 'Centre de gestion des affaires (pas de gouvernance)', accessPath: '/admin', relations: ['Commerce', 'CRM', 'Finance', 'Catalogue', 'Inventory', 'Purchasing', 'CMS'], status: 'verified'},
  {key: 'commerce', name: 'Commerce', description: 'Commandes, factures, tarification, promotions — le parcours de l\u2019argent de la commande confirmée à l\u2019encaissement.', role: 'Moteur commercial', accessPath: 'Workspaces → Commerce & commandes', relations: ['Management', 'CRM', 'Finance', 'Customer App'], status: 'verified'},
  {key: 'crm', name: 'CRM', description: 'Relation client, contacts, activités, tâches et réclamations — la mémoire de la relation, jamais fusionnée au téléphone.', role: 'Relation client', accessPath: 'Workspaces → CRM & support', relations: ['Commerce', 'Customer App', 'Management'], status: 'verified'},
  {key: 'erp', name: 'ERP Core', description: 'Identité interne : employés, organisation, unités, permissions données et journal d\u2019exploitation.', role: 'Cœur d\u2019identité et d\u2019organisation', accessPath: 'Workspaces → Administration', relations: ['SUPER ADMIN', 'Management'], status: 'verified'},
  {key: 'catalogue', name: 'Catalogue', description: 'Identités produit : produits, variantes, catégories, marques, médias — tarifé exclusivement par le moteur.', role: 'Référentiel produit', accessPath: 'Workspaces → Catalogue', relations: ['Commerce', 'Customer App', 'AYWEBS'], status: 'verified'},
  {key: 'inventory', name: 'Inventory', description: 'Quantités possédées, mouvements et inventaires — le stock possédé, séparé de la commande client.', role: 'Stock possédé', accessPath: 'Workspaces → Inventory', relations: ['Commerce', 'Purchasing', 'Shipping'], status: 'verified'},
  {key: 'purchasing', name: 'Purchasing', description: 'Fournisseurs, ordres d\u2019achat et réceptions — séparé de la commande client (SYS06).', role: 'Achats', accessPath: 'Workspaces → Purchasing', relations: ['Inventory', 'Catalogue', 'AYWEBS'], status: 'verified'},
  {key: 'finance', name: 'Finance', description: 'Paiements, transactions et dépenses — les actions d\u2019argent restent appelées chez leurs propriétaires.', role: 'Finance', accessPath: 'Workspaces → Finance', relations: ['Commerce', 'Management'], status: 'verified'},
  {key: 'cms', name: 'CMS & Magazine', description: 'Contenus, magazine, stories, hero — la vitrine éditoriale reliée aux produits.', role: 'Contenus', accessPath: 'Workspaces → CMS & contenus', relations: ['Catalogue', 'Customer App'], status: 'verified'},
  {key: 'social-commerce', name: 'Social Commerce', description: 'Vitrine sociale reliée au commerce — la découverte, jamais une boutique parallèle.', role: 'Vitrine sociale', accessPath: 'Application cliente', relations: ['Commerce', 'Catalogue'], status: 'implemented'},
  {key: 'zlens', name: 'Z Lens', description: 'Reconnaissance visuelle — les résultats pointent le catalogue, aucun prix local.', role: 'Reconnaissance visuelle', accessPath: 'Application cliente', relations: ['Catalogue'], status: 'implemented'},
  {key: 'aywebs', name: 'AYWEBs', description: 'Achats assistés chez les boutiques étrangères — la file d\u2019achat approuvée alimente le catalogue.', role: 'Achats assistés', accessPath: 'AYWEBs app', relations: ['Catalogue', 'Purchasing'], status: 'implemented'},
  {key: 'zsourcing', name: 'Z Sourcing', description: 'Recherche fournisseurs (1688…) — prépare les achats, ne vend rien.', role: 'Sourcing', accessPath: 'Outil interne', relations: ['AYWEBS', 'Purchasing'], status: 'implemented'},
  {key: 'shipping', name: 'Shipping', description: 'Transporteurs et suivi — source unique du suivi partagée avec le commerce.', role: 'Transport', accessPath: 'Workspaces → Shipping', relations: ['Commerce'], status: 'implemented'},
  {key: 'analytics', name: 'Analytics', description: 'Mesure et tableaux de bord — lecture des événements, jamais de décision métier.', role: 'Mesure', accessPath: 'Workspaces → Analytics', relations: ['Tous (événements)'], status: 'implemented'},
  {key: 'clean-ai', name: 'Clean AI', description: 'Nettoyage et normalisation assistés — propose, l\u2019humain confirme.', role: 'Assistance IA', accessPath: 'Workspaces → outils', relations: ['Catalogue', 'CMS'], status: 'implemented'},
  {key: 'customer-app', name: 'Customer App', description: 'L\u2019application du client final — parcours d\u2019achat via les routes commerce approuvées.', role: 'Parcours client', accessPath: 'APK cliente', relations: ['Commerce', 'CRM', 'Catalogue'], status: 'implemented'},
  {key: 'platform', name: 'Platform', description: 'Le service lui-même : environnement, événements du noyau, sauvegardes.', role: 'Infrastructure', accessPath: 'Cette console', relations: ['Tous'], status: 'implemented'},
  {key: 'whs', name: 'WHS', description: 'Warehouse Management — entrepôts, emplacements, préparation.', role: 'Entreposage', accessPath: '—', relations: ['Inventory', 'Shipping'], status: 'planned'},
  {key: 'ads', name: 'Ads', description: 'Campagnes publicitaires — création chez le propriétaire, mesure chez Analytics.', role: 'Publicité', accessPath: '—', relations: ['Analytics', 'CMS'], status: 'planned'},
  {key: 'memberships', name: 'Memberships', description: 'Adhésions payantes — gelées sur décision du propriétaire tant qu\u2019il n\u2019en donne pas le mot.', role: 'Adhésions', accessPath: '—', relations: ['ERP Core'], status: 'planned'},
];

const INTEGRATIONS: Array<{from: string; to: string; contract: string; status: SystemStatus}> = [
  {from: 'Customer App', to: 'Commerce', contract: 'Routes /api/public/commerce approuvées — panier et commande', status: 'verified'},
  {from: 'Customer App', to: 'CRM', contract: 'Support client via CRM — jamais de base client parallèle', status: 'verified'},
  {from: 'AYWEBS', to: 'Catalogue', contract: 'File d\u2019achat approuvée — seule passerelle produit', status: 'implemented'},
  {from: 'Purchasing', to: 'Inventory', contract: 'Réceptions → stock possédé', status: 'verified'},
  {from: 'Commerce', to: 'Finance', contract: 'Encaissements et preuves — actions chez le propriétaire', status: 'verified'},
  {from: 'CMS', to: 'Catalogue', contract: 'Contenus reliés aux produits — révision humaine', status: 'verified'},
  {from: 'Z Lens', to: 'Catalogue', contract: 'Résultats pointant le référentiel — aucun prix local', status: 'implemented'},
  {from: 'SUPER ADMIN', to: 'ERP Core', contract: 'Identités et périmètres — source du centre d\u2019identité', status: 'implemented'},
  {from: 'Shipping', to: 'Commerce', contract: 'shared/shippingTracking — source unique du suivi', status: 'implemented'},
];

/* ───── DASHBOARD ───── */

type ReadyPayload = {status?: string; database?: string; version?: string; commit?: string};

const DashboardSection: React.FC<{api: <T = any,>(path: string, options?: any) => Promise<T>}> = ({api: _api}) => {
  const [ready, setReady] = useState<{up: boolean | null; payload: ReadyPayload | null; at: string}>({up: null, payload: null, at: ''});
  const [accounts, setAccounts] = useState<number | null>(null);
  const [orders7, setOrders7] = useState<number | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [changes, setChanges] = useState<Array<{id: string; action: string; user_name?: string; created_at: string}> | null>(null);

  const load = useCallback(async () => {
    setReady((current) => ({...current, up: null}));
    try {
      const response = await fetch(SERVICE_ORIGIN + '/api/ready');
      const payload = await response.json().catch(() => ({}));
      setReady({up: response.ok && payload?.status === 'ready', payload, at: new Date().toLocaleTimeString('fr-FR')});
    } catch {
      setReady({up: false, payload: null, at: new Date().toLocaleTimeString('fr-FR')});
    }
    // Comptes actifs (identité).
    try {
      const response = await fetch(SERVICE_ORIGIN + '/api/admin/users');
      const payload = await response.json().catch(() => ({}));
      if (Array.isArray(payload?.data)) {
        setAccounts(payload.data.filter((row: any) => Number(row?.active) === 1).length);
      } else {
        setAccounts(null);
      }
    } catch {
      setAccounts(null);
    }
    // Commandes des 7 derniers jours — le paramètre days honnête du serveur (7/30/90).
    try {
      const response = await fetch(SERVICE_ORIGIN + '/api/admin/orders?page=1&pageSize=1&days=7');
      const payload = await response.json().catch(() => ({}));
      setOrders7(response.status === 200 ? Number(payload?.pagination?.total ?? 0) : null);
    } catch {
      setOrders7(null);
    }
    // Demandes de gouvernance à trancher.
    try {
      const response = await fetch(SERVICE_ORIGIN + '/api/admin/governance/requests');
      const payload = await response.json().catch(() => ({}));
      const rows = Array.isArray(payload?.data) ? payload.data : null;
      setPending(rows ? rows.filter((row: any) => row?.status === 'PENDING').length : null);
    } catch {
      setPending(null);
    }
    // Derniers changements administratifs (module USERS).
    try {
      const response = await fetch(SERVICE_ORIGIN + '/api/admin/audit-logs?pageSize=5&page=1&module=USERS');
      const payload = await response.json().catch(() => ({}));
      setChanges(response.status === 200 && Array.isArray(payload?.data) ? payload.data.slice(0, 5) : null);
    } catch {
      setChanges(null);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 60_000);
    return () => clearInterval(timer);
  }, [load]);

  const counters = [
    {label: 'Comptes actifs', value: accounts === null ? '—' : accounts.toLocaleString('fr-FR')},
    {label: 'Commandes (7 j)', value: orders7 === null ? '—' : orders7.toLocaleString('fr-FR')},
    {label: 'Demandes à trancher', value: pending === null ? '—' : pending.toLocaleString('fr-FR')},
  ];

  return (
    <View>
      <View style={styles.grid2}>
        <View style={[styles.kpi, styles.grid2Child]}>
          <View style={styles.stateRow}>
            <View style={[styles.stateDot, ready.up === false && styles.stateDotDown]} />
            <Text style={styles.stateText}>
              {ready.up === null ? 'Vérification…' : ready.up ? 'Opérationnel' : 'Indisponible'}
            </Text>
          </View>
          <Kv label="Version" value={ready.payload?.version ?? '—'} />
          <Kv label="Version déployée" value={ready.payload?.commit ? String(ready.payload.commit).slice(0, 12) : '—'} />
          <Kv label="Vérifié à" value={ready.at || '…'} />
        </View>
      </View>
      <View style={styles.grid2}>
        {counters.map((item) => (
          <View key={item.label} style={[styles.counter, styles.grid2Child]}>
            <Text style={styles.counterValue}>{item.value}</Text>
            <Text style={styles.counterLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      <Card title="Derniers changements administratifs">
        {changes?.length
          ? changes.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.action}</Text>
                <Text style={styles.rowSub}>{row.user_name || '—'} · {dateTime(row.created_at)}</Text>
              </View>
            </View>
          ))
          : <Note>Journal indisponible ou vide.</Note>}
        <Note>La situation de chaque système se lit dans Systems ; la gestion du jour reste dans « Zayrovi Workspaces ».</Note>
      </Card>
    </View>
  );
};

/* ───── SYSTEMS ───── */

const SystemsSection: React.FC = () => {
  const [openKey, setOpenKey] = useState('');
  return (
    <View>
      <Card title="Registre des systèmes — 21 enregistrés">
        <Note>Statuts honnêtes, dérivés du code réel : « Vérifié » = couvert par la suite de tests ; « Implémenté » = vivant, vérification humaine en cours ; « Planifié » = enregistré pour la gouvernance, non construit. Enregistrer un système ne signifie jamais que ses fonctions existent.</Note>
        {SYSTEMS.map((system) => (
          <View key={system.key}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setOpenKey((current) => (current === system.key ? '' : system.key))}
              style={({pressed}) => [styles.listRow, pressed && styles.pressed]}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{system.name}</Text>
                <Text style={styles.rowSub}>{system.role}</Text>
              </View>
              <Badge tone={STATUS_TONE[system.status]} label={STATUS_LABEL[system.status]} />
            </Pressable>
            {openKey === system.key ? (
              <View style={styles.detail}>
                <Text style={styles.detailText}>{system.description}</Text>
                <Kv label="Où ça s'ouvre" value={system.accessPath} />
                <Kv label="Lié à" value={system.relations.join(' · ')} />
              </View>
            ) : null}
          </View>
        ))}
      </Card>
    </View>
  );
};

/* ───── INTÉGRATIONS ───── */

const IntegrationsSection: React.FC = () => (
  <View>
    <Card title="Liens entre systèmes — contrats explicites">
      {INTEGRATIONS.map((link, index) => (
        <View key={`${link.from}-${link.to}-${index}`} style={styles.listRow}>
          <View style={{flex: 1}}>
            <Text style={styles.rowTitle}>{link.from} → {link.to}</Text>
            <Text style={styles.rowSub}>{link.contract}</Text>
          </View>
          <Badge tone={STATUS_TONE[link.status]} label={STATUS_LABEL[link.status]} />
        </View>
      ))}
      <Note>Chaque système appelle son propriétaire par un contrat approuvé — aucune base parallèle, aucune écriture directe depuis cette console.</Note>
    </Card>
  </View>
);

/* ───── PLATFORM ───── */

const PlatformSection: React.FC<{
  api: <T = any,>(path: string, options?: any) => Promise<T>;
  list: <T = any,>(path: string, options?: any) => Promise<{rows: T[]; total: number}>;
}> = ({api, list}) => {
  const [env, setEnv] = useState<any>(null);
  const [selfTest, setSelfTest] = useState<{ok: boolean | null; detail: string}>({ok: null, detail: ''});
  const [events, setEvents] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setEnv(await api<any>('/core/environment'));
    } catch (reason: any) {
      setError(reason?.message || 'Environnement indisponible.');
    }
    try {
      const detail = await api<any>('/core/environment/self-test');
      setSelfTest({ok: true, detail: String(detail?.status ?? detail?.result ?? 'ok')});
    } catch (reason: any) {
      setSelfTest({ok: false, detail: reason?.message || 'auto-test indisponible'});
    }
    try {
      const rows = await api<any[]>('/core/events?limit=500');
      setEvents(Array.isArray(rows) ? rows.length : null);
    } catch {
      setEvents(null);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const exportSnapshot = async () => {
    setError('');
    setNotice('');
    try {
      const [accounts, settings, audit, finance] = await Promise.all([
        list('/users'),
        list('/settings').catch(() => ({rows: [] as any[], total: 0})),
        list('/audit-logs?pageSize=100&page=1').catch(() => ({rows: [] as any[], total: 0})),
        api<any>(`/reports/finance?from=${new Date().toISOString().slice(0, 7)}-01&to=${new Date().toISOString().slice(0, 10)}`).catch(() => null),
      ]);
      const snapshot = {
        kind: 'zayrovi-superadmin-snapshot',
        exported_at: new Date().toISOString(),
        accounts: accounts.rows,
        settings: settings.rows.map((row: any) => ({setting_key: row.setting_key, setting_value: row.setting_value})),
        audit_recent: audit.rows.slice(0, 100).map((row: any) => ({created_at: row.created_at, action: row.action, module: row.module, user_name: row.user_name})),
        finance_current_month: finance,
      };
      await Share.share({message: JSON.stringify(snapshot, null, 2), title: 'ZAYROVI Super Admin — instantané'});
      setNotice('Instantané partagé — aucun serveur nouveau, aucun service distant.');
    } catch (reason: any) {
      setError(reason?.message || 'Export refusé.');
    }
  };

  return (
    <View>
      {error ? <ErrorBox message={error} /> : null}
      {notice ? <OkBox message={notice} /> : null}
      <Card title="Infrastructure — lecture">
        <Kv label="Auto-test du noyau" value={selfTest.ok === null ? '…' : selfTest.ok ? selfTest.detail : selfTest.detail} />
        <Kv label="Répertoire des données" value={env?.dataDirectory ? String(env.dataDirectory) : '—'} />
        <Kv label="Événements du noyau (500 derniers)" value={events === null ? '—' : events.toLocaleString('fr-FR')} />
        <Btn label="Revérifier" onPress={() => void load()} />
        <Note>Lecture seule : aucun lancement d'action d'exploitation depuis cette console.</Note>
      </Card>
      <Card title="Sauvegarde manuelle">
        <Note>Instantané JSON (comptes, réglages, 100 dernières entrées d'audit, finance du mois) partagé depuis l'appareil — aucun serveur nouveau, aucun service distant.</Note>
        <Btn label="Exporter l'instantané" tone="accent" onPress={() => void exportSnapshot()} />
        <Note>Programmes suivants (sur décision du propriétaire) : adhésions et sauvegardes planifiées — sans engagement payant sans accord exprès.</Note>
      </Card>
    </View>
  );
};

/* ───── USERS & IDENTITY ───── */

type UserRow = {id: string; email: string; name: string; role: string; active: number; totp_enabled: number; last_login_at?: string};

const ROLE_CHIPS = ['ADMIN', 'CONTENT_MANAGER', 'ORDER_MANAGER'];

const UsersSection: React.FC<{
  api: <T = any,>(path: string, options?: any) => Promise<T>;
  list: <T = any,>(path: string, options?: any) => Promise<{rows: T[]; total: number}>;
}> = ({api, list}) => {
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [selfId, setSelfId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({name: '', email: '', password: '', role: 'ADMIN'});
  const [resetFor, setResetFor] = useState('');
  const [resetPassword, setResetPassword] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setRows((await list<UserRow>('/users')).rows);
      const me = await api<{id: string}>('/auth/me');
      setSelfId(String(me?.id ?? ''));
    } catch (reason: any) {
      setError(reason?.message || 'Comptes indisponibles.');
    }
  }, [api, list]);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (id: string, action: () => Promise<unknown>, message: string) => {
    setBusy(id);
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(message);
      await load();
    } catch (reason: any) {
      setError(reason?.message || 'Action refusée.');
    } finally {
      setBusy('');
    }
  };

  const create = async () => {
    setBusy('new');
    setError('');
    setNotice('');
    try {
      await api('/users', {method: 'POST', body: form});
      setNotice(`Compte « ${form.name} » créé — il ouvre Zayrovi Workspaces.`);
      setForm({name: '', email: '', password: '', role: 'ADMIN'});
      setCreating(false);
      await load();
    } catch (reason: any) {
      setError(reason?.message || 'Création refusée.');
    } finally {
      setBusy('');
    }
  };

  return (
    <View>
      {notice ? <OkBox message={notice} /> : null}
      {error ? <ErrorBox message={error} /> : null}
      <Card title="Comptes d'exploitation">
        <Btn label="+ Nouveau compte" tone="accent" onPress={() => setCreating((current) => !current)} />
        {rows?.length
          ? rows.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.name}{row.id === selfId ? ' (vous)' : ''} · {row.role}</Text>
                <Text style={styles.rowSub}>{row.email} · {Number(row.active) === 1 ? 'Actif' : 'Désactivé'} · 2FA {Number(row.totp_enabled) === 1 ? 'oui' : '—'}</Text>
              </View>
              {row.id !== selfId ? (
                <View style={styles.actionsRow}>
                  <Btn
                    label={Number(row.active) === 1 ? 'Désactiver' : 'Activer'}
                    disabled={busy === row.id}
                    onPress={() => void run(row.id, () => api(`/users/${row.id}`, {method: 'PUT', body: {active: Number(row.active) !== 1}}), Number(row.active) === 1 ? 'Compte désactivé — sessions coupées.' : 'Compte réactivé.')}
                  />
                  {resetFor === row.id ? (
                    <View style={{gap: 6}}>
                      <TextInput
                        style={styles.input}
                        value={resetPassword}
                        onChangeText={setResetPassword}
                        placeholder="Nouveau mot de passe (12+)"
                        placeholderTextColor="rgba(255,255,255,0.5)"
                        secureTextEntry
                        autoCapitalize="none"
                      />
                      <Btn
                        label="Enregistrer"
                        tone="accent"
                        disabled={busy === row.id || resetPassword.length < 12}
                        onPress={() => void run(row.id, () => api(`/users/${row.id}`, {method: 'PUT', body: {password: resetPassword}}), 'Mot de passe réinitialisé — sessions coupées.').then(() => {
                          setResetFor('');
                          setResetPassword('');
                        })}
                      />
                      <Btn label="Annuler" onPress={() => {
                        setResetFor('');
                        setResetPassword('');
                      }} />
                    </View>
                  ) : (
                    <Btn label="Mot de passe" onPress={() => setResetFor(row.id)} />
                  )}
                  {Number(row.totp_enabled) === 1 ? (
                    <Btn label="Reset 2FA" tone="danger" disabled={busy === row.id} onPress={() => void run(row.id, () => api(`/users/${row.id}`, {method: 'PUT', body: {resetTwoFactor: true}}), '2FA réinitialisée.')} />
                  ) : null}
                </View>
              ) : null}
            </View>
          ))
          : !error ? <Note>Chargement des comptes…</Note> : null}
        {creating ? (
          <View style={styles.form}>
            <Text style={styles.formTitle}>Nouveau compte d'exploitation</Text>
            <TextInput style={styles.input} value={form.name} onChangeText={(value) => setForm({...form, name: value})} placeholder="Nom complet" placeholderTextColor="rgba(255,255,255,0.5)" autoCapitalize="words" />
            <TextInput style={styles.input} value={form.email} onChangeText={(value) => setForm({...form, email: value})} placeholder="agent@zayrovi.tn" placeholderTextColor="rgba(255,255,255,0.5)" autoCapitalize="none" keyboardType="email-address" />
            <TextInput style={styles.input} value={form.password} onChangeText={(value) => setForm({...form, password: value})} placeholder="Mot de passe (12+)" placeholderTextColor="rgba(255,255,255,0.5)" secureTextEntry autoCapitalize="none" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginTop: 8}} contentContainerStyle={{gap: 8}}>
              {ROLE_CHIPS.map((role) => (
                <Pressable key={role} onPress={() => setForm({...form, role})} style={[styles.chip, form.role === role && styles.chipActive]}>
                  <Text style={[styles.chipText, form.role === role && styles.chipTextActive]}>{role}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.roleHint}>
              {form.role === 'ADMIN'
                ? 'ADMIN ouvre Zayrovi Workspaces (EXE et APK).'
                : 'CONTENT_MANAGER / ORDER_MANAGER ouvrent la console web /admin uniquement — pas Workspaces.'}
            </Text>
            <View style={{flexDirection: 'row', gap: 8, marginTop: 10}}>
              <Btn label="Créer le compte" tone="accent" disabled={busy === 'new' || !form.name || !form.email || form.password.length < 12} onPress={() => void create()} />
              <Btn label="Annuler" onPress={() => setCreating(false)} />
            </View>
          </View>
        ) : null}
        <Note>Les comptes d'exploitation ouvrent « Zayrovi Workspaces ». Désactiver un compte ou changer son mot de passe ferme immédiatement ses sessions. Le compte propriétaire n'est ni désactivable ni rétrogradable.</Note>
      </Card>
    </View>
  );
};

/* ───── ORGANISATIONS ───── */

const OrganizationsSection: React.FC<{api: <T = any,>(path: string, options?: any) => Promise<T>}> = ({api}) => {
  const [tree, setTree] = useState<any>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setTree(await api<any>('/core/organization'));
    } catch (reason: any) {
      setError(reason?.message || 'Organisation indisponible.');
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const counters = tree ? [
    {label: 'Organisations', value: tree.organizations?.length ?? 0},
    {label: 'Branches', value: tree.branches?.length ?? 0},
    {label: 'Départements', value: tree.departments?.length ?? 0},
    {label: 'Équipes', value: tree.teams?.length ?? 0},
  ] : [];

  return (
    <View>
      {error ? <ErrorBox message={error} /> : null}
      <View style={styles.grid2}>
        {counters.map((item) => (
          <View key={item.label} style={[styles.counter, styles.grid2Child]}>
            <Text style={styles.counterValue}>{item.value.toLocaleString('fr-FR')}</Text>
            <Text style={styles.counterLabel}>{item.label}</Text>
          </View>
        ))}
      </View>
      <Card title="Organisations">
        {tree?.organizations?.length
          ? tree.organizations.map((row: any) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.name}</Text>
                <Text style={styles.rowSub}>{row.code}</Text>
              </View>
              <Badge tone={row.status === 'ACTIVE' ? 'ok' : 'off'} label={row.status} />
            </View>
          ))
          : tree ? <Note>Aucune organisation enregistrée — la création se fait dans Workspaces → Administration.</Note> : <Note>Chargement…</Note>}
      </Card>
      <Card title="Branches, départements, équipes">
        {tree?.branches?.length
          ? tree.branches.map((row: any) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.name}</Text>
                <Text style={styles.rowSub}>Branche{row.city ? ` · ${row.city}` : ''}</Text>
              </View>
              <Badge tone={row.status === 'ACTIVE' ? 'ok' : 'off'} label={row.status} />
            </View>
          ))
          : null}
        {tree?.departments?.length
          ? tree.departments.map((row: any) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.name}</Text>
                <Text style={styles.rowSub}>Département</Text>
              </View>
              <Badge tone={row.status === 'ACTIVE' ? 'ok' : 'off'} label={row.status} />
            </View>
          ))
          : null}
        {tree?.teams?.length
          ? tree.teams.map((row: any) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.name}</Text>
                <Text style={styles.rowSub}>Équipe</Text>
              </View>
              <Badge tone={row.status === 'ACTIVE' ? 'ok' : 'off'} label={row.status} />
            </View>
          ))
          : null}
        <Note>Lecture de gouvernance : la création et l'édition des unités restent dans Workspaces → Administration — pas de duplication de logique.</Note>
      </Card>
    </View>
  );
};

/* ───── ADHÉSIONS ───── */

const MembershipsSection: React.FC<{
  list: <T = any,>(path: string, options?: any) => Promise<{rows: T[]; total: number}>;
}> = ({list}) => {
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    list<UserRow>('/users').then((result) => setRows(result.rows)).catch((reason: any) => setError(reason?.message || 'Comptes indisponibles.'));
  }, [list]);

  return (
    <View>
      {error ? <ErrorBox message={error} /> : null}
      <Card title="Membres et périmètres">
        {rows?.length
          ? rows.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.name} · {row.role}</Text>
                <Text style={styles.rowSub}>{row.email}</Text>
              </View>
              <Badge tone={row.role === 'SUPER_ADMIN' ? 'accent' : 'off'} label={row.role === 'SUPER_ADMIN' ? 'Propriétaire' : 'Exploitation'} />
            </View>
          ))
          : !error ? <Note>Chargement…</Note> : null}
        <Note>Une adhésion n'ouvre jamais un système entier : les périmètres réels sont la matrice des droits (Rôles). Les adhésions payantes restent gelées sur décision du propriétaire.</Note>
      </Card>
    </View>
  );
};

/* ───── RÔLES & PERMISSIONS ───── */

const RolesSection: React.FC<{api: <T = any,>(path: string, options?: any) => Promise<T>}> = ({api}) => {
  const [matrix, setMatrix] = useState<Record<string, string[]> | null>(null);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api<Record<string, string[]>>('/core/permissions/matrix')
      .then((result) => {
        setMatrix(result);
        setSelected(Object.keys(result)[0] ?? '');
      })
      .catch((reason: any) => setError(reason?.message || 'Matrice indisponible.'));
  }, [api]);

  const roles = matrix ? Object.keys(matrix) : [];
  const permissions = matrix && selected ? matrix[selected] ?? [] : [];

  return (
    <View>
      {error ? <ErrorBox message={error} /> : null}
      <Card title="Matrice des droits — rôles centraux">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow} contentContainerStyle={{gap: 8}}>
          {roles.map((role) => (
            <Pressable key={role} onPress={() => setSelected(role)} style={[styles.chip, selected === role && styles.chipActive]}>
              <Text style={[styles.chipText, selected === role && styles.chipTextActive]}>{role}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {matrix === null && !error ? <Note>Chargement de la matrice…</Note> : null}
        {selected ? (
          <>
            <Kv label="Rôle" value={selected} />
            <Kv label="Droits accordés" value={permissions.length.toLocaleString('fr-FR')} />
            {permissions.map((permission) => (
              <View key={permission} style={styles.listRow}>
                <Text style={styles.rowSub}>{permission}</Text>
              </View>
            ))}
          </>
        ) : null}
        <Note>Source : la matrice réelle du serveur — ce qui est montré est ce qui existe, sans prétention. Une permission dans un système n'en ouvre aucun autre (directive §1.D).</Note>
      </Card>
    </View>
  );
};

/* ───── SECURITY CENTER ───── */

const SECURITY_ACTIONS = ['LOGIN_RECOVERY_CODE', 'CHANGE_PASSWORD', 'REVOKE_SESSION', 'RESET_2FA', 'GOVERNANCE_REQUEST', 'GOVERNANCE_DECIDE'];

const SecuritySection: React.FC<{
  api: <T = any,>(path: string, options?: any) => Promise<T>;
  list: <T = any,>(path: string, options?: any) => Promise<{rows: T[]; total: number}>;
}> = ({api, list}) => {
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [events, setEvents] = useState<Array<{id: string; action: string; user_name?: string; created_at: string; ip_address?: string}> | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setUsers((await list<UserRow>('/users')).rows);
    } catch (reason: any) {
      setError(reason?.message || 'Comptes indisponibles.');
    }
    try {
      const response = await fetch(SERVICE_ORIGIN + '/api/admin/audit-logs?pageSize=40&page=1&module=USERS');
      const payload = await response.json().catch(() => ({}));
      if (response.status === 200 && Array.isArray(payload?.data)) {
        setEvents(payload.data.filter((row: any) => SECURITY_ACTIONS.includes(row.action)));
      } else {
        setEvents(null);
      }
    } catch {
      setEvents(null);
    }
  }, [list]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetTwoFactor = async (row: UserRow) => {
    setBusy(row.id);
    setError('');
    setNotice('');
    try {
      await api(`/users/${row.id}`, {method: 'PUT', body: {resetTwoFactor: true}});
      setNotice(`2FA réinitialisée pour « ${row.name} ».`);
      await load();
    } catch (reason: any) {
      setError(reason?.message || 'Action refusée.');
    } finally {
      setBusy('');
    }
  };

  return (
    <View>
      {notice ? <OkBox message={notice} /> : null}
      {error ? <ErrorBox message={error} /> : null}
      <Card title="Événements de sécurité">
        <Btn label="Rafraîchir" onPress={() => void load()} />
        {events?.length
          ? events.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.action}</Text>
                <Text style={styles.rowSub}>{row.user_name || '—'} · {dateTime(row.created_at)}{row.ip_address ? ` · ${row.ip_address}` : ''}</Text>
              </View>
            </View>
          ))
          : <Note>Aucun événement de sécurité récent.</Note>}
      </Card>
      <Card title="Double authentification des comptes">
        {users?.length
          ? users.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.name} · {row.role}</Text>
                <Text style={styles.rowSub}>{row.email}</Text>
              </View>
              {Number(row.totp_enabled) === 1 ? (
                <Btn label="Réinitialiser" tone="danger" disabled={busy === row.id} onPress={() => void resetTwoFactor(row)} />
              ) : (
                <Badge tone="off" label="Non configurée" />
              )}
            </View>
          ))
          : !error ? <Note>Chargement…</Note> : null}
        <Note>Un compte avec 2FA active exige le code à sa connexion. « Réinitialiser » annule sa configuration : l'agent la refait à sa prochaine ouverture.</Note>
      </Card>
      <Card title="Politiques connues">
        <Kv label="Mots de passe" value="12 caractères minimum, hachage scrypt" />
        <Kv label="Sessions" value="HttpOnly + CSRF, révocation à distance" />
        <Kv label="Secrets et clés" value="jamais affichés dans cette interface" />
      </Card>
    </View>
  );
};

/* ───── SESSIONS ───── */

type SessionRow = {id: string; user_name: string; user_email: string; user_role: string; created_at: string; last_seen_at: string; mfa_verified: number};

const SessionsSection: React.FC<{api: <T = any,>(path: string, options?: any) => Promise<T>}> = ({api}) => {
  const [rows, setRows] = useState<SessionRow[] | null>(null);
  const [error, setError] = useState('');
  const [armed, setArmed] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setRows(await api<SessionRow[]>('/auth/sessions'));
    } catch (reason: any) {
      setError(reason?.message || 'Sessions indisponibles.');
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const revoke = async (id: string) => {
    try {
      await api(`/auth/sessions/${id}`, {method: 'DELETE'});
      setArmed('');
      await load();
    } catch (reason: any) {
      setError(reason?.message || 'Révocation refusée.');
    }
  };

  return (
    <View>
      <Card title="Sessions ouvertes">
        <Btn label="Rafraîchir" onPress={() => void load()} />
        {error ? <ErrorBox message={error} /> : null}
        {rows?.length
          ? rows.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.user_name} · {row.user_role}</Text>
                <Text style={styles.rowSub}>{row.user_email} · activité {dateTime(row.last_seen_at)}</Text>
                <View style={{flexDirection: 'row', marginTop: 4}}>
                  {Number(row.mfa_verified) === 1 ? <Badge tone="ok" label="2FA" /> : <Badge tone="off" label="2FA —" />}
                </View>
              </View>
              {armed === row.id ? (
                <Btn label="Confirmer" tone="danger" onPress={() => void revoke(row.id)} />
              ) : (
                <Btn label="Fermer" onPress={() => setArmed(row.id)} />
              )}
            </View>
          ))
          : !error ? <Note>Aucune session ouverte.</Note> : null}
        <Note>Les identifiants affichés sont des préfixes tronqués du hachage de session — jamais le cookie. La fermeture est audité (REVOKE_SESSION).</Note>
      </Card>
    </View>
  );
};

/* ───── GOVERNANCE ───── */

const GOVERNANCE_KINDS = [
  {value: 'ROLE_CHANGE', label: 'Changement de rôle'},
  {value: 'MEMBERSHIP_CHANGE', label: 'Adhésion à un système'},
  {value: 'ACCESS_REVOKE', label: 'Annulation d\u2019accès'},
  {value: 'POLICY_CHANGE', label: 'Changement de politique'},
  {value: 'INTEGRATION_APPROVAL', label: 'Approbation d\u2019intégration'},
  {value: 'ADMIN_CHANGE', label: 'Changement administratif'},
];

type GovernanceRow = {
  id: string; kind: string; subject: string; reason: string; impact: string;
  status: string; requested_by_name?: string; requested_at?: string;
  decided_by_name?: string; decided_at?: string; proof_ref?: string;
};

const GovernanceSection: React.FC<{api: <T = any,>(path: string, options?: any) => Promise<T>}> = ({api}) => {
  const [rows, setRows] = useState<GovernanceRow[] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({kind: 'ROLE_CHANGE', subject: '', reason: '', impact: ''});
  const [deciding, setDeciding] = useState('');
  const [decisionNote, setDecisionNote] = useState('');
  const [proofRef, setProofRef] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await api<any[]>('/governance/requests');
      setRows(Array.isArray(data) ? data : []);
    } catch (reason: any) {
      setError(reason?.message || 'File indisponible.');
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    setError('');
    setNotice('');
    try {
      await api('/governance/requests', {method: 'POST', body: form});
      setNotice('Demande enregistrée — elle attend la décision.');
      setForm({kind: 'ROLE_CHANGE', subject: '', reason: '', impact: ''});
      setCreating(false);
      await load();
    } catch (reason: any) {
      setError(reason?.message || 'Création refusée.');
    }
  };

  const decide = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    setError('');
    setNotice('');
    try {
      await api(`/governance/requests/${id}/decide`, {method: 'POST', body: {decision, decision_note: decisionNote, proof_ref: proofRef}});
      setNotice(decision === 'APPROVED' ? 'Approbation enregistrée avec sa preuve.' : 'Refus enregistré.');
      setDeciding('');
      setDecisionNote('');
      setProofRef('');
      await load();
    } catch (reason: any) {
      setError(reason?.message || 'Décision refusée.');
    }
  };

  return (
    <View>
      {notice ? <OkBox message={notice} /> : null}
      {error ? <ErrorBox message={error} /> : null}
      <Card title="File des opérations sensibles">
        <Btn label="+ Nouvelle demande" tone="accent" onPress={() => setCreating((current) => !current)} />
        {rows === null && !error ? <Note>Chargement de la file…</Note> : null}
        {rows?.length === 0 ? <Note>Aucune demande — la file est vide.</Note> : null}
        {rows?.length ? rows.map((row) => (
          <View key={row.id} style={styles.listRow}>
            <View style={{flex: 1}}>
              <Text style={styles.rowTitle}>{row.subject}</Text>
              <Text style={styles.rowSub}>{GOVERNANCE_KINDS.find((kind) => kind.value === row.kind)?.label ?? row.kind}</Text>
              <Text style={styles.rowSub}>Raison : {row.reason}</Text>
              {row.impact ? <Text style={styles.rowSub}>Impact : {row.impact}</Text> : null}
              <Text style={styles.rowSub}>{row.requested_by_name || '—'} · {dateTime(row.requested_at)}</Text>
              {row.decided_by_name ? (
                <Text style={styles.rowSub}>Décision {row.status} par {row.decided_by_name}{row.proof_ref ? ` · preuve ${row.proof_ref}` : ''}</Text>
              ) : null}
              <View style={{flexDirection: 'row', marginTop: 4}}>
                <Badge tone={row.status === 'PENDING' ? 'warn' : row.status === 'APPROVED' ? 'ok' : 'off'} label={row.status} />
              </View>
              {row.status === 'PENDING' ? (
                deciding === row.id ? (
                  <View style={{gap: 6, marginTop: 8}}>
                    <TextInput style={styles.input} value={decisionNote} onChangeText={setDecisionNote} placeholder="Note de décision" placeholderTextColor="rgba(255,255,255,0.5)" multiline />
                    <TextInput style={styles.input} value={proofRef} onChangeText={setProofRef} placeholder="Référence d'exécution (preuve) — exigée pour approuver" placeholderTextColor="rgba(255,255,255,0.5)" autoCapitalize="none" />
                    <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
                      <Btn label="Approuver" tone="accent" disabled={!proofRef.trim()} onPress={() => void decide(row.id, 'APPROVED')} />
                      <Btn label="Refuser" tone="danger" onPress={() => void decide(row.id, 'REJECTED')} />
                      <Btn label="Annuler" onPress={() => setDeciding('')} />
                    </View>
                  </View>
                ) : (
                  <View style={{marginTop: 8}}>
                    <Btn label="Trancher" onPress={() => {
                      setDeciding(row.id);
                      setDecisionNote('');
                      setProofRef('');
                    }} />
                  </View>
                )
              ) : null}
            </View>
          </View>
        )) : null}
        <Note>Phase 1 honnête : cette file ENREGISTRE et TRAÇE les décisions (raison + impact + preuve) ; l'exécution automatique de l'opération sous-jacente est une phase suivante — pas de duplication de la logique des consoles propriétaires.</Note>
        {creating ? (
          <View style={styles.form}>
            <Text style={styles.formTitle}>Nouvelle demande</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginTop: 6}} contentContainerStyle={{gap: 8}}>
              {GOVERNANCE_KINDS.map((kind) => (
                <Pressable key={kind.value} onPress={() => setForm({...form, kind: kind.value})} style={[styles.chip, form.kind === kind.value && styles.chipActive]}>
                  <Text style={[styles.chipText, form.kind === kind.value && styles.chipTextActive]}>{kind.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput style={styles.input} value={form.subject} onChangeText={(value) => setForm({...form, subject: value})} placeholder="Sujet — quoi, pour qui" placeholderTextColor="rgba(255,255,255,0.5)" autoCapitalize="sentences" />
            <TextInput style={styles.input} value={form.reason} onChangeText={(value) => setForm({...form, reason: value})} placeholder="Raison (10 caractères minimum)" placeholderTextColor="rgba(255,255,255,0.5)" multiline />
            <TextInput style={styles.input} value={form.impact} onChangeText={(value) => setForm({...form, impact: value})} placeholder="Impact attendu" placeholderTextColor="rgba(255,255,255,0.5)" multiline />
            <View style={{flexDirection: 'row', gap: 8, marginTop: 10}}>
              <Btn label="Enregistrer la demande" tone="accent" disabled={form.subject.length < 3 || form.reason.length < 10} onPress={() => void create()} />
              <Btn label="Annuler" onPress={() => setCreating(false)} />
            </View>
          </View>
        ) : null}
      </Card>
    </View>
  );
};

/* ───── AUDIT EXPLORER ───── */

type AuditRow = {id: string; action: string; module: string; user_name?: string; created_at: string; ip_address?: string; entity_id?: string};

const MODULE_CHIPS = ['', 'USERS', 'SETTINGS', 'ORDERS', 'CMS', 'FINANCE'];

const AuditSection: React.FC = () => {
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [module, setModule] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const response = await fetch(SERVICE_ORIGIN + `/api/admin/audit-logs?pageSize=20&page=1${module ? `&module=${module}` : ''}`);
      const payload = await response.json().catch(() => ({}));
      if (response.status === 200 && payload?.success === true) {
        setRows(Array.isArray(payload.data) ? payload.data : []);
      } else {
        setError(String(payload?.error || 'Journal indisponible.'));
      }
    } catch {
      setError('Journal indisponible.');
    }
  }, [module]);

  useEffect(() => {
    void load();
  }, [load]);

  const needle = query.trim().toLowerCase();
  const visible = rows?.filter((row) => {
    if (!needle) {
      return true;
    }
    return [row.action, row.user_name, row.module, row.ip_address, row.entity_id].some((field) => String(field ?? '').toLowerCase().includes(needle));
  });

  return (
    <View>
      <Card title="Audit Explorer">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow} contentContainerStyle={{gap: 8}}>
          {MODULE_CHIPS.map((value) => (
            <Pressable key={value || 'all'} onPress={() => setModule(value)} style={[styles.chip, module === value && styles.chipActive]}>
              <Text style={[styles.chipText, module === value && styles.chipTextActive]}>{value || 'Tous'}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <TextInput
          style={styles.inputFlat}
          value={query}
          onChangeText={setQuery}
          placeholder="Rechercher : utilisateur, action, IP…"
          placeholderTextColor="rgba(255,255,255,0.5)"
          autoCapitalize="none"
        />
        {error ? <ErrorBox message={error} /> : null}
        {visible?.length
          ? visible.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.action} · {row.module}</Text>
                <Text style={styles.rowSub}>{row.user_name || '—'} · {dateTime(row.created_at)}{row.ip_address ? ` · ${row.ip_address}` : ''}</Text>
              </View>
            </View>
          ))
          : !error ? <Note>Aucune activité pour ce filtre.</Note> : null}
        <Note>Qui a fait quoi, quand, dans quel système — recherchable et filtrable. Les valeurs avant/après complètes se lisent dans la console web/EXE.</Note>
      </Card>
    </View>
  );
};

/* ───── NOTIFICATIONS ───── */

const NotificationsSection: React.FC = () => {
  const [rows, setRows] = useState<Array<{id: string; action: string; module: string; user_name?: string; created_at: string}> | null>(null);
  const [up, setUp] = useState<boolean | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const response = await fetch(SERVICE_ORIGIN + '/api/admin/audit-logs?pageSize=80&page=1');
      const payload = await response.json().catch(() => ({}));
      if (response.status === 200 && Array.isArray(payload?.data)) {
        setRows(payload.data.filter((row: any) => SECURITY_ACTIONS.includes(row.action) || row.module === 'GOVERNANCE'));
      } else {
        setError(String(payload?.error || 'Flux indisponible.'));
      }
    } catch {
      setError('Flux indisponible.');
    }
    try {
      const response = await fetch(SERVICE_ORIGIN + '/api/ready');
      const payload = await response.json().catch(() => ({}));
      setUp(response.ok && payload?.status === 'ready');
    } catch {
      setUp(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 60_000);
    return () => clearInterval(timer);
  }, [load]);

  return (
    <View>
      <Card title="Alertes et événements sensibles">
        <View style={styles.stateRow}>
          <View style={[styles.stateDot, up === false && styles.stateDotDown]} />
          <Text style={styles.stateText}>
            {up === null ? 'Vérification…' : up ? 'Plateforme saine' : 'Plateforme indisponible'}
          </Text>
        </View>
        {error ? <ErrorBox message={error} /> : null}
        {rows?.length
          ? rows.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.action}</Text>
                <Text style={styles.rowSub}>{row.module} · {row.user_name || '—'} · {dateTime(row.created_at)}</Text>
              </View>
            </View>
          ))
          : !error ? <Note>Aucune alerte — tout est calme.</Note> : null}
        <Note>Flux dérivé du journal réel — pas d'alerte synthétique qui ne repose pas sur un événement. Actualisation automatique chaque minute.</Note>
      </Card>
    </View>
  );
};

/* ───── RÉGLAGES ───── */

const SettingsSection: React.FC<{api: <T = any,>(path: string, options?: any) => Promise<T>}> = ({api}) => {
  const [ready, setReady] = useState<ReadyPayload | null>(null);

  useEffect(() => {
    fetch(SERVICE_ORIGIN + '/api/ready')
      .then((response) => response.json().catch(() => ({})))
      .then((payload: any) => setReady(payload?.status === 'ready' ? payload : null))
      .catch(() => setReady(null));
  }, []);

  return (
    <View>
      <Card title="À propos de cette console">
        <Kv label="Périmètre" value="Gouvernance, identité, sécurité, surveillance" />
        <Kv label="Comptes qui l'ouvrent" value="le propriétaire (SUPER_ADMIN) exclusivement" />
        <Kv label="Source des données" value="le service live — aucune copie locale" />
        <Kv label="Version du service" value={ready?.version ?? '—'} />
        <Kv label="Version déployée" value={ready?.commit ? String(ready.commit).slice(0, 12) : '—'} />
        <Note>Aucun réglage serveur n'est modifié depuis cette application — la gestion du jour reste dans « Zayrovi Workspaces ». Les préférences d'affichage de la console web restent dans le navigateur.</Note>
      </Card>
    </View>
  );
};

/* ───── styles ───── */

const styles = StyleSheet.create({
  console: {flex: 1, backgroundColor: 'rgba(9,8,22,0.72)'},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    // Edge-to-edge (RN 0.88, Android 16) : sans insets.top la barre de titre
    // passe SOUS la barre système — c'était le « شريط علوي مش باين » du
    // propriétaire. Le verrouillage (App.tsx) appliquait déjà insets.top.
    paddingTop: 0,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  headerTitle: {...({} as object), color: '#fff', fontSize: 21, fontWeight: '700' as const},
  headerBrand: {color: 'rgba(255,255,255,0.62)', fontSize: 12.5, marginTop: 2},
  headerBuild: {color: 'rgba(255,255,255,0.42)', fontSize: 10, marginTop: 2},
  refresh: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  clusterChips: {
    maxHeight: 46,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    flexGrow: 0,
  },
  body: {flex: 1},
  bodyContent: {padding: 18, gap: 16, paddingBottom: 30},
  tabbar: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(18,14,40,0.97)',
    paddingTop: 10,
    paddingHorizontal: 3,
    gap: 1,
  },
  tab: {flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 4, paddingVertical: 8, borderRadius: 12},
  tabActive: {...({} as object), backgroundColor: 'rgba(75,37,219,0.34)'},
  tabLabel: {...({} as object), color: 'rgba(255,255,255,0.66)', fontSize: 11.5, fontWeight: '700' as const},
  tabLabelActive: {...({} as object), color: '#fff'},
  tabLabelLogout: {...({} as object), color: '#f5c56e', fontSize: 11.5, fontWeight: '700' as const},
  pressed: {opacity: 0.85, transform: [{scale: 0.98}]},
  disabled: {opacity: 0.45},
  card: {
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    borderRadius: 18,
    padding: 18,
    gap: 10,
  },
  cardTitle: {...({} as object), color: '#fff', fontSize: 15.5, fontWeight: '700' as const, marginBottom: 2},
  grid2: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  grid2Child: {flexBasis: '47%'},
  stateRow: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4},
  stateDot: {width: 9, height: 9, borderRadius: 5, backgroundColor: '#34d17c'},
  stateDotDown: {backgroundColor: '#f26d6d'},
  stateText: {...({} as object), color: '#fff', fontSize: 13.5, fontWeight: '600' as const},
  kv: {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6},
  kvLabel: {...({} as object), color: 'rgba(255,255,255,0.6)', fontSize: 13, flex: 1},
  kvValue: {...({} as object), color: '#fff', fontSize: 13, fontWeight: '600' as const, textAlign: 'right' as const, flex: 1.4},
  counter: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: 'rgba(75,37,219,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(75,37,219,0.42)',
    borderRadius: 16,
    padding: 14,
    gap: 3,
  },
  counterValue: {...({} as object), color: '#fff', fontSize: 24, fontWeight: '800' as const},
  counterLabel: {...({} as object), color: 'rgba(255,255,255,0.66)', fontSize: 11.5},
  kpi: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 14,
    padding: 12,
    gap: 2,
  },
  badge: {borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start'},
  badge_ok: {backgroundColor: 'rgba(52,209,124,0.18)'},
  badge_off: {backgroundColor: 'rgba(255,255,255,0.12)'},
  badge_warn: {backgroundColor: 'rgba(240,180,74,0.18)'},
  badge_accent: {backgroundColor: 'rgba(75,37,219,0.3)'},
  badgeText: {color: '#fff', fontSize: 10.5, fontWeight: '700'},
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.09)',
  },
  rowTitle: {...({} as object), color: '#fff', fontSize: 14, fontWeight: '700' as const},
  rowSub: {...({} as object), color: 'rgba(255,255,255,0.55)', fontSize: 12, marginTop: 1},
  actionsRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end', maxWidth: 150},
  btn: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    backgroundColor: 'rgba(255,255,255,0.11)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignSelf: 'flex-start',
  },
  btn_accent: {backgroundColor: '#4B25DB', borderColor: '#4B25DB'},
  btn_danger: {borderColor: 'rgba(242,109,109,0.55)'},
  btn_ghost: {},
  btnText: {...({} as object), color: '#fff', fontSize: 13, fontWeight: '700' as const},
  chipsRow: {marginBottom: 6},
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  chipActive: {backgroundColor: '#4B25DB', borderColor: '#4B25DB'},
  chipText: {color: 'rgba(255,255,255,0.78)', fontSize: 11.5, fontWeight: '600'},
  chipTextActive: {color: '#fff'},
  input: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    borderRadius: 12,
    color: '#fff',
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 6,
  },
  inputFlat: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    borderRadius: 12,
    color: '#fff',
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  detail: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
    paddingTop: 10,
    marginTop: 2,
    marginBottom: 8,
    gap: 4,
  },
  detailText: {color: 'rgba(255,255,255,0.72)', fontSize: 12.5, lineHeight: 18},
  form: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
    paddingTop: 10,
    marginTop: 8,
    gap: 4,
  },
  formTitle: {color: '#fff', fontSize: 13.5, fontWeight: '700', marginBottom: 2},
  roleHint: {color: 'rgba(255,255,255,0.6)', fontSize: 11.5, lineHeight: 16, marginTop: 6},
  errorBox: {
    backgroundColor: 'rgba(242,109,109,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(242,109,109,0.45)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  errorText: {color: '#ffc9c9', fontSize: 12.5, fontWeight: '600'},
  okBox: {
    backgroundColor: 'rgba(52,209,124,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52,209,124,0.4)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  okText: {color: '#b8f0d2', fontSize: 12.5, fontWeight: '600'},
  note: {color: 'rgba(255,255,255,0.55)', fontSize: 11.5, lineHeight: 17, marginTop: 4},
});

export default Console;

import { ZayroviHighlightsStudio } from './ZayroviHighlightsStudio';
import { ZSourcingConsolePage } from './ZSourcingConsole';
import { ZayroviNewsStudio } from './ZayroviNewsStudio';
import { TRACKING_CARRIERS, carrierTrackingUrl, trackingCarrier } from '../../../shared/shippingTracking';
import { FONT_STACK } from '../../../shared/brand.generated';
import { HERO_DESTINATION_TYPES } from '../../../shared/heroDestinations';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight, Check, RefreshCw, ExternalLink, AlertCircle, Bell, Calculator, Calendar, Camera, ChartLine, CheckCircle2, CreditCard, Eye, Gift, Globe2, Grid,
  History, Home, Image, LayoutGrid, LensBox, Link2, LogOut, Menu, MessageSquare, Package, Palette, Pencil, Percent, Plus, Search as SearchIcon,
  Settings, ShieldCheck, ShoppingBag, Sparkles, Tag, Truck, User, X,
} from '../components/QatafoIcons';
import { ADMIN_SESSION_EXPIRED_EVENT, adminApi, ApiError, loadIdentity, logout, queryString } from './api';
import { useBackOfficeSession } from './back-office/BackOfficeSession';
import { ZcPermissionGate } from './v6/tiles';
import SuperAdminConsole from '../superadmin/control/SuperAdminConsole';
import { csvFileName, downloadCsv } from './csv';
import {
  Badge, Button, CardTitle, ConfirmDialog, DataColumn, DataTable, DatePicker, Field, Filters, Form,
  ImageUploader, Modal, PageHeader, Pagination, Search, Select, StatusBadge, Toast,
} from './components';
import './admin.css';
// Modèle A « Console opérationnelle » (2026-09-22) : couche additive chargée APRÈS admin.css.
// Elle ne supprime aucune règle — elle redéfinit la densité, les filets, les rayons et le chrome
// pour que les écrans existants héritent du modèle retenu sans être réécrits un par un.
import '../styles/admin-console.css';
import '../design/admin/office-tokens.css';
import '../styles/admin-unified.css';
import '../styles/admin-login.css';
import '../styles/admin-workspace.css';
// ZADM-UIX Phase 7 (batch 1, Freeze ratifié 30/11) : la peau Management se pose PAR-DESSUS
// toutes les couches — remappe les rôles --office-* vers violet/navy approuvés, additif,
// sans toucher le mode sombre (D-P7-1 différé) ni la moindre règle existante.
import '../design/management-skin.css';
// Directive propriétaire (01/12) — « Zayrovi Workspaces » : la peau BLANC/BLEU se pose
// PAR-DESSUS la peau Management (mêmes sélecteurs, cascade ultérieure) — le violet et
// le noir laissent place au bleu Meta sur surfaces blanches.
import '../styles/workspaces-skin.css';
// Directive propriétaire (26/11) — « مفمش رفض اعتماد طبق بدون حدود » : la peau V5 se
// pose PAR-DESSUS tout (mêmes sélecteurs, cascade ultérieure) — TOUTE la console /admin
// (63 sections + écran de connexion) adopte le design v5 approuvé, couche additive :
// aucune règle, route, API, session ou logique n'est touchée.
import '../styles/admin-v5-skin.css';
import WorkspacesLockLogin from './WorkspacesLockLogin';
// Phase 3 — shell v6 G01 (bibliothèque de tuiles approuvée) ; interrupteur de session réversible.
import { V6Workspace } from './v6/V6Workspace';
import { OfficeIcon } from '../design/admin/OfficeIcon';
import { OfficeListToolbar } from '../design/admin/OfficeListToolbar';
import { OfficeViewSwitch } from '../design/admin/OfficeViewSwitch';
import { OrderVolumeChart } from './back-office/OrderVolumeChart';
import { isSecondaryOfficeScreen } from './back-office/workTabs';
import { buildOfficeWorkspaces, officeItemLabel } from './back-office/workspaces';
import { OfficeLanguageContext } from './back-office/OfficeLocale';
import { RevenueChart, OrderStatusChart } from './back-office/OverviewCharts';
import { useOfficeText } from './back-office/OfficeLocale';
import { StatusBoard } from './back-office/StatusBoard';
import { DhlTrackingCheck } from './DhlTrackingCheck';
import { FinanceWorkspace } from './FinanceWorkspace';
import { LensLabPage, AiDiscoveryPage } from './AiLabPages';
import { StoriesStudioPage } from './StoriesStudio';
import { SocialAdminPage } from './SocialAdminPage';
import { InventoryMovementsPage, InventoryStockPage, InventoryStocktakesPage } from './InventoryPage';
import { PurchasingOrdersPage, PurchasingReceiptsPage, PurchasingSuppliersPage } from './PurchasingPage';
import { AyWebsPurchaseQueuePage } from './AyWebsPurchaseQueuePage';
import { CrmActivitiesPage, CrmContactsPage, CrmDashboardPage, CrmIssuesPage, CrmPartiesPage, CrmTasksPage } from './CrmPages';
import { MagazineAgentPage } from './MagazineAgentPage';
import { HeroSlidesManagePage } from './HeroSlidesManagePage';
import { LensSectionPage } from './LensSectionPage';
import { HomeSectionsPage } from './HomeSectionsPage';
import { HomeFeaturedPage } from './HomeFeaturedPage';
import { BlackFridayStudio } from './BlackFridayStudio';
import { MagazineDraftsPanel } from './MagazineDraftsPanel';
import { PricingPage } from './AdminPricingPage';
import { PromosPage } from './AdminPromosPage';
import { InterfaceStudio } from './InterfaceStudio';
import { ArrivalIngestionPage } from './ArrivalIngestionPage';
import { ErpEmployeesPage, ErpEnvironmentPage, ErpEventsPage, ErpAuditPage, ErpOrganizationPage, ErpPermissionsPage } from './ErpCorePages';
import { CatalogueBrandsPage, CatalogueCategoriesPage, CatalogueProductsPage } from './CataloguePages';
// Organisation « 16 systèmes » (30/11) : les six écrans d'agrégation/cadre IS01/IS07/IS12/IS13/IS14/IS16.
import { ControlPage, LogisticsPage, MerchantOpsPage, AdsOpsPage, IntelligencePage, PlatformOpsPage } from './SystemsSixteen';
import { pushUrlPreservingNavigation } from '../navigation/NavigationHistory';
// P3/T2d : la feuille `interface-studio.css` a été fondue dans `admin.css` (même couche d'application).
import { BackOfficeProvider, useBackOffice } from './back-office/framework';
import { BackOfficeSession, type BackOfficeRenderContext } from './back-office/BackOfficeSession';
import { NotificationsBell } from './back-office/NotificationsBell';
import { formatMoney, formatDate, labels, nowPlus, options, ResourceForm, type FieldDefinition, type Permission, type ResourceDefinition } from './back-office/resource-ui';
import { renderCell, ResourceWorkspace } from './back-office/ResourceWorkspace';

type UserIdentity = { id: string; email: string; name: string; role: string; permissions: Permission[] };


const resources: Record<string, ResourceDefinition> = {
  arrivals: {
    title: 'Arrivages', singular: 'arrivage', description: 'Pilotez plusieurs arrivages Standard et Express depuis les dates backend.', endpoint: '/arrivals', keyField: 'name', statusField: 'status', permission: 'content:write',
    defaults: { name: '', type: 'STANDARD', departure_at: '', expected_arrival_at: nowPlus(7), ends_at: '', description: '', main_image: '', secondary_images: [], badge: '', status: 'DRAFT', published_at: '' },
    fields: [
      { key: 'name', label: 'Nom', type: 'text', required: true }, { key: 'type', label: 'Type', type: 'select', required: true, options: ['STANDARD','EXPRESS'] },
      { key: 'departure_at', label: 'Départ', type: 'date' }, { key: 'expected_arrival_at', label: 'Arrivée prévue', type: 'date', required: true }, { key: 'ends_at', label: 'Fin de visibilité', type: 'date' },
      { key: 'description', label: 'Description', type: 'textarea', full: true }, { key: 'main_image', label: 'Image principale', type: 'image', full: true },
      { key: 'secondary_images', label: 'Images secondaires (URLs)', type: 'list', full: true }, { key: 'badge', label: 'Badge', type: 'text' },
      { key: 'status', label: 'Statut', type: 'select', required: true, options: ['DRAFT','SCHEDULED','ACTIVE','COMPLETED','ARCHIVED'] }, { key: 'published_at', label: 'Publication', type: 'date' },
    ],
  },
  products: {
    title: 'Produits', singular: 'produit', description: 'Catalogue relié aux arrivages et tarifé exclusivement par le moteur backend.', endpoint: '/products', keyField: 'name', statusField: 'status', permission: 'content:write',
    defaults: { name: '', description: '', image: '', additional_images: [], brand_id: '', brand_name: '', category: '', source_url: '', source_platform: 'SHEIN', original_price: 0, currency: 'EUR', express_available: false, stock_status: 'AVAILABLE', status: 'DRAFT', arrival_ids: [] },
    fields: [
      { key: 'name', label: 'Nom', type: 'text', required: true }, { key: 'category', label: 'Catégorie', type: 'text' }, { key: 'description', label: 'Description', type: 'textarea', full: true },
      { key: 'image', label: 'Image', type: 'image', full: true }, { key: 'additional_images', label: 'Images supplémentaires (URLs)', type: 'list', full: true },
      { key: 'brand_id', label: 'ID marque', type: 'text' }, { key: 'brand_name', label: 'Nom de marque', type: 'text' }, { key: 'source_url', label: 'Lien source', type: 'text', full: true },
      { key: 'source_platform', label: 'Plateforme', type: 'select', required: true, options: ['SHEIN','AMAZON','TEMU','ALIEXPRESS','OTHER'] },
      { key: 'original_price', label: 'Prix original', type: 'number', required: true }, { key: 'currency', label: 'Devise', type: 'select', required: true, options: ['EUR','USD','GBP','JPY','TND'] },
      { key: 'express_available', label: 'Éligible Express', type: 'boolean' }, { key: 'stock_status', label: 'Stock', type: 'select', options: ['AVAILABLE','LIMITED','OUT_OF_STOCK'] },
      { key: 'status', label: 'Statut', type: 'select', options: ['DRAFT','ACTIVE','INACTIVE','ARCHIVED'] }, { key: 'arrival_ids', label: 'IDs arrivages associés', type: 'list', full: true },
    ],
  },
  promotions: {
    title: 'Promotions', singular: 'promotion', description: 'Créez, programmez et mesurez les promotions reliées aux produits et arrivages.', endpoint: '/promotions', keyField: 'name', statusField: 'status', permission: 'content:write',
    defaults: { name: '', description: '', image: '', discount_type: 'PERCENTAGE', value: 10, starts_at: new Date().toISOString(), ends_at: nowPlus(7), promo_code: '', usage_limit: '', status: 'DRAFT', arrival_ids: [], product_ids: [] },
    fields: [
      { key: 'name', label: 'Nom', type: 'text', required: true }, { key: 'promo_code', label: 'Code promo', type: 'text' }, { key: 'description', label: 'Description', type: 'textarea', full: true },
      { key: 'image', label: 'Image', type: 'image', full: true }, { key: 'discount_type', label: 'Type', type: 'select', options: ['PERCENTAGE','FIXED'] }, { key: 'value', label: 'Valeur', type: 'number', required: true },
      { key: 'starts_at', label: 'Début', type: 'date', required: true }, { key: 'ends_at', label: 'Fin', type: 'date', required: true }, { key: 'usage_limit', label: 'Limite d’utilisation', type: 'number' },
      { key: 'status', label: 'Statut', type: 'select', options: ['DRAFT','SCHEDULED','ACTIVE','EXPIRED','ARCHIVED'] }, { key: 'arrival_ids', label: 'IDs arrivages', type: 'list', full: true }, { key: 'product_ids', label: 'IDs produits', type: 'list', full: true },
    ],
  },
  news: {
    title: 'مجلتي', singular: 'محتوى مجلتي', description: 'مجلة ZAYROVI التحريرية المرتبطة بالمنتجات، مع مسودات وكيل مجلتي ومراجعة بشرية قبل النشر.', endpoint: '/news', keyField: 'title', statusField: 'status', permission: 'content:write',
    defaults: { title: '', summary: '', content: '', image: '', category: 'ZAYROVI', arrival_id: '', product_id: '', author: 'Équipe ZAYROVI', published_at: new Date().toISOString(), status: 'DRAFT' },
    fields: [
      { key: 'title', label: 'Titre', type: 'text', required: true }, { key: 'category', label: 'Catégorie', type: 'select', options: ['NEW_ARRIVAL','NEW_BRAND','PROMOTION','DELIVERY','ZAYROVI','INFORMATION','OTHER'] },
      { key: 'summary', label: 'Résumé', type: 'textarea', full: true }, { key: 'content', label: 'Contenu', type: 'textarea', required: true, full: true }, { key: 'image', label: 'Image', type: 'image', full: true },
      { key: 'arrival_id', label: 'ID arrivage', type: 'text' }, { key: 'product_id', label: 'ID produit', type: 'text' }, { key: 'author', label: 'Auteur', type: 'text' },
      { key: 'published_at', label: 'Publication', type: 'date', required: true }, { key: 'status', label: 'Statut', type: 'select', options: ['DRAFT','SCHEDULED','PUBLISHED','ARCHIVED'] },
    ],
  },
  brands: {
    title: 'Marques', singular: 'marque', description: 'Gérez les logos du bandeau noir automatique et leur ordre public.', endpoint: '/brands', keyField: 'name', statusField: 'active', permission: 'content:write',
    defaults: { name: '', logo: '', image: '', category: 'FASHION', url: '', description: '', display_order: 0, active: true },
    fields: [
      { key: 'name', label: 'Nom', type: 'text', required: true }, { key: 'category', label: 'Catégorie', type: 'select', options: ['FASHION','SPORT_LIFESTYLE','BEAUTY','TECH','HOME','OTHER'] },
      { key: 'logo', label: 'Logo', type: 'image', required: true, full: true }, { key: 'image', label: 'Image secondaire', type: 'image', full: true }, { key: 'url', label: 'Lien', type: 'text' },
      { key: 'description', label: 'Description', type: 'textarea', full: true }, { key: 'display_order', label: 'Ordre', type: 'number' }, { key: 'active', label: 'Visible', type: 'boolean' },
    ],
  },
  hero: {
    title: 'Hero Slider', singular: 'slide', description: 'Carrousel Hero de l’accueil mobile : cartes 4:5, fond adaptatif, destinations validées. Réglages globaux dans « Carrousel Hero ».', endpoint: '/hero-slides', keyField: 'title', statusField: 'active', permission: 'content:write',
    defaults: { image: '', video: '', title: '', title_ar: '', subtitle: '', subtitle_ar: '', cta: '', cta_ar: '', target_url: '', destination_type: 'CAMPAIGN', destination_value: '', bg_mode: 'auto', bg_color: '', display_order: 0, active: true, published_from: '', published_to: '' },
    fields: [
      { key: 'title', label: 'Titre (FR)', type: 'text', required: true }, { key: 'title_ar', label: 'Titre (AR)', type: 'text' },
      { key: 'subtitle', label: 'Sous-titre (FR)', type: 'text' }, { key: 'subtitle_ar', label: 'Sous-titre (AR)', type: 'text' },
      { key: 'cta', label: 'CTA (FR)', type: 'text' }, { key: 'cta_ar', label: 'CTA (AR)', type: 'text' },
      { key: 'image', label: 'Image (4:5 recommandé)', type: 'image', required: true, full: true }, { key: 'video', label: 'URL vidéo', type: 'text' },
      { key: 'destination_type', label: 'Destination', type: 'select', required: true, options: [...HERO_DESTINATION_TYPES] },
      { key: 'destination_value', label: 'Valeur (ID, mot-clé…)', type: 'text', hint: 'Requise si la destination l’exige (collection, produit, lien externe).' },
      { key: 'target_url', label: 'Lien cible (historique)', type: 'text', hint: 'Remplacé par la destination typée ci-dessus.' },
      { key: 'bg_mode', label: 'Fond de carte', type: 'select', options: ['auto', 'manual'] },
      { key: 'bg_color', label: 'Couleur manuelle', type: 'text', hint: '#RRGGBB — utilisée quand le fond est manuel.' },
      { key: 'palette', label: 'Palette extraite', type: 'text', readonly: true, hint: 'Extraite automatiquement de l’image à l’enregistrement.' },
      { key: 'display_order', label: 'Ordre', type: 'number' }, { key: 'active', label: 'Visible', type: 'boolean' },
      { key: 'published_from', label: 'Visible du', type: 'date' }, { key: 'published_to', label: 'Visible au', type: 'date' },
    ],
  },
  assistant: {
    title: 'Assistant IA', singular: 'connaissance', description: 'Source administrable des réponses commerciales critiques de l’Assistant ZAYROVI.', endpoint: '/ai-knowledge', keyField: 'question', statusField: 'active', permission: 'ai:write',
    defaults: { category: 'FAQ', question: '', answer: '', keywords: [], priority: 0, active: true },
    fields: [
      { key: 'category', label: 'Catégorie', type: 'select', options: ['FAQ','PREDEFINED_RESPONSE','DELIVERY','PAYMENT','BRAND','ARRIVAL','PROMOTION','GENERAL'] },
      { key: 'question', label: 'Question / déclencheur', type: 'text', full: true }, { key: 'answer', label: 'Réponse vérifiée', type: 'textarea', required: true, full: true },
      { key: 'keywords', label: 'Mots clés', type: 'list', full: true }, { key: 'priority', label: 'Priorité', type: 'number' }, { key: 'active', label: 'Active', type: 'boolean' },
    ],
  },
};



const queueTotal = async (path: string): Promise<number | null> => {
  try {
    const result = await adminApi<any>(path);
    if (result?.pagination?.total != null) return Number(result.pagination.total);
    const rows = Array.isArray(result?.rows) ? result.rows : Array.isArray(result?.data) ? result.data : [];
    return rows.length;
  } catch { return null; }
};

/**
 * Poste de travail (Model C) — les files d'action du jour, calculées en direct
 * depuis le backend (aucune donnée copiée côté client). Chaque carte ouvre la
 * section correspondante, pré-filtrée quand la section le supporte.
 */
const WorkbenchQueues: React.FC<{ navigate: (section: string, request?: string) => void }> = ({ navigate }) => {
  const t = useOfficeText();
  const { navigation } = useBackOffice();
  const visibleSections = useMemo(() => new Set(navigation?.groups.flatMap(group => group.items.filter(item => item.permitted).map(item => item.section))), [navigation]);
  const [queues, setQueues] = useState<Array<{ key: string; label: string; sub: string; count: number | null; section: string; request?: string; icon: React.ComponentType<{ size?: number | string }> }>>([]);
  useEffect(() => {
    let alive = true;
    (async () => {
      const [deposits, fresh, support, arrivals] = await Promise.all([
        visibleSections.has('orders') ? queueTotal('/orders?status=AWAITING_PAYMENT_VERIFICATION&pageSize=1') : null,
        visibleSections.has('orders') ? queueTotal('/orders?status=AWAITING_DEPOSIT&pageSize=1') : null,
        visibleSections.has('assistant-support') ? queueTotal('/assistant-support?status=PENDING&pageSize=1') : null,
        visibleSections.has('arrival-ingestion') ? queueTotal('/arrival-ingestion/arrivals?status=REVIEW&pageSize=1') : null,
      ]);
      if (!alive) return;
      setQueues([
        { key: 'deposits', label: 'Acomptes à vérifier', sub: 'Justificatifs reçus, en attente de votre décision', count: deposits, section: 'orders', request: 'AWAITING_PAYMENT_VERIFICATION', icon: ShieldCheck },
        { key: 'fresh', label: 'Nouvelles commandes', sub: 'Acompte en attente de paiement client', count: fresh, section: 'orders', request: 'AWAITING_DEPOSIT', icon: Package },
        { key: 'support', label: 'Questions support', sub: 'Tickets en attente de réponse', count: support, section: 'assistant-support', request: 'PENDING', icon: MessageSquare },
        { key: 'arrivals', label: 'Arrivages à valider', sub: 'Cartes CRM en révision', count: arrivals, section: 'arrival-ingestion', request: 'REVIEW', icon: Truck },
      ]);
    })();
    return () => { alive = false; };
  }, [visibleSections]);
  const allowedQueues = queues.filter(item => visibleSections.has(item.section));
  if (!allowedQueues.length) return null;
  const copy: Record<string, [string, string]> = { deposits: ['تثبّت من العربون', 'إثباتات في انتظار المراجعة'], fresh: ['طلبات جديدة', 'في انتظار العربون'], support: ['طلبات الدعم', 'في انتظار الردّ'], arrivals: ['شحنات للمراجعة', 'ملفات في انتظار المصادقة'] };
  return <section className="admin-queues">
    <CardTitle title={t('File d’action', 'المهام المستعجلة')} subtitle={t('Ouvrez une priorité pour la traiter.', 'افتح المهمة باش تعالجها.')} />
    <div className="admin-queues-grid">
      {allowedQueues.map(({ key, label, sub, count, section, request, icon: Icon }) => (
        <button key={key} type="button" className={`admin-queue-card ${count ? 'is-pending' : ''}`} onClick={() => navigate(section, request)}>
          <Icon size={18} />
          <div><span>{t(label, copy[key][0])}</span><small>{t(sub, copy[key][1])}</small></div>
          <strong title={count === null ? t('Donnée indisponible', 'العدد موش متاح') : undefined}>{count ?? '—'}</strong>
        </button>
      ))}
    </div>
  </section>;
};

/** ZWS-01 · قرار المالك المعلّق رقم 1 (منفَّذ) — مؤشرات Sourcing من السجل الحقيقي حصراً. */
const SourcingPulseCard: React.FC<{ navigate: BackOfficeRenderContext['navigate'] }> = ({ navigate }) => {
  const t = useOfficeText();
  const [pulse, setPulse] = useState<any>(null);
  useEffect(() => {
    let active = true;
    adminApi<any>('/zsourcing/operations?limit=1').then(result => { if (active) setPulse(result.data?.summary ?? null); })
      .catch(() => { if (active) setPulse(null); });
    return () => { active = false; };
  }, []);
  const canOpen = useBackOffice().navigation?.groups.some(group => group.items.some(item => item.permitted && item.section === 'zsourcing-console'));
  return (
    <section className="admin-card">
      <div className="bo-recent-header">
        <CardTitle title={t('Sourcing & Discovery', 'التوريد والاكتشاف')} subtitle={t('Registre réel des opérations (24 h)', 'السجل الحقيقي للعمليات (24 ساعة)')} />
        {canOpen && <Button variant="secondary" onClick={() => navigate('zsourcing-console')}>{t('Ouvrir la console', 'افتح الكونسول')}</Button>}
      </div>
      {pulse ? (
        <div className="office-command-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
          <article className="admin-card" style={{ padding: 12 }}><span className="bo-metric-title">{t('Opérations (24 h)', 'العمليات (24 ساعة)')}</span><strong style={{ fontSize: 22 }}>{pulse.total}</strong></article>
          <article className="admin-card" style={{ padding: 12 }}><span className="bo-metric-title">{t('Réussies', 'الناجحة')}</span><strong style={{ fontSize: 22 }}>{pulse.ok}</strong></article>
          <article className="admin-card" style={{ padding: 12 }}><span className="bo-metric-title">{t('Échecs', 'الفاشلة')}</span><strong style={{ fontSize: 22 }}>{pulse.errors}</strong></article>
          <article className="admin-card" style={{ padding: 12 }}><span className="bo-metric-title">{t('Durée moyenne', 'المدة الوسطية')}</span><strong style={{ fontSize: 22 }}>{pulse.avgDurationMs != null ? `${pulse.avgDurationMs} ms` : '—'}</strong></article>
        </div>
      ) : (
        <p className="admin-block-small">{t('Aucune opération enregistrée — le registre se remplit à chaque recherche réelle (rien n\'est inventé).', 'ما فماش عمليات مسجّلة — السجل يتعبى مع كل بحث حقيقي (ما نشدو حاجة وهمية).')}</p>
      )}
    </section>
  );
};

const DashboardPage: React.FC<{ navigate: BackOfficeRenderContext['navigate'] }> = ({ navigate }) => {
  const t = useOfficeText();
  const { navigation } = useBackOffice();
  const canOpenOrders = navigation?.groups.some(group => group.items.some(item => item.permitted && item.section === 'orders'));
  const [data, setData] = useState<any>(null);
  const [days, setDays] = useState(30);
  const [error, setError] = useState('');
  const [revision, retry] = useState(0);
  const [view, setView] = useState<'overview' | 'analysis'>('overview');
  useEffect(() => {
    let active = true;
    setError(''); setData(null);
    adminApi<any>(`/dashboard?days=${days}`).then(result => { if (active) setData(result.data); })
      .catch(reason => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, [days, revision]);
  const lang = React.useContext(OfficeLanguageContext);
  if (data?.scope === 'workspace') return <div className="bo-overview">
    <PageHeader eyebrow="ZAYROVI" title={t('Mon espace de travail', 'مساحة خدمتي')} description={t('Retrouvez les outils disponibles pour votre rôle.', 'تلقى هنا الأدوات المتاحة لدورك.')} />
    <div className="office-role-home">{buildOfficeWorkspaces(navigation?.groups ?? []).filter(group => group.key !== 'overview').map(group =>
      <section className="admin-card" key={group.key}>
        <OfficeIcon name={group.key} size="feature" /><h2>{t(group.fr, group.ar)}</h2>
        {group.items.filter(item => !isSecondaryOfficeScreen(item.section, item.canonicalOf)).slice(0, 4).map(item => <button type="button" key={item.section} onClick={() => navigate(item.section)}>{officeItemLabel(item, lang)}<ArrowUpRight size={15} /></button>)}
      </section>)}</div>
  </div>;
  const cards = data ? [
    { label: t('Valeur commandée', 'قيمة الطلبات'), value: formatMoney(data.metrics.revenue), change: data.metrics.changes.revenue, icon: CreditCard, color: 'blue' },
    { label: t('Commandes', 'الطلبات'), value: data.metrics.orders, change: data.metrics.changes.orders, icon: Package, color: 'violet' },
    { label: t('Clients actifs', 'الحرفاء النشطون'), value: data.metrics.customers, change: data.metrics.changes.customers, icon: User, color: 'green' },
    { label: t('Panier moyen', 'متوسّط قيمة السلّة'), value: formatMoney(data.metrics.averageBasket), change: data.metrics.changes.averageBasket, icon: ShoppingBag, color: 'amber' },
  ] : [];
  return <div className="bo-overview">
    <PageHeader eyebrow={t('PILOTAGE ZAYROVI', 'إدارة أعمال ZAYROVI')} title={view === 'overview' ? t('Centre de pilotage', 'مركز القيادة') : t('Analyses détaillées', 'تحليلات مفصّلة')} description={view === 'overview' ? t('Activité récente, tendances et tâches à traiter.', 'النشاط الأخير، المؤشرات والمهام اللي تستنّى.') : t('Explorez les tendances et les sources par période.', 'استعرض التوجّهات والمصادر حسب الفترة.')} action={<Select aria-label={t('Période', 'الفترة')} value={days} onChange={event => setDays(Number(event.target.value))} options={[7, 30, 90, 365].map(value => ({ value: String(value), label: value === 365 ? t('12 mois', '12 شهر') : t(`${value} jours`, `${value} يوم`) }))} />} />
    <OfficeViewSwitch label={t('Vues du tableau de bord', 'طرق عرض لوحة القيادة')} value={view} onChange={setView} options={[
      { value: 'overview', label: t('Opérations', 'العمليات'), icon: 'overview' },
      { value: 'analysis', label: t('Analyses détaillées', 'تحليلات مفصّلة'), icon: 'analytics' },
    ]} />
    {!data ? <><PageLoading error={error} />{error && <Button variant="secondary" onClick={() => retry(revision + 1)}>{t('Réessayer', 'عاود المحاولة')}</Button>}</> : <>
      <div className="admin-metrics bo-overview-metrics office-kpi-grid">{cards.map(({ label, value, change, icon: Icon, color }) => (
        <article key={label} className="admin-metric" data-color={color}>
          <div><span className="bo-metric-title"><i><Icon size={17} /></i>{label}</span><strong dir="auto">{value}</strong>
          <small title={t('Par rapport à la période précédente', 'بالمقارنة مع الفترة السابقة')}><b className={change > 0 ? 'positive' : change < 0 ? 'negative' : ''} dir="ltr">{change === null ? '—' : `${change > 0 ? '+' : ''}${change}%`}</b> {change === null ? t('Pas de base de comparaison', 'ما فماش أساس للمقارنة') : t('vs période précédente', 'مقارنة بالفترة السابقة')}</small></div>
        </article>
      ))}</div>
      {view === 'overview' ? <>
        <div className="office-command-grid">
          <OrderVolumeChart daily={data.daily} days={days} />
          <WorkbenchQueues navigate={navigate} />
          <OrderStatusChart statuses={data.statuses} />
        <section className="admin-card bo-recent-orders"><div className="bo-recent-header"><CardTitle title={t('Dernières commandes', 'آخر الطلبات')} subtitle={t('Flux opérationnel', 'متابعة العمليات')} />{canOpenOrders && <Button variant="secondary" onClick={() => navigate('orders')}>{t('Toutes les commandes', 'الطلبات الكل')}</Button>}</div>
          <DataTable rows={data.recentOrders} emptyText={t('Aucune commande récente.', 'ما فماش طلبات حديثة.')} rowActions={canOpenOrders ? [{ key: 'open', label: t('Ouvrir', 'افتح'), icon: <Eye size={16} />, onRun: (row: any) => navigate('orders', undefined, row.id) }] : undefined} columns={[
            { key: 'order_number', label: t('Référence', 'المرجع') }, { key: 'customer_name', label: t('Client', 'الحريف') },
            { key: 'status', label: t('Statut', 'الحالة'), render: (row: any) => <StatusBadge status={row.status} /> },
            { key: 'total_tnd', label: t('Total', 'المجموع'), render: (row: any) => formatMoney(row.total_tnd) },
            { key: 'created_at', label: t('Date', 'التاريخ'), render: (row: any) => formatDate(row.created_at) },
          ]} />
        </section>
        </div>
      </> : <>
        <div className="admin-dashboard-grid bo-chart-grid">
          <RevenueChart daily={data.daily} total={data.metrics.revenue} days={days} />
          <OrderStatusChart statuses={data.statuses} />
        </div>
        <div className="admin-arrival-summary"><article><span>{t('Arrivages Standard actifs', 'شحنات Standard النشطة')}</span><strong>{data.metrics.activeStandardArrivals}</strong><Calendar /></article><article><span>{t('Arrivages Express actifs', 'شحنات Express النشطة')}</span><strong>{data.metrics.activeExpressArrivals}</strong><Truck /></article></div>
        <SourcingPulseCard navigate={navigate} />
        <div className="admin-dashboard-grid bo-analytics">
        <section className="admin-card admin-card--wide"><CardTitle title={t('Plateformes sources', 'منصّات المصدر')} subtitle={t('Volume et valeur commandée', 'عدد الطلبات وقيمتها')} /><div className="admin-source-list">{data.sources.length ? data.sources.map((row: any) => <div key={row.source}><span>{row.source}</span><strong>{row.orders} {t('commandes', 'طلب')}</strong><b>{formatMoney(row.revenue)}</b></div>) : <ChartEmpty />}</div></section>
        <FunnelCard funnel={data.funnel} days={days} />
        <AyWebsOperationsCard summary={data.aywebs} days={days} />
      </div></>}
    </>}
  </div>;
};

const AyWebsOperationsCard: React.FC<{ summary: any; days: number }> = ({ summary, days }) => {
  const rate = (value: unknown) => typeof value === 'number' ? `${value} %` : '—';
  const counts = summary?.counts || {};
  const stores: Array<{ store: string; captures: number; succeeded: number; failed: number; successRate: number | null }> = Array.isArray(summary?.stores) ? summary.stores : [];
  const failures: Array<{ code: string; count: number }> = Array.isArray(summary?.failures) ? summary.failures.slice(0, 5) : [];
  const stats = [
    { label: 'Ouvertures AyWebs', value: String(counts.aywebs_open ?? 0) },
    { label: 'Captures réussies', value: String(counts.capture_succeeded ?? 0) },
    { label: 'Taux de capture', value: rate(summary?.captureSuccessRate) },
    { label: 'Capture → panier', value: rate(summary?.captureToCartRate) },
  ];
  return <section className="admin-card admin-card--wide admin-funnel">
    <CardTitle title="AyWebs · opérations" subtitle={`Capture multi-boutiques sur ${days} jours`} />
    <div className="admin-funnel-stats">{stats.map(({ label, value }) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
    {stores.length
      ? <div className="admin-source-list">{stores.map((store) => <div key={store.store}><span>{store.store}</span><strong>{store.succeeded}/{store.succeeded + store.failed} captures décidées</strong><b>{rate(store.successRate)}</b></div>)}</div>
      : <div className="admin-chart-empty">Les premières captures AyWebs apparaîtront ici.</div>}
    <div className="admin-funnel-failures">
      <span>Échecs principaux</span>
      {failures.length ? failures.map((failure) => <div key={failure.code}><em>{failure.code}</em><b>{failure.count}</b></div>) : <small>Aucun échec enregistré.</small>}
    </div>
  </section>;
};

/**
 * Le parcours d'achat, montré là où le commerçant regarde déjà ses chiffres. Deux règles
 * tenues par cette carte : un taux sans dénominateur s'affiche « — » et jamais « 0 % »
 * (aucune tentative n'est pas un échec), et les refus sont montrés AVEC leur cause — c'est
 * la cause qui rend le chiffre actionnable.
 */
const FunnelCard: React.FC<{ funnel: any; days: number }> = ({ funnel, days }) => {
  const percent = (value: unknown) => (typeof value === 'number' ? `${value} %` : '—');
  const attempted = Number(funnel?.counts?.checkout_started ?? 0);
  const refused = Number(funnel?.counts?.checkout_failed ?? 0);
  const failures: Array<{ code: string; count: number }> = Array.isArray(funnel?.failures) ? funnel.failures.slice(0, 4) : [];
  const stats = [
    { label: 'Visiteurs au panier', value: String(funnel?.visitors?.carts ?? 0) },
    { label: 'Visiteurs en caisse', value: String(funnel?.visitors?.checkouts ?? 0) },
    { label: 'Paniers → caisse', value: percent(funnel?.cartToCheckoutRate) },
    { label: 'Caisse → commande', value: percent(funnel?.conversionRate) },
  ];
  return <section className="admin-card admin-card--wide admin-funnel">
    <CardTitle title="Parcours d’achat" subtitle={`Entonnoir mesuré sur ${days} jours`} />
    {attempted === 0
      ? <div className="admin-chart-empty">Aucune entrée en caisse sur la période. Un taux vide reste vide : il n’y avait rien à mesurer.</div>
      : <>
          <div className="admin-funnel-stats">{stats.map(({ label, value }) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
          <div className="admin-funnel-failures">
            <span>Refus en caisse : {refused}</span>
            {failures.length
              ? failures.map((row) => <div key={row.code}><em>{row.code}</em><b>{row.count}</b></div>)
              : <small>Aucun refus sur la période.</small>}
          </div>
        </>}
  </section>;
};

const PageLoading: React.FC<{ error?: string }> = ({ error }) => <div className="admin-page-loading">{error ? <><AlertCircle /><strong>{error}</strong></> : <><span /><p>Chargement des données…</p></>}</div>;
const ChartEmpty = () => <div className="admin-chart-empty">Les premières données apparaîtront ici.</div>;
// `PageHeader` vient de ./components : un seul en-tête pour tout le back office (P2.2).


const ContentPage: React.FC<{ resource: string; canWrite: boolean }> = ({ resource, canWrite }) => {
  // P2.0 — les actions de cette page sont d'abord décidées par la matrice centrale
  // (`module:action:resource:scope`, rendue par `GET /back-office/resources/:key`). Tant que le
  // framework n'a pas répondu — ou qu'il ne grise rien (`null`) — on garde la règle legacy de
  // l'écran : aucune page ne se retrouve bloquée par un méta-endpoint.
  const { capabilitiesFor, loadCapabilities, descriptorFor } = useBackOffice();
  const capability = capabilitiesFor(resource);
  // Le descripteur du framework pilote ce qui peut l'être sans changer l'écran : colonnes
  // triables (validées côté serveur) et libellés. Sans lui, l'écran rend exactement comme avant.
  const descriptor = descriptorFor(resource);
  useEffect(() => { void loadCapabilities(resource); }, [resource]);
  const writable = capability?.edit ?? canWrite;
  const creatable = capability?.create ?? canWrite;
  const definition = resources[resource]; const [rows, setRows] = useState<any[]>([]); const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState(''); const [status, setStatus] = useState(''); const [loading, setLoading] = useState(true); const [modal, setModal] = useState(false);
  const [sort, setSort] = useState<{ key: string; direction: 'asc' | 'desc' } | undefined>(undefined);
  const [isBoard, setBoard] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<any>(null); const [form, setForm] = useState<Record<string, any>>({ ...definition.defaults }); const [busy, setBusy] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<any>(null); const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);
  const load = useCallback(async (page = pagination.page) => {
    setLoading(true); setLoadError('');
    try {
      // `sort`/`direction` sont validés côté serveur contre `config.sortable` : aucun nom de
      // colonne inventé n'atteint le SQL. Sans descripteur, la liste garde son ordre habituel.
      const query: Record<string, any> = { page, pageSize: 20, search, status };
      if (sort) { query.sort = sort.key; query.direction = sort.direction; }
      const result = await adminApi<any>(`${definition.endpoint}?${queryString(query)}`);
      setRows(result.data); setPagination(result.pagination);
    }
    catch (reason: any) { setLoadError(reason.message || 'Liste indisponible.'); setToast({ message: reason.message, tone: 'error' }); }
    finally { setLoading(false); }
  }, [definition.endpoint, pagination.page, search, status, sort]);
  const toggleSort = (key: string) => setSort((current) => (current?.key === key ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' } : { key, direction: 'asc' }));
  useEffect(() => { const timer = window.setTimeout(() => load(1), 250); return () => clearTimeout(timer); }, [resource, search, status, sort]);
  const openCreate = () => { setEditing(null); setForm({ ...definition.defaults }); setModal(true); };
  const openEdit = (row: any) => { setEditing(row); setForm({ ...definition.defaults, ...row }); setModal(true); };
  const save = async () => {
    setBusy(true);
    try {
      const endpoint = editing ? `${definition.endpoint}/${editing.id}` : definition.endpoint;
      await adminApi(endpoint, { method: editing ? 'PUT' : 'POST', body: JSON.stringify(form) });
      setModal(false); setToast({ message: `${definition.singular[0].toUpperCase()}${definition.singular.slice(1)} enregistré${definition.singular.endsWith('e') ? 'e' : ''}.`, tone: 'success' }); await load();
    } catch (reason: any) { setToast({ message: reason.message, tone: 'error' }); } finally { setBusy(false); }
  };
  const archive = async () => {
    if (!archiveTarget) return; setBusy(true);
    try { await adminApi(`${definition.endpoint}/${archiveTarget.id}`, { method: 'DELETE' }); setArchiveTarget(null); setToast({ message: 'Élément archivé sans supprimer ses références historiques.', tone: 'success' }); await load(); }
    catch (reason: any) { setToast({ message: reason.message, tone: 'error' }); } finally { setBusy(false); }
  };
  const displayStatus = (row: any) => definition.statusField === 'active' ? (row.active ? 'ACTIVE' : 'INACTIVE') : row[definition.statusField || 'status'];
  const sortableOf = (key: string) => Boolean(descriptor?.columns.find((column) => column.key === key && column.sortable));
  const columns: DataColumn<any>[] = [
    { key: definition.keyField, label: definition.keyField === 'name' ? 'Nom' : definition.keyField === 'question' ? 'Question' : definition.keyField === 'text' ? 'Message' : 'Titre', render: (row) => renderCell('entity', { ...row, [definition.keyField]: row[definition.keyField] || (resource === 'assistant' ? row.answer.slice(0, 60) : '') }, definition.keyField) },
    { key: 'status', label: 'Statut', render: (row) => <StatusBadge status={displayStatus(row)} /> },
    { key: 'updated_at', label: 'Dernière modification', render: (row) => formatDate(row.updated_at, true) },
    { key: 'actions', label: '', render: (row) => writable && <div className="admin-row-actions"><button type="button" onClick={(event) => { event.stopPropagation(); openEdit(row); }} aria-label="Modifier"><Pencil size={17} /></button><button type="button" onClick={(event) => { event.stopPropagation(); setArchiveTarget(row); }} aria-label="Archiver"><X size={17} /></button></div> },
  ];
  const statusOptions = definition.fields.find((field) => field.key === 'status')?.options || [];
  return <>
    <PageHeader title={definition.title} description={definition.description} action={creatable ? <Button onClick={openCreate}><Plus size={18} />Nouveau</Button> : undefined} />
    {resource === 'news' && <OfficeViewSwitch label="Vues de publication" value={isBoard ? 'board' : 'table'} onChange={view => setBoard(view === 'board')} options={[
      { value: 'table', label: 'Tableau', icon: 'table' }, { value: 'board', label: 'Kanban de publication', icon: 'kanban' },
    ]} />}
    <section className="admin-list-card"><div className="admin-list-toolbar"><Search value={search} onChange={setSearch} /><Filters>{statusOptions.length > 0 && <Select value={status} onChange={(e) => setStatus(e.target.value)} options={[{ value: '', label: 'Tous les statuts' }, ...options(statusOptions)]} />}</Filters></div>
      {resource === 'news' && isBoard ? <div className="bo-editorial-board"><StatusBoard rows={rows} loading={loading} error={loadError} onRetry={() => void load()} paged
        lanes={options(statusOptions)} statusOf={row => String(displayStatus(row))} rowKey={row => String(row.id)} renderCard={row => <>
          <strong>{row[definition.keyField]}</strong><p>{formatDate(row.updated_at, true)}</p>
          {writable && <Button variant="secondary" onClick={() => openEdit(row)}><Pencil size={14} /> Modifier</Button>}
        </>} /></div> : <DataTable columns={columns.map((column) => ({ ...column, sortable: sortableOf(column.key) }))} rows={rows} loading={loading}
        error={loadError || undefined} onRetry={() => void load()} onSortChange={toggleSort} sort={sort}
        emptyText={`Aucun ${definition.singular} pour le moment.`} onRowClick={writable ? openEdit : undefined} />}
      <Pagination {...pagination} onChange={(page) => load(page)} />
    </section>
    <Modal open={modal} title={`${editing ? 'Modifier' : 'Créer'} ${definition.singular}`} onClose={() => setModal(false)} wide><ResourceForm definition={definition} value={form} onChange={setForm} onSubmit={save} busy={busy} /></Modal>
    <ConfirmDialog open={Boolean(archiveTarget)} title={`Archiver ${definition.singular}`} message="L’élément ne sera plus public mais ses références historiques seront préservées." confirmLabel="Archiver" busy={busy} onConfirm={archive} onCancel={() => setArchiveTarget(null)} />
    {toast && <Toast message={toast.message} tone={toast.tone} />}
  </>;
};

const MagazinePage: React.FC<{
  canWrite: boolean;
  pendingDraftId?: string;
  onPendingHandled: () => void;
}> = ({ canWrite, pendingDraftId, onPendingHandled }) => {
  const [cmsRevision, setCmsRevision] = useState(0);
  return <>
    <ContentPage key={`magazine-cms-${cmsRevision}`} resource="news" canWrite={canWrite} />
    <MagazineDraftsPanel
      canWrite={canWrite}
      pendingDraftId={pendingDraftId}
      onPendingHandled={onPendingHandled}
      onCmsChanged={() => setCmsRevision((value) => value + 1)}
    />
  </>;
};

/**
 * Model C — ligne de KPIs cliquables au-dessus du tableau des commandes :
 * chaque carte applève/retire le filtre de statut correspondant (les valeurs
 * viennent du backend via /orders, jamais d'une copie côté client).
 */
const OrderKpis: React.FC<{ active: string; onSelect: (status: string) => void }> = ({ active, onSelect }) => {
  /* P2 لمسة #1 (05/12): العدادات تتكلم لغة المكتب — سبب تشغيلي مسجل من لقطة الإنتاج
     (عدادات فرنسية داخل شل عربي). أزواج [fr, ar] تُرسم بt() وقت العرض. */
  const t = useOfficeText();
  const [kpis, setKpis] = useState<Array<{ status: string; fr: string; ar: string; count: number | null }>>([]);
  useEffect(() => {
    let alive = true;
    (async () => {
      const fetchCount = async (statusValue: string) => queueTotal(`/orders?${statusValue ? `status=${statusValue}&` : ''}pageSize=1`);
      const [total, awaitingDeposit, verification, delivered, cancelled] = await Promise.all([
        fetchCount(''), fetchCount('AWAITING_DEPOSIT'), fetchCount('AWAITING_PAYMENT_VERIFICATION'),
        fetchCount('DELIVERED'), fetchCount('CANCELLED'),
      ]);
      if (!alive) return;
      setKpis([
        { status: '', fr: 'Toutes', ar: 'الكل', count: total },
        { status: 'AWAITING_DEPOSIT', fr: 'Acompte en attente', ar: 'عربون منتظر', count: awaitingDeposit },
        { status: 'AWAITING_PAYMENT_VERIFICATION', fr: 'À vérifier', ar: 'للتحقق', count: verification },
        { status: 'DELIVERED', fr: 'Livrées', ar: 'مُسلّمة', count: delivered },
        { status: 'CANCELLED', fr: 'Annulées', ar: 'ملغاة', count: cancelled },
      ]);
    })();
    return () => { alive = false; };
  }, []);
  if (!kpis.length) return null;
  return <div className="admin-order-kpis">
    {kpis.map(({ status: value, fr, ar, count }) => (
      <button key={value || 'all'} type="button" className={`admin-order-kpi ${active === value ? 'is-active' : ''}`} onClick={() => onSelect(value)}>
        <span>{t(fr, ar)}</span><strong>{count ?? '—'}</strong>
      </button>
    ))}
  </div>;
};

/* P2 لمسة #1: خط سير الطلب بلغة المكتب — أزواج [fr, ar] تُرسم وقت العرض. */
const PIPELINE_STEPS: Array<{ status: string; fr: string; ar: string }> = [
  { status: 'CREATED', fr: 'Créée', ar: 'منشأ' },
  { status: 'AWAITING_DEPOSIT', fr: 'Acompte attendu', ar: 'انتظار العربون' },
  { status: 'AWAITING_PAYMENT_VERIFICATION', fr: 'Vérification', ar: 'التحقق' },
  { status: 'CONFIRMED', fr: 'Confirmée', ar: 'مؤكد' },
  { status: 'PREPARING', fr: 'Préparation', ar: 'تحضير' },
  { status: 'SHIPPED', fr: 'Expédiée', ar: 'مُشحن' },
  { status: 'IN_TRANSIT', fr: 'En transit', ar: 'في الطريق' },
  { status: 'OUT_FOR_DELIVERY', fr: 'En livraison', ar: 'في التوصيل' },
  { status: 'DELIVERED', fr: 'Livrée', ar: 'مُسلّم' },
];

/** Pipeline visuel de la commande (Model C) — étape courante + étapes passées. */
const OrderPipeline: React.FC<{ status: string }> = ({ status }) => {
  const t = useOfficeText();
  if (status === 'CANCELLED') {
    return <div className="admin-pipeline admin-pipeline--cancelled"><AlertCircle size={16} /><span>{t('Commande annulée — le pipeline normal ne s’applique plus.', 'الطلب ملغى — خط السير العادي ما ينطبقش بعد الآن.')}</span></div>;
  }
  const currentIndex = PIPELINE_STEPS.findIndex((step) => step.status === status);
  if (currentIndex === -1) return null;
  return <ol className="admin-pipeline">
    {PIPELINE_STEPS.map((step, index) => (
      <li key={step.status} className={index < currentIndex ? 'is-done' : index === currentIndex ? 'is-current' : ''} title={step.status}>
        <i /><span>{t(step.fr, step.ar)}</span>
      </li>
    ))}
  </ol>;
};

const OrdersPage: React.FC<{ canWrite: boolean; canPay: boolean; initialStatus?: string; focusedId?: string }> = ({ canWrite, canPay, initialStatus, focusedId }) => {
  const [rows, setRows] = useState<any[]>([]); const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 }); const [search, setSearch] = useState(''); const [status, setStatus] = useState(initialStatus || ''); const [paymentStatus, setPaymentStatus] = useState('');
  const t = useOfficeText();
  const [ordersView, setOrdersView] = useState<'orders' | 'invoices'>('orders');
  const [days, setDays] = useState('');
  const sequence = useRef(0);
  const [loading, setLoading] = useState(true); const [selected, setSelected] = useState<any>(null); const [detailLoading, setDetailLoading] = useState(false); const [toast, setToast] = useState<any>(null); const [busy, setBusy] = useState(false);
  const [deliveryDraft,setDeliveryDraft]=useState({status:'PENDING',carrier:'',tracking_number:'',tracking_url:''});
  const load = useCallback(async (page = 1) => {
    const ticket = ++sequence.current;
    setLoading(true);
    try {
      const result = await adminApi<any>(`/orders?${queryString({ page, pageSize: 20, search, status, payment_status: paymentStatus, days, invoice: ordersView === 'invoices' ? 'issued' : '' })}`);
      if (ticket === sequence.current) { setRows(result.data); setPagination(result.pagination); }
    } catch (e: any) {
      if (ticket === sequence.current) { setRows([]); setToast({ message: e.message, tone: 'error' }); }
    } finally { if (ticket === sequence.current) setLoading(false); }
  }, [search, status, paymentStatus, days, ordersView]);
  useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(() => void load(), 250);
    return () => { ++sequence.current; window.clearTimeout(timer); };
  }, [load]);
  useEffect(() => { setStatus(initialStatus || ''); if (initialStatus) setOrdersView('orders'); }, [initialStatus]);
  const open = async (row: any) => { setSelected(row); setDetailLoading(true); try { const detail=(await adminApi<any>(`/orders/${row.id}`)).data; setSelected(detail); setDeliveryDraft({status:detail.delivery?.status||'PENDING',carrier:detail.delivery?.carrier||'',tracking_number:detail.delivery?.tracking_number||'',tracking_url:detail.delivery?.tracking_url||''}); } catch (e: any) { setToast({message:e.message,tone:'error'}); } finally { setDetailLoading(false); } };
  // Notification « Nouvelle commande » (12/11) : `?focus=<id>` ouvre la fiche de la commande.
  const focusedOnce = useRef('');
  useEffect(() => { if (focusedId && focusedOnce.current !== focusedId) { focusedOnce.current = focusedId; void open({ id: focusedId }); } }, [focusedId]);
  const changeStatus = async (next: string) => { if (!selected) return; setBusy(true); try { await adminApi(`/orders/${selected.id}/status`, { method:'PUT', body:JSON.stringify({status:next}) }); await open(selected); await load(pagination.page); setToast({message:'Statut de commande mis à jour.',tone:'success'}); } catch(e:any){setToast({message:e.message,tone:'error'});} finally{setBusy(false);} };
  const changePayment = async (next: string) => { if (!selected) return; setBusy(true); try { await adminApi(`/orders/${selected.id}/payment`, {method:'PUT',body:JSON.stringify({status:next})}); await open(selected); await load(pagination.page); setToast({message:'Paiement mis à jour.',tone:'success'}); }catch(e:any){setToast({message:e.message,tone:'error'});}finally{setBusy(false);} };
  const [reviewNote, setReviewNote] = useState('');
  /**
   * Remboursement = DÉCLARATION d'opérateur, jamais une simulation de
   * passerelle. Le brouillon reste local ; le serveur plafonne au réellement
   * encaissé et refuse au-delà.
   */
  const [refundDraft, setRefundDraft] = useState({ amount:'', method:'BANK_TRANSFER', reference:'', reason:'' });
  const recordRefund = async () => {
    if (!selected || busy) return;
    setBusy(true);
    try {
      await adminApi(`/orders/${selected.id}/refunds`, { method:'POST', body: JSON.stringify({
        amountTnd: Number(refundDraft.amount), method: refundDraft.method,
        reference: refundDraft.reference, reason: refundDraft.reason,
      }) });
      await open(selected); await load(pagination.page);
      setRefundDraft({ amount:'', method:'BANK_TRANSFER', reference:'', reason:'' });
      setToast({ message:'Remboursement enregistré.', tone:'success' });
    } catch(e:any) { setToast({message:e.message,tone:'error'}); } finally { setBusy(false); }
  };
  const reviewDeposit = async (decision: 'approve' | 'reject') => { if (!selected || busy) return; setBusy(true); try { await adminApi<any>(`/orders/${selected.id}/deposit/review`, { method:'POST', body: JSON.stringify({ decision, note: reviewNote }) }); await open(selected); await load(pagination.page); setReviewNote(''); setToast({ message: decision === 'approve' ? 'Justificatif validé — paiement et commande confirmés.' : 'Justificatif refusé — le client peut le renvoyer.', tone:'success'}); } catch(e:any){setToast({message:e.message,tone:'error'});} finally{setBusy(false);} };
  const updateDelivery=async()=>{if(!selected||busy)return;setBusy(true);try{await adminApi(`/orders/${selected.id}/delivery`,{method:'PUT',body:JSON.stringify(trackingCarrier(deliveryDraft.carrier) ? { status: deliveryDraft.status, carrier: deliveryDraft.carrier, tracking_number: deliveryDraft.tracking_number } : deliveryDraft)});await open(selected);await load(pagination.page);setToast({message:'Livraison et suivi synchronisés.',tone:'success'});}catch(e:any){setToast({message:e.message,tone:'error'});}finally{setBusy(false);}};
  const issueInvoice=async()=>{if(!selected||busy)return;setBusy(true);try{const r=await adminApi<any>(`/orders/${selected.id}/invoice/issue`,{method:'POST'});await open(selected);await load(pagination.page);setToast({message:`Facture ${r.data?.invoiceNumber} émise.`,tone:'success'});}catch(e:any){setToast({message:e.message,tone:'error'});}finally{setBusy(false);}};
  return <>
    <PageHeader title={t('Commandes & factures', 'الطلبات والفواتير')} description={t('Suivez les commandes, les paiements et les factures émises.', 'تابع الطلبات والدفوعات والفواتير الصادرة.')} action={ordersView === 'orders' && <a className="admin-button admin-button--secondary" href="/api/admin/reports/orders.csv" target="_blank" rel="noopener noreferrer">{t('Exporter les commandes (CSV)', 'صدّر الطلبات (CSV)')}</a>} />
    <OfficeViewSwitch label={t('Vues des commandes', 'طرق عرض الطلبات')} value={ordersView} onChange={view => { setOrdersView(view); if (view === 'invoices') { setStatus(''); setPaymentStatus(''); } }} options={[
      { value: 'orders', label: t('Commandes', 'الطلبات'), icon: 'table' }, { value: 'invoices', label: t('Factures émises', 'الفواتير الصادرة'), icon: 'pdf' },
    ]} />
    {ordersView === 'orders' && <OrderKpis active={status} onSelect={setStatus} />}
    <section className="admin-list-card"><OfficeListToolbar label={t('Filtrer la liste', 'فلترة القائمة')} trailing={Boolean(search || status || paymentStatus || days) && <Button variant="ghost" onClick={() => { setSearch(''); setStatus(''); setPaymentStatus(''); setDays(''); }}>{t('Réinitialiser', 'صفّر الفلاتر')}</Button>}><Search value={search} onChange={setSearch} placeholder={t('Référence, facture, client ou téléphone…', 'ابحث بالمرجع أو الفاتورة أو الهاتف…')}/><Select value={status} onChange={(e)=>setStatus(e.target.value)} options={[{value:'',label:t('Tous les statuts','كل الحالات')},...options(['CREATED','AWAITING_DEPOSIT','AWAITING_PAYMENT_VERIFICATION','CONFIRMED','PREPARING','SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED','CANCELLED'])]} /><Select value={paymentStatus} onChange={(e)=>setPaymentStatus(e.target.value)} options={[{value:'',label:t('Tous les paiements','كل الدفعات')},...options(['PENDING','PENDING_VERIFICATION','PAID','PARTIALLY_PAID','FAILED','REJECTED','REFUNDED'])]} /><Select value={days} onChange={event => setDays(event.target.value)} options={[{value:'',label:t('Toutes les dates', 'كل التواريخ')}, ...['7','30','90'].map(value => ({ value, label: t(`${value} derniers jours`, `آخر ${value} يوم`) }))]} /></OfficeListToolbar>
      <DataTable rows={rows} loading={loading} onRowClick={open} emptyText={ordersView === 'invoices' ? t('Aucune facture émise pour ces filtres.', 'ما فماش فواتير صادرة بالفلاتر هاذم.') : undefined} rowActions={[
        { key: 'open', label: t('Voir la commande', 'شوف الطلب'), icon: <OfficeIcon name="view" />, hideLabel: true, onRun: open },
        ...(ordersView === 'invoices' ? [{ key: 'pdf', label: t('PDF de la facture', 'فاتورة PDF'), icon: <OfficeIcon name="pdf" />, hideLabel: true, show: (row: any) => Boolean(row.invoice_pdf_ready), onRun: (row: any) => window.open(`/api/admin/orders/${encodeURIComponent(row.id)}/invoice`, '_blank', 'noopener,noreferrer') }] : []),
      ]} columns={[
        ...(ordersView === 'invoices' ? [{ key: 'invoice_number', label: t('N° de facture', 'رقم الفاتورة') }, { key: 'invoice_issued_at', label: t('Émise le', 'تاريخ الإصدار'), render: (row: any) => formatDate(row.invoice_issued_at) }] : []),
        {key:'order_number',label:t('Commande','الطلب'),render:(row)=><div><strong>{row.order_number}</strong><small className="admin-block-small">{formatDate(row.created_at,true)}</small></div>},
        {key:'customer_name',label:t('Client','العميل'),render:(row)=><div><strong>{row.customer_name}</strong><small className="admin-block-small">{row.customer_phone}</small></div>},
        {key:'source',label:t('Source','المصدر')}, {key:'status',label:t('Statut','الحالة'),render:(row)=><StatusBadge status={row.status}/>}, {key:'payment_status',label:t('Paiement','الدفع'),render:(row)=><StatusBadge status={row.payment_status}/>},
        {key:'deposit_status',label:t('Acompte','العربون'),render:(row)=><div><StatusBadge status={row.deposit_status||'NONE'}/><small className="admin-block-small">{row.deposit_amount_tnd?formatMoney(row.deposit_amount_tnd):''}</small></div>},
        {key:'total_tnd',label:t('Total','الإجمالي'),render:(row)=><strong>{formatMoney(row.total_tnd)}</strong>},
      ]}/><Pagination {...pagination} onChange={load}/></section>
    <Modal open={Boolean(selected)} title={selected?.order_number || t('Commande','الطلب')} onClose={()=>setSelected(null)} wide>{detailLoading ? <PageLoading/> : selected && <div className="admin-order-detail">
      <OrderPipeline status={selected.status} />
      <div className="admin-order-summary"><article><span>{t('Client','العميل')}</span><strong>{selected.customer_name}</strong><small>{selected.phone}</small></article><article><span>{t('Total','الإجمالي')}</span><strong>{formatMoney(selected.total_tnd)}</strong><small>{selected.payment_method}</small></article><article><span>{t('Livraison','التوصيل')}</span><strong>{selected.governorate}</strong><small>{selected.address}</small></article></div>
      <section className="admin-list-card" style={{marginBottom:16}}>
        <h3>{t('Snapshot CIF figé (millimes)','لقطة CIF المجمّدة (مليمات)')}</h3>
        <div className="admin-order-summary">
          <article><span>{t('Sous-total converti','المجموع المحوَّل')}</span><strong>{formatMoney(selected.subtotal_tnd)}</strong><small>{t('Règles v','قواعد v')}{selected.pricing_snapshot?.version ?? '—'}</small></article>
          <article><span>{t('Douane','الجمارك')}</span><strong>{formatMoney(selected.customs_tnd)}</strong><small>{t('Droit + TVA + redevance','رسم + TVA + إتاوة')}</small></article>
          <article><span>{t('Fret & local','الشحن الدولي والمحلي')}</span><strong>{formatMoney(selected.shipping_tnd)}</strong><small>{t('International + livraison locale','دولي + توصيل محلي')}</small></article>
          <article><span>{t('Commission','العمولة')}</span><strong>{formatMoney(selected.service_tnd)}</strong><small>{t('Express','سريع')} {formatMoney(selected.express_tnd)}</small></article>
          <article><span>{t('Total figé','الإجمالي المجمّد')}</span><strong>{formatMoney(selected.total_tnd)}</strong><small>{t('Inchangé après confirmation','لا يتغير بعد التأكيد')}</small></article>
          <article><span>{t('Acompte figé','العربون المجمّد')}</span><strong>{formatMoney(selected.deposit_amount_tnd)}</strong><small>{Number(selected.deposit_percent||20)}% · {selected.tracking_code?t(`Suivi : ${selected.tracking_code}`,`التتبع: ${selected.tracking_code}`):t('Suivi après expédition réelle','التتبع بعد الشحن الفعلي')}</small></article>
        </div>
      </section>
      <div className="admin-order-controls"><Field label={t('Statut commande','حالة الطلب')}><Select disabled={!canWrite||busy} value={selected.status} onChange={(e)=>changeStatus(e.target.value)} options={options(['CREATED','AWAITING_DEPOSIT','AWAITING_PAYMENT_VERIFICATION','CONFIRMED','PREPARING','SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED','CANCELLED'])}/></Field><Field label={t('Paiement (lecture seule)','الدفع (قراءة فقط)')}><div style={{paddingTop:10}}><StatusBadge status={selected.payment_status}/></div></Field></div>

      {selected.deposit_status && selected.deposit_status!=='NONE' && <section className="admin-list-card" style={{marginBottom:16}}>
        <h3>{t('Acompte de confirmation','عربون التأكيد')} ({Number(selected.deposit_percent||20)}%)</h3>
        <div className="admin-order-summary">
          <article><span>{t('Montant de l’acompte','مبلغ العربون')}</span><strong>{formatMoney(selected.deposit_amount_tnd)}</strong><small>{selected.payment_method}</small></article>
          <article><span>{t('Statut','الحالة')}</span><strong><StatusBadge status={selected.deposit_status}/></strong><small>{selected.deposit_paid_at?t(`Confirmé le ${formatDate(selected.deposit_paid_at,true)}`,`مؤكد في ${formatDate(selected.deposit_paid_at,true)}`):selected.deposit_submitted_at?t(`Reçu le ${formatDate(selected.deposit_submitted_at,true)}`,`استُلم في ${formatDate(selected.deposit_submitted_at,true)}`):t('En attente du client','في انتظار الزبون')}</small></article>
          <article><span>{t('Solde à la livraison','الباقي عند التسليم')}</span><strong>{formatMoney(Math.max(0,Number(selected.total_tnd)-Number(selected.deposit_amount_tnd||0)))}</strong><small>{selected.tracking_code?t(`Suivi : ${selected.tracking_code}`,`التتبع: ${selected.tracking_code}`):''}</small></article>
        </div>
        {selected.deposit_review_note&&<p className="admin-block-small" style={{margin:'8px 0'}}>{t(`Dernière décision : ${selected.deposit_review_note}`,`آخر قرار: ${selected.deposit_review_note}`)}</p>}
        {(selected.proofs||[]).length
          ?<div style={{display:'grid',gap:8,marginTop:10}}>{selected.proofs.map((proof:any)=><div key={proof.id} style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}><StatusBadge status={proof.status}/><a className="admin-button admin-button--secondary" href={`/api/admin/payment-proofs/${proof.id}/file`} target="_blank" rel="noreferrer"><Eye size={14}/>{t('Voir','شوف')} {proof.original_name}</a><small className="admin-block-small">{t(`Réf. transfert : ${proof.transfer_reference} · ${formatDate(proof.submitted_at,true)}`,`مرجع التحويل: ${proof.transfer_reference} · ${formatDate(proof.submitted_at,true)}`)}</small>{proof.rejection_reason&&<small className="admin-block-small" style={{color:'var(--admin-danger)'}}>{t(`Motif : ${proof.rejection_reason}`,`السبب: ${proof.rejection_reason}`)}</small>}</div>)}</div>
          :<p className="admin-block-small" style={{margin:'8px 0'}}>{selected.payment_method==='CARD'?t('La carte est confirmée exclusivement par Konnect.','البطاقة تتأكد حصراً عبر Konnect.'):t('Aucun justificatif téléversé.','ما فماش إثبات مرفوع.')}</p>}
        {canPay&&selected.status==='AWAITING_PAYMENT_VERIFICATION'&&selected.payment_method!=='CARD'&&(selected.proofs||[]).some((proof:any)=>proof.status==='PENDING_VERIFICATION')&&<div style={{display:'flex',gap:8,alignItems:'flex-end',marginTop:10,flexWrap:'wrap'}}>
          <Field label={t('Note d’approbation / motif de refus','ملاحظة الموافقة / سبب الرفض')}><input value={reviewNote} onChange={(e)=>setReviewNote(e.target.value)} placeholder={t('Motif obligatoire en cas de refus','السبب إجباري عند الرفض')} style={{minWidth:260}}/></Field>
          <button className="admin-button admin-button--primary" disabled={busy} onClick={()=>reviewDeposit('approve')}><Check size={16}/> {t('Valider le virement','اعتمد التحويل')}</button>
          <button className="admin-button admin-button--danger" disabled={busy||!reviewNote.trim()} onClick={()=>reviewDeposit('reject')}><X size={16}/> {t('Refuser','ارفض')}</button>
        </div>}
        {selected.payment_status==='PAID'&&<div style={{marginTop:12,display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}}>
          <p className="admin-block-small" style={{margin:0}}>{t('Facture :','الفاتورة:')} {selected.invoice?.invoice_number||t('non émise','غير صادرة')}</p>
          {selected.invoice?.status === 'ISSUED' && selected.invoice?.pdf_ready && <a className="admin-button admin-button--secondary" href={`/api/admin/orders/${encodeURIComponent(selected.id)}/invoice`} target="_blank" rel="noopener noreferrer"><OfficeIcon name="pdf" /> {t('PDF de la facture','فاتورة PDF')}</a>}
          {canPay&&!selected.invoice&&<button className="admin-button admin-button--primary" disabled={busy} onClick={issueInvoice}>{t('Émettre la facture','أصدر الفاتورة')}</button>}
          {canPay&&selected.invoice&&<button className="admin-button admin-button--secondary" disabled={busy} onClick={async()=>{setBusy(true);try{const r=await adminApi<any>(`/orders/${selected.id}/invoice/resend`,{method:'POST'});setToast({message:t(`Facture ${r.data?.invoiceNumber} ${r.data?.mail?.delivered?'renvoyée par e-mail':'régénérée'}.`,`الفاتورة ${r.data?.invoiceNumber} ${r.data?.mail?.delivered?'أُعيد إرسالها بالبريد':'أُعيد توليدها'}.`),tone:'success'});}catch(e:any){setToast({message:e.message,tone:'error'});}finally{setBusy(false);}}}><RefreshCw size={16}/> {t('Régénérer / renvoyer','أعد التوليد / الإرسال')}</button>}
        </div>}
      </section>}
      <section className="admin-list-card" style={{marginBottom:16}}>
        <h3>{t('Remboursements','الاستردادات')}</h3>
        <p className="admin-muted">{t('Un remboursement enregistré ici est une','الاسترداد المسجل هنا')} <strong>{t('déclaration de l’équipe','تصريح من الفريق')}</strong>, {t('plafonnée à ce qui a réellement été encaissé. Aucun mouvement de passerelle n’est simulé.','مسقوف على المقبوض فعلياً — لا حركة بوابة وهمية.')}</p>
        <div className="admin-order-summary">
          <article><span>{t('Encaissé','المقبوض')}</span><strong>{formatMoney(selected.refundBalance?.encashedTnd ?? 0)}</strong><small>{t('Acompte effectivement payé','العربون المسدد فعلاً')}</small></article>
          <article><span>{t('Déjà remboursé','المسترد سابقاً')}</span><strong>{formatMoney(selected.refundBalance?.refundedTnd ?? 0)}</strong><small>{(selected.refunds||[]).length} {t('opération(s)','عملية')}</small></article>
          <article><span>{t('Reste remboursable','الباقي القابل للاسترداد')}</span><strong>{formatMoney(selected.refundBalance?.refundableTnd ?? 0)}</strong><small>{t('Plafond strict','سقف صارم')}</small></article>
        </div>
        {(selected.refunds||[]).length ? <DataTable<any> rows={selected.refunds} columns={[
          {key:'refund_number',label:t('Référence','المرجع')},
          {key:'amount_tnd',label:t('Montant','المبلغ'),render:(row:any)=>formatMoney(row.amount_tnd)},
          {key:'method',label:t('Moyen','الوسيلة')},
          {key:'reference',label:t('Réf. opération','مرجع العملية'),render:(row:any)=>row.reference||'—'},
          {key:'reason',label:t('Motif','السبب')},
          {key:'created_at',label:t('Enregistré le','سُجل في'),render:(row:any)=>formatDate(row.created_at,true)},
        ]}/> : <p className="admin-block-small">{t('Aucun remboursement enregistré sur cette commande.','ما فماش استرداد مسجل على الطلب هاذا.')}</p>}
        {canPay && Number(selected.refundBalance?.refundableTnd||0) > 0 && <div style={{display:'flex',gap:8,alignItems:'flex-end',marginTop:12,flexWrap:'wrap'}}>
          <Field label={t('Montant (TND)','المبلغ (TND)')}><input type="number" min="0.001" step="0.001" value={refundDraft.amount} onChange={(e)=>setRefundDraft({...refundDraft,amount:e.target.value})} style={{width:140}}/></Field>
          <Field label={t('Moyen','الوسيلة')}><Select value={refundDraft.method} onChange={(e)=>setRefundDraft({...refundDraft,method:e.target.value})} options={['BANK_TRANSFER','CARD','POSTE','CASH','WALLET','OTHER'].map(value=>({value,label:value}))}/></Field>
          <Field label={t('Référence (virement, reçu…)','المرجع (تحويل، وصل…)')}><input value={refundDraft.reference} maxLength={120} onChange={(e)=>setRefundDraft({...refundDraft,reference:e.target.value})}/></Field>
          <Field label={t('Motif (obligatoire)','السبب (إجباري)')}><input value={refundDraft.reason} maxLength={500} onChange={(e)=>setRefundDraft({...refundDraft,reason:e.target.value})} style={{minWidth:220}} placeholder={t('Article non conforme, annulation…','سلعة غير مطابقة، إلغاء…')}/></Field>
          <button className="admin-button admin-button--primary" disabled={busy||!refundDraft.reason.trim()||!(Number(refundDraft.amount)>0)} onClick={recordRefund}>{t('Enregistrer le remboursement','سجّل الاسترداد')}</button>
        </div>}
      </section>
      <section className="admin-list-card office-shipping" style={{marginBottom:16}}><h3>{t('Expédition & suivi', 'الشحن والتتبّع')}</h3><p className="admin-muted">{t('Le suivi du transporteur ne modifie pas la commande et ne crée pas d’étiquette.', 'التتبّع عند الناقل ما يبدّلش الطلب وما يصدرش ملصق.')}</p><div className="admin-order-controls">
        <Field label={t('Étape','المرحلة')}><Select aria-label={t('Étape de livraison','مرحلة التوصيل')} disabled={!canWrite||busy} value={deliveryDraft.status} onChange={(e)=>setDeliveryDraft({...deliveryDraft,status:e.target.value})} options={options(['PENDING','PREPARING','SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED'])}/></Field>
        <Field label={t('Transporteur','الناقل')}><input list="delivery-carriers" disabled={!canWrite||busy} maxLength={100} value={deliveryDraft.carrier} onChange={(e)=>setDeliveryDraft({...deliveryDraft,carrier:e.target.value,tracking_url:''})} placeholder={t('Transporteur réel','الناقل الفعلي')}/><datalist id="delivery-carriers">{TRACKING_CARRIERS.map(carrier => <option key={carrier} value={carrier} />)}</datalist></Field>
        <Field label={t('N° de suivi','رقم التتبع')}><input disabled={!canWrite||busy} maxLength={100} value={deliveryDraft.tracking_number} onChange={(e)=>setDeliveryDraft({...deliveryDraft,tracking_number:e.target.value})} placeholder={t('Numéro fourni par le transporteur','الرقم المعطى من الناقل')}/></Field>
        {trackingCarrier(deliveryDraft.carrier) ? <Field label={t('Lien officiel généré','الرابط الرسمي المولَّد')}><input readOnly value={carrierTrackingUrl(deliveryDraft.carrier, deliveryDraft.tracking_number) || ''} placeholder={t('Saisissez la référence du transporteur','أدخل مرجع الناقل')} /></Field> : <Field label={t('URL HTTPS (optionnelle)','رابط HTTPS (اختياري)')}><input disabled={!canWrite||busy} maxLength={1000} value={deliveryDraft.tracking_url} onChange={(e)=>setDeliveryDraft({...deliveryDraft,tracking_url:e.target.value})} placeholder="https://…"/></Field>}
      </div><button className="admin-button admin-button--primary" disabled={!canWrite||busy} onClick={updateDelivery}>{t('Enregistrer la livraison','سجّل التوصيل')}</button><p className="admin-block-small">{t('Le suivi client n’apparaît qu’après SHIPPED. Transporteur et numéro sont alors obligatoires.','تتبع الزبون ما يبانش إلا بعد SHIPPED — وعندها الناقل والرقم إجباريين.')}</p>{selected.dhlTrackingAvailable && <DhlTrackingCheck key={`${selected.id}-${selected.delivery?.tracking_number}`} orderId={selected.id} />}</section>
      <h3>{t('Articles','الأصناف')}</h3><DataTable<any> rows={selected.items||[]} columns={[
        {key:'product_name',label:t('Produit','المنتج'),render:(row)=><div><strong>{row.product_name}</strong>{(row.requested_size||row.requested_color)&&<small className="admin-block-small">{[row.requested_size&&t(`Taille : ${row.requested_size}`,`المقاس: ${row.requested_size}`),row.requested_color&&t(`Couleur : ${row.requested_color}`,`اللون: ${row.requested_color}`)].filter(Boolean).join(' · ')}</small>}{row.customer_note&&<small className="admin-block-small">{t(`Note client : ${row.customer_note}`,`ملاحظة الزبون: ${row.customer_note}`)}</small>}</div>},
        {key:'source_url',label:t('Lien client','رابط الزبون'),render:(row)=><div>{/^https?:\/\//i.test(row.source_url||'')?<a href={row.source_url} target="_blank" rel="noreferrer" className="admin-link">{t('Ouvrir le produit','افتح المنتج')} <ExternalLink size={14}/></a>:<span>—</span>}{/^https?:\/\//i.test(row.reference_url||'')&&row.reference_url!==row.source_url&&<a href={row.reference_url} target="_blank" rel="noreferrer" className="admin-block-small">{t('Référence Lens','مرجع Lens')} <ExternalLink size={14}/></a>}{(row.reference_url||row.price_verification_status==='PENDING_MANUAL')&&<small className="admin-block-small"><StatusBadge status={row.price_verification_status||'VERIFIED'}/></small>}</div>},
        {key:'source_platform',label:t('Source','المصدر')}, {key:'quantity',label:t('Qté','الكمية')},
        {key:'original_price',label:t('Prix source','سعر المصدر'),render:(row)=>`${row.original_price} ${row.currency}`},
        {key:'total_tnd',label:t('Total figé','الإجمالي المجمّد'),render:(row)=>formatMoney(row.total_tnd)},
      ]}/>
      <h3>{t('Historique','السجل')}</h3><div className="admin-timeline">{(selected.history||[]).map((item:any)=><div key={item.id}><i/><div><StatusBadge status={item.to_status}/><p>{item.note||t('Mise à jour du statut','تحديث الحالة')}</p><small>{formatDate(item.created_at,true)}</small></div></div>)}</div>
    </div>}</Modal>{toast&&<Toast {...toast}/>}</>;
};

const LensRequestsPage: React.FC<{ canWrite: boolean; requestedId?: string }> = ({ canWrite, requestedId }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<any>(null);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const result = await adminApi<any>(`/zayrovix-reviews?${queryString({ page, pageSize: 20, search, status })}`);
      setRows(result.data || []);
      setPagination(result.pagination);
    } catch (error: any) {
      setToast({ message: error.message, tone: 'error' });
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  const open = useCallback(async (row: any) => {
    setSelected(row);
    setDetailLoading(true);
    try {
      const result = await adminApi<any>(`/zayrovix-reviews/${row.id}`);
      setSelected(result.data);
    } catch (error: any) {
      setToast({ message: error.message, tone: 'error' });
      setSelected(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => { const timer = setTimeout(() => void load(), 250); return () => clearTimeout(timer); }, [load]);
  useEffect(() => {
    if (requestedId) void open({ id: requestedId });
  }, [open, requestedId]);

  const save = async () => {
    if (!selected || !canWrite) return;
    setBusy(true);
    try {
      const result = await adminApi<any>(`/zayrovix-reviews/${selected.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: selected.status,
          quotedPrice: selected.quoted_price ?? '',
          quotedCurrency: selected.quoted_currency || 'TND',
          verifiedVariant: selected.verified_variant || '',
          verifiedUrl: selected.verified_url || '',
          customerMessage: selected.customer_message || '',
          adminNote: selected.admin_note || '',
        }),
      });
      setSelected(result.data);
      await load(pagination.page);
      setToast({ message: 'Demande Lens mise à jour et auditée.', tone: 'success' });
    } catch (error: any) {
      setToast({ message: error.message, tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return <>
    <PageHeader title="Demandes Lens" description="File de vérification manuelle : prix marchand, stock et variante doivent être confirmés avant toute commande." />
    <section className="admin-list-card">
      <div className="admin-list-toolbar">
        <Search value={search} onChange={setSearch} placeholder="Produit, source, contact ou référence…" />
        <Select value={status} onChange={(event) => setStatus(event.target.value)} options={[
          { value: '', label: 'Tous les statuts' }, ...options(['PENDING','IN_REVIEW','QUOTED','REJECTED','CANCELLED']),
        ]} />
      </div>
      <DataTable rows={rows} loading={loading} emptyText="Aucune demande Lens." onRowClick={open} columns={[
        { key: 'title', label: 'Produit', render: (row) => <div><strong>{row.title}</strong><small className="admin-block-small">{row.source || 'Source externe'}</small></div> },
        { key: 'contact', label: 'Contact', render: (row) => <div>{row.account_name || row.contact}<small className="admin-block-small">{row.account_name ? row.contact : 'Visiteur'}</small></div> },
        { key: 'lens_price', label: 'Prix repéré', render: (row) => row.lens_price ? `${Number(row.lens_price).toFixed(2)} ${row.lens_currency || ''}` : '—' },
        { key: 'variant', label: 'Souhait', render: (row) => <small>{[row.desired_size && `Taille ${row.desired_size}`, row.desired_color].filter(Boolean).join(' · ') || 'Non précisé'}</small> },
        { key: 'status', label: 'Statut', render: (row) => <StatusBadge status={row.status} /> },
        { key: 'created_at', label: 'Reçue le', render: (row) => formatDate(row.created_at, true) },
      ]} />
      <Pagination {...pagination} onChange={load} />
    </section>

    <Modal open={Boolean(selected)} title={selected?.title || 'Demande Lens'} onClose={() => setSelected(null)} wide
      footer={selected && !detailLoading && canWrite ? <><Button variant="secondary" onClick={() => setSelected(null)}>Fermer</Button><Button busy={busy} onClick={save}>Enregistrer</Button></> : undefined}>
      {detailLoading ? <PageLoading /> : selected && <div className="admin-order-detail">
        <div className="admin-order-summary">
          <article><span>Contact</span><strong>{selected.account_name || selected.contact}</strong><small>{selected.account_name ? selected.contact : 'Demande visiteur'}</small></article>
          <article><span>Prix Lens non confirmé</span><strong>{selected.lens_price ? `${Number(selected.lens_price).toFixed(2)} ${selected.lens_currency || ''}` : 'Non disponible'}</strong><small>Ne jamais utiliser pour encaisser</small></article>
          <article><span>Variante souhaitée</span><strong>{selected.desired_size || selected.desired_color ? [selected.desired_size, selected.desired_color].filter(Boolean).join(' · ') : 'Non précisée'}</strong><small>À vérifier sur la fiche marchand</small></article>
        </div>
        <section className="admin-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: selected.image_url ? '96px minmax(0,1fr)' : '1fr', gap: 16, alignItems: 'center' }}>
            {selected.image_url && <img src={selected.image_url} alt="" referrerPolicy="no-referrer" style={{ width: 96, height: 96, objectFit: 'contain', borderRadius: 12, background: 'var(--admin-surface-sunken)' }} />}
            <div><strong>{selected.title}</strong><p className="admin-block-small">{selected.source || 'Source Lens'}</p><a href={selected.source_url} target="_blank" rel="noreferrer" className="admin-button admin-button--secondary" style={{ marginTop: 8 }}>Ouvrir la fiche marchand</a><code className="admin-block-small" style={{ marginTop: 8, overflowWrap: 'anywhere' }}>{selected.id}</code></div>
          </div>
        </section>
        <div className="admin-form-row">
          <Field label="Statut" required><Select disabled={!canWrite || busy} value={selected.status} onChange={(event) => setSelected({ ...selected, status: event.target.value })} options={options(['PENDING','IN_REVIEW','QUOTED','REJECTED','CANCELLED'])} /></Field>
          <Field label="Prix confirmé / devis" required={selected.status === 'QUOTED'}><input disabled={!canWrite || busy} type="number" min="0.01" max="1000000" step="0.01" value={selected.quoted_price ?? ''} onChange={(event) => setSelected({ ...selected, quoted_price: event.target.value })} /></Field>
          <Field label="Devise"><Select disabled={!canWrite || busy} value={selected.quoted_currency || 'TND'} onChange={(event) => setSelected({ ...selected, quoted_currency: event.target.value })} options={options(['TND','EUR','USD','GBP'])} /></Field>
          <Field label="Variante confirmée" full><input disabled={!canWrite || busy} value={selected.verified_variant || ''} onChange={(event) => setSelected({ ...selected, verified_variant: event.target.value })} placeholder="Ex. 41 EU · Noir · en stock" /></Field>
          <Field label="Lien vérifié" full><input disabled={!canWrite || busy} type="url" value={selected.verified_url || ''} onChange={(event) => setSelected({ ...selected, verified_url: event.target.value })} placeholder="https://…" /></Field>
          <Field label="Message au client" hint="Visible dans le suivi de sa demande." full><textarea disabled={!canWrite || busy} rows={3} value={selected.customer_message || ''} onChange={(event) => setSelected({ ...selected, customer_message: event.target.value })} /></Field>
          <Field label="Note interne" hint="Réservée à l’équipe et au journal d’audit." full><textarea disabled={!canWrite || busy} rows={3} value={selected.admin_note || ''} onChange={(event) => setSelected({ ...selected, admin_note: event.target.value })} /></Field>
        </div>
        {selected.resolved_by_name && <p className="admin-block-small">{selected.resolved_at ? 'Résolue' : 'Prise en charge'} par {selected.resolved_by_name}{selected.resolved_at ? ` · ${formatDate(selected.resolved_at, true)}` : ''}</p>}
      </div>}
    </Modal>
    {toast && <Toast message={toast.message} tone={toast.tone} />}
  </>;
};

const AssistantSupportPage: React.FC<{ canWrite: boolean; requestedId?: string; initialStatus?: string }> = ({ canWrite, requestedId, initialStatus }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(initialStatus ?? '');
  useEffect(() => { setStatus(initialStatus ?? ''); }, [initialStatus]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<any>(null);
  const load = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const result = await adminApi<any>(`/assistant-support?${queryString({ page, pageSize: 20, search, status })}`);
      setRows(result.data || []);
      setPagination(result.pagination);
    } catch (error: any) { setToast({ message: error.message, tone: 'error' }); }
    finally { setLoading(false); }
  }, [search, status]);
  useEffect(() => { const timer = setTimeout(() => void load(), 250); return () => clearTimeout(timer); }, [load]);
  const open = async (row: any) => {
    try { setSelected((await adminApi<any>(`/assistant-support/${row.id}`)).data); }
    catch (error: any) { setToast({ message: error.message, tone: 'error' }); }
  };
  useEffect(() => { if (requestedId) void open({ id: requestedId }); }, [requestedId]);
  const save = async () => {
    if (!selected || !canWrite) return;
    setBusy(true);
    try {
      const result = await adminApi<any>(`/assistant-support/${selected.id}`, {
        method: 'PUT', body: JSON.stringify({ status: selected.status, priority: selected.priority, adminNote: selected.admin_note || '' }),
      });
      setSelected({ ...selected, ...result.data });
      await load(pagination.page);
      setToast({ message: 'Ticket support mis à jour et audité.', tone: 'success' });
    } catch (error: any) { setToast({ message: error.message, tone: 'error' }); }
    finally { setBusy(false); }
  };
  return <>
    <PageHeader title="Support IA" description="Demandes transférées par l’assistant à l’équipe ZAYROVI, avec identité vérifiée ou contact visiteur." />
    <section className="admin-list-card">
      <div className="admin-list-toolbar"><Search value={search} onChange={setSearch} placeholder="Référence, client, contact ou motif…"/><Select value={status} onChange={event=>setStatus(event.target.value)} options={[{value:'',label:'Tous les statuts'},...options(['PENDING','IN_PROGRESS','RESOLVED','CLOSED'])]}/></div>
      <DataTable rows={rows} loading={loading} emptyText="Aucun ticket support." onRowClick={open} columns={[
        {key:'reason',label:'Demande',render:row=><div><strong>{row.reason}</strong><small className="admin-block-small">{row.id}</small></div>},
        {key:'contact',label:'Client',render:row=><div>{row.account_name||row.contact}<small className="admin-block-small">{row.account_name?row.contact:'Visiteur'}</small></div>},
        {key:'priority',label:'Priorité',render:row=><StatusBadge status={row.priority}/>},
        {key:'status',label:'Statut',render:row=><StatusBadge status={row.status}/>},
        {key:'created_at',label:'Créé le',render:row=>formatDate(row.created_at,true)},
      ]}/><Pagination {...pagination} onChange={load}/>
    </section>
    <Modal open={Boolean(selected)} title="Ticket support IA" onClose={()=>setSelected(null)} wide footer={selected&&canWrite?<><Button variant="secondary" onClick={()=>setSelected(null)}>Fermer</Button><Button busy={busy} onClick={save}>Enregistrer</Button></>:undefined}>
      {selected&&<div className="admin-order-detail">
        <div className="admin-order-summary"><article><span>Client</span><strong>{selected.account_name||selected.contact}</strong><small>{selected.account_name?selected.contact:'Visiteur'}</small></article><article><span>Priorité</span><strong>{selected.priority}</strong><small>{formatDate(selected.created_at,true)}</small></article><article><span>Assigné à</span><strong>{selected.assigned_name||'Non assigné'}</strong><small>{selected.id}</small></article></div>
        <section className="admin-card" style={{marginBottom:16}}><h3>Motif</h3><p className="admin-block-small">{selected.reason}</p><h3 style={{marginTop:16}}>Contexte transmis</h3><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',fontFamily:'inherit',fontSize:13,lineHeight:1.6,background:'var(--admin-surface-sunken)',padding:14,borderRadius:12}}>{selected.context_excerpt||'Aucun contexte enregistré.'}</pre></section>
        <div className="admin-form-row"><Field label="Statut"><Select disabled={!canWrite||busy} value={selected.status} onChange={event=>setSelected({...selected,status:event.target.value})} options={options(['PENDING','IN_PROGRESS','RESOLVED','CLOSED'])}/></Field><Field label="Priorité"><Select disabled={!canWrite||busy} value={selected.priority} onChange={event=>setSelected({...selected,priority:event.target.value})} options={options(['NORMAL','HIGH'])}/></Field><Field label="Note interne" full><textarea rows={4} disabled={!canWrite||busy} value={selected.admin_note||''} onChange={event=>setSelected({...selected,admin_note:event.target.value})}/></Field></div>
      </div>}
    </Modal>{toast&&<Toast message={toast.message} tone={toast.tone}/>}
  </>;
};

const CustomersPage: React.FC<{ canWrite?: boolean }> = ({canWrite=false}) => {
  const [tab,setTab]=useState<'accounts'|'files'>('accounts');
  const [rows,setRows]=useState<any[]>([]); const [page,setPage]=useState({page:1,totalPages:1,total:0}); const [search,setSearch]=useState(''); const [loading,setLoading]=useState(true); const [selected,setSelected]=useState<any>(null);
  const [accRows,setAccRows]=useState<any[]>([]); const [accPage,setAccPage]=useState({page:1,totalPages:1,total:0}); const [accSearch,setAccSearch]=useState(''); const [accStatus,setAccStatus]=useState(''); const [accLoading,setAccLoading]=useState(true); const [accSelected,setAccSelected]=useState<any>(null); const [statusBusy,setStatusBusy]=useState(false); const [deviceBusy,setDeviceBusy]=useState('');
  /**
   * Fermer UNE session. Le blocage du compte existe déjà et ferme tout ;
   * ici, un téléphone perdu ne doit pas déconnecter la tablette familiale.
   * Le serveur ne reçoit qu'un handle (jamais l'identifiant de session).
   */
  const revokeDevice=async(handle:string)=>{
    if(!accSelected||!canWrite||deviceBusy) return;
    if(!window.confirm('Fermer cette session ? L’appareil devra se reconnecter.')) return;
    setDeviceBusy(handle);
    try{
      const r=await adminApi<any>(`/customer-accounts/${accSelected.id}/devices/${encodeURIComponent(handle)}`,{method:'DELETE'});
      setAccSelected((prev:any)=>({ ...prev,
        devices:(prev.devices||[]).filter((device:any)=>device.handle!==handle),
        counts:{ ...prev.counts, devices: r.data?.remainingSessions ?? Math.max(0,(prev.counts?.devices||1)-1) } }));
    }catch(e:any){ window.alert(e.message); }
    finally{ setDeviceBusy(''); }
  };
  const load=useCallback(async(p=1)=>{setLoading(true);try{const r=await adminApi<any>(`/customers?${queryString({page:p,pageSize:20,search})}`);setRows(r.data);setPage(r.pagination);}finally{setLoading(false);}},[search]);
  const loadAccounts=useCallback(async(p=1)=>{setAccLoading(true);try{const r=await adminApi<any>(`/customer-accounts?${queryString({page:p,pageSize:20,search:accSearch,status:accStatus})}`);setAccRows(r.data);setAccPage(r.pagination);}finally{setAccLoading(false);}},[accSearch,accStatus]);
  useEffect(()=>{const t=setTimeout(()=>load(),250);return()=>clearTimeout(t);},[search]);
  useEffect(()=>{const t=setTimeout(()=>loadAccounts(),250);return()=>clearTimeout(t);},[accSearch,accStatus]);
  const open=async(row:any)=>setSelected((await adminApi<any>(`/customers/${row.id}`)).data);
  const openAccount=async(row:any)=>setAccSelected((await adminApi<any>(`/customer-accounts/${row.id}`)).data);
  const changeAccountStatus=async(status:'ACTIVE'|'BLOCKED')=>{if(!accSelected||statusBusy)return;setStatusBusy(true);try{const r=await adminApi<any>(`/customer-accounts/${accSelected.id}/status`,{method:'PUT',body:JSON.stringify({status})});setAccSelected({...accSelected,status:r.data.status});loadAccounts(accPage.page||1);}finally{setStatusBusy(false);}};
  return <><PageHeader title="Clients" description="Comptes enregistrés (Google / SMS) et fiches historiques de commande, réunis dans un seul espace."/>
    <OfficeViewSwitch label="Vues des clients" value={tab} onChange={setTab} options={[
      { value: 'accounts', label: 'Comptes enregistrés', icon: 'crm' }, { value: 'files', label: 'Fiches de commande', icon: 'table' },
    ]} />
    {tab==='accounts'&&<><section className="admin-list-card"><div className="admin-list-toolbar"><Search value={accSearch} onChange={setAccSearch} placeholder="Nom, e-mail ou téléphone…"/><Select value={accStatus} onChange={event => setAccStatus(event.target.value)} options={[{value:'',label:'Tous les statuts'},{value:'ACTIVE',label:'Actifs'},{value:'BLOCKED',label:'Bloqués'}]}/></div><DataTable rows={accRows} loading={accLoading} onRowClick={openAccount} rowActions={[{key:'view',label:'Voir le compte',icon:<OfficeIcon name="view"/>,hideLabel:true,onRun:openAccount}]} columns={[
      {key:'display_name',label:'Identité',render:(r)=><div><strong>{r.display_name}</strong><small className="admin-block-small">{r.email||'Compte SMS'}</small></div>},
      {key:'phone',label:'Téléphone',render:(r)=><div>{r.phone||'—'}<small className="admin-block-small">{r.phone_verified?'Vérifié par SMS':'Non vérifié'}</small></div>},
      {key:'status',label:'Statut',render:(r)=><StatusBadge status={r.status}/>},
      {key:'order_count',label:'Commandes'},{key:'lifetime_value',label:'Valeur client',render:(r)=>formatMoney(r.lifetime_value)},
      {key:'created_at',label:'Inscrit le',render:(r)=>formatDate(r.created_at)},
      {key:'last_login_at',label:'Dernière connexion',render:(r)=>formatDate(r.last_login_at,true)}]}/><Pagination {...accPage} onChange={loadAccounts}/></section>
    <Modal open={Boolean(accSelected)} title={accSelected?.display_name||'Compte client'} onClose={()=>setAccSelected(null)} wide>{accSelected&&<><div className="admin-order-summary"><article><span>E-mail</span><strong>{accSelected.email||'—'}</strong><small>{accSelected.email_verified_at?`Vérifié le ${formatDate(accSelected.email_verified_at,true)}`:'Connexion Google'}</small></article><article><span>Téléphone</span><strong>{accSelected.phone||'Non renseigné'}</strong><small>{accSelected.phone_verified_at?`Vérifié le ${formatDate(accSelected.phone_verified_at,true)}`:'Non vérifié'}</small></article><article><span>Accès</span><strong><StatusBadge status={accSelected.status}/></strong><small>Dernière connexion {formatDate(accSelected.last_login_at,true)}</small></article><article><span>Marketing</span><strong>{accSelected.marketing_opt_in?'Abonné':'Non abonné'}</strong><small>Inscrit le {formatDate(accSelected.created_at)}</small></article></div>
      {canWrite&&<div style={{display:'flex',gap:8,margin:'14px 0'}}>{accSelected.status==='ACTIVE'?<button className="admin-button admin-button--danger" disabled={statusBusy} onClick={()=>changeAccountStatus('BLOCKED')}>Bloquer le compte</button>:<button className="admin-button admin-button--primary" disabled={statusBusy} onClick={()=>changeAccountStatus('ACTIVE')}>Réactiver le compte</button>}</div>}
      <h3>Adresses enregistrées</h3>{(accSelected.addresses||[]).length?<DataTable<any> rows={accSelected.addresses} columns={[{key:'label',label:'Libellé'},{key:'recipient_name',label:'Destinataire'},{key:'phone',label:'Téléphone'},{key:'governorate',label:'Gouvernorat'},{key:'address_line',label:'Adresse'}]}/>:<div className="admin-empty"><User size={26}/><strong>Aucune adresse</strong><span>Le client n’a pas encore enregistré d’adresse.</span></div>}
      <h3>Activité de l’application</h3>
      <div className="admin-order-summary">
        <article><span>Favoris</span><strong>{accSelected.counts?.favorites ?? (accSelected.favorites||[]).length}</strong><small>Enregistrés côté serveur (site + application)</small></article>
        <article><span>Notifications non lues</span><strong>{accSelected.unreadNotifications ?? 0}</strong><small>{(accSelected.notifications||[]).length} notification(s) récente(s)</small></article>
        <article><span>Appareils connectés</span><strong>{accSelected.counts?.devices ?? (accSelected.devices||[]).length}</strong><small>Sessions actives</small></article>
        <article><span>Appareils de notification</span><strong>{accSelected.counts?.pushDevices ?? (accSelected.pushDevices||[]).length}</strong><small>{(accSelected.pushDevices||[]).map((d:any)=>`${d.platform==='ios'?'iOS':'Android'} ${d.enabled?'actif':'désactivé'}`).join(' · ')||'Aucun appareil push'}</small></article>
        <article><span>Photo de profil</span><strong>{accSelected.has_avatar?'Oui':'Non'}</strong><small>Image stockée avec le compte</small></article>
      </div>
      <h3>Favoris du client</h3>{(accSelected.favorites||[]).length?<DataTable<any> rows={accSelected.favorites} columns={[{key:'title',label:'Produit'},{key:'price_tnd',label:'Prix mémorisé',render:(r)=>r.price_tnd==null?'—':formatMoney(r.price_tnd)},{key:'source_url',label:'Origine',render:(r)=>r.source_url?<a href={r.source_url} target="_blank" rel="noreferrer">Lien</a>:'—'},{key:'created_at',label:'Ajouté le',render:(r)=>formatDate(r.created_at,true)}]}/>:<div className="admin-empty"><User size={26}/><strong>Aucun favori</strong><span>Le client n’a rien mis de côté pour le moment.</span></div>}
      <h3>Appareils connectés</h3>{(accSelected.devices||[]).length?<DataTable<any> rows={accSelected.devices} columns={[{key:'platform',label:'Plateforme'},{key:'client',label:'Client'},{key:'ipMasked',label:'IP'},{key:'lastSeenAt',label:'Dernière activité',render:(r)=>formatDate(r.lastSeenAt,true)},{key:'createdAt',label:'Ouvert le',render:(r)=>formatDate(r.createdAt,true)},{key:'revoke',label:'',render:(r)=>canWrite?<button className="admin-button admin-button--ghost" disabled={Boolean(deviceBusy)} onClick={()=>revokeDevice(r.handle)}>{deviceBusy===r.handle?'Fermeture…':'Révoquer'}</button>:'—'}]}/>:<div className="admin-empty"><User size={26}/><strong>Aucun appareil</strong><span>Aucune session active : le client devra se reconnecter.</span></div>}
      <h3>Notifications récentes</h3>{(accSelected.notifications||[]).length?<DataTable<any> rows={accSelected.notifications} columns={[{key:'type',label:'Type'},{key:'title',label:'Titre'},{key:'message',label:'Message'},{key:'read_at',label:'Lu',render:(r)=>r.read_at?'Lu':'Non lu'},{key:'created_at',label:'Date',render:(r)=>formatDate(r.created_at,true)}]}/>:<div className="admin-empty"><User size={26}/><strong>Aucune notification</strong><span>Aucun message n’a été envoyé à ce compte.</span></div>}
      <h3>Préférences de notification</h3>{accSelected.preferences?<DataTable<any> rows={[{label:'Commandes',value:accSelected.preferences.order_updates},{label:'Paiements',value:accSelected.preferences.payment_updates},{label:'Livraisons',value:accSelected.preferences.shipping_updates},{label:'Factures',value:accSelected.preferences.invoice_updates}]} columns={[{key:'label',label:'Type'},{key:'value',label:'État',render:(r)=>Number(r.value)?'Activé':'Désactivé'}]}/>:<div className="admin-empty"><User size={26}/><strong>Préférences par défaut</strong><span>Le client n’a pas modifié ses notifications.</span></div>}
      <h3>Commandes du compte</h3><DataTable<any> rows={accSelected.orders||[]} columns={[{key:'order_number',label:'Commande'},{key:'recipient_name',label:'Destinataire',render:(r)=>r.recipient_name||'—'},{key:'delivery_phone',label:'Téléphone de livraison',render:(r)=>r.delivery_phone||'—'},{key:'governorate',label:'Gouvernorat',render:(r)=>r.governorate||'—'},{key:'status',label:'Statut',render:(r)=><StatusBadge status={r.status}/>},{key:'payment_status',label:'Paiement',render:(r)=><StatusBadge status={r.payment_status}/>},{key:'total_tnd',label:'Total',render:(r)=>formatMoney(r.total_tnd)},{key:'created_at',label:'Date',render:(r)=>formatDate(r.created_at,true)}]}/></>}</Modal></>}
    {tab==='files'&&<><section className="admin-list-card"><div className="admin-list-toolbar"><Search value={search} onChange={setSearch} placeholder="Nom ou téléphone…"/></div><DataTable rows={rows} loading={loading} onRowClick={open} rowActions={[{key:'view',label:'Voir la fiche',icon:<OfficeIcon name="view"/>,hideLabel:true,onRun:open}]} columns={[
    {key:'name',label:'Client',render:(r)=><div><strong>{r.name}</strong><small className="admin-block-small">{r.phone}</small></div>},
    {key:'account_id',label:'Compte client',render:(r)=><div>{r.account_id?<><StatusBadge status={r.phone_verified_at?'VERIFIED':'ACTIVE'}/><small className="admin-block-small">{r.account_email||'Connexion SMS'}</small></>:<><StatusBadge status="UNLINKED"/><small className="admin-block-small">Aucun compte lié</small></>}</div>},
    {key:'governorate',label:'Gouvernorat'},{key:'order_count',label:'Commandes'},{key:'lifetime_value',label:'Valeur client',render:(r)=>formatMoney(r.lifetime_value)},{key:'registered_at',label:'Client depuis',render:(r)=>formatDate(r.registered_at)}]}/><Pagination {...page} onChange={load}/></section>
    <Modal open={Boolean(selected)} title={selected?.name||'Client'} onClose={()=>setSelected(null)} wide>{selected&&<><div className="admin-order-summary"><article><span>Téléphone historique</span><strong>{selected.phone}</strong></article><article><span>Gouvernorat</span><strong>{selected.governorate}</strong></article><article><span>Adresse</span><strong>{selected.address}</strong></article></div><h3>Compte client lié</h3>{selected.account?<div className="admin-order-summary"><article><span>Identité du compte</span><strong>{selected.account.display_name}</strong><small>{selected.account.email||'Sans e-mail'}</small></article><article><span>Téléphone</span><strong>{selected.account.phone||'Non renseigné'}</strong><small>{selected.account.phone_verified_at?`Vérifié le ${formatDate(selected.account.phone_verified_at,true)}`:'Non vérifié'}</small></article><article><span>Accès</span><strong><StatusBadge status={selected.account.status}/></strong><small>Dernière connexion {formatDate(selected.account.last_login_at,true)}</small></article></div>:<div className="admin-empty"><User size={26}/><strong>Aucun compte client lié</strong><span>Cette fiche reste un contact historique de commande.</span></div>}<h3>Commandes du client</h3><DataTable<any> rows={selected.orders||[]} columns={[{key:'order_number',label:'Commande'},{key:'account_id',label:'Propriété',render:(r)=><StatusBadge status={r.account_id?'LINKED':'GUEST'}/>},{key:'status',label:'Statut',render:(r)=><StatusBadge status={r.status}/>},{key:'total_tnd',label:'Total',render:(r)=>formatMoney(r.total_tnd)},{key:'created_at',label:'Date',render:(r)=>formatDate(r.created_at,true)}]}/></>}</Modal></>}
  </>;
};

const SettingsPage:React.FC<{canWrite:boolean}>=({canWrite})=>{
  const [rows,setRows]=useState<any[]>([]);const [busy,setBusy]=useState('');const [toast,setToast]=useState<any>(null);
  const load=()=>adminApi<any>('/settings').then(r=>setRows(r.data.map((row:any)=>row.value_type==='JSON'?{...row,setting_value:JSON.stringify(row.setting_value,null,2)}:row)));
  useEffect(()=>{load();},[]);
  const update=async(row:any)=>{setBusy(row.id);try{let value=row.setting_value;if(row.value_type==='JSON'){try{value=JSON.parse(String(value));}catch{throw new Error('Le JSON est invalide. Corrigez sa syntaxe avant d’enregistrer.');}}await adminApi(`/settings/${row.id}`,{method:'PUT',body:JSON.stringify({value})});await load();setToast({message:'Paramètre enregistré.',tone:'success'});}catch(e:any){setToast({message:e.message,tone:'error'});}finally{setBusy('');}};
  const groups=['GENERAL','COMMERCE','DELIVERY','PAYMENT','CHANNELS','DESIGN'];return <><PageHeader title="Paramètres" description="Configuration générale, commerce, livraison, paiements, canaux et design — sans secret dans le frontend."/>
  <div className="admin-settings-grid">{groups.map(group=><section className="admin-card" key={group}><CardTitle title={labels[group]||group} subtitle={`${rows.filter(r=>r.category===group).length} paramètres`}/><div className="admin-settings-list">{rows.filter(r=>r.category===group).map(row=><div key={row.id}><Field label={row.label}>{row.value_type==='JSON'?<textarea rows={3} disabled={!canWrite} value={String(row.setting_value)} onChange={e=>setRows(rows.map(r=>r.id===row.id?{...r,setting_value:e.target.value}:r))}/>:<input disabled={!canWrite} type={row.value_type==='NUMBER'?'number':'text'} value={String(row.setting_value)} onChange={e=>setRows(rows.map(r=>r.id===row.id?{...r,setting_value:e.target.value}:r))}/>}</Field>{canWrite&&<Button variant="secondary" busy={busy===row.id} onClick={()=>update(row)}>Enregistrer</Button>}</div>)}</div></section>)}</div>{toast&&<Toast {...toast}/>}</>;
};

const UsersPage:React.FC=()=>{
  const [rows,setRows]=useState<any[]>([]);const [modal,setModal]=useState(false);const [form,setForm]=useState({name:'',email:'',password:'',role:'CONTENT_MANAGER'});const [toast,setToast]=useState<any>(null);const [busy,setBusy]=useState(false);const load=()=>adminApi<any>('/users').then(r=>setRows(r.data));useEffect(()=>{load();},[]);
  const create=async()=>{setBusy(true);try{await adminApi('/users',{method:'POST',body:JSON.stringify(form)});setModal(false);setForm({name:'',email:'',password:'',role:'CONTENT_MANAGER'});await load();setToast({message:'Utilisateur créé.',tone:'success'});}catch(e:any){setToast({message:e.message,tone:'error'});}finally{setBusy(false);}};
  const toggle=async(row:any)=>{try{await adminApi(`/users/${row.id}`,{method:'PUT',body:JSON.stringify({active:!row.active})});await load();}catch(e:any){setToast({message:e.message,tone:'error'});}};
  // Téléphone perdu : lever la 2FA d'un collègue (ses sessions sont fermées, il la réactive ensuite).
  const resetTwoFactor=async(row:any)=>{if(!window.confirm(`Lever la double authentification de ${row.name} ? Ses sessions seront fermées.`))return;try{await adminApi(`/users/${row.id}`,{method:'PUT',body:JSON.stringify({resetTwoFactor:true})});await load();setToast({message:'Double authentification levée.',tone:'success'});}catch(e:any){setToast({message:e.message,tone:'error'});}};
  return <><PageHeader title="Utilisateurs" description="Comptes internes et contrôle d’accès par rôle." action={<Button onClick={()=>setModal(true)}><Plus/>Nouvel utilisateur</Button>}/><section className="admin-list-card"><DataTable rows={rows} columns={[{key:'name',label:'Utilisateur',render:r=><div><strong>{r.name}</strong><small className="admin-block-small">{r.email}</small></div>},{key:'role',label:'Rôle',render:r=><StatusBadge status={r.role}/>},{key:'active',label:'Statut',render:r=><StatusBadge status={r.active?'ACTIVE':'INACTIVE'}/>},{key:'totp_enabled',label:'2FA',render:r=>r.totp_enabled?<span className="admin-block-small" data-testid={`user-2fa-${r.id}`}>Active · <Button variant="ghost" onClick={()=>resetTwoFactor(r)}>Réinitialiser</Button></span>:<small className="admin-block-small">—</small>},{key:'last_login_at',label:'Dernière connexion',render:r=>formatDate(r.last_login_at,true)},{key:'action',label:'',render:r=><Button variant="ghost" onClick={()=>toggle(r)}>{r.active?'Désactiver':'Activer'}</Button>}]}/></section>
  <Modal open={modal} title="Créer un utilisateur" onClose={()=>setModal(false)}><Form onSubmit={e=>{e.preventDefault();create();}}><Field label="Nom" required full><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></Field><Field label="Email" required full><input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required/></Field><Field label="Mot de passe" hint="12 caractères minimum" required full><input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required/></Field><Field label="Rôle" full><Select value={form.role} onChange={e=>setForm({...form,role:e.target.value})} options={options(['SUPER_ADMIN','ADMIN','CONTENT_MANAGER','ORDER_MANAGER'])}/></Field><Button busy={busy} type="submit">Créer le compte</Button></Form></Modal>{toast&&<Toast {...toast}/>}</>;
};

/**
 * Journal d'audit — qui a fait quoi, quand, sur quelle donnée, avec les valeurs avant/après.
 *
 * Deux ajouts du 2026-09-22, tirés de l'usage réel d'un journal :
 *  • l'export CSV de la page courante (l'opérateur doit pouvoir transmettre une période à un tiers
 *    — comptable, assurance, contrôle — sans lui donner un accès à la console) ;
 *  • un bouton de rechargement, parce qu'un journal se consulte après une action, et qu'on ne
 *    devrait pas avoir à recharger toute la console pour voir sa propre trace arriver.
 * Les colonnes de l'export sont EXACTEMENT celles de la table, dans le même ordre.
 */
const AuditPage:React.FC=()=>{
  const AUDIT_COLUMNS=[
    {key:'created_at',label:'Date'},{key:'user_name',label:'Acteur'},{key:'action',label:'Action'},
    {key:'module',label:'Module'},{key:'entity_id',label:'Cible'},
    {key:'old_value',label:'Valeur précédente'},{key:'new_value',label:'Nouvelle valeur'},
  ];
  const[rows,setRows]=useState<any[]>([]);const[page,setPage]=useState({page:1,totalPages:1,total:0});const[loading,setLoading]=useState(true);
  const load=async(p=1)=>{setLoading(true);try{const r=await adminApi<any>(`/audit-logs?page=${p}&pageSize=30`);setRows(r.data);setPage(r.pagination);}finally{setLoading(false);}};
  useEffect(()=>{load();},[]);
  return <>
    <PageHeader title="Journal d’audit" description="Qui a fait quoi, quand, sur quelle donnée — avec valeurs avant et après." action={
      <div className="admin-filters">
        <Button variant="secondary" type="button" onClick={()=>void load(page.page)} busy={loading}>Rafraîchir</Button>
        <Button variant="secondary" type="button" disabled={loading||rows.length===0}
          title={rows.length===0?'Aucune entrée à exporter sur cette page.':`Exporter les ${rows.length} entrées affichées en CSV`}
          onClick={()=>downloadCsv(csvFileName('zayrovi-journal-audit'),AUDIT_COLUMNS,rows)}>Exporter CSV</Button>
      </div>
    }/>
    <section className="admin-list-card"><DataTable rows={rows} loading={loading} columns={[
      {key:'created_at',label:'Date',render:r=>formatDate(r.created_at,true)},
      {key:'user_name',label:'Acteur'},
      {key:'action',label:'Action',render:r=><StatusBadge status={r.action}/>},
      {key:'module',label:'Module'},
      {key:'entity_id',label:'Cible',render:r=><code>{r.entity_id||'—'}</code>},
      {key:'changes',label:'Modification',render:r=><small>{r.old_value?'Valeur précédente conservée':''}{r.old_value&&r.new_value?' → ':''}{r.new_value?'Nouvelle valeur conservée':''}</small>},
    ]}/><Pagination {...page} onChange={load}/></section>
  </>;
};

// ===== التقارير المالية: مداخيل / مصاريف / أرباح =====
const ReportsPage:React.FC<{canWrite:boolean}>=({canWrite})=>{
  const today=new Date().toISOString().slice(0,10);const monthStart=`${today.slice(0,7)}-01`;
  const [from,setFrom]=useState(monthStart);const [to,setTo]=useState(today);
  const [report,setReport]=useState<any>(null);const [expenses,setExpenses]=useState<any[]>([]);const [ayx,setAyx]=useState<any>(null);const [toast,setToast]=useState<any>(null);const [busy,setBusy]=useState(false);
  const [form,setForm]=useState({label:'',category:'OTHER',amountTnd:'',expenseDate:today,notes:''});
  const load=useCallback(async()=>{try{const[r,e,a]=await Promise.all([adminApi<any>(`/reports/finance?from=${from}&to=${to}`),adminApi<any>(`/expenses?from=${from}&to=${to}`),adminApi<any>('/zayrovix/stats')]);setReport(r.data);setExpenses(e.data||[]);setAyx(a.data);}catch(err:any){setToast({message:err.message,tone:'error'});}},[from,to]);
  useEffect(()=>{load();},[load]);
  const add=async()=>{setBusy(true);try{await adminApi('/expenses',{method:'POST',body:JSON.stringify({...form,amountTnd:Number(form.amountTnd)})});setForm({label:'',category:'OTHER',amountTnd:'',expenseDate:today,notes:''});await load();setToast({message:'Dépense enregistrée.',tone:'success'});}catch(e:any){setToast({message:e.message,tone:'error'});}finally{setBusy(false);}};
  const remove=async(id:string)=>{try{await adminApi(`/expenses/${id}`,{method:'DELETE'});await load();}catch(e:any){setToast({message:e.message,tone:'error'});}};
  const maxMonthly=Math.max(1,...((report?.monthly||[]) as any[]).flatMap(m=>[m.income,m.expenses]));
  return <><PageHeader title="Rapports financiers" description="Indicateurs opérationnels : paiements confirmés et dépenses saisies. Ce rapport n’est pas un résultat comptable." action={<div className="admin-report-range"><input type="date" value={from} aria-label="Début de la période" title="Début de la période" onChange={e=>setFrom(e.target.value)}/><span>→</span><input type="date" value={to} aria-label="Fin de la période" title="Fin de la période" onChange={e=>setTo(e.target.value)}/></div>}/>
  {report&&<div className="admin-kpi-grid">
    <section className="admin-kpi"><span>Paiements confirmés</span><strong className="is-income">{formatMoney(report.income)}</strong><small>{report.incomeCount} paiement(s) enregistré(s)</small></section>
    <section className="admin-kpi"><span>Dépenses</span><strong className="is-expense">{formatMoney(report.expenses)}</strong><small>{report.expensesCount} ligne(s)</small></section>
    <section className="admin-kpi"><span>Écart opérationnel</span><strong className={report.profit>=0?'is-income':'is-expense'}>{formatMoney(report.profit)}</strong><small>Paiements confirmés − dépenses saisies</small></section>
    <section className="admin-kpi"><span>Acomptes en attente</span><strong>{formatMoney(report.pendingDeposits?.total)}</strong><small>{report.pendingDeposits?.count} commande(s) non confirmée(s)</small></section>
  </div>}
  <div className="admin-report-grid">
    <section className="admin-card"><CardTitle title="6 derniers mois" subtitle="Paiements confirmés et dépenses saisies (TND)"/><div className="admin-chart">{((report?.monthly||[]) as any[]).map(m=><div key={m.month} className="admin-chart-col"><div className="admin-chart-bars"><i className="is-income" style={{height:`${Math.max(2,Math.round((m.income/maxMonthly)*110))}px`}} title={`Revenus ${formatMoney(m.income)}`}/><i className="is-expense" style={{height:`${Math.max(2,Math.round((m.expenses/maxMonthly)*110))}px`}} title={`Dépenses ${formatMoney(m.expenses)}`}/></div><span>{m.month.slice(5)}/{m.month.slice(2,4)}</span></div>)}<div className="admin-chart-legend"><i className="is-income"/>Revenus<i className="is-expense"/>Dépenses</div></div></section>
      <section className="admin-card"><CardTitle title="Dépenses par catégorie" subtitle="Période sélectionnée"/><div className="admin-settings-list">{((report?.expensesByCategory||[]) as any[]).length===0&&<p className="admin-block-small">Aucune dépense sur la période.</p>}{((report?.expensesByCategory||[]) as any[]).map(row=><div key={row.category} className="admin-cat-row"><span>{({ADS:'Publicité',SHIPPING:'Transport',STOCK:'Stock',SERVICES:'Services',SALARIES:'Salaires',FEES:'Frais',OTHER:'Autres'} as any)[row.category]||row.category}</span><strong>{formatMoney(row.total)}</strong></div>)}</div></section>
      {ayx&&<section className="admin-card"><CardTitle title="ZAYROVIX Lens · 7 derniers jours" subtitle="Usage du scan produit (image / lien / QR) — données anonymes"/>
        {ayx.providers&&<div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}>
          <Badge tone={ayx.providers.vision?.configured?'success':'warning'}>{ayx.providers.vision?.configured?<CheckCircle2 size={16}/>:<AlertCircle size={16}/>} AI Core Vision : {ayx.providers.vision?.configured?'Prix et compréhension actifs':'Fournisseur non configuré'}</Badge>
          <Badge tone={ayx.providers.visualSearch?.configured?'success':'warning'}>{ayx.providers.visualSearch?.configured?<CheckCircle2 size={16}/>:<AlertCircle size={16}/>} Google Lens : {ayx.providers.visualSearch?.configured?'SerpApi configuré · produits visuels actifs':'Clé manquante — SERPAPI_KEY'}</Badge>
          <Badge tone={ayx.providers.search?.configured?'success':'warning'}>{ayx.providers.search?.configured?<CheckCircle2 size={16}/>:<AlertCircle size={16}/>} Recherche produits : {ayx.providers.search?.configured?(ayx.providers.search?.serpApiConfigured?`SerpApi Shopping principal${ayx.providers.search?.aiCoreConfigured?' · AI Core secours':''}`:'AI Core secours actif'):'Fournisseur non configuré'}</Badge>
        </div>}
        <div className="admin-kpi-grid" style={{marginBottom:12}}>
          <section className="admin-kpi"><span>Analyses</span><strong>{ayx.last7d.total}</strong><small className="flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-1"><Camera size={12} />{ayx.last7d.image}</span><span className="inline-flex items-center gap-1"><Link2 size={12} />{ayx.last7d.url}</span><span className="inline-flex items-center gap-1"><Grid size={12} />{ayx.last7d.qr}</span></small></section>
          <section className="admin-kpi"><span>Taux de correspondance</span><strong className="is-income">{ayx.last7d.matchRate}%</strong><small>{ayx.last7d.withCandidates} avec résultats</small></section>
          <section className="admin-kpi"><span>Produits confirmés</span><strong>{ayx.last7d.chosen}</strong><small>choix client après analyse</small></section>
        </div>
        <div className="admin-settings-list">
          {(ayx.topBrands||[]).length===0&&(ayx.topQueries||[]).length===0&&<p className="admin-block-small">Aucune analyse sur la période.</p>}
          {(ayx.topBrands||[]).map((row:any)=><div key={row.brand} className="admin-cat-row"><span>Marque : {row.brand}</span><strong>×{row.count}</strong></div>)}
          {(ayx.topQueries||[]).map((row:any)=><div key={row.query} className="admin-cat-row"><span className="admin-block-small" style={{maxWidth:'70%'}}>{row.query}</span><strong>×{row.count}</strong></div>)}
        </div>
      </section>}
  </div>
  <div className="admin-report-grid">
    <section className="admin-card"><CardTitle title="Nouvelle dépense" subtitle="Enregistrez vos charges pour un bénéfice exact"/>{canWrite?<Form onSubmit={e=>{e.preventDefault();add();}}><Field label="Libellé" required full><input value={form.label} onChange={e=>setForm({...form,label:e.target.value})} required placeholder="Ex : Campagne Facebook Ads"/></Field><div className="admin-form-row"><Field label="Catégorie" full><Select value={form.category} onChange={e=>setForm({...form,category:e.target.value})} options={options(['ADS','SHIPPING','STOCK','SERVICES','SALARIES','FEES','OTHER'])}/></Field><Field label="Montant (TND)" required full><input type="number" min="0.001" step="0.001" value={form.amountTnd} onChange={e=>setForm({...form,amountTnd:e.target.value})} required/></Field></div><div className="admin-form-row"><Field label="Date" full><input type="date" value={form.expenseDate} onChange={e=>setForm({...form,expenseDate:e.target.value})} required/></Field><Field label="Notes" full><input value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></Field></div><Button busy={busy} type="submit">Ajouter la dépense</Button></Form>:<p className="admin-block-small">Lecture seule pour votre rôle.</p>}</section>
    <section className="admin-card"><CardTitle title="Dépenses de la période" subtitle={`${expenses.length} ligne(s)`}/><div className="admin-settings-list">{expenses.length===0&&<p className="admin-block-small">Aucune dépense.</p>}{expenses.map(row=><div key={row.id} className="admin-cat-row"><span><strong>{row.label}</strong><small className="admin-block-small">{row.expense_date} · {({ADS:'Publicité',SHIPPING:'Transport',STOCK:'Stock',SERVICES:'Services',SALARIES:'Salaires',FEES:'Frais',OTHER:'Autres'} as any)[row.category]||row.category}{row.notes?` · ${row.notes}`:''}</small></span><span className="admin-cat-amount">{formatMoney(row.amount_tnd)}{canWrite&&<Button variant="ghost" onClick={()=>remove(row.id)}>Suppr.</Button>}</span></div>)}</div></section>
  </div>{toast&&<Toast {...toast}/>}</>;
};

// ===== قسم التطوير: ثيم المنصة بالكامل + القنوات + نص الفوتر =====
const THEME_PRESETS=[
  {id:'noir',label:'Noir ZAYROVI',primary:'#111318',primaryDark:'#050505',primaryLight:'#3f3f46',accent:'#0a0a0a',gradient:'linear-gradient(135deg,#050505 0%,#111318 100%)',font:FONT_STACK},
  {id:'nuit',label:'Bleu nuit',primary:'#2563eb',primaryDark:'#1d4ed8',primaryLight:'#60a5fa',accent:'#0a0a0a',gradient:'linear-gradient(135deg,#0b1e4b 0%,#2563eb 100%)',font:FONT_STACK},
  {id:'emeraude',label:'Émeraude',primary:'#059669',primaryDark:'#047857',primaryLight:'#34d399',accent:'#0a0a0a',gradient:'linear-gradient(135deg,#064e3b 0%,#059669 100%)',font:FONT_STACK},
  {id:'framboise',label:'Framboise',primary:'#db2777',primaryDark:'#be185d',primaryLight:'#f472b6',accent:'#0a0a0a',gradient:'linear-gradient(135deg,#500724 0%,#db2777 100%)',font:FONT_STACK},
  {id:'sable',label:'Sable doré',primary:'#b45309',primaryDark:'#92400e',primaryLight:'#d97706',accent:'#0a0a0a',gradient:'linear-gradient(135deg,#431407 0%,#b45309 100%)',font:FONT_STACK},
  {id:'charbon',label:'Charbon chic',primary:'#334155',primaryDark:'#1e293b',primaryLight:'#64748b',accent:'#0a0a0a',gradient:'linear-gradient(135deg,#0f172a 0%,#334155 100%)',font:FONT_STACK},
];
const FONT_OPTIONS=[{value:FONT_STACK,label:'ZAYROVI A — identité verrouillée'}];
const DesignPage:React.FC<{canWrite:boolean}>=({canWrite})=>{
  const [rows,setRows]=useState<any[]>([]);const [theme,setTheme]=useState<any>(THEME_PRESETS[0]);const [footerAbout,setFooterAbout]=useState('');
  const [channels,setChannels]=useState({facebook:'',instagram:'',tiktok:'',whatsapp:''});
  const [toast,setToast]=useState<any>(null);const [busy,setBusy]=useState(false);
  const parseJson=(v:any)=>{try{return typeof v==='string'?JSON.parse(v):v;}catch{return null;}};
  const load=()=>adminApi<any>('/settings').then(r=>{setRows(r.data);
    const find=(key:string)=>r.data.find((row:any)=>row.setting_key===key);
    const t=parseJson(find('site_theme')?.setting_value);if(t&&t.primary)setTheme({preset:'custom',ink:'#1d2130',...t,font:FONT_STACK});
    setFooterAbout(String(find('footer_about')?.setting_value??''));
    setChannels({facebook:String(find('facebook_url')?.setting_value??''),instagram:String(find('instagram_url')?.setting_value??''),tiktok:String(find('tiktok_url')?.setting_value??''),whatsapp:String(find('whatsapp_url')?.setting_value??'')});
  });
  useEffect(()=>{load();},[]);
  const saveRow=(key:string,value:any)=>{const row=rows.find((r:any)=>r.setting_key===key);if(!row)return Promise.resolve();return adminApi(`/settings/${row.id}`,{method:'PUT',body:JSON.stringify({value})});};
  const save=async()=>{setBusy(true);try{await Promise.all([saveRow('site_theme',theme),saveRow('footer_about',footerAbout),saveRow('facebook_url',channels.facebook),saveRow('instagram_url',channels.instagram),saveRow('tiktok_url',channels.tiktok),saveRow('whatsapp_url',channels.whatsapp)]);await load();setToast({message:'Design publié — la boutique adopte le nouveau thème (rechargement des pages).',tone:'success'});}catch(e:any){setToast({message:e.message,tone:'error'});}finally{setBusy(false);}};
  const applyPreset=(preset:any)=>setTheme({...theme,...preset,preset:preset.id});
  return <><PageHeader title="Développement & design" description="Palette officielle ZAYROVI : 50 % blanc · 35 % noir · 5 % gris clair · violet ≈ 3 % (2 % violet électrique + 1 % violet clair), réservé à l’action. Zayrovi Extracted Sans + Noto Sans Arabic unifient latin et arabe." action={canWrite?<Button busy={busy} onClick={save}>Publier le design</Button>:undefined}/>
  <div className="admin-report-grid">
    <section className="admin-card"><CardTitle title="Modèles prêts" subtitle="Choisissez un modèle, personnalisez ensuite ses couleurs"/><div className="admin-theme-grid">{THEME_PRESETS.map(preset=><button key={preset.id} type="button" disabled={!canWrite} className={`admin-theme-card ${theme.preset===preset.id?'is-active':''}`} onClick={()=>applyPreset(preset)}><i style={{background:preset.gradient}}/><span>{preset.label}</span><small>{preset.primary} · {preset.accent}</small></button>)}</div>
    <div className="admin-form-row" style={{marginTop:16}}><Field label="Couleur principale" full><input type="color" value={theme.primary} disabled={!canWrite} onChange={e=>setTheme({...theme,preset:'custom',primary:e.target.value})}/></Field><Field label="Accent (promos)" full><input type="color" value={theme.accent} disabled={!canWrite} onChange={e=>setTheme({...theme,preset:'custom',accent:e.target.value})}/></Field><Field label="Police" full><Select disabled value={FONT_STACK} onChange={e=>setTheme({...theme,preset:'custom',font:FONT_STACK})} options={FONT_OPTIONS}/></Field></div>
    <div className="admin-theme-preview" style={{background:theme.gradient}}><strong>Boutique ZAYROVI</strong><span>50 % blanc · 35 % noir · 5 % gris · violet ≈ 3 %</span><button style={{background:theme.accent,color:'#fff'}} type="button">CTA</button></div></section>
    <section className="admin-card"><CardTitle title="Canaux & pied de page" subtitle="Liens affichés dans la section « Nos canaux » du site"/><div className="admin-settings-list">
      <Field label="Facebook" full><input disabled={!canWrite} value={channels.facebook} onChange={e=>setChannels({...channels,facebook:e.target.value})} placeholder="https://facebook.com/zayrovi"/></Field>
      <Field label="Instagram" full><input disabled={!canWrite} value={channels.instagram} onChange={e=>setChannels({...channels,instagram:e.target.value})} placeholder="https://instagram.com/zayrovi"/></Field>
      <Field label="TikTok" full><input disabled={!canWrite} value={channels.tiktok} onChange={e=>setChannels({...channels,tiktok:e.target.value})} placeholder="https://tiktok.com/@zayrovi"/></Field>
      <Field label="WhatsApp" full><input disabled={!canWrite} value={channels.whatsapp} onChange={e=>setChannels({...channels,whatsapp:e.target.value})} placeholder="https://wa.me/21600000000"/></Field>
      <Field label="Texte du pied de page" full><textarea rows={4} disabled={!canWrite} value={footerAbout} onChange={e=>setFooterAbout(e.target.value)}/></Field>
    </div></section>
  </div>{toast&&<Toast {...toast}/>}</>;
};

/**
 * P3 — الاستبدال الكامل: `AdminSectionHost` هو سجل الشاشات الحقيقية فقط (بدون أي إطار)؛
 * الإطار هو الشل v6 المعتمد، والجلسة (روابط العمق، الصلاحيات، اللغة) في `BackOfficeSession`.
 * حل الشاشة لم يتغير، شاشة بشاشة — صفر مساس بالمنطق.
 */
/**
 * P3 — الاستبدال الكامل (توجيه المالك «Shell قديم يحذف ويعوض كله بل جديد» 03/12):
 * سجل الشاشات الحقيقية يبقى حرفياً كما كان (صفر مساس بالمنطق) — فقط الإطار القديم
 * حُذف؛ الشاشات تُستضاف الآن داخل الشل v6 المعتمد عبر BackOfficeSession.
 */
const AdminSectionHost:React.FC<{ctx:BackOfficeRenderContext;user:UserIdentity}>=({ctx,user})=>{
  const { descriptorFor } = useBackOffice();
  const session = useBackOfficeSession();
  {
    const {section,requestedReview,focusedRecord,pendingMagazineDraft,openMagazineDraft,clearPendingMagazineDraft,can:has}=ctx;
  let page:React.ReactNode;if(section==='dashboard')page=<DashboardPage navigate={ctx.navigate}/>;else if(section==='news')page=<MagazinePage canWrite={has('content:write')} pendingDraftId={pendingMagazineDraft||undefined} onPendingHandled={clearPendingMagazineDraft}/>;else if(section==='magazine-agent')page=<MagazineAgentPage canWrite={has('content:write')} onOpenMagazine={openMagazineDraft}/>;else if(section==='hero')page=<HeroSlidesManagePage canWrite={has('content:write')}/>;else if(section==='stories')page=<StoriesStudioPage canWrite={has('content:write')}/>;else if(resources[section])page=<ContentPage resource={section} canWrite={has(resources[section].permission)}/>;else if(section==='arrival-ingestion')page=<ArrivalIngestionPage canWrite={has('orders:write')} canManageStores={has('settings:write')} initialStatus={requestedReview}/>;else if(section==='orders')page=<OrdersPage canWrite={has('orders:write')} canPay={has('payments:write')} initialStatus={requestedReview||undefined} focusedId={focusedRecord||undefined}/>;else if(section==='lens-requests')page=<LensRequestsPage canWrite={has('orders:write')} requestedId={requestedReview||undefined}/>;else if(section==='assistant-support')page=<AssistantSupportPage canWrite={has('orders:write')} requestedId={focusedRecord || (requestedReview !== 'PENDING' ? requestedReview : undefined)} initialStatus={requestedReview === 'PENDING' ? 'PENDING' : undefined}/>;else if(section==='lens-section')page=<LensSectionPage canWrite={has('content:write')}/>;else if(section==='home-sections')page=<HomeSectionsPage canWrite={has('content:write')}/>;else if(section==='zayrovi-highlights')page=<ZayroviHighlightsStudio canWrite={has('content:write')}/>;else if(section==='zayrovi-news')page=<ZayroviNewsStudio canWrite={has('content:write')}/>;else if(section==='home-featured')page=<div className="admin-grid"><HomeFeaturedPage canWrite={has('content:write')}/><BlackFridayStudio canWrite={has('content:write')} canPrice={has('pricing:write')}/></div>;else if(section==='social')page=<SocialAdminPage canWrite={has('content:write')}/>;else if(section==='lens-lab')page=<LensLabPage/>;else if(section==='ai-discovery')page=<AiDiscoveryPage/>;else if(section==='zsourcing-console')page=<ZSourcingConsolePage/>;else if(section==='customers')page=<CustomersPage canWrite={has('orders:write')}/>;else if(section==='pricing')page=<PricingPage canWrite={has('pricing:write')}/>;else if(section==='promos')page=<PromosPage canWrite={has('pricing:write')}/>;else if(section==='reports')page=<FinanceWorkspace navigate={ctx.navigate} canRead={has('reports:read')} canWrite={has('reports:write')} renderReports={() => <ReportsPage canWrite={has('reports:write')}/>}/>;else if(section==='interface')page=<InterfaceStudio canWrite={has('settings:write')}/>;else if(section==='design')page=<DesignPage canWrite={has('settings:write')}/>;else if(section==='settings')page=<SettingsPage canWrite={has('settings:write')}/>;else if(section==='users')page=<UsersPage/>;else if(section==='audit')page=<AuditPage/>;else if(section==='catalogue-products')page=<CatalogueProductsPage/>;else if(section==='catalogue-categories')page=<CatalogueCategoriesPage/>;else if(section==='catalogue-brands')page=<CatalogueBrandsPage/>;else if(section==='erp-employees')page=<ErpEmployeesPage canManage={has('users:write')}/>;else if(section==='erp-organization')page=<ErpOrganizationPage canManage={has('users:write')}/>;else if(section==='erp-permissions')page=<ErpPermissionsPage canManage={has('users:write')} role={user.role}/>;else if(section==='erp-audit')page=<ErpAuditPage onOpenLegacy={()=>ctx.navigate('audit')}/>;else if(section==='erp-events')page=<ErpEventsPage/>;else if(section==='erp-environment')page=<ErpEnvironmentPage canInspect={has('settings:read')} onNavigate={ctx.navigate}/>;
    // P0 — البناية الواحدة الذكية: غرفة التحكم تُستضاف في الشل المعتمد بحصرها على دور
    // SUPER_ADMIN (الصلاحية هي التي ترسم) — نفس المكونات الحية ونفس الAPI، صفر مساس بالخلفية.
    else if(section==='superadmin')page=String(user.role||'').toUpperCase()==='SUPER_ADMIN'?<SuperAdminConsole userName={user.name||'Super Admin'} onLogout={()=>{void session.onLogout();}}/>:<ZcPermissionGate permission="SUPER_ADMIN" text="غرفة التحكم وحوكمة المنصة"/>;
    // ── Organisation « 16 systèmes » (ordre MALK 30/11) : agrégats/cadres au-dessus des
    // capacités existantes — aucune opération factice (D01/D07/D08 documentés côté écran).
    else if(section==='control')page=<ControlPage navigate={ctx.navigate}/>;
    else if(section==='logistics')page=<LogisticsPage navigate={ctx.navigate}/>;
    else if(section==='merchant-ops')page=<MerchantOpsPage navigate={ctx.navigate}/>;
    else if(section==='ads-ops')page=<AdsOpsPage navigate={ctx.navigate}/>;
    else if(section==='intelligence')page=<IntelligencePage navigate={ctx.navigate}/>;
    else if(section==='platform-ops')page=<PlatformOpsPage navigate={ctx.navigate}/>;
    else if(section==='inventory')page=<InventoryStockPage/>;
    else if(section==='inventory-movements')page=<InventoryMovementsPage/>;
    else if(section==='inventory-stocktakes')page=<InventoryStocktakesPage/>;
    // P2.3 — Achats : la liste des fournisseurs EST le descripteur serveur (ResourceWorkspace),
    // les commandes et les réceptions sont des écrans métier qui appellent le même moteur.
    else if(section==='purchasing')page=<PurchasingSuppliersPage/>;
    else if(section==='purchasing-orders')page=<PurchasingOrdersPage/>;
    else if(section==='purchasing-receipts')page=<PurchasingReceiptsPage/>;
    else if(section==='aywebs-purchases')page=<AyWebsPurchaseQueuePage canWrite={has('orders:write')} canControlCapture={has('payments:write')} requestedId={requestedReview||undefined}/>;
    // E5 — CRM 360 : tableau de bord + cinq écrans métier. La navigation reste `commerce:read`,
    // chaque action d'écriture est décidée par l'écran lui-même via `/crm/meta` (grants `crm360:*`).
    else if(section==='crm-dashboard')page=<CrmDashboardPage/>;
    else if(section==='crm-parties')page=<CrmPartiesPage/>;
    else if(section==='crm-contacts')page=<CrmContactsPage/>;
    else if(section==='crm-activities')page=<CrmActivitiesPage/>;
    else if(section==='crm-tasks')page=<CrmTasksPage/>;
    else if(section==='crm-issues')page=<CrmIssuesPage/>;
    // P2.2 — premier écran métier servi par `ResourceWorkspace` : la liste de stock n'a pas
    // de page dédiée, elle EST le descripteur serveur (colonnes, tri, droits, audit).
    else { const descriptor = descriptorFor(section); if (descriptor?.surface === 'framework') page = <ResourceWorkspace descriptor={descriptor} />; }
    return page;
  }
};

export const AdminApp:React.FC=()=>{
  const[user,setUser]=useState<UserIdentity|null>(null);const[loading,setLoading]=useState(true);
  // Le titre de l'onglet : la console s'annonce comme console, pas avec le titre marketing du site.
  useEffect(()=>{
    const previous=document.title;document.title='ZAYROVI Workspace (Management)';
    return()=>{document.title=previous;};
  },[]);
  useEffect(()=>{
    let active=true;
    const resetExpiredSession=()=>{if(active){setUser(null);setLoading(false);}};
    window.addEventListener(ADMIN_SESSION_EXPIRED_EVENT,resetExpiredSession);
    loadIdentity().then((identity)=>{if(active)setUser(identity);}).catch((e)=>{if(!(e instanceof ApiError&&e.status===401))console.warn(e);}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;window.removeEventListener(ADMIN_SESSION_EXPIRED_EVENT,resetExpiredSession);};
  },[]);
  if(loading)return <div className="admin-boot"><img src="/media/logo-zayrovi-loading.svg?v=10.1" alt="" className="ay-boot-mark" style={{width:52,height:52,objectFit:'contain'}} /><span/></div>;
  if(!user)return <WorkspacesLockLogin onAuthenticated={setUser}/>;
  // Un seul provider pour tout le back office : contexte, navigation et descripteurs partagés.
  const renderSection=(ctx:BackOfficeRenderContext)=> <AdminSectionHost ctx={ctx} user={user}/>;
  return (
    <BackOfficeProvider>
      <BackOfficeSession identity={user} onLogout={async()=>{await logout();setUser(null);}}>
        <V6Workspace renderSection={renderSection}/>
      </BackOfficeSession>
    </BackOfficeProvider>
  );
};

/* الشل v6 هو الشل الوحيد — لا toggle ولا راية: حُذفا بأمر المالك (الاستبدال الكامل). */

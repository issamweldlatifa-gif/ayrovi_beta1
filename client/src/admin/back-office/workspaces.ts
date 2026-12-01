import type { BackOfficeNavigation, BackOfficeNavItem } from './framework';
import type { OfficeIconName } from '../../design/admin/OfficeIcon';

/**
 * Carte cible « 12 espaces de travail » — ZAYROVI Workspace (Management),
 * قرار المالك رقم 3 (26/11) : WS01 Command Center · WS02 Commerce · WS03 Finance ·
 * WS04 Catalogue · WS05 Inventory · WS06 Purchasing · WS07 Logistics & Shipping ·
 * WS08 CRM & Customer Care · WS09 Discovery & Sourcing · WS10 Content & Social
 * Commerce · WS11 Analytics & Intelligence · WS12 Platform Operations.
 *
 * Portail UNIQUE, aucune application ni serveur séparé (Q01/DEC-023) ; l'appartenance à un
 * espace est de la PRÉSENTATION seule : elle ne crée jamais une route ni un grant. La charge
 * utile du serveur reste la seule source des destinations visibles ; un écran non classé
 * reste atteignable via le repli « Autres outils ». Les écrans transverses peuvent apparaître
 * comme liens dans plusieurs espaces — l'écriture appelle toujours le système propriétaire.
 * Les systèmes indépendants (Z Sourcing, Z Lens, ZPIC, AYWEBS, CLEAN-AI Core, Commerce Core,
 * Purchasing, Finance, Logistics, CRM) gardent leur exécution : « zsourcing-console » reste
 * un LIEN vers l'espace Z Sourcing autonome — aucune fusion avec Purchasing ni Z Lens, aucun
 * transfert du moteur. Les cadres marchands/publicité (D07/D08) restent non exécutables :
 * leurs écrans sont classés sans créer la moindre opération nouvelle.
 */
export type OfficeWorkspaceKey =
  | 'overview' | 'commerce' | 'finance' | 'catalogue' | 'inventory' | 'purchasing'
  | 'logistics' | 'crm' | 'discovery' | 'cms' | 'intelligence' | 'platform' | 'other';

export type OfficeLanguage = 'fr' | 'ar';
export const officeText = (lang: OfficeLanguage, fr: string, ar: string) => lang === 'ar' ? ar : fr;

const workspaces: Array<{ key: OfficeWorkspaceKey; fr: string; ar: string; sections: string[] }> = [
  // WS01 — مركز القيادة (dashboard + Control) : lecture exécutive, aucune écriture métier.
  { key: 'overview', fr: 'Command Center', ar: 'مركز القيادة', sections: ['dashboard', 'control'] },
  // WS02 — التجارة والطلبات والتسعير : les actions d'argent restent appelées chez leurs propriétaires.
  { key: 'commerce', fr: 'Commerce', ar: 'التجارة', sections: ['orders', 'pricing', 'promos', 'merchant-ops'] },
  // WS03 — المالية والمدفوعات : proofs/actions de paiement restent dans l'écran orders propriétaire.
  { key: 'finance', fr: 'Finance', ar: 'المالية', sections: ['reports'] },
  // WS04 — الكتالوج : identités produit ; les écrans historiques products/brands restent conservés.
  { key: 'catalogue', fr: 'Catalogue', ar: 'الكتالوج', sections: ['catalogue-products', 'catalogue-categories', 'catalogue-brands', 'products', 'brands'] },
  // WS05 — المخزون : quantités possédées, mouvements, inventaires.
  { key: 'inventory', fr: 'Inventory', ar: 'المخزون', sections: ['inventory', 'inventory-movements', 'inventory-stocktakes'] },
  // WS06 — المشتريات والموردون : AYWEBS reste un système indépendant — son écran est un lien de suivi.
  { key: 'purchasing', fr: 'Purchasing', ar: 'المشتريات', sections: ['purchasing', 'purchasing-orders', 'purchasing-receipts', 'aywebs-purchases'] },
  // WS07 — اللوجستيك والشحن : regroupement SANS fusion — suivi des arrivages et de la préparation.
  { key: 'logistics', fr: 'Logistics & Shipping', ar: 'اللوجستيك والشحن', sections: ['logistics', 'arrival-ingestion'] },
  // WS08 — العملاء ورعاية الحرفاء : liaison DEC-020, jamais de fusion par téléphone.
  { key: 'crm', fr: 'CRM & Customer Care', ar: 'العملاء ورعاية الحرفاء', sections: ['customers', 'assistant-support', 'crm-dashboard', 'crm-parties', 'crm-contacts', 'crm-activities', 'crm-tasks', 'crm-issues'] },
  // WS09 — الاكتشاف والتوريد : Z Sourcing espace autonome (lien seul), Z Lens distinct, aucun mélange d'exécution.
  { key: 'discovery', fr: 'Discovery & Sourcing', ar: 'الاكتشاف والتوريد', sections: ['discovery-sources', 'discovery-markets', 'zsourcing-console', 'lens-lab', 'lens-requests', 'ai-discovery'] },
  // WS10 — المحتوى والتجارة الاجتماعية : pas de checkout nouveau ni d'Ads implicite (D08 cadre).
  { key: 'cms', fr: 'Content & Social Commerce', ar: 'المحتوى والتجارة الاجتماعية', sections: ['zayrovi-news', 'zayrovi-highlights', 'news', 'magazine-agent', 'social', 'stories', 'hero', 'home-featured', 'home-sections', 'public-nav', 'lens-section', 'arrivals', 'promotions', 'interface', 'design', 'ads-ops'] },
  // WS11 — التحليلات والذكاء : مظلة تنقّل — liens vers les unités, aucun transfert de propriété.
  { key: 'intelligence', fr: 'Analytics & Intelligence', ar: 'التحليلات والذكاء', sections: ['intelligence', 'assistant'] },
  // WS12 — تشغيل المنصّة : identité, gouvernance, audit, diagnostic — ne lance ni backup ni provider payant.
  { key: 'platform', fr: 'Platform Operations', ar: 'تشغيل المنصّة', sections: ['users', 'erp-permissions', 'erp-employees', 'erp-organization', 'erp-audit', 'audit', 'erp-events', 'erp-environment', 'settings', 'platform-ops'] },
];

/** Les douze espaces de la carte cible (قرار 3) — l'ordre du registre est l'ordre du rail. */
export const SYSTEM_WORKSPACE_COUNT = 12;

export function buildOfficeWorkspaces(groups: BackOfficeNavigation['groups']) {
  const remaining = new Map(groups.flatMap(group => group.items).filter(item => item.permitted).map(item => [item.section, item]));
  const organized = workspaces.map(({ sections, ...workspace }) => ({ ...workspace, items: sections.flatMap(section => {
    const item = remaining.get(section);
    remaining.delete(section);
    return item ? [item] : [];
  }) }));
  if (remaining.size) organized.push({ key: 'other' as OfficeWorkspaceKey, fr: 'Autres outils', ar: 'أدوات أخرى', items: [...remaining.values()] });
  return organized.filter(group => group.items.length > 0);
}

/** Équipes connectées : rattachement par espace — présentation, jamais un grant. */
export const TEAM_BY_WORKSPACE: Partial<Record<OfficeWorkspaceKey, 'crm' | 'erp' | 'finance' | 'cms' | 'admin'>> = {
  crm: 'crm', commerce: 'erp', inventory: 'erp', purchasing: 'erp', logistics: 'erp',
  finance: 'finance', cms: 'cms', platform: 'admin',
};

const arabic: Record<string, string> = {
  dashboard: 'لوحة القيادة', control: 'القيادة التنفيذية — قراءة فقط', logistics: 'الوصول والتجهيز والتسليم',
  'merchant-ops': 'التجار — مستقبلية (حدود D07)', 'ads-ops': 'الإعلانات — مستقبلية (حدود D08)',
  intelligence: 'مظلة البيانات والذكاء', 'platform-ops': 'التشغيل وخدمات المنصّة',
  'crm-dashboard': 'ملخّص العلاقات', customers: 'الحرفاء', 'crm-parties': 'ملفات الحرفاء والشركاء',
  'crm-contacts': 'جهات الاتصال', 'crm-activities': 'الأنشطة', 'crm-tasks': 'المهام والمتابعة', 'crm-issues': 'الشكاوى',
  'assistant-support': 'الدعم', 'lens-requests': 'طلبات Lens', 'arrival-ingestion': 'متابعة الشحنات والمستندات',
  orders: 'الطلبات والفواتير', reports: 'التقارير والمعاملات', 'aywebs-purchases': 'مشتريات AYWEBs', 'catalogue-products': 'المنتجات',
  'catalogue-categories': 'الأصناف', 'catalogue-brands': 'العلامات التجارية', inventory: 'المخزون',
  'inventory-movements': 'حركة المخزون', 'inventory-stocktakes': 'الجرد', purchasing: 'المزوّدون',
  'purchasing-orders': 'أوامر الشراء', 'purchasing-receipts': 'الاستلام', pricing: 'الأسعار والصرف', promos: 'العروض',
  'erp-employees': 'الموظّفون', 'erp-organization': 'المؤسسة', news: 'مجلتي', 'magazine-agent': 'وكيل مجلتي',
  social: 'المنشورات وReels', stories: 'القصص الرسمية', hero: 'الواجهة الرئيسية', 'home-featured': 'غلاف الواجهة',
  'home-sections': 'أقسام الواجهة السابقة', 'public-nav': 'روابط الواجهة السابقة', 'lens-section': 'قسم Lens',
  arrivals: 'الشحنات المنشورة', promotions: 'العروض المنشورة', interface: 'واجهتي', design: 'التصميم',
  products: 'المنتجات (الشاشة السابقة)', brands: 'العلامات (الشاشة السابقة)', users: 'حسابات المستخدمين',
  'erp-permissions': 'الأدوار والصلاحيات', 'erp-audit': 'التدقيق الإداري', audit: 'سجل التدقيق', 'erp-events': 'الأحداث',
  'erp-environment': 'مركز الوحدات', settings: 'الإعدادات', assistant: 'المساعد الذكي', 'discovery-sources': 'مصادر الاكتشاف',
  'discovery-markets': 'الأسواق', 'lens-lab': 'مختبر Lens', 'ai-discovery': 'الاكتشاف الذكي',
};

const french: Record<string, string> = {
  control: 'Control — lecture exécutive', logistics: 'Arrivages & préparation', 'merchant-ops': 'Marchands — futur (cadre D07)',
  'ads-ops': 'Publicité — futur (cadre D08)', intelligence: 'Données & Intelligence — parapluie', 'platform-ops': 'Exploitation plateforme',
  'erp-environment': 'Centre des modules', orders: 'Commandes & factures', reports: 'Rapports & transactions', 'home-sections': 'Sections de l’accueil historique', 'public-nav': 'Navigation de l’interface historique',
};

export function officeItemLabel(item: Pick<BackOfficeNavItem, 'section' | 'label'>, lang: OfficeLanguage) {
  return (lang === 'ar' ? arabic[item.section] : french[item.section]) ?? item.label;
}

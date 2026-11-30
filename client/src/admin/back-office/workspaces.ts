import type { BackOfficeNavigation, BackOfficeNavItem } from './framework';
import type { OfficeIconName } from '../../design/admin/OfficeIcon';

/**
 * Organisation « 16 systèmes » — ZAYROVI Systems & Admin Workspace Map v0.1
 * (docs/refs/ZAYROVI-Systems-Admin-Map-v0.1, registers/03-proposed-admin-workspaces).
 *
 * Portail UNIQUE, aucune application ni serveur séparé (Q01/DEC-023) ; l'appartenance à un
 * espace est de la PRÉSENTATION seule : elle ne crée jamais une route ni un grant. La charge
 * utile du serveur reste la seule source des destinations visibles ; un écran non classé
 * reste atteignable via le repli « Autres outils ». Les écrans transverses peuvent apparaître
 * comme liens dans plusieurs espaces — l'écriture appelle toujours le système propriétaire.
 * WS12/WS13 sont des cadres futurs conditionnels (D07/D08) ; WS14 est un parapluie de
 * navigation qui ne transfère aucune propriété ; WS07 groupe sans fusionner les responsabilités.
 */
export type OfficeWorkspaceKey =
  | 'overview' | 'commerce' | 'finance' | 'catalogue' | 'inventory' | 'purchasing'
  | 'logistics' | 'crm' | 'discovery' | 'aywebs' | 'cms' | 'merchant' | 'ads' | 'intelligence'
  | 'admin' | 'platform' | 'other';

export type OfficeLanguage = 'fr' | 'ar';
export const officeText = (lang: OfficeLanguage, fr: string, ar: string) => lang === 'ar' ? ar : fr;

const workspaces: Array<{ key: OfficeWorkspaceKey; fr: string; ar: string; sections: string[] }> = [
  // WS01 — لوحة القيادة (SYS18) + hub Control (IS01) : lecture exécutive, aucune écriture métier.
  { key: 'overview', fr: 'Vue générale & Control', ar: 'لوحة القيادة والقيادة التنفيذية', sections: ['dashboard', 'control'] },
  // WS02 — التجارة والطلبات والتسعير (SYS03) : les actions d'argent restent appelées chez leurs propriétaires.
  { key: 'commerce', fr: 'Commerce & commandes', ar: 'التجارة والطلبات والتسعير', sections: ['orders', 'pricing', 'promos'] },
  // WS03 — المالية والمدفوعات (SYS04) : proofs/actions de paiement restent dans l'écran orders propriétaire.
  { key: 'finance', fr: 'Finance', ar: 'المالية والمدفوعات', sections: ['reports'] },
  // WS04 — الكتالوج (SYS02) : identités produit ; les écrans historiques products/brands restent conservés.
  { key: 'catalogue', fr: 'Catalogue', ar: 'الكتالوج', sections: ['catalogue-products', 'catalogue-categories', 'catalogue-brands', 'products', 'brands'] },
  // WS05 — المخزون (SYS05) : quantités possédées, mouvements, inventaires.
  { key: 'inventory', fr: 'Inventory', ar: 'المخزون', sections: ['inventory', 'inventory-movements', 'inventory-stocktakes'] },
  // WS06 — المشتريات والموردون (SYS06) : séparé de la commande client.
  { key: 'purchasing', fr: 'Purchasing', ar: 'المشتريات والموردون', sections: ['purchasing', 'purchasing-orders', 'purchasing-receipts'] },
  // WS07 — الوصول والتجهيز والتسليم (SYS07+SYS08) : regroupement SANS fusion — onglets et responsabilités distincts.
  { key: 'logistics', fr: 'Logistics', ar: 'الوصول والتجهيز والتسليم', sections: ['logistics', 'arrival-ingestion'] },
  // WS08 — العملاء والعلاقات والدعم (SYS09) : liaison DEC-020, jamais de fusion par téléphone.
  { key: 'crm', fr: 'CRM & support', ar: 'العملاء والعلاقات والدعم', sections: ['customers', 'crm-dashboard', 'crm-parties', 'crm-contacts', 'crm-activities', 'crm-tasks', 'crm-issues', 'assistant-support'] },
  // WS09 — الاكتشاف ومحركات البحث (SYS10..SYS14) : onglets distincts par moteur, aucun mélange d'exécution.
  { key: 'discovery', fr: 'Discovery', ar: 'الاكتشاف ومحركات البحث', sections: ['discovery-sources', 'discovery-markets', 'lens-lab', 'lens-requests', 'ai-discovery'] },
  // WS10 — عمليات AYWEBS (SYS15) : l'API existe plus largement que l'UI — l'écart reste déclaré.
  { key: 'aywebs', fr: 'AYWEBS Ops', ar: 'عمليات AYWEBS', sections: ['aywebs-purchases'] },
  // WS11 — المحتوى والمجلة والتجارة الاجتماعية (SYS16) : pas de checkout nouveau ni d'Ads implicite.
  { key: 'cms', fr: 'CMS & contenus', ar: 'المحتوى والمجلة والتجارة الاجتماعية', sections: ['zayrovi-news', 'zayrovi-highlights', 'news', 'magazine-agent', 'social', 'stories', 'hero', 'home-featured', 'home-sections', 'public-nav', 'lens-section', 'arrivals', 'promotions', 'interface', 'design'] },
  // WS12 — التجار، مستقبلية (SYS23/D07) : cadre conditionnel — aucune opération marchande exécutable.
  { key: 'merchant', fr: 'Merchant Ops (cadre)', ar: 'التجار — مستقبلية', sections: ['merchant-ops'] },
  // WS13 — الإعلانات، مستقبلية (SYS24/D08) : cadre conditionnel — pas une redésignation de promotions.
  { key: 'ads', fr: 'Ads Ops (cadre)', ar: 'الإعلانات — مستقبلية', sections: ['ads-ops'] },
  // WS14 — البيانات والذكاء، مظلة تنقّل (SYS17+SYS18+SYS21+SYS22) : liens vers les unités, aucun transfert de propriété.
  { key: 'intelligence', fr: 'Intelligence', ar: 'البيانات والذكاء — مظلة', sections: ['intelligence', 'assistant'] },
  // WS15 — الهوية والمؤسسة والحوكمة (SYS01+SYS20) : aucune publication automatique déduite des registres.
  { key: 'admin', fr: 'Administration', ar: 'الهوية والمؤسسة والحوكمة', sections: ['users', 'erp-permissions', 'erp-employees', 'erp-organization', 'erp-audit', 'audit', 'erp-environment'] },
  // WS16 — التشغيل وخدمات المنصّة (SYS19+SYS20) : diagnostic en lecture ; ne lance ni backup ni provider payant.
  { key: 'platform', fr: 'Platform Ops', ar: 'التشغيل وخدمات المنصّة', sections: ['platform-ops', 'erp-events', 'settings'] },
];

/** Les seize espaces de la carte v0.1 — l'ordre du registre est l'ordre du rail. */
export const SYSTEM_WORKSPACE_COUNT = 16;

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
  crm: 'crm', commerce: 'erp', inventory: 'erp', purchasing: 'erp', logistics: 'erp', aywebs: 'erp',
  finance: 'finance', cms: 'cms', admin: 'admin', platform: 'admin',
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

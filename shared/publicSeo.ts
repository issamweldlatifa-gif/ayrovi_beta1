/**
 * Contrat SEO public — une seule liste de pages, lue par le serveur ET le client.
 *
 * Historique du défaut : le `<head>` était écrit une fois pour toutes dans `index.html`, avec
 * `canonical = https://zayrovi.com/`. Comme l'application est une SPA servie par le même
 * `index.html`, `/arrivage`, `/gift-cards` et `/magazine` se déclaraient « copies de la
 * page d'accueil » — la pire instruction possible pour un moteur de recherche. Et toute
 * adresse inconnue recevait un `200` (soft-404) : le site répondait « tout va bien » même
 * pour une page qui n'existe pas.
 *
 * Ce module est la source unique : le client y lit le titre, la description et le robots de
 * la route affichée ; le serveur y lit les pages réelles (pour le 404) et les pages à
 * publier (pour le sitemap). Ajouter une page = une entrée ici, jamais trois listes à
 * tenir synchronisées — c'est précisément la triple divergence qui avait produit le défaut.
 */

export interface PublicSeoRoute {
  /** Chemin exact servi par le client (sans slash final). */
  path: string;
  titleFr: string;
  titleAr: string;
  descriptionFr: string;
  descriptionAr: string;
  /** Réelle mais jamais indexable : console d'administration, réinitialisation de mot de passe. */
  indexable: boolean;
  inSitemap: boolean;
  changeFrequency: 'daily' | 'weekly' | 'monthly';
  priority: number;
}

const HOME_TITLE_FR = 'ZAYROVI — Votre Shopping International en Dinars Tunisiens';
const HOME_TITLE_AR = 'زايروفي — تسوّقك العالمي بالدينار التونسي';
const HOME_DESCRIPTION_FR = "Découvrez et achetez n'importe quel produit du web mondial, directement en Dinars Tunisiens (DT) par photo ou lien, avec livraison dans les 24 gouvernorats.";
const HOME_DESCRIPTION_AR = 'اكتشف واشترِ أي منتج من الويب العالمي مباشرة بالدينار التونسي، بصورة أو برابط، مع توصيل إلى 24 ولاية.';

export const PUBLIC_SEO_ROUTES: readonly PublicSeoRoute[] = [
  {
    path: '/',
    titleFr: HOME_TITLE_FR,
    titleAr: HOME_TITLE_AR,
    descriptionFr: HOME_DESCRIPTION_FR,
    descriptionAr: HOME_DESCRIPTION_AR,
    indexable: true,
    inSitemap: true,
    changeFrequency: 'daily',
    priority: 1,
  },
  {
    path: '/aywebs',
    titleFr: 'AyWebs — shopping depuis le web avec ZAYROVI',
    titleAr: 'AyWebs — التسوق من الويب عبر زايروفي',
    descriptionFr: 'AyWebs est le point d’entrée ZAYROVI pour parcourir des boutiques externes et préparer des produits pour le panier ZAYROVI.',
    descriptionAr: 'AyWebs هي بوابة زايروفي لتصفح المتاجر الخارجية وتجهيز المنتجات لإضافتها إلى سلة زايروفي.',
    indexable: false,
    inSitemap: false,
    changeFrequency: 'weekly',
    priority: 0.1,
  },
  {
    path: '/arrivage',
    titleFr: 'Arrivage — nouvelles trouvailles ZAYROVI',
    titleAr: 'وصلات جديدة — أحدث اكتشافات زايروفي',
    descriptionFr: 'Les arrivages ZAYROVI : les produits fraîchement découverts, au prix transparent en dinars tunisiens, avec livraison dans toute la Tunisie.',
    descriptionAr: 'وصلات زايروفي: أحدث المنتجات المكتشفة بأسعار شفافة بالدينار التونسي مع التوصيل إلى كامل ولايات تونس.',
    indexable: true,
    inSitemap: true,
    changeFrequency: 'daily',
    priority: 0.8,
  },
  {
    path: '/gift-cards',
    titleFr: 'Gift & Cards — idées cadeaux ZAYROVI',
    titleAr: 'هدايا وبطاقات — أفكار هدايا زايروفي',
    descriptionFr: 'Idées cadeaux et cartes ZAYROVI : choisissez un cadeau du monde entier, payez en dinars et faites-le livrer partout en Tunisie.',
    descriptionAr: 'أفكار هدايا وبطاقات زايروفي: اختر هدية من العالم، وادفع بالدينار، ووصّلها إلى أي مكان في تونس.',
    indexable: true,
    inSitemap: true,
    changeFrequency: 'weekly',
    priority: 0.7,
  },
  {
    path: '/magazine',
    titleFr: 'Magazine — le journal ZAYROVI',
    titleAr: 'مجلة زايروفي',
    descriptionFr: "Le Magazine ZAYROVI : sélections, tendances et guides d'achat pour mieux choisir depuis la Tunisie.",
    descriptionAr: 'مجلة زايروفي: مختارات واتجاهات وأدلة شراء لاختيار أفضل من تونس.',
    indexable: true,
    inSitemap: true,
    changeFrequency: 'weekly',
    priority: 0.6,
  },
  {
    path: '/admin',
    titleFr: 'Administration — ZAYROVI',
    titleAr: 'لوحة الإدارة — زايروفي',
    descriptionFr: "Console d'administration ZAYROVI. Accès réservé.",
    descriptionAr: 'لوحة إدارة زايروفي. الدخول محصور بالمصرّح لهم.',
    indexable: false,
    inSitemap: false,
    changeFrequency: 'monthly',
    priority: 0.1,
  },
  {
    path: '/superadmin',
    titleFr: 'Super administration — ZAYROVI',
    titleAr: 'الإدارة العليا — زايروفي',
    descriptionFr: "Entrée propriétaire ZAYROVI, réservée au compte Super Admin.",
    descriptionAr: 'مدخل المالك في زايروفي، محصور في حساب Super Admin.',
    indexable: false,
    inSitemap: false,
    changeFrequency: 'monthly',
    priority: 0.1,
  },
  {
    path: '/console',
    titleFr: 'Gouvernance — ZAYROVI',
    titleAr: 'الحوكمة — زايروفي',
    descriptionFr: "Console de gouvernance ZAYROVI : adhésions, changements, politiques.",
    descriptionAr: 'قناة حوكمة زايروفي: العضويات، التغييرات، السياسات.',
    indexable: false,
    inSitemap: false,
    changeFrequency: 'monthly',
    priority: 0.1,
  },
  {
    path: '/reset-password',
    titleFr: 'Réinitialiser le mot de passe — ZAYROVI',
    titleAr: 'استعادة كلمة المرور — زايروفي',
    descriptionFr: 'Réinitialisation du mot de passe ZAYROVI, réservée aux comptes clients.',
    descriptionAr: 'استعادة كلمة مرور حساب العميل في زايروفي.',
    indexable: false,
    inSitemap: false,
    changeFrequency: 'monthly',
    priority: 0.1,
  },
] as const;

/** Le slash final ne change pas la page ; `/Arrivage` non plus (les chemins servis sont en minuscules). */
function normalizePath(pathname: string): string {
  const trimmed = String(pathname || '/').trim();
  const withoutSlash = trimmed.replace(/\/+$/, '') || '/';
  return withoutSlash.startsWith('/') ? withoutSlash.toLowerCase() : `/${withoutSlash.toLowerCase()}`;
}

export function seoRouteFor(pathname: string): PublicSeoRoute | undefined {
  const path = normalizePath(pathname);
  return PUBLIC_SEO_ROUTES.find((route) => route.path === path);
}

/** Vrai pour toute page réellement servie par le client — y compris les pages non indexables. */
export function isKnownPagePath(pathname: string): boolean {
  const normalized = normalizePath(pathname);
  // AYWEBs §25 : l'hôte de navigation sert /aywebs ET ses routes profondes
  // (/aywebs/product?url=…, /cart, /order/AYW-000456…) — le serveur ne doit pas
  // les refuser en 404, sinon le lien profond natif tombe sur « page introuvable ».
  if (normalized === '/aywebs' || normalized.startsWith('/aywebs/')) return true;
  return Boolean(seoRouteFor(pathname));
}

export function sitemapRoutes(): PublicSeoRoute[] {
  return PUBLIC_SEO_ROUTES.filter((route) => route.inSitemap);
}

/** Le catalogue de pages réelles, côté serveur, pour distinguer une page d'une adresse inventée. */
export const KNOWN_PAGE_PATHS: readonly string[] = PUBLIC_SEO_ROUTES.map((route) => route.path);

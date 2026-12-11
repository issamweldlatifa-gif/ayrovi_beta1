import { registerGovernanceRoutes } from './governance';
import { listSourcingOperations, summarizeSourcingOperations } from '../zsourcing/operations';
import { listSourcingOrders } from '../zsourcing/orders';
import { normalizeTimestamp, normalizePublicationLifecycle } from '../cms/publicationLifecycle';
import { ZAYROVI_HIGHLIGHTS_KEY } from '../../shared/zayroviHighlights';
import { pickHighlightReels, readHighlightsSettings, saveHighlightsSettings } from '../services/zayroviHighlights';
import { ZAYROVI_NEWS_KEY, readZayroviNews, saveZayroviNews, searchZayroviNewsSources } from '../services/zayroviNews';
import { isNewsSource } from '../../shared/zayroviNews';
import { BLACK_FRIDAY_KEY, blackFridayAdminOffers, readBlackFridaySettings, saveBlackFridaySettings, searchBlackFridayOffers, updateBlackFridayCataloguePrice } from '../catalogue/blackFriday';
import { isPublicationCampaign } from '../../shared/publicationCampaign';
import { releaseCatalogueReservations } from '../catalogue/localSale';
import { isGeneratedPublicationEditorialAsset } from '../../shared/publicationLayouts';
import { readStoryEditorial } from '../../shared/storyEditorial';
import { STORY_CARD_COLUMNS } from '../services/storyEditorial';
import { STORY_FIELDS,STORY_REQUIRED,STORY_ENUMS,prepareStoryMutation,persistStoryMutation } from '../cms/storyMutation';
import { normalizePublicationContent } from '../../shared/publicationContent';
import { normalizePublicationFeedSettings } from '../../shared/publicationFeed';
import { readEditionState, updateEditionState } from '../social-commerce/editions';
import { readPublicationFeedSettings } from '../services/publicationFeedSettings';
import { PUBLICATION_CATEGORIES } from '../../shared/publicationFeed';
import { FONT_STACK } from '../../shared/brand.generated';
import { brandAccentColor, enforceBrandIdentity, enforceLegacyTheme, hasForbiddenFontSelection } from '../../shared/identityPolicy';
import { Router, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { QatafoDatabase, SELECTABLE_PAYMENT_METHODS } from '../db/database';
import { describeUserAgent, maskIp, sessionHandle } from '../customer/accountSecurity';
import { customerAcceptsNotification, orderStatusChannel } from '../customer/notificationPreferences';
import multer from 'multer';
import { normalizeUploadedImage } from '../services/imageValidation';
import { storeHeroImage } from '../services/heroImageStore';
import { parsePublicHttpUrl } from '../services/safeUrl';
import { HERO_DESTINATION_TYPES, heroDestinationConfig, isValidExternalUrl } from '../../shared/heroDestinations';
import { normalizeMediaLink, type MediaLinkKind } from '../../shared/mediaLinks';
import {
  invalidLinkedProducts,
  normalizeContentProductIds,
  readContentProductIds,
  effectiveProductIds,
  setContentProducts,
  syncContentProductsFromLegacy,
} from '../services/contentProducts';
import { isHexColor, refreshHeroSlidePalette } from '../services/heroPalette';
import {
  COVER_DESTINATIONS, DEFAULT_COVER_SETTINGS, MAX_COVER_INTERVAL_MS, MIN_COVER_INTERVAL_MS,
  normalizeCoverInput, resolveCoverPublic, type CoverSettings, type CoverSlide,
} from '../../shared/homeCover';
import {
  EDITABLE_FIELDS, EMPTY_VALUES, draftRowsById, heroImageAvailable, liveValues, mergeSlides, previewCards,
  publishedRows, validateSlideForSave, type ChangeType, type MergedSlide, type SlideValues,
} from '../services/heroSlideDrafts';
import { refreshFxRates } from '../services/fxRates';
import { capPromoPercent, MIN_COMMISSION_FLOOR_PERCENT, resolvePromoForQuote, tunisIsoDay } from '../services/promotions';
import { runLensPipeline, hashImage } from '../zayrovix/services/lensPipeline';
import { storeLensVideo, resolveLensVideoUrl } from '../services/lensMedia';
import { analyzeOcrText } from '../zayrovix/services/ocrPrices';
import { ocrRecognize } from '../services/vision';
import { discoveryAggregates, recordLensEvaluation } from '../assistant/learning';
import { calculatePrice } from '../services/pricing';
import { generateInvoicePdf, invoiceAbsolutePath, invoiceEmailHtml, invoiceRoots, proofRoots } from '../services/invoice';
import { writeAuditEvent, finalizeRequestAudit } from '../erp-core/audit';
import { auditContextFromAdminRequest } from './audit';
import { servePrivateDocument } from '../documents/fileAccess';
import { createErpCoreRouter } from '../erp-core/routes';
import { createGovernanceRouter } from '../erp-core/governance';
import { sendMail } from '../services/mailer';
import {
  cleanupExpiredSessions,
  clearAdminCookie,
  createAdminSession,
  destroySession,
  ensureBootstrapAdmin,
  ensureOwnerSuperAdmin,
  hashPassword,
  requireAdmin,
  resolveAdmin,
  rotateCsrfToken,
  setAdminCookie,
  verifyPassword,
} from './auth';
import { AdminPermission, AdminRole, hasPermission, permissionsForRole } from './permissions';
import { checkLoginSecondFactor, registerTwoFactorRoutes, resetTwoFactor } from './twoFactor';
import { requireErpPermission } from '../erp-core/permissions';
import { createCatalogueRouter } from '../catalogue/routes';
import { createInventoryRouter } from '../inventory/routes';
import { createPurchasingRouter } from '../purchasing/routes';
import { createCommerceCycleRouter } from '../commerce-cycle/routes';
import { createAndDispatchSourcingCard } from '../commerce-cycle/autoProcurement';
import { listFulfillmentGroups } from '../commerce-cycle/fulfillmentGroups';
import { createCrmRouter } from '../crm/routes';
import { canOfferDhlTracking, registerDhlTrackingRoute } from '../shipping/dhlRoutes';
import { normalizeTracking } from '../shipping/tracking';
import { trackingCarrier } from '../../shared/shippingTracking';
import { createLoginThrottle } from './loginThrottle';
import { createConnectionsRouter } from '../connections/routes';
import { createFinanceRouter } from '../finance/routes';
import { createBackOfficeRouter } from '../back-office/routes';
import { registerFrameworkResources } from '../back-office/resources';
import { PUBLIC_NAV_DESTINATION_IDS } from '../../shared/publicNavigation';
import { createArrivalIngestionRouter } from '../arrival-ingestion/routes';
import type { ArrivalIngestionDependencies } from '../arrival-ingestion/types';
import { getZayrovixStats } from '../zayrovix/events';
import { zayrovixAiReady, getActiveProviders } from '../zayrovix/services/ai';
import { checkProviderSearchHealth } from '../zayrovix/services/search';
import { checkSerpApiVisualHealth } from '../zayrovix/services/visualSearch';
import { sanitizeProductUrl } from '../zayrovix/services/product';
import {
  ZayrovixReviewStatus,
  getZayrovixReviewForAdmin,
  listZayrovixReviews,
  updateZayrovixReview,
} from '../zayrovix/reviews';
import { lensPerformanceReport } from '../zayrovix/services/lensPerformanceTrace';
import { funnelSummary } from '../analytics/funnel';
import { ayWebsAnalyticsSummary } from '../aywebs/analytics';
import { decideShoppable } from '../services/shoppableContent';
import { catalogueProductSnapshot } from '../services/shoppableProductLookup';
import { createAyWebsAdminRouter } from '../aywebs/adminRoutes';
import { socialTotalSql } from '../db/socialTotals';
import {
  GenerateMagazineInput,
  MagazineAgentProviderError,
  MagazineAgentUnavailableError,
  deleteMagazineDraft,
  generateMagazineContent,
  getMagazineDraft,
  listMagazineDrafts,
  magazineAgentCapabilities,
  prepareMagazineDraft,
} from '../magazine/service';

export interface ResourceConfig {
  table: string;
  module: string;
  prefix: string;
  permission: AdminPermission;
  /** Permission used by GET routes when it differs from the write permission (P1 closure gate). */
  readPermission?: AdminPermission;
  fields: string[];
  required: string[];
  searchable: string[];
  sortable: string[];
  defaultSort: string;
  jsonFields?: string[];
  enums?: Record<string, string[]>;
  softDelete: Record<string, any>;
  /** Hook post-sauvegarde (ex: recalcul de la palette hero à chaque changement d'image). */
  afterSave?: (db: QatafoDatabase, row: any, existing: any | null) => void;
}

export const resources: Record<string, ResourceConfig> = {
  arrivals: {
    table: 'arrivals', module: 'ARRIVALS', prefix: 'arrival', permission: 'content:write',
    fields: ['name','type','departure_at','expected_arrival_at','ends_at','description','main_image','secondary_images','badge','status','published_at'],
    required: ['name','type','expected_arrival_at','status'], searchable: ['name','description','badge'],
    sortable: ['name','type','expected_arrival_at','status','created_at','updated_at'], defaultSort: 'expected_arrival_at',
    jsonFields: ['secondary_images'], enums: { type: ['STANDARD','EXPRESS'], status: ['DRAFT','SCHEDULED','ACTIVE','COMPLETED','ARCHIVED'] },
    softDelete: { status: 'ARCHIVED' },
  },
  products: {
    table: 'products', module: 'PRODUCTS', prefix: 'product', permission: 'content:write',
    fields: ['name','description','image','additional_images','brand_id','brand_name','category','source_url','source_platform','original_price','currency','express_available','stock_status','status'],
    required: ['name','source_platform','original_price','currency','status'], searchable: ['name','description','brand_name','category','source_platform'],
    sortable: ['name','source_platform','original_price','final_price','stock_status','status','created_at','updated_at'], defaultSort: 'updated_at',
    jsonFields: ['additional_images'],
    // GLOBAL DISCOVERY — source_platform est libre : toute boutique mondiale peut être
    // la source d'un produit (les valeurs historiques restent des données valides).
    enums: { currency: ['TND','EUR','USD','GBP','JPY'], stock_status: ['AVAILABLE','LIMITED','OUT_OF_STOCK'], status: ['DRAFT','ACTIVE','INACTIVE','ARCHIVED'] },
    softDelete: { status: 'ARCHIVED' },
  },
  promotions: {
    table: 'promotions', module: 'PROMOTIONS', prefix: 'promotion', permission: 'content:write',
    fields: ['name','description','image','discount_type','value','starts_at','ends_at','promo_code','usage_limit','status'],
    required: ['name','discount_type','value','starts_at','ends_at','status'], searchable: ['name','description','promo_code'],
    sortable: ['name','value','starts_at','ends_at','usage_count','status','created_at'], defaultSort: 'starts_at',
    enums: { discount_type: ['PERCENTAGE','FIXED'], status: ['DRAFT','SCHEDULED','ACTIVE','EXPIRED','ARCHIVED'] },
    softDelete: { status: 'ARCHIVED' },
  },
  stories: {
    table: 'stories', module: 'STORIES', prefix: 'story', permission: 'content:write',
    fields: [...STORY_FIELDS],
    required: STORY_REQUIRED, searchable: ['title','description','cta'],
    sortable: ['title','media_type','publish_at','expires_at','priority','status','created_at'], defaultSort: 'priority',
    jsonFields: ['secondary_images'],
    enums: STORY_ENUMS,
    softDelete: { status: 'EXPIRED' },
  },
  news: {
    table: 'news_items', module: 'NEWS', prefix: 'news', permission: 'content:write',
    fields: ['title','summary','content','image','category','arrival_id','product_id','author','published_at','status'],
    required: ['title','category','published_at','status'], searchable: ['title','summary','content','author'],
    sortable: ['title','category','published_at','status','created_at'], defaultSort: 'published_at',
    enums: { category: ['NEW_ARRIVAL','NEW_BRAND','PROMOTION','DELIVERY','ZAYROVI','INFORMATION','OTHER'], status: ['DRAFT','SCHEDULED','PUBLISHED','ARCHIVED'] },
    softDelete: { status: 'ARCHIVED' },
  },
  brands: {
    table: 'brands', module: 'BRANDS', prefix: 'brand', permission: 'content:write',
    fields: ['name','logo','image','category','url','description','display_order','active'], required: ['name','category'],
    searchable: ['name','description','category'], sortable: ['name','category','display_order','active','created_at'], defaultSort: 'display_order',
    enums: { category: ['FASHION','SPORT_LIFESTYLE','BEAUTY','TECH','HOME','OTHER'] }, softDelete: { active: 0 },
  },
  'hero-slides': {
    table: 'hero_slides', module: 'HERO', prefix: 'hero', permission: 'content:write',
    fields: ['image','video','title','title_ar','subtitle','subtitle_ar','cta','cta_ar','target_url','destination_type','destination_value','bg_mode','bg_color','display_order','active','published_from','published_to'],
    required: ['image','title'],
    searchable: ['title','title_ar','subtitle','subtitle_ar','cta','cta_ar'],
    sortable: ['title','display_order','active','created_at'], defaultSort: 'display_order',
    enums: { destination_type: [...HERO_DESTINATION_TYPES], bg_mode: ['auto','manual'] }, softDelete: { active: 0 },
    // La palette est recalculée à chaque sauvegarde quand l'image change — jamais
    // dans la boucle de lecture publique (le cache colonne suffit).
    afterSave: (db, row, existing) => {
      if (existing && String(existing.image || '') === String(row.image || '') && String(existing.palette || '')) return;
      void refreshHeroSlidePalette(db, row);
    },
  },
  // Barre publique sous l'en-tête — entièrement pilotée depuis l'Admin (décision 2026-09-22).
  // `destination` est une clé fermée du contrat partagé : le libellé est libre, la cible ne l'est pas.
  'public-nav': {
    table: 'public_nav_items', module: 'PUBLIC_NAV', prefix: 'public-nav-item', permission: 'content:write',
    // `label_fr` d'abord : c'est le libellé que le visiteur lit, il porte la colonne principale.
    fields: ['label_fr','label_ar','destination','display_order','active'], required: ['destination','label_fr'],
    searchable: ['label_fr','label_ar','destination'], sortable: ['destination','label_fr','display_order','active','created_at'],
    defaultSort: 'display_order', enums: { destination: [...PUBLIC_NAV_DESTINATION_IDS] }, softDelete: { active: 0 },
  },
  'ai-knowledge': {
    // P1 closure gate — la base de connaissances de l'assistant n'est pas un reglage.
    // Elle etait lue ET ecrite avec `settings:write` (droit du module Reglages) : un
    // role « consultation IA » etait impossible a exprimer. Les deux droits sont des
    // noms nouveaux pour des acces deja existants, donc aucun compte legitime ne perd.
    table: 'ai_knowledge', module: 'AI_KNOWLEDGE', prefix: 'knowledge', permission: 'ai:write', readPermission: 'ai:read',
    fields: ['category','question','answer','keywords','priority','active'], required: ['category','answer'],
    searchable: ['question','answer','category'], sortable: ['category','priority','active','created_at'], defaultSort: 'priority',
    jsonFields: ['keywords'], enums: { category: ['FAQ','PREDEFINED_RESPONSE','DELIVERY','PAYMENT','BRAND','ARRIVAL','PROMOTION','GENERAL'] }, softDelete: { active: 0 },
  },
  'discovery-sources': {
    // GLOBAL DISCOVERY — registre des sources : une source (marketplace, boutique,
    // marque, revendeur, boutique locale) est une MÉTADONNÉE administrable —
    // domaine, marché, capacités, fiabilité — jamais une liste fermée dans le code.
    table: 'discovery_sources', module: 'DISCOVERY', prefix: 'discovery-source', permission: 'content:write',
    fields: ['source_id','name','domain','country','market','source_type','language','currency','capabilities','reliability','status','notes'],
    required: ['source_id','name','status'], searchable: ['source_id','name','domain','market','notes'],
    sortable: ['name','domain','market','source_type','reliability','status','updated_at'], defaultSort: 'name',
    jsonFields: ['capabilities'], enums: { source_type: ['MARKETPLACE','MERCHANT','BRAND','RETAILER','LOCAL_STORE','AGGREGATOR','GENERIC'], status: ['ACTIVE','PAUSED','ARCHIVED'] },
    softDelete: { status: 'ARCHIVED' },
  },
  'discovery-markets': {
    // GLOBAL DISCOVERY — couche marchés configurable : pays, langue, devise, locale,
    // paramètres de recherche et contexte logistique. Expansion progressive des
    // marchés par configuration, jamais une architecture par région.
    table: 'discovery_markets', module: 'DISCOVERY', prefix: 'discovery-market', permission: 'content:write',
    fields: ['code','label','country','language','currency','locale','search_params','shipping_context','enabled','display_order'],
    required: ['code','label','country'], searchable: ['code','label','country'],
    sortable: ['label','country','currency','enabled','display_order'], defaultSort: 'display_order',
    jsonFields: ['search_params','shipping_context'], softDelete: { enabled: 0 },
  },
};

/**
 * Back Office P2.0 : le framework de ressources lit ces descripteurs, il ne les recopie pas.
 * L'enregistrement se fait ici, au chargement du module, pour que la dépendance aille dans un
 * seul sens (admin → back-office). Toute divergence de colonne est donc impossible par construction.
 */
registerFrameworkResources(resources);

const orderStatuses = ['CREATED','AWAITING_DEPOSIT','AWAITING_PAYMENT_VERIFICATION','CONFIRMED','PREPARING','SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED','CANCELLED'];
const paymentStatuses = ['PENDING','PENDING_VERIFICATION','PAID','PARTIALLY_PAID','FAILED','REJECTED','REFUNDED'];
const deliveryStatuses = ['PENDING','PREPARING','SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED','FAILED','RETURNED'];
const adminRoles: AdminRole[] = ['SUPER_ADMIN','ADMIN','CONTENT_MANAGER','ORDER_MANAGER'];
const zayrovixReviewStatuses: ZayrovixReviewStatus[] = ['PENDING','IN_REVIEW','QUOTED','REJECTED','CANCELLED'];
// Fixed dummy hash has normal scrypt cost. Its result is ignored for nonexistent users.
const dummyLoginHash = `scrypt$${'0'.repeat(32)}$${'0'.repeat(128)}`;
const magazineGenerationInFlight = new Set<string>();

function parsePositiveInteger(value: unknown, fallback: number, max: number): number {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) return fallback;
  return Math.min(number, max);
}

function serializeJsonFields(row: Record<string, any>, fields: string[] = []) {
  const result = { ...row };
  for (const field of fields) {
    if (typeof result[field] === 'string') {
      try { result[field] = JSON.parse(result[field]); } catch { result[field] = []; }
    }
  }
  return result;
}


function sanitizePayload(body: any, config: ResourceConfig, partial = false): Record<string, any> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Le contenu envoyé est invalide.');
  const payload: Record<string, any> = {};
  for (const field of config.fields) {
    if (body[field] === undefined) continue;
    let value = body[field];
    if (config.jsonFields?.includes(field)) {
      if (!Array.isArray(value)) throw new Error(`${field} doit être une liste.`);
      value = JSON.stringify(value.slice(0, 50).map((item: any) => String(item).slice(0, 1000)));
    }
    if (typeof value === 'string') value = value.trim().slice(0, field === 'content' ? 20000 : 4000);
    if (['active','express_available'].includes(field)) value = value ? 1 : 0;
    if (['display_order','priority','usage_limit'].includes(field) && value !== null && value !== '') {
      value = Math.max(0, Math.round(Number(value)));
      if (!Number.isFinite(value)) throw new Error(`${field} doit être un nombre.`);
    }
    if (['original_price','value'].includes(field)) {
      value = Number(value);
      if (!Number.isFinite(value) || value < 0) throw new Error(`${field} doit être un nombre positif.`);
    }
    if (config.enums?.[field] && !config.enums[field].includes(String(value))) {
      throw new Error(`Valeur invalide pour ${field}.`);
    }
    if (field.endsWith('_at') && value) value = normalizeTimestamp(value, field);
    payload[field] = value === '' && field.endsWith('_id') ? null : value;
  }
  if (!partial) {
    for (const field of config.required) {
      if (payload[field] === undefined || payload[field] === null || payload[field] === '') throw new Error(`Le champ ${field} est obligatoire.`);
    }
  }
  if ('starts_at' in payload && 'ends_at' in payload && new Date(payload.starts_at) >= new Date(payload.ends_at)) {
    throw new Error('La date de fin doit être postérieure à la date de début.');
  }
  return payload;
}


function validateResourceDates(resource: string, payload: Record<string, any>, existing?: Record<string, any>) {
  const value = (field: string) => payload[field] ?? existing?.[field] ?? null;
  const ensureBefore = (startField: string, endField: string, message: string) => {
    const start = value(startField);
    const end = value(endField);
    if (start && end && new Date(start).getTime() >= new Date(end).getTime()) throw new Error(message);
  };
  if (resource === 'arrivals') {
    ensureBefore('departure_at', 'expected_arrival_at', 'La date d’arrivée doit être postérieure au départ.');
    ensureBefore('expected_arrival_at', 'ends_at', 'La date de fin doit être postérieure à l’arrivée.');
  }
  if (resource === 'promotions') ensureBefore('starts_at', 'ends_at', 'La date de fin doit être postérieure au début.');
  if (resource === 'stories') ensureBefore('publish_at', 'expires_at', 'L’expiration doit être postérieure à la publication.');
  if (resource === 'hero-slides') ensureBefore('published_from', 'published_to', 'La fin de publication doit être postérieure au début.');
}

/**
 * Validation métier par ressource (hors dates). Pour l'instant : hero-slides —
 * la destination est un contrat fermé (type + valeur validée, cible existante),
 * jamais une URL libre ; la couleur manuelle est un hexadécimal.
 */
/** Lecture du produit dans le catalogue existant (source unique). */

/**
 * Articles supplémentaires d'un contenu (lot F1). La liste est FACULTATIVE : sans
 * elle, le comportement d'avant est conservé (un seul `product_id`). Si elle est
 * fournie, chaque produit doit être vendable — on refuse la liste entière plutôt
 * que d'en publier une moitié sans le dire.
 */
function productIdsOrReject(res: Response, db: QatafoDatabase, raw: unknown): string[] | null {
  if (raw === undefined) return [];
  const ids = normalizeContentProductIds(raw);
  const invalid = invalidLinkedProducts(db, ids);
  if (invalid.length > 0) {
    res.status(400).json({
      success: false,
      code: 'PRODUCT_INVALID',
      error: 'Un des articles choisis n’est pas vendable (inactif, archivé, sans prix ou introuvable).',
      invalid,
    });
    return null;
  }
  return ids;
}

/** Lien média saisi (Stories, Reels, Publications) : renvoie le lien normalisé, ou répond 400 et renvoie null. */
function linkOrReject(res: Response, value: unknown, kind: MediaLinkKind): string | null {
  const link = normalizeMediaLink(value, kind);
  if (link.ok === false) {
    res.status(400).json({ success: false, code: 'MEDIA_URL_INVALID', error: link.error });
    return null;
  }
  return link.url;
}

function validateResourcePayload(db: QatafoDatabase, resource: string, payload: Record<string, any>, existing?: Record<string, any>) {
  if (resource !== 'hero-slides') return;
  const type = String(payload.destination_type ?? existing?.destination_type ?? '');
  const value = String(payload.destination_value ?? existing?.destination_value ?? '').trim();
  const config = heroDestinationConfig(type);
  if (type && !config) throw new Error('Type de destination inconnu.');
  if (config?.needsValue && !value) throw new Error('Cette destination exige une valeur (identifiant ou lien).');
  if (type === 'COLLECTION' && value && !db.get<any>('SELECT id FROM arrivals WHERE id=?', value)) {
    throw new Error('Arrivage introuvable : la collection n’existe pas.');
  }
  if (type === 'PRODUCT' && value && !db.get<any>('SELECT id FROM products WHERE id=?', value)) {
    throw new Error('Produit introuvable.');
  }
  if (type === 'EXTERNAL' && value && !isValidExternalUrl(value)) {
    throw new Error('Le lien externe doit être une URL http/https valide.');
  }
  const bgColor = String(payload.bg_color ?? existing?.bg_color ?? '').trim();
  if (bgColor && !isHexColor(bgColor)) throw new Error('La couleur de fond doit être un hexadécimal (#rgb ou #rrggbb).');
}

function admin(req: Request) {
  return (req as any).admin as { id: string; name: string; role: AdminRole };
}

/**
 * Thin wrapper over the ERP Core audit writer. The INSERT that used to live here
 * (and its own `audit_${uuid}` id format) now exists in exactly one place, so
 * back-office and CRM rows are comparable and carry the same columns.
 * Signature and behaviour for callers are unchanged.
 */
function audit(db: QatafoDatabase, req: Request, action: string, module: string, entityId: string | null, oldValue: any, newValue: any) {
  const actor = admin(req);
  writeAuditEvent(db, {
    actor: { id: actor?.id || null, name: actor?.name || 'Système', ipAddress: req.ip || null },
    action, module, resource: { id: entityId },
    oldValues: oldValue ?? null, newValues: newValue ?? null,
    context: auditContextFromAdminRequest(req),
  });
}

function addRelations(db: QatafoDatabase, resource: string, id: string, body: any) {
  if (resource === 'products' && Array.isArray(body.arrival_ids)) {
    db.run('DELETE FROM product_arrivals WHERE product_id=?', id);
    for (const arrivalId of body.arrival_ids.slice(0, 100)) db.run('INSERT OR IGNORE INTO product_arrivals (product_id,arrival_id) VALUES (?,?)', id, String(arrivalId));
  }
  if (resource === 'promotions') {
    if (Array.isArray(body.arrival_ids)) {
      db.run('DELETE FROM promotion_arrivals WHERE promotion_id=?', id);
      for (const arrivalId of body.arrival_ids.slice(0, 100)) db.run('INSERT OR IGNORE INTO promotion_arrivals (promotion_id,arrival_id) VALUES (?,?)', id, String(arrivalId));
    }
    if (Array.isArray(body.product_ids)) {
      db.run('DELETE FROM promotion_products WHERE promotion_id=?', id);
      for (const productId of body.product_ids.slice(0, 100)) db.run('INSERT OR IGNORE INTO promotion_products (promotion_id,product_id) VALUES (?,?)', id, String(productId));
    }
  }
}

function withRelations(db: QatafoDatabase, resource: string, row: any) {
  if (!row) return row;
  const result = serializeJsonFields(row, resources[resource].jsonFields);
  if (resource === 'products') result.arrival_ids = db.all<any>('SELECT arrival_id FROM product_arrivals WHERE product_id=?', row.id).map((link) => link.arrival_id);
  if (resource === 'promotions') {
    result.arrival_ids = db.all<any>('SELECT arrival_id FROM promotion_arrivals WHERE promotion_id=?', row.id).map((link) => link.arrival_id);
    result.product_ids = db.all<any>('SELECT product_id FROM promotion_products WHERE promotion_id=?', row.id).map((link) => link.product_id);
  }
  if (resource === 'stories' && row.editorial_json !== undefined) {
    result.editorial = readStoryEditorial(row.editorial_json);
    delete result.editorial_json;
  }
  if (resource === 'news' && result.published_at) {
    const future = new Date(result.published_at).getTime() > Date.now();
    // توافق مع السجلات القديمة التي كانت تستخدم PUBLISHED للجدولة المستقبلية.
    if (result.status === 'PUBLISHED' && future) result.status = 'SCHEDULED';
    else if (result.status === 'SCHEDULED' && !future) result.status = 'PUBLISHED';
  }
  return result;
}

/**
 * Un produit n'a un prix à recalculer que s'il porte un **prix source** dans une
 * devise d'achat (`original_price > 0` + devise). Un produit dont le prix est
 * saisi directement en dinars — le cas du produit de test : `original_price = 0`,
 * `final_price` = prix de vente — n'a rien à recalculer.
 *
 * Cette distinction n'est pas cosmétique : sans elle, UNE ligne à prix source nul
 * suffisait à faire échouer toute la mise à jour du desk tarifaire (500) et toute
 * modification de fiche (400 sur une simple description). Un produit sans prix
 * source est **sauté**, jamais fatal — et il reste vendable au prix saisi.
 */
function repriceable(product: { original_price?: unknown; currency?: unknown }): boolean {
  const price = Number(product?.original_price);
  return Number.isFinite(price) && price > 0 && Boolean(String(product?.currency || '').trim());
}

function recomputeProductPricing(db: QatafoDatabase, payload: Record<string, any>, existing?: any) {
  const originalPrice = payload.original_price ?? existing?.original_price;
  const currency = payload.currency ?? existing?.currency;
  if (originalPrice === undefined || !currency) return;
  // Prix source absent (null / vide / 0) : pas de recalcul, la fiche se met à jour
  // normalement et les colonnes de prix restent celles du CRM.
  if (!repriceable({ original_price: originalPrice, currency })) return;
  const breakdown = calculatePrice(db.getPricingRules(), Number(originalPrice), String(currency), {
    express: false, title: String(payload.name || existing?.name || ''),
  });
  if (!breakdown) throw new Error('Le calcul de prix est impossible avec ces données.');
  payload.converted_price = breakdown.convertedPriceTND;
  payload.customs_fee = breakdown.customsFeeTND;
  payload.shipping_fee = breakdown.shippingFeeTND;
  payload.service_fee = breakdown.serviceFeeTND;
  payload.final_price = breakdown.totalTND;
}

function csvCell(value: any) {
  const string = String(value ?? '');
  return `"${string.replace(/"/g, '""')}"`;
}

export function createAdminRouter(
  db: QatafoDatabase,
  arrivalIngestionDependencies: ArrivalIngestionDependencies = {},
): Router {
  const router = Router();
  ensureBootstrapAdmin(db);
  ensureOwnerSuperAdmin(db);
  cleanupExpiredSessions(db);

  const loginThrottle = createLoginThrottle();
  router.post('/auth/login', (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const fetchSite = req.get('Sec-Fetch-Site');
    if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
      return res.status(403).json({ success: false, error: 'Connexion refusée depuis cette origine.' });
    }
    const key = req.ip || 'unknown';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    let email = rawEmail.length <= 254 ? rawEmail.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' && req.body.password.length <= 1024 ? req.body.password : '';
    // Écran de session « macOS lock screen » (directive propriétaire) : sans email
    // explicite, la vérification cible un compte selon la surface appelante —
    // l'écran Super Admin vise le compte propriétaire SUPER_ADMIN unique ;
    // l'écran Zayrovi Workspaces (surface déclarée dans le corps) vise le premier
    // compte opérationnel actif (rôle ADMIN, comptes d'exploitation épurés des
    // prérogatives d'administration) — même throttle, mêmes erreurs génériques,
    // second facteur inchangé. Sans cette surface déclarée, le comportement
    // historique est inchangé.
    if (!email && password) {
      const account = req.body?.surface === 'workspaces'
        ? db.get<any>("SELECT * FROM admin_users WHERE role='ADMIN' AND active=1 ORDER BY id LIMIT 1")
        : db.get<any>("SELECT * FROM admin_users WHERE role='SUPER_ADMIN' AND active=1 ORDER BY id LIMIT 1");
      if (account?.email) email = String(account.email).trim().toLowerCase();
    }
    const retry = loginThrottle.wait(key, email);
    if (retry) return res.set('Retry-After', String(retry)).status(429)
      .json({ success: false, error: 'Trop de tentatives. Réessayez dans quelques minutes.' });
    const user = email && password ? db.get<any>('SELECT * FROM admin_users WHERE email=? AND active=1', email) : null;
    const valid = password ? verifyPassword(password, user?.password_hash ?? dummyLoginHash) : false;
    if (!user || !valid) {
      loginThrottle.failure(key, email);
      return res.status(401).json({ success: false, error: 'Email ou mot de passe incorrect.' });
    }
    const second = checkLoginSecondFactor(db, user, req.body);
    if ('code' in second) {
      // A challenge also consumes the network budget to bound password verification work.
      loginThrottle.failure(key, second.code === 'TOTP_INVALID' ? email : '');
      return res.status(401).json({ success: false, code: second.code, error: second.error });
    }
    loginThrottle.success(key, email);
    if ('method' in second && second.method === 'recovery') {
      writeAuditEvent(db, {
        actor: { id: user.id, name: user.name, ipAddress: req.ip || null },
        action: 'LOGIN_RECOVERY_CODE', module: 'USERS', resource: { id: user.id },
        oldValues: null, newValues: null, context: auditContextFromAdminRequest(req),
      });
    }
    const session = createAdminSession(db, user, Number(user.totp_enabled) === 1);
    setAdminCookie(res, session.token);
    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          permissions: permissionsForRole(user.role as AdminRole),
        },
        csrfToken: session.csrfToken,
        expiresAt: session.expiresAt,
      },
    });
  });

  router.get('/auth/me', (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const identity = resolveAdmin(db, req);
    if (!identity) {
      clearAdminCookie(res);
      return res.status(401).json({ success: false, error: 'Non authentifié.' });
    }
    const csrfToken = rotateCsrfToken(db, req);
    res.json({ success: true, data: { user: { id: identity.id, email: identity.email, name: identity.name, role: identity.role, permissions: identity.permissions }, csrfToken } });
  });

  router.use('/arrival-ingestion', createArrivalIngestionRouter(db, arrivalIngestionDependencies));
  // ERP Core (P1): modules registry, employees, organization, permissions, audit, events.
  router.use('/core', createErpCoreRouter(db));
  // Catalogue (P2.1): produits, variantes/SKU, catégories, marques, médias, attributs.
  // Un nouveau préfixe — aucune route existante n'est déplacée ni renommée.
  router.use('/catalogue', createCatalogueRouter(db));
  // P2.2 — Stock : surface additive du back-office (`/api/admin/inventory/*`), gardée par
  // la matrice `inventory:*`. Rien d'existant n'est redirigé ni réécrit ici.
  router.use('/inventory', createInventoryRouter(db));
  // P2.3 — Achats : surface additive (`/api/admin/purchasing/*`), gardée par la matrice
  // `purchasing:*`. Le lien avec `arrival-ingestion` se fait par mes propres colonnes
  // (`purchase_orders.arrival_id`, `goods_receipts.arrival_id`) : aucune table du CRM n'est modifiée.
  router.use('/purchasing', createPurchasingRouter(db));
  // Commerce Cycle (WP01–WP11, أمر المالك 09/12/2026): بطاقات الشراء، الطرود
  // والتتبع، المستودعات، أحداث WHS، وطلبات خدمة الحرفاء — سطح إضافي
  // `/api/admin/commerce-cycle/*` بguard `commerce-cycle:*`. لا نظام قائم
  // يُمسّ: orders/payments/deliveries تُقرأ فقط، وdeliveries بقيدها الفريد
  // تبقى كما هي (مصدر تتبع التسليم التونسي) — التتبع الموحد في order_parcels.
  router.use('/commerce-cycle', createCommerceCycleRouter(db));
  // AYWEBs (§31) : section du back-office existant, jamais une seconde console.
  router.use('/aywebs', createAyWebsAdminRouter(db));
  // CRM 360 (E1/E2) : fiches relationnelles, contacts, relations, activités, tâches &
  // follow-ups, notes, issues/support, communications, timeline et tableau de bord —
  // surface additive `/api/admin/crm/*`, gardée par la matrice `crm360:*`.
  router.use('/crm', createCrmRouter(db));
  router.use('/finance', createFinanceRouter(db));
  router.use('/connections', createConnectionsRouter(db));
  // Back Office (P2.0): coquille + framework de ressources. Uniquement de la LECTURE : la
  // coquille décrit l'espace de travail (navigation, descripteurs, recherche, capacités) et ne
  // déplace aucune écriture. Le moteur générique s'y enregistre lui-même, source unique.
  router.use('/back-office', createBackOfficeRouter(db));
  // ZADM-UIX Phase 9 (spécification ratifiée 30/11) : gouvernance IAM — adhésions,
  // file maker-checker, politiques. Montage ADDITIF : aucune route existante déplacée.
  router.use('/governance', createGovernanceRouter(db));


  /* ==================== LENS SECTION — إدارة كاملة للمحتوى (Dashboard = source of truth) ==================== */
  const LENS_ELEMENT_ORDER = ['eyebrow', 'title', 'description', 'cta', 'proof'] as const;
  const HERO_ELEMENT_ORDER = ['eyebrow', 'title', 'description', 'cta'] as const;

  /** ترتيب العناصر: يُحافظ على القيم المعروفة ويُلحق الناقصة في النهاية (لا يُفقد أي عنصر) */
  const normalizeElementOrder = (value: unknown, allowed: readonly string[], fallback: string): string => {
    const requested = String(value ?? '').split(',').map((token) => token.trim().toLowerCase()).filter(Boolean);
    const kept = requested.filter((token, index) => allowed.includes(token as never) && requested.indexOf(token) === index);
    allowed.forEach((token) => { if (!kept.includes(token)) kept.push(token); });
    return kept.length ? kept.join(',') : fallback;
  };

  /** رابط CTA: مسار داخلي، anchor، أو URL http(s) عامة آمنة — javascript: وغيرها مرفوضة */
  const normalizeCtaUrl = (value: unknown): string => {
    if (value === undefined) return '';
    const raw = String(value ?? '').trim().slice(0, 500);
    if (!raw) return '';
    if (raw.startsWith('#')) return raw;
    if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
    return parsePublicHttpUrl(raw).toString();
  };

  // Vidéo LENS : 32 Mo (voir LENS_VIDEO_MAX_BYTES) + 4 champs (fond, mockup, vidéo, affiche).
  const lensUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 32 * 1024 * 1024, files: 4 } });

  const lensRowForApi = (row: any) => (row ? {
    eyebrow: row.eyebrow, title: row.title, description: row.description,
    ctaLabel: row.cta_label, ctaUrl: row.cta_url || '', proofLine: row.proof_line || '',
    accentColor: brandAccentColor(row.accent_color), elementOrder: row.element_order || LENS_ELEMENT_ORDER.join(','),
    bgType: row.bg_type, bgColor: row.bg_color, bgImage: row.bg_image,
    overlayStrength: row.overlay_strength, focalX: row.focal_x, focalY: row.focal_y,
    phoneEnabled: Boolean(row.phone_enabled), enabled: Boolean(row.enabled), sortOrder: Number(row.sort_order ?? 40),
    phone: {
      image: row.phone_image || '', statusLabel: row.phone_status_label || '', resultLabel: row.phone_result_label || '',
      productName: row.phone_product_name || '', priceChip: row.phone_price_chip || '', metaChip: row.phone_meta_chip || '',
      stockChip: row.phone_stock_chip || '', ctaLabel: row.phone_cta_label || '',
    },
    media: {
      type: row.media_type === 'IMAGE' ? 'IMAGE' : 'VIDEO',
      videoUrl: row.video_url || '',
      videoPath: row.video_path || '',
      poster: row.video_poster || '',
      ratio: row.video_ratio || '16/9',
      autoplay: Boolean(row.video_autoplay ?? 1),
      muted: Boolean(row.video_muted ?? 1),
      loop: Boolean(row.video_loop ?? 1),
    },
    updatedAt: row.updated_at,
  } : null);

    // PERFORMANCE LENS (24/09/2026) : p50/p95 réels de l'échantillon vivant (500
  // dernières traces) — aucune donnée personnelle, uniquement des durées.
  router.get('/lens-performance', requireAdmin(db, 'dashboard:read'), (_req, res) => {
    res.json({ success: true, data: lensPerformanceReport() });
  });

router.get('/lens-hero', requireAdmin(db, 'content:read'), (_req, res) => {
    res.json({ success: true, data: lensRowForApi(db.get<any>("SELECT * FROM lens_hero_settings WHERE id='global'")) });
  });

  router.put('/lens-hero', requireAdmin(db, 'content:write'), lensUpload.fields([
    { name: 'bgImage', maxCount: 1 }, { name: 'phoneImage', maxCount: 1 },
    { name: 'video', maxCount: 1 }, { name: 'poster', maxCount: 1 },
  ]), async (req, res) => {
    const existing = db.get<any>("SELECT * FROM lens_hero_settings WHERE id='global'");
    if (!existing) return res.status(404).json({ success: false, error: 'Paramètres LENS introuvables.' });
    const files = (req.files || {}) as Record<string, Express.Multer.File[]>;
    let bgImage = req.body.bgImage !== undefined ? String(req.body.bgImage) : existing.bg_image;
    let phoneImage = req.body.phoneImage !== undefined ? String(req.body.phoneImage) : existing.phone_image;
    const storeUpload = async (file: Express.Multer.File | undefined, role: 'desktop' | 'mobile') => {
      if (!file) return null;
      try { return (await storeHeroImage(file, `lens_${randomUUID().slice(0, 8)}`, role)).url; }
      catch (error: any) { throw new Error(`${role === 'desktop' ? 'Image de fond' : 'Visuel du mockup'} — ${error?.message || 'invalide'}`); }
    };
    try {
      const storedBg = await storeUpload(files.bgImage?.[0], 'desktop');
      if (storedBg) bgImage = storedBg;
      const storedPhone = await storeUpload(files.phoneImage?.[0], 'mobile');
      if (storedPhone) phoneImage = storedPhone;
    } catch (error: any) {
      return res.status(400).json({ success: false, error: error?.message || 'Image invalide.' });
    }
    if (req.body.removeImage === 'true' || req.body.removeImage === true) bgImage = '';
    if (req.body.removePhoneImage === 'true' || req.body.removePhoneImage === true) phoneImage = '';

    let ctaUrl = existing.cta_url || '';
    if (req.body.ctaUrl !== undefined) {
      try { ctaUrl = normalizeCtaUrl(req.body.ctaUrl); }
      catch { return res.status(400).json({ success: false, error: 'Lien CTA invalide — utilisez une URL https:// ou un chemin interne /…' }); }
    }

    /* ---- Média de la section LENS : vidéo déposée, URL externe, ou image ---- */
    const mediaType = req.body.mediaType === 'IMAGE' ? 'IMAGE' : 'VIDEO';
    // Ratio : liste fermée, sinon on garde la valeur existante.
    const RATIOS = ['16/9', '4/5', '1/1', '9/16'] as const;
    const requestedRatio = String(req.body.videoRatio || existing.video_ratio || '16/9');
    const videoRatio = (RATIOS as readonly string[]).includes(requestedRatio) ? requestedRatio : '16/9';

    let videoPath = req.body.videoPath !== undefined ? String(req.body.videoPath) : (existing.video_path || '');
    let videoPoster = req.body.poster !== undefined && typeof req.body.poster === 'string'
      ? String(req.body.poster) : (existing.video_poster || '');

    // Fichier vidéo déposé → stockage public (data/uploads/lens).
    // Uniquement si un fichier est réellement joint : les enregistrements qui ne
    // touchent pas au média ne doivent pas être refusés.
    if (files.video?.[0]) {
      try { videoPath = (await storeLensVideo(files.video[0])).url; }
      catch (error: any) { return res.status(400).json({ success: false, error: error?.message || 'Vidéo invalide.' }); }
    }
    // Affiche (image) → ré-encodée et stockée comme les autres visuels.
    try {
      const storedPoster = await storeUpload(files.poster?.[0], 'mobile');
      if (storedPoster) videoPoster = storedPoster;
    } catch (error: any) {
      return res.status(400).json({ success: false, error: `Affiche — ${error?.message || 'invalide'}` });
    }
    if (req.body.removeVideo === 'true' || req.body.removeVideo === true) videoPath = '';
    if (req.body.removePoster === 'true' || req.body.removePoster === true) videoPoster = '';

    // URL externe (YouTube / Vimeo / fichier https) → validée puis normalisée.
    let videoUrl = existing.video_url || '';
    if (req.body.videoUrl !== undefined) {
      try {
        const resolved = resolveLensVideoUrl(req.body.videoUrl);
        videoUrl = resolved ? resolved.src : '';
      } catch (error: any) {
        return res.status(400).json({ success: false, error: error?.message || 'Lien vidéo invalide.' });
      }
    }
    // Une vidéo déposée prime : on vide l'URL externe pour éviter deux sources concurrentes.
    if (files.video?.[0] && videoPath) videoUrl = '';

    const bgType = req.body.bgType === 'IMAGE' ? 'IMAGE' : 'COLOR';
    const validColor = (value: unknown, fallback: string) => (/^#[0-9a-fA-F]{3,8}$/.test(String(value || '')) ? String(value) : fallback);
    const clamp = (value: unknown, fallback: number) => Math.min(1, Math.max(0, Number(value ?? fallback) || 0));
    const text = (value: unknown, fallback: string, max: number) => String(value ?? fallback).slice(0, max);
    db.run(`UPDATE lens_hero_settings SET eyebrow=?,title=?,description=?,cta_label=?,cta_url=?,proof_line=?,accent_color=?,element_order=?,
      bg_type=?,bg_color=?,bg_image=?,overlay_strength=?,focal_x=?,focal_y=?,phone_enabled=?,enabled=?,sort_order=?,
      phone_image=?,phone_status_label=?,phone_result_label=?,phone_product_name=?,phone_price_chip=?,phone_meta_chip=?,phone_stock_chip=?,phone_cta_label=?,
      media_type=?,video_url=?,video_path=?,video_poster=?,video_ratio=?,video_autoplay=?,video_muted=?,video_loop=?,
      updated_at=? WHERE id='global'`,
      text(req.body.eyebrow, existing.eyebrow, 40) || 'LENS',
      text(req.body.title, existing.title, 160) || existing.title,
      text(req.body.description, existing.description, 400),
      text(req.body.ctaLabel, existing.cta_label, 40) || 'Ouvrir LENS',
      ctaUrl,
      text(req.body.proofLine, existing.proof_line, 120),
      validColor(req.body.accentColor, brandAccentColor(existing.accent_color)),
      normalizeElementOrder(req.body.elementOrder, LENS_ELEMENT_ORDER, LENS_ELEMENT_ORDER.join(',')),
      bgType,
      validColor(req.body.bgColor, existing.bg_color),
      bgImage,
      clamp(req.body.overlayStrength, existing.overlay_strength),
      clamp(req.body.focalX, existing.focal_x),
      clamp(req.body.focalY, existing.focal_y),
      req.body.phoneEnabled === undefined ? existing.phone_enabled : (req.body.phoneEnabled ? 1 : 0),
      req.body.enabled === undefined ? existing.enabled : (req.body.enabled ? 1 : 0),
      // 1 = sous le bloc LENS (défaut), 0 = au-dessus. Toute autre valeur → 1.
      Number(req.body.sortOrder) === 0 ? 0 : 1,
      phoneImage,
      text(req.body.phone?.statusLabel ?? req.body.phoneStatusLabel, existing.phone_status_label, 40),
      text(req.body.phone?.resultLabel ?? req.body.phoneResultLabel, existing.phone_result_label, 40),
      text(req.body.phone?.productName ?? req.body.phoneProductName, existing.phone_product_name, 80),
      text(req.body.phone?.priceChip ?? req.body.phonePriceChip, existing.phone_price_chip, 40),
      text(req.body.phone?.metaChip ?? req.body.phoneMetaChip, existing.phone_meta_chip, 40),
      text(req.body.phone?.stockChip ?? req.body.phoneStockChip, existing.phone_stock_chip, 40),
      text(req.body.phone?.ctaLabel ?? req.body.phoneCtaLabel, existing.phone_cta_label, 40),
      mediaType,
      String(videoUrl || '').slice(0, 600),
      String(videoPath || '').slice(0, 400),
      String(videoPoster || '').slice(0, 400),
      videoRatio,
      req.body.videoAutoplay === undefined ? (existing.video_autoplay ?? 1) : (req.body.videoAutoplay ? 1 : 0),
      req.body.videoMuted === undefined ? (existing.video_muted ?? 1) : (req.body.videoMuted ? 1 : 0),
      req.body.videoLoop === undefined ? (existing.video_loop ?? 1) : (req.body.videoLoop ? 1 : 0),
      new Date().toISOString());
    audit(db, req, 'UPDATE', 'LENS_HERO', 'global', null, null);
    res.json({ success: true, data: lensRowForApi(db.get<any>("SELECT * FROM lens_hero_settings WHERE id='global'")) });
  });

  router.get('/zayrovi-highlights', requireAdmin(db, 'content:read'), (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, data: readHighlightsSettings(db) });
  });
  router.get('/zayrovi-highlights/reels', requireAdmin(db, 'content:read'), (req, res) => {
    res.json({ success: true, data: pickHighlightReels(db, typeof req.query.q === 'string' ? req.query.q : '') });
  });
  router.put('/zayrovi-highlights', requireAdmin(db, 'content:write'), (req, res) => {
    const data = db.transaction(() => {
      const before = readHighlightsSettings(db);
      const saved = saveHighlightsSettings(db, req.body, new Date().toISOString());
      if (saved) audit(db, req, 'UPDATE', 'ZAYROVI_HIGHLIGHTS', 'global', before, saved);
      return saved;
    });
    if (!data) return res.status(400).json({ success: false, error: 'Choisissez quatre Reels publiés distincts avec une couverture et un article disponible déjà lié à chaque Reel.' });
    res.json({ success: true, data });
  });

  router.get('/zayrovi-news', requireAdmin(db, 'content:read'), (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, data: readZayroviNews(db) });
  });
  router.get('/zayrovi-news/sources', requireAdmin(db, 'content:read'), (req, res) => {
    const { kind, q } = req.query;
    if (!isNewsSource(kind)) return res.status(400).json({ success: false, error: 'Type de contenu inconnu.' });
    res.json({ success: true, data: searchZayroviNewsSources(db, kind, typeof q === 'string' ? q : '') });
  });
  router.put('/zayrovi-news', requireAdmin(db, 'content:write'), (req, res) => {
    const data = db.transaction(() => {
      const before = readZayroviNews(db);
      const saved = saveZayroviNews(db, req.body, new Date().toISOString());
      if (saved) audit(db, req, 'UPDATE', 'ZAYROVI_NEWS', 'global', before, saved);
      return saved;
    });
    if (!data) return res.status(400).json({ success: false, error: 'Vérifiez les textes FR/AR, les images et les références sans doublon.' });
    res.json({ success: true, data });
  });

  router.get('/home-black-friday', requireAdmin(db, 'content:read'), (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const data = readBlackFridaySettings(db);
    res.json({ success: true, data, products: blackFridayAdminOffers(db, data.productIds) });
  });
  router.get('/home-black-friday/products', requireAdmin(db, 'content:read'), (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, data: searchBlackFridayOffers(db, typeof req.query.q === 'string' ? req.query.q : '') });
  });
  router.put('/home-black-friday/products/:id/price', requireAdmin(db, 'pricing:write'), (req, res) => {
    const result = db.transaction(() => {
      const update = updateBlackFridayCataloguePrice(db, req.params.id, req.body, new Date().toISOString());
      if (update.status === 'saved') audit(db, req, 'UPDATE', 'PRODUCTS', req.params.id, update.before, update.offer);
      return update;
    });
    if (result.status === 'conflict') return res.status(409).json({ success: false, error: 'Le prix a changé. Rechargez la fiche avant de réessayer.' });
    if (result.status !== 'saved') return res.status(400).json({ success: false, error: 'Choisissez un produit à prix direct TND et une remise d’au moins 1 %.' });
    res.json({ success: true, data: result.offer });
  });
  router.put('/home-black-friday', requireAdmin(db, 'content:write'), (req, res) => {
    const before = readBlackFridaySettings(db);
    const data = saveBlackFridaySettings(db, req.body, new Date().toISOString());
    if (!data) return res.status(400).json({ success: false, error: 'Vérifiez les champs et choisissez des produits actifs, avec photo et prix remisé.' });
    audit(db, req, 'UPDATE', 'HOME_BLACK_FRIDAY', 'global', before, data);
    res.json({ success: true, data, products: blackFridayAdminOffers(db, data.productIds) });
  });

  /* ==================== STORIES — بلوك الصفحة الرئيسية (مرجع Zalando) ==================== */
  /**
   * Le conteneur « Stories » de la page d'accueil : titre, sous-titre, libellé et
   * destination du lien central, nombre de cartes (4 ou 5), visibilité.
   */
  router.get('/stories-showcase', requireAdmin(db, 'content:read'), (_req, res) => {
    const row = db.get<any>("SELECT * FROM stories_showcase_settings WHERE id='global'");
    if (!row) return res.status(404).json({ success: false, error: 'Réglages du bloc Stories introuvables.' });
    res.json({ success: true, data: {
      title: row.title, subtitle: row.subtitle, titleAr: row.title_ar, subtitleAr: row.subtitle_ar, ctaLabelAr: row.cta_label_ar, ctaLabel: row.cta_label, ctaUrl: row.cta_url || '',
      cardCount: Number(row.card_count ?? 7),
      enabled: Boolean(row.enabled), sortOrder: Number(row.sort_order ?? 0), updatedAt: row.updated_at,
    } });
  });

  router.put('/stories-showcase', requireAdmin(db, 'content:write'), async (req, res) => {
    const existing = db.get<any>("SELECT * FROM stories_showcase_settings WHERE id='global'");
    if (!existing) return res.status(404).json({ success: false, error: 'Réglages du bloc Stories introuvables.' });

    let ctaUrl = existing.cta_url || '';
    if (req.body.ctaUrl !== undefined) {
      const raw = String(req.body.ctaUrl ?? '').trim();
      if (!raw) ctaUrl = '';
      else {
        try { ctaUrl = normalizeCtaUrl(raw); }
        catch { return res.status(400).json({ success: false, error: 'Destination invalide — URL https://… ou chemin interne /…' }); }
      }
    }

    const text = (value: unknown, fallback: string, max: number) => String(value ?? fallback).slice(0, max);
    const cardCount = Number(req.body.cardCount ?? existing.card_count ?? 7);
    if (!Number.isInteger(cardCount) || cardCount < 1 || cardCount > 1000) {
      return res.status(400).json({ success: false, error: 'Nombre de cartes : entier entre 1 et 1000.' });
    }

    db.run(`UPDATE stories_showcase_settings SET title=?,subtitle=?,cta_label=?,cta_url=?,card_count=?,enabled=?,sort_order=?,updated_at=? WHERE id='global'`,
      text(req.body.title, existing.title, 80) || existing.title,
      text(req.body.subtitle, existing.subtitle, 160),
      text(req.body.ctaLabel, existing.cta_label, 60),
      ctaUrl,
      cardCount,
      req.body.enabled === undefined ? existing.enabled : (req.body.enabled ? 1 : 0),
      Math.min(999, Math.max(0, Number(req.body.sortOrder ?? existing.sort_order) || 0)),
      new Date().toISOString());
    db.run("UPDATE stories_showcase_settings SET title_ar=?,subtitle_ar=?,cta_label_ar=? WHERE id='global'",
      text(req.body.titleAr, existing.title_ar, 80), text(req.body.subtitleAr, existing.subtitle_ar, 160), text(req.body.ctaLabelAr, existing.cta_label_ar, 60));
    audit(db, req, 'UPDATE', 'STORIES_SHOWCASE', 'global', null, null);

    const row = db.get<any>("SELECT * FROM stories_showcase_settings WHERE id='global'");
    res.json({ success: true, data: {
      title: row.title, subtitle: row.subtitle, titleAr: row.title_ar, subtitleAr: row.subtitle_ar, ctaLabelAr: row.cta_label_ar, ctaLabel: row.cta_label, ctaUrl: row.cta_url || '',
      cardCount: Number(row.card_count), enabled: Boolean(row.enabled),
      sortOrder: Number(row.sort_order ?? 0), updatedAt: row.updated_at,
    } });
  });

  /* ==================== HERO SLIDES — BROUILLONS → PUBLICATION (module Hero) ====================
   * `hero_slides` = publié (lu par l'app). `hero_slide_drafts` = modifications en attente.
   * Rien d'un brouillon n'atteint `/api/public/hero-slides` avant `POST /hero-slides/publish`.
   * Logique partagée : src/services/heroSlideDrafts.ts (validation, fusion, carte publique). */
  const heroMaxCards = () => Math.max(1, Math.min(12, Number(db.get<any>("SELECT max_cards FROM hero_carousel_settings WHERE id='global'")?.max_cards) || 6));
  const heroSlideSummary = (slide: MergedSlide) => ({
    id: slide.id,
    status: slide.status,
    changeType: slide.changeType,
    liveId: slide.liveId,
    ...slide.values,
    imageAvailable: heroImageAvailable(slide.values.image),
    hasPalette: Boolean(slide.palette),
  });
  const heroMerged = () => mergeSlides(publishedRows(db), draftRowsById(db), Date.now());
  const heroFind = (id: string) => heroMerged().find((slide) => slide.id === id) ?? null;
  const heroInvalid = (res: Response, errors: Record<string, string>) =>
    res.status(422).json({ success: false, error: 'Certains champs sont invalides.', errors });

  /** Écrit (ou remplace) le brouillon ; s'il est identique au publié, il est supprimé. */
  const persistHeroDraft = (id: string, changeType: ChangeType, values: SlideValues, actor: string, now: string) => {
    const live = db.get<any>('SELECT * FROM hero_slides WHERE id=?', id);
    if (changeType === 'UPDATE' && live && EDITABLE_FIELDS.every((field) => values[field] === liveValues(live)[field])) {
      db.run('DELETE FROM hero_slide_drafts WHERE id=?', id);
      return;
    }
    const exists = db.get<any>('SELECT id FROM hero_slide_drafts WHERE id=?', id);
    const columns = EDITABLE_FIELDS.join(',');
    const params = EDITABLE_FIELDS.map((field) => values[field]);
    if (exists) {
      db.run(`UPDATE hero_slide_drafts SET change_type=?,${EDITABLE_FIELDS.map((f) => `${f}=?`).join(',')},updated_at=?,updated_by=? WHERE id=?`,
        changeType, ...params, now, actor, id);
    } else {
      db.run(`INSERT INTO hero_slide_drafts (id,change_type,${columns},created_at,updated_at,updated_by) VALUES (?,?,${EDITABLE_FIELDS.map(() => '?').join(',')},?,?,?)`,
        id, changeType, ...params, now, now, actor);
    }
  };

  router.get('/hero-slides/manage', requireAdmin(db, 'content:read'), (_req, res) => {
    const slides = heroMerged();
    res.json({
      success: true,
      data: slides.map(heroSlideSummary),
      pendingCount: draftRowsById(db).size,
      maxCards: heroMaxCards(),
      serverTime: new Date().toISOString(),
    });
  });

  // Aperçu = exactement ce que verrait le visiteur si les brouillons étaient publiés.
  router.get('/hero-slides/preview', requireAdmin(db, 'content:read'), (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, data: previewCards(db, heroMaxCards(), Date.now()), pendingCount: draftRowsById(db).size });
  });

  router.post('/hero-slides/drafts', requireAdmin(db, 'content:write'), (req, res) => {
    const { values, errors } = validateSlideForSave(db, req.body ?? {}, EMPTY_VALUES);
    if (Object.keys(errors).length) return heroInvalid(res, errors);
    const id = `hero_slide_${randomUUID()}`;
    const now = new Date().toISOString();
    persistHeroDraft(id, 'CREATE', values, admin(req)?.name || 'Système', now);
    audit(db, req, 'HERO_DRAFT_CREATE', 'HERO', id, null, values);
    res.status(201).json({ success: true, data: heroSlideSummary(heroFind(id)!) });
  });

  router.put('/hero-slides/drafts/:id', requireAdmin(db, 'content:write'), (req, res) => {
    const slide = heroFind(String(req.params.id));
    if (!slide) return res.status(404).json({ success: false, error: 'Carte introuvable.' });
    const { values, errors } = validateSlideForSave(db, req.body ?? {}, slide.values);
    if (Object.keys(errors).length) return heroInvalid(res, errors);
    // Nouvelle carte ⇒ reste CREATE ; carte publiée ⇒ UPDATE (une carte « à supprimer » redevient active).
    const changeType: ChangeType = slide.changeType === 'CREATE' ? 'CREATE' : 'UPDATE';
    const before = slide.values;
    persistHeroDraft(slide.id, changeType, values, admin(req)?.name || 'Système', new Date().toISOString());
    audit(db, req, 'HERO_DRAFT_UPDATE', 'HERO', slide.id, before, values);
    res.json({ success: true, data: heroSlideSummary(heroFind(slide.id)!) });
  });

  router.post('/hero-slides/drafts/:id/discard', requireAdmin(db, 'content:write'), (req, res) => {
    const id = String(req.params.id);
    if (!db.get<any>('SELECT id FROM hero_slide_drafts WHERE id=?', id)) {
      return res.status(404).json({ success: false, error: 'Aucun brouillon pour cette carte.' });
    }
    db.run('DELETE FROM hero_slide_drafts WHERE id=?', id);
    audit(db, req, 'HERO_DRAFT_DISCARD', 'HERO', id, null, null);
    const slide = heroFind(id);
    res.json({ success: true, data: slide ? heroSlideSummary(slide) : null });
  });

  // Suppression : une carte jamais publiée disparaît tout de suite ; une carte publiée est
  // marquée « à supprimer » et ne sort qu'à la publication (annulable par PUT ou abandon).
  router.delete('/hero-slides/:id', requireAdmin(db, 'content:write'), (req, res) => {
    const id = String(req.params.id);
    const draft = db.get<any>('SELECT * FROM hero_slide_drafts WHERE id=?', id);
    const live = db.get<any>('SELECT * FROM hero_slides WHERE id=?', id);
    if (!draft && !live) return res.status(404).json({ success: false, error: 'Carte introuvable.' });
    if (draft?.change_type === 'CREATE') {
      db.run('DELETE FROM hero_slide_drafts WHERE id=?', id);
    } else if (live) {
      persistHeroDraft(id, 'DELETE', liveValues(live), admin(req)?.name || 'Système', new Date().toISOString());
    }
    audit(db, req, 'HERO_DRAFT_DELETE', 'HERO', id, null, null);
    const slide = heroFind(id);
    res.json({ success: true, data: slide ? heroSlideSummary(slide) : null });
  });

  router.post('/hero-slides/reorder', requireAdmin(db, 'content:write'), (req, res) => {
    const ids: unknown[] = Array.isArray(req.body?.ids) ? req.body.ids : [];
    if (!ids.length) return res.status(400).json({ success: false, error: 'Liste d’ordre vide.' });
    const visible = new Map(heroMerged().filter((slide) => slide.changeType !== 'DELETE').map((slide) => [slide.id, slide]));
    const order = ids.map(String);
    if (new Set(order).size !== order.length) return res.status(400).json({ success: false, error: 'Carte listée deux fois.' });
    if (order.some((id) => !visible.has(id))) return res.status(400).json({ success: false, error: 'Carte inconnue ou supprimée.' });
    const now = new Date().toISOString();
    const actor = admin(req)?.name || 'Système';
    order.forEach((id, index) => {
      const slide = visible.get(id)!;
      const values = { ...slide.values, display_order: (index + 1) * 10 };
      persistHeroDraft(id, slide.changeType ?? 'UPDATE', values, actor, now);
    });
    audit(db, req, 'HERO_REORDER', 'HERO', null, null, { order });
    res.json({ success: true, data: heroMerged().map(heroSlideSummary) });
  });

  router.post('/hero-slides/discard-all', requireAdmin(db, 'content:write'), (req, res) => {
    const count = draftRowsById(db).size;
    db.run('DELETE FROM hero_slide_drafts');
    audit(db, req, 'HERO_DRAFT_DISCARD_ALL', 'HERO', null, null, { count });
    res.json({ success: true, data: { discarded: count } });
  });

  // Publication : tout ou rien. Chaque brouillon est revalidé ; une seule erreur ⇒ rien n'est appliqué.
  router.post('/hero-slides/publish', requireAdmin(db, 'content:write'), async (req, res) => {
    const drafts = [...draftRowsById(db).values()];
    if (!drafts.length) return res.status(409).json({ success: false, error: 'Aucune modification à publier.' });
    const problems: Record<string, Record<string, string>> = {};
    for (const draft of drafts) {
      if (draft.change_type === 'DELETE') continue;
      const { errors } = validateSlideForSave(db, draft as unknown as Record<string, unknown>, EMPTY_VALUES);
      // Visuel absent du disque : on ne publie jamais une carte qui pointe vers un fichier mort.
      if (!errors.image && !heroImageAvailable(draft.image)) {
        errors.image = 'Image introuvable sur le serveur : téléversez-la de nouveau.';
      }
      if (Object.keys(errors).length) problems[draft.id] = errors;
    }
    if (Object.keys(problems).length) {
      return res.status(422).json({ success: false, error: 'Publication refusée : des cartes sont incomplètes.', problems });
    }
    const now = new Date().toISOString();
    const actor = admin(req)?.name || 'Système';
    const counts = { created: 0, updated: 0, deleted: 0 };
    const needsPalette: Array<{ id: string; image: string }> = [];
    db.run('BEGIN');
    try {
      for (const draft of drafts) {
        if (draft.change_type === 'DELETE') {
          db.run('DELETE FROM hero_slides WHERE id=?', draft.id);
          counts.deleted += 1;
        } else if (draft.change_type === 'CREATE') {
          db.run(`INSERT INTO hero_slides (id,image,video,title,title_ar,subtitle,subtitle_ar,cta,cta_ar,target_url,display_order,active,
              created_at,updated_at,destination_type,destination_value,bg_mode,bg_color,published_from,published_to,palette)
            VALUES (?,?,?,?,?,?,?,?,?,'',?,?,?,?,?,?,?,?,?,?,'')`,
            draft.id, draft.image, draft.video, draft.title, draft.title_ar, draft.subtitle, draft.subtitle_ar,
            draft.cta, draft.cta_ar, draft.display_order, draft.active, draft.created_at || now, now,
            draft.destination_type, draft.destination_value, draft.bg_mode, draft.bg_color,
            draft.published_from, draft.published_to);
          counts.created += 1;
          needsPalette.push({ id: draft.id, image: draft.image });
        } else {
          const live = db.get<any>('SELECT image FROM hero_slides WHERE id=?', draft.id);
          db.run(`UPDATE hero_slides SET image=?,video=?,title=?,title_ar=?,subtitle=?,subtitle_ar=?,cta=?,cta_ar=?,
              destination_type=?,destination_value=?,bg_mode=?,bg_color=?,display_order=?,active=?,published_from=?,published_to=?,updated_at=?
            WHERE id=?`,
            draft.image, draft.video, draft.title, draft.title_ar, draft.subtitle, draft.subtitle_ar, draft.cta, draft.cta_ar,
            draft.destination_type, draft.destination_value, draft.bg_mode, draft.bg_color, draft.display_order, draft.active,
            draft.published_from, draft.published_to, now, draft.id);
          counts.updated += 1;
          // Palette recalculée seulement si l'image a changé.
          if (!live || String(live.image) !== draft.image) needsPalette.push({ id: draft.id, image: draft.image });
        }
      }
      db.run('DELETE FROM hero_slide_drafts');
      db.run('COMMIT');
    } catch (error) {
      db.run('ROLLBACK');
      throw error;
    }
    audit(db, req, 'HERO_PUBLISH', 'HERO', null, null, { ...counts, actor });
    // Hors transaction : la palette (sharp) ne bloque pas la publication.
    for (const slide of needsPalette) await refreshHeroSlidePalette(db, slide);
    const cards = previewCards(db, heroMaxCards(), Date.now());
    res.json({ success: true, data: counts, cards });
  });

  /* ==================== HOME BLOCKS — ترتيب وإظهار كتل الصفحة الرئيسية ==================== */
  const HOME_BLOCK_IDS = ['transition', 'discovery', 'brands', 'lens'] as const;

  router.get('/home-blocks', requireAdmin(db, 'content:read'), (_req, res) => {
    const rows = db.all<any>('SELECT id,sort_order sortOrder,visible FROM home_blocks ORDER BY sort_order,id');
    res.json({ success: true, data: rows.map((row) => ({ id: row.id, sortOrder: row.sortOrder, visible: Boolean(row.visible) })) });
  });

  router.put('/home-blocks', requireAdmin(db, 'content:write'), (req, res) => {
    const incoming = Array.isArray(req.body?.blocks) ? req.body.blocks : [];
    if (!incoming.length) return res.status(400).json({ success: false, error: 'Aucun bloc reçu.' });
    const now = new Date().toISOString();
    incoming.forEach((block: any, index: number) => {
      const id = String(block?.id || '');
      if (!HOME_BLOCK_IDS.includes(id as never)) return;
      const existing = db.get<any>('SELECT id FROM home_blocks WHERE id=?', id);
      if (existing) db.run('UPDATE home_blocks SET sort_order=?,visible=?,updated_at=? WHERE id=?', index, block?.visible === false ? 0 : 1, now, id);
      else db.run('INSERT INTO home_blocks (id,sort_order,visible,updated_at) VALUES (?,?,?,?)', id, index, block?.visible === false ? 0 : 1, now);
    });
    audit(db, req, 'UPDATE', 'HOME_BLOCKS', 'all', null, null);
    const rows = db.all<any>('SELECT id,sort_order sortOrder,visible FROM home_blocks ORDER BY sort_order,id');
    res.json({ success: true, data: rows.map((row) => ({ id: row.id, sortOrder: row.sortOrder, visible: Boolean(row.visible) })) });
  });

  /* ==================== « COVER » D'ACCUEIL — le nouveau bloc d'entrée (singleton 'global') ====================
   * Médias (images / vidéos téléversés), grand texte posé SUR le média, bouton
   * contour transparent, destination fermée, cadence du carrousel.
   * Contrat et validation : shared/homeCover.ts (partagés avec l'application). */
  const coverSettingsFrom = (row: any): CoverSettings => (row ? {
    enabled: row.enabled !== 0,
    title: String(row.title || ''),
    ctaLabel: String(row.cta_label || ''),
    destination: COVER_DESTINATIONS.includes(row.destination) ? row.destination : 'publications',
    autoplayIntervalMs: Math.max(MIN_COVER_INTERVAL_MS, Math.min(MAX_COVER_INTERVAL_MS, Number(row.autoplay_interval_ms) || 5000)),
  } : { ...DEFAULT_COVER_SETTINGS });
  const coverSlides = (): CoverSlide[] => db.all<any>(
    'SELECT id,type,url,poster,alt FROM home_cover_slides ORDER BY position ASC, created_at ASC'
  ).map((slide, index) => ({
    id: String(slide.id),
    type: (slide.type === 'video' ? 'video' : 'image') as CoverSlide['type'],
    url: String(slide.url || ''),
    poster: String(slide.poster || ''),
    alt: String(slide.alt || ''),
    position: index,
  }));
  const coverAdminView = () => {
    const settings = coverSettingsFrom(db.get<any>("SELECT * FROM home_cover_settings WHERE id='global'"));
    return { ...settings, slides: coverSlides(), preview: resolveCoverPublic(settings, coverSlides()) };
  };

  router.get('/home-cover', requireAdmin(db, 'content:read'), (_req, res) => {
    res.json({ success: true, data: coverAdminView() });
  });

  router.put('/home-cover', requireAdmin(db, 'content:write'), (req, res) => {
    const existing = coverSettingsFrom(db.get<any>("SELECT * FROM home_cover_settings WHERE id='global'"));
    const next = normalizeCoverInput(req.body, existing);
    if (!next) {
      return res.status(400).json({ success: false, error: 'Cover invalide : destination inconnue ou liste de médias attendue.' });
    }
    const now = new Date().toISOString();
    db.transaction(() => {
      db.run(`UPDATE home_cover_settings SET enabled=?,title=?,cta_label=?,destination=?,autoplay_interval_ms=?,updated_at=? WHERE id='global'`,
        next.settings.enabled ? 1 : 0, next.settings.title, next.settings.ctaLabel,
        next.settings.destination, next.settings.autoplayIntervalMs, now);
      // `slides: null` (absents du PUT) = la liste existante reste en place.
      if (next.slides) {
        db.run('DELETE FROM home_cover_slides');
        next.slides.forEach((slide, index) => {
          db.run('INSERT INTO home_cover_slides (id,position,type,url,poster,alt,created_at) VALUES (?,?,?,?,?,?,?)',
            slide.id, index, slide.type, slide.url, slide.poster, slide.alt, now);
        });
      }
    });
    audit(db, req, 'UPDATE', 'HOME_COVER', 'global', { ...existing }, next);
    res.json({ success: true, data: coverAdminView() });
  });

  /* ==================== CARROUSEL HERO — réglages (singleton 'global') ==================== */

  const carouselSettingsRowForApi = (row: any) => (row ? {
    enabled: row.enabled !== 0,
    maxCards: Math.max(1, Math.min(12, Number(row.max_cards) || 6)),
    autoplay: row.autoplay === 1,
    autoplayIntervalMs: Math.max(1000, Math.min(60000, Number(row.autoplay_interval_ms) || 5000)),
    transitionMs: Math.max(100, Math.min(2000, Number(row.transition_ms) || 300)),
    paginationVisible: row.pagination_visible !== 0,
  } : null);

  router.get('/hero-carousel-settings', requireAdmin(db, 'content:read'), (_req, res) => {
    res.json({ success: true, data: carouselSettingsRowForApi(db.get<any>("SELECT * FROM hero_carousel_settings WHERE id='global'")) });
  });

  router.put('/hero-carousel-settings', requireAdmin(db, 'content:write'), (req, res) => {
    const existing = db.get<any>("SELECT * FROM hero_carousel_settings WHERE id='global'");
    if (!existing) return res.status(404).json({ success: false, error: 'Réglages introuvables.' });
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const flag = (value: unknown, fallback: boolean) =>
      value === undefined ? fallback : value === true || value === 1 || value === '1';
    const clamped = (value: unknown, fallback: number, min: number, max: number) =>
      value === undefined ? fallback : Math.max(min, Math.min(max, Math.round(Number(value)) || fallback));
    db.run(`UPDATE hero_carousel_settings SET enabled=?,max_cards=?,autoplay=?,autoplay_interval_ms=?,transition_ms=?,pagination_visible=?,updated_at=? WHERE id='global'`,
      flag(body.enabled, existing.enabled !== 0) ? 1 : 0,
      clamped(body.maxCards, Number(existing.max_cards) || 6, 1, 12),
      flag(body.autoplay, existing.autoplay === 1) ? 1 : 0,
      clamped(body.autoplayIntervalMs, Number(existing.autoplay_interval_ms) || 5000, 1000, 60000),
      clamped(body.transitionMs, Number(existing.transition_ms) || 300, 100, 2000),
      flag(body.paginationVisible, existing.pagination_visible !== 0) ? 1 : 0,
      new Date().toISOString());
    res.json({ success: true, data: carouselSettingsRowForApi(db.get<any>("SELECT * FROM hero_carousel_settings WHERE id='global'")) });
  });

  router.post('/auth/logout', requireAdmin(db), (req, res) => {
    destroySession(db, req);
    clearAdminCookie(res);
    res.json({ success: true });
  });

  // ── Console Super Admin — sessions ouvertes (directive propriétaire 01/12 :
  //    « مركز الرقابة »). Lecture et révocation des sessions actives. Le droit
  //    `users:read` n'est détenu que par SUPER_ADMIN — aucune élargissement.
  router.get('/auth/sessions', requireAdmin(db, 'users:read'), (_req, res) => {
    const rows = db.all<any>(
      `SELECT s.id, s.user_id, u.name AS user_name, u.email AS user_email, u.role AS user_role,
              s.created_at, s.last_seen_at, s.expires_at, s.mfa_verified
         FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
        WHERE s.expires_at > ?
        ORDER BY s.last_seen_at DESC`,
      new Date().toISOString());
    // L'identifiant stocké est le SHA-256 du cookie de session : on n'expose
    // qu'un préfixe — suffisant pour désigner la session à fermer, jamais de
    // quoi reconstituer le cookie.
    res.json({ success: true, data: rows.map((row) => ({ ...row, id: String(row.id).slice(0, 12) })) });
  });

  router.delete('/auth/sessions/:id', requireAdmin(db, 'users:read'), (req, res) => {
    const prefix = String(req.params.id || '').trim();
    if (!/^[0-9a-f]{8,12}$/.test(prefix)) return res.status(400).json({ success: false, error: 'Identifiant de session invalide.' });
    const match = db.get<any>('SELECT id, user_id FROM admin_sessions WHERE id LIKE ?', `${prefix}%`);
    if (!match) return res.status(404).json({ success: false, error: 'Session introuvable (déjà fermée ?).' });
    const target = db.get<any>('SELECT name FROM admin_users WHERE id=?', match.user_id);
    db.run('DELETE FROM admin_sessions WHERE id=?', match.id);
    audit(db, req, 'REVOKE_SESSION', 'USERS', match.user_id, { session: prefix }, { revoked: target?.name ?? null });
    res.json({ success: true });
  });

  registerTwoFactorRoutes(router, db, (req, action, entityId) => audit(db, req, action, 'USERS', entityId, null, null));

  // ── Console SUPER ADMIN — gouvernance & approbations (directive 01/12 §1.F).
  //    Additif : file de demandes sensibles, décisions tracées avec preuve.
  registerGovernanceRoutes(router, db);

  // ZWS-01 · قرار المالك المعلّق رقم 1 (منفَّذ): سجل عمليات Z Sourcing الدائم —
  // قراءة بحدّ orders:read (نفس إذن كونسول Z Sourcing). لا كتابة من هنا.
  router.get('/zsourcing/operations', requireAdmin(db, 'commerce:read'), (req, res) => {
    const summary = summarizeSourcingOperations(db, typeof req.query.hours === 'string' ? Number(req.query.hours) || 24 : 24);
    const rows = listSourcingOperations(db, typeof req.query.limit === 'string' ? Number(req.query.limit) || 50 : 50);
    res.json({ success: true, data: { summary, rows } });
  });

  /* طلبات الحريف من Z Sourcing (أمر المالك 05/12 — تكامل السلة والـ CRM):
   * كل طلب بأسطره الكاملة (رابط 1688 + SKU + صورة المتغير + الكميات + اليوان)
   * والدينار مُحسوب من سعر الصرف المختم عند الاستلام. نفس حرس العمليات. */
  router.get('/zsourcing/orders', requireAdmin(db, 'commerce:read'), (req, res) => {
    const rows = listSourcingOrders(db, typeof req.query.limit === 'string' ? Number(req.query.limit) || 100 : 100);
    res.json({ success: true, data: { rows } });
  });

  router.post('/auth/change-password', requireAdmin(db), (req, res) => {
    const currentPassword = String(req.body?.currentPassword || '');
    const nextPassword = String(req.body?.newPassword || '');
    if (nextPassword.length < 12) return res.status(400).json({ success: false, error: 'Le nouveau mot de passe doit contenir au moins 12 caractères.' });
    const actor = admin(req);
    const user = db.get<any>('SELECT * FROM admin_users WHERE id=?', actor.id);
    if (!user || !verifyPassword(currentPassword, user.password_hash)) return res.status(400).json({ success: false, error: 'Mot de passe actuel incorrect.' });
    db.run('UPDATE admin_users SET password_hash=?, updated_at=? WHERE id=?', hashPassword(nextPassword), new Date().toISOString(), actor.id);
    db.run('DELETE FROM admin_sessions WHERE user_id=?', actor.id);
    clearAdminCookie(res);
    audit(db, req, 'CHANGE_PASSWORD', 'USERS', actor.id, null, null);
    res.json({ success: true });
  });

  router.get('/dashboard', requireAdmin(db, 'dashboard:read'), (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    if (!hasPermission(admin(req).role, 'commerce:read')) return res.json({ success: true, data: { scope: 'workspace' } });
    const range = Math.min(Math.max(Number(req.query.days) || 30, 7), 365);
    const since = new Date(Date.now() - range * 86400000).toISOString();
    const previousSince = new Date(Date.now() - range * 2 * 86400000).toISOString();
    const metrics = db.get<any>(`SELECT COUNT(*) orders, COALESCE(SUM(total_tnd),0) revenue,
      COUNT(DISTINCT customer_id) customers, COALESCE(AVG(total_tnd),0) average_basket
      FROM orders WHERE created_at>=? AND status!='CANCELLED'`, since);
    const previous = db.get<any>(`SELECT COUNT(*) orders, COALESCE(SUM(total_tnd),0) revenue,
      COUNT(DISTINCT customer_id) customers, COALESCE(AVG(total_tnd),0) average_basket
      FROM orders WHERE created_at>=? AND created_at<? AND status!='CANCELLED'`, previousSince, since);
    const arrivals = db.all<any>(`SELECT type,COUNT(*) count FROM arrivals WHERE status='ACTIVE' AND expected_arrival_at>? GROUP BY type`, new Date().toISOString());
    const statuses = db.all<any>('SELECT status,COUNT(*) count FROM orders GROUP BY status ORDER BY count DESC');
    const daily = db.all<any>(`SELECT substr(created_at,1,10) date,COUNT(*) orders,ROUND(SUM(total_tnd),2) revenue
      FROM orders WHERE created_at>=? AND status!='CANCELLED' GROUP BY substr(created_at,1,10) ORDER BY date`, since);
    const sources = db.all<any>(`SELECT source,COUNT(*) orders,ROUND(SUM(total_tnd),2) revenue FROM orders
      WHERE created_at>=? AND status!='CANCELLED' GROUP BY source ORDER BY orders DESC`, since);
    const recentOrders = db.all<any>(`SELECT o.id,o.order_number,o.status,o.payment_status,o.total_tnd,o.created_at,COALESCE(NULLIF(o.recipient_name,''),c.name) customer_name
      FROM orders o JOIN customers c ON c.id=o.customer_id ORDER BY o.created_at DESC LIMIT 8`);
    const ratio = (current: number, before: number) => before ? Math.round(((current - before) / before) * 1000) / 10 : null;
    res.json({ success: true, data: {
      range,
      metrics: {
        orders: Number(metrics.orders), revenue: Number(metrics.revenue), customers: Number(metrics.customers), averageBasket: Number(metrics.average_basket),
        changes: { orders: ratio(metrics.orders, previous.orders), revenue: ratio(metrics.revenue, previous.revenue), customers: ratio(metrics.customers, previous.customers), averageBasket: ratio(metrics.average_basket, previous.average_basket) },
        activeStandardArrivals: Number(arrivals.find((row) => row.type === 'STANDARD')?.count || 0),
        activeExpressArrivals: Number(arrivals.find((row) => row.type === 'EXPRESS')?.count || 0),
      }, statuses, daily, sources, recentOrders,
      // Le parcours d'achat, posé sur le même écran que les chiffres de vente : c'est la
      // seule façon qu'une fuite (caisse ouverte / commande non conclue) soit vue au moment
      // où l'on regarde les résultats, plutôt que découverte par un client mécontent.
      funnel: funnelSummary(db, range),
      aywebs: ayWebsAnalyticsSummary(db, range),
    } });
  });

  router.get('/aywebs/analytics', requireAdmin(db, 'commerce:read'), (req, res) => {
    res.json({ success: true, data: ayWebsAnalyticsSummary(db, Math.min(Math.max(Number(req.query.days) || 30, 1), 365)) });
  });

  /** Le parcours seul, pour être lu sans charger tout le tableau de bord. */
  router.get('/funnel', requireAdmin(db, 'commerce:read'), (req, res) => {
    res.json({ success: true, data: funnelSummary(db, Math.min(Math.max(Number(req.query.days) || 30, 1), 365)) });
  });

  router.get('/zayrovix-reviews', requireAdmin(db, 'commerce:read'), (req, res) => {
    const page = parsePositiveInteger(req.query.page, 1, 100000);
    const pageSize = parsePositiveInteger(req.query.pageSize, 20, 100);
    const requestedStatus = String(req.query.status || '').trim() as ZayrovixReviewStatus | '';
    if (requestedStatus && !zayrovixReviewStatuses.includes(requestedStatus)) {
      return res.status(400).json({ success: false, error: 'Statut de demande invalide.' });
    }
    const search = String(req.query.search || '').trim().slice(0, 160);
    const { rows, total } = listZayrovixReviews(db, { status: requestedStatus, search, page, pageSize });
    return res.json({ success: true, data: rows, pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) } });
  });

  router.get('/zayrovix-reviews/:id', requireAdmin(db, 'commerce:read'), (req, res) => {
    const request = getZayrovixReviewForAdmin(db, String(req.params.id || ''));
    if (!request) return res.status(404).json({ success: false, error: 'Demande ZAYROVIX introuvable.' });
    return res.json({ success: true, data: request });
  });

  router.put('/zayrovix-reviews/:id', requireAdmin(db, 'orders:write'), (req, res) => {
    const existing = getZayrovixReviewForAdmin(db, String(req.params.id || ''));
    if (!existing) return res.status(404).json({ success: false, error: 'Demande ZAYROVIX introuvable.' });
    const status = String(req.body?.status || '') as ZayrovixReviewStatus;
    if (!zayrovixReviewStatuses.includes(status)) return res.status(400).json({ success: false, error: 'Statut invalide.' });
    const rawPrice = req.body?.quotedPrice;
    const quotedPrice = rawPrice === '' || rawPrice == null ? null : Number(rawPrice);
    const quotedCurrency = String(req.body?.quotedCurrency || '').trim().toUpperCase();
    if (quotedPrice != null && (!Number.isFinite(quotedPrice) || quotedPrice <= 0 || quotedPrice > 1_000_000)) {
      return res.status(400).json({ success: false, error: 'Prix confirmé invalide.' });
    }
    if (status === 'QUOTED' && (quotedPrice == null || !/^[A-Z]{3}$/.test(quotedCurrency))) {
      return res.status(400).json({ success: false, error: 'Un prix et une devise confirmés sont requis pour envoyer un devis.' });
    }
    let verifiedUrl = String(req.body?.verifiedUrl || '').trim().slice(0, 2048);
    if (verifiedUrl) {
      const safeUrl = sanitizeProductUrl(verifiedUrl);
      if (!safeUrl) return res.status(400).json({ success: false, error: 'Lien de vérification invalide.' });
      const parsed = new URL(safeUrl);
      if (parsed.username || parsed.password) return res.status(400).json({ success: false, error: 'Lien de vérification invalide.' });
      verifiedUrl = parsed.toString();
    }
    const clean = (value: unknown, limit: number) => String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, limit);
    const updated = updateZayrovixReview(db, existing.id, {
      status,
      quotedPrice,
      quotedCurrency: quotedPrice == null ? null : quotedCurrency,
      verifiedVariant: clean(req.body?.verifiedVariant, 240),
      verifiedUrl,
      customerMessage: clean(req.body?.customerMessage, 1000),
      adminNote: clean(req.body?.adminNote, 2000),
      adminId: admin(req).id,
    });
    audit(db, req, 'STATUS_CHANGE', 'ZAYROVIX_REVIEWS', existing.id, existing, updated);
    if (existing.account_id && existing.status !== status && ['QUOTED', 'REJECTED'].includes(status)) {
      const title = status === 'QUOTED' ? 'Votre produit ZAYROVIX a été vérifié' : 'Mise à jour de votre demande ZAYROVIX';
      const message = status === 'QUOTED'
        ? `Le prix et la disponibilité de « ${String(existing.title).slice(0, 100)} » ont été vérifiés.`
        : (clean(req.body?.customerMessage, 500) || `La demande pour « ${String(existing.title).slice(0, 100)} » ne peut pas être confirmée actuellement.`);
      db.run(`INSERT INTO customer_notifications (id,account_id,type,title,message,action_url,created_at)
        VALUES (?,?,?,?,?,?,?)`, `notification_${randomUUID()}`, existing.account_id, 'GENERAL', title, message, '/account?tab=notifications', new Date().toISOString());
    }
    return res.json({ success: true, data: updated });
  });

  router.get('/assistant-support', requireAdmin(db, 'commerce:read'), (req, res) => {
    const page = parsePositiveInteger(req.query.page, 1, 100000);
    const pageSize = parsePositiveInteger(req.query.pageSize, 20, 100);
    const search = String(req.query.search || '').trim().slice(0, 160);
    const status = ['PENDING','IN_PROGRESS','RESOLVED','CLOSED'].includes(String(req.query.status)) ? String(req.query.status) : '';
    const filters: string[] = [];
    const params: any[] = [];
    if (search) {
      filters.push('(t.id LIKE ? OR t.reason LIKE ? OR t.contact LIKE ? OR a.display_name LIKE ?)');
      params.push(...Array(4).fill(`%${search}%`));
    }
    if (status) { filters.push('t.status=?'); params.push(status); }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const total = Number(db.get<any>(`SELECT COUNT(*) count FROM assistant_support_tickets t
      LEFT JOIN customer_accounts a ON a.id=t.account_id ${where}`, ...params)?.count || 0);
    const rows = db.all<any>(`SELECT t.id,t.conversation_id,t.account_id,t.contact,t.reason,t.status,t.priority,
      t.assigned_to,t.created_at,t.updated_at,t.resolved_at,a.display_name account_name,u.name assigned_name
      FROM assistant_support_tickets t
      LEFT JOIN customer_accounts a ON a.id=t.account_id LEFT JOIN admin_users u ON u.id=t.assigned_to
      ${where} ORDER BY CASE t.priority WHEN 'HIGH' THEN 0 ELSE 1 END,t.created_at DESC LIMIT ? OFFSET ?`,
    ...params, pageSize, (page - 1) * pageSize);
    return res.json({ success: true, data: rows, pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) } });
  });

  router.get('/assistant-support/:id', requireAdmin(db, 'commerce:read'), (req, res) => {
    const row = db.get<any>(`SELECT t.id,t.conversation_id,t.account_id,t.contact,t.reason,t.context_excerpt,t.status,t.priority,
      t.assigned_to,t.admin_note,t.created_at,t.updated_at,t.resolved_at,a.display_name account_name,a.email account_email,a.phone account_phone,u.name assigned_name
      FROM assistant_support_tickets t LEFT JOIN customer_accounts a ON a.id=t.account_id
      LEFT JOIN admin_users u ON u.id=t.assigned_to WHERE t.id=?`, req.params.id);
    if (!row) return res.status(404).json({ success: false, error: 'Ticket support introuvable.' });
    return res.json({ success: true, data: row });
  });

  /* ===== ZAYROVI Lens Test Lab + AI Discovery (évaluation humaine, aucun auto-changement) ===== */
  const labUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 6 * 1024 * 1024, files: 1 } });

  router.post('/lens-lab/run', requireAdmin(db, 'settings:write'), labUpload.single('image'), async (req, res) => {
    const file = req.file;
    if (!file?.buffer?.length) return res.status(400).json({ success: false, error: 'Image requise.' });
    try {
      const normalized = await normalizeUploadedImage(file.buffer, file.mimetype);
      const started = Date.now();
      const lensRun = await runLensPipeline(db, normalized.buffer, normalized.mimeType, { executionLane: 'active' });
      const lens = lensRun.canonicalValue();
      const ocrText = await ocrRecognize(normalized.buffer).catch(() => '');
      const ocr = ocrText ? analyzeOcrText(ocrText) : null;
      const durationMs = Date.now() - started;
      const id = `lab_${randomUUID()}`;
      db.run(`INSERT INTO lens_lab_runs (id,image_hash,question,result_json,duration_ms,created_at) VALUES (?,?,?,?,?,?)`,
        id, hashImage(normalized.buffer), String(req.body?.question || '').slice(0, 300),
        JSON.stringify({ lens, ocr }).slice(0, 20000), durationMs, new Date().toISOString());
      audit(db, req, 'ACCESS', 'LENS_LAB', id, null, { imageBytes: file.buffer.length, durationMs, question: String(req.body?.question || '').slice(0, 120) });
      res.json({ success: true, data: { id, lens, ocr, durationMs } });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error?.message || 'Analyse impossible.' });
    }
  });

  router.get('/lens-lab/history', requireAdmin(db, 'reports:read'), (req, res) => {
    const rows = db.all<any>(`SELECT id,image_hash,question,duration_ms,created_at,result_json FROM lens_lab_runs ORDER BY created_at DESC LIMIT 30`);
    res.json({ success: true, data: rows.map((row) => {
      let pricing = null; let confidence = 0; let verified = false;
      try { const parsed = JSON.parse(row.result_json); pricing = parsed?.lens?.pricing || null; confidence = parsed?.lens?.confidence || 0; verified = Boolean(parsed?.lens?.verified); } catch { /* */ }
      return { id: row.id, imageHash: row.image_hash, question: row.question, durationMs: row.duration_ms, createdAt: row.created_at, pricing, confidence, verified };
    }) });
  });

  router.post('/lens-lab/:id/evaluate', requireAdmin(db, 'settings:write'), (req, res) => {
    const run = db.get<any>(`SELECT * FROM lens_lab_runs WHERE id=?`, req.params.id);
    if (!run) return res.status(404).json({ success: false, error: 'Run introuvable.' });
    const expectedPrice = Number(req.body?.expectedPrice);
    if (!Number.isFinite(expectedPrice) || expectedPrice <= 0) return res.status(400).json({ success: false, error: 'Prix attendu invalide.' });
    const expectedCurrency = /^[A-Z]{3}$/.test(String(req.body?.expectedCurrency || '').toUpperCase()) ? String(req.body.expectedCurrency).toUpperCase() : null;
    let actual: any = {};
    try { actual = JSON.parse(run.result_json)?.lens || {}; } catch { /* */ }
    const detected = actual?.pricing?.sale_price ?? actual?.pricing?.total_price ?? null;
    const errorType = String(req.body?.errorType || '').trim() || (detected == null ? 'PRICE_MISSED' : 'NONE');
    recordLensEvaluation(db, {
      executionLane: 'active',
      imageHash: run.image_hash,
      expected: { price: expectedPrice, currency: expectedCurrency },
      actual: { price: detected, currency: actual?.pricing?.currency || null, confidence: actual?.confidence || 0 },
      errorType, note: String(req.body?.note || '').slice(0, 500), source: 'lab',
    });
    audit(db, req, 'UPDATE', 'LENS_LAB', req.params.id, { errorType: null }, { errorType, note: String(req.body?.note || '').slice(0, 200) });
    res.json({ success: true, data: { errorType } });
  });

  /* ===== Social : Publications & Reels (cahier des charges) ===== */
  const socialList = (table: string, res: Response) => {
    const rows = db.all<any>(`SELECT * FROM ${table} ORDER BY publish_at DESC`);
    if (table === 'publications') for (const row of rows) row.product_ids = db.all<any>("SELECT product_id FROM content_products WHERE content_kind='publication' AND content_id=? ORDER BY sort_order", row.id).map(link => link.product_id);
    // Z-Reactions (11/11) : la console voit la même famille que l'application —
    // J'aime, J'adore, Je n'aime pas — détaillée, pas seulement le total affiché.
    if (table === 'reels') for (const row of rows) {
      row.reaction_likes = db.get<any>("SELECT COUNT(*) n FROM story_interactions WHERE target_id=? AND type='like'", row.id)?.n ?? 0;
      row.loves = db.get<any>('SELECT COUNT(*) n FROM social_loves WHERE target_id=?', row.id)?.n ?? 0;
      row.dislikes = db.get<any>('SELECT COUNT(*) n FROM publication_dislikes WHERE target_id=?', row.id)?.n ?? 0;
    }
    res.json({ success: true, data: rows });
  };

  router.get('/publication-feed-settings', requireAdmin(db, 'content:read'), (_req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ success: true, data: readPublicationFeedSettings(db) });
  });
  router.put('/publication-feed-settings', requireAdmin(db, 'content:write'), (req, res) => {
    const existing = readPublicationFeedSettings(db);
    const next = normalizePublicationFeedSettings(req.body, existing);
    if (!next) return res.status(400).json({ success: false, error: 'Réglages Feed invalides. Vérifiez les titres, catégories et leur visibilité.' });
    db.run("UPDATE publication_feed_settings SET config_json=?,updated_at=? WHERE id='global'", JSON.stringify(next), new Date().toISOString());
    audit(db, req, 'UPDATE', 'PUBLICATION_FEED', 'global', existing, next);
    res.json({ success: true, data: next });
  });

  // Editorial engagement only: deduplicated observed views/shares, not billable advertising impressions.
  router.get('/publication-insights', requireAdmin(db, 'content:read'), (_req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ success: true, data: db.all<any>(`SELECT p.id,p.title,p.sponsored,p.sponsor_name,p.status,
      ${socialTotalSql('p.id', 'view')} views,
      ${socialTotalSql('p.id', 'like')} likes,
      ${socialTotalSql('p.id', 'love')} loves,
      ${socialTotalSql('p.id', 'dislike')} dislikes,
      ${socialTotalSql('p.id', 'comment')} comments,
      ${socialTotalSql('p.id', 'share')} shares,
      (SELECT COUNT(*) FROM publication_preferences pref WHERE pref.publication_id=p.id AND pref.saved=1) saves
      FROM publications p ORDER BY p.publish_at DESC`) });
  });

  /* ===== Page Publication : modèles de blocs (13/11) — remplace l'ancien onglet Publication ===== */
  router.get('/social-commerce/edition', requireAdmin(db, 'content:read'), (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, data: readEditionState(db) });
  });
  router.put('/social-commerce/edition', requireAdmin(db, 'content:write'), (req, res) => {
    const result = updateEditionState(db, req.body?.action, req.body?.revision, req.body?.draft, new Date().toISOString());
    if (result.status !== 200) return res.status(result.status).json({ success: false, error: result.error });
    audit(db, req, 'UPDATE', 'SOCIAL_COMMERCE_EDITION', 'global', null, { action: req.body.action, revision: result.state.revision });
    res.json({ success: true, data: result.state });
  });

  router.get('/publications', requireAdmin(db, 'content:read'), (_req, res) => socialList('publications', res));
  router.post('/publications', requireAdmin(db, 'content:write'), (req, res) => {
    const title = String(req.body?.title || '').trim().slice(0, 150);
    const channelId = String(req.body?.channel_id || '');
    const category = String(req.body?.category ?? '');
    if (category && !PUBLICATION_CATEGORIES.includes(category as any)) return res.status(400).json({ success: false, error: 'Catégorie Publication invalide.' });
    const imageUrl = linkOrReject(res, req.body?.image_url, 'image');
    if (imageUrl === null) return;
    const content = normalizePublicationContent(req.body, undefined);
    if (!content) return res.status(400).json({ success: false, error: 'Type, médias ou options de publication invalides.' });
    if (!title || (!imageUrl && !isPublicationCampaign(content.template)) || !db.get('SELECT id FROM story_publishers WHERE id=?', channelId)) {
      return res.status(400).json({ success: false, error: 'Titre, image et canal obligatoires (image facultative pour les campagnes colorées).' });
    }
    const extraProducts = productIdsOrReject(res, db, req.body?.product_ids);
    if (extraProducts === null) return;
    // Tiroir à plusieurs articles : pas de « produit principal » à choisir en plus.
    // Le premier article de la liste fait foi pour `product_id` (compatibilité).
    const primaryProductId = String(req.body?.product_id ?? '').trim() || extraProducts[0] || '';
    const shoppable = decideShoppable(req.body?.content_mode ?? (isPublicationCampaign(content.template) ? 'shoppable' : undefined), primaryProductId, (pid) => catalogueProductSnapshot(db, pid));
    if (shoppable.ok === false) return res.status(400).json({ success: false, code: shoppable.code, error: shoppable.error });
    if (isPublicationCampaign(content.template) && shoppable.mode !== 'shoppable') return res.status(400).json({ success: false, error: 'Associez au moins un produit à la campagne.' });
    if (content.actionLabel && content.actionTarget === 'products' && !shoppable.productId && !extraProducts.length) return res.status(400).json({ success: false, error: 'Associez un produit avant d’activer ce bouton.' });
    if ((content.type === 'product' && !shoppable.productId && !extraProducts.length) || (content.type === 'collection' && !shoppable.productId && !extraProducts.length && content.media.length < 2)) return res.status(400).json({ success: false, error: 'Produit ou collection de médias obligatoire.' });
    const now = new Date().toISOString();
    const id = `publication_${randomUUID()}`;
    db.run(`INSERT INTO publications (id,title,subtitle,channel_id,image_url,remark,publish_at,status,content_mode,product_id,created_at,updated_at,category,media_origin) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      id, title, String(req.body?.subtitle || '').slice(0, 150), channelId, imageUrl, String(req.body?.remark || ''),
      req.body?.publish_at ? String(req.body.publish_at) : now, ['brouillon','publie','archive'].includes(req.body?.status) ? req.body.status : 'brouillon',
      shoppable.mode, shoppable.productId, now, now, category, (isGeneratedPublicationEditorialAsset(imageUrl) || content.media.some(item => isGeneratedPublicationEditorialAsset(item.url))) ? 'generated' : 'uploaded');
    db.run(`UPDATE publications SET post_type=?,media_json=?,description=?,description_position=?,sponsored=?,sponsor_name=?,audience=?,topic=?,template_id=?,action_label=?,action_target=?,show_title=? WHERE id=?`,
      content.type, JSON.stringify(content.media), content.description, content.descriptionPosition, content.sponsored ? 1 : 0, content.sponsorName, content.audience, content.topic, content.template, content.actionLabel, content.actionTarget, content.showTitle ? 1 : 0, id);
    if (extraProducts.length > 0) setContentProducts(db, 'publication', id, extraProducts, now);
    else syncContentProductsFromLegacy(db, 'publication', id, shoppable.mode, shoppable.productId);
    audit(db, req, 'CREATE', 'SOCIAL_PUBLICATIONS', id, null, db.get<any>('SELECT * FROM publications WHERE id=?', id));
    res.status(201).json({ success: true, data: { id } });
  });
  router.put('/publications/:id', requireAdmin(db, 'content:write'), (req, res) => {
    const row = db.get<any>(`SELECT * FROM publications WHERE id=?`, req.params.id);
    if (!row) return res.status(404).json({ success: false, error: 'Publication introuvable.' });
    const category = String(req.body?.category ?? row.category ?? '');
    if (category && !PUBLICATION_CATEGORIES.includes(category as any)) return res.status(400).json({ success: false, error: 'Catégorie Publication invalide.' });
    const imageUrl = req.body?.image_url !== undefined ? linkOrReject(res, req.body.image_url, 'image') : row.image_url;
    if (imageUrl === null) return;
    const content = normalizePublicationContent(req.body, row);
    if (!content) return res.status(400).json({ success: false, error: 'Type, médias ou options de publication invalides.' });
    const extraProducts = productIdsOrReject(res, db, req.body?.product_ids);
    if (extraProducts === null) return;
    const primaryProductId = String(req.body?.product_id ?? '').trim()
      || extraProducts[0]
      || (req.body?.product_id === undefined ? row.product_id : '');
    const shoppable = decideShoppable(req.body?.content_mode ?? (isPublicationCampaign(content.template) ? 'shoppable' : row.content_mode), primaryProductId,
      (pid) => catalogueProductSnapshot(db, pid));
    if (shoppable.ok === false) return res.status(400).json({ success: false, code: shoppable.code, error: shoppable.error });
    const linkedCount = req.body?.product_ids !== undefined ? extraProducts.length : Number(db.get<any>("SELECT COUNT(*) n FROM content_products WHERE content_kind='publication' AND content_id=?", row.id)?.n || 0);
    if (isPublicationCampaign(content.template) && shoppable.mode !== 'shoppable') return res.status(400).json({ success: false, error: 'Associez au moins un produit à la campagne.' });
    if (!isPublicationCampaign(content.template) && isPublicationCampaign(row.template_id) && !imageUrl) return res.status(400).json({ success: false, error: 'Ajoutez un visuel pour ce modèle.' });
    if (content.actionLabel && content.actionTarget === 'products' && !shoppable.productId && !linkedCount) return res.status(400).json({ success: false, error: 'Associez un produit avant d’activer ce bouton.' });
    if ((content.type === 'product' && !shoppable.productId && !linkedCount) || (content.type === 'collection' && !shoppable.productId && !linkedCount && content.media.length < 2)) return res.status(400).json({ success: false, error: 'Produit ou collection de médias obligatoire.' });
    db.run(`UPDATE publications SET title=?, subtitle=?, image_url=?, remark=?, publish_at=?, status=?, content_mode=?, product_id=?, updated_at=?, category=?, media_origin=? WHERE id=?`,
      String(req.body?.title ?? row.title).slice(0, 150), String(req.body?.subtitle ?? row.subtitle).slice(0, 150),
      String(imageUrl).slice(0, 500), String(req.body?.remark ?? row.remark),
      req.body?.publish_at ? String(req.body.publish_at) : row.publish_at,
      ['brouillon','publie','archive'].includes(req.body?.status) ? req.body.status : row.status,
      shoppable.mode, shoppable.productId, new Date().toISOString(), category, (isGeneratedPublicationEditorialAsset(imageUrl) || content.media.some(item => isGeneratedPublicationEditorialAsset(item.url))) ? 'generated' : imageUrl !== row.image_url ? 'uploaded' : row.media_origin, req.params.id);
    db.run(`UPDATE publications SET post_type=?,media_json=?,description=?,description_position=?,sponsored=?,sponsor_name=?,audience=?,topic=?,template_id=?,action_label=?,action_target=?,show_title=? WHERE id=?`,
      content.type, JSON.stringify(content.media), content.description, content.descriptionPosition, content.sponsored ? 1 : 0, content.sponsorName, content.audience, content.topic, content.template, content.actionLabel, content.actionTarget, content.showTitle ? 1 : 0, req.params.id);
    if (req.body?.product_ids !== undefined) setContentProducts(db, 'publication', req.params.id, extraProducts);
    else if (req.body?.product_id !== undefined || req.body?.content_mode !== undefined) syncContentProductsFromLegacy(db, 'publication', req.params.id, shoppable.mode, shoppable.productId);
    audit(db, req, 'UPDATE', 'SOCIAL_PUBLICATIONS', req.params.id, row, db.get<any>('SELECT * FROM publications WHERE id=?', req.params.id));
    res.json({ success: true });
  });
  router.delete('/publications/:id', requireAdmin(db, 'content:write'), (req, res) => {
    const existing = db.get<any>('SELECT * FROM publications WHERE id=?', req.params.id);
    db.run(`DELETE FROM publications WHERE id=?`, req.params.id);
    audit(db, req, 'DELETE', 'SOCIAL_PUBLICATIONS', req.params.id, existing ? { title: existing.title, status: existing.status, channel: existing.channel_id } : null, null);
    res.json({ success: true });
  });

  router.get('/reels', requireAdmin(db, 'content:read'), (_req, res) => socialList('reels', res));
  router.post('/reels', requireAdmin(db, 'content:write'), (req, res) => {
    const title = String(req.body?.title || '').trim().slice(0, 150);
    const channelId = String(req.body?.channel_id || '');
    const videoUrl = linkOrReject(res, req.body?.video_url, 'video');
    if (videoUrl === null) return;
    const posterUrl = linkOrReject(res, req.body?.poster_url, 'image');
    if (posterUrl === null) return;
    if (!title || !videoUrl || !db.get('SELECT id FROM story_publishers WHERE id=?', channelId)) {
      return res.status(400).json({ success: false, error: 'Titre, vidéo et canal obligatoires.' });
    }
    const extraProducts = productIdsOrReject(res, db, req.body?.product_ids);
    if (extraProducts === null) return;
    const primaryProductId = String(req.body?.product_id ?? '').trim() || extraProducts[0] || '';
    const shoppable = decideShoppable(req.body?.content_mode, primaryProductId, (pid) => catalogueProductSnapshot(db, pid));
    if (shoppable.ok === false) return res.status(400).json({ success: false, code: shoppable.code, error: shoppable.error });
    const now = new Date().toISOString();
    const id = `reel_${randomUUID()}`;
    db.run(`INSERT INTO reels (id,title,channel_id,description,video_url,poster_url,duration_seconds,publish_at,status,views,likes,content_mode,product_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,0,0,?,?,?,?)`,
      id, title, channelId, String(req.body?.description || ''), videoUrl.slice(0, 500), posterUrl.slice(0, 500),
      Number.isFinite(Number(req.body?.duration_seconds)) ? Math.max(0, Math.round(Number(req.body.duration_seconds))) : 0,
      req.body?.publish_at ? String(req.body.publish_at) : now, ['brouillon','publie','archive'].includes(req.body?.status) ? req.body.status : 'brouillon',
      shoppable.mode, shoppable.productId, now, now);
    if (extraProducts.length > 0) setContentProducts(db, 'reel', id, extraProducts, now);
    else syncContentProductsFromLegacy(db, 'reel', id, shoppable.mode, shoppable.productId);
    audit(db, req, 'CREATE', 'SOCIAL_REELS', id, null, db.get<any>('SELECT * FROM reels WHERE id=?', id));
    res.status(201).json({ success: true, data: { id } });
  });
  router.put('/reels/:id', requireAdmin(db, 'content:write'), (req, res) => {
    const row = db.get<any>(`SELECT * FROM reels WHERE id=?`, req.params.id);
    if (!row) return res.status(404).json({ success: false, error: 'Reel introuvable.' });
    const videoUrl = req.body?.video_url !== undefined ? linkOrReject(res, req.body.video_url, 'video') : row.video_url;
    if (videoUrl === null) return;
    const posterUrl = req.body?.poster_url !== undefined ? linkOrReject(res, req.body.poster_url, 'image') : row.poster_url;
    if (posterUrl === null) return;
    const extraProducts = productIdsOrReject(res, db, req.body?.product_ids);
    if (extraProducts === null) return;
    const primaryProductId = String(req.body?.product_id ?? '').trim()
      || extraProducts[0]
      || (req.body?.product_id === undefined ? row.product_id : '');
    const shoppable = decideShoppable(req.body?.content_mode ?? row.content_mode, primaryProductId,
      (pid) => catalogueProductSnapshot(db, pid));
    if (shoppable.ok === false) return res.status(400).json({ success: false, code: shoppable.code, error: shoppable.error });
    db.run(`UPDATE reels SET title=?, description=?, video_url=?, poster_url=?, duration_seconds=?, publish_at=?, status=?, content_mode=?, product_id=?, updated_at=? WHERE id=?`,
      String(req.body?.title ?? row.title).slice(0, 150), String(req.body?.description ?? row.description),
      String(videoUrl).slice(0, 500),
      String(posterUrl || '').slice(0, 500),
      Number.isFinite(Number(req.body?.duration_seconds)) ? Math.max(0, Math.round(Number(req.body.duration_seconds))) : row.duration_seconds,
      req.body?.publish_at ? String(req.body.publish_at) : row.publish_at,
      ['brouillon','publie','archive'].includes(req.body?.status) ? req.body.status : row.status,
      shoppable.mode, shoppable.productId, new Date().toISOString(), req.params.id);
    if (req.body?.product_ids !== undefined) setContentProducts(db, 'reel', req.params.id, extraProducts);
    else syncContentProductsFromLegacy(db, 'reel', req.params.id, shoppable.mode, shoppable.productId);
    audit(db, req, 'UPDATE', 'SOCIAL_REELS', req.params.id, row, db.get<any>('SELECT * FROM reels WHERE id=?', req.params.id));
    res.json({ success: true });
  });
  router.delete('/reels/:id', requireAdmin(db, 'content:write'), (req, res) => {
    const existing = db.get<any>('SELECT * FROM reels WHERE id=?', req.params.id);
    db.run(`DELETE FROM reels WHERE id=?`, req.params.id);
    audit(db, req, 'DELETE', 'SOCIAL_REELS', req.params.id, existing ? { title: existing.title, status: existing.status, channel: existing.channel_id } : null, null);
    res.json({ success: true });
  });

  router.get('/story-publishers', requireAdmin(db, 'content:read'), (_req, res) => {
    res.json({ success: true, data: db.all<any>(`SELECT * FROM story_publishers ORDER BY official DESC, name`) });
  });

  router.post('/story-publishers', requireAdmin(db, 'content:write'), (req, res) => {
    const name = String(req.body?.name || '').trim().slice(0, 60);
    if (name.length < 2) return res.status(400).json({ success: false, error: 'Nom requis.' });
    const slug = String(req.body?.slug || name).toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 40) || 'CANAL';
    const now = new Date().toISOString();
    const id = `pub_${randomUUID().slice(0, 8)}`;
    try {
      db.run(`INSERT INTO story_publishers (id,slug,name,subtitle,avatar,official,created_at,updated_at) VALUES (?,?,?,?,?,0,?,?)`,
        id, slug, name, String(req.body?.subtitle || '').slice(0, 60), String(req.body?.avatar || '').slice(0, 500), now, now);
      audit(db, req, 'CREATE', 'SOCIAL_PUBLISHERS', id, null, { slug, name });
      res.status(201).json({ success: true, data: { id } });
    } catch { res.status(409).json({ success: false, error: 'Ce canal existe déjà.' }); }
  });

  router.put('/story-publishers/:id', requireAdmin(db, 'content:write'), (req, res) => {
    const existing = db.get<any>(`SELECT * FROM story_publishers WHERE id=?`, req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Canal introuvable.' });
    const name = String(req.body?.name ?? existing.name).trim().slice(0, 60);
    db.run(`UPDATE story_publishers SET name=?, subtitle=?, avatar=?, updated_at=? WHERE id=?`,
      name || existing.name, String(req.body?.subtitle ?? existing.subtitle).slice(0, 60),
      String(req.body?.avatar ?? existing.avatar).slice(0, 500), new Date().toISOString(), req.params.id);
    audit(db, req, 'UPDATE', 'SOCIAL_PUBLISHERS', req.params.id, { name: existing.name, subtitle: existing.subtitle, avatar: existing.avatar }, { name: name || existing.name, subtitle: String(req.body?.subtitle ?? existing.subtitle).slice(0, 60) });
    res.json({ success: true });
  });

  router.delete('/story-publishers/:id', requireAdmin(db, 'content:write'), (req, res) => {
    const existing = db.get<any>(`SELECT * FROM story_publishers WHERE id=?`, req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Canal introuvable.' });
    if (existing.official) return res.status(400).json({ success: false, error: 'Le canal officiel ne peut pas être supprimé.' });
    db.run(`DELETE FROM story_publishers WHERE id=?`, req.params.id);
    res.json({ success: true });
  });

  router.get('/stories-stats', requireAdmin(db, 'content:read'), (_req, res) => {
    const rows = db.all<any>(`SELECT target_id, type, COUNT(*) n FROM story_interactions GROUP BY target_id, type`);
    const stats: Record<string, any> = {};
    for (const row of rows) {
      stats[row.target_id] = stats[row.target_id] || { views: 0, likes: 0, comments: 0, shares: 0 };
      stats[row.target_id][`${row.type}s`] = Number(row.n);
    }
    res.json({ success: true, data: stats });
  });

  /* ===== وكيل مجلتي — محرر AI Core داخل الأدمين فقط ===== */
  router.get('/magazine-agent/status', requireAdmin(db, 'content:read'), (_req, res) => {
    const counts = db.get<any>(`SELECT COUNT(*) total,
      SUM(CASE WHEN status='draft' THEN 1 ELSE 0 END) drafts,
      SUM(CASE WHEN status='scheduled' THEN 1 ELSE 0 END) scheduled
      FROM magazine_drafts`);
    res.json({ success: true, data: { capabilities: magazineAgentCapabilities(), counts: {
      total: Number(counts?.total || 0), drafts: Number(counts?.drafts || 0), scheduled: Number(counts?.scheduled || 0),
    } } });
  });

  router.get('/magazine-drafts', requireAdmin(db, 'content:read'), (req, res) => {
    const data = listMagazineDrafts(db, {
      status: String(req.query.status || ''), type: String(req.query.type || ''),
      limit: parsePositiveInteger(req.query.limit, 80, 200),
    });
    res.json({ success: true, data });
  });

  router.get('/magazine-drafts/:id', requireAdmin(db, 'content:read'), (req, res) => {
    const draft = getMagazineDraft(db, req.params.id);
    if (!draft) return res.status(404).json({ success: false, error: 'مسودة مجلتي غير موجودة.' });
    res.json({ success: true, data: draft });
  });

  router.post('/magazine-agent/generate', requireAdmin(db, 'content:write'), async (req, res) => {
    const actor = admin(req);
    const lockKey = actor.id;
    if (magazineGenerationInFlight.has(lockKey)) {
      return res.status(409).json({ success: false, code: 'MAGAZINE_GENERATION_IN_PROGRESS', error: 'يوجد توليد جارٍ لهذا المحرر. انتظر اكتماله.' });
    }
    const command = typeof req.body?.command === 'string' ? req.body.command.trim().slice(0, 1200) : '';
    if (command.length < 3) return res.status(400).json({ success: false, error: 'اكتب أمرًا واضحًا لوكيل مجلتي.' });
    const conversationId = typeof req.body?.conversationId === 'string' && /^[A-Za-z0-9._:-]{8,160}$/.test(req.body.conversationId)
      ? req.body.conversationId : `mag_conversation_${randomUUID()}`;
    const batchTotal = Math.max(1, Math.min(10, Number(req.body?.batchTotal) || 1));
    const batchIndex = Math.max(1, Math.min(batchTotal, Number(req.body?.batchIndex) || 1));
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8).map((line: any) => ({
      role: line?.role === 'assistant' ? 'assistant' as const : 'user' as const,
      text: String(line?.text || '').slice(0, 1000),
    })).filter((line: any) => line.text.trim()) : [];
    const previousTopics = Array.isArray(req.body?.previousTopics)
      ? req.body.previousTopics.map((topic: any) => String(topic || '').trim().slice(0, 180)).filter(Boolean).slice(-20) : [];
    const input: GenerateMagazineInput = {
      command, conversationId,
      batchId: typeof req.body?.batchId === 'string' ? req.body.batchId.slice(0, 160) : undefined,
      batchIndex, batchTotal, history, previousTopics, adminId: actor.id,
    };
    magazineGenerationInFlight.add(lockKey);
    try {
      const result = await generateMagazineContent(db, input);
      if (!result.needsClarification) {
        audit(db, req, 'GENERATE', 'MAGAZINE_AGENT', result.batchId, null, {
          command: command.slice(0, 300), batchIndex, batchTotal,
          topic: result.output?.topic || '', draftIds: result.drafts.map((draft: any) => draft.id), model: result.model,
        });
      }
      res.status(result.needsClarification ? 200 : 201).json({ success: true, data: result });
    } catch (error: any) {
      console.error('[Magazine Agent]', error?.message || error);
      if (error instanceof MagazineAgentUnavailableError) return res.status(503).json({ success: false, code: error.code, error: error.message });
      if (error instanceof MagazineAgentProviderError) return res.status(502).json({ success: false, code: error.code, error: error.message });
      if (error?.message === 'MAGAZINE_COMMAND_REQUIRED') return res.status(400).json({ success: false, error: 'اكتب أمرًا واضحًا لوكيل مجلتي.' });
      res.status(500).json({ success: false, code: 'MAGAZINE_GENERATION_FAILED', error: 'تعذر إنشاء المحتوى وحفظه. لم تُحفظ نتيجة ناقصة.' });
    } finally {
      magazineGenerationInFlight.delete(lockKey);
    }
  });

  router.put('/magazine-drafts/:id/save', requireAdmin(db, 'content:write'), (req, res) => {
    const existing = db.get<any>('SELECT * FROM magazine_drafts WHERE id=?', req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'مسودة مجلتي غير موجودة.' });
    let draft: any;
    if (existing.target_id) {
      // إلغاء أي جدولة سابقة داخل CMS أيضًا، لا مجرد تغيير شارة البطاقة.
      draft = prepareMagazineDraft(db, existing.id, { status: 'draft', category: existing.category });
    } else {
      const now = new Date().toISOString();
      db.run(`UPDATE magazine_drafts SET status='draft',scheduled_at=NULL,updated_at=? WHERE id=?`, now, existing.id);
      draft = getMagazineDraft(db, existing.id);
    }
    audit(db, req, 'SAVE_DRAFT', 'MAGAZINE_AGENT', existing.id, { status: existing.status }, { status: 'draft' });
    res.json({ success: true, data: draft });
  });

  router.put('/magazine-drafts/:id/prepare', requireAdmin(db, 'content:write'), (req, res) => {
    const status = req.body?.status === 'scheduled' ? 'scheduled' as const
      : req.body?.status === 'published' ? 'published' as const : 'draft' as const;
    try {
      const draft = prepareMagazineDraft(db, req.params.id, {
        status,
        category: typeof req.body?.category === 'string' ? req.body.category.slice(0, 80) : 'ZAYROVI',
        scheduledAt: typeof req.body?.scheduledAt === 'string' ? req.body.scheduledAt : null,
      });
      audit(db, req, 'TRANSFER_TO_CMS', 'MAGAZINE_AGENT', draft.id, null, {
        status: draft.status, category: draft.category, scheduledAt: draft.scheduled_at,
        targetResource: draft.target_resource, targetId: draft.target_id,
      });
      res.json({ success: true, data: draft });
    } catch (error: any) {
      if (error?.message === 'MAGAZINE_DRAFT_NOT_FOUND') return res.status(404).json({ success: false, error: 'مسودة مجلتي غير موجودة.' });
      if (error?.message === 'MAGAZINE_SCHEDULE_INVALID') return res.status(400).json({ success: false, error: 'اختر تاريخ نشر مستقبليًا صالحًا.' });
      if (error?.message === 'MAGAZINE_MEDIA_REQUIRED') return res.status(400).json({ success: false, error: 'لا يمكن جدولة هذا المحتوى قبل اختيار صورة مملوكة أو فيديو Pexels/Pixabay مرخص. احفظه كمسودة وأضف الوسيط من التبويب المناسب.' });
      console.error('[Magazine transfer]', error?.message || error);
      res.status(500).json({ success: false, error: 'تعذر نقل المسودة إلى مجلتي.' });
    }
  });

  router.delete('/magazine-drafts/:id', requireAdmin(db, 'content:write'), (req, res) => {
    const existing = db.get<any>('SELECT * FROM magazine_drafts WHERE id=?', req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'مسودة مجلتي غير موجودة.' });
    deleteMagazineDraft(db, existing.id);
    audit(db, req, 'DELETE', 'MAGAZINE_AGENT', existing.id, { title: existing.title, contentType: existing.content_type, status: existing.status, targetResource: existing.target_resource, targetId: existing.target_id }, null);
    res.json({ success: true });
  });

  router.get('/ai-discovery', requireAdmin(db, 'reports:read'), (_req, res) => {
    res.json({ success: true, data: discoveryAggregates(db) });
  });

  // Apprentissage approuvé : une suggestion de knowledge gap devient une entrée
  // vérifiée de la base de connaissance uniquement par décision humaine.
  router.post('/ai-suggestions/approve', requireAdmin(db, 'ai:write'), (req, res) => {
    const question = String(req.body?.question || '').trim().slice(0, 240);
    const answer = String(req.body?.answer || '').trim().slice(0, 1200);
    const category = ['FAQ','DELIVERY','PAYMENT','BRAND','ARRIVAL','PROMOTION','GENERAL'].includes(String(req.body?.category)) ? String(req.body.category) : 'GENERAL';
    if (question.length < 8 || answer.length < 8) return res.status(400).json({ success: false, error: 'Question et réponse requises.' });
    const id = `ai_know_${randomUUID()}`;
    const now = new Date().toISOString();
    db.run(`INSERT INTO ai_knowledge (id,category,question,answer,keywords,priority,active,created_at,updated_at)
      VALUES (?,?,?,?,?,50,1,?,?)`, id, category, question, answer, JSON.stringify(question.toLowerCase().split(/\s+/).slice(0, 8)), now, now);
    audit(db, req, 'APPROVE', 'AI_KNOWLEDGE', id, null, { category, question: question.slice(0, 160), approvedFromSuggestion: true });
    res.status(201).json({ success: true, data: { id } });
  });

  router.put('/assistant-support/:id', requireAdmin(db, 'orders:write'), (req, res) => {
    const existing = db.get<any>('SELECT * FROM assistant_support_tickets WHERE id=?', req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Ticket support introuvable.' });
    const status = ['PENDING','IN_PROGRESS','RESOLVED','CLOSED'].includes(String(req.body?.status)) ? String(req.body.status) : existing.status;
    const priority = ['NORMAL','HIGH'].includes(String(req.body?.priority)) ? String(req.body.priority) : existing.priority;
    const adminNote = typeof req.body?.adminNote === 'string'
      ? req.body.adminNote.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 3000)
      : existing.admin_note;
    const assignee = status === 'PENDING' ? existing.assigned_to : admin(req).id;
    const resolvedAt = ['RESOLVED','CLOSED'].includes(status) ? (existing.resolved_at || new Date().toISOString()) : null;
    const now = new Date().toISOString();
    db.run(`UPDATE assistant_support_tickets SET status=?,priority=?,admin_note=?,assigned_to=?,resolved_at=?,updated_at=? WHERE id=?`,
    status, priority, adminNote, assignee, resolvedAt, now, existing.id);
    const updated = db.get<any>('SELECT * FROM assistant_support_tickets WHERE id=?', existing.id);
    audit(db, req, 'UPDATE', 'ASSISTANT_SUPPORT', existing.id, existing, updated);
    if (existing.account_id && existing.status !== status && status === 'RESOLVED') {
      db.run(`INSERT INTO customer_notifications (id,account_id,type,title,message,action_url,created_at)
        VALUES (?,?,?,?,?,?,?)`, `notification_${randomUUID()}`, existing.account_id, 'GENERAL',
      'Votre demande de support a été traitée', 'L’équipe ZAYROVI a traité votre demande envoyée depuis l’assistant.', '/account?tab=notifications', now);
    }
    return res.json({ success: true, data: {
      id: updated.id, status: updated.status, priority: updated.priority, admin_note: updated.admin_note,
      assigned_to: updated.assigned_to, resolved_at: updated.resolved_at, updated_at: updated.updated_at,
    } });
  });

  for (const [resource, config] of Object.entries(resources)) {
    const readPermission = config.readPermission ?? 'content:read';
    router.get(`/${resource}`, requireAdmin(db, readPermission), (req, res) => {
      const page = parsePositiveInteger(req.query.page, 1, 100000);
      const pageSize = parsePositiveInteger(req.query.pageSize, 20, 100);
      const search = String(req.query.search || '').trim().slice(0, 200);
      const sort = config.sortable.includes(String(req.query.sort)) ? String(req.query.sort) : config.defaultSort;
      const direction = String(req.query.direction).toLowerCase() === 'asc' ? 'ASC' : 'DESC';
      const filters: string[] = [];
      const params: any[] = [];
      if (search) {
        filters.push(`(${config.searchable.map((field) => `${field} LIKE ?`).join(' OR ')})`);
        params.push(...config.searchable.map(() => `%${search}%`));
      }
      for (const [field, values] of Object.entries(config.enums || {})) {
        const value = req.query[field];
        if (typeof value === 'string' && values.includes(value)) { filters.push(`${field}=?`); params.push(value); }
      }
      if (req.query.active !== undefined && config.fields.includes('active')) { filters.push('active=?'); params.push(String(req.query.active) === 'true' || String(req.query.active) === '1' ? 1 : 0); }
      const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
      const count = db.get<any>(`SELECT COUNT(*) count FROM ${config.table} ${where}`, ...params)?.count || 0;
      const columns = resource === 'stories' ? STORY_CARD_COLUMNS.join(',') : '*';
      const rows = db.all<any>(`SELECT ${columns} FROM ${config.table} ${where} ORDER BY ${sort} ${direction} LIMIT ? OFFSET ?`, ...params, pageSize, (page - 1) * pageSize)
        .map((row) => withRelations(db, resource, row));
      res.json({ success: true, data: rows, pagination: { page, pageSize, total: Number(count), totalPages: Math.max(1, Math.ceil(Number(count) / pageSize)) } });
    });

    router.get(`/${resource}/:id`, requireAdmin(db, readPermission), (req, res) => {
      const row = db.get<any>(`SELECT * FROM ${config.table} WHERE id=?`, req.params.id);
      if (!row) return res.status(404).json({ success: false, error: 'Élément introuvable.' });
      const data = withRelations(db, resource, row);
      if (resource === 'stories') data.product_ids = effectiveProductIds(readContentProductIds(db, 'story', row.id), row.product_id);
      res.json({ success: true, data });
    });

    router.post(`/${resource}`, requireAdmin(db, config.permission), (req, res) => {
      try {
        const storyChange = resource === 'stories' ? prepareStoryMutation(db, req.body) : null;
        const payload = storyChange ? storyChange.payload : sanitizePayload(req.body, config);
        normalizePublicationLifecycle(resource, payload);
        validateResourceDates(resource, payload);
        if (!storyChange) validateResourcePayload(db, resource, payload);
        if (resource === 'products') recomputeProductPricing(db, payload);
        const id = `${config.prefix}_${randomUUID()}`;
        const now = new Date().toISOString();
        const columns = ['id', ...Object.keys(payload), 'created_at', 'updated_at'];
        const values = [id, ...Object.values(payload), now, now];
        db.transaction(() => {
          if (storyChange) persistStoryMutation(db, id, payload, storyChange.productIds, now, true);
          else {
            db.run(`INSERT INTO ${config.table} (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`, ...values);
            addRelations(db, resource, id, req.body);
          }
        });
        const created = withRelations(db, resource, db.get<any>(`SELECT * FROM ${config.table} WHERE id=?`, id));
        config.afterSave?.(db, created, null);
        audit(db, req, 'CREATE', config.module, id, null, created);
        res.status(201).json({ success: true, data: created });
      } catch (error: any) {
        const conflict = String(error?.code || '').includes('CONSTRAINT');
        res.status(conflict ? 409 : 400).json({ success: false, error: conflict ? 'Cette valeur existe déjà ou une relation est invalide.' : error.message });
      }
    });

    router.put(`/${resource}/:id`, requireAdmin(db, config.permission), (req, res) => {
      try {
        const existing = db.get<any>(`SELECT * FROM ${config.table} WHERE id=?`, req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Élément introuvable.' });
        const storyChange = resource === 'stories' ? prepareStoryMutation(db, req.body, existing) : null;
        const payload = storyChange ? storyChange.payload : sanitizePayload(req.body, config, true);
        normalizePublicationLifecycle(resource, payload, existing);
        validateResourceDates(resource, payload, existing);
        if (!storyChange) validateResourcePayload(db, resource, payload, existing);
        if (resource === 'products') recomputeProductPricing(db, payload, existing);
        if (Object.keys(payload).length === 0 && !req.body.arrival_ids && !req.body.product_ids) return res.status(400).json({ success: false, error: 'Aucune modification reçue.' });
        const now = new Date().toISOString();
        db.transaction(() => {
          if (storyChange) persistStoryMutation(db, req.params.id, payload, storyChange.productIds, now);
          else {
            if (Object.keys(payload).length) {
              const assignments = [...Object.keys(payload).map((field) => `${field}=?`), 'updated_at=?'];
              db.run(`UPDATE ${config.table} SET ${assignments.join(',')} WHERE id=?`, ...Object.values(payload), now, req.params.id);
            }
            addRelations(db, resource, req.params.id, req.body);
          }
        });
        const updated = withRelations(db, resource, db.get<any>(`SELECT * FROM ${config.table} WHERE id=?`, req.params.id));
        config.afterSave?.(db, updated, existing);
        audit(db, req, 'UPDATE', config.module, req.params.id, withRelations(db, resource, existing), updated);
        res.json({ success: true, data: updated });
      } catch (error: any) {
        const conflict = String(error?.code || '').includes('CONSTRAINT');
        res.status(conflict ? 409 : 400).json({ success: false, error: conflict ? 'Cette valeur existe déjà ou une relation est invalide.' : error.message });
      }
    });

    router.delete(`/${resource}/:id`, requireAdmin(db, config.permission), (req, res) => {
      const existing = db.get<any>(`SELECT * FROM ${config.table} WHERE id=?`, req.params.id);
      if (!existing) return res.status(404).json({ success: false, error: 'Élément introuvable.' });
      const assignments = Object.keys(config.softDelete).map((field) => `${field}=?`);
      if (resource === 'stories') persistStoryMutation(db, req.params.id, config.softDelete, undefined, new Date().toISOString());
      else db.run(`UPDATE ${config.table} SET ${assignments.join(',')},updated_at=? WHERE id=?`, ...Object.values(config.softDelete), new Date().toISOString(), req.params.id);
      audit(db, req, 'ARCHIVE', config.module, req.params.id, existing, config.softDelete);
      res.json({ success: true });
    });
  }

  router.get('/orders', requireAdmin(db, 'commerce:read'), (req, res) => {
    const page = parsePositiveInteger(req.query.page, 1, 100000);
    const pageSize = parsePositiveInteger(req.query.pageSize, 20, 100);
    const search = String(req.query.search || '').trim().slice(0, 100);
    const filters: string[] = [];
    const params: any[] = [];
    if (search) { filters.push("(o.order_number LIKE ? OR COALESCE(NULLIF(o.recipient_name,''),c.name) LIKE ? OR o.phone LIKE ? OR o.invoice_number LIKE ?)"); params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }
    if (typeof req.query.status === 'string' && orderStatuses.includes(req.query.status)) { filters.push('o.status=?'); params.push(req.query.status); }
    if (typeof req.query.payment_status === 'string' && paymentStatuses.includes(req.query.payment_status)) { filters.push('o.payment_status=?'); params.push(req.query.payment_status); }
    const issued = req.query.invoice === 'issued';
    const timeColumn = issued ? 'i.issued_at' : 'o.created_at';
    const since = typeof req.query.days === 'string' ? Number(req.query.days) : 0;
    if ([7, 30, 90].includes(since)) { filters.push(`${timeColumn}>=?`); params.push(new Date(Date.now() - since * 86400000).toISOString()); }
    const join = issued ? "JOIN invoices i ON i.order_id=o.id AND i.status='ISSUED'" : '';
    const fields = issued ? ",i.issued_at invoice_issued_at,(i.file_path <> '') invoice_pdf_ready" : '';
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const count = db.get<any>(`SELECT COUNT(*) count FROM orders o JOIN customers c ON c.id=o.customer_id ${join} ${where}`, ...params)?.count || 0;
    const rows = db.all<any>(`SELECT o.id,o.order_number,o.invoice_number,o.source,o.status,o.payment_status,o.deposit_status,
      o.deposit_amount_tnd,o.total_tnd,o.created_at,COALESCE(NULLIF(o.recipient_name,''),c.name) customer_name,o.phone customer_phone${fields} FROM orders o JOIN customers c ON c.id=o.customer_id ${join}
      ${where} ORDER BY ${timeColumn} DESC, o.id DESC LIMIT ? OFFSET ?`, ...params, pageSize, (page - 1) * pageSize);
    res.json({ success: true, data: rows, pagination: { page, pageSize, total: Number(count), totalPages: Math.max(1, Math.ceil(Number(count) / pageSize)) } });
  });

  registerDhlTrackingRoute(router, db);
  router.get('/orders/:id', requireAdmin(db, 'commerce:read'), (req, res) => {
    const order = db.get<any>(`SELECT o.*,COALESCE(NULLIF(o.recipient_name,''),c.name) customer_name,c.registered_at customer_since FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.id=?`, req.params.id);
    if (!order) return res.status(404).json({ success: false, error: 'Commande introuvable.' });
    const delivery = db.get<any>('SELECT * FROM deliveries WHERE order_id=?', order.id);
    res.set('Cache-Control', 'private, no-store');
    res.json({ success: true, data: {
      ...Object.fromEntries(Object.entries(order).filter(([key]) => key !== 'invoice_path' && key !== 'deposit_proof_path')),
      pricing_snapshot: JSON.parse(order.pricing_snapshot),
      items: db.all<any>('SELECT * FROM order_items WHERE order_id=? ORDER BY created_at', order.id).map((item) => ({ ...item, pricing_snapshot: JSON.parse(item.pricing_snapshot) })),
      fulfillmentGroups: listFulfillmentGroups(db, order.id),
      history: db.all<any>('SELECT * FROM order_status_history WHERE order_id=? ORDER BY created_at DESC', order.id),
      payment: db.get<any>('SELECT id,payment_number,method,status,amount_tnd,currency,confirmed_at FROM payments WHERE order_id=?', order.id),
      transactions: db.all<any>('SELECT id,transaction_number,provider,status,amount_tnd,currency,created_at,confirmed_at FROM payment_transactions WHERE order_id=? ORDER BY created_at DESC,id DESC LIMIT 100', order.id),
      proofs: db.all<any>(`SELECT id,original_name,mime_type,size_bytes,transfer_reference,status,submitted_at,reviewed_at,reviewed_by,rejection_reason
        FROM payment_proofs WHERE order_id=? ORDER BY submitted_at DESC`, order.id),
      invoice: db.get<any>("SELECT id,invoice_number,status,issued_at,(file_path <> '') AS pdf_ready FROM invoices WHERE order_id=?", order.id) || null,
      refunds: db.listOrderRefunds(order.id),
      refundBalance: db.orderRefundBalance(order.id),
      delivery,
      dhlTrackingAvailable: Boolean(delivery && canOfferDhlTracking(db, req, order.status, delivery.carrier)),
    } });
  });

  router.put('/orders/:id/status', requireAdmin(db, 'orders:write'), (req, res) => {
    const status = String(req.body?.status || '');
    const note = String(req.body?.note || '').trim().slice(0, 1000);
    if (!orderStatuses.includes(status)) return res.status(400).json({ success: false, error: 'Statut de commande invalide.' });
    const existing = db.get<any>('SELECT * FROM orders WHERE id=?', req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Commande introuvable.' });
    if (status === existing.status) return res.json({ success: true, data: existing });
    const transitions: Record<string, string[]> = {
      CREATED: ['AWAITING_DEPOSIT','CANCELLED'],
      AWAITING_DEPOSIT: ['CANCELLED'],
      AWAITING_PAYMENT_VERIFICATION: ['CANCELLED'],
      CONFIRMED: ['PREPARING','CANCELLED'],
      PREPARING: ['CANCELLED'], // SHIPPED requires carrier/tracking through /delivery.
      SHIPPED: ['IN_TRANSIT','CANCELLED'],
      IN_TRANSIT: ['OUT_FOR_DELIVERY','CANCELLED'],
      OUT_FOR_DELIVERY: ['DELIVERED','CANCELLED'],
      DELIVERED: [], CANCELLED: [],
    };
    if (!(transitions[String(existing.status)] || []).includes(status)) {
      return res.status(409).json({ success: false, error: status === 'SHIPPED'
        ? 'Renseignez le transporteur et le numéro de suivi dans la livraison pour expédier.'
        : 'Transition refusée : terminez d’abord l’étape précédente.' });
    }
    const now = new Date().toISOString();
    db.transaction(() => {
      db.run('UPDATE orders SET status=?,updated_at=? WHERE id=?', status, now, existing.id);
      db.run(`INSERT INTO order_status_history (id,order_id,from_status,to_status,note,changed_by,created_at) VALUES (?,?,?,?,?,?,?)`,
        `history_${randomUUID()}`, existing.id, existing.status, status, note, admin(req).id, now);
      if (status === 'IN_TRANSIT') db.run("UPDATE deliveries SET status='IN_TRANSIT',updated_at=? WHERE order_id=?", now, existing.id);
      if (status === 'OUT_FOR_DELIVERY') db.run("UPDATE deliveries SET status='OUT_FOR_DELIVERY',updated_at=? WHERE order_id=?", now, existing.id);
      if (status === 'DELIVERED') db.run("UPDATE deliveries SET status='DELIVERED',delivered_at=?,updated_at=? WHERE order_id=?", now, now, existing.id);
      if (status === 'CANCELLED') releaseCatalogueReservations(db, existing.id);
      // Cancellation never fabricates a refund or payment failure: payment state remains independent.
      // La préférence du client décide : un interrupteur coupé n'écrit rien.
      if (existing.account_id && customerAcceptsNotification(db, existing.account_id, orderStatusChannel(status))) {
        db.run(`INSERT INTO customer_notifications (id,account_id,type,title,message,action_url,created_at)
        VALUES (?,?,'ORDER','Mise à jour de commande',?,?,?)`, `notification_${randomUUID()}`, existing.account_id,
        `La commande ${existing.order_number} est maintenant au statut ${status}.`, `/compte/commandes/${existing.id}`, now);
      }
    });
    audit(db, req, 'STATUS_CHANGE', 'ORDERS', existing.id, { status: existing.status }, { status, note });
    res.json({ success: true, data: db.get<any>('SELECT * FROM orders WHERE id=?', existing.id) });
  });

  router.put('/orders/:id/payment', requireAdmin(db, 'payments:write'), (req, res) => {
    const status = String(req.body?.status || '');
    if (!paymentStatuses.includes(status)) return res.status(400).json({ success: false, error: 'Statut de paiement invalide.' });
    const payment = db.get<any>('SELECT id FROM payments WHERE order_id=?', req.params.id);
    if (!payment) return res.status(404).json({ success: false, error: 'Paiement introuvable.' });
    // Financial writes refused by policy are recorded: an ERP must know who tried,
    // not only who succeeded.
    audit(db, req, 'ACCESS_DENIED', 'PAYMENTS', payment.id, null, {
      reason: 'MANUAL_PAYMENT_STATUS_FORBIDDEN', requestedStatus: String(req.body?.status || '').slice(0, 40),
    });
    return res.status(409).json({ success: false, error: 'Le statut est géré uniquement par la vérification Stripe ou la révision du justificatif; aucun paiement/remboursement manuel n’est enregistré ici.' });
  });

  /**
   * Remboursement — une DÉCLARATION d'opérateur, plafonnée à l'encaissé.
   *
   * Ce n'est volontairement pas une écriture de passerelle : aucun appel Stripe
   * n'est simulé, le registre dit `source='MANUAL'` et le CRM affiche la même
   * chose que ce que le client reçoit. Refuser vaut mieux qu'enregistrer un
   * montant supérieur à l'argent réellement reçu.
   */
  router.post('/orders/:id/refunds', requireAdmin(db, 'payments:write'), (req, res) => {
    const before = db.get<any>('SELECT id,order_number,payment_status FROM orders WHERE id=?', req.params.id);
    if (!before) return res.status(404).json({ success: false, error: 'Commande introuvable.' });
    try {
      const refund = db.recordOrderRefund(before.id, admin(req).id, {
        amountTnd: Number(req.body?.amountTnd ?? req.body?.amount_tnd ?? 0),
        method: String(req.body?.method || ''),
        reference: String(req.body?.reference || ''),
        reason: String(req.body?.reason || ''),
      });
      audit(db, req, 'REFUND_RECORDED', 'PAYMENTS', refund.id,
        { payment_status: before.payment_status }, { amount_tnd: refund.amount_tnd, method: refund.method, refund_number: refund.refund_number });
      const after = db.get<any>('SELECT payment_status FROM orders WHERE id=?', before.id);
      return res.status(201).json({ success: true, data: { refund, orderPaymentStatus: after?.payment_status, balance: db.orderRefundBalance(before.id) } });
    } catch (error: any) {
      const messages: Record<string, string> = {
        REFUND_NOTHING_ENCASHED: 'Aucun encaissement sur cette commande : il n’y a rien à rembourser.',
        REFUND_AMOUNT_INVALID: 'Montant de remboursement invalide.',
        REFUND_EXCEEDS_ENCASHED: 'Le montant dépasse ce qui reste encaissé sur la commande.',
        REFUND_ALREADY_SETTLED: 'Tout l’encaissement a déjà été remboursé.',
        REFUND_REASON_REQUIRED: 'Le motif du remboursement est obligatoire.',
      };
      const message = messages[String(error?.message)] || null;
      if (message) return res.status(409).json({ success: false, code: error.message, error: message });
      console.error('[Refund]', error);
      return res.status(500).json({ success: false, error: 'Le remboursement n’a pas pu être enregistré.' });
    }
  });

  // ===== Manual-transfer proof files (admin only, path never exposed) =====
  const sendProofFile = (req: Request, res: Response, proof: any) => {
    const served = servePrivateDocument(db, req, res, {
      filePath: proof?.file_path, allowedRoots: proofRoots(), module: 'PAYMENT_PROOFS',
      resourceType: 'payment_proof', resourceId: proof?.id || null, contentType: proof?.mime_type,
    });
    if (served.served) return res;
    return res.status(served.status).json({ success: false, code: served.code, error: served.message });
  };
  router.get('/orders/:id/deposit-proof', requireAdmin(db, 'commerce:read'), (req, res) => {
    const proof = db.get<any>('SELECT * FROM payment_proofs WHERE order_id=? ORDER BY submitted_at DESC LIMIT 1', req.params.id);
    return sendProofFile(req, res, proof);
  });
  router.get('/payment-proofs/:id/file', requireAdmin(db, 'commerce:read'), (req, res) => {
    const proof = db.get<any>('SELECT * FROM payment_proofs WHERE id=?', req.params.id);
    return sendProofFile(req, res, proof);
  });

  router.get('/payment-proofs/pending', requireAdmin(db, 'commerce:read'), (_req, res) => {
    const rows = db.all<any>(`SELECT pr.id,pr.order_id,pr.original_name,pr.mime_type,pr.size_bytes,pr.transfer_reference,
      pr.status,pr.submitted_at,o.order_number,o.deposit_amount_tnd,p.payment_number,p.method,COALESCE(NULLIF(o.recipient_name,''),c.name) customer_name
      FROM payment_proofs pr JOIN orders o ON o.id=pr.order_id JOIN payments p ON p.id=pr.payment_id
      JOIN customers c ON c.id=o.customer_id WHERE pr.status='PENDING_VERIFICATION' ORDER BY pr.submitted_at ASC`);
    res.json({ success: true, data: rows });
  });

  // Admin validates/rejects manual transfers only. Card confirmation is gateway-only.
  router.post('/orders/:id/deposit/review', requireAdmin(db, 'payments:write'), async (req, res) => {
    const decision = String(req.body?.decision || '').trim().toLowerCase();
    const note = String(req.body?.note || '').trim().slice(0, 500);
    if (!['approve', 'reject'].includes(decision)) return res.status(400).json({ success: false, error: 'Décision invalide (approve/reject).' });
    const before = db.get<any>('SELECT * FROM orders WHERE id=?', req.params.id);
    if (!before) return res.status(404).json({ success: false, error: 'Commande introuvable.' });
    if (before.payment_method === 'CARD') return res.status(409).json({ success: false, error: 'Un paiement carte ne peut pas être validé manuellement.' });
    try {
      const order = decision === 'approve'
        ? db.confirmOrderDeposit(req.params.id, admin(req).id, note)
        : db.rejectOrderDeposit(req.params.id, admin(req).id, note);
      audit(db, req, decision === 'approve' ? 'DEPOSIT_APPROVED' : 'DEPOSIT_REJECTED', 'PAYMENT_PROOFS', order.id,
        { payment_status: before.payment_status }, { payment_status: order.payment_status, note });
      if (decision === 'approve') {
        try {
          const handoff = await createAndDispatchSourcingCard(db, String(order.id));
          if (handoff.eligible && handoff.dispatch && !handoff.dispatch.ok) {
            console.warn(`[commerce-cycle] WHS handoff pending order=${order.id} card=${handoff.cardId || '-'} code=${handoff.dispatch.code || '-'}`);
          }
        } catch (error) {
          console.error('[commerce-cycle] sourcing handoff failed', error instanceof Error ? error.message : error);
        }
      }
      return res.json({ success: true, data: { paymentStatus: order.payment_status, orderStatus: order.status } });
    } catch (error: any) {
      if (error?.message === 'REJECTION_REASON_REQUIRED') return res.status(400).json({ success: false, error: 'Le motif du refus est obligatoire.' });
      return res.status(error?.message === 'DEPOSIT_NOT_REVIEWABLE' ? 409 : 500)
        .json({ success: false, error: 'Ce justificatif ne peut plus être révisé.' });
    }
  });

  router.put('/orders/:id/delivery', requireAdmin(db, 'orders:write'), (req, res) => {
    const existing = db.get<any>('SELECT * FROM deliveries WHERE order_id=?', req.params.id);
    const order = db.get<any>('SELECT * FROM orders WHERE id=?', req.params.id);
    if (!existing || !order) return res.status(404).json({ success: false, error: 'Livraison introuvable.' });
    const allowed = ['governorate','address','phone','status','expected_at','notes','carrier','tracking_number','tracking_url'];
    const payload: Record<string, string> = {};
    for (const field of allowed) {
      const value: unknown = req.body?.[field];
      if (value === undefined) continue;
      const limit = field === 'tracking_number' || field === 'carrier' ? 100 : 1000;
      if (typeof value !== 'string' || value.length > limit) return res.status(400).json({ success: false, error: 'Champ de livraison invalide.' });
      payload[field] = value.trim();
    }
    if (payload.status !== undefined && !deliveryStatuses.includes(payload.status)) return res.status(400).json({ success: false, error: 'Statut de livraison invalide.' });
    if (payload.expected_at && Number.isNaN(new Date(payload.expected_at).getTime())) return res.status(400).json({ success: false, error: 'Date prévue invalide.' });
    if (!Object.keys(payload).length) return res.status(400).json({ success: false, error: 'Aucune modification reçue.' });
    if (order.status === 'CANCELLED') return res.status(409).json({ success: false, error: 'Commande annulée.' });
    const now = new Date().toISOString();
    const nextStatus = payload.status ?? String(existing.status);
    const changedStage = nextStatus !== existing.status;
    const carrier = payload.carrier ?? String(existing.carrier || '');
    const trackingNumber = payload.tracking_number ?? String(existing.tracking_number || '');
    const trackingChanged = ['carrier','tracking_number','tracking_url'].some(field => payload[field] !== undefined && payload[field] !== String(existing[field] || ''));
    if (trackingChanged || (changedStage && nextStatus === 'SHIPPED')) {
      try {
        // Never carry an unrelated old link to a newly selected carrier.
        const fallback = payload.carrier !== undefined && payload.carrier !== existing.carrier ? '' : String(existing.tracking_url || '');
        const normalized = normalizeTracking(carrier, trackingNumber, payload.tracking_url ?? fallback);
        payload.carrier = normalized.carrier;
        payload.tracking_url = normalized.url;
      } catch (error) { return res.status(400).json({ success: false, error: (error as Error).message }); }
    }
    if (changedStage && nextStatus === 'SHIPPED') {
      if (order.status !== 'PREPARING') return res.status(409).json({ success: false, error: 'La commande doit être en préparation avant l’expédition.' });
      if (!carrier || !trackingNumber) return res.status(400).json({ success: false, error: 'Transporteur et numéro de suivi sont obligatoires pour expédier.' });
      payload.shipped_at = now;
    }
    const orderStatusForDelivery: Record<string, string> = {
      SHIPPED: 'SHIPPED', IN_TRANSIT: 'IN_TRANSIT', OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY', DELIVERED: 'DELIVERED',
    };
    const expectedOrderStatus: Record<string, string[]> = {
      IN_TRANSIT: ['SHIPPED'], OUT_FOR_DELIVERY: ['IN_TRANSIT'], DELIVERED: ['OUT_FOR_DELIVERY'],
    };
    if (changedStage && expectedOrderStatus[nextStatus] && !expectedOrderStatus[nextStatus].includes(String(order.status))) {
      return res.status(409).json({ success: false, error: 'Terminez l’étape de livraison précédente.' });
    }
    if (changedStage && nextStatus === 'DELIVERED') payload.delivered_at = now;
    if (changedStage && orderStatusForDelivery[existing.status] && ['PENDING','PREPARING'].includes(nextStatus)) return res.status(409).json({ success: false, error: 'Une expédition ne peut pas revenir en préparation.' });
    if (trackingChanged && orderStatusForDelivery[nextStatus] && (!trackingNumber || !carrier)) return res.status(400).json({ success: false, error: 'Conservez un transporteur et une référence pour un colis expédié.' });
    db.transaction(() => {
      db.run(`UPDATE deliveries SET ${Object.keys(payload).map((key) => `${key}=?`).join(',')},updated_at=? WHERE order_id=?`, ...Object.values(payload), now, req.params.id);
      const nextOrderStatus = orderStatusForDelivery[nextStatus];
      if (trackingChanged && nextOrderStatus && !changedStage) db.run('UPDATE orders SET tracking_code=?,updated_at=? WHERE id=?', trackingNumber, now, order.id);
      if (changedStage && nextOrderStatus && nextOrderStatus !== order.status) {
        db.run('UPDATE orders SET status=?,tracking_code=?,updated_at=? WHERE id=?', nextOrderStatus, trackingNumber, now, order.id);
        db.run(`INSERT INTO order_status_history (id,order_id,from_status,to_status,note,changed_by,created_at) VALUES (?,?,?,?,?,?,?)`,
          `history_${randomUUID()}`, order.id, order.status, nextOrderStatus,
          nextOrderStatus === 'SHIPPED' ? `Expédiée par ${carrier} — suivi ${trackingNumber}.` : `Livraison : ${nextOrderStatus}.`, admin(req).id, now);
        if (order.account_id && customerAcceptsNotification(db, order.account_id, 'shipping')) {
          db.run(`INSERT INTO customer_notifications (id,account_id,type,title,message,action_url,created_at)
          VALUES (?,?,'SHIPPING','Mise à jour de livraison',?,?,?)`, `notification_${randomUUID()}`, order.account_id,
          nextOrderStatus === 'SHIPPED' ? `La commande ${order.order_number} est expédiée par ${carrier}. Suivi : ${trackingNumber}.`
            : `La livraison de ${order.order_number} est maintenant ${nextOrderStatus}.`, `/compte/suivi`, now);
        }
      }
      const safeBefore = { status: existing.status, carrier: trackingCarrier(String(existing.carrier || '')) ?? (existing.carrier ? 'MANUAL' : null), hasTracking: Boolean(existing.tracking_number) };
      const safeAfter = { status: nextStatus, carrier: trackingCarrier(carrier) ?? (carrier ? 'MANUAL' : null), hasTracking: Boolean(trackingNumber), fields: Object.keys(payload).sort() };
      audit(db, req, changedStage ? 'STATUS_CHANGE' : 'UPDATE', 'DELIVERIES', existing.id, safeBefore, safeAfter);
    });
    res.json({ success: true, data: db.get<any>('SELECT * FROM deliveries WHERE order_id=?', req.params.id) });
  });

  // ===== إشعارات الإدارة (وصل جديد / طلب جديد …) =====
  router.get('/notifications', requireAdmin(db, 'commerce:read'), (req, res) => {
    const limit = parsePositiveInteger(req.query.limit, 30, 100);
    res.set('Cache-Control', 'private, no-store');
    const rows = db.listAdminNotifications(limit).map(({ id, type, title, message, action_url, created_at, read_at }) => ({ id, type, title, message, action_url, created_at, read_at }));
    res.json({ success: true, data: rows, unread: db.unreadAdminNotificationsCount() });
  });
  router.post('/notifications/:id/read', requireAdmin(db, 'orders:write'), (req, res) => {
    db.markAdminNotificationRead(String(req.params.id).slice(0, 80));
    res.json({ success: true, unread: db.unreadAdminNotificationsCount() });
  });
  router.post('/notifications/read-all', requireAdmin(db, 'orders:write'), (_req, res) => {
    db.markAllAdminNotificationsRead();
    res.json({ success: true, unread: 0 });
  });

  // ===== التقارير المالية والمصاريف =====
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  router.get('/reports/finance', requireAdmin(db, 'reports:read'), (req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const monthStart = `${today.slice(0, 7)}-01`;
    const from = datePattern.test(String(req.query.from || '')) ? String(req.query.from) : monthStart;
    const to = datePattern.test(String(req.query.to || '')) ? String(req.query.to) : today;
    if (from > to) return res.status(400).json({ success: false, error: 'Plage de dates invalide.' });
    res.json({ success: true, data: db.getFinancialReport(from, to) });
  });
  router.get('/expenses', requireAdmin(db, 'reports:read'), (req, res) => {
    const from = datePattern.test(String(req.query.from || '')) ? String(req.query.from) : undefined;
    const to = datePattern.test(String(req.query.to || '')) ? String(req.query.to) : undefined;
    res.json({ success: true, data: db.listExpenses(from, to) });
  });
  // ZAYROVIX Lens — AI Core understanding/search + SerpApi Google Lens matches.
  router.get('/zayrovix/stats', requireAdmin(db, 'reports:read'), async (_req, res) => {
    res.json({
      success: true,
      data: {
        ...getZayrovixStats(db),
        providers: {
          vision: { configured: zayrovixAiReady(), activeProviders: getActiveProviders(), label: 'AI Core Vision — compréhension et prix visible' },
          visualSearch: checkSerpApiVisualHealth(),
          search: checkProviderSearchHealth(),
        },
      },
    });
  });
  const expenseCategories = ['ADS', 'SHIPPING', 'STOCK', 'SERVICES', 'SALARIES', 'FEES', 'OTHER'];
  router.post('/expenses', requireAdmin(db, 'reports:write'), (req, res) => {
    const label = String(req.body?.label || '').trim().slice(0, 160);
    const category = expenseCategories.includes(String(req.body?.category)) ? String(req.body.category) : 'OTHER';
    const amount = Math.round(Number(req.body?.amountTnd) * 1000) / 1000;
    const expenseDate = String(req.body?.expenseDate || '').slice(0, 10);
    const notes = String(req.body?.notes || '').trim().slice(0, 500);
    if (!label || !datePattern.test(expenseDate)) return res.status(400).json({ success: false, error: 'Libellé et date (AAAA-MM-JJ) obligatoires.' });
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) return res.status(400).json({ success: false, error: 'Montant invalide.' });
    const expense = db.createExpense({ label, category, amountTnd: amount, expenseDate, notes, createdBy: admin(req).id });
    audit(db, req, 'CREATE', 'EXPENSES', expense.id, null, expense);
    res.status(201).json({ success: true, data: expense });
  });
  router.delete('/expenses/:id', requireAdmin(db, 'reports:write'), (req, res) => {
    const existing = db.get<any>('SELECT * FROM expenses WHERE id=?', req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Dépense introuvable.' });
    db.deleteExpense(existing.id);
    audit(db, req, 'DELETE', 'EXPENSES', existing.id, existing, null);
    res.json({ success: true });
  });

  // Invoice issuance is an explicit admin event, independent from payment approval.
  router.get('/orders/:id/invoice', requireAdmin(db, 'commerce:read'), (req, res) => {
    const invoice = db.get<{ id: string; invoice_number: string; file_path: string }>(
      "SELECT id,invoice_number,file_path FROM invoices WHERE order_id=? AND status='ISSUED'", req.params.id);
    if (!invoice?.invoice_number || !invoice.file_path) return res.status(404).json({ success: false, error: 'Le PDF de la facture n’est pas encore disponible.' });
    const result = servePrivateDocument(db, req, res, {
      filePath: invoiceAbsolutePath(invoice.invoice_number), allowedRoots: invoiceRoots(), module: 'INVOICES',
      resourceType: 'invoice', resourceId: invoice.id, contentType: 'application/pdf',
      filename: `${invoice.invoice_number.replace(/[^A-Z0-9-]/gi, '')}.pdf`,
    });
    if (!result.served) return res.status(result.status).json({ success: false, code: result.code, error: result.message });
  });

  router.post('/orders/:id/invoice/issue', requireAdmin(db, 'payments:write'), async (req, res) => {
    try {
      const invoice = db.issueOrderInvoice(req.params.id, admin(req).id);
      await generateInvoicePdf(db, req.params.id);
      const issued = db.get<any>('SELECT * FROM invoices WHERE id=?', invoice.id);
      audit(db, req, 'INVOICE_ISSUED', 'INVOICES', issued.id, null, { invoice_number: issued.invoice_number });
      return res.status(201).json({ success: true, data: { invoiceNumber: issued.invoice_number, issuedAt: issued.issued_at } });
    } catch (error: any) {
      if (error?.message === 'ORDER_NOT_FOUND') return res.status(404).json({ success: false, error: 'Commande introuvable.' });
      if (error?.message === 'INVOICE_NOT_ISSUABLE') return res.status(409).json({ success: false, error: 'La facture nécessite un acompte payé et une commande confirmée.' });
      console.error('[Invoice issue]', error);
      return res.status(500).json({ success: false, error: 'La facture n’a pas pu être émise.' });
    }
  });

  // ===== إعادة توليد/إرسال الفاتورة يدويًا عند الحاجة =====
  router.post('/orders/:id/invoice/resend', requireAdmin(db, 'payments:write'), async (req, res) => {
    const order = db.get<any>('SELECT * FROM orders WHERE id=?', req.params.id);
    if (!order) return res.status(404).json({ success: false, error: 'Commande introuvable.' });
    const invoiceEntity = db.get<any>("SELECT * FROM invoices WHERE order_id=? AND status='ISSUED'", order.id);
    if (!invoiceEntity) return res.status(409).json({ success: false, error: 'Aucune facture émise — utilisez d’abord « Émettre la facture ».' });
    let pdfPath: string;
    try {
      pdfPath = await generateInvoicePdf(db, order.id);
    } catch (error: any) {
      return res.status(500).json({ success: false, error: 'La facture n’a pas pu être régénérée.' });
    }
    const account = order.account_id ? db.get<any>('SELECT email,display_name FROM customer_accounts WHERE id=?', order.account_id) : null;
    const deliveryEmail = String(order.contact_email || account?.email || '');
    let mail: { delivered: boolean; provider: string } = { delivered: false, provider: 'no-email' };
    if (deliveryEmail) {
      const total = Number(order.total_tnd), dep = Number(order.deposit_amount_tnd);
      const balance = Math.max(0, Math.round((total - dep) * 1000) / 1000);
      const result = await sendMail({
        to: deliveryEmail,
        subject: `Facture ${order.invoice_number} — commande ${order.order_number}`,
        html: invoiceEmailHtml({
          customerName: String(account?.display_name || 'Client ZAYROVI'),
          orderNumber: String(order.order_number),
          invoiceNumber: String(order.invoice_number),
          trackingCode: String(order.tracking_code || ''),
          totalLabel: `${total.toFixed(3)} DT`,
          depositLabel: `${dep.toFixed(3)} DT`,
          balanceLabel: `${balance.toFixed(3)} DT`,
          company: String(db.get<any>("SELECT setting_value FROM settings WHERE setting_key='company_legal_name'")?.setting_value || 'ZAYROVI'),
        }),
        attachments: [{ filename: `${invoiceEntity.invoice_number}.pdf`, path: pdfPath }],
      });
      mail = { delivered: result.delivered, provider: result.provider };
    }
    audit(db, req, 'INVOICE_RESENT', 'ORDERS', order.id, null, { invoice_number: order.invoice_number, mailed: mail.delivered });
    res.json({ success: true, data: { invoiceNumber: order.invoice_number, mail } });
  });

  router.get('/customers', requireAdmin(db, 'commerce:read'), (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const page = parsePositiveInteger(req.query.page, 1, 100000);
    const pageSize = parsePositiveInteger(req.query.pageSize, 20, 100);
    const search = String(req.query.search || '').trim().slice(0, 100);
    const params = search ? [`%${search}%`, `%${search}%`] : [];
    const where = search ? 'WHERE c.name LIKE ? OR c.phone LIKE ?' : '';
    const count = db.get<any>(`SELECT COUNT(*) count FROM customers c ${where}`, ...params)?.count || 0;
    const rows = db.all<any>(`SELECT c.*,COUNT(DISTINCT o.id) order_count,
      COALESCE(SUM(CASE WHEN o.status!='CANCELLED' THEN o.total_tnd ELSE 0 END),0) lifetime_value,
      MAX(a.id) account_id,MAX(a.email) account_email,MAX(a.phone_verified_at) phone_verified_at,MAX(a.last_login_at) account_last_login_at
      FROM customers c LEFT JOIN orders o ON o.customer_id=c.id LEFT JOIN customer_accounts a ON a.id=o.account_id
      ${where} GROUP BY c.id ORDER BY c.registered_at DESC LIMIT ? OFFSET ?`,
      ...params, pageSize, (page - 1) * pageSize);
    res.json({ success: true, data: rows, pagination: { page, pageSize, total: Number(count), totalPages: Math.max(1, Math.ceil(Number(count) / pageSize)) } });
  });

  router.get('/customers/:id', requireAdmin(db, 'commerce:read'), (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const customer = db.get<any>('SELECT * FROM customers WHERE id=?', req.params.id);
    if (!customer) return res.status(404).json({ success: false, error: 'Client introuvable.' });
    const account = db.get<any>(`SELECT a.id,a.display_name,a.email,a.phone,a.status,a.phone_verified_at,a.email_verified_at,a.last_login_at FROM customer_accounts a JOIN orders o ON o.account_id=a.id
      WHERE o.customer_id=? ORDER BY o.created_at DESC LIMIT 1`, customer.id);
    res.json({ success: true, data: { ...customer, account: account || null, orders: db.all<any>('SELECT id,order_number,account_id,status,total_tnd,created_at FROM orders WHERE customer_id=? ORDER BY created_at DESC LIMIT 100', customer.id) } });
  });

  // ===== Comptes clients enregistrés (connexion Google/SMS) — visibles même avant toute commande =====

  router.get('/customer-accounts', requireAdmin(db, 'commerce:read'), (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const page = parsePositiveInteger(req.query.page, 1, 100000);
    const pageSize = parsePositiveInteger(req.query.pageSize, 20, 100);
    const search = String(req.query.search || '').trim().slice(0, 100);
    const params: string[] = [];
    const filters: string[] = [];
    if (search) { filters.push('(a.display_name LIKE ? OR a.email LIKE ? OR a.phone LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    if (req.query.status === 'ACTIVE' || req.query.status === 'BLOCKED') { filters.push('a.status=?'); params.push(req.query.status); }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const count = db.get<any>(`SELECT COUNT(*) count FROM customer_accounts a ${where}`, ...params)?.count || 0;
    const rows = db.all<any>(`SELECT a.id,a.display_name,a.email,a.phone,a.status,a.locale,a.marketing_opt_in,a.created_at,a.last_login_at,
      (a.phone_verified_at IS NOT NULL) phone_verified,(a.email_verified_at IS NOT NULL) email_verified,
      COUNT(DISTINCT o.id) order_count,COALESCE(SUM(CASE WHEN o.status!='CANCELLED' THEN o.total_tnd ELSE 0 END),0) lifetime_value
      FROM customer_accounts a LEFT JOIN orders o ON o.account_id=a.id
      ${where} GROUP BY a.id ORDER BY a.created_at DESC LIMIT ? OFFSET ?`,
      ...params, pageSize, (page - 1) * pageSize);
    res.json({ success: true, data: rows, pagination: { page, pageSize, total: Number(count), totalPages: Math.max(1, Math.ceil(Number(count) / pageSize)) } });
  });

  /**
   * Détail CRM d'un compte client — mêmes faits que ceux que l'application
   * mobile montre au client, jamais un sous-ensemble qui ferait diverger le
   * support de la réalité :
   *   • commandes avec le NOM DU DESTINATAIRE saisi à la caisse (et non plus
   *     seulement le contact CRM historique) ;
   *   • favoris enregistrés côté serveur (site + application) ;
   *   • notifications envoyées et non-lues (ce que le client a réellement lu) ;
   *   • appareils connectés (poignée dérivée, jamais le jeton de session) ;
   *   • préférences de notification choisies dans l'application.
   * L'avatar reste un booléen : son contenu est une image encodée, inutile au
   * support et coûteux à transporter.
   */
  router.get('/customer-accounts/:id', requireAdmin(db, 'commerce:read'), (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const account = db.get<any>(`SELECT id,display_name,email,phone,avatar_url,status,locale,marketing_opt_in,
      email_verified_at,phone_verified_at,created_at,updated_at,last_login_at FROM customer_accounts WHERE id=?`, req.params.id);
    if (!account) return res.status(404).json({ success: false, error: 'Compte client introuvable.' });
    const orders = db.all<any>(`SELECT id,order_number,status,payment_status,total_tnd,created_at,
      COALESCE(NULLIF(recipient_name,''),'') recipient_name,phone delivery_phone,governorate,address,source,locale
      FROM orders WHERE account_id=? ORDER BY created_at DESC`, account.id);
    const addresses = db.all<any>('SELECT label,recipient_name,phone,governorate,city,address_line,postal_code,is_default FROM customer_addresses WHERE account_id=? ORDER BY is_default DESC,updated_at DESC', account.id);
    const favorites = db.all<any>('SELECT id,title,price_tnd,source_url,created_at FROM customer_favorites WHERE account_id=? ORDER BY created_at DESC LIMIT 20', account.id);
    const notifications = db.all<any>('SELECT id,type,title,message,read_at,created_at FROM customer_notifications WHERE account_id=? ORDER BY created_at DESC LIMIT 10', account.id);
    const unreadNotifications = Number(db.get<any>('SELECT COUNT(*) count FROM customer_notifications WHERE account_id=? AND read_at IS NULL', account.id)?.count || 0);
    const preferences = db.get<any>('SELECT dark_mode,order_updates,payment_updates,shipping_updates,invoice_updates,updated_at FROM customer_preferences WHERE account_id=?', account.id) || null;
    const devices = db.all<any>('SELECT id,created_at,last_seen_at,ip_address,user_agent,expires_at FROM customer_sessions WHERE account_id=? AND expires_at>? ORDER BY last_seen_at DESC', account.id, new Date().toISOString())
      .map((row) => ({
        handle: sessionHandle(row.id), ...describeUserAgent(row.user_agent), ipMasked: maskIp(row.ip_address),
        createdAt: row.created_at, lastSeenAt: row.last_seen_at, expiresAt: row.expires_at,
      }));
    // Appareils de notification : le jeton FCM reste côté serveur, jamais dans
    // la réponse — le support a besoin de savoir si le client est joignable.
    const pushDevices = db.all<any>('SELECT platform,locale,enabled,created_at,updated_at FROM customer_push_devices WHERE account_id=? ORDER BY updated_at DESC', account.id);
    const { avatar_url, ...identity } = account;
    res.json({ success: true, data: {
      ...identity, has_avatar: Boolean(avatar_url),
      orders, addresses, favorites, notifications, unreadNotifications, preferences, devices, pushDevices,
      counts: { orders: orders.length, favorites: favorites.length, devices: devices.length, pushDevices: pushDevices.length },
    } });
  });

  router.put('/customer-accounts/:id/status', requireAdmin(db, 'orders:write'), (req, res) => {
    const status = String(req.body?.status || '').trim().toUpperCase();
    if (!['ACTIVE', 'BLOCKED'].includes(status)) return res.status(400).json({ success: false, error: 'Statut invalide (ACTIVE ou BLOCKED).' });
    const account = db.get<any>('SELECT id,status FROM customer_accounts WHERE id=?', req.params.id);
    if (!account) return res.status(404).json({ success: false, error: 'Compte client introuvable.' });
    db.transaction(() => {
      const now = new Date().toISOString();
      db.run('UPDATE customer_accounts SET status=?,updated_at=? WHERE id=?', status, now, account.id);
      if (status === 'BLOCKED') {
        // Reactivating an account must require a fresh login, not restore old credentials.
        db.run('DELETE FROM customer_sessions WHERE account_id=?', account.id);
        db.run('UPDATE customer_password_resets SET consumed_at=? WHERE account_id=? AND consumed_at IS NULL', now, account.id);
        db.run("UPDATE customer_auth_mail_jobs SET status='CANCELLED',payload='' WHERE account_id=? AND kind='PASSWORD_RESET' AND status IN ('PENDING','SENDING')", account.id);
      }
      audit(db, req, 'UPDATE', 'CUSTOMER_ACCOUNT', account.id, { status: account.status }, { status });
    });
    res.json({ success: true, data: { id: account.id, status } });
  });

  /**
   * Fermer UNE session, pas toutes : un téléphone perdu ne doit pas coûter la
   * déconnexion de la tablette familiale. Le blocage complet reste disponible
   * sur le statut du compte.
   */
  router.delete('/customer-accounts/:id/devices/:handle', requireAdmin(db, 'orders:write'), (req, res) => {
    const account = db.get<any>('SELECT id FROM customer_accounts WHERE id=?', req.params.id);
    if (!account) return res.status(404).json({ success: false, error: 'Compte client introuvable.' });
    // Le CRM ne reçoit qu'un handle (jamais l'identifiant de session) : on
    // recalcule les handles côté serveur et on ferme la ligne correspondante.
    const handle = String(req.params.handle || '');
    const session = db.all<any>('SELECT id,last_seen_at FROM customer_sessions WHERE account_id=? AND expires_at>?', account.id, new Date().toISOString())
      .find((row) => handle.length >= 8 && sessionHandle(row.id) === handle);
    if (!session) return res.status(404).json({ success: false, error: 'Session introuvable ou déjà fermée.' });
    db.transaction(() => {
      db.run('DELETE FROM customer_sessions WHERE id=? AND account_id=?', session.id, account.id);
      audit(db, req, 'REVOKE', 'CUSTOMER_SESSION', session.id, { account_id: account.id, last_seen_at: session.last_seen_at }, { revoked: true });
    });
    const remaining = Number(db.get<any>('SELECT COUNT(*) count FROM customer_sessions WHERE account_id=? AND expires_at>?', account.id, new Date().toISOString())?.count || 0);
    return res.json({ success: true, data: { id: session.id, remainingSessions: remaining } });
  });

  router.get('/pricing', requireAdmin(db, 'commerce:read'), (_req, res) => {
    res.json({ success: true, data: { ...db.getPricingRules(), depositPercent: db.getDepositPercent() } });
  });
  router.put('/pricing', requireAdmin(db, 'pricing:write'), (req, res) => {
    const current = db.getPricingRules();
    const currentDeposit = db.getDepositPercent();
    const fields: Record<string, string> = {
      rateEUR: 'rate_eur', rateUSD: 'rate_usd', rateGBP: 'rate_gbp', rateJPY: 'rate_jpy',
      exchangeBufferPercent: 'exchange_buffer_percent', freightPerKgTND: 'freight_per_kg_tnd',
      localDeliveryTND: 'local_delivery_tnd', commissionPercent: 'commission_percent',
      minimumCommissionTND: 'minimum_commission_tnd', rpdPercent: 'rpd_percent',
      rpdMinimumTND: 'rpd_minimum_tnd', defaultTvaRate: 'default_tva_rate',
      expressFeeTND: 'express_fee_tnd',
    };
    const payload: Record<string, number> = {};
    for (const [apiField, dbField] of Object.entries(fields)) {
      if (req.body?.[apiField] === undefined) continue;
      const value = Number(req.body[apiField]);
      if (!Number.isFinite(value) || value < 0 || (apiField.startsWith('rate') && value <= 0)) return res.status(400).json({ success: false, error: `Valeur invalide pour ${apiField}.` });
      payload[dbField] = value;
    }
    // Saisie manuelle d'un taux → la synchronisation live se SUSPEND (fx_source='manual') :
    // les taux choisis par l'admin ne sont jamais écrasés en silence par l'API.
    // Elle reprend via le bouton « Actualiser les taux » (POST /pricing/fx-refresh).
    const manualRateOverride = ['rate_eur', 'rate_usd', 'rate_gbp', 'rate_jpy'].some((field) => field in payload);
    const hasCategories = Array.isArray(req.body?.categories);
    let nextDeposit: number | undefined;
    if (req.body?.depositPercent !== undefined) {
      const value = Number(req.body.depositPercent);
      if (!Number.isFinite(value) || value < 1 || value > 100) return res.status(400).json({ success: false, error: 'L’acompte doit être entre 1 et 100 %.' });
      nextDeposit = Math.round(value);
    }
    if (!Object.keys(payload).length && !hasCategories && nextDeposit === undefined) {
      return res.status(400).json({ success: false, error: 'Aucun tarif reçu.' });
    }
    try {
      let updated = current;
      db.transaction(() => {
        if (hasCategories) db.updateCustomsCategories(req.body.categories);
        if (Object.keys(payload).length) {
          const columns = Object.keys(payload).map((field) => `${field}=?`);
          const values: unknown[] = [...Object.values(payload)];
          if (manualRateOverride) {
            columns.push("fx_source='manual'", 'fx_updated_at=?');
            values.push(new Date().toISOString());
          }
          db.run(`UPDATE pricing_config SET ${columns.join(',')},version=version+1,updated_at=?,updated_by=? WHERE id='default'`,
            ...values, new Date().toISOString(), admin(req).id);
        } else if (hasCategories) {
          db.run(`UPDATE pricing_config SET version=version+1,updated_at=?,updated_by=? WHERE id='default'`, new Date().toISOString(), admin(req).id);
        }
        if (nextDeposit !== undefined) db.setDepositPercent(nextDeposit);
        updated = db.getPricingRules();
        if (Object.keys(payload).length || hasCategories) {
          const products = db.all<any>('SELECT id,original_price,currency,name FROM products');
          for (const product of products) {
            // Produit à prix saisi en dinars : rien à re-tarifer (voir `repriceable`).
            if (!repriceable(product)) continue;
            const price = calculatePrice(updated, Number(product.original_price), String(product.currency), { title: String(product.name || '') });
            if (!price) throw new Error(`Tarification impossible pour le produit ${product.id}.`);
            db.run(`UPDATE products SET converted_price=?,customs_fee=?,shipping_fee=?,service_fee=?,final_price=?,updated_at=? WHERE id=?`,
              price.convertedPriceTND, price.customsFeeTND, price.shippingFeeTND, price.serviceFeeTND, price.totalTND, new Date().toISOString(), product.id);
          }
        }
      });
      const desk = { ...db.getPricingRules(), depositPercent: db.getDepositPercent() };
      audit(db, req, 'UPDATE', 'PRICING', 'default', { ...current, depositPercent: currentDeposit }, desk);
      res.json({ success: true, data: desk });
    } catch (error: any) {
      const code = String(error?.message || '');
      if (code.startsWith('CATEGORY_') || code === 'CATEGORIES_INVALID' || code === 'DEPOSIT_PERCENT_INVALID') {
        return res.status(400).json({ success: false, error: 'Catégorie ou acompte invalide. Les identifiants inconnus sont refusés.' });
      }
      throw error;
    }
  });

  /**
   * POST /api/admin/pricing/fx-refresh — tire les taux de change LIVE maintenant
   * (audit 23/09/2026). Force la synchronisation même si fx_source='manual' :
   * c'est un geste admin explicite, audité, qui replace la source sur 'live'.
   */
  router.post('/pricing/fx-refresh', requireAdmin(db, 'pricing:write'), async (req, res) => {
    try {
      const outcome = await refreshFxRates(db, {
        force: true,
        actor: { id: admin(req).id || null, name: admin(req).name || 'Admin', ipAddress: req.ip || null },
      });
      if (!outcome.applied) {
        const reasons: Record<string, string> = {
          disabled: 'La synchronisation live est désactivée (FX_RATES_ENABLED=false).',
          invalid: 'La réponse de l’API de change a été rejetée par les bandes de sanité. Les taux en place restent appliqués.',
          error: 'L’API de change est injoignable. Les taux en place restent appliqués.',
        };
        return res.status(503).json({ success: false, code: `FX_REFRESH_${(outcome.reason || 'error').toUpperCase()}`, error: reasons[outcome.reason || 'error'] || 'Rafraîchissement impossible.' });
      }
      const desk = { ...db.getPricingRules(), depositPercent: db.getDepositPercent() };
      return res.json({ success: true, data: desk, fx: { provider: outcome.provider, repriced: outcome.repriced } });
    } catch (error: any) {
      console.error('[FX Refresh Error]', error);
      return res.status(500).json({ success: false, error: 'Le rafraîchissement des taux a échoué.' });
    }
  });

  /**
   * Moteur de promotions (management 23/09/2026) : grille jour + règles ciblées.
   * La remise s'applique sur le prix produit converti, plafonnée par le plancher
   * de commission (voir src/services/promotions.ts).
   */
  router.get('/promos', requireAdmin(db, 'commerce:read'), (_req, res) => {
    const commissionPercent = db.getPricingRules().commissionPercent;
    const today = resolvePromoForQuote(db);
    res.json({
      success: true,
      data: {
        rules: db.getPromoRules(),
        today: today ? { isoDay: tunisIsoDay(), percent: today.percent, label: today.label, source: today.source, ruleId: today.ruleId } : null,
        commissionPercent,
        floorPercent: MIN_COMMISSION_FLOOR_PERCENT,
        capPercent: capPromoPercent(90, commissionPercent),
      },
    });
  });

  router.put('/promos/:id', requireAdmin(db, 'pricing:write'), (req, res) => {
    const rule = db.get<any>('SELECT * FROM promo_rules WHERE id=?', String(req.params.id || ''));
    if (!rule) return res.status(404).json({ success: false, error: 'Règle promo introuvable.' });
    const patch: Record<string, unknown> = {};
    if (req.body?.percent !== undefined) {
      const percent = Number(req.body.percent);
      if (!Number.isFinite(percent) || percent <= 0 || percent > 90) return res.status(400).json({ success: false, error: 'Le pourcentage doit être entre 0,1 et 90.' });
      patch.percent = percent;
    }
    if (req.body?.active !== undefined) patch.active = req.body.active ? 1 : 0;
    if (req.body?.label !== undefined) {
      const label = String(req.body.label || '').trim().slice(0, 80);
      patch.label = label;
    }
    for (const field of ['starts_at', 'ends_at'] as const) {
      if (req.body?.[field] === undefined) continue;
      const value = String(req.body[field] || '').trim();
      if (value && Number.isNaN(Date.parse(value))) return res.status(400).json({ success: false, error: 'Date invalide (ISO attendu).' });
      patch[field] = value;
    }
    if (!Object.keys(patch).length) return res.status(400).json({ success: false, error: 'Aucune modification reçue.' });
    db.run(`UPDATE promo_rules SET ${Object.keys(patch).map((field) => `${field}=?`).join(',')},updated_at=? WHERE id=?`,
      ...Object.values(patch), new Date().toISOString(), rule.id);
    const after = db.get<any>('SELECT * FROM promo_rules WHERE id=?', rule.id);
    audit(db, req, 'UPDATE', 'PRICING', String(rule.id), rule, after);
    return res.json({ success: true, data: { rule: after } });
  });

  router.post('/promos', requireAdmin(db, 'pricing:write'), (req, res) => {
    const scope = String(req.body?.scope || '');
    if (scope !== 'CATEGORY' && scope !== 'PRODUCT') return res.status(400).json({ success: false, error: 'Portée invalide : CATEGORY ou PRODUCT uniquement (la grille jour se modifie).' });
    const target = String(req.body?.target || '').trim();
    if (!target || target.length > 120) return res.status(400).json({ success: false, error: 'Cible manquante.' });
    if (scope === 'CATEGORY' && !db.getCustomsCategories().some((item) => item.id === target)) {
      return res.status(400).json({ success: false, error: 'Catégorie douanière inconnue.' });
    }
    if (scope === 'PRODUCT' && !db.get<any>('SELECT id FROM products WHERE id=?', target)) {
      return res.status(400).json({ success: false, error: 'Produit introuvable.' });
    }
    const percent = Number(req.body?.percent);
    if (!Number.isFinite(percent) || percent <= 0 || percent > 90) return res.status(400).json({ success: false, error: 'Le pourcentage doit être entre 0,1 et 90.' });
    const starts_at = String(req.body?.starts_at || '').trim();
    const ends_at = String(req.body?.ends_at || '').trim();
    if ((starts_at && Number.isNaN(Date.parse(starts_at))) || (ends_at && Number.isNaN(Date.parse(ends_at)))) {
      return res.status(400).json({ success: false, error: 'Dates invalides (ISO attendu).' });
    }
    const now = new Date().toISOString();
    const id = `promo_${randomUUID()}`;
    db.run(`INSERT INTO promo_rules (id,scope,target,percent,label,active,starts_at,ends_at,created_at,updated_at)
      VALUES (?,?,?,?,?,1,?,?,?,?)`,
      id, scope, target, percent, String(req.body?.label || '').trim().slice(0, 80), starts_at, ends_at, now, now);
    const created = db.get<any>('SELECT * FROM promo_rules WHERE id=?', id);
    audit(db, req, 'CREATE', 'PRICING', id, null, created);
    return res.status(201).json({ success: true, data: { rule: created } });
  });

  router.delete('/promos/:id', requireAdmin(db, 'pricing:write'), (req, res) => {
    const rule = db.get<any>('SELECT * FROM promo_rules WHERE id=?', String(req.params.id || ''));
    if (!rule) return res.status(404).json({ success: false, error: 'Règle promo introuvable.' });
    if (rule.scope === 'DAY') return res.status(400).json({ success: false, error: 'La grille jour ne se supprime pas : désactivez le jour concerné.' });
    db.run('DELETE FROM promo_rules WHERE id=?', rule.id);
    audit(db, req, 'DELETE', 'PRICING', String(rule.id), rule, null);
    return res.json({ success: true, data: { deleted: rule.id } });
  });

  router.post('/pricing/preview', requireAdmin(db, 'commerce:read'), (req, res) => {
    const result = calculatePrice(db.getPricingRules(), Number(req.body?.originalPrice), String(req.body?.currency || ''), {
      quantity: Number(req.body?.quantity || 1), express: Boolean(req.body?.express), discountTND: Number(req.body?.discountTND || 0),
      title: String(req.body?.title || ''), categoryId: String(req.body?.categoryId || ''),
      weightKg: req.body?.weightKg == null || req.body?.weightKg === '' ? undefined : Number(req.body.weightKg),
    });
    if (!result) return res.status(400).json({ success: false, error: 'Données de calcul invalides.' });
    const depositPercent = db.getDepositPercent();
    res.json({ success: true, data: {
      ...result,
      depositPercent,
      depositTND: Math.round(result.totalTND * depositPercent * 10) / 1000,
    } });
  });

  // Lire la configuration n'est pas lire le contenu. Cette route renvoie TOUTES les lignes
  // de `settings`, y compris `payment_methods` : gardée par `content:read`, elle était donc
  // ouverte à CONTENT_MANAGER. `settings:read` nomme l'accès réel et le réserve aux rôles
  // qui pouvaient déjà écrire ces mêmes lignes.
  router.get('/settings', requireAdmin(db, 'settings:read'), (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const rows = category ? db.all<any>('SELECT * FROM settings WHERE category=? ORDER BY label', category) : db.all<any>('SELECT * FROM settings ORDER BY category,label');
    res.json({ success: true, data: rows.filter(row => row.setting_key !== BLACK_FRIDAY_KEY && row.setting_key !== ZAYROVI_NEWS_KEY && row.setting_key !== ZAYROVI_HIGHLIGHTS_KEY).map((row) => ({ ...row, setting_value: row.value_type === 'JSON' ? (row.setting_key === 'interface_config' ? enforceBrandIdentity(JSON.parse(row.setting_value)) : row.setting_key === 'site_theme' ? enforceLegacyTheme(JSON.parse(row.setting_value)) : JSON.parse(row.setting_value)) : row.value_type === 'NUMBER' ? Number(row.setting_value) : row.value_type === 'BOOLEAN' ? row.setting_value === 'true' : row.setting_value })) });
  });

  router.put('/settings/:id', requireAdmin(db, 'settings:write'), (req, res) => {
    const current = db.get<any>('SELECT * FROM settings WHERE id=?', req.params.id);
    if (!current) return res.status(404).json({ success: false, error: 'Paramètre introuvable.' });
    let received = req.body?.value;
    if (current.setting_key === ZAYROVI_HIGHLIGHTS_KEY) return res.status(409).json({ success: false, error: 'Utilisez l’éditeur Zayrovi Highlights.' });
    if (current.setting_key === ZAYROVI_NEWS_KEY) return res.status(409).json({ success: false, error: 'Utilisez l’éditeur Zayrovi News.' });
    if (current.setting_key === BLACK_FRIDAY_KEY) return res.status(409).json({ success: false, error: 'Utilisez l’éditeur Black Friday Week.' });
    if (current.setting_key === 'social_commerce_editions_v1') return res.status(409).json({ success: false, error: 'Utilisez l’éditeur Social Commerce.' });
    if (current.setting_key === 'payment_methods') {
      // The accepted codes come from the shared list, NOT from a copy written here.
      // A local list had drifted below the ones the checkout understands, so this
      // endpoint refused the very value the platform seeds by default — and the only
      // accepted alternative silently dropped card payments. Accepting exactly what
      // the checkout can honour keeps the Admin honest in both directions.
      const selectable = new Set<string>(SELECTABLE_PAYMENT_METHODS);
      if (!Array.isArray(received) || !received.length || received.some((method: unknown) => !selectable.has(String(method)))) {
        return res.status(400).json({
          success: false,
          code: 'PAYMENT_METHODS_INVALID',
          error: `Moyens de paiement invalides. Valeurs acceptées : ${SELECTABLE_PAYMENT_METHODS.join(', ')}.`,
        });
      }
    }
    if (current.setting_key === 'governorates') {
      if (!Array.isArray(received) || !received.length || received.length > 24 || received.some((name: unknown) => !String(name).trim() || String(name).length > 100)) {
        return res.status(400).json({ success: false, error: 'La liste des gouvernorats est invalide.' });
      }
    }
    if (current.setting_key === 'site_theme') {
      if (received?.font !== undefined && received.font !== FONT_STACK) return res.status(400).json({ success: false, code: 'IDENTITY_LOCKED', error: 'La typographie ZAYROVI A est verrouillée.' });
      received = enforceLegacyTheme(received);
    }
    if (current.setting_key === 'interface_config') {
      if (hasForbiddenFontSelection(received)) return res.status(400).json({ success: false, code: 'IDENTITY_LOCKED', error: 'La typographie ZAYROVI A est verrouillée.' });
      received = enforceBrandIdentity(received);
      // « announcement » est récente : une configuration enregistrée avant reste valide sans elle.
      const requiredSectionIds = ['hero', 'cms', 'brands', 'about', 'footer'];
      const sectionIds = new Set([...requiredSectionIds, 'announcement']);
      const sections = received && typeof received === 'object' && !Array.isArray(received) ? received.sections : null;
      const encoded = JSON.stringify(received);
      if (!Array.isArray(sections) || sections.length < requiredSectionIds.length || sections.length > sectionIds.size
        || new Set(sections.map((section: any) => section?.id)).size !== sections.length
        || sections.some((section: any) => !sectionIds.has(String(section?.id)))
        || requiredSectionIds.some((id) => !sections.some((section: any) => section?.id === id))
        || encoded.length > 50_000) {
        return res.status(400).json({ success: false, error: 'La configuration واجهتي est invalide ou trop volumineuse.' });
      }
    }
    const value = current.value_type === 'JSON' ? JSON.stringify(received) : String(received ?? '').trim().slice(0, 10000);
    db.run('UPDATE settings SET setting_value=?,updated_at=?,updated_by=? WHERE id=?', value, new Date().toISOString(), admin(req).id, current.id);
    audit(db, req, 'UPDATE', 'SETTINGS', current.id, current.setting_value, value);
    res.json({ success: true });
  });

  // P1 closure gate — la liste des comptes est une LECTURE : elle exigeait `users:write`,
  // ce qui rendait impossible un role « consulter sans gerer ». Le gate passe par le
  // moteur ERP : `users:read` herite (SUPER_ADMIN) ou un grant en table (module users,
  // action read). `permissive:false` = pas de grant, pas d'acces : le comportement du
  // jour reste identique (ADMIN, CONTENT_MANAGER, ORDER_MANAGER recoivent toujours 403,
  // comme le fige tests/zayrovi.test.ts), tandis que POST/PUT/DELETE exigent users:write.
  router.get('/users', requireErpPermission(db, { module: 'users', action: 'read', resourceType: 'admin_user', permissive: false }), (_req, res) => {
    res.json({ success: true, data: db.all<any>('SELECT id,email,name,role,active,totp_enabled,last_login_at,created_at,updated_at FROM admin_users ORDER BY created_at') });
  });

  router.post('/users', requireAdmin(db, 'users:write'), (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const name = String(req.body?.name || '').trim().slice(0, 100);
    const password = String(req.body?.password || '');
    const role = String(req.body?.role || '') as AdminRole;
    if (!/^\S+@\S+\.\S+$/.test(email) || !name || password.length < 12 || !adminRoles.includes(role)) return res.status(400).json({ success: false, error: 'Nom, email, rôle ou mot de passe invalide (12 caractères minimum).' });
    try {
      const id = `admin_${randomUUID()}`;
      const now = new Date().toISOString();
      db.run('INSERT INTO admin_users (id,email,name,password_hash,role,active,created_at,updated_at) VALUES (?,?,?,?,?,1,?,?)', id, email, name, hashPassword(password), role, now, now);
      audit(db, req, 'CREATE', 'USERS', id, null, { email, name, role });
      res.status(201).json({ success: true, data: { id, email, name, role, active: 1 } });
    } catch { res.status(409).json({ success: false, error: 'Cet email existe déjà.' }); }
  });

  router.put('/users/:id', requireAdmin(db, 'users:write'), (req, res) => {
    const existing = db.get<any>('SELECT * FROM admin_users WHERE id=?', req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Utilisateur introuvable.' });
    const payload: Record<string, any> = {};
    if (typeof req.body?.name === 'string' && req.body.name.trim()) payload.name = req.body.name.trim().slice(0, 100);
    if (adminRoles.includes(req.body?.role)) payload.role = req.body.role;
    if (typeof req.body?.active === 'boolean') payload.active = req.body.active ? 1 : 0;
    if (typeof req.body?.password === 'string' && req.body.password) {
      if (req.body.password.length < 12) return res.status(400).json({ success: false, error: 'Mot de passe trop court.' });
      payload.password_hash = hashPassword(req.body.password);
    }
    // Compte bloqué (téléphone perdu) : un responsable lève la 2FA d'un COLLÈGUE.
    if (req.body?.resetTwoFactor === true) {
      if (existing.id === admin(req).id) return res.status(400).json({ success: false, error: 'Utilisez « Sécurité du compte » pour votre propre double authentification.' });
      resetTwoFactor(db, existing.id);
      audit(db, req, 'RESET_2FA', 'USERS', existing.id, { totp_enabled: existing.totp_enabled }, { totp_enabled: 0 });
      if (!Object.keys(payload).length) return res.json({ success: true });
    }
    if (existing.id === admin(req).id && (payload.active === 0 || (payload.role && payload.role !== 'SUPER_ADMIN'))) return res.status(400).json({ success: false, error: 'Vous ne pouvez pas désactiver ou rétrograder votre propre compte.' });
    if (!Object.keys(payload).length) return res.status(400).json({ success: false, error: 'Aucune modification reçue.' });
    db.transaction(() => {
      db.run(`UPDATE admin_users SET ${Object.keys(payload).map((field) => `${field}=?`).join(',')},updated_at=? WHERE id=?`, ...Object.values(payload), new Date().toISOString(), existing.id);
      const roleChanged = payload.role !== undefined && payload.role !== existing.role;
      if (payload.active === 0 || roleChanged) db.run('DELETE FROM team_connection_members WHERE user_id=?', existing.id);
      if (payload.active === 0 || payload.password_hash || roleChanged) db.run('DELETE FROM admin_sessions WHERE user_id=?', existing.id);
      audit(db, req, 'UPDATE', 'USERS', existing.id, { name: existing.name, role: existing.role, active: existing.active }, { ...payload, password_hash: payload.password_hash ? '[MODIFIÉ]' : undefined });
    });
    res.json({ success: true });
  });

  router.get('/audit-logs', requireAdmin(db, 'audit:read'), (req, res) => {
    const page = parsePositiveInteger(req.query.page, 1, 100000);
    const pageSize = parsePositiveInteger(req.query.pageSize, 30, 100);
    const module = String(req.query.module || '').trim().slice(0, 50);
    const where = module ? 'WHERE module=?' : '';
    const params = module ? [module] : [];
    const count = db.get<any>(`SELECT COUNT(*) count FROM audit_logs ${where}`, ...params)?.count || 0;
    const rows = db.all<any>(`SELECT * FROM audit_logs ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`, ...params, pageSize, (page - 1) * pageSize)
      .map((row) => ({ ...row, old_value: row.old_value ? JSON.parse(row.old_value) : null, new_value: row.new_value ? JSON.parse(row.new_value) : null }));
    res.json({ success: true, data: rows, pagination: { page, pageSize, total: Number(count), totalPages: Math.max(1, Math.ceil(Number(count) / pageSize)) } });
  });

  router.get('/media-originals/:filename', requireAdmin(db, 'content:write'), (req,res) => {
    const filename=String(req.params.filename);
    if(!/^[0-9]+-[0-9a-f-]+-original\.(jpg|png|webp|gif)$/.test(filename)) return res.status(404).end();
    res.setHeader('Cache-Control','private, no-store');
    return res.sendFile(path.resolve(process.cwd(),'data','media-originals',filename));
  });
  router.post('/uploads', requireAdmin(db, 'content:write'), async (req, res) => {
    const dataUrl = String(req.body?.dataUrl || '');
    const img = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    const vid = /^data:video\/(mp4|webm|ogg|x-m4v|quicktime);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    const match = img || vid;
    if (!match) return res.status(400).json({ success: false, error: 'Format non supporté. Images : PNG/JPEG/WEBP/GIF · Vidéos : MP4/WEBM/OGG/M4V.' });
    const input = Buffer.from(match[2], 'base64');
    const isVideo = Boolean(vid);
    const preserveOriginal = req.body?.preserveOriginal === true;
    const maxBytes = isVideo || preserveOriginal ? 10 * 1024 * 1024 : 4 * 1024 * 1024;
    if (!input.length || input.length > maxBytes) return res.status(400).json({ success: false, error: isVideo || preserveOriginal ? 'Le média doit peser moins de 10 Mo.' : 'L’image doit peser moins de 4 Mo.' });

    let output: Buffer<ArrayBufferLike> = input;
    let extension = match[1] === 'jpeg' ? 'jpg' : match[1] === 'x-m4v' ? 'm4v' : match[1] === 'quicktime' ? 'mov' : match[1];
    try {
      if (img && match[1] !== 'gif') {
        const normalized = await normalizeUploadedImage(input, `image/${match[1]}`);
        output = normalized.buffer;
        extension = normalized.mimeType === 'image/jpeg' ? 'jpg' : normalized.mimeType.split('/')[1];
      } else if (img) {
        const signature = input.length >= 6 ? input.toString('ascii', 0, 6) : '';
        if (!['GIF87a', 'GIF89a'].includes(signature)) throw new Error('INVALID_MEDIA_SIGNATURE');
      } else {
        const kind = match[1];
        const valid = kind === 'webm'
          ? input.length >= 4 && input.readUInt32BE(0) === 0x1a45dfa3
          : kind === 'ogg'
            ? input.length >= 4 && input.toString('ascii', 0, 4) === 'OggS'
            : input.length >= 12 && input.toString('ascii', 4, 8) === 'ftyp';
        if (!valid) throw new Error('INVALID_MEDIA_SIGNATURE');
      }
    } catch {
      return res.status(415).json({ success: false, code: 'INVALID_MEDIA', error: 'Le contenu du fichier ne correspond pas au format annoncé.' });
    }

    try {
      const directory = path.resolve(process.cwd(), 'data', 'uploads');
      fs.mkdirSync(directory, { recursive: true });
      const filename = `${Date.now()}-${randomUUID()}.${extension}`;
      fs.writeFileSync(path.join(directory, filename), output, { flag: 'wx' });
      const url = `/uploads/${filename}`;
      let originalUrl = url;
      if (preserveOriginal && img && output !== input) {
        const originalName = `${Date.now()}-${randomUUID()}-original.${match[1] === 'jpeg' ? 'jpg' : match[1]}`;
        const originalDirectory=path.resolve(process.cwd(),'data','media-originals');
        fs.mkdirSync(originalDirectory,{recursive:true});
        fs.writeFileSync(path.join(originalDirectory, originalName), input, { flag: 'wx' });
        originalUrl = `/api/admin/media-originals/${originalName}`;
      }
      audit(db, req, 'UPLOAD', 'MEDIA', filename, null, { url, bytes: output.length });
      res.status(201).json({ success: true, data: { url, originalUrl, filename, size: output.length } });
    } catch (error: any) {
      console.error('[Admin media upload]', error?.message || error);
      res.status(500).json({ success: false, code: 'MEDIA_WRITE_FAILED', error: 'Le média n’a pas pu être enregistré.' });
    }
  });

  router.get('/reports/orders.csv', requireAdmin(db, 'commerce:read'), (req, res) => {
    const rows = db.all<any>(`SELECT o.order_number,COALESCE(NULLIF(o.recipient_name,''),c.name) customer,o.phone,o.status,o.payment_status,o.payment_method,
      o.source,o.total_tnd,o.governorate,o.created_at FROM orders o JOIN customers c ON c.id=o.customer_id ORDER BY o.created_at DESC LIMIT 10000`);
    const headers = ['order_number','customer','phone','status','payment_status','payment_method','source','total_tnd','governorate','created_at'];
    const csv = [headers.join(','), ...rows.map((row) => headers.map((key) => csvCell(row[key])).join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="zayrovi-orders.csv"');
    // Bulk export of customer data is a read that must leave a trace (report item A5).
    audit(db, req, 'ACCESS', 'REPORTS', null, null, { resourceType: 'order_export', rows: rows.length, columns: headers.length });
    res.send(`\uFEFF${csv}`);
  });

  return router;
}

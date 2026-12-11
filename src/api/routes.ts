import { CatalogueSaleError, inspectCatalogueSale, catalogId } from '../catalogue/localSale';
import { addCatalogueLine, CartCatalogueError } from '../catalogue/cartAdd';
import { addPublishedLook } from '../social-commerce/cart';
import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { createHash } from 'node:crypto';
import { SmartLinkScraper } from '../scraper/scraper';
import { QatafoDatabase as ZayroviDatabase, PAYMENT_METHOD_CODES, resolvePrepaidCheckoutMethods } from '../db/database';
import type { PaymentMethodCode } from '../db/database';
import { VisualProductExtractor } from '../services/vision';
import { ownerHashOf, recordLearningEvent } from '../assistant/learning';
import { AddToCartRequest } from '../types';
import { calculatePrice, orderLocalDelivery } from '../services/pricing';
import { quoteCartLine } from '../services/cartQuote';
import { CART_PRICE_TRUST_MESSAGE, verifyCartPriceTrust } from '../services/cartPriceTrust';
import { inspectVariantOrder } from '../zayrovix/services/variantAvailability';
import { notifyNewOrder } from '../services/orderNotification';
import { customerFromRequest, requireCustomer, resolveCustomer } from '../customer/auth';
import { InvalidImageError, normalizeUploadedImage } from '../services/imageValidation';
import { isUnsafeHostname, parsePublicHttpUrl, UnsafeUrlError } from '../services/safeUrl';
import { inspectZayrovixPriceToken, verifyZayrovixPriceToken } from '../zayrovix/priceQuote';
import { attachOcerexExtractionsToOrder } from '../ocerex/store';
import { recordOcerexEvent } from '../ocerex/analytics';
import { funnelVisitorKey, recordFunnelEvent } from '../analytics/funnel';
import { attachAyWebsCartToAccount, readAyWebsCart, readAyWebsCartItem, verifyAyWebsCart } from '../aywebs/cart';
import { createAyWebsContext } from '../aywebs/context';
import { findAyWebsItemForZayroviCartLine } from '../aywebs/zayroviBridge';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE_SIZE, files: 1 } });
const PAYMENT_METHODS = new Set<PaymentMethodCode>(PAYMENT_METHOD_CODES);


export function createApiRouter(
  db: ZayroviDatabase,
  scraper: SmartLinkScraper,
  visionExtractor: VisualProductExtractor
): Router {
  const router = Router();
  db.run(`CREATE TABLE IF NOT EXISTS cart_idempotency (
    owner_id TEXT NOT NULL, idempotency_key TEXT NOT NULL, request_hash TEXT NOT NULL,
    cart_item_id TEXT NOT NULL, created_at TEXT NOT NULL,
    PRIMARY KEY(owner_id,idempotency_key)
  )`);
  // The shared ZAYROVI checkout performs a conditional guard only for cart lines
  // that came through AYWEBs; all other cart flows keep their existing contract.
  const ayWebsContext = createAyWebsContext(db, scraper);

  function cartSummary() {
    const rules = db.getPricingRules();
    return (items: ReturnType<ZayroviDatabase['getItems']>) => {
      const pricedItems = items.map((item) => {
        const { price, promo, originalLineTotalTND } = quoteCartLine(db, item);
        return {
          ...item,
          originalLineTotalTND: originalLineTotalTND ?? undefined,
          promo: promo && { percent: promo.percent, label: promo.label, discountTND: promo.discountTND },
          lineTotalTND: price.totalTND,
          pricingVersion: price.pricingVersion,
          requiresWeightValidation: price.requiresWeightValidation,
          convertedPriceTND: price.convertedPriceTND,
          customsFeeTND: price.customsFeeTND,
          shippingFeeTND: price.shippingFeeTND,
          serviceFeeTND: price.serviceFeeTND,
          expressFeeTND: price.expressFeeTND,
          discountTND: price.discountTND,
          freightTND: price.freightTND,
          categoryId: price.categoryId,
        };
      });
      const goods = pricedItems.reduce((sum, item) => sum + item.lineTotalTND, 0);
      const deliveryTND = items.length ? orderLocalDelivery(rules) : 0;
      const totalTND = Math.round((goods + deliveryTND) * 1000) / 1000;
      return { items: pricedItems, totalTND, deliveryTND };
    };
  }

  function getSessionId(req: Request): string {
    const candidate = req.headers['x-session-id'] || req.query.sessionId;
    const value = Array.isArray(candidate) ? candidate[0] : candidate;
    if (typeof value !== 'string') return '';
    const normalized = value.trim();
    return /^[A-Za-z0-9._:-]{8,160}$/.test(normalized) ? normalized : '';
  }

  function requireSessionId(req: Request, res: Response): string | null {
    const sessionId = getSessionId(req);
    if (sessionId) return sessionId;
    res.status(400).json({ success: false, error: 'Session client invalide ou absente.' });
    return null;
  }

  const protectAuthenticatedCart = (req: Request, res: Response, next: NextFunction) => {
    if (!resolveCustomer(db, req)) return next();
    return requireCustomer(db)(req, res, next);
  };

  function cartAccountId(req: Request, sessionId: string): string | null {
    const customer = (req as any).customer || resolveCustomer(db, req);
    if (!customer) return null;
    db.attachCartToAccount(sessionId, customer.id);
    return customer.id;
  }

  /**
   * POST /api/extract-image
   * Visual AI Screenshot Extractor
   */
  router.post('/extract-image', upload.single('image'), async (req: Request, res: Response) => {
    try {
      let imageBuffer: Buffer | null = null;
      let declaredMimeType = '';

      if (req.file) {
        imageBuffer = req.file.buffer;
        declaredMimeType = req.file.mimetype;
      } else if (typeof req.body?.imageBase64 === 'string') {
        const match = req.body.imageBase64.match(/^data:(image\/[A-Za-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
        if (match) {
          declaredMimeType = match[1];
          imageBuffer = Buffer.from(match[2], 'base64');
        }
      }

      if (!imageBuffer || imageBuffer.length === 0 || imageBuffer.length > MAX_IMAGE_SIZE) {
        return res.status(400).json({
          success: false,
          error: 'Veuillez télécharger une capture d\'écran.'
        });
      }

      const normalized = await normalizeUploadedImage(imageBuffer, declaredMimeType);
      const product = await visionExtractor.extractFromImage(normalized.buffer);
      const priced = calculatePrice(db.getPricingRules(), product.sourcePrice, product.sourceCurrency);
      const normalizedProduct = priced ? {
        ...product,
        convertedPriceTND: priced.convertedPriceTND,
        serviceFeeTND: priced.serviceFeeTND,
        estimatedShippingTND: priced.shippingFeeTND,
        totalPriceTND: priced.totalTND,
      } : product;
      return res.json({
        success: true,
        product: normalizedProduct
      });
    } catch (err: any) {
      if (err instanceof InvalidImageError || err?.code === 'INVALID_IMAGE') {
        return res.status(415).json({ success: false, code: 'INVALID_IMAGE', error: err.message });
      }
      console.error('[Vision Error]', err);
      return res.status(500).json({
        success: false,
        error: "L'analyse de l'image a échoué. Réessayez avec une capture plus nette."
      });
    }
  });

  /**
   * POST /api/scrape
   */
  router.post('/scrape', async (req: Request, res: Response) => {
    const url = req.body?.url;

    if (typeof url !== 'string' || !url.trim() || url.length > 4096) {
      return res.status(400).json({
        success: false,
        error: 'Veuillez fournir une URL valide.'
      });
    }

    const cleanUrl = scraper.cleanPastedUrl(url);
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(cleanUrl);
    } catch {
      return res.status(400).json({ success: false, error: 'Veuillez fournir une URL Web valide.' });
    }
    if (!['http:', 'https:'].includes(parsedUrl.protocol) || isUnsafeHostname(parsedUrl.hostname)) {
      return res.status(400).json({ success: false, error: 'Cette adresse Web ne peut pas être analysée.' });
    }

    try {
      const product = await scraper.scrapeProduct(cleanUrl);
      const priced = calculatePrice(db.getPricingRules(), product.sourcePrice, product.sourceCurrency);
      const normalizedProduct = priced ? {
        ...product,
        convertedPriceTND: priced.convertedPriceTND,
        serviceFeeTND: priced.serviceFeeTND,
        estimatedShippingTND: priced.shippingFeeTND,
        totalPriceTND: priced.totalTND,
      } : product;
      return res.json({
        success: true,
        product: normalizedProduct
      });
    } catch (err: any) {
      if (err instanceof UnsafeUrlError || err?.code === 'UNSAFE_URL') {
        return res.status(400).json({ success: false, code: 'INVALID_URL', error: err.message });
      }
      console.error('[Scraper Error]', err);
      return res.status(500).json({
        success: false,
        error: "L'extraction du produit a échoué. Vérifiez le lien ou utilisez une capture d'écran."
      });
    }
  });

  /**
   * POST /api/cart/items
   */
  router.post('/cart/items', protectAuthenticatedCart, (req: Request, res: Response) => {
    const sessionId = requireSessionId(req, res);
    if (!sessionId) return;

    const item = req.body as Partial<AddToCartRequest> | null;
    if (!item || typeof item !== 'object') {
      return res.status(400).json({ success: false, error: 'Données produit incomplètes ou invalides.' });
    }

    const quantity = Number(item.quantity ?? 1);
    const sourcePrice = Number(item.sourcePrice);
    const sourceCurrency = typeof item.sourceCurrency === 'string' ? item.sourceCurrency.trim().toUpperCase() : '';
    const calculatedPrice = calculatePrice(db.getPricingRules(), sourcePrice, sourceCurrency, { title: String(item.title || '') });
    const calculatedPriceTND = calculatedPrice && !calculatedPrice.restricted ? calculatedPrice.totalTND : null;
    const zayrovixItem = typeof item.priceVerificationStatus === 'string' || typeof item.priceToken === 'string';
    // Audit 23/09/2026 — honnêteté des états : un article ajouté à la main (sans
    // estimate Lens signée) est PENDING_MANUAL par défaut ; seule une quote signée
    // (priceToken vérifié ci-dessous) peut revendiquer VERIFIED.
    const priceVerificationStatus: 'VERIFIED' | 'PENDING_MANUAL' = zayrovixItem
      ? (item.priceVerificationStatus === 'PENDING_MANUAL' ? 'PENDING_MANUAL' : 'VERIFIED')
      : 'PENDING_MANUAL';
    const requestedSize = String(item.requestedSize || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 100);
    const requestedColor = String(item.requestedColor || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 100);
    const customerNote = String(item.customerNote || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1000);
    const referenceUrl = String(item.referenceUrl || '').trim();
    let manualUrlValid = true;
    let referenceUrlValid = true;
    if (zayrovixItem) {
      try { parsePublicHttpUrl(item.url); } catch { manualUrlValid = false; }
      if (referenceUrl) {
        try { parsePublicHttpUrl(referenceUrl); } catch { referenceUrlValid = false; }
      }
    }
    const quoteValid = !zayrovixItem || verifyZayrovixPriceToken(item.priceToken, {
      price: sourcePrice,
      currency: sourceCurrency,
      title: item.title,
      referenceUrl,
      status: priceVerificationStatus,
    });
    // Exposer uniquement l'échéance d'une preuve authentique : le mobile peut
    // afficher le même délai que la caisse, jamais un minuteur inventé.
    const quoteClaims = quoteValid && zayrovixItem ? inspectZayrovixPriceToken(item.priceToken) : null;
    const quoteExpiresAt = quoteClaims ? new Date(quoteClaims.expiresAt).toISOString() : null;

    if (
      typeof item.title !== 'string' || !item.title.trim() || item.title.length > 500 ||
      // GLOBAL DISCOVERY — toute boutique mondiale est acceptée : la source est une
      // métadonnée valide (slug court), plus une liste fermée de plateformes.
      typeof item.store !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(item.store.trim()) ||
      typeof item.url !== 'string' || item.url.length > 4096 ||
      typeof item.imageUrl !== 'string' || item.imageUrl.length > 4096 ||
      !Number.isFinite(sourcePrice) || sourcePrice <= 0 || sourcePrice > 1_000_000 ||
      calculatedPriceTND === null ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > 99 ||
      !manualUrlValid || !referenceUrlValid || !quoteValid ||
      (item.requestedSize != null && typeof item.requestedSize !== 'string') ||
      (item.requestedColor != null && typeof item.requestedColor !== 'string') ||
      (item.customerNote != null && typeof item.customerNote !== 'string') ||
      (item.externalId != null && (typeof item.externalId !== 'string' || item.externalId.length > 300)) ||
      (item.variant != null && (typeof item.variant !== 'string' || item.variant.length > 500))
    ) {
      return res.status(400).json({
        success: false,
        code: !quoteValid ? 'INVALID_ZAYROVIX_PRICE_TOKEN' : !manualUrlValid ? 'MANUAL_PRODUCT_URL_REQUIRED' : 'INVALID_CART_ITEM',
        error: !quoteValid
          ? 'Le prix ZAYROVIX a expiré ou a été modifié. Relancez Lens.'
          : !manualUrlValid
            ? 'Le lien produit fourni par le client est obligatoire et doit être public.'
            : 'Données produit incomplètes ou invalides.'
      });
    }

    // PORTE DE COMMANDE — VARIANTE (25/09/2026, prototype 2 approuvé).
    // The browser cannot assert availability. A size/color choice requires a
    // fresh source contract before it can enter the cart; manual no-variant
    // requests retain the historical review path but cannot claim stock.
    const variantGuard = inspectVariantOrder(item.url, requestedSize || item.variant, requestedColor);
    const hasVariantRequest = Boolean(requestedSize || requestedColor || item.variant?.trim());
    if (!variantGuard.allowed && (variantGuard.code !== 'NO_CONTRACT' || hasVariantRequest)) {
      return res.status(409).json({ success: false, code: variantGuard.code, error: variantGuard.message });
    }

    const normalizedItem: AddToCartRequest = {
      store: item.store,
      externalId: item.externalId?.trim() || null,
      url: item.url.trim(),
      title: item.title.trim(),
      imageUrl: item.imageUrl.trim(),
      sourcePrice,
      sourceCurrency,
      priceTND: calculatedPriceTND,
      variant: item.variant?.trim() || null,
      requestedSize,
      requestedColor,
      customerNote,
      referenceUrl,
      priceVerificationStatus,
      priceToken: typeof item.priceToken === 'string' ? item.priceToken : undefined,
      quantity,
    };

    try {
      const accountId = cartAccountId(req, sessionId);
      const existingItem = normalizedItem.externalId
        ? db.getItems(sessionId, accountId).find((candidate) =>
            candidate.store === normalizedItem.store
            && candidate.externalId === normalizedItem.externalId
            && candidate.sourceUrl === normalizedItem.url
            && (candidate.variant || '') === (normalizedItem.variant || '')
            && candidate.requestedSize === (normalizedItem.requestedSize || '')
            && candidate.requestedColor === (normalizedItem.requestedColor || '')
            && candidate.customerNote === (normalizedItem.customerNote || '')) || null
        : null;
      const rawIdempotencyKey = req.header('idempotency-key')?.trim() ?? '';
      if (rawIdempotencyKey && !/^[A-Za-z0-9._:-]{8,160}$/.test(rawIdempotencyKey)) {
        return res.status(400).json({ success: false, code: 'INVALID_IDEMPOTENCY_KEY', error: 'Clé de répétition invalide.' });
      }
      const requestHash = createHash('sha256').update(JSON.stringify(normalizedItem)).digest('hex');
      let cartItem: ReturnType<typeof db.addItem>;
      let replay = false;
      if (rawIdempotencyKey) {
        cartItem = db.transaction(() => {
          // Scope retry identity to the persistent client session. Account attachment
          // during sign-in must not turn a replay into a fresh quantity increment.
          const ownerId = sessionId;
          const prior = db.get<{ request_hash: string; cart_item_id: string }>(
            'SELECT request_hash,cart_item_id FROM cart_idempotency WHERE owner_id=? AND idempotency_key=?', ownerId, rawIdempotencyKey,
          );
          if (prior) {
            if (prior.request_hash !== requestHash) throw new Error('IDEMPOTENCY_KEY_REUSED');
            const existing = db.getItems(sessionId, accountId).find((candidate) => candidate.id === prior.cart_item_id);
            if (!existing) throw new Error('IDEMPOTENCY_ITEM_REMOVED');
            replay = true;
            return existing;
          }
          const added = db.addItem(sessionId, normalizedItem, accountId);
          db.run('INSERT INTO cart_idempotency(owner_id,idempotency_key,request_hash,cart_item_id,created_at) VALUES(?,?,?,?,?)',
            ownerId, rawIdempotencyKey, requestHash, added.id, new Date().toISOString());
          return added;
        });
      } else {
        cartItem = db.addItem(sessionId, normalizedItem, accountId);
      }
      if (replay) return res.status(200).json({ success: true, cartItem, duplicate: true, replay: true,
        message: 'La requête a déjà été appliquée.', quoteExpiresAt, serverNow: new Date().toISOString(),
        totalItemsCount: cartSummary()(db.getItems(sessionId, accountId)).items.reduce((sum, current) => sum + current.quantity, 0),
        totalTND: cartSummary()(db.getItems(sessionId, accountId)).totalTND, deliveryTND: cartSummary()(db.getItems(sessionId, accountId)).deliveryTND });
      // Le haut de l'entonnoir : jusqu'ici, un panier rempli puis abandonné ne laissait
      // aucune trace exploitable, donc le taux de conversion n'avait pas de dénominateur.
      recordFunnelEvent(db, 'cart_item_added', { locale: null, visitorKey: funnelVisitorKey(sessionId) });
      const summary = cartSummary()(db.getItems(sessionId, accountId));
      return res.status(201).json({
        success: true,
        cartItem,
        duplicate: Boolean(existingItem),
        message: existingItem ? 'Cet article était déjà dans le panier ; sa quantité a été mise à jour.' : 'Article ajouté au panier.',
        quoteExpiresAt,
        serverNow: new Date().toISOString(),
        totalItemsCount: summary.items.reduce((sum, current) => sum + current.quantity, 0),
        totalTND: summary.totalTND,
        deliveryTND: summary.deliveryTND,
      });
    } catch (err: any) {
      if (err?.message === 'IDEMPOTENCY_KEY_REUSED') return res.status(409).json({ success: false, code: 'IDEMPOTENCY_KEY_REUSED', error: 'Cette clé a déjà été utilisée pour une autre demande.' });
      if (err?.message === 'IDEMPOTENCY_ITEM_REMOVED') return res.status(409).json({ success: false, code: 'IDEMPOTENCY_ITEM_REMOVED', error: 'L’article associé à cette demande a été retiré du panier.' });
      if (err instanceof CatalogueSaleError) return res.status(409).json({ success: false, code: err.code, error: err.message });
      if (err instanceof RangeError && err.message === 'CART_QUANTITY_LIMIT') {
        return res.status(400).json({ success: false, error: 'La quantité maximale par article est de 99.' });
      }
      console.error('[Cart Add Error]', err);
      return res.status(500).json({
        success: false,
        error: 'Erreur lors de l\'enregistrement dans le panier.'
      });
    }
  });

  /**
   * POST /api/cart/catalog — ajouter un produit du CATALOGUE au panier.
   *
   * Pourquoi une route dédiée plutôt que `POST /api/cart/items` : cette
   * dernière REcalcule le prix depuis `sourcePrice` + `sourceCurrency`. Or un
   * produit du catalogue porte déjà le prix publié par la boutique
   * (`final_price`) : le recalcul produirait un **deuxième** prix pour le même
   * article — parfois différent (frais de catégorie, devise, arrondis) — et
   * l'application afficherait deux chiffres pour une même chose. Un prix
   * publié n'est pas une estimation à refaire : c'est **le** prix.
   *
   * Le statut de vérification est donc `VERIFIED` : la preuve, ici, c'est la
   * ligne de la boutique elle-même, pas un jeton de lecture.
   */
  router.post('/cart/catalog', protectAuthenticatedCart, (req: Request, res: Response) => {
    const sessionId = requireSessionId(req, res);
    if (!sessionId) return;

    const productId = String(req.body?.productId || '').trim();
    if (!/^[A-Za-z0-9_-]{1,120}$/.test(productId)) {
      return res.status(400).json({ success: false, code: 'INVALID_PRODUCT', error: 'Produit invalide.' });
    }

    const quantity = Math.min(99, Math.max(1, Math.trunc(Number(req.body?.quantity ?? 1)) || 1));
    const requestedSize = String(req.body?.requestedSize || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 100);
    const requestedColor = String(req.body?.requestedColor || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 100);
    const customerNote = String(req.body?.customerNote || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1000);

    try {
      const { accountId, cartItem } = db.transaction(() => {
        const accountId = cartAccountId(req, sessionId);
        return { accountId, cartItem: addCatalogueLine(db, {
          sessionId, accountId, productId, now: new Date().toISOString(), quantity, requestedSize, requestedColor, customerNote,
        }) };
      });
      recordFunnelEvent(db, 'cart_item_added', { locale: null, visitorKey: funnelVisitorKey(sessionId) });
      const summary = cartSummary()(db.getItems(sessionId, accountId));
      return res.status(201).json({
        success: true,
        cartItem,
        message: 'Article ajouté au panier.',
        totalItemsCount: summary.items.reduce((sum, current) => sum + current.quantity, 0),
        totalTND: summary.totalTND,
        deliveryTND: summary.deliveryTND,
      });
    } catch (err: any) {
      if (err instanceof CartCatalogueError) return res.status(err.status).json({ success: false, code: err.code, error: err.message });
      if (err instanceof CatalogueSaleError) return res.status(409).json({ success: false, code: err.code, error: err.message });
      if (err instanceof RangeError && err.message === 'CART_QUANTITY_LIMIT') {
        return res.status(400).json({ success: false, error: 'La quantité maximale par article est de 99.' });
      }
      console.error('[Cart Catalog Add Error]', err);
      return res.status(500).json({ success: false, error: 'Erreur lors de l\'enregistrement dans le panier.' });
    }
  });

  /** A published look is a single atomic operation on the existing catalogue cart. */
  router.post('/cart/catalog/look', protectAuthenticatedCart, (req: Request, res: Response) => {
    const sessionId = requireSessionId(req, res);
    if (!sessionId) return;
    try {
      const result = db.transaction(() => {
        const { accountId, addedCount, replay } = addPublishedLook(db, sessionId, () => cartAccountId(req, sessionId), req.body);
        const summary = cartSummary()(db.getItems(sessionId, accountId));
        return { addedCount, replay, totalItemsCount: summary.items.reduce((sum, item) => sum + item.quantity, 0), totalTND: summary.totalTND, deliveryTND: summary.deliveryTND };
      });
      return res.status(result.replay ? 200 : 201).json({ success: true, ...result });
    } catch (error) {
      if (error instanceof CartCatalogueError) return res.status(error.status).json({ success: false, code: error.code, error: error.message });
      if (error instanceof CatalogueSaleError) return res.status(409).json({ success: false, code: error.code, error: error.message });
      if (error instanceof RangeError && error.message === 'CART_QUANTITY_LIMIT') return res.status(409).json({ success: false, code: error.message, error: 'Quantité maximale dépassée.' });
      console.error('[Cart Look Add Error]', error);
      return res.status(500).json({ success: false, error: 'Le look n’a pas pu être ajouté.' });
    }
  });

  /**
   * GET /api/cart/items
   */
  router.get('/cart/items', (req: Request, res: Response) => {
    const sessionId = requireSessionId(req, res);
    if (!sessionId) return;

    try {
      const accountId = cartAccountId(req, sessionId);
      const summary = cartSummary()(db.getItems(sessionId, accountId));
      // Une seule décision de confiance pour toute la lecture : c'est exactement
      // celle que la caisse appliquera.
      const priceTrust = verifyCartPriceTrust(db, summary.items);

      return res.json({
        success: true,
        sessionId,
        serverNow: new Date().toISOString(),
        itemCount: summary.items.length,
        totalItemsCount: summary.items.reduce((sum, item) => sum + item.quantity, 0),
        totalTND: summary.totalTND,
        deliveryTND: summary.deliveryTND,
        priceVerification: priceTrust.lines,
        items: summary.items.map((item) => {
          const localId = catalogId(item.externalId);
          let availability = inspectVariantOrder(item.sourceUrl, item.requestedSize || item.variant, item.requestedColor);
          if (localId) {
            try {
              const sale = inspectCatalogueSale(db, localId, item.requestedSize, item.requestedColor, item.quantity);
              availability = { allowed: true, code: 'ALLOWED', message: 'Disponibilité vérifiée dans le stock du catalogue.', availability: sale.available === null ? 'unknown' : 'available', checkedAt: new Date().toISOString(), source: 'CATALOGUE_INVENTORY' };
            } catch (error) {
              if (!(error instanceof CatalogueSaleError)) throw error;
              availability = { allowed: false, code: 'VARIANT_UNAVAILABLE', message: error.message, availability: 'unavailable', checkedAt: new Date().toISOString(), source: 'CATALOGUE_INVENTORY' };
            }
          }
          const trust = priceTrust.byId[item.id] || null;
          return {
            ...item,
            availability: availability.availability, availabilityCheckedAt: availability.checkedAt,
            availabilitySource: availability.source, availabilityReason: availability.message,
            priceTrust: trust?.status || null, priceTrustReason: trust?.reason || null, priceTrustExpiresAt: trust?.expiresAt || null,
          };
        }),
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: 'Erreur de lecture du panier.'
      });
    }
  });

  /**
   * DELETE /api/cart/items/:id
   */
  router.delete('/cart/items/:id', protectAuthenticatedCart, (req: Request, res: Response) => {
    const sessionId = requireSessionId(req, res);
    if (!sessionId) return;

    const { id } = req.params;
    try {
      const accountId = cartAccountId(req, sessionId);
      const removed = db.removeItem(id, sessionId, accountId);
      if (!removed) return res.status(404).json({ success: false, error: 'Article introuvable.' });
      return res.json({ success: true, removed: true });
    } catch {
      return res.status(500).json({ success: false, error: 'Erreur de suppression.' });
    }
  });

  /**
   * PATCH /api/cart/items/:id
   */
  router.patch('/cart/items/:id', protectAuthenticatedCart, (req: Request, res: Response) => {
    const sessionId = requireSessionId(req, res);
    if (!sessionId) return;

    const { id } = req.params;
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 99) {
      return res.status(400).json({ success: false, error: 'Quantité invalide.' });
    }

    try {
      const accountId = cartAccountId(req, sessionId);
      const existing = db.getItemById(id, sessionId, accountId);
      if (!existing) return res.status(404).json({ success: false, error: 'Article introuvable.' });
      const productId = catalogId(existing.externalId);
      if (productId && quantity > 0) {
        const choice = inspectCatalogueSale(db, productId, existing.requestedSize, existing.requestedColor, quantity);
        let total = quantity;
        for (const line of db.getItems(sessionId, accountId)) {
          if (line.id === id || catalogId(line.externalId) !== productId) continue;
          const other = inspectCatalogueSale(db, productId, line.requestedSize, line.requestedColor, 0);
          if (other.variant?.id === choice.variant?.id) total += line.quantity;
        }
        inspectCatalogueSale(db, productId, existing.requestedSize, existing.requestedColor, total);
      }
      const updated = db.updateQuantity(id, quantity, sessionId, accountId);
      return res.json({ success: true, cartItem: updated });
    } catch (error) {
      if (error instanceof CatalogueSaleError) return res.status(409).json({ success: false, code: error.code, error: error.message });
      return res.status(500).json({ success: false, error: 'Erreur de mise à jour.' });
    }
  });

  /**
   * POST /api/checkout
   */
  router.post('/checkout', requireCustomer(db), async (req: Request, res: Response) => {
    const sessionId = requireSessionId(req, res);
    if (!sessionId) return;

    const customer = customerFromRequest(req);
    const { name, email, phone, city, address, paymentMethod, latitude, longitude, termsAccepted, locale } = req.body ?? {};

    /*
     * MODE DE LIVRAISON (27/09/2026). Trois modes, trois exigences différentes :
     * à domicile il faut une adresse ; au bureau ou en point relais il faut le
     * POINT, et exiger un numéro de rue n'aurait aucun sens — c'est ce genre de
     * champ inutile qui fait abandonner une commande.
     */
    const deliveryMode = ['home', 'desk', 'pickup'].includes(String(req.body?.deliveryMode || 'home'))
      ? String(req.body?.deliveryMode || 'home') as 'home' | 'desk' | 'pickup'
      : null;
    const pickupPointId = String(req.body?.pickupPointId || '').trim().slice(0, 120);
    if (!deliveryMode) {
      return res.status(400).json({ success: false, code: 'DELIVERY_MODE_INVALID', error: 'Mode de livraison inconnu.' });
    }
    if (deliveryMode !== 'home' && !pickupPointId) {
      return res.status(400).json({ success: false, code: 'DELIVERY_POINT_REQUIRED', error: 'Choisissez un point de retrait.' });
    }

    if (
      typeof name !== 'string' || !name.trim() || name.length > 160 ||
      typeof city !== 'string' || !city.trim() || city.length > 100 ||
      typeof address !== 'string' || !address.trim() || address.length > 500
    ) {
      return res.status(400).json({
        success: false,
        error: 'Veuillez remplir des coordonnées de livraison valides.'
      });
    }

    const contactEmail = String(email ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail) || contactEmail.length > 254) {
      return res.status(400).json({ success: false, code: 'CHECKOUT_EMAIL_INVALID', error: 'Veuillez confirmer une adresse e-mail valide pour la facture.' });
    }
    if (termsAccepted !== true) {
      return res.status(400).json({ success: false, code: 'TERMS_REQUIRED', error: 'Vous devez accepter les conditions de vente et la politique de retour.' });
    }
    const account = db.get<any>('SELECT email,email_verified_at,phone_verified_at,status FROM customer_accounts WHERE id=?', customer.id);
    // Delivery details are not identity verification. Keep the verified-email
    // billing rule for accounts that already rely on that verified address.
    if (account?.email_verified_at && !account.phone_verified_at && contactEmail !== String(account.email || '').toLowerCase()) {
      return res.status(403).json({ success: false, code: 'VERIFIED_EMAIL_REQUIRED', error: 'Utilisez votre adresse e-mail vérifiée, ou vérifiez votre téléphone avant de changer l’adresse de facturation.' });
    }
    const parsedLatitude = latitude === null || latitude === undefined || latitude === '' ? null : Number(latitude);
    const parsedLongitude = longitude === null || longitude === undefined || longitude === '' ? null : Number(longitude);
    if ((parsedLatitude !== null && (!Number.isFinite(parsedLatitude) || parsedLatitude < -90 || parsedLatitude > 90))
      || (parsedLongitude !== null && (!Number.isFinite(parsedLongitude) || parsedLongitude < -180 || parsedLongitude > 180))
      || (parsedLatitude === null) !== (parsedLongitude === null)) {
      return res.status(400).json({ success: false, code: 'DELIVERY_LOCATION_INVALID', error: 'La position de livraison est invalide.' });
    }
    if (locale !== 'fr-TN' && locale !== 'ar-TN') {
      return res.status(400).json({ success: false, code: 'CHECKOUT_LOCALE_INVALID', error: 'La langue de la commande est invalide.' });
    }
    const checkoutLocale: 'fr-TN' | 'ar-TN' = locale;

    // Le numéro de livraison sert à joindre le destinataire, sans changer le compte.
    const deliveryPhone = String(phone ?? '').replace(/\s+/g, ' ').trim();
    const deliveryDigits = deliveryPhone.replace(/\D/g, '')
      .replace(/^00216(?=\d{8}$)/, '')
      .replace(/^216(?=\d{8}$)/, '');
    if (!deliveryPhone || deliveryPhone.length > 32 || !/^[24579]\d{7}$/.test(deliveryDigits)) {
      return res.status(400).json({
        success: false,
        error: 'Veuillez renseigner un numéro tunisien valide à 8 chiffres commençant par 2, 4, 5, 7 ou 9.'
      });
    }

    // Checkout creates the order first. Payment method selection belongs to the
    // persisted order detail, not to order creation.
    const paymentCode = String(paymentMethod || 'PENDING_SELECTION').trim().toUpperCase();
    const paymentSetting = db.get<any>("SELECT setting_value FROM settings WHERE setting_key='payment_methods'");
    const governorateSetting = db.get<any>("SELECT setting_value FROM settings WHERE setting_key='governorates'");
    // La même fonction que celle publiée au client par /api/public/commerce-config :
    // le moyen annoncé dans la caisse est donc toujours un moyen que cette route
    // accepte. Les deux lectures séparées avaient fini par diverger.
    const configuredPayments = resolvePrepaidCheckoutMethods(paymentSetting?.setting_value);
    let configuredGovernorates: string[] = [];
    try {
      const parsedGovernorates = JSON.parse(governorateSetting?.setting_value || '[]');
      if (Array.isArray(parsedGovernorates)) configuredGovernorates = parsedGovernorates.map(String);
    } catch {
      return res.status(500).json({ success: false, error: 'La configuration commerciale est invalide.' });
    }
    const requestedMethod = paymentCode as PaymentMethodCode;
    if (!PAYMENT_METHODS.has(requestedMethod)) {
      return res.status(400).json({ success: false, error: 'Ce moyen de paiement n’est pas disponible.' });
    }
    // `PENDING_SELECTION` n'est pas un moyen : il décrit une commande dont le
    // paiement reste à choisir, et ne se compare donc jamais à la liste configurée.
    if (requestedMethod === 'COD' || (requestedMethod !== 'PENDING_SELECTION' && !configuredPayments.includes(requestedMethod))) {
      return res.status(400).json({ success: false, error: 'Ce moyen de paiement n’est pas disponible.' });
    }
    if (configuredGovernorates.length && !configuredGovernorates.includes(city.trim())) {
      return res.status(400).json({ success: false, error: 'Ce gouvernorat n’est pas desservi actuellement.' });
    }

    db.attachCartToAccount(sessionId, customer.id);
    let ayWebsAttachFailed = false;
    try {
      attachAyWebsCartToAccount(db, sessionId, customer.id);
    } catch (error) {
      // AYWEBs' additive attach must never take down an unrelated ZAYROVI checkout.
      ayWebsAttachFailed = true;
      console.warn('[AYWEBs checkout attach]', error instanceof Error ? error.message : error);
    }
    const items = db.getItems(sessionId, customer.id);
    if (items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Votre panier est vide.'
      });
    }

    // Le prix AVANT la disponibilité : un montant non prouvé ne doit jamais
    // devenir une commande. Rien n'est créé ici — la ligne doit être recotée.
    const priceTrust = verifyCartPriceTrust(db, items);
    if (priceTrust.blocking.length) {
      return res.status(409).json({
        success: false,
        code: 'PRICE_VERIFICATION_REQUIRED',
        error: priceTrust.blocking.some(line => line.reason.startsWith('CATALOGUE_')) ? 'Un produit du catalogue a changé de prix ou n’est plus disponible. Retirez-le du panier ou ouvrez à nouveau sa fiche avant de commander.' : CART_PRICE_TRUST_MESSAGE,
        items: priceTrust.blocking.map((line) => ({ itemId: line.itemId, reason: line.reason, expiresAt: line.expiresAt })),
      });
    }

    // AYWEBs lines are re-resolved from the merchant at the final ZAYROVI order
    // boundary. Their signed client price token is not a stock/variant proof.
    const linkedAyWebsLines = items.map((line) => ({
      zayroviLine: line,
      sourceLine: findAyWebsItemForZayroviCartLine(db, line.id, sessionId, customer.id),
    })).filter((entry): entry is {
      zayroviLine: (typeof items)[number];
      sourceLine: NonNullable<ReturnType<typeof findAyWebsItemForZayroviCartLine>>;
    } => Boolean(entry.sourceLine));

    if (linkedAyWebsLines.length) {
      attachAyWebsCartToAccount(db, sessionId, customer.id);
      let sourceCheckFailed = ayWebsAttachFailed;
      try {
        await verifyAyWebsCart(ayWebsContext.resolver, {
          sessionId,
          accountId: customer.id,
          recheckSource: true,
        });
      } catch (error) {
        sourceCheckFailed = true;
        console.warn('[AYWEBs checkout verification]', error instanceof Error ? error.message : error);
      }

      const ayWebsCart = readAyWebsCart(db, sessionId, customer.id);
      const blockedLines: Array<{ itemId: string; code: string; message: string }> = [];
      for (const { zayroviLine, sourceLine } of linkedAyWebsLines) {
        const currentSource = readAyWebsCartItem(db, sourceLine.id);
        const currentZayroviLine = db.getItemById(zayroviLine.id, sessionId, customer.id);
        if (sourceCheckFailed || !ayWebsCart || !currentSource || currentSource.cartId !== ayWebsCart.id) {
          blockedLines.push({
            itemId: zayroviLine.id,
            code: 'AYWEBS_SOURCE_RECHECK_FAILED',
            message: 'La source AYWEBs ne peut pas être vérifiée. Réessayez depuis le panier AYWEBs.',
          });
        } else if (currentSource.status === 'REMOVED') {
          blockedLines.push({
            itemId: zayroviLine.id,
            code: 'AYWEBS_ITEM_REMOVED',
            message: 'Cet article a été retiré du panier AYWEBs. Retirez-le du panier ZAYROVI avant de commander.',
          });
        } else if (!currentSource.checkoutReady) {
          blockedLines.push({
            itemId: zayroviLine.id,
            code: currentSource.status === 'ACTIVE' ? 'AYWEBS_AVAILABILITY_UNCONFIRMED' : `AYWEBS_${currentSource.status}`,
            message: currentSource.statusReason || 'Le prix ou la disponibilité de cet article exige une nouvelle validation AYWEBs.',
          });
        } else if (!currentZayroviLine
          || Math.abs(Number(currentZayroviLine.sourcePrice) - currentSource.unitPrice) > 0.001
          || String(currentZayroviLine.sourceCurrency || '').trim().toUpperCase() !== currentSource.currency.trim().toUpperCase()) {
          blockedLines.push({
            itemId: zayroviLine.id,
            code: 'AYWEBS_QUOTE_MISMATCH',
            message: 'Le devis de la ligne ZAYROVI ne correspond plus au devis source AYWEBs. Synchronisez-la avant de commander.',
          });
        }
      }
      if (blockedLines.length) {
        return res.status(409).json({
          success: false,
          code: 'AYWEBS_SOURCE_VERIFICATION_REQUIRED',
          error: blockedLines[0].message,
          items: blockedLines,
        });
      }
    }

    // Re-lire le contrat source à la confirmation finale : une ancienne ligne
    // de panier ne peut pas contourner l'expiration, une rupture constatée ou
    // l'absence de preuve. NO_CONTRACT reste toléré uniquement au dépôt manuel
    // dans le panier ; une vraie commande exige une disponibilité confirmée.
    for (const item of items) {
      if (catalogId(item.externalId)) {
        try { const sale = inspectCatalogueSale(db, catalogId(item.externalId)!, item.requestedSize, item.requestedColor, item.quantity); if (sale.available !== null) continue; }
        catch(error) { if(error instanceof CatalogueSaleError) return res.status(409).json({success:false,code:error.code,error:error.message,itemId:item.id}); throw error; }
      }
      const requestedVariant = Boolean(item.requestedSize?.trim() || item.requestedColor?.trim() || item.variant?.trim());
      const availability = inspectVariantOrder(item.sourceUrl, item.requestedSize || item.variant, item.requestedColor);
      // Preserve the historical manual request path only when no size/color
      // was selected. A requested variant with no source contract is not safe
      // to turn into an order (for example, a Lens/photo result still unknown).
      if (!availability.allowed && (availability.code !== 'NO_CONTRACT' || requestedVariant)) {
        return res.status(409).json({
          success: false,
          code: availability.code,
          error: availability.message,
          itemId: item.id,
        });
      }
    }

    const normalizedPaymentMethod = paymentCode as PaymentMethodCode;

    try {
      const result = db.createOrderFromCart(sessionId, {
        name: name.trim(),
        email: contactEmail,
        phone: deliveryPhone,
        governorate: city.trim(),
        address: address.trim(),
        paymentMethod: normalizedPaymentMethod,
        latitude: parsedLatitude,
        longitude: parsedLongitude,
        deliveryMode,
        pickupPointId,
        termsAcceptedAt: new Date().toISOString(),
        locale: checkoutLocale,
      }, customer.id);
      try {
        const linked = attachOcerexExtractionsToOrder(db, sessionId, customer.id, String(result.orderId));
        if (linked > 0) recordOcerexEvent(db, 'ocerex_order_completed', { sessionId, extractionType: null, confidenceLevel: null });
      } catch (ocerexError) {
        console.warn('[OCEREX attach]', ocerexError instanceof Error ? ocerexError.message : 'failed');
      }
      try {
        recordLearningEvent(db, { executionLane: 'active', type: 'ORDER_CONVERSION', ownerHash: ownerHashOf((req as any).customer?.id || null, sessionId), success: true });
      } catch (learningError) {
        console.warn('[Checkout Learning Event]', learningError);
      }

      /*
       * L'équipe est PRÉVENUE. Jusqu'ici une commande entrait en base, sa
       * facture était produite, et personne ne le savait : il fallait ouvrir
       * l'Admin et rafraîchir pour découvrir qu'un client attendait son appel
       * de confirmation. Le canal existait déjà ; il est enfin appelé.
       */
      notifyNewOrder(db, {
        orderId: String(result.orderId),
        orderNumber: String(result.orderNumber),
        totalTnd: Number(result.totalTND ?? 0),
        paymentMethod: normalizedPaymentMethod,
        governorate: city.trim(),
        itemCount: Number((result as { itemCount?: number }).itemCount ?? 0) || undefined,
      });
      // Bas de l'entonnoir, enregistré ici parce que c'est ici que le MONTANT est connu :
      // l'observateur de la caisse voit la réponse, mais pas la valeur d'une commande.
      recordFunnelEvent(db, 'order_created', {
        method: normalizedPaymentMethod,
        deliveryMode,
        locale: checkoutLocale,
        valueTnd: Number(result.totalTND ?? 0),
        visitorKey: funnelVisitorKey(sessionId),
      });
      return res.json({
        success: true,
        ...result,
        message: 'Votre commande a été enregistrée avec succès chez ZAYROVI !'
      });
    } catch (error: any) {
      if (error instanceof CatalogueSaleError) return res.status(409).json({success:false,code:error.code,error:error.message});
      if (error?.message === 'EMPTY_CART') return res.status(400).json({ success: false, error: 'Votre panier est vide.' });
      if (error?.message === 'ORDER_TOTAL_CAP') return res.status(400).json({ success: false, code: 'ORDER_TOTAL_CAP', error: 'Le montant total dépasse la limite des commandes en ligne. Contactez le support ZAYROVI : nous accompagnons les gros volumes personnellement.' });
      if (error?.message === 'ACCOUNT_UNAVAILABLE') return res.status(403).json({ success: false, code: 'ACCOUNT_UNAVAILABLE', error: 'Votre compte n’est plus actif. Contactez le support ZAYROVI.' });
      console.error('[Checkout Error]', error);
      return res.status(500).json({ success: false, error: 'La commande n’a pas pu être enregistrée.' });
    }
  });

  router.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      const message = err.code === 'LIMIT_FILE_SIZE'
        ? 'Image trop volumineuse (10 Mo maximum).'
        : 'Le fichier envoyé est invalide.';
      return res.status(400).json({ success: false, error: message });
    }
    console.error('[API Error]', err);
    return res.status(500).json({ success: false, error: 'Erreur interne du service.' });
  });

  return router;
}

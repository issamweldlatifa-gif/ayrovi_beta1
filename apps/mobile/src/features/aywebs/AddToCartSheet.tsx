/**
 * ورقة الإضافة — «اختر ما تريد» فوق صفحة التاجر (نسخة 23/10/2026، مراجعة السعر بالدينار).
 *
 * الشكل: صورة المنتوج وعنوانه، **ثمنه بالدينار محسوب في الخادم**، ثم حقول قليلة
 * تُفتح عند الضغط (المقاس، اللون، النوع، الحجم…)، الكمية، وزرّ واحد كبير.
 *
 * قواعد ثابتة:
 *   • **الثمن بالدينار يجي من الخادم**، من ثمن الصفحة أو من ثمن القيمة المنشورة
 *     تحت اللون/المقاس. التطبيق ما يحسبش ثمن، وما يخمّنش: قيمة ما نشرتش ثمنها
 *     تبقى بلا ثمن بالدينار، ونكتب «الثمن وقت الإضافة».
 *   • القراءة عند الفتح تجيب الكابتشر وثمن التركيبة المعروضة وثمن القيم المنشورة.
 *     إذا تركيبة اللون/المقاس المختارة ما عندهاش تسعيرة ثابتة، نطلب تسعيرها
 *     من الخادم انطلاقاً من نفس الكابتشر؛ والردود القديمة ما تبدّلش اختيار أحدث.
 *   • **الضغط على Add** يثبت الاختيار والتوفّر نهائياً: إذا الكابتشر ما تغطيش
 *     الاختيار، تتقرا صفحة الاختيار مرّة واحدة (إذا عندها عنوان)، والخادم يحكم.
 *   • ما نكدبوش على المستعمل في التوفّر: قيمة ما نشرتش حالتها تبقى «غير معروفة»،
 *     والزرّ يقول شنوّة لازم يصير — موش «La demande n'a pas abouti».
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { AppText, Button } from '@/design/ui';
import { useTheme } from '@/design/theme';
import { AYWEBS_WORDMARK_TINT, RADIUS, RHYTHM, veil } from '@/design/tokens.mobile';
import { rowDirectionFor } from '@/design/layoutLogic';
import { AppImage } from '@/design/appImage';
import { Skeleton } from '@/design/skeleton';
import { AppSheet } from '@/design/sheet/AppSheet';
import { SalePrice } from '@/design/SalePrice';
import { saleSummary } from '@/design/saleLogic';
import { useI18n } from '@/i18n';
import { mediaUrl } from '@/api/client';
import { isApiError } from '@/api/errors';
import { addErrorMessage } from '@/features/aywebs/addError';
import {
  addAyWebsCartItem, fetchAyWebsVariants, resolveAyWebsProductWithCapture,
  type AyWebsAddBlockCode, type AyWebsPricingBreakdown, type AyWebsCart, type AyWebsCartItem, type AyWebsResolvedProduct,
  type AyWebsVariantGroup, type AyWebsVariantOption, type AyWebsVariantQuote,
} from '@/api/aywebs';
import { newAyWebsRequestId } from '@/features/aywebs/requestId';
import { variantPageUrlFor } from '@/features/aywebs/variantPage';
import {
  defaultSelectionFromCapture, displayPriceForSelection, groupsFromCapture, localVariantsFromCapture, optionsFromVariants,
  splitMerchantPrice, valueStatesFromCapture,
  type LocalValueStates,
} from '@/features/aywebs/localProduct';
import { initialSheetQuantity, isSelectionCapture, pageQuantityOf } from '@/features/aywebs/storeSheetMode';
import { choiceGroupKind, choiceGroupKey } from '@/features/aywebs/choiceGroup';
import { ChoiceField, type ChoiceOption } from '@/features/aywebs/ChoiceField';
import { VariantOptionChips } from '@/features/aywebs/VariantOptionChips';
import { colourForOption, needsOutline } from '@/features/aywebs/optionColour';
import { preferredVariantImage } from '@/features/aywebs/variantImage';
import { quantityLimit, selectionQuote, type AvailabilityState } from '@/features/aywebs/selectionQuote';
import { lacksServerQuote, preferServerQuote, quoteReadPlan, withExactQuoteDeadline } from '@/features/aywebs/priceFallback';
import { ayWebsSameAttribute as sameAttribute } from '@/features/aywebs/attributeKeys';
import { alignSelection, mergeVariantGroups, missingAttributes } from '@/features/aywebs/groupMerge';
import { isRealChoiceValue, realChoiceGroups } from '@/features/aywebs/variantLabels';
import {
  buildVariantMatrixKey,
  readCachedSelectionProof,
  readVariantMatrixCache,
  resolveQuantityTotalTnd,
  upsertVariantMatrixCache,
} from '@/features/aywebs/variantMatrixCache';
import { touchCartReservation } from '@/features/shopping/cartReservation';
import { formatAmount, formatMoney } from '@/format/money';

export interface AddToCartSheetProps {
  visible: boolean;
  sessionId: string;
  product: AyWebsResolvedProduct;
  /** بطاقات الخيارات — كي ما تجيش، نطلبوها من الخادم (أفضل جهد، ما تسقطش الورقة). */
  options?: AyWebsVariantOption[];
  /** كابتشر WebView: يجي كان من شاشة المتجر. ما يتعدّلش وما يتلخّصش. */
  capture?: unknown;
  /** فاتورة السعر الموقّعة من `/product/resolve` — تمنع إعادة قراءة التاجر. */
  quoteToken?: string;
  /** قراءة صفحة المقاس المختار (WebView مخفي) — تُستعمل مرّة واحدة عند الإضافة. */
  readVariant?: (url: string) => Promise<Record<string, unknown>>;
  /** ورقة من القراءة المحلية (بلا نداء للخادم عند الفتح). */
  local?: boolean;
  /**
   * Mode confirmation en lecture seule (navigateur boutique WebView) :
   * le client choisit couleur/taille directement sur l'interface du marchand,
   * et la feuille affiche un instantané verrouillé avec lien de retour.
   */
  readOnlySelection?: boolean;
  onClose: () => void;
  /** السطر والسلّة المحدّثة من الخادم لمزامنة العداد والأثر البصري في الشاشة الأم. */
  onAdded?: (item: AyWebsCartItem, cart: AyWebsCart) => void;
}

/** Devise affichée pour le montant marchand (celle de la page, jamais supposée). */
const moneyText = (price: number | null | undefined, currency: string | null | undefined): string => {
  if (!(typeof price === 'number' && price > 0)) return '';
  const iso = String(currency || '').trim();
  return iso ? `${formatAmount(price)} ${iso}` : formatAmount(price);
};

/** Montant en dinars, tel que le serveur l'a calculé. */
const tndText = (value: number | null | undefined): string =>
  (typeof value === 'number' && Number.isFinite(value) && value > 0 ? `${formatMoney(value)}` : '');

/** Stable identity for one exact selection; used to discard stale quote replies. */
function selectionKeyOf(selection: Record<string, string>): string {
  return Object.entries(selection)
    .filter(([, value]) => String(value ?? '').trim())
    .map(([key, value]) => [key.trim().toLowerCase(), String(value).trim().toLowerCase()] as const)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
}

/** Ce que la feuille sait du choix courant, à partir du devis serveur. */
interface PageQuote {
  selection: Record<string, string>;
  unitTnd: number | null;
  quantityTotalsTnd?: number[] | null;
  breakdown?: AyWebsPricingBreakdown | null;
  availability: AvailabilityState;
  stock: number | null;
  sourcePrice: number | null;
  sourceCurrency: string;
  quotes: AyWebsVariantQuote[];
  /** Combinaisons publiées par la LECTURE SERVEUR (`variant_details`) — même
      source que les cartes du web ; `total_tnd` محسوب في الخادم. */
  details: AyWebsVariantOption[];
  quoteToken: string;
  productId?: string;
  image?: string | null;
}

export function AddToCartSheet({
  visible, sessionId, product, options, capture, quoteToken, readVariant, local = false, readOnlySelection = false, onClose, onAdded,
}: AddToCartSheetProps) {
  const theme = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const photoHeight = Math.max(84, Math.min(160, Math.round(windowHeight * 0.20)));
  const { t, locale } = useI18n();

  const [selection, setSelection] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [quantityOpen, setQuantityOpen] = useState(false);
  const [priceDetailsOpen, setPriceDetailsOpen] = useState(false);
  const retryController = useRef<AbortController | null>(null);
  /* Le client a choisi la quantité DANS la feuille : la page ne la remplace plus. */
  const quantityTouched = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [, setDiagnostic] = useState('');
  const [fetched, setFetched] = useState<AyWebsVariantOption[]>([]);
  const [fetchedGroups, setFetchedGroups] = useState<AyWebsVariantGroup[] | null>(null);
  /** Groupes publiés par le SERVEUR (lecture de la page) — noms de référence. */
  const [serverGroups, setServerGroups] = useState<AyWebsVariantGroup[]>([]);
  const [activeCapture, setActiveCapture] = useState<unknown>(capture);
  const [activeUrl, setActiveUrl] = useState<string>(product.sourceUrl);
  const [pageQuote, setPageQuote] = useState<PageQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  /** Clé stable de la matrice en mémoire pour ce produit (survit aux bascules vers une URL sœur). */
  const matrixKey = useMemo(
    () => buildVariantMatrixKey({ storeId: product.storeId, sourceUrl: product.sourceUrl, productId: product.productId }),
    [product.productId, product.sourceUrl, product.storeId],
  );
  /** الحقل المفتوح — واحد برك في كل وقت (الورقة تبقى قصيرة). */
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const requestId = useRef('');
  /** Exact-option quote request; old replies must not overwrite a newer choice. */
  const selectionQuoteRequest = useRef(0);
  const lastSelectionQuoteKey = useRef('');
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const effectiveCapture = activeCapture ?? capture;
  const effectiveUrl = activeUrl || product.sourceUrl;

  const captureRecord = useMemo(
    () => (effectiveCapture && typeof effectiveCapture === 'object' ? effectiveCapture as Record<string, unknown> : null),
    [effectiveCapture],
  );
  const selectionCapture = isSelectionCapture(capture);
  const activeCaptureVariants = useMemo(
    () => (!selectionCapture && local && activeCapture && activeCapture !== capture && typeof activeCapture === 'object'
      ? localVariantsFromCapture(activeCapture as Record<string, unknown>)
      : []),
    [activeCapture, capture, local, selectionCapture],
  );

  /* Les choix affichés = union des deux lectures, sous le NOM DU SERVEUR : c'est
     lui qui juge l'ajout, et une sélection partielle (« taille » seule alors que
     la page publie aussi la couleur) était refusée (26/10/2026). */
  const groups = useMemo<AyWebsVariantGroup[]>(() => {
    if (selectionCapture && local) return realChoiceGroups(product.variantGroups);
    const baseLocal = product.variantGroups.length ? product.variantGroups : (fetchedGroups ?? []);
    const siblingGroups = activeCaptureVariants.length && captureRecord
      ? groupsFromCapture(captureRecord, activeCaptureVariants)
      : [];
    const mergedLocal = siblingGroups.length ? mergeVariantGroups(baseLocal, siblingGroups) : baseLocal;
    /* `mergeVariantGroups` unit les deux lectures ; `realChoiceGroups` est la
       dernière barrière contre les libellés d'interface (« Votre taille »,
       « Taille & coupe »…) quelle que soit leur provenance — fiche en cache,
       serveur ou capture (28/10/2026). */
    // In read-only mode only the current merchant capture may define choices;
    // a server fallback can contain unrelated or stale product dimensions.
    return realChoiceGroups(readOnlySelection && local ? mergedLocal : mergeVariantGroups(mergedLocal, serverGroups));
  }, [activeCaptureVariants, captureRecord, fetchedGroups, local, product.variantGroups, readOnlySelection, selectionCapture, serverGroups]);
  const groupsRef = useRef(groups);
  groupsRef.current = groups;
  const variantOptions = useMemo<AyWebsVariantOption[]>(() => {
    const given = options?.length ? options : product.variantDetails;
    const baseOptions = given.length ? given : fetched;
    if (!activeCaptureVariants.length) return baseOptions;
    const freshOptions = optionsFromVariants(activeCaptureVariants);
    const seenIds = new Set(freshOptions.map((item) => item.sourceVariantId));
    return [...freshOptions, ...baseOptions.filter((item) => !seenIds.has(item.sourceVariantId))];
  }, [activeCaptureVariants, fetched, options, product.variantDetails]);

  /** États/prix publiés POUR CHAQUE VALEUR — نفس القراءة اللي فتحت الورقة (أو قراءة اللون الشقيق). */
  const valueStates = useMemo<LocalValueStates>(
    () => (local && captureRecord ? valueStatesFromCapture(captureRecord) : {}),
    [captureRecord, local],
  );

  /**
   * قراءة الفتح: كابتشر الصفحة + الاختيار المعروض؛ ترجع ثمن التركيبة بالدينار
   * وثمن القيم وحالتها. إذا تركيبة مختارة لاحقاً ما عندهاش دفي ثابت، effect
   * منفصل يطلب دفيها من الخادم ويرفض الردود القديمة.
   */
  const loadQuote = useCallback(async (captureToUse: unknown, picked: Record<string, string>, signal: AbortSignal, targetUrl = product.sourceUrl, retry = false) => {
    if (!sessionId) return;
    const isActive = () => alive.current && !signal.aborted;
    const exactCapture = isSelectionCapture(captureToUse);
    setQuoting(true);
    try {
      /* Devis en dinars : on suit le PLAN (`quoteReadPlan`) — capture + variante,
         puis capture seule, puis la requête EXACTE du web. On s'arrête dès qu'un
         devis existe. Avant, une seule relecture forcée AVEC la variante était
         tentée : sur Zalando elle ne rendait aucun devis, et l'application
         affichait « Prix en dinars calculé à l'ajout. » là où le web écrivait
         « ≈ 411.69 DT » pour la même fiche (26/10/2026). */
      const plan = exactCapture ? [{ capture: true, withVariant: false, refresh: false }]
        : retry ? [{ capture: Boolean(captureToUse), withVariant: Object.keys(picked).length > 0, refresh: false }]
          : quoteReadPlan({ hasCapture: Boolean(captureToUse), hasSelection: Object.keys(picked).length > 0 });
      let productForQuote: AyWebsResolvedProduct | null = null;
      let pageSelection: Record<string, string> = {};
      let quoteTokenForQuote = '';
      let capturedImage: string | null = null;
      const diagnostics: string[] = [];
      for (const attempt of plan) {
        try {
          const resolve = (requestSignal: AbortSignal) => resolveAyWebsProductWithCapture(targetUrl, {
            signal: requestSignal,
            sessionId,
            storeId: product.storeId || undefined,
            ...(attempt.capture ? { capture: captureToUse } : {}),
            ...(attempt.withVariant && Object.keys(picked).length ? { variant: picked } : {}),
            refresh: attempt.refresh,
          });
          const read = exactCapture || retry || product.storeId === 'amazon'
            ? await withExactQuoteDeadline(resolve, signal) : await resolve(signal);
          if (!isActive()) return;
          if (exactCapture && !read.capturedSelection) continue;
          const pageQuantity = pageQuantityOf(read);
          if (pageQuantity !== null) {
            setQuantity((current) => initialSheetQuantity(pageQuantity, 99, quantityTouched.current, current));
          }
          diagnostics.push(
            read.capture?.rejection ? `capture:${read.capture.rejection}` : '',
            read.priceRejection ? `price:${read.priceRejection}` : '',
          );
          /* Le premier résultat avec un devis gagne ; sinon on garde le plus
             informatif (celui qui a un prix marchand) pour l'affichage. */
          /* Fusionner CHAQUE résultat, même quand aucun devis de page n'existe :
             le serveur peut apporter `variant_details` (combinaison exacte), ce
             que l'application utilisera avant d'abandonner. */
          productForQuote = productForQuote ? preferServerQuote(productForQuote, read.product) : read.product;
          /* Une capture décrit la combinaison affichée (et un resolve avec
             variante décrit explicitement celle demandée). La requête du web
             sans capture/variante décrit juste le produit — son prix de page
             ne doit PAS être attribué à un autre choix. `variant_details`
             pourra tout de même fournir le prix exact de la combinaison. */
          if (exactCapture && read.capturedSelection) {
            capturedImage = read.capturedSelection.image;
            picked = alignSelection(groupsRef.current, read.capturedSelection.attributes);
            setSelection(picked);
          }
          pageSelection = attempt.withVariant || (attempt.capture && read.capture?.used) || read.capturedSelection
            ? { ...picked } : {};
          if (!lacksServerQuote(read.product)) {
            quoteTokenForQuote = read.quoteToken;
            break;
          }
        } catch (error) {
          /* Un refus n'arrête pas le plan : l'essai suivant est justement la
             lecture que le web reçoit. Garder le code métier (pas seulement
             «rejected») pour que le diagnostic téléphone dise la vraie cause. */
          const code = error && typeof error === 'object' && 'code' in error
            ? String((error as { code?: unknown }).code || 'failed')
            : 'failed';
          if (!isActive()) return;
          if (exactCapture) setError(addErrorMessage(error, locale, t));
          diagnostics.push(`${attempt.capture ? 'capture' : 'server'}:${code}`);
          if (product.storeId === 'amazon' && isApiError(error) && error.kind === 'timeout') break;
        }
      }
      if (!productForQuote) {
        diagnostics.push('quote:unavailable');
        setDiagnostic(diagnostics.filter(Boolean).filter((value, index, all) => all.indexOf(value) === index).join(' · '));
        // Keep Amazon's exact-choice reader available when the opening ASIN
        // had no quote. Selecting a different ASIN can still produce one.
        if (product.storeId === 'amazon' && !exactCapture) lastSelectionQuoteKey.current = selectionKeyOf(picked);
        setPageQuote(product.storeId === 'amazon' && !exactCapture ? {
          selection: {}, unitTnd: null, availability: 'UNKNOWN', stock: null,
          sourcePrice: null, sourceCurrency: '', quotes: [], details: [], quoteToken: '',
        } : null);
        return;
      }
      const pickedQuote = selectionQuote({
        page: productForQuote.zayroviPricing?.totalTnd != null
          ? {
            selection: pageSelection,
            unitTnd: productForQuote.zayroviPricing.totalTnd,
            availability: stateOf(productForQuote.availability.state),
            stock: productForQuote.availability.quantityHint ?? null,
            sourcePrice: productForQuote.price,
            sourceCurrency: productForQuote.currency,
          }
          : null,
        quotes: productForQuote.variantQuotes,
        combinations: productForQuote.variantDetails.map((option) => ({
          attributes: option.attributes,
          totalTnd: option.totalTnd,
          quotedPrice: option.quotedPrice,
          quotedCurrency: option.quotedCurrency,
          availability: option.availability,
        })),
        selection: picked,
      });
      if (pickedQuote.unitTnd == null) diagnostics.push('quote:unavailable');
      setDiagnostic(diagnostics.filter(Boolean).filter((value, index, all) => all.indexOf(value) === index).join(' · '));
      setServerGroups(productForQuote.variantGroups || []);
      const mergedMatrix = exactCapture ? productForQuote : upsertVariantMatrixCache({
        matrixKey,
        product: productForQuote,
        selection: pageSelection,
        capture: (captureToUse && typeof captureToUse === 'object') ? (captureToUse as Record<string, unknown>) : null,
        quoteToken: quoteTokenForQuote,
        sourceUrl: targetUrl,
      });
      setPageQuote({
        selection: pageSelection,
        unitTnd: productForQuote.zayroviPricing?.totalTnd ?? null,
        quantityTotalsTnd: productForQuote.zayroviPricing?.quantityTotalsTnd ?? null,
        breakdown: productForQuote.zayroviPricing?.breakdown,
        availability: stateOf(productForQuote.availability.state),
        stock: productForQuote.availability.quantityHint ?? null,
        sourcePrice: productForQuote.price,
        sourceCurrency: productForQuote.currency,
        quotes: mergedMatrix.variantQuotes,
        details: mergedMatrix.variantDetails,
        quoteToken: quoteTokenForQuote,
        image: capturedImage,
        productId: exactCapture ? productForQuote.productId : undefined,
      });
    } catch {
      /* أفضل جهد: بلا خادم، الورقة تعرض ثمن الصفحة وتقول إن الدينار يجي وقت الإضافة. */
      if (isActive()) setPageQuote(null);
    } finally {
      if (isActive()) setQuoting(false);
    }
  }, [locale, matrixKey, product.sourceUrl, product.storeId, sessionId, t]);

  /**
   * كل فتح للورقة = نيّة إضافة جديدة: مفتاح جديد، كمية 1، واختيار = **اللي
   * تعرضو الصفحة**.بلا هذا، الورقة تفتح فارغة على منتوج معروض كامل.
   */
  useEffect(() => {
    if (!visible) return;
    alive.current = true;
    requestId.current = newAyWebsRequestId();
    const initial = local && capture ? defaultSelectionFromCapture(capture as Record<string, unknown>, groupsRef.current) : {};
    setSelection(initial);
    quantityTouched.current = false;
    setQuantity(pageQuantityOf(capture) ?? 1);
    setQuantityOpen(false);
    setPriceDetailsOpen(false);
    setError('');
    setDiagnostic('');
    setBusy(false);
    setFetched([]);
    setFetchedGroups(null);
    setServerGroups([]);
    setActiveCapture(capture);
    setActiveUrl(product.sourceUrl);
    const cachedSnapshot = selectionCapture ? null : readVariantMatrixCache(matrixKey);
    if (!local && (product.zayroviPricing?.totalTnd != null || product.variantDetails.length > 0 || product.variantQuotes.length > 0)) {
      const seeded = upsertVariantMatrixCache({
        matrixKey,
        product,
        selection: initial,
        quoteToken: quoteToken || null,
        sourceUrl: product.sourceUrl,
      });
      setPageQuote({
        selection: initial,
        unitTnd: product.zayroviPricing?.totalTnd ?? null,
        quantityTotalsTnd: product.zayroviPricing?.quantityTotalsTnd ?? null,
        breakdown: product.zayroviPricing?.breakdown,
        availability: stateOf(product.availability.state),
        stock: product.availability.quantityHint ?? null,
        sourcePrice: product.price,
        sourceCurrency: product.currency,
        quotes: seeded.variantQuotes,
        details: seeded.variantDetails,
        quoteToken: quoteToken || '',
      });
    } else if (cachedSnapshot && cachedSnapshot.variantDetails.length > 0) {
      setPageQuote({
        selection: initial,
        unitTnd: null,
        quantityTotalsTnd: null,
        availability: 'UNKNOWN',
        stock: null,
        sourcePrice: null,
        sourceCurrency: product.currency,
        quotes: cachedSnapshot.variantQuotes,
        details: cachedSnapshot.variantDetails,
        quoteToken: quoteToken || '',
      });
    } else {
      setPageQuote(null);
    }
    setQuoting(false);
    lastSelectionQuoteKey.current = '';
    selectionQuoteRequest.current += 1;
    setOpenGroup(null);
    const controller = new AbortController();
    if (local && capture) void loadQuote(capture, initial, controller.signal);
    return () => controller.abort();
    // القصد: إعادة الضبط عند **كل فتح** فقط.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  /** مجموعات/خيارات من الخادم — أفضل جهد، فقط كي البيانات المحلية ناقصة. */
  useEffect(() => {
    if (!visible || !sessionId || local) return;
    const needsGroups = product.variantGroups.length === 0;
    const needsOptions = !(options?.length || product.variantDetails.length);
    if (!needsGroups && !needsOptions) return;
    let on = true;
    fetchAyWebsVariants(
      { productId: product.productId, url: product.sourceUrl, storeId: product.storeId || undefined },
      { sessionId },
    )
      .then((payload) => {
        if (!on) return;
        setFetched(payload.variants);
        setFetchedGroups(payload.variantGroups);
      })
      .catch(() => { /* أفضل جهد: الفشل ما يمنعش الإضافة */ });
    return () => { on = false; };
  }, [local, options, product.productId, product.sourceUrl, product.storeId, product.variantDetails.length, product.variantGroups.length, sessionId, visible]);

  /* Quand les groupes changent de nom (serveur), la sélection suit : sinon la
     feuille afficherait « 36 » et enverrait une clé que le serveur ignore. */
  useEffect(() => {
    setSelection((current) => {
      const aligned = alignSelection(groups, current);
      const same = Object.keys(aligned).length === Object.keys(current).length
        && Object.entries(aligned).every(([key, value]) => current[key] === value);
      return same ? current : aligned;
    });
  }, [groups]);

  const selectionComplete = useMemo(
    () => groups.every((group) => Boolean(selection[group.attribute.trim().toLowerCase()])),
    [groups, selection],
  );
  /** Ce qui manque, NOMMÉ (le serveur refuse un ajout sans choix explicite). */
  const missing = useMemo(() => missingAttributes(groups, selection), [groups, selection]);

  /** الثمن والتوفّر لهذا الاختيار — كيما نشروهم الخادم، بلا حساب هنا. */
  const quote = useMemo(() => selectionQuote({
    page: pageQuote
      ? {
        selection: pageQuote.selection,
        unitTnd: pageQuote.unitTnd,
        quantityTotalsTnd: pageQuote.quantityTotalsTnd ?? null,
        availability: pageQuote.availability,
        stock: pageQuote.stock,
        sourcePrice: pageQuote.sourcePrice,
        sourceCurrency: pageQuote.sourceCurrency,
      }
      : null,
    quotes: pageQuote?.quotes ?? [],
    /* Matrice complète des combinaisons en mémoire (fusionne l'extraction initiale et les lectures delta) */
    combinations: (pageQuote?.details?.length ? pageQuote.details : variantOptions).map((option) => ({
      attributes: option.attributes,
      totalTnd: option.totalTnd,
      quantityTotalsTnd: option.quantityTotalsTnd ?? null,
      quotedPrice: option.quotedPrice,
      quotedCurrency: option.quotedCurrency,
      availability: option.availability,
      availabilityReason: option.availabilityReason,
      stock: option.stock ?? null,
      image: option.image,
      variantUrl: option.variantUrl ?? null,
    })),
    selection,
  }), [pageQuote, selection, variantOptions]);

  /**
   * Changing a color/size/type can select a different merchant SKU and price.
   * Per-value quotes cannot prove every cross-product combination, so when the
   * current evidence has no TND quote, ask the server to price THIS exact choice
   * from the already captured page. No client-side currency/price calculation.
   *
   * ── Corrigé le 27/10/2026 ────────────────────────────────────────────────
   * La re-demande n'était faite que pour les feuilles `local` (ouvertes depuis
   * le navigateur du client). Une feuille ouverte depuis la lecture serveur
   * restait donc figée sur « Prix en dinars calculé à l'ajout. » dès qu'on
   * changeait de couleur ou de taille — le prix ne revenait jamais. Le
   * serveur accepte la requête EXACTE du web (URL + variante, sans capture) :
   * on l'utilise ici, avec la même protection contre les réponses périmées.
   */
  useEffect(() => {
    const key = selectionKeyOf(selection);
    if (selectionCapture || !visible || !pageQuote || !sessionId || !groups.length) return;
    if (!selectionComplete || !key) {
      setQuoting(false);
      return;
    }
    if (quote.unitTnd != null || quote.availability === 'OUT_OF_STOCK') {
      lastSelectionQuoteKey.current = '';
      setQuoting(false);
      return;
    }
    if (lastSelectionQuoteKey.current === key) {
      // React cleaned up the previous attempt before re-running this effect.
      // That request can no longer clear the spinner in its finally block.
      setQuoting(false);
      return;
    }
    lastSelectionQuoteKey.current = key;
    const requestNumber = ++selectionQuoteRequest.current;
    const picked = { ...selection };
    const quoteController = new AbortController();
    setQuoting(true);
    const timer = setTimeout(() => {
      void (async () => {
        let targetUrl = effectiveUrl;
        let captureForResolve: unknown = local ? effectiveCapture : undefined;
        let siblingCaptureRead: unknown = null;
        if (local && readVariant) {
          const currentLocalOptions = optionsFromVariants(localVariantsFromCapture(
            (effectiveCapture && typeof effectiveCapture === 'object' ? effectiveCapture : {}) as Record<string, unknown>,
          ));
          const mergedForUrl = currentLocalOptions.length ? currentLocalOptions : variantOptions;
          const siblingUrl = quote.missingVariantUrl || variantPageUrlFor({
            sourceUrl: effectiveUrl,
            storeId: product.storeId,
            selection: picked,
            options: mergedForUrl,
          });
          if (siblingUrl && siblingUrl !== effectiveUrl) {
            targetUrl = siblingUrl;
            captureForResolve = undefined;
            try {
              const freshSibling = await readVariant(siblingUrl);
              if (!alive.current || selectionQuoteRequest.current !== requestNumber) return;
              if (freshSibling && typeof freshSibling === 'object') {
                captureForResolve = freshSibling;
                siblingCaptureRead = freshSibling;
              }
            } catch {
              /* Si la lecture masquée échoue, on laisse le serveur trancher. */
            }
          }
        }
        const resolve = (signal?: AbortSignal) => resolveAyWebsProductWithCapture(targetUrl, {
          signal,
          sessionId,
          storeId: product.storeId || undefined,
          /* La capture n'est jointe que si elle décrit cette page ; sinon on
             emprunte le chemin du web, que le serveur sait relire. */
          ...(local && captureForResolve ? { capture: captureForResolve } : {}),
          variant: picked,
          refresh: false,
        });
        const read = product.storeId === 'amazon'
          ? await withExactQuoteDeadline(resolve, quoteController.signal) : await resolve();
        if (!alive.current || selectionQuoteRequest.current !== requestNumber) return;
        if (siblingCaptureRead) {
          setActiveUrl(targetUrl);
          setActiveCapture(siblingCaptureRead);
        }
        const totalTnd = read.product.zayroviPricing?.totalTnd ?? null;
        const deltaAvail = stateOf(read.product.availability.state);
        if ((totalTnd != null && Number.isFinite(totalTnd) && totalTnd > 0) || deltaAvail === 'OUT_OF_STOCK') {
          setServerGroups(read.product.variantGroups || []);
          /* Fusionner dans le cache mémoire SANS effacer les autres variantes déjà lues ! */
          const mergedMatrix = upsertVariantMatrixCache({
            matrixKey,
            product: read.product,
            selection: picked,
            capture: (captureForResolve && typeof captureForResolve === 'object')
              ? (captureForResolve as Record<string, unknown>)
              : null,
            quoteToken: read.quoteToken,
            sourceUrl: targetUrl,
          });
          setPageQuote({
            selection: picked,
            unitTnd: deltaAvail === 'OUT_OF_STOCK' ? null : totalTnd,
            quantityTotalsTnd: deltaAvail === 'OUT_OF_STOCK' ? null : (read.product.zayroviPricing?.quantityTotalsTnd ?? null),
            breakdown: read.product.zayroviPricing?.breakdown,
            availability: deltaAvail,
            stock: read.product.availability.quantityHint ?? null,
            sourcePrice: deltaAvail === 'OUT_OF_STOCK' ? null : read.product.price,
            sourceCurrency: read.product.currency,
            quotes: mergedMatrix.variantQuotes,
            details: mergedMatrix.variantDetails,
            quoteToken: read.quoteToken,
          });
          setDiagnostic('');
        } else {
          setDiagnostic(read.priceRejection ? `price:${read.priceRejection}` : 'quote:selection_unavailable');
        }
      })().catch((error: unknown) => {
        if (!alive.current || selectionQuoteRequest.current !== requestNumber) return;
        const code = error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code || 'failed')
          : 'failed';
        setDiagnostic(`quote:${code}`);
      }).finally(() => {
        if (alive.current && selectionQuoteRequest.current === requestNumber) setQuoting(false);
      });
    }, 100);
    return () => {
      clearTimeout(timer);
      if (selectionQuoteRequest.current === requestNumber) selectionQuoteRequest.current += 1;
      quoteController.abort();
    };
  }, [effectiveCapture, effectiveUrl, groups.length, local, matrixKey, pageQuote, product.storeId, quote.availability, quote.missingVariantUrl, quote.unitTnd,
    readVariant, selection, selectionCapture, selectionComplete, sessionId, variantOptions, visible]);

  /**
   * سقف الكمية: اللي تنشرو الصفحة هو السقف — منتوج فيه 5 ما نخلّيوش 20.
   * كي المخزون ما معروفش، ما نخترعوش سقف؛ و«99» برك حدّ الواجهة.
   */
  const maxQuantity = useMemo(() => quantityLimit({ stock: quote.stock }), [quote.stock]);

  /* كي يتبدّل الاختيار وينقص المخزون، الكمية تنزل للسقف — بلا رسالة خطأ. */
  useEffect(() => {
    setQuantity((value) => (value > maxQuantity ? maxQuantity : value));
  }, [maxQuantity]);

  /** ثمن القيمة المنشور على الصفحة (نصّها كما كتبتو) — كي ما فماش دينار. */
  const merchantShown = useMemo(
    () => (local && captureRecord ? displayPriceForSelection(captureRecord, selection) : null),
    [captureRecord, local, selection],
  );
  const merchantPrice = useMemo(
    () => (merchantShown ? splitMerchantPrice(merchantShown.text) : { amount: '', note: '' }),
    [merchantShown],
  );
  // Only the current selection may supply a merchant amount; a "from" price is not exact.
  const exactPageQuote = pageQuote && selectionKeyOf(pageQuote.selection) === selectionKeyOf(selection) ? pageQuote : null;
  const merchantAmount = exactPageQuote?.sourcePrice;
  const merchantCurrency = exactPageQuote?.sourceCurrency;
  const exactMerchantPrice = merchantAmount != null && merchantAmount > 0 && merchantCurrency
    ? `${formatAmount(merchantAmount)} ${merchantCurrency}` : '';
  const observedMerchantPrice = merchantShown?.priceFrom ? '' : merchantPrice.amount;
  const confirmMerchantPrice = missing.length ? '' : exactMerchantPrice || observedMerchantPrice;

  const availabilityLabel = useCallback((state: AvailabilityState): string => {
    if (state === 'AVAILABLE') return t('aywebs.avail.AVAILABLE');
    if (state === 'LOW_STOCK') return t('aywebs.avail.LOW_STOCK');
    if (state === 'OUT_OF_STOCK') return t('aywebs.avail.OUT_OF_STOCK');
    return t('aywebs.availUnknownTitle');
  }, [t]);

  /**
   * حقل واحد لكل مجموعة: القيم كما نشرتها الصفحة، ومع كل قيمة ثمنها بالدينار
   * (من الخادم) وحالتها. القيمة المنشورة «غير متوفرة» ما تتخيّرش (§30).
   */
  const fields = useMemo(() => groups.map((group) => {
    const key = group.attribute.trim().toLowerCase();
    const groupName = group.attribute;
    const groupKey = choiceGroupKey(groupName);
    const label = groupKey ? t(groupKey) : groupName;
    const values: ChoiceOption[] = group.values.map((value) => {
      const published = valueStates[key]?.[value.trim().toLowerCase()];
      /* Le groupe serveur peut porter l'autre nom de la même dimension
         (« size » vs « Taille ») : on compare la DIMENSION, pas la chaîne. */
      const serverQuote = pageQuote?.quotes.find((entry) => sameAttribute(entry.group, groupName)
        && entry.value.trim().toLowerCase() === value.trim().toLowerCase());
      const optionImage = variantOptions.find((option) => Object.entries(option.attributes).some(([attribute, optionValue]) =>
        sameAttribute(attribute, groupName) && optionValue.trim().toLowerCase() === value.trim().toLowerCase()) && (product.storeId !== 'amazon' || Boolean(option.image)))?.image;
      const availability = variantAvailability(groupName, value, selection, variantOptions);
      const unavailable = published?.state === 'OUT_OF_STOCK'
        || serverQuote?.availability === 'OUT_OF_STOCK'
        || availability === 'OUT_OF_STOCK';
      return {
        value,
        image: optionImage || published?.image || undefined,
        price: serverQuote?.totalTnd != null ? tndText(serverQuote.totalTnd) : (published?.price || undefined),
        priceFrom: published?.priceFrom === true || serverQuote?.priceFrom === true,
        unavailable,
        available: published?.state === 'AVAILABLE' || serverQuote?.availability === 'AVAILABLE' || availability === 'AVAILABLE',
        stock: published?.stock ?? null,
      };
    });
    return { key, groupName, label, kind: choiceGroupKind(groupName), values };
  }), [groups, pageQuote, selection, t, valueStates, variantOptions, product.storeId]);

  /**
   * Badges verrouillés du modèle en lecture seule (Modèle #2) : reflètent
   * strictement ce que le client a choisi sur la page marchande (groupes + options
   * uniques capturées comme une couleur unique SHEIN ou « لون : A » sur AliExpress).
   */
  const capturedBadges = useMemo(() => {
    const badges: Array<{
      key: string;
      rawAttr: string;
      label: string;
      value: string;
      swatchImage: string;
      swatchHex: string | null;
      swatchOutline: boolean;
    }> = [];
    for (const field of fields) {
      const chosen = (selection[field.key] ?? '').trim();
      if (!chosen) continue;
      const opt = field.values.find((entry) => entry.value.trim().toLowerCase() === chosen.toLowerCase());
      const isColor = field.kind === 'color';
      badges.push({
        key: field.key,
        rawAttr: field.groupName,
        label: field.label,
        value: chosen,
        swatchImage: isColor && opt?.image ? opt.image : '',
        swatchHex: isColor ? colourForOption(chosen) : null,
        swatchOutline: isColor ? needsOutline(chosen) : false,
      });
    }
    if (selectionCapture) {
      for (const [rawAttr, value] of Object.entries(selection)) {
        if (!value || badges.some(badge => sameAttribute(badge.rawAttr, rawAttr))) continue;
        const gKey = choiceGroupKey(rawAttr);
        const isColor = choiceGroupKind(rawAttr) === 'color';
        badges.push({ key: rawAttr, rawAttr, label: gKey ? t(gKey) : rawAttr, value, swatchImage: '',
          swatchHex: isColor ? colourForOption(value) : null, swatchOutline: isColor && needsOutline(value) });
      }
      return badges;
    }
    if (captureRecord) {
      const sheinRec = typeof captureRecord.shein === 'object' && captureRecord.shein !== null
        ? (captureRecord.shein as Record<string, unknown>)
        : null;
      if (sheinRec) {
        const sheinColor = typeof sheinRec.selectedColor === 'string' ? sheinRec.selectedColor.trim() : '';
        if (
          sheinColor
          && isRealChoiceValue('Couleur', sheinColor)
          && !badges.some((b) => sameAttribute(b.rawAttr, 'Couleur') || b.value.toLowerCase() === sheinColor.toLowerCase())
        ) {
          badges.unshift({
            key: 'shein-single-color',
            rawAttr: 'Couleur',
            label: t('aywebs.choice.color'),
            value: sheinColor,
            swatchImage: '',
            swatchHex: colourForOption(sheinColor),
            swatchOutline: needsOutline(sheinColor),
          });
        }
        const sheinSize = typeof sheinRec.selectedSize === 'string' ? sheinRec.selectedSize.trim() : '';
        if (
          sheinSize
          && isRealChoiceValue('Taille', sheinSize)
          && !badges.some((b) => sameAttribute(b.rawAttr, 'Taille') || b.value.toLowerCase() === sheinSize.toLowerCase())
        ) {
          badges.push({
            key: 'shein-single-size',
            rawAttr: 'Taille',
            label: t('aywebs.choice.size'),
            value: sheinSize,
            swatchImage: '',
            swatchHex: null,
            swatchOutline: false,
          });
        }
      }
      if (Array.isArray(captureRecord.selectedVariantTexts)) {
        for (const rawItem of captureRecord.selectedVariantTexts) {
          const sv = typeof rawItem === 'string' ? rawItem.trim() : '';
          if (!sv) continue;
          const colonIdx = sv.search(/[:：]/);
          if (colonIdx > 0) {
            const rawAttr = sv.slice(0, colonIdx).trim();
            const rawVal = sv.slice(colonIdx + 1).trim();
            if (!rawAttr || !rawVal || !isRealChoiceValue(rawAttr, rawVal)) continue;
            if (badges.some((b) => sameAttribute(b.rawAttr, rawAttr) || b.value.toLowerCase() === rawVal.toLowerCase())) continue;
            const gKey = choiceGroupKey(rawAttr);
            const isColor = choiceGroupKind(rawAttr) === 'color';
            badges.push({
              key: `sv-${rawAttr.toLowerCase()}`,
              rawAttr,
              label: gKey ? t(gKey) : rawAttr,
              value: rawVal,
              swatchImage: '',
              swatchHex: isColor ? colourForOption(rawVal) : null,
              swatchOutline: isColor ? needsOutline(rawVal) : false,
            });
          } else if (
            !groups.length
            && isRealChoiceValue('Option', sv)
            && !badges.some((b) => b.value.toLowerCase() === sv.toLowerCase())
          ) {
            badges.push({
              key: `sv-${sv.toLowerCase()}`,
              rawAttr: 'Option',
              label: t('aywebs.variant'),
              value: sv,
              swatchImage: '',
              swatchHex: colourForOption(sv),
              swatchOutline: needsOutline(sv),
            });
          }
        }
      }
    }
    return badges;
  }, [captureRecord, fields, groups.length, selection, selectionCapture, t]);

  const missingFieldLabels = useMemo(
    () => missing.map((attr) => {
      const gk = choiceGroupKey(attr);
      return gk ? t(gk) : attr;
    }).join(', '),
    [missing, t],
  );

  /** هل القيمة المختارة معلنة «غير متوفرة»؟ — عندها الزرّ معطّل، بسبب مكتوب. */
  const chosenUnavailable = useMemo(() => {
    if (quote.availability === 'OUT_OF_STOCK') return true;
    return Object.entries(selection).some(([name, value]) => {
      const published = valueStates[name.trim().toLowerCase()]?.[String(value).trim().toLowerCase()];
      if (published?.state === 'OUT_OF_STOCK') return true;
      return variantAvailability(name, value, selection, variantOptions) === 'OUT_OF_STOCK';
    });
  }, [quote.availability, selection, valueStates, variantOptions]);

  const blockedCode = useMemo<AyWebsAddBlockCode | ''>(() => {
    if (chosenUnavailable) return 'VARIANT_UNAVAILABLE';
    if (!selectionComplete) return 'VARIANT_REQUIRED';
    return '';
  }, [chosenUnavailable, selectionComplete]);

  const blockedMessage = useCallback((code: AyWebsAddBlockCode): string => {
    switch (code) {
      case 'VARIANT_REQUIRED': return t('aywebs.block.VARIANT_REQUIRED');
      case 'VARIANT_UNKNOWN': return t('aywebs.block.VARIANT_UNKNOWN');
      case 'VARIANT_UNAVAILABLE': return t('aywebs.block.VARIANT_UNAVAILABLE');
      case 'OUT_OF_STOCK': return t('aywebs.block.OUT_OF_STOCK');
      case 'STOCK_UNKNOWN': return t('aywebs.block.STOCK_UNKNOWN');
      case 'PRICE_UNAVAILABLE': return t('aywebs.block.PRICE_UNAVAILABLE');
      default: return '';
    }
  }, [t]);

  /**
   * «Add to Cart» = التحقق النهائي. تسعير تركيبة بلا دفي موثوق قد يصير قبلها
   * من نفس الكابتشر؛ الضغط يثبت الاختيار والتوفّر عند الخادم، وإذا الكابتشر ما
   * تغطيش الاختيار تتقرا صفحة الاختيار مرّة واحدة (كي عندها عنوان). الخادم
   * يسجّل السطر ويثبت الثمن النهائي.
   */
  /**
   * 15/11 (« نحّي الورقة اللي تجي بعد الإضافة ») : une fois le serveur d'accord,
   * la feuille se FERME. L'écran parent confirme (badge du sac + ligne « Ajouté au
   * panier · Voir le panier ») — plus de seconde feuille à refermer.
   */
  const finishAdd = useCallback((item: AyWebsCartItem, cart: AyWebsCart) => {
    onAdded?.(item, cart);
    onClose();
  }, [onAdded, onClose]);

  const exactPriceReady = Boolean(exactPageQuote?.quoteToken && exactPageQuote.unitTnd != null && exactPageQuote.unitTnd > 0);
  const exactPriceBlocked = selectionCapture && (quoting || !exactPriceReady);
  const confirm = useCallback(async () => {
    if (!sessionId || !requestId.current || busy) return;
    if (!selectionComplete || chosenUnavailable || exactPriceBlocked) return;
    setBusy(true);
    setError('');
    try {
      const variant = Object.keys(selection).length ? selection : null;
      /* Le premier jugement porte sur la page que la capture décrit — jamais sur
         une autre URL : sinon la preuve et l'adresse ne parlent pas du même
         article. Les pages des autres valeurs sont lues ensuite, une par une. */
      let target = effectiveUrl;
      let captureToUse: unknown = effectiveCapture;

      /* الورقة اللي تجي من قراءة الخادم (بلا كابتشر) وعندها فاتورة موقّعة على
         التركيبة كاملة: ما نعاودوش نقراو التاجر — الإضافة تستعمل الفاتورة. */
      if (!local && quoteToken && !groups.length) {
        const fast = await addAyWebsCartItem({
          productId: product.productId,
          sourceUrl: product.sourceUrl,
          storeId: product.storeId || undefined,
          variant,
          quantity,
          quoteToken,
          requestId: requestId.current,
        }, { sessionId });
        if (!alive.current) return;
        touchCartReservation();
        finishAdd(fast.item, fast.cart);
        return;
      }

      /* 0. Si le cache de la matrice possède déjà la capture vérifiée de CETTE sélection
         (initiale ou issue d'une lecture delta précédente), on l'utilise directement sans
         rouvrir de WebView masqué. */
      const cachedProof = readOnlySelection ? null : readCachedSelectionProof(matrixKey, selection);
      if (cachedProof) {
        captureToUse = cachedProof.capture;
        if (cachedProof.sourceUrl) target = cachedProof.sourceUrl;
      }

      /* 0 bis. Devis déjà signé pour la sélection exacte affichée (ex. mode confirmation
         WebView m.shein / AliExpress / Temu) : ajout direct en un seul appel sans
         relancer une lecture serveur susceptible d'être bloquée par le marchand. */
      const readyToken = pageQuote
        && pageQuote.quoteToken
        && pageQuote.unitTnd != null
        && pageQuote.availability !== 'UNKNOWN'
        && pageQuote.availability !== 'OUT_OF_STOCK'
        && selectionKeyOf(pageQuote.selection) === selectionKeyOf(selection)
        ? pageQuote.quoteToken
        : '';
      if (readyToken && !missing.length) {
        const direct = await addAyWebsCartItem({
          productId: pageQuote?.productId || product.productId,
          sourceUrl: target,
          storeId: product.storeId || undefined,
          variant,
          quantity,
          capture: captureToUse,
          quoteToken: readyToken,
          requestId: requestId.current,
        }, { sessionId });
        if (!alive.current) return;
        touchCartReservation();
        finishAdd(direct.item, direct.cart);
        return;
      }

      /* 1. الحكم الأوّل: الكابتشر الحالية + هذا الاختيار (بلا قراءة تاجر).
         إذا الكابتشر ترفضت أو النداء فشل، ما نوقفوش هنا: نكمّلو بقراية
         الخادم (كيما الويب) — وهذا هو الفرق اللي كان يخلّي لون يخدم ولون لا. */
      let resolved: Awaited<ReturnType<typeof resolveAyWebsProductWithCapture>> | null = null;
      let failedCode = '';
      try {
        resolved = await resolveAyWebsProductWithCapture(target, {
          sessionId,
          storeId: product.storeId || undefined,
          capture: captureToUse,
          quantity,
          refresh: false,
          variant,
        });
      } catch {
        resolved = null;
        failedCode = 'capture:rejected';
      }

      /* 2. الخادم ما قدرش يثبّت التوفّر لهذا الاختيار ⇒ نقراو صفحات الاختيار،
         وحدة بعد الأخرى (زوز كحدّ أقصى)، وكل مرّة الخادم يعاود يحكم. */
      let reads = 0;
      let seenUrl = target;
      while (reads < 2 && !selectionCapture && local && readVariant && resolved
        && (resolved.product.availability.state === 'UNKNOWN' || resolved.product.zayroviPricing?.totalTnd == null)) {
        const optionsNow = optionsFromVariants(localVariantsFromCapture(
          (captureToUse && typeof captureToUse === 'object' ? captureToUse : {}) as Record<string, unknown>,
        ));
        const nextUrl = variantPageUrlFor({
          sourceUrl: seenUrl, storeId: product.storeId, selection, options: optionsNow,
        });
        if (!nextUrl || nextUrl === seenUrl || reads >= 2) break;
        reads += 1;
        try {
          const fresh = await readVariant(nextUrl);
          if (!fresh) break;
          captureToUse = fresh;
          target = nextUrl;
          seenUrl = nextUrl;
          resolved = await resolveAyWebsProductWithCapture(target, {
            sessionId,
            storeId: product.storeId || undefined,
            capture: fresh,
            quantity,
            refresh: false,
            variant,
          });
        } catch {
          break;
        }
      }

      setDiagnostic([
        failedCode,
        resolved?.capture?.rejection ? `capture:${resolved.capture.rejection}` : '',
        resolved?.priceRejection ? `price:${resolved.priceRejection}` : '',
      ].filter(Boolean).join(' · '));

      /* 2 bis. Relecture de secours en conservant la capture client : évite un échec
         sur les boutiques qui bloquent les lectures serveur sans preuve navigateur. */
      if (!resolved || lacksServerQuote(resolved.product)) {
        try {
          const reread = await resolveAyWebsProductWithCapture(target, {
            sessionId,
            storeId: product.storeId || undefined,
            capture: captureToUse,
            quantity,
            refresh: true,
            variant,
          });
          if (!alive.current) return;
          resolved = resolved
            ? { ...resolved, product: preferServerQuote(resolved.product, reread.product) }
            : reread;
          if (lacksServerQuote(reread.product)) {
            setError(t('aywebs.block.PRICE_UNAVAILABLE'));
            return;
          }
          resolved.quoteToken = reread.quoteToken;
        } catch (caught) {
          if (!alive.current) return;
          if (!resolved) {
            setError(addErrorMessage(caught, locale, t));
            return;
          }
        }
      }

      /* 3. ما نطلبوش من الخادم إضافة يعرف أنّه باش يرفضها: السبب يتكتب للمستعمل. */
      if (missing.length) {
        setError(t('aywebs.block.VARIANT_REQUIRED'));
        return;
      }
      if (resolved.product.availability.state === 'UNKNOWN') {
        setError(t('aywebs.selectionUnverified'));
        return;
      }

      const outcome = await addAyWebsCartItem({
        productId: resolved.product.productId || product.productId,
        sourceUrl: target,
        storeId: product.storeId || undefined,
        variant,
        quantity,
        capture: captureToUse,
        quoteToken: resolved.quoteToken,
        requestId: requestId.current,
      }, { sessionId });
      if (!alive.current) return;
      touchCartReservation();
      finishAdd(outcome.item, outcome.cart);
    } catch (caught) {
      if (!alive.current) return;
      setError(addErrorMessage(caught, locale, t));
    } finally {
      if (alive.current) setBusy(false);
    }
  }, [busy, chosenUnavailable, exactPriceBlocked, effectiveCapture, effectiveUrl, groups.length, local, locale, matrixKey, missing.length, finishAdd, pageQuote, product.productId, readOnlySelection, selectionCapture,
    product.sourceUrl, product.storeId, quantity, quoteToken, readVariant, selection, selectionComplete, sessionId, t]);

  const sourceLine = tndText(quote.unitTnd);
  const resolvedTotalTnd = useMemo(() => resolveQuantityTotalTnd(quote, quantity), [quantity, quote]);
  const totalLine = resolvedTotalTnd != null ? tndText(resolvedTotalTnd) : '';
  const displayedTndLine = quantity > 1 && totalLine ? totalLine : sourceLine;
  const signedSelectionPrice = Boolean(exactPageQuote?.quoteToken && exactPageQuote.unitTnd != null && exactPageQuote.unitTnd === quote.unitTnd
    && !missing.length && (quantity === 1 || (resolvedTotalTnd !== null && exactPageQuote.quantityTotalsTnd?.[quantity - 1] === resolvedTotalTnd)));
  const title = product.title;
  const amazonColorField = product.storeId === 'amazon' ? fields.find((field) => field.kind === 'color') : null;
  const pickedColor = amazonColorField ? selection[amazonColorField.key] : '';
  const capturedColor = amazonColorField && capture && typeof capture === 'object'
    ? defaultSelectionFromCapture(capture as Record<string, unknown>, groups)[amazonColorField.key] : '';
  const canUseOriginalGallery = !pickedColor || pickedColor === capturedColor;
  const exactImage = (product.storeId === 'amazon' ? exactPageQuote?.image : pageQuote?.image) || quote.image;
  const imageUri = readOnlySelection
    ? exactImage || product.images[0] || ''
    : preferredVariantImage(exactImage, fields, selection) || (canUseOriginalGallery ? product.images[0] : '') || '';
  const imageFallbacks = canUseOriginalGallery ? product.images.map(uri => mediaUrl(uri)) : [];

  const discountMeta = useMemo(() => {
    if (!captureRecord) return null;
    const parseNum = (val: unknown): number | null => {
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) return val;
      if (typeof val === 'string') {
        const cleaned = val.replace(/[^0-9.,]/g, '').replace(',', '.');
        const parsed = Number.parseFloat(cleaned);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
      }
      return null;
    };
    const shein = typeof captureRecord.shein === 'object' && captureRecord.shein !== null
      ? (captureRecord.shein as Record<string, unknown>)
      : null;
    const ae = typeof captureRecord.aliexpress === 'object' && captureRecord.aliexpress !== null
      ? (captureRecord.aliexpress as Record<string, unknown>)
      : null;
    const temu = typeof captureRecord.temu === 'object' && captureRecord.temu !== null
      ? (captureRecord.temu as Record<string, unknown>)
      : null;
    const orig = parseNum(shein?.retailPrice)
      ?? parseNum(ae?.originalPrice)
      ?? parseNum(temu?.retailPrice)
      ?? parseNum(captureRecord.compareAtPrice);
    const sale = parseNum(merchantPrice.amount)
      ?? parseNum(shein?.salePrice)
      ?? parseNum(ae?.salePrice)
      ?? parseNum(temu?.salePrice);
    // Mêmes garde-fous que partout (`saleSummary`) : jamais de remise inventée.
    const summary = saleSummary(sale, orig);
    if (!summary.discounted || summary.percent == null || orig == null || sale == null) return null;
    const ratio = orig / sale;
    return { pct: summary.percent, ratio, origMerchant: moneyText(orig, product.currency) };
  }, [captureRecord, merchantPrice.amount, product.currency]);

  const regularBaseTnd = resolvedTotalTnd != null && quantity > 1 ? resolvedTotalTnd : quote.unitTnd;
  const regularUnitTnd = discountMeta && regularBaseTnd != null
    ? tndText(Math.round(regularBaseTnd * discountMeta.ratio * 100) / 100)
    : '';

  const activeSelectionKey = selectionKeyOf(selection);
  useEffect(() => () => {
    retryController.current?.abort();
    retryController.current = null;
  }, [activeSelectionKey, visible]);

  const retryPrice = () => {
    if (!sessionId || quoting || busy || missing.length) return;
    const siblingUrl = quote.missingVariantUrl || variantPageUrlFor({
      sourceUrl: effectiveUrl, storeId: product.storeId, selection, options: variantOptions,
    });
    const retryUrl = siblingUrl || effectiveUrl;
    const ctl = new AbortController();
    retryController.current?.abort();
    retryController.current = ctl;
    const picked = { ...selection };
    if (product.storeId === 'amazon' && local && readVariant) {
      setQuoting(true);
      // A retry must be able to recover from a partially rendered Amazon page,
      // not just resubmit the same rejected payload.
      void (async () => {
        let fresh: unknown;
        try { fresh = await withExactQuoteDeadline(() => readVariant(retryUrl), ctl.signal); }
        catch { /* Resolve using the available evidence. */ }
        if (ctl.signal.aborted || !alive.current) return;
        await loadQuote(fresh || (retryUrl === effectiveUrl ? effectiveCapture : undefined), picked, ctl.signal, retryUrl, true);
      })();
      return;
    }
    void loadQuote(retryUrl === effectiveUrl ? effectiveCapture : undefined, picked, ctl.signal, retryUrl, true);
  };
  const soldOut = quote.availability === 'OUT_OF_STOCK' || chosenUnavailable;
  const priceTicketAmount = soldOut || (quantity > 1 && !totalLine) ? '' : displayedTndLine;
  const priceParts = quantity === 1 && signedSelectionPrice && !soldOut ? exactPageQuote?.breakdown : null;
  const priceRows = priceParts ? ([
    ['aywebs.v6.merchant', priceParts.convertedSourcePrice, theme.colors.ink],
    ['aywebs.v6.shipping', priceParts.shipping, theme.status.success.fg],
    ['aywebs.v6.customs', priceParts.customs, theme.status.info.fg],
    ['aywebs.v6.service', priceParts.serviceFee, theme.colors.muted],
    ['aywebs.v6.other', priceParts.other, theme.colors.line],
  ] as const).filter((entry) => typeof entry[1] === 'number' && Number.isFinite(entry[1])) : [];
  const canEditQty = !busy && !soldOut;
  const changeQty = (step: number) => {
    if (!canEditQty) return;
    quantityTouched.current = true;
    setQuantity((value) => Math.min(maxQuantity, Math.max(1, value + step)));
  };

  const closeButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('sheet.close')}
      onPress={onClose}
      style={[styles.close, !readOnlySelection && { backgroundColor: theme.colors.shimmer }]}
    >
      <Ionicons name="close-outline" size={theme.iconSize.md} color={theme.colors.ink} />
    </Pressable>
  );

  const row = rowDirectionFor(theme.isRTL);
  const priceBlock = (
    <View style={styles.priceStack}>
      {displayedTndLine ? (
        <>
          <AppText variant="captionStrong" testID="aywebs-sheet-price-provenance">
            {signedSelectionPrice ? t('aywebs.priceVerifiedTnd') : t('aywebs.priceEstimateTnd')}
          </AppText>
          <SalePrice
            testID="aywebs-sheet-price"
            price={displayedTndLine}
            percent={discountMeta?.pct ?? null}
            original={regularUnitTnd || undefined}
            originalPrefix={t('cart.originally')}
          />
        </>
      ) : quoting ? (
        <View style={[styles.pendingRow, { flexDirection: row }]}>
          {/* v10.8 (أمر المالك): فراغ رسمي بعرض السوم لين يطلع — لا دائرة. */}
          <Skeleton width={64} height={14} radius={7} testID="aywebs-sheet-price-pending" />
          <AppText variant="caption" color={theme.colors.muted}>{t('aywebs.pricePending')}</AppText>
        </View>
      ) : (
        <AppText variant="caption" color={theme.colors.muted}>{t(selectionCapture ? 'aywebs.block.PRICE_UNAVAILABLE' : 'aywebs.priceAtAddShort')}</AppText>
      )}
      {displayedTndLine ? (
        <AppText variant="caption" color={theme.colors.muted}>{t('aywebs.customsShippingIncluded')}</AppText>
      ) : null}
    </View>
  );
  const priceTicket = (
    <View testID="aywebs-sheet-price-ticket" accessibilityLiveRegion="polite"
      style={[styles.ticket, { backgroundColor: theme.colors.shimmer, borderColor: theme.colors.line }]}>
      {soldOut ? (
        <AppText variant="bodyStrong" color={theme.status.danger.fg}>{availabilityLabel('OUT_OF_STOCK')}</AppText>
      ) : quoting && !priceTicketAmount ? (
        <View style={[styles.pendingRow, { flexDirection: row }]}>
          <Skeleton width={64} height={14} radius={7} testID="aywebs-sheet-price-pending" />
          <AppText variant="body" color={theme.colors.muted}>{t('aywebs.pricePending')}</AppText>
        </View>
      ) : priceTicketAmount ? (
        <>
          <View style={[styles.ticketHeading, { flexDirection: row }]}>
            <AppText variant="caption" color={theme.colors.muted}>{t('aywebs.v6.total')}</AppText>
            <AppText variant="captionStrong" testID="aywebs-sheet-price-provenance">
              {signedSelectionPrice ? t('aywebs.priceVerifiedTnd') : t('aywebs.priceEstimateTnd')}
            </AppText>
          </View>
          <AppText variant="h1" testID="aywebs-sheet-price">{priceTicketAmount}</AppText>
          {priceRows.some(([, amount]) => Number(amount) > 0) ? (
            <View accessible={false} style={[styles.priceBar, { flexDirection: row }]}>
              {priceRows.filter(([, amount]) => Number(amount) > 0).map(([key, amount, color]) => (
                <View key={key} style={{ flex: Number(amount), backgroundColor: color }} />
              ))}
            </View>
          ) : null}
          <AppText variant="caption" color={theme.colors.muted}>{t('aywebs.customsShippingIncluded')}</AppText>
          {priceRows.length ? (
            <>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: priceDetailsOpen }}
                onPress={() => setPriceDetailsOpen((open) => !open)} testID="aywebs-sheet-price-details-toggle"
                style={[styles.detailsToggle, { flexDirection: row }]}>
                <AppText variant="label">{t('aywebs.v6.details')}</AppText>
                <Ionicons name={priceDetailsOpen ? 'chevron-up' : 'chevron-down'} size={theme.iconSize.sm} color={theme.colors.ink} />
              </Pressable>
              {priceDetailsOpen ? <View testID="aywebs-sheet-price-details" style={styles.detailList}>
                {priceRows.map(([key, amount, color]) => (
                  <View key={key} style={[styles.detailRow, { flexDirection: row }]}>
                    <View accessible={false} style={[styles.detailDot, { backgroundColor: color }]} />
                    <AppText variant="caption" style={styles.detailLabel}>{t(key)}</AppText>
                    <AppText variant="captionStrong">{formatMoney(Number(amount))}</AppText>
                  </View>
                ))}
              </View> : null}
            </>
          ) : null}
        </>
      ) : (
        <>
          <AppText variant="bodyStrong">{t(missing.length ? 'aywebs.block.VARIANT_REQUIRED' : 'aywebs.v6.priceUnavailable')}</AppText>
          {!missing.length && sessionId ? <Button label={t('common.retry')} tone="quiet" onPress={retryPrice}
            disabled={busy} testID="aywebs-sheet-retry-price" /> : null}
        </>
      )}
    </View>
  );
  return (
    <AppSheet
      open={visible}
      onDismiss={onClose}
      presentation="bottom"
      heightRatio={readOnlySelection ? undefined : 0.9}
      footer={(
        <View style={styles.purchaseFooter} testID="aywebs-sheet-purchase-footer">
          {readOnlySelection && confirmMerchantPrice ? (
            <AppText variant="caption" color={theme.colors.muted} testID="aywebs-confirm-merchant-price">
              {t('aywebs.merchantPriceLine', { price: confirmMerchantPrice })}
            </AppText>
          ) : null}
          {readOnlySelection ? priceBlock : null}
          <View style={[styles.footerActions, { flexDirection: row }]}>
            {!readOnlySelection ? (
              <View style={[styles.stepper, { borderColor: theme.colors.line, flexDirection: row }]}>
                <Pressable accessibilityRole="button" accessibilityLabel={t('aywebs.v6.decrease')}
                  accessibilityState={{ disabled: !canEditQty || quantity <= 1 }} disabled={!canEditQty || quantity <= 1}
                  style={styles.stepButton} onPress={() => changeQty(-1)} testID="aywebs-quantity-minus">
                  <Ionicons name="remove-outline" size={theme.iconSize.sm} color={quantity <= 1 ? theme.colors.muted : theme.colors.ink} />
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`${t('aywebs.quantity')} : ${quantity}`}
                  accessibilityState={{ expanded: quantityOpen, disabled: !canEditQty }} disabled={!canEditQty}
                  style={styles.stepButton} onPress={() => setQuantityOpen(true)} testID="aywebs-quantity-control">
                  <AppText variant="label">{String(quantity)}</AppText>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={t('aywebs.v6.increase')}
                  accessibilityState={{ disabled: !canEditQty || quantity >= maxQuantity }} disabled={!canEditQty || quantity >= maxQuantity}
                  style={styles.stepButton} onPress={() => changeQty(1)} testID="aywebs-quantity-plus">
                  <Ionicons name="add-outline" size={theme.iconSize.sm} color={quantity >= maxQuantity ? theme.colors.muted : theme.colors.ink} />
                </Pressable>
              </View>
            ) : null}
            <View style={styles.footerCta}>
              <Button
                label={busy ? t('aywebs.adding') : (readOnlySelection ? t('aywebs.confirmAddCta')
                  : (soldOut ? availabilityLabel('OUT_OF_STOCK') : (quoting && !priceTicketAmount ? t('aywebs.pricePending') :
                    [t('aywebs.addToCart'), priceTicketAmount].filter(Boolean).join(' · '))))}
                tone="commerce"
                onPress={confirm}
                busy={busy}
                disabled={Boolean(blockedCode) || !sessionId || exactPriceBlocked || (!readOnlySelection && soldOut)}
                block
                style={styles.addButton}
                testID="aywebs-sheet-add"
              />
            </View>
          </View>
        </View>
      )}
      header={(
        <View
          accessibilityLabel={readOnlySelection ? t('aywebs.confirmTitle') : t('aywebs.pickTitle')}
          style={[styles.header, readOnlySelection && styles.captureHeader, { flexDirection: row }]}
        >
          <View style={readOnlySelection ? styles.captureHeaderTitle : [styles.headerStart, { flexDirection: row }]}>
            {readOnlySelection ? (
              <AppText variant="h3" accessibilityRole="header">{t('aywebs.confirmTitle')}</AppText>
            ) : (
              <>
              <AppImage
                localSource={theme.mode === 'dark'
                  ? require('../../../assets/aywebs/aywebs-wordmark-white.png')
                  : require('../../../assets/aywebs/aywebs-wordmark-violet.png')}
                contentFit="contain"
                tintColor={AYWEBS_WORDMARK_TINT[theme.mode]}
                decorative
                background={null}
                style={styles.headerWordmark}
                testID="aywebs-sheet-wordmark"
              />
                {product.storeName || product.sourceDomain ? (
                  <AppText variant="caption" color={theme.colors.muted} numberOfLines={1} style={styles.storeName}>
                    {product.storeName || product.sourceDomain}
                  </AppText>
                ) : null}
              </>
            )}
          </View>
          <View style={styles.headerSide}>{closeButton}</View>
        </View>
      )}
    >
      {readOnlySelection ? (
        <View testID="aywebs-sheet-capture-card" style={styles.captureCard}>
          {imageUri ? (
            // Padding keeps every edge of the image inside the rounded frame.
            <View testID="aywebs-sheet-photo-frame" style={[styles.capturePhotoFrame, { height: photoHeight, backgroundColor: theme.colors.shimmer }]}>
              <AppImage
                uri={mediaUrl(imageUri)}
                fallbackUris={imageFallbacks}
                highRes
                style={styles.capturePhoto}
                background={null}
                contentFit="contain"
                contentPosition="center"
                accessibilityLabel={title}
                testID="aywebs-sheet-product-image"
              />
            </View>
          ) : null}
          <AppText variant="h3" color={theme.colors.ink} testID="aywebs-sheet-captured-title">{title}</AppText>
        </View>
      ) : (
        <View testID="aywebs-sheet-product-band" style={styles.productBand}>
          <View
            testID="aywebs-sheet-product-card"
            style={[styles.productCard, { backgroundColor: theme.colors.surface, flexDirection: row }]}
          >
            {imageUri ? (
              <AppImage
                uri={mediaUrl(imageUri)}
                fallbackUris={imageFallbacks}
                style={styles.productThumb}
                background={theme.colors.skeleton}
                contentFit="contain"
                accessibilityLabel={title}
                testID="aywebs-sheet-product-image"
              />
            ) : (
              <View style={[styles.productThumb, styles.productThumbEmpty, { backgroundColor: theme.colors.skeleton }]}>
                <Ionicons name="image-outline" size={theme.iconSize.lg} color={theme.colors.muted} />
              </View>
            )}
            <View style={styles.productText}>
              {product.brand ? <AppText variant="captionStrong" color={theme.colors.muted} numberOfLines={1}>{product.brand}</AppText> : null}
              <AppText variant="h3" color={theme.colors.ink} numberOfLines={3}>{title}</AppText>
            </View>
          </View>
        </View>
      )}

      {!readOnlySelection ? priceTicket : null}

        <View testID="aywebs-sheet-options" style={[styles.optionsSection, readOnlySelection && styles.captureOptions]}>
          {readOnlySelection ? (
            <View testID="aywebs-captured-selection-box" style={styles.capturedCleanStack}>
              {capturedBadges.map((badge, index) => (
                <View
                  key={badge.key}
                  testID={`aywebs-captured-pill-${index}`}
                  style={[styles.capturedAttributeRow, { flexDirection: rowDirectionFor(theme.isRTL) }]}
                >
                  {badge.swatchImage ? (
                    <AppImage
                      uri={mediaUrl(badge.swatchImage)}
                      style={styles.capturedSwatch}
                      contentFit="cover"
                      decorative
                    />
                  ) : badge.swatchHex ? (
                    <View
                      style={[
                        styles.capturedSwatch,
                        {
                          backgroundColor: badge.swatchHex,
                          borderWidth: badge.swatchOutline ? 1 : 0,
                          borderColor: theme.colors.lineControl,
                        },
                      ]}
                    />
                  ) : null}
                  <AppText variant="caption" color={theme.colors.ink}>
                    {`${badge.label} : ${badge.value}`}
                  </AppText>
                </View>
              ))}

              {quote.availability === 'UNKNOWN' && !quoting ? (
                <AppText variant="caption" color={theme.colors.muted} testID="aywebs-confirm-availability-unconfirmed">
                  {t('aywebs.availUnconfirmed')}
                </AppText>
              ) : null}

              {missing.length > 0 ? (
                <View style={styles.missingNotice}>
                  <AppText variant="captionStrong" color={theme.status.danger.fg}>
                    {t('aywebs.capturedMissingHeading')}
                  </AppText>
                  <AppText variant="caption" color={theme.status.danger.fg}>
                    {t('aywebs.capturedMissingBody', { fields: missingFieldLabels })}
                  </AppText>
                </View>
              ) : null}

            </View>
          ) : (
            fields.map((field) => field.kind === 'color' ? (
              <VariantOptionChips
                key={field.key}
                kind="color"
                photoCards={product.storeId === 'amazon'}
                label={field.label}
                value={selection[field.key] ?? ''}
                options={field.values}
                onSelect={(value) => {
                  setSelection((current) => ({ ...current, [field.key]: value }));
                  setError('');
                }}
              />
            ) : (
              <ChoiceField
                key={field.key}
                label={field.label}
                value={selection[field.key] ?? ''}
                open={openGroup === field.key}
                options={field.values}
                placeholder={t('aywebs.choose')}
                onToggle={() => setOpenGroup((current) => (current === field.key ? null : field.key))}
                onSelect={(value) => {
                  setSelection((current) => ({ ...current, [field.key]: value }));
                  setOpenGroup(null);
                  setError('');
                }}
                testID={`aywebs-choice-${field.key}`}
              />
            ))
          )}

          {!readOnlySelection && groups.length === 0 && !quoting && priceTicketAmount ? (
            <View style={[styles.noChoices, { flexDirection: row, backgroundColor: theme.colors.shimmer }]}>
              <Ionicons name="information-circle-outline" size={theme.iconSize.sm} color={theme.colors.muted} />
              <AppText variant="caption" color={theme.colors.muted} style={styles.detailLabel}>{t('aywebs.v6.noChoices')}</AppText>
            </View>
          ) : null}
          {readOnlySelection ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('aywebs.quantity')} : ${quantity}`}
            accessibilityState={{ expanded: quantityOpen, disabled: busy }}
            disabled={busy}
            onPress={() => setQuantityOpen(true)}
            testID="aywebs-quantity-control"
            style={[styles.quantityControl, { borderColor: theme.colors.line, flexDirection: rowDirectionFor(theme.isRTL) }]}
          >
            <AppText variant="body">{`${t('aywebs.quantity')} : ${quantity}`}</AppText>
            <Ionicons name="chevron-down" size={theme.iconSize.md} color={theme.colors.ink} />
          </Pressable>
          ) : null}
          {quantityOpen ? <Modal visible transparent animationType="fade" onRequestClose={() => setQuantityOpen(false)} statusBarTranslucent>
            <View style={styles.quantityOverlay} accessibilityViewIsModal>
              <Pressable style={styles.quantityBackdrop} onPress={() => setQuantityOpen(false)} accessibilityLabel={t('sheet.close')} />
              <View style={[styles.quantityDialog, { backgroundColor: theme.colors.surface }]}>
                <View style={[styles.quantityHeader, { flexDirection: rowDirectionFor(theme.isRTL) }]}>
                  <AppText variant="label" >{`${t('aywebs.quantity')} :`}</AppText>
                  <Pressable accessibilityRole="button" accessibilityLabel={t('sheet.close')} onPress={() => setQuantityOpen(false)} hitSlop={8}>
                    <Ionicons name="close" size={theme.iconSize.md} color={theme.colors.ink} />
                  </Pressable>
                </View>
                <ScrollView keyboardShouldPersistTaps="handled" testID="aywebs-quantity-list">
                  {Array.from({ length: maxQuantity }, (_, index) => index + 1).map((value) => (
                    <Pressable key={value} accessibilityRole="radio" accessibilityState={{ selected: value === quantity }}
                      onPress={() => { quantityTouched.current = true; setQuantity(Math.min(value, maxQuantity)); setQuantityOpen(false); }}
                      testID={`aywebs-quantity-${value}`}
                      style={[styles.quantityOption, { borderTopColor: theme.colors.line, backgroundColor: value === quantity ? theme.colors.accentSoft : theme.colors.surface }]}>
                      <AppText variant="body" color={value === quantity ? theme.colors.onAccentSoft : theme.colors.ink}>{String(value)}</AppText>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
              <Pressable style={styles.quantityBackdrop} onPress={() => setQuantityOpen(false)} accessibilityLabel={t('sheet.close')} />
            </View>
          </Modal> : null}

          {quote.availability === 'OUT_OF_STOCK' || quote.stock != null ? (
            <AppText
              variant="caption"
              color={quote.availability === 'OUT_OF_STOCK' ? theme.status.danger.fg : theme.colors.muted}
            >
              {`${availabilityLabel(quote.availability)}${quote.stock != null ? ` · ${t('aywebs.stockLeft', { count: quote.stock })}` : ''}`}
            </AppText>
          ) : !readOnlySelection && quote.availability === 'UNKNOWN' ? (
            <AppText variant="caption" color={theme.colors.muted}>
              {t('aywebs.availUnknown')}
            </AppText>
          ) : null}

          {blockedCode && (!readOnlySelection || blockedCode !== 'VARIANT_REQUIRED') ? (
            <AppText variant="caption" color={theme.status.danger.fg}>
              {blockedMessage(blockedCode)}
            </AppText>
          ) : null}
          {error ? (
            <AppText variant="caption" color={theme.status.danger.fg} accessibilityRole="alert">{error}</AppText>
          ) : null}
        </View>
    </AppSheet>
  );
}

const stateOf = (value: string | undefined): AvailabilityState => {
  if (value === 'AVAILABLE' || value === 'LOW_STOCK' || value === 'OUT_OF_STOCK') return value;
  return 'UNKNOWN';
};

/** Disponibilité d'une valeur dans la table des combinaisons du serveur (si elle existe). */
function variantAvailability(
  attribute: string,
  value: string,
  selection: Record<string, string>,
  options: AyWebsVariantOption[],
): string | null {
  if (!options.length) return null;
  const key = attribute.trim().toLowerCase();
  const wanted = Object.entries(selection)
    .filter(([name]) => !sameAttribute(name, attribute))
    .reduce<Record<string, string>>((acc, [name, chosen]) => ({ ...acc, [name]: chosen }), {});
  const probeEntries = Object.entries({ ...wanted, [key]: value });
  const exact = options.find((option) => {
    const optEntries = Object.entries(option.attributes);
    return optEntries.length === probeEntries.length
      && probeEntries.every(([pName, pVal]) =>
        optEntries.some(([oName, oVal]) =>
          sameAttribute(oName, pName)
          && String(oVal).trim().toLowerCase() === String(pVal).trim().toLowerCase(),
        ),
      );
  });
  return exact ? exact.availability : null;
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 4 },
  captureHeader: { paddingHorizontal: RHYTHM.group },
  captureHeaderTitle: { flex: 1, minWidth: 0 },
  headerSide: { width: 44, alignItems: 'flex-end' },
  headerStart: { flex: 1, minWidth: 0, gap: 10, alignItems: 'center' },
  storeName: { flexShrink: 1 },
  headerWordmark: { width: 69, height: 24 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  captureCard: { gap: 10 },
  capturePhotoFrame: { borderRadius: RADIUS.md, paddingHorizontal: 8, paddingVertical: 6 },
  capturePhoto: { flex: 1, width: '100%' },
  captureOptions: { paddingTop: 0 },
  priceStack: { gap: 4 },
  purchaseFooter: { gap: 8 },
  productBand: { paddingBottom: 16 },
  productCard: { gap: 12, alignItems: 'flex-start' },
  productThumb: { width: 92, height: 92, borderRadius: RADIUS.md },
  ticket: { marginHorizontal: -RHYTHM.group, paddingHorizontal: RHYTHM.group, paddingVertical: 16, gap: 8, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  ticketHeading: { justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  priceBar: { height: 6, gap: 2, borderRadius: 3, overflow: 'hidden' },
  detailsToggle: { minHeight: 40, gap: 8, alignItems: 'center', alignSelf: 'flex-start' },
  detailList: { gap: 8 },
  detailRow: { alignItems: 'center', gap: 8 },
  detailDot: { width: 8, height: 8, borderRadius: RADIUS.xs },
  detailLabel: { flex: 1 },
  noChoices: { padding: 12, gap: 8, alignItems: 'center', borderRadius: RADIUS.md },
  footerActions: { alignItems: 'center', gap: 8 },
  footerCta: { flex: 1, minWidth: 0 },
  stepper: { borderWidth: 1, borderRadius: RADIUS.md, overflow: 'hidden' },
  stepButton: { minWidth: 34, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  productThumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  productText: { flex: 1, gap: 6 },
  pendingRow: { alignItems: 'center', gap: 8 },
  optionsSection: { paddingTop: 16, gap: 12 },
  capturedCleanStack: { gap: 6 },
  capturedAttributeRow: { alignItems: 'center', gap: 8 },
  capturedSwatch: { width: 16, height: 16, borderRadius: RADIUS.full },
  missingNotice: { gap: 2 },
  quantityControl: { minHeight: 48, borderWidth: 1, borderRadius: RADIUS.xs, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'space-between' },
  quantityOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: veil(0.35) },
  quantityBackdrop: { flex: 1, alignSelf: 'stretch' },
  quantityDialog: { width: '72%', maxWidth: 360, maxHeight: '70%', borderRadius: RADIUS.xs, overflow: 'hidden' },
  quantityHeader: { minHeight: 56, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'space-between' },
  quantityOption: { minHeight: 48, borderTopWidth: StyleSheet.hairlineWidth, justifyContent: 'center', paddingHorizontal: 20 },
  // Pilule d'achat jaune 48 dp, pleine largeur — le seul bouton principal de la feuille.
  addButton: { minHeight: 48, borderRadius: RADIUS.full },
});

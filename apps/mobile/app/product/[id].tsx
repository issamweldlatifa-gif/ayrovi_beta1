import { publicShareUrl } from '@/features/links/shareLinks';
/**
 * صفحة المنتوج — **الفيش الكاملة** (إعادة بناء 25/10/2026، الموكاب
 * `docs/design/cardproduit/mockup-complet-25-10.png`).
 *
 * القاعدة الذهبية ما تبدّلتش: **كل رقم يبان هو رقم الخادم**. التطبيق ما يجمّعش
 * أتعاب، ولا يحوّل عملة، ولا «يقدّر» سعراً.
 *
 * ── شنوّة في الشاشة (بالترتيب، كيما الموكاب) ────────────────────────────────
 *  1. الصورة + النقاط (ضغطة ⇒ فولسكرين)؛
 *  2. الاسم مسطّر على قد الكلمة + الثمن في الاتجاه الآخر + الوصف (سطرين)؛
 *  3. خطّ رقيق، ثمّ سطر **Taille** (بسهم يفتح ورقة المقاسات)؛
 *  4. شريط رمادي سميك، ثمّ **Couleur** + صور الألوان؛
 *  5. أقسام من الـCRM (Caractéristiques · Matière · Taille & coupe…) — قسم بلا
 *     محتوى ما يظهرش؛
 *  6. **Livraison rapide** (التاريخ محسوب من مدّة التوصيل في الـCRM) و
 *     **Retours gratuits** (عدد الأيام من الـCRM) و**Partager**؛
 *  7. بارّة ثابتة: الثمن على اليسار والزرّ **أسود** على اليمين.
 *
 * ── شنوّة ما فماش (قرار المالك) ────────────────────────────────────────────
 *  • **ما فماش «Prix conseillé»**، ما فماش ثمن مشطوب، ما فماش نسبة تخفيض؛
 *  • ما فماش عدّاد حملة في البارّة.
 *
 * والصدق في الزرّ: ما يخدمش كي يكون السعر غايب، ولا المنتوج نافد، ولا الاختيار
 * ناقص — الخادم يرفض الثلاثة، فما نعرضوش زرّ يعرف مسبقاً أنه بش يفشل.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, type ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { productTileArrivalPhoto } from '@/design/productTile';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { EmptyBlock, ErrorBlock } from '@/design/states';
import { ProductSkeleton } from '@/features/product/ProductSkeleton';
import { SubScreen } from '@/design/subScreen';
import { goBack } from '@/design/navigation';
import { useTheme } from '@/design/theme';
import { FadeIn, useAfterPush } from '@/design/motion';
import { AppText } from '@/design/ui';
import { useI18n } from '@/i18n';
import { addCatalogToCart, fetchZayroviCart } from '@/api/cart';
import { isApiError } from '@/api/errors';
import { fetchCommercePolicy } from '@/api/checkout';
import { fetchCatalogProduct, fetchCatalogProducts, normalizeStockStatus } from '@/api/catalog';
import { touchCartReservation, useCartReservation } from '@/features/shopping/cartReservation';
import { variantChoiceState } from '@/features/shopping/variantChoice';
import {
  BuyBar,
  CartReservedSheet,
  ChoiceRow,
  ColorStrip,
  FicheGalleryPager,
  FicheHeader,
  FicheLink,
  FichePhotoChrome,
  FichePhotoLayer,
  FicheIdentity,
  GalleryViewer,
  GrayBand,
  Hairline,
  InfoRow,
  MakerSheet,
  SectionRow,
  SheetEdgeShadow,
  SizeSheet,
  SpecGrid,
} from '@/features/product/ProductFiche';
import {
  FICHE,
  colorTiles,
  deliveryWindow,
  galleryItems,
  hasSizeChoice,
  ficheProductKind,
  pickLabel,
  sectionIcon,
  sectionTitleKey,
  showsSizeGuide,
  singleDimensionValue,
  singleSize,
  sizeChoices,
  sizeRows,
  specGroups,
  type ColorTile,
  type SpecRow,
} from '@/features/product/fiche';
import { useSessionId } from '@/session/session';
import { formatMoney } from '@/format/money';

/**
 * Une fiche produit qui lève ne doit JAMAIS fermer l'application : expo-router
 * affiche ce repli à la place de l'écran, et l'utilisateur peut revenir.
 */
export { RouteErrorBoundary as ErrorBoundary } from '@/design/AppErrorBoundary';

export default function ProductScreen() {
  const theme = useTheme();
  const { t, locale } = useI18n();
  const insets = useSafeAreaInsets();
  const { id, photo: photoParam, add: addParam } = useLocalSearchParams<{ id: string; photo?: string; add?: string }>();
  /**
   * Photo d'arrivée (13/11/2026) : la carte de la grille passe la photo que le
   * client regardait (`?photo=2`) ; la fiche s'ouvre dessus au lieu de revenir à
   * la première. Valeur absente, illisible ou négative ⇒ la première photo ; un
   * index trop grand est ramené à la dernière par `FichePhoto`.
   */
  const startPhoto = productTileArrivalPhoto(photoParam);
  const sessionId = useSessionId();
  const queryClient = useQueryClient();

  /**
   * المقاس واللون اللي اختارهم المستعمل — يتبعثوا مع السلّة
   * (`requestedSize` / `requestedColor`). وينتبدّلو كي يتبدّل المنتوج.
   */
  const [buyBarHeight, setBuyBarHeight] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  /** الصورة المعروضة: تتبدّل كي يختار couleur عندها صورة (ميديا المتغيّر). */
  const [photo, setPhoto] = useState(startPhoto);
  const [viewer, setViewer] = useState<number | null>(null);
  const [sizeSheet, setSizeSheet] = useState(false);
  const [makerSheet, setMakerSheet] = useState(false);
  const [pendingAddOnSize, setPendingAddOnSize] = useState(false);
  const [reservedSheetOpen, setReservedSheetOpen] = useState(false);
  const [justAddedAt, setJustAddedAt] = useState(0);
  const [addedUnits, setAddedUnits] = useState<number | null>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const { width: screenWidth } = useWindowDimensions();
  /** Décalage horizontal de la galerie : la fenêtre de la feuille le pilote, la photo fixe le suit. */
  const galleryX = useRef(new Animated.Value(startPhoto * screenWidth)).current;
  const pagerRef = useRef<ScrollView>(null);
  /** Le bas de la fiche (couleurs, sections, livraison) attend la fin du glissement d'arrivée. */
  const settled = useAfterPush();

  useEffect(() => {
    setSize('');
    setColor('');
    setPhoto(startPhoto);
    // Même écran, autre produit : la galerie revient aussi sur la photo d'arrivée (contentOffset ne vaut qu'au montage).
    pagerRef.current?.scrollTo({ x: startPhoto * screenWidth, animated: false });
    setPendingAddOnSize(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la photo d'arrivée ne s'applique qu'à l'ouverture du produit
  }, [id]);

  useEffect(() => {
    if (!justAddedAt) return undefined;
    const timer = setTimeout(() => setJustAddedAt(0), 2400);
    return () => clearTimeout(timer);
  }, [justAddedAt]);

  const cartSummary = useQuery({
    queryKey: ['cart', 'zayrovi', sessionId],
    enabled: Boolean(sessionId) && typeof fetchZayroviCart === 'function',
    queryFn: ({ signal }) => fetchZayroviCart({ sessionId, signal }),
    staleTime: 15_000,
    retry: false,
  });

  const liveCartUnits = cartSummary.data ? cartSummary.data.units : (addedUnits ?? 0);
  const effectiveCartUnits = addedUnits != null ? Math.max(addedUnits, liveCartUnits) : liveCartUnits;
  const hasCartItems = effectiveCartUnits > 0;

  useEffect(() => {
    if (hasCartItems) {
      touchCartReservation();
    }
  }, [hasCartItems]);

  const reservation = useCartReservation(effectiveCartUnits);

  const products = useQuery({
    queryKey: ['catalog', 'products', 'all'],
    queryFn: ({ signal }) => fetchCatalogProducts({ signal, limit: 50 }),
    staleTime: 120_000,
  });

  // La fiche se lit par identifiant : un produit lié à un contenu peut ne pas être
  // dans les 50 premiers de la liste. La liste reste en secours.
  const byId = useQuery({
    queryKey: ['catalog', 'product', id],
    queryFn: ({ signal }) => fetchCatalogProduct(String(id), { signal }),
    enabled: Boolean(id),
    staleTime: 120_000,
    retry: false,
  });

  /**
   * Conditions commerciales (délai de livraison, fenêtre de retour) : elles
   * viennent du CRM, jamais d'un nombre écrit dans l'écran.
   */
  const policy = useQuery({
    queryKey: ['commerce', 'policy'],
    queryFn: ({ signal }) => fetchCommercePolicy({ signal }),
    staleTime: 300_000,
    retry: false,
  });

  const product = byId.data ?? (products.data ?? []).find((entry) => entry.id === id) ?? null;

  /**
   * ⚠️ RÈGLE DES HOOKS — TOUS LES HOOKS AVANT LE PREMIER `return`.
   *
   * `Partager` utilisait `useCallback` APRÈS les retours « chargement / erreur /
   * vide ». Au premier rendu (pas encore de produit) le composant appelait 40
   * hooks, au rendu suivant 41 : React lève « Rendered more hooks than during
   * the previous render » et, en production, FERME l'application. C'est le
   * plantage constaté en ouvrant une carte produit. Le partage ne dépend donc
   * plus que de valeurs sûres, calculées ici.
   */
  const shareName = product?.name ?? '';
  const sharePrice = product && product.finalPrice > 0 ? `${formatMoney(product.finalPrice)}` : '';
  const shareUrl = publicShareUrl('p', product?.id, locale);
  const share = useCallback(() => {
    if (!shareName) return;
    const message = shareUrl ? `${shareName}\n${shareUrl}` : sharePrice ? `${shareName} — ${sharePrice}` : shareName;
    Share.share({ message }).catch(() => null);
  }, [shareName, sharePrice, shareUrl]);

  /**
   * « زيد للسلّة » — `/api/cart/catalog` يستعمل `final_price` المنشور ⇒ سعر واحد.
   */
  const adding = useRef(false);
  const addToCart = useMutation({
    mutationFn: (selection: { size: string; color: string }) => addCatalogToCart({
      productId: String(id),
      sessionId,
      requestedSize: selection.size || undefined,
      requestedColor: selection.color || undefined,
    }),
    onSuccess: (result) => {
      const nextCount = typeof result?.totalItemsCount === 'number' && result.totalItemsCount > 0
        ? result.totalItemsCount
        : effectiveCartUnits + 1;
      setAddedUnits(nextCount);
      touchCartReservation();
      setJustAddedAt(Date.now());
      setReservedSheetOpen(true);
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
    onSettled: () => { adding.current = false; },
  });
  const addOnce = (selection: { size: string; color: string }) => {
    if (adding.current) return;
    adding.current = true;
    addToCart.mutate(selection);
  };

  const handleHeaderCartPress = useCallback(() => {
    if (effectiveCartUnits > 0 && reservation.active) {
      setReservedSheetOpen(true);
      return;
    }
    router.push('/panier');
  }, [effectiveCartUnits, reservation.active]);

  if (!product && products.isPending && byId.isPending) {
    return (
      <SubScreen title={t('catalog.title')}>
        <ProductSkeleton />
      </SubScreen>
    );
  }

  if (!product && products.isError && byId.isError) {
    return (
      <SubScreen title={t('catalog.title')} onRefresh={() => products.refetch()} refreshing={products.isFetching}>
        <ErrorBlock error={products.error} onRetry={() => products.refetch()} />
      </SubScreen>
    );
  }

  if (!product) {
    return (
      <SubScreen title={t('catalog.title')} onRefresh={() => products.refetch()} refreshing={products.isFetching}>
        <EmptyBlock>{t('catalog.empty')}</EmptyBlock>
      </SubScreen>
    );
  }

  /**
   * الورقة من الخادم: تصاور + فيديو + اختيارات + مخزون. كان جاء من اللائحة
   * (`sheet === null`) نرجعو للصورة الأساسية.
   */
  const sheet = product.sheet;
  const images = sheet && sheet.images.length > 0
    ? sheet.images
    : [product.image, ...product.additionalImages].filter(Boolean);
  const items = galleryItems(images, sheet?.videos ?? []);
  /** Photo réellement affichée : la photo d'arrivée ne peut pas dépasser la galerie. */
  const shownPhoto = Math.max(0, Math.min(photo, items.length - 1));

  const sizes = sizeChoices(sheet?.dimensions);
  const tiles = colorTiles(sheet);
  /** مقاس واحد معلن ⇒ سطر معلوماتي، بلا ورقة وبلا اختيار. */
  const onlySize = singleSize(sizes);
  const chooseSize = hasSizeChoice(sizes);

  /**
   * الاختيار المفروض: قيمة وحيدة في الـCRM ما تسألش عليها — والموديل يعرض
   * الصورة الأولى، فالصورة الأولى واللون الأول هوما اللي معروضين فعلاً.
   */
  const chosenSize = size || singleDimensionValue(sheet?.dimensions, 'size');
  const chosenColor = color
    || (tiles.length > 0 ? tiles[0]?.color ?? '' : singleDimensionValue(sheet?.dimensions, 'color'));

  const choice = variantChoiceState(sheet, { size: chosenSize, color: chosenColor });
  const rows = sizeRows(sizes.map(entry => {
    if (!sheet?.variants.length) return entry;
    const option = variantChoiceState(sheet, { size: entry.value, color: chosenColor });
    return { ...entry, available: option.ready, stock: option.variant?.stock ?? null };
  }));

  const outOfStock = normalizeStockStatus(product.stockStatus) === 'OUT_OF_STOCK'
    || sheet?.stock.status === 'OUT_OF_STOCK';
  /** الخادم يحسم `purchasable` (سعر + حالة + مخزون)؛ بلا ورقة، القاعدة القديمة. */
  const purchasable = sheet ? sheet.purchasable : product.finalPrice > 0 && !outOfStock;
  /** إذا فمّة مقاسات وما اختارش بعد، الضغط يفتح ورقة المقاسات مباشرة (كيما Privé / Zalando). */
  const needsSizePickFirst = chooseSize && !chosenSize && rows.some(row => row.available);
  const canOrder = purchasable && (needsSizePickFirst || choice.ready);
  const hasPrice = product.finalPrice > 0;
  const priceLabel = hasPrice ? `${formatMoney(product.finalPrice)}` : '';
  /** « Prix conseillé » barré : la valeur du CRM, seulement si elle dépasse le prix de vente. */
  const referencePrice = hasPrice && product.compareAtPrice != null && product.compareAtPrice > product.finalPrice
    ? formatMoney(product.compareAtPrice)
    : null;
  /** Le type du produit (catégorie, famille, libellé de taille) choisit pictogrammes et noms de section. */
  const kind = ficheProductKind(product);

  /**
   * NOMS DES BLOCS — la donnée du CRM en premier.
   *
   * `ficheLabels` vient du serveur (`products.fiche_labels`) : le proprietaire a
   * pu ecrire « Pointure », « Contenance », « Volume » a la place de « Taille »,
   * et nommer ses propres sections. Sans libelle du CRM, on retombe sur la
   * traduction de l application — jamais sur un nom choisi ici.
   */
  const ficheLabels = product.ficheLabels;
  const brandTitle = product.brandName?.trim() || product.name;
  const sizeLabel = pickLabel(ficheLabels?.size, t('catalog.size'));
  const colorLabel = pickLabel(ficheLabels?.color, t('catalog.color'));

  /** Sections : une par famille du CRM, dans l'ordre du CRM ; les vides n'existent pas. */
  const groups = specGroups(product.attributes, ficheLabels?.sections ?? null);
  /** Feuille « fabrication » : marque, nom et références du CRM, rien d'autre. */
  const makerRows: SpecRow[] = [
    ...(product.brandName ? [{ key: 'maker', label: t('product.maker'), value: product.brandName }] : []),
    { key: 'maker-product', label: t('product.makerProduct'), value: product.name },
    ...groups.flatMap((group) => group.rows).filter((row) => /r[ée]f[ée]rence|sku|mod[èe]le/i.test(`${row.key} ${row.label}`)),
  ];

  /** Livraison : la date est calculée à partir du délai publié par le CRM. */
  const deliveryDates = policy.data ? deliveryWindow(policy.data.deliveryDelay, new Date(), locale) : null;
  const estimate = deliveryDates ? t('product.buy.deliveryEstimate', { from: deliveryDates.from, to: deliveryDates.to }) : '';
  const deliveryLines = estimate ? [estimate] : [];
  const selectedOptions = [chosenSize && `${sizeLabel} : ${chosenSize}`, chosenColor && `${colorLabel} : ${chosenColor}`].filter(Boolean).join(' · ');
  // A selected variant uses its own tracked stock, not the product total.
  const trackedStock = choice.variant ? choice.variant.stock : (sheet?.variants.length ? null : sheet?.stock.quantity ?? null);
  let stockMessage = '';
  if (outOfStock || (!choice.ready && !choice.missing)) stockMessage = t('product.buy.unavailable');
  else if (!choice.missing) {
    if (trackedStock !== null && trackedStock > 0) stockMessage = t('product.buy.inStock');
    else stockMessage = t('product.buy.stockUnknown');
  }
  const selectionMessage = [choice.missing === 'size' ? t('product.buy.pickSize', { size: sizeLabel }) : selectedOptions, stockMessage].filter(Boolean).join(' · ');
  const paymentMethods = policy.data?.paymentMethods;
  const prepaidOnly = Array.isArray(paymentMethods) && paymentMethods.length > 0 && !paymentMethods.includes('COD');
  const returnLines = policy.data?.returnsDays
    ? [t('product.returnsWindow', { days: policy.data.returnsDays })]
    : [];

  const pickColor = (tile: ColorTile) => {
    setColor(tile.color);
    if (chooseSize && chosenSize && !variantChoiceState(sheet, { size: chosenSize, color: tile.color }).ready) setSize('');
    if (tile.image) {
      const position = items.findIndex((item) => item.url === tile.image);
      if (position >= 0) {
        setPhoto(position);
        // La galerie glisse jusqu'à la photo de la couleur (la photo fixe suit le pager).
        pagerRef.current?.scrollTo({ x: position * screenWidth, animated: true });
      }
    }
  };


  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      {/* 1. الصورة ثابتة (ما تتحرّكش، حتى parallaxe): الورقة البيضاء هي اللي تطلع فوقها */}
      <FichePhotoLayer items={items} galleryX={galleryX} />

      <Animated.ScrollView
        testID="product-fiche-scroll"
        /* La photo est fixe : aucun rebond iOS qui décollerait la feuille et montrerait le fond sous la photo. */
        bounces={false}
        overScrollMode="never"
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        contentContainerStyle={{ paddingBottom: purchasable && hasPrice ? (buyBarHeight || FICHE.ctaHeight + insets.bottom) : insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        {/* النافذة الشفافة: من هنا تبان الصورة الثابتة؛ تتقلّب بالإصبع والضغطة تفتح الفولسكرين */}
        <View testID="product-photo-window" style={[styles.photoWindow, { height: FICHE.imageHeight + insets.top }]}>
          <FicheGalleryPager
            ref={pagerRef}
            items={items}
            height={FICHE.imageHeight + insets.top}
            initialIndex={shownPhoto}
            galleryX={galleryX}
            onIndexChange={setPhoto}
            onOpen={setViewer}
          />
          <FichePhotoChrome count={items.length} active={Math.max(0, Math.min(shownPhoto, items.length - 1))} />
          <SheetEdgeShadow testID="product-sheet-edge" />
        </View>

        {/* 2. الورقة: fond opaque, angles droits (cotes de la maquette) */}
        <View style={[styles.sheet, { backgroundColor: theme.colors.canvas }]}>
        {/* الاسم مسطّر + الثمن + الوصف */}
        <FicheIdentity
          brand={product.brandName || undefined}
          name={product.name}
          price={hasPrice ? priceLabel : null}
          referencePrice={referencePrice}
        />

        {outOfStock ? <AppText variant="label" color={theme.status.danger.fg}>{t('product.buy.unavailable')}</AppText> : null}

        {/* 3. خطّ رقيق ثمّ سطر Taille (réglet, comme Privé) */}
        <Hairline />
        <ChoiceRow
          icon="ruler"
          label={sizeLabel}
          value={onlySize || chosenSize || undefined}
          chevron={chooseSize}
          onPress={chooseSize ? () => { setPendingAddOnSize(false); setSizeSheet(true); } : undefined}
          testID="product-size-row"
        />
        <GrayBand />

        {/* Sous la ligne de flottaison : monté après le glissement d'arrivée (aucune saccade). */}
        {settled ? (
        <FadeIn testID="product-fiche-rest">
        {/* 4. Couleur + صور الألوان (الصورة تجي من ميديا المتغيّر) */}
        {tiles.length > 0 ? (
          <>
            <View style={styles.colorBlock}>
              <ChoiceRow icon="color-palette-outline" label={colorLabel} value={chosenColor} />
              <ColorStrip tiles={tiles} selected={chosenColor} onSelect={pickColor} />
            </View>
            <GrayBand />
          </>
        ) : null}

        {/* 5. أقسام الـCRM */}
        {groups.length > 0 || product.description ? (
          <>
            {groups.map((group, position) => (
              <SectionRow
                key={group.section}
                icon={sectionIcon(group.section, kind)}
                title={group.title || t(sectionTitleKey(group.section, kind))}
                defaultOpen={position === 0}
                testID={`product-section-${group.section}`}
              >
                <SpecGrid rows={group.rows} testID={`product-specs-${group.section}`} />
                {position === 0 ? (
                  <FicheLink label={t('product.makerLink')} onPress={() => setMakerSheet(true)} testID="product-maker-link" />
                ) : null}
                {showsSizeGuide(group.section, kind, chooseSize) ? (
                  <FicheLink
                    icon="ruler"
                    label={t('product.sizeGuide')}
                    onPress={() => { setPendingAddOnSize(false); setSizeSheet(true); }}
                    testID="product-size-guide"
                  />
                ) : null}
              </SectionRow>
            ))}
            {product.description ? (
              <SectionRow icon="document-text-outline" title={t('product.description')} testID="product-section-description">
                <AppText style={[styles.description, { color: theme.colors.ink, fontFamily: theme.font('regular') }]}>
                  {product.description}
                </AppText>
              </SectionRow>
            ) : null}
            <GrayBand />
          </>
        ) : null}

        {/* 6. التوصيل والإرجاع والمشاركة */}
        <InfoRow
          icon="truck"
          title={t('product.fastDelivery')}
          titleColor={theme.status.success.fg}
          iconColor={theme.status.success.fg}
          lines={deliveryLines}
        />
        {prepaidOnly ? (
          <InfoRow icon="card-outline" title={t('product.prepaid')} lines={[t('product.noCod')]} />
        ) : null}
        {returnLines.length > 0 ? (
          <InfoRow icon="arrow-undo-outline" title={t('product.freeReturns')} lines={returnLines} />
        ) : null}
        <GrayBand />
        <InfoRow icon="share-social-outline" title={t('product.share')} onPress={share} testID="product-share" />
        <Hairline />
        </FadeIn>
        ) : <View style={styles.restPlaceholder} />}
        </View>
      </Animated.ScrollView>

      <FicheHeader
        title={brandTitle}
        scrollY={scrollY}
        onBack={() => goBack('/')}
        onCart={handleHeaderCartPress}
        topInset={insets.top}
        cartCount={effectiveCartUnits}
        justAdded={justAddedAt > 0}
        reservationCountdown={reservation.active ? reservation.countdown : null}
      />

      {purchasable && hasPrice ? (
        <BuyBar
          price={priceLabel}
          selection={selectionMessage}
          onSelectionPress={chooseSize ? () => { setPendingAddOnSize(false); setSizeSheet(true); } : undefined}
          delivery={estimate || t('product.buy.deliveryUnknown')}
          onHeight={setBuyBarHeight}
          label={justAddedAt > 0 ? t('catalog.added') : t('catalog.addToCart')}
          busy={addToCart.isPending}
          disabled={!sessionId || !canOrder}
          onPress={() => {
            if (needsSizePickFirst) {
              setPendingAddOnSize(true);
              setSizeSheet(true);
              return;
            }
            addOnce({ size: chosenSize, color: chosenColor });
          }}
          error={addToCart.isError
            ? (isApiError(addToCart.error) && addToCart.error.code ? addToCart.error.code : t('catalog.retry'))
            : null}
          testID="product-add-to-cart"
        />
      ) : null}

      {/* 18/11 : arrivée par le « + » jaune d'une carte ⇒ l'ajout démarre (taille d'abord si besoin). */}
      <ArrivalQuickAdd
        ready={addParam === '1' && settled && !byId.isPending && Boolean(sessionId)}
        onArrive={() => {
          if (!purchasable) return;
          if (needsSizePickFirst) {
            setPendingAddOnSize(true);
            setSizeSheet(true);
          } else if (choice.ready) {
            addOnce({ size: chosenSize, color: chosenColor });
          }
        }}
      />
      <GalleryViewer items={items} index={viewer} onClose={() => setViewer(null)} />
      <MakerSheet visible={makerSheet} onClose={() => setMakerSheet(false)} rows={makerRows} />
      <SizeSheet
        visible={sizeSheet}
        onClose={() => {
          setPendingAddOnSize(false);
          setSizeSheet(false);
        }}
        rows={rows}
        selected={chosenSize}
        onSelect={(value) => {
          setSize(value);
          setSizeSheet(false);
          if (pendingAddOnSize) {
            setPendingAddOnSize(false);
            if (variantChoiceState(sheet, { size: value, color: chosenColor }).ready) addOnce({ size: value, color: chosenColor });
          }
        }}
      />
      <CartReservedSheet
        visible={reservedSheetOpen}
        countdown={reservation.countdown}
        onClose={() => setReservedSheetOpen(false)}
        onViewCart={() => {
          setReservedSheetOpen(false);
          router.push('/panier');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  /** Fenêtre de la photo : transparente, elle laisse voir la couche épinglée. */
  photoWindow: { height: FICHE.imageHeight, justifyContent: 'flex-end' },
  /** La feuille qui monte : opaque (elle doit cacher la photo) et sans coin arrondi. */
  sheet: { overflow: 'hidden' },
  colorBlock: { paddingTop: FICHE.blockTop, paddingBottom: FICHE.blockBottom },
  /** Réserve la place du bas de fiche le temps du glissement : la barre de défilement ne saute pas. */
  restPlaceholder: { height: FICHE.imageHeight },
  description: { fontSize: FICHE.infoBody, lineHeight: FICHE.infoLine + 4 },
});

/** Déclenche UNE fois l'ajout demandé par le « + » d'une carte, dès que la fiche est prête. */
function ArrivalQuickAdd({ ready, onArrive }: { ready: boolean; onArrive: () => void }) {
  const done = useRef(false);
  const arrive = useRef(onArrive);
  arrive.current = onArrive;
  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    arrive.current();
  }, [ready]);
  return null;
}

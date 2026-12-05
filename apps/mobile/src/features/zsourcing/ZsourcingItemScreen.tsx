/**
 * Z Sourcing — صفحة التفاصيل v3 (هوية v3 المعتمدة من المالك 29/11): أقسام
 * ظاهرة أثناء النزول يتبدّل تبويبها تلقائياً (Scrollspy بنموذج v3) — Aperçu /
 * Détails / Fournisseur / Similaires — مع شريط سفلي ثابت (إضافة للسلة +
 * مشاركة الرابط الموثّق).
 *
 * الصدق: الشرائح السعرية من saleInfo المزوّد حصراً (لا توليد v3 الصيغ المولّدة
 * يُرمى)، المانيكان بلا بيانات مزوّد ⇒ لا بطاقة مانيكان، التقييمات غير موجودة
 * من المزوّد ⇒ لا قسم، «Similaires» بحث حي بكلمة الفئة (قرار المالك 29/11 —
 * يستهلك كريدت ويُعلَن) يُطلَق بضغط صريح لا تلقائياً.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';

import {
  fetchZsourcingItem, searchZsourcing,
  type ZsourcingItem, type ZsourcingSearchPayload,
} from '@/api/zsourcing';
import { AppImage } from '@/design/appImage';
import { AppScreen } from '@/design/layout';
import { LoadingBlock } from '@/design/states';
import { RADIUS, veil } from '@/design/tokens.mobile';
import { useTheme } from '@/design/theme';
import { AppText, Button } from '@/design/ui';

import {
  formatCny, mapZsourcingFailure, moqFromView, quantityWarning, selectedVariantState,
  stripHtml, tndApproxLabel, unitPriceFor, zsLayoutRatio,
} from './model';
import { addZsourcingLine } from './sourcingCart';
import { SwipeGallery } from './SwipeGallery';
import { ZsourcingProductCard } from './ZsourcingProductCard';
import { ZS_METRICS, zsPalette } from './zsTheme';
import { zsT } from './zsT';

type DetailSection = 'overview' | 'details' | 'supplier' | 'similar';
const SECTIONS: { id: DetailSection; labelKey: Parameters<typeof zsT>[0] }[] = [
  { id: 'overview', labelKey: 'zs.tabs.overview' },
  { id: 'details', labelKey: 'zs.tabs.details' },
  { id: 'supplier', labelKey: 'zs.item.sectionSupplier' },
  { id: 'similar', labelKey: 'zs.item.tabs.similar' },
];

function SectionTitle({ label }: { label: string }) {
  const theme = useTheme();
  const palette = zsPalette(theme.mode === 'dark');
  return <AppText variant="bodyStrong" style={{ color: palette.ink, marginTop: 16, marginBottom: 6 }}>{label}</AppText>;
}

export function ZsourcingItemScreen() {
  const theme = useTheme();
  const palette = zsPalette(theme.mode === 'dark');
  const params = useLocalSearchParams<{ offerId?: string }>();
  const offerId = typeof params.offerId === 'string' ? params.offerId : '';

  const [section, setSection] = useState<DetailSection>('overview');
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState<number | null>(null);
  const [added, setAdded] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [leadImage] = useState<string | null>(null);
  const [fxTnd, setFxTnd] = useState<number | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [similarState, setSimilarState] = useState<{ status: 'idle' | 'running' | 'done' | 'empty'; items: ZsourcingItem[] }>({ status: 'idle', items: [] });
  const scrollRef = useRef<ScrollView | null>(null);
  const sectionY = useRef<Partial<Record<DetailSection, number>>>({});
  const scrollYRef = useRef(0);
  /* تنظيف مؤقّتات الإشعارات عند التفكيك — لا مقابض مفتوحة بعد الاختبارات. */
  const noteTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => { noteTimers.current.forEach((timer) => clearTimeout(timer)); }, []);

  /** Scrollspy: القسم النشط = آخر قسم مرّ أعلى شريط التبويبات (نموذج v3). */
  const handleScroll = useCallback((contentY: number, contentHeight: number, viewportHeight: number) => {
    scrollYRef.current = contentY;
    const offset = ZS_METRICS.stickyHeight + 12;
    let current: DetailSection = 'overview';
    for (const entry of SECTIONS) {
      const top = sectionY.current[entry.id];
      if (top !== undefined && top <= contentY + offset) current = entry.id;
    }
    if (contentHeight - contentY - viewportHeight <= 4) current = 'similar'; // بلوغ الأسفل ⇒ الآخِر (حيلة v3).
    setSection(current);
  }, []);

  const query = useQuery({
    queryKey: ['zsourcing', 'item', offerId],
    enabled: offerId !== '',
    queryFn: () => fetchZsourcingItem(offerId),
  });

  /* fx من الخادم ⇒ useEffect بعد الاستلام — لا setState داخل queryFn (act-safe). */
  useEffect(() => {
    const fx = query.data?.fx;
    if (fx) setFxTnd(fx.tndPerCny);
  }, [query.data]);

  const view = query.data?.view ?? null;
  const moq = useMemo(() => (view ? moqFromView(view) : null), [view]);
  const effectiveQuantity = quantity ?? (moq !== null ? moq : 1);
  const variantState = useMemo(() => (view ? selectedVariantState(view, selection) : { image: null, price: null }), [view, selection]);
  const unitPrice = view ? variantState.price ?? unitPriceFor(effectiveQuantity, view.tiers, view.startingPrice) : null;
  const total = unitPrice !== null ? Math.round(unitPrice * effectiveQuantity * 100) / 100 : null;
  const belowMoq = quantityWarning(effectiveQuantity, moq);
  const unitTnd = tndApproxLabel(unitPrice, fxTnd);
  const totalTnd = tndApproxLabel(total, fxTnd);
  const gallery = useMemo(() => {
    if (!view) return [] as string[];
    const base = variantState.image ? [variantState.image, ...view.gallery.filter((uri) => uri !== variantState.image)] : view.gallery;
    return leadImage && base.includes(leadImage) ? [leadImage, ...base.filter((uri) => uri !== leadImage)] : base;
  }, [view, variantState.image, leadImage]);
  const cleanDescription = useMemo(() => (view?.description ? stripHtml(view.description) : ''), [view]);
  const similarMasonry = useMemo(() => {
    const columns: ZsourcingItem[][] = [[], []];
    const heights = [0, 0];
    for (const item of similarState.items) {
      const weight = zsLayoutRatio(item.offerId) + 1.18;
      const shortest = heights[0] <= heights[1] ? 0 : 1;
      columns[shortest].push(item);
      heights[shortest] += weight;
    }
    return columns;
  }, [similarState.items]);

  if (!offerId) return <AppScreen scroll><AppText variant="caption">{zsT('zs.item.unavailable')}</AppText></AppScreen>;
  if (query.isLoading) return <AppScreen scroll><LoadingBlock /></AppScreen>;
  if (query.isError || !view) {
    const failure = mapZsourcingFailure(query.error);
    const message = failure.kind === 'generic'
      ? (failure.providerCode
        ? zsT('zs.error.upstream', { code: failure.code, providerCode: failure.providerCode, message: failure.message ?? '' })
        : zsT('zs.error.generic', { code: failure.code }))
      : failure.kind === 'rateLimit' ? zsT('zs.error.rateLimit')
      : failure.kind === 'notConfigured' ? zsT('zs.error.notConfigured')
      : zsT('zs.error.generic', { code: 'ZS_ITEM' });
    return (
      <AppScreen scroll>
        <View testID="zs-item-failure" style={{ padding: 16 }}>
          <AppText variant="caption">{message}</AppText>
          <Button label={zsT('zs.search.action')} tone="quiet" onPress={() => void query.refetch()} />
        </View>
      </AppScreen>
    );
  }

  const step = (moq !== null && moq >= 10) ? 5 : 1; // سعّادّة v3: خطوة ×5 عند MOQ≥10.
  /* السقف الأدنى 1 لا MOQ: النزول تحت الحد الأدنى ممكن لكن بتحذير صادق (zs.item.moqWarning)
   * — الصفقة قابلة للرفض من المزوّد والمشتري يرى ذلك قبل الإضافة. */
  const changeQuantity = (direction: 1 | -1) => {
    setQuantity((previous) => {
      const base = previous ?? (moq ?? 1);
      return Math.max(1, base + direction * step);
    });
  };

  const onAdd = async () => {
    const variantLabel = Object.entries(selection).map(([name, label]) => `${name}: ${label}`).join(' · ');
    await addZsourcingLine({
      offerId: view.offerId,
      title: view.title,
      imageUrl: gallery[0] ?? null,
      productUrl: view.productUrl,
      supplier: view.supplier.name,
      variantLabel,
      color: selection[view.variants[0]?.name ?? ''] ?? null,
      size: selection[view.variants[1]?.name ?? ''] ?? null,
      quantity: effectiveQuantity,
      moq,
      unitPriceCny: unitPrice,
    });
    setAdded(true);
    noteTimers.current.push(setTimeout(() => setAdded(false), 2500));
  };

  const onShare = async () => {
    if (!view.productUrl) {
      setShareNote(zsT('zs.item.shareUnavailable')); // الرابط غائب من المزوّد ⇒ يُعلَن لا يُختلَع.
      return;
    }
    try {
      await Share.share({ url: view.productUrl, message: view.productUrl });
      setShareNote(zsT('zs.item.shared'));
      noteTimers.current.push(setTimeout(() => setShareNote(null), 2500));
    } catch { /* ألغى المستخدم المشاركة — لا شيء يُعلَن. */ }
  };

  const goToSection = (id: DetailSection) => {
    setSection(id);
    const top = sectionY.current[id];
    if (top !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, top - ZS_METRICS.stickyHeight - 4), animated: true });
  };

  /** بحث «Similaires» الحي — قرار المالك: بحث فئة بكريدت، إطلاق صريح حصراً. */
  const launchSimilar = async () => {
    if (similarState.status === 'running') return;
    const keyword = view.title.slice(0, 20).trim();
    if (!keyword) return;
    setSimilarState({ status: 'running', items: [] });
    try {
      const payload: ZsourcingSearchPayload = await searchZsourcing({ query: keyword, pageIndex: 1, pageSize: 20 });
      const list = payload.products ?? [];
      setSimilarState({ status: list.length ? 'done' : 'empty', items: list });
    } catch {
      setSimilarState({ status: 'empty', items: [] });
    }
  };

  const expandedDescription = descriptionExpanded || cleanDescription.length <= 280;

  return (
    <AppScreen scroll={false}>
      {/* شريط التبويبات الثابت (dhead النموذج) — الشرطة السفلية بختم v3. */}
      <View style={[styles.tabBar, { backgroundColor: palette.bg, borderBottomColor: palette.line }]}>
        {SECTIONS.map((entry) => {
          const active = section === entry.id;
          return (
            <Pressable
              key={entry.id}
              testID={`zs-tab-${entry.id}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => goToSection(entry.id)}
              style={styles.tabItem}
            >
              <AppText variant={active ? 'bodyStrong' : 'body'} style={{ color: active ? palette.ink : palette.muted }}>{zsT(entry.labelKey)}</AppText>
              {active ? <View style={[styles.tabUnderline, { backgroundColor: palette.seal }]} /> : null}
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        onScroll={(event) => handleScroll(event.nativeEvent.contentOffset.y, event.nativeEvent.contentSize.height, event.nativeEvent.layoutMeasurement.height)}
        scrollEventThrottle={16}
      >
        <View onLayout={(event) => { sectionY.current.overview = event.nativeEvent.layout.y; }}>
          {/* 1 — المعرض + بحث مشابه بالصورة (رحلة المعتمدة) */}
          <View>
            <SwipeGallery images={gallery} height={280} unavailableKey="zs.card.noImage" />
            {gallery[0] ? (
              <Pressable
                testID="zs-similar"
                accessibilityRole="button"
                accessibilityLabel={zsT('zs.search.similar')}
                onPress={() => router.push({ pathname: '/zsourcing', params: { similarImage: gallery[0] } })}
                style={[styles.similarBtn, { backgroundColor: veil(0.7) }]}
              >
                <Ionicons name="search-outline" size={theme.iconSize.md} color={palette.ink} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.priceBand}>
            <SectionTitle label={zsT('zs.item.sectionPricing')} />
            {unitPrice !== null ? (
              <View style={styles.bigPrice}>
                <AppText variant="h2" style={{ color: palette.seal }}>¥ {formatCny(unitPrice)}</AppText>
                {unitTnd ? <AppText variant="caption" style={{ color: palette.muted }}>{unitTnd}</AppText> : null}
              </View>
            ) : (
              <AppText variant="bodyStrong" style={{ color: palette.ink }}>{zsT('zs.card.priceUnavailable')}</AppText>
            )}
            {/* شرائح الأسعار الحقيقية من المزوّد حصراً — الغائب يُعلن (zs.item.noTier). */}
            {view.tiers.length > 0 ? (
              <View style={styles.tierRow}>
                {view.tiers.map((tier, index) => {
                  const active = unitPrice !== null && unitPriceFor(effectiveQuantity, view.tiers, view.startingPrice) === tier.price;
                  const rangeLabel = tier.max !== null ? `${tier.min}–${tier.max}` : `≥ ${tier.min}`;
                  const priceLabel = tier.price !== null ? `¥${formatCny(tier.price)}` : '—';
                  return (
                    <View key={`${tier.min}-${index}`} style={[styles.tierCard, { borderColor: active ? palette.seal : palette.line, backgroundColor: active ? palette.sealSoft : palette.surface }]}>
                      <AppText variant="caption" style={{ color: palette.muted }}>{rangeLabel}</AppText>
                      <AppText variant="bodyStrong" style={{ color: palette.seal }}>{priceLabel}</AppText>
                    </View>
                  );
                })}
              </View>
            ) : (
              <AppText variant="caption" style={{ color: palette.muted }}>{zsT('zs.item.noTier')}</AppText>
            )}
          </View>

          <View style={styles.sectionPad}>
            <SectionTitle label={zsT('zs.item.sectionInfo')} />
            <AppText variant="h3" style={{ color: palette.ink }}>{view.title}</AppText>
            {view.titleTranslation ? (
              <AppText variant="body" style={{ color: palette.muted, marginTop: 6 }}>
                {view.titleTranslation}
                {' — '}
                {zsT('zs.item.providerTranslation')}
              </AppText>
            ) : null}
            {view.productUrl ? (
              <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(view.productUrl!)} style={styles.originalLink}>
                <AppText variant="caption" style={{ color: palette.indigo }}>{zsT('zs.item.originalLink')} ↗</AppText>
              </Pressable>
            ) : null}
          </View>

          {/* المتغيرات من حقول المزوّد — الغائب غائب. */}
          {view.variants.length > 0 ? (
            <View style={styles.sectionPad}>
              <SectionTitle label={zsT('zs.item.sectionVariants')} />
              {view.variants.map((group) => (
                <View key={group.name} style={styles.variantGroup}>
                  <AppText variant="caption" style={{ color: palette.muted }}>{group.name}</AppText>
                  <View style={styles.variantOptions}>
                    {group.options.map((option) => {
                      const active = selection[group.name] === option.label;
                      return (
                        <Pressable
                          key={option.label}
                          testID={`zs-variant-${group.name}-${option.label}`}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          onPress={() => setSelection((previous) => ({ ...previous, [group.name]: option.label }))}
                          style={[styles.variantChip, { borderColor: active ? palette.seal : palette.line, backgroundColor: active ? palette.sealSoft : palette.surface }]}
                        >
                          {option.image ? <AppImage uri={option.image} style={styles.variantThumb} decorative /> : null}
                          <AppText variant="caption" numberOfLines={1} style={{ color: active ? palette.seal : palette.ink }}>{option.label}</AppText>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.sectionPad}>
            <SectionTitle label={zsT('zs.item.sectionQuantity')} />
            <View style={styles.qtyRow}>
              <Pressable testID="zs-qty-minus" accessibilityRole="button" accessibilityLabel={zsT('zs.item.qtyDecrease')} onPress={() => changeQuantity(-1)} style={[styles.qtyBtn, { borderColor: palette.line }]}>
                <AppText variant="bodyStrong" style={{ color: palette.ink }}>−</AppText>
              </Pressable>
              <AppText variant="h3" style={{ color: palette.ink }}>{effectiveQuantity}</AppText>
              <Pressable testID="zs-qty-plus" accessibilityRole="button" accessibilityLabel={zsT('zs.item.qtyIncrease')} onPress={() => changeQuantity(1)} style={[styles.qtyBtn, { borderColor: palette.line }]}>
                <AppText variant="bodyStrong" style={{ color: palette.ink }}>+</AppText>
              </Pressable>
              {moq !== null ? <AppText variant="caption" style={{ color: palette.muted }}>{`MOQ : ${moq}`}</AppText> : null}
            </View>
            {belowMoq ? (
              <View testID="zs-moq-warning" style={[styles.moqWarning, { backgroundColor: palette.sealSoft }]}>
                <AppText variant="caption" style={{ color: palette.seal }}>{zsT('zs.item.moqWarning', { moq: moq ?? 1 })}</AppText>
              </View>
            ) : null}
            <View style={styles.totalRow}>
              <AppText variant="body" style={{ color: palette.muted }}>{zsT('zs.item.unitHeader')} : {unitPrice !== null ? `¥${formatCny(unitPrice)}` : '—'}</AppText>
              <AppText testID="zs-line-total" variant="bodyStrong" style={{ color: palette.ink }}>
                {`${zsT('zs.item.total')} : ¥${total !== null ? formatCny(total) : '—'}${totalTnd ? ` (${totalTnd.replace('≈ ', '')})` : ''}`}
              </AppText>
            </View>
          </View>
        </View>

        <View onLayout={(event) => { sectionY.current.details = event.nativeEvent.layout.y; }}>
          <View style={styles.sectionPad}>
            <SectionTitle label={zsT('zs.item.sectionSpecs')} />
            {view.attributes.length > 0 ? (
              <View testID="zs-spec-table" style={[styles.specTable, { borderColor: palette.line }]}>
                {view.attributes.map((attribute) => (
                  <View key={`${attribute.name}-${attribute.value}`} style={[styles.specRow, { borderBottomColor: palette.line }]}>
                    <AppText variant="caption" style={[styles.specName, { color: palette.muted }]}>{attribute.name}</AppText>
                    <AppText variant="body" style={{ flex: 1, color: palette.ink }}>{attribute.value}</AppText>
                  </View>
                ))}
              </View>
            ) : (
              <AppText variant="caption" style={{ color: palette.muted }}>{zsT('zs.item.noSpecs')}</AppText>
            )}
          </View>

          {cleanDescription ? (
            <View style={styles.sectionPad}>
              <SectionTitle label={zsT('zs.item.sectionAbout')} />
              <AppText testID="zs-description" variant="body" style={{ color: palette.ink }}>
                {expandedDescription ? cleanDescription : cleanDescription.slice(0, 280)}
              </AppText>
              {cleanDescription.length > 280 ? (
                <Pressable accessibilityRole="button" onPress={() => setDescriptionExpanded(!descriptionExpanded)}>
                  <AppText variant="caption" style={{ color: palette.indigo, marginTop: 6 }}>
                    {descriptionExpanded ? zsT('zs.item.seeLess') : zsT('zs.item.seeMore')}
                  </AppText>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>

        <View onLayout={(event) => { sectionY.current.supplier = event.nativeEvent.layout.y; }}>
          <View style={styles.sectionPad}>
            <SectionTitle label={zsT('zs.item.sectionSupplier')} />
            <View style={[styles.supplierCard, { backgroundColor: palette.surface, borderColor: palette.line }]}>
              <View style={[styles.supplierAvatar, { backgroundColor: palette.indigo }]}>
                <AppText variant="bodyStrong" style={{ color: palette.surface }}>{(view.supplier.name ?? '?').slice(0, 1)}</AppText>
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong" numberOfLines={2} style={{ color: palette.ink }}>{view.supplier.name ?? zsT('zs.item.unavailable')}</AppText>
                {view.supplier.location ? (
                  <AppText variant="caption" style={{ color: palette.muted }}>{view.supplier.location}</AppText>
                ) : null}
                {view.supplier.rating ? (
                  <AppText variant="caption" style={{ color: palette.muted }}>{`${zsT('zs.item.sectionSupplier')} · ${view.supplier.rating}`}</AppText>
                ) : null}
                {view.tradeScore && view.tradeScore !== view.supplier.rating ? (
                  <AppText variant="caption" style={{ color: palette.muted }}>{`tradeScore: ${view.tradeScore}`}</AppText>
                ) : null}
              </View>
            </View>
            {/* توصيات المورّد: غير موجودة من المزوّد — إعلان غياب بصدق (لا اختراع). */}
            <AppText testID="zs-reco-unavailable" variant="caption" style={[styles.absence, { color: palette.muted }]}>{zsT('zs.item.recoUnavailable')}</AppText>
          </View>
        </View>

        <View onLayout={(event) => { sectionY.current.similar = event.nativeEvent.layout.y; }}>
          <View style={styles.sectionPad}>
            <SectionTitle label={zsT('zs.item.similar.title')} />
            <AppText variant="caption" style={{ color: palette.muted }}>{zsT('zs.item.similar.note')}</AppText>
            {similarState.status === 'idle' ? (
              <Button testID="zs-similar-launch" label={zsT('zs.item.similar.launch')} tone="quiet" block onPress={() => void launchSimilar()} />
            ) : null}
            {similarState.status === 'running' ? (
              <AppText testID="zs-similar-running" variant="caption" style={{ color: palette.muted }}>{zsT('zs.item.similar.running')}</AppText>
            ) : null}
            {similarState.status === 'empty' ? (
              <AppText testID="zs-similar-empty" variant="caption" style={{ color: palette.muted }}>{zsT('zs.item.similar.empty')}</AppText>
            ) : null}
            {similarState.status === 'done' ? (
              <View style={styles.similarGrid}>
                {similarMasonry.map((column, columnIndex) => (
                  <View key={columnIndex} style={styles.gcol}>
                    {column.map((item) => (
                      <ZsourcingProductCard
                        key={item.offerId}
                        item={item}
                        tndPerCny={fxTnd}
                        onOpenDetails={(nextOfferId) => router.push({ pathname: '/zsourcing/item', params: { offerId: nextOfferId } })}
                        onAddToCart={() => undefined}
                      />
                    ))}
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>

      {shareNote ? (
        <AppText testID="zs-share-note" variant="caption" style={[styles.shareNote, { backgroundColor: palette.surface, borderColor: palette.line }]}>
          {shareNote}
        </AppText>
      ) : null}
      {/* dbar الثابت (نموذج v3): إضافة للسلة + مشاركة الرابط الموثّق. */}
      <View style={[styles.dbar, { backgroundColor: palette.surface, borderTopColor: palette.line }]}>
        <Pressable
          testID="zs-item-share"
          accessibilityRole="button"
          accessibilityLabel={zsT('zs.item.share')}
          onPress={() => void onShare()}
          style={[styles.dbarShare, { borderColor: palette.line }]}
        >
          <Ionicons name="share-social-outline" size={theme.iconSize.sm} color={palette.ink} />
        </Pressable>
        <Button
          testID="zs-item-add"
          label={added ? zsT('zs.item.addedCart', { qty: effectiveQuantity, price: unitPrice ?? 0 }) : zsT('zs.item.addCart')}
          onPress={() => void onAdd()}
          style={{ flex: 1 }}
        />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  tabBar: { flexDirection: 'row', height: ZS_METRICS.stickyHeight, borderBottomWidth: StyleSheet.hairlineWidth },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabUnderline: { position: 'absolute', bottom: 4, width: 36, height: 3, borderRadius: RADIUS.xs },
  scrollContent: { paddingBottom: 96 },
  sectionPad: { paddingHorizontal: 16, marginTop: 8 },
  similarBtn: { position: 'absolute', top: 10, right: 10, width: 44, height: 44, borderRadius: RADIUS.full, alignItems: 'center', justifyContent: 'center' },
  priceBand: { paddingHorizontal: 16, marginTop: 10, gap: 10 },
  bigPrice: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  tierRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tierCard: { flexGrow: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.sm, paddingVertical: 8, paddingHorizontal: 10, alignItems: 'center' },
  originalLink: { marginTop: 6 },
  variantGroup: { marginTop: 10, gap: 6 },
  variantOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  variantChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 6 },
  variantThumb: { width: 20, height: 20, borderRadius: RADIUS.xs },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qtyBtn: { width: 40, height: 40, borderRadius: RADIUS.sm, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  moqWarning: { marginTop: 8, padding: 8, borderRadius: RADIUS.sm },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, flexWrap: 'wrap', gap: 6 },
  specTable: { borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.sm, overflow: 'hidden' },
  specRow: { flexDirection: 'row', gap: 10, paddingVertical: 8, paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  specName: { width: 110 },
  supplierCard: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: ZS_METRICS.cardRadius, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center' },
  supplierAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  absence: { marginTop: 8 },
  similarGrid: { flexDirection: 'row', gap: ZS_METRICS.cardGap, alignItems: 'flex-start', marginTop: 10 },
  gcol: { flex: 1, gap: ZS_METRICS.cardGap },
  dbar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
  dbarShare: { width: 46, height: 46, borderRadius: RADIUS.md, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  shareNote: { position: 'absolute', bottom: 78, left: 16, right: 16, padding: 8, borderRadius: RADIUS.sm, borderWidth: StyleSheet.hairlineWidth, textAlign: 'center' },
});

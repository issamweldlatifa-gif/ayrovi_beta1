/**
 * Z Sourcing — صفحة التفاصيل v4 (أمر المالك 05/12 — إعادة هيكلة عرض Nexscope):
 *
 *  • أعلى الصفحة: معرض تفاعلي + Thumbnails + تكبير، مربوط بمحدّد اللون (النقر
 *    على سواتش اللون يقلب الصورة الرئيسية فوراً).
 *  • التسعير: أسعار متدرجة ببطاقات أفقية بالدينار التونسي (محوّلنا على fx
 *    المرجعي) والإجمالي الحيّ يتبع الكمية — الحريف لا يرى اليوان ولا الشحن
 *    الداخلي الصيني ولا اسم/تقييم المصنع (إخفاء صريح بأمر المالك).
 *  • محدّد متعدد: ألوان بسواتشات صور + مقاسات بأزرار وعدّاد +/− لكل مقاس
 *    (طلب عدة مقاسات وألوان في نفس الطلب — B2B) ثم إضافة بضغطة واحدة.
 *  • أسفل الصفحة: تبويبان — «المواصفات والوصف» و«صور التفاصيل» (Lazy، عرض
 *    موحّد) — ثم «Similaires» بإطلاق صريح (قرار المالك 29/11: يستهلك كريدت).
 *
 * الصدق: الشرائح والمخزون وSKU من حقول المزوّد حصراً — الغائب يُعلَن غائباً،
 * لا توليد ولا بيانات مخترعة (أمر 6).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';

import {
  fetchZsourcingItem, searchZsourcing,
  type ZsourcingItem, type ZsourcingSearchPayload, type ZsourcingVariantGroup,
} from '@/api/zsourcing';
import { AppImage } from '@/design/appImage';
import { AppScreen } from '@/design/layout';
import { LoadingBlock } from '@/design/states';
import { RADIUS, veil } from '@/design/tokens.mobile';
import { useTheme } from '@/design/theme';
import { AppText, Button } from '@/design/ui';

import {
  isColorGroup, mapZsourcingFailure, moqFromView, normalizeTitle,
  quantityWarning, selectedVariantState, stripHtml, sumNestedPieces, tndApproxLabel, tndPriceLabel,
  unitPriceFor, zsLayoutRatio,
} from './model';
import { addZsourcingLine } from './sourcingCart';
import { SwipeGallery } from './SwipeGallery';
import { ZsourcingProductCard } from './ZsourcingProductCard';
import { ZsImageViewer } from './ZsImageViewer';
import { ZS_METRICS, zsPalette } from './zsTheme';
import { zsT } from './zsT';

const SINGLE_COLOR_KEY = '';

/** إيجاد سعر خيار محدّد من مجموعاته — للسعر لكل سطر (sku-level). */
function optionPrice(view: { variants: ZsourcingVariantGroup[] }, groupName: string | null, label: string | null): number | null {
  if (!groupName || !label) return null;
  const group = view.variants.find((candidate) => candidate.name === groupName);
  const option = group?.options.find((candidate) => candidate.label === label);
  return option?.price ?? null;
}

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

  const [galleryIndex, setGalleryIndex] = useState(0);
  const [zoomVisible, setZoomVisible] = useState(false);
  const [detailTab, setDetailTab] = useState<'specs' | 'details'>('specs');
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState<number | null>(null);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [viewingColor, setViewingColor] = useState<string | null>(null);
  const [pieceCounts, setPieceCounts] = useState<Record<string, Record<string, number>>>({});
  const [addedNote, setAddedNote] = useState<string | null>(null);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [leadImage] = useState<string | null>(null);
  const [fxTnd, setFxTnd] = useState<number | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [similarState, setSimilarState] = useState<{ status: 'idle' | 'running' | 'done' | 'empty'; items: ZsourcingItem[] }>({ status: 'idle', items: [] });
  /* تنظيف مؤقّتات الإشعارات عند التفكيك — لا مقابض مفتوحة بعد الاختبارات. */
  const noteTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => { noteTimers.current.forEach((timer) => clearTimeout(timer)); }, []);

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
  const colorGroup = useMemo(() => (view ? view.variants.find(isColorGroup) ?? null : null), [view]);
  const sizeGroup = useMemo(() => (view ? view.variants.find((group) => group !== colorGroup && !isColorGroup(group)) ?? null : null), [view, colorGroup]);
  const chipGroups = useMemo(() => (view ? view.variants.filter((group) => group !== colorGroup && group !== sizeGroup) : []), [view, colorGroup, sizeGroup]);
  const step = (moq !== null && moq >= 10) ? 5 : 1; // سعّادّة v3: خطوة ×5 عند MOQ≥10.

  /* ألوان مبدئية عند وصول البيانات — أول لون مُختار ومُعروض. */
  useEffect(() => {
    if (!colorGroup) { setSelectedColors([]); setViewingColor(null); return; }
    const first = colorGroup.options[0]?.label ?? null;
    setSelectedColors(first ? [first] : []);
    setViewingColor(first);
    setPieceCounts({});
  }, [colorGroup]);

  const variantState = useMemo(() => {
    if (!view) return { image: null, price: null };
    const effective = colorGroup && viewingColor ? { ...selection, [colorGroup.name]: viewingColor } : selection;
    return selectedVariantState(view, effective);
  }, [view, selection, colorGroup, viewingColor]);

  const effectiveQuantity = quantity ?? (moq !== null ? moq : 1);
  const totalPieces = sizeGroup ? sumNestedPieces(pieceCounts) : effectiveQuantity;
  const unitPrice = view ? variantState.price ?? unitPriceFor(totalPieces, view.tiers, view.startingPrice) : null;
  const unitTnd = tndPriceLabel(unitPrice, fxTnd);
  const unitTndApprox = tndApproxLabel(unitPrice, fxTnd);

  const gallery = useMemo(() => {
    if (!view) return [] as string[];
    const base = variantState.image ? [variantState.image, ...view.gallery.filter((uri) => uri !== variantState.image)] : view.gallery;
    return leadImage && base.includes(leadImage) ? [leadImage, ...base.filter((uri) => uri !== leadImage)] : base;
  }, [view, variantState.image, leadImage]);
  /* قلب اللون ⇒ الصورة الرئيسية تتبدّل فوراً (أمر المالك) — الفهرس يعود للأول. */
  useEffect(() => { setGalleryIndex(0); }, [gallery]);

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

  /* أسطر الطلب الفعلية: لكل (لون، مقاس) كمية>0 سطر — مع SKU وصورة المتغير (CRM). */
  const orderLines = useMemo(() => {
    if (!view) return [];
    if (sizeGroup) {
      const lines: {
        color: string | null; size: string | null; quantity: number;
        unitPriceCny: number | null; skuId: string | null; variantImage: string | null;
        colorLabel: string | null; sizeLabel: string;
      }[] = [];
      const colorKeys = colorGroup ? selectedColors : [SINGLE_COLOR_KEY];
      for (const colorKey of colorKeys) {
        const perColor = pieceCounts[colorKey] ?? {};
        for (const option of sizeGroup.options) {
          const qty = perColor[option.label] ?? 0;
          if (qty <= 0) continue;
          const colorOption = colorGroup?.options.find((candidate) => candidate.label === colorKey) ?? null;
          lines.push({
            color: colorGroup ? colorKey : null,
            size: option.label,
            quantity: qty,
            unitPriceCny: colorOption?.price ?? optionPrice(view, sizeGroup.name, option.label) ?? unitPriceFor(totalPieces, view.tiers, view.startingPrice),
            skuId: option.skuId ?? colorOption?.skuId ?? null,
            variantImage: colorOption?.image ?? option.image ?? null,
            colorLabel: colorGroup ? colorKey : null,
            sizeLabel: option.label,
          });
        }
      }
      return lines;
    }
    return [{
      color: colorGroup ? (viewingColor ?? selection[colorGroup.name] ?? null) : null,
      size: null,
      quantity: effectiveQuantity,
      unitPriceCny: unitPrice,
      skuId: null,
      variantImage: variantState.image,
      colorLabel: colorGroup ? (viewingColor ?? selection[colorGroup.name] ?? null) : null,
      sizeLabel: '',
    }];
  }, [view, sizeGroup, colorGroup, selectedColors, pieceCounts, totalPieces, effectiveQuantity, unitPrice, variantState.image, viewingColor, selection]);

  const totalCny = useMemo(() => {
    const priced = orderLines.filter((line) => line.unitPriceCny !== null);
    if (priced.length === 0) return null;
    return Math.round(priced.reduce((sum, line) => sum + (line.unitPriceCny ?? 0) * line.quantity, 0) * 100) / 100;
  }, [orderLines]);
  const totalTnd = tndPriceLabel(totalCny, fxTnd);
  const belowMoq = quantityWarning(totalPieces, moq);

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

  const changeQuantity = (direction: 1 | -1) => {
    setQuantity((previous) => {
      const base = previous ?? (moq ?? 1);
      return Math.max(1, base + direction * step);
    });
  };

  const changePieces = (colorKey: string, sizeLabel: string, direction: 1 | -1) => {
    setPieceCounts((previous) => {
      const perColor = { ...(previous[colorKey] ?? {}) };
      const next = Math.max(0, (perColor[sizeLabel] ?? 0) + direction * step);
      if (next === 0) delete perColor[sizeLabel]; else perColor[sizeLabel] = next;
      return { ...previous, [colorKey]: perColor };
    });
  };

  const toggleColor = (label: string) => {
    setSelectedColors((previous) => {
      if (previous.includes(label)) {
        return previous.length > 1 ? previous.filter((entry) => entry !== label) : previous;
      }
      return [...previous, label];
    });
    setViewingColor(label);
  };

  const onAdd = async () => {
    const variantNameOf = (group: ZsourcingVariantGroup | null): string | null => group?.name ?? null;
    for (const line of orderLines) {
      const variantLabel = [
        line.colorLabel ? `${variantNameOf(colorGroup)}: ${line.colorLabel}` : null,
        line.sizeLabel ? `${variantNameOf(sizeGroup)}: ${line.sizeLabel}` : null,
      ].filter(Boolean).join(' · ');
      await addZsourcingLine({
        offerId: view.offerId,
        title: view.title,
        imageUrl: line.variantImage ?? gallery[0] ?? null,
        productUrl: view.productUrl,
        supplier: view.supplier.name,
        variantLabel,
        color: line.color,
        size: line.size,
        quantity: line.quantity,
        moq,
        unitPriceCny: line.unitPriceCny,
        skuId: line.skuId,
        variantImage: line.variantImage,
      });
    }
    setAddedNote(orderLines.length > 1
      ? zsT('zs.item.piecesTotal', { n: totalPieces })
      : zsT('zs.item.addedCart', { qty: effectiveQuantity, price: unitPrice ?? 0 }));
    noteTimers.current.push(setTimeout(() => setAddedNote(null), 2500));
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
  const detailImages = view.descriptionImages;

  return (
    <AppScreen scroll={false}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 1 — المعرض + بحث مشابه بالصورة (رحلة المعتمدة) */}
        <View>
          <SwipeGallery
            images={gallery}
            height={280}
            index={galleryIndex}
            onIndexChange={setGalleryIndex}
            unavailableKey="zs.card.noImage"
          />
          {gallery.length > 1 ? (
            <View testID="zs-thumbs" style={styles.thumbs}>
              {gallery.map((uri, position) => (
                <Pressable
                  key={`${uri}-${position}`}
                  testID={`zs-thumb-${position}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${position + 1}`}
                  onPress={() => setGalleryIndex(position)}
                  style={[styles.thumb, galleryIndex === position ? { borderColor: palette.seal, borderWidth: 2 } : { borderColor: palette.line, borderWidth: StyleSheet.hairlineWidth }]}
                >
                  <AppImage uri={uri} style={styles.thumbImage} recyclingKey={`zs-thumb-${uri.slice(-20)}-${position}`} decorative />
                </Pressable>
              ))}
            </View>
          ) : null}
          {gallery[0] ? (
            <>
              <Pressable
                testID="zs-zoom-open"
                accessibilityRole="button"
                accessibilityLabel={zsT('zs.item.zoom')}
                onPress={() => setZoomVisible(true)}
                style={[styles.zoomBtn, { backgroundColor: veil(0.7) }]}
              >
                <Ionicons name="expand-outline" size={theme.iconSize.md} color={palette.ink} />
              </Pressable>
              <Pressable
                testID="zs-similar"
                accessibilityRole="button"
                accessibilityLabel={zsT('zs.search.similar')}
                onPress={() => router.push({ pathname: '/zsourcing', params: { similarImage: gallery[0] } })}
                style={[styles.similarBtn, { backgroundColor: veil(0.7) }]}
              >
                <Ionicons name="search-outline" size={theme.iconSize.md} color={palette.ink} />
              </Pressable>
            </>
          ) : null}
        </View>

        <View style={styles.priceBand}>
          {/* العنوان النظيف (قصّ 60–80 + إزالة الحشو — أمر 05/12) والترجمة تحته. */}
          <AppText variant="h3" style={{ color: palette.ink }}>{normalizeTitle(view.titleTranslation ?? view.title)}</AppText>
          {view.titleTranslation ? (
            <AppText variant="caption" style={{ color: palette.muted, marginTop: 4 }}>
              {normalizeTitle(view.title)}
              {' — '}
              {zsT('zs.item.providerTranslation')}
            </AppText>
          ) : null}
          {view.productUrl ? (
            <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(view.productUrl!)} style={styles.originalLink}>
              <AppText variant="caption" style={{ color: palette.indigo }}>{zsT('zs.item.originalLink')} ↗</AppText>
            </Pressable>
          ) : null}
          <SectionTitle label={zsT('zs.item.sectionPricing')} />
          {/* الحريف يرى الدينار فقط (أمر 05/12) — fx غائب ⇒ يُعلَن غياب السعر بصدق. */}
          {unitTnd ? (
            <AppText variant="h2" style={{ color: palette.seal }}>{unitTnd}</AppText>
          ) : (
            <AppText variant="bodyStrong" style={{ color: palette.ink }}>
              {unitPrice !== null ? zsT('zs.card.fxUnavailable') : zsT('zs.card.priceUnavailable')}
            </AppText>
          )}
          {/* شرائح الأسعار الحقيقية بالدينار — الغائب يُعلن (zs.item.noTier). */}
          {view.tiers.length > 0 ? (
            <View style={styles.tierRow}>
              {view.tiers.map((tier, index) => {
                const active = unitPrice !== null && unitPriceFor(totalPieces, view.tiers, view.startingPrice) === tier.price;
                const rangeLabel = tier.max !== null ? `${tier.min}–${tier.max}` : `≥ ${tier.min}`;
                const priceLabel = tndPriceLabel(tier.price, fxTnd) ?? '—';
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

        {/* المتغيرات من حقول المزوّد — الغائب غائب. */}
        {view.variants.length > 0 ? (
          <View style={styles.sectionPad}>
            <SectionTitle label={zsT('zs.item.sectionVariants')} />
            {colorGroup ? (
              <View style={styles.variantGroup}>
                <AppText variant="caption" style={{ color: palette.muted }}>{colorGroup.name}</AppText>
                <View style={styles.variantOptions}>
                  {colorGroup.options.map((option) => {
                    const selected = selectedColors.includes(option.label);
                    const viewing = viewingColor === option.label;
                    return (
                      <Pressable
                        key={option.label}
                        testID={`zs-variant-${colorGroup.name}-${option.label}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => toggleColor(option.label)}
                        style={[styles.swatch, { borderColor: viewing ? palette.seal : selected ? palette.seal : palette.line, borderWidth: viewing ? 2 : StyleSheet.hairlineWidth, backgroundColor: palette.surface }]}
                      >
                        {option.image ? <AppImage uri={option.image} style={styles.swatchImage} decorative /> : null}
                        <AppText variant="caption" numberOfLines={1} style={{ color: selected ? palette.seal : palette.ink }}>{option.label}</AppText>
                      </Pressable>
                    );
                  })}
                </View>
                <AppText variant="caption" style={{ color: palette.muted }}>{zsT('zs.item.piecesTotal', { n: totalPieces })}</AppText>
              </View>
            ) : null}
            {sizeGroup ? (
              <View style={styles.variantGroup}>
                <AppText variant="caption" style={{ color: palette.muted }}>{sizeGroup.name}</AppText>
                <View style={styles.sizeRows}>
                  {sizeGroup.options.map((option) => {
                    const colorKey = colorGroup ? (viewingColor ?? '') : SINGLE_COLOR_KEY;
                    const qty = (pieceCounts[colorKey] ?? {})[option.label] ?? 0;
                    const stockLabel = option.stock !== null ? zsT('zs.item.stock', { n: option.stock }) : null;
                    return (
                      <View key={option.label} testID={`zs-size-row-${option.label}`} style={[styles.sizeRow, { borderColor: palette.line, backgroundColor: palette.surface }]}>
                        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <AppText variant="body" numberOfLines={1} style={{ color: palette.ink }}>{option.label}</AppText>
                          {stockLabel ? <AppText variant="caption" style={{ color: palette.muted }}>{stockLabel}</AppText> : null}
                        </View>
                        <Pressable
                          testID={`zs-size-minus-${option.label}`}
                          accessibilityRole="button"
                          accessibilityLabel={zsT('zs.item.qtyDecrease')}
                          onPress={() => changePieces(colorKey, option.label, -1)}
                          style={[styles.sizeQtyBtn, { borderColor: palette.line }]}
                        >
                          <AppText variant="bodyStrong" style={{ color: palette.ink }}>−</AppText>
                        </Pressable>
                        <AppText testID={`zs-size-count-${option.label}`} variant="bodyStrong" style={{ minWidth: 24, textAlign: 'center', color: qty > 0 ? palette.seal : palette.muted }}>{qty}</AppText>
                        <Pressable
                          testID={`zs-size-plus-${option.label}`}
                          accessibilityRole="button"
                          accessibilityLabel={zsT('zs.item.qtyFor', { label: option.label })}
                          onPress={() => changePieces(colorKey, option.label, 1)}
                          style={[styles.sizeQtyBtn, { borderColor: palette.line }]}
                        >
                          <AppText variant="bodyStrong" style={{ color: palette.ink }}>+</AppText>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : null}
            {chipGroups.map((group) => (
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

        {/* بلا مقاسات: عدّاد الكمية الموحّد (السلوك المعتمد) — مع مقاسات العدّادات تحل محله. */}
        {!sizeGroup ? (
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
          </View>
        ) : null}
        {belowMoq ? (
          <View testID="zs-moq-warning" style={[styles.moqWarningWrap, { paddingHorizontal: 16 }]}>
            <View style={[styles.moqWarning, { backgroundColor: palette.sealSoft }]}>
              <AppText variant="caption" style={{ color: palette.seal }}>{zsT('zs.item.moqWarning', { moq: moq ?? 1 })}</AppText>
            </View>
          </View>
        ) : null}
        <View style={[styles.totalRow, { paddingHorizontal: 16 }]}>
          <AppText variant="body" style={{ color: palette.muted }}>
            {`${zsT('zs.item.unitHeader')} : ${unitTnd ?? '—'}${unitTndApprox ? ` (${unitTndApprox.replace('≈ ', '')})` : ''}`}
          </AppText>
          <AppText testID="zs-line-total" variant="bodyStrong" style={{ color: palette.ink }}>
            {`${zsT('zs.item.total')} : ${totalTnd ?? '—'}`}
          </AppText>
        </View>

        {/* 2 — التبويبان السفليان (أمر المالك: بدل التكديس العشوائي). */}
        <View style={[styles.tabBar, { marginTop: 16 }]}>
          {([['specs', 'zs.item.tabSpecs'], ['details', 'zs.item.tabDetails']] as const).map(([id, key]) => {
            const active = detailTab === id;
            return (
              <Pressable
                key={id}
                testID={`zs-tab-${id}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setDetailTab(id)}
                style={styles.tabItem}
              >
                <AppText variant={active ? 'bodyStrong' : 'body'} style={{ color: active ? palette.ink : palette.muted }}>{zsT(key)}</AppText>
                {active ? <View style={[styles.tabUnderline, { backgroundColor: palette.seal }]} /> : null}
              </Pressable>
            );
          })}
        </View>
        {detailTab === 'specs' ? (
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
            {cleanDescription ? (
              <View style={{ marginTop: 12 }}>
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
        ) : (
          <View style={styles.sectionPad}>
            <SectionTitle label={zsT('zs.item.sectionAbout')} />
            {detailImages.length > 0 ? (
              <View testID="zs-detail-images">
                {detailImages.map((uri, position) => (
                  <AppImage
                    key={`${uri.slice(-24)}-${position}`}
                    uri={uri}
                    style={styles.detailImage}
                    recyclingKey={`zs-detail-${uri.slice(-24)}-${position}`}
                    decorative
                  />
                ))}
              </View>
            ) : (
              <AppText variant="caption" style={{ color: palette.muted }}>{zsT('zs.item.detailsUnavailable')}</AppText>
            )}
          </View>
        )}

        {/* Similaires — إطلاق صريح حصراً (قرار المالك 29/11). */}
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
      </ScrollView>

      {shareNote ? (
        <AppText testID="zs-share-note" variant="caption" style={[styles.shareNote, { backgroundColor: palette.surface, borderColor: palette.line }]}>
          {shareNote}
        </AppText>
      ) : null}
      {addedNote ? (
        <AppText testID="zs-added-note" variant="caption" style={[styles.shareNote, { bottom: 96, backgroundColor: palette.jade, borderColor: palette.jade }]}>
          {addedNote}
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
          label={orderLines.length > 1
            ? zsT('zs.item.multiAdd', { n: orderLines.length })
            : addedNote ? zsT('zs.item.addedCart', { qty: effectiveQuantity, price: unitPrice ?? 0 }) : zsT('zs.item.addCart')}
          onPress={() => void onAdd()}
          style={{ flex: 1 }}
        />
      </View>

      <ZsImageViewer visible={zoomVisible} images={gallery} index={galleryIndex} onClose={() => setZoomVisible(false)} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 96 },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, marginTop: 8 },
  thumb: { width: 52, height: 52, borderRadius: RADIUS.sm, overflow: 'hidden' },
  thumbImage: { width: '100%', height: '100%' },
  zoomBtn: { position: 'absolute', top: 10, left: 10, width: 44, height: 44, borderRadius: RADIUS.full, alignItems: 'center', justifyContent: 'center' },
  similarBtn: { position: 'absolute', top: 10, right: 10, width: 44, height: 44, borderRadius: RADIUS.full, alignItems: 'center', justifyContent: 'center' },
  priceBand: { paddingHorizontal: 16, marginTop: 10, gap: 8 },
  tierRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tierCard: { flexGrow: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.sm, paddingVertical: 8, paddingHorizontal: 10, alignItems: 'center' },
  originalLink: { marginTop: 4 },
  sectionPad: { paddingHorizontal: 16, marginTop: 8 },
  variantGroup: { marginTop: 10, gap: 6 },
  variantOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: RADIUS.sm, paddingHorizontal: 8, paddingVertical: 6 },
  swatchImage: { width: 28, height: 28, borderRadius: RADIUS.xs },
  sizeRows: { gap: 8 },
  sizeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 8 },
  sizeQtyBtn: { width: 32, height: 32, borderRadius: RADIUS.sm, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  variantChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 6 },
  variantThumb: { width: 20, height: 20, borderRadius: RADIUS.xs },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qtyBtn: { width: 40, height: 40, borderRadius: RADIUS.sm, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  moqWarningWrap: { marginTop: 8 },
  moqWarning: { padding: 8, borderRadius: RADIUS.sm },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, flexWrap: 'wrap', gap: 6 },
  tabBar: { flexDirection: 'row', paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'transparent' },
  tabItem: { marginRight: 16, paddingVertical: 8, alignItems: 'center' },
  tabUnderline: { marginTop: 4, width: 36, height: 3, borderRadius: RADIUS.xs },
  specTable: { borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.sm, overflow: 'hidden' },
  specRow: { flexDirection: 'row', gap: 10, paddingVertical: 8, paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  specName: { width: 110 },
  detailImage: { width: '100%', aspectRatio: 1, marginBottom: 10, borderRadius: RADIUS.sm, backgroundColor: 'transparent' },
  similarGrid: { flexDirection: 'row', gap: ZS_METRICS.cardGap, alignItems: 'flex-start', marginTop: 10 },
  gcol: { flex: 1, gap: ZS_METRICS.cardGap },
  dbar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
  dbarShare: { width: 46, height: 46, borderRadius: RADIUS.md, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  shareNote: { position: 'absolute', bottom: 78, left: 16, right: 16, padding: 8, borderRadius: RADIUS.sm, borderWidth: StyleSheet.hairlineWidth, textAlign: 'center' },
});

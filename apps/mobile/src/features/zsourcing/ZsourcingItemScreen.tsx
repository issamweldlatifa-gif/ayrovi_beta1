/**
 * Z Sourcing — صفحة التفاصيل (تصميم A+ المعتمد من المالك 28/11 — ثلاثة تبويبات
 * مثل Alibaba: Aperçu / Détails / Autres produits):
 * Aperçu: معرض + شريط صور مصغّرة + زر «بحث مشابه» + شرائح أسعار + خيارات.
 * Détails: جدول مواصفات من حقول المزوّد + وصف نصّي نظيف بلا HTML خام.
 * Autres produits: بطاقة المورّد بحقوله الفعلية — التوصيات الغائبة تُعلَن غائبة.
 */
import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';

import { fetchZsourcingItem } from '@/api/zsourcing';
import { AppImage } from '@/design/appImage';
import { AppScreen } from '@/design/layout';
import { LoadingBlock } from '@/design/states';
import { RADIUS, veil } from '@/design/tokens.mobile';
import { useTheme } from '@/design/theme';
import { AppText, Button } from '@/design/ui';
import { useT } from '@/i18n';

import { formatCny, mapZsourcingFailure, moqFromView, quantityWarning, selectedVariantState, stripHtml, unitPriceFor } from './model';
import { addZsourcingLine } from './sourcingCart';
import { SwipeGallery } from './SwipeGallery';

type DetailTab = 'overview' | 'details' | 'others';

function SectionTitle({ label }: { label: string }) {
  const theme = useTheme();
  return <AppText variant="bodyStrong" style={{ color: theme.colors.ink, marginTop: 16, marginBottom: 6 }}>{label}</AppText>;
}

export function ZsourcingItemScreen() {
  const theme = useTheme();
  const t = useT();
  const params = useLocalSearchParams<{ offerId?: string }>();
  const offerId = typeof params.offerId === 'string' ? params.offerId : '';

  const [tab, setTab] = useState<DetailTab>('overview');
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState<number | null>(null);
  const [added, setAdded] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [leadImage, setLeadImage] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['zsourcing', 'item', offerId],
    enabled: offerId !== '',
    queryFn: () => fetchZsourcingItem(offerId),
  });

  const view = query.data?.view ?? null;
  const moq = useMemo(() => (view ? moqFromView(view) : null), [view]);
  const effectiveQuantity = quantity ?? (moq !== null ? moq : 1);
  const variantState = useMemo(() => (view ? selectedVariantState(view, selection) : { image: null, price: null }), [view, selection]);
  const unitPrice = view ? variantState.price ?? unitPriceFor(effectiveQuantity, view.tiers, view.startingPrice) : null;
  const total = unitPrice !== null ? Math.round(unitPrice * effectiveQuantity * 100) / 100 : null;
  const belowMoq = quantityWarning(effectiveQuantity, moq);
  const gallery = useMemo(() => {
    if (!view) return [] as string[];
    const base = variantState.image ? [variantState.image, ...view.gallery.filter((uri) => uri !== variantState.image)] : view.gallery;
    return leadImage && base.includes(leadImage) ? [leadImage, ...base.filter((uri) => uri !== leadImage)] : base;
  }, [view, variantState.image, leadImage]);
  const cleanDescription = useMemo(() => (view?.description ? stripHtml(view.description) : ''), [view]);

  if (!offerId) return <AppScreen scroll><AppText variant="caption">{t('zs.item.unavailable')}</AppText></AppScreen>;
  if (query.isLoading) return <AppScreen scroll><LoadingBlock /></AppScreen>;
  if (query.isError || !view) {
    const failure = mapZsourcingFailure(query.error);
    const message = failure.kind === 'generic' ? t('zs.error.generic', { code: failure.code })
      : failure.kind === 'rateLimit' ? t('zs.error.rateLimit')
      : failure.kind === 'notConfigured' ? t('zs.error.notConfigured')
      : t('zs.error.generic', { code: 'ZS_ITEM' });
    return (
      <AppScreen scroll>
        <View testID="zs-item-failure" style={{ padding: 16 }}>
          <AppText variant="caption">{message}</AppText>
          <Button label={t('zs.search.action')} tone="quiet" onPress={() => void query.refetch()} />
        </View>
      </AppScreen>
    );
  }

  const priceFallback = unitPrice !== null ? formatCny(unitPrice) : '—';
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
    setTimeout(() => setAdded(false), 2500);
  };

  const tabs: { id: DetailTab; label: string }[] = [
    { id: 'overview', label: t('zs.tabs.overview') },
    { id: 'details', label: t('zs.tabs.details') },
    { id: 'others', label: t('zs.tabs.others') },
  ];

  return (
    <AppScreen scroll>
      <View style={styles.tabBar}>
        {tabs.map((entry) => {
          const active = tab === entry.id;
          return (
            <Pressable
              key={entry.id}
              testID={`zs-tab-${entry.id}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setTab(entry.id)}
              style={[styles.tabItem, { borderBottomColor: active ? theme.colors.ink : 'transparent' }]}
            >
              <AppText variant={active ? 'bodyStrong' : 'body'} style={{ color: active ? theme.colors.ink : theme.colors.muted }}>{entry.label}</AppText>
            </Pressable>
          );
        })}
      </View>

      {tab === 'overview' ? (
        <>
          {/* 1 — Product Gallery + بحث مشابه */}
          <View>
            <SwipeGallery images={gallery} height={280} unavailableKey="zs.card.noImage" />
            {gallery[0] ? (
              <Pressable
                testID="zs-similar"
                accessibilityRole="button"
                accessibilityLabel={t('zs.search.similar')}
                onPress={() => router.push({ pathname: '/zsourcing', params: { similarImage: gallery[0] } })}
                style={[styles.similarBtn, { backgroundColor: theme.colors.surface, borderColor: theme.colors.lineControl }]}
              >
                <Ionicons name="search-outline" size={theme.iconSize.sm} color={theme.colors.ink} />
              </Pressable>
            ) : null}
          </View>
          {gallery.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbRow} testID="zs-thumbs">
              {gallery.slice(0, 8).map((uri, position) => (
                <Pressable key={uri} accessibilityRole="button" accessibilityLabel={`${t('zs.item.sectionGallery')} ${position + 1}`} onPress={() => setLeadImage(uri)}>
                  <View style={[styles.thumb, { borderColor: gallery[0] === uri ? theme.colors.ink : 'transparent' }]}>
                    <AppImage uri={uri} style={styles.thumbImage} recyclingKey={`zs-thumb-${uri.slice(-20)}`} decorative />
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}

          {/* 2 — Product Information */}
          <SectionTitle label={t('zs.item.sectionInfo')} />
          <AppText variant="bodyStrong">{view.title}</AppText>
          {view.titleTranslation ? (
            <AppText variant="caption" color={theme.colors.muted}>{view.titleTranslation} — {t('zs.item.providerTranslation')}</AppText>
          ) : null}
          {view.categoryPath ? <AppText variant="caption">#{view.categoryPath}</AppText> : null}
          {view.cargoNumber ? <AppText variant="caption">SKU: {view.cargoNumber}</AppText> : null}
          {view.soldOut ? <AppText variant="caption" style={{ color: theme.status.danger.fg }}>{t('zs.item.soldOut')}</AppText> : null}
          {view.productUrl ? (
            <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(view.productUrl!)}>
              <AppText variant="caption" style={{ textDecorationLine: 'underline' }}>{t('zs.item.originalLink')} ↗</AppText>
            </Pressable>
          ) : null}

          {/* 3 — Pricing (شرائح حقيقية كبطاقات أفقية مثل التصميم المعتمد) */}
          <SectionTitle label={t('zs.item.sectionPricing')} />
          {view.tiers.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tierCards}>
              {view.tiers.map((tier) => (
                <View key={`${tier.min}-${tier.max ?? '∞'}`} style={[styles.tierCard, { backgroundColor: theme.colors.elevatedSurface }]}>
                  <AppText variant="bodyStrong">{tier.price !== null ? `¥${formatCny(tier.price)}` : t('zs.item.unavailable')}</AppText>
                  <AppText variant="caption" color={theme.colors.muted}>{tier.max !== null ? `${tier.min}–${tier.max}` : `${tier.min}+`}</AppText>
                </View>
              ))}
            </ScrollView>
          ) : (
            <AppText variant="caption" color={theme.colors.muted}>
              {view.startingPrice !== null ? `¥${formatCny(view.startingPrice)}` : t('zs.item.noTier')}
            </AppText>
          )}

          {/* 4 — Variants */}
          {view.variants.length > 0 ? (
            <>
              <SectionTitle label={t('zs.item.sectionVariants')} />
              {view.variants.map((group) => (
                <View key={group.name} style={{ marginBottom: 8 }}>
                  <AppText variant="caption" color={theme.colors.muted}>{group.name}</AppText>
                  <View style={styles.chipRow}>
                    {group.options.map((option) => {
                      const active = selection[group.name] === option.label;
                      return (
                        <Pressable
                          key={option.label}
                          testID={`zs-variant-${group.name}-${option.label}`}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          onPress={() => setSelection((previous) => ({ ...previous, [group.name]: option.label }))}
                          style={[styles.variantChip, { borderColor: active ? theme.colors.ink : theme.colors.lineControl, backgroundColor: active ? theme.colors.accentSoft : 'transparent' }]}
                        >
                          <AppText variant="caption">{option.label}</AppText>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </>
          ) : null}
        </>
      ) : null}

      {tab === 'details' ? (
        <>
          {/* 5 — جدول المواصفات من حقول المزوّد — الغائب يُعلَن غائباً */}
          <SectionTitle label={t('zs.item.sectionSpecs')} />
          {view.attributes.length > 0 ? (
            <View testID="zs-spec-table" style={[styles.specTable, { borderColor: theme.colors.lineControl }]}>
              {view.attributes.map((attr) => (
                <View key={`${attr.name}=${attr.value}`} style={[styles.specRow, { borderBottomColor: theme.colors.lineControl }]}>
                  <AppText variant="caption" color={theme.colors.muted} style={styles.specName}>{attr.name}</AppText>
                  <AppText variant="caption" style={styles.specValue}>{attr.value}</AppText>
                </View>
              ))}
            </View>
          ) : (
            <AppText variant="caption" color={theme.colors.muted}>{t('zs.item.noSpecs')}</AppText>
          )}

          {/* 6 — وصف نظيف بلا HTML خام (شكوى المالك 28/11) */}
          {cleanDescription ? (
            <>
              <SectionTitle label={t('zs.item.sectionAbout')} />
              <AppText
                variant="caption"
                color={theme.colors.muted}
                numberOfLines={descriptionExpanded ? undefined : 8}
                testID="zs-description"
              >
                {cleanDescription}
              </AppText>
              <Pressable testID="zs-desc-toggle" accessibilityRole="button" onPress={() => setDescriptionExpanded(!descriptionExpanded)}>
                <AppText variant="caption" style={{ color: theme.colors.accent, marginTop: 4 }}>
                  {descriptionExpanded ? t('zs.item.seeLess') : t('zs.item.seeMore')}
                </AppText>
              </Pressable>
            </>
          ) : null}
        </>
      ) : null}

      {tab === 'others' ? (
        <>
          {/* 7 — المورّد بحقوله الفعلية حصراً */}
          <SectionTitle label={t('zs.item.sectionSupplier')} />
          <View style={[styles.supplierCard, { backgroundColor: theme.colors.elevatedSurface }]}>
            <AppText variant="bodyStrong">{view.supplier.name ?? t('zs.item.unavailable')}</AppText>
            <AppText variant="caption" color={theme.colors.muted}>
              {view.supplier.location ? `${view.supplier.location} · ` : ''}{view.supplier.rating ?? ''}
            </AppText>
            {view.tradeScore ? <AppText variant="caption" color={theme.colors.muted}>tradeScore: {view.tradeScore}</AppText> : null}
            {view.categoryPath ? <AppText variant="caption">#{view.categoryPath}</AppText> : null}
            {view.cargoNumber ? <AppText variant="caption">SKU: {view.cargoNumber}</AppText> : null}
          </View>
          <AppText testID="zs-reco-unavailable" variant="caption" color={theme.colors.muted} style={{ marginTop: 12 }}>
            {t('zs.item.recoUnavailable')}
          </AppText>
        </>
      ) : null}

      {/* الكمية + الإضافة — أسفل كل التبويبات كما في التصميم المعتمد */}
      <SectionTitle label={t('zs.item.sectionQuantity')} />
      <View style={styles.quantityRow}>
        <Pressable testID="zs-qty-minus" accessibilityRole="button" accessibilityLabel={t('zs.item.qtyDecrease')} onPress={() => setQuantity(Math.max(1, effectiveQuantity - 1))} style={styles.qtyBtn}>
          <Ionicons name="remove-outline" size={theme.iconSize.sm} color={theme.colors.ink} />
        </Pressable>
        <AppText testID="zs-qty-value" variant="bodyStrong">{effectiveQuantity}</AppText>
        <Pressable testID="zs-qty-plus" accessibilityRole="button" accessibilityLabel={t('zs.item.qtyIncrease')} onPress={() => setQuantity(effectiveQuantity + 1)} style={styles.qtyBtn}>
          <Ionicons name="add-outline" size={theme.iconSize.sm} color={theme.colors.ink} />
        </Pressable>
        <AppText variant="caption" color={theme.colors.muted}>MOQ: {moq ?? t('zs.item.unavailable')}</AppText>
      </View>
      {belowMoq ? <AppText testID="zs-moq-warning" variant="caption" style={{ color: theme.status.danger.fg }}>{t('zs.item.moqWarning', { moq: String(moq) })}</AppText> : null}
      <View style={styles.quantityRow}>
        <AppText variant="caption">{t('zs.item.unitHeader')}: {unitPrice !== null ? `¥${formatCny(unitPrice)}` : t('zs.item.unavailable')}</AppText>
        <AppText testID="zs-line-total" variant="bodyStrong">{t('zs.item.total')}: {total !== null ? `¥${formatCny(total)}` : t('zs.item.unavailable')} (CNY)</AppText>
      </View>

      <View style={{ marginTop: 16, marginBottom: 32 }}>
        <Button testID="zs-item-add" label={added ? t('zs.item.addedCart', { qty: effectiveQuantity, price: priceFallback }) : t('zs.item.addCart')} tone="commerce" block onPress={() => void onAdd()} />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  tabBar: { flexDirection: 'row', gap: 24, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: veil(0.08), marginBottom: 8 },
  tabItem: { paddingVertical: 10, borderBottomWidth: 2.5 },
  similarBtn: { position: 'absolute', top: 10, right: 10, width: 36, height: 36, borderRadius: RADIUS.full, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  thumbRow: { gap: 8, paddingVertical: 8 },
  thumb: { borderWidth: 1.6, borderRadius: RADIUS.sm, overflow: 'hidden' },
  thumbImage: { width: 44, height: 44 },
  tierCards: { gap: 8, paddingVertical: 4 },
  tierCard: { borderRadius: RADIUS.md, paddingVertical: 10, paddingHorizontal: 16, minWidth: 120 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  variantChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.full, borderWidth: StyleSheet.hairlineWidth },
  specTable: { borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.md, overflow: 'hidden' },
  specRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  specName: { width: 130 },
  specValue: { flex: 1 },
  supplierCard: { borderRadius: RADIUS.md, padding: 12, gap: 4 },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  qtyBtn: { width: 34, height: 34, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
});

/**
 * Z Sourcing — صفحة التفاصيل (الأمر §6 حرفياً، الأقسام بالترتيب):
 * معرض كبير → معلومات المنتج → الأسعار (شرائح حقيقية لا مُختلعة) → الخيارات
 * (تغيّر الصورة والسعر عند توفر البيانات) → الكمية (MOQ + تنبيه + الإجمالي)
 * → المورّد (الفعلي من غير المتوفر). ثم الإضافة إلى سلة التوريد.
 */
import { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';

import { fetchZsourcingItem } from '@/api/zsourcing';
import { AppScreen } from '@/design/layout';
import { LoadingBlock } from '@/design/states';
import { RADIUS } from '@/design/tokens.mobile';
import { useTheme } from '@/design/theme';
import { AppText, Button } from '@/design/ui';
import { useT } from '@/i18n';

import { formatCny, mapZsourcingFailure, moqFromView, quantityWarning, selectedVariantState, unitPriceFor } from './model';
import { addZsourcingLine } from './sourcingCart';
import { SwipeGallery } from './SwipeGallery';

function SectionTitle({ label }: { label: string }) {
  const theme = useTheme();
  return <AppText variant="bodyStrong" style={{ color: theme.colors.ink, marginTop: 16, marginBottom: 6 }}>{label}</AppText>;
}

export function ZsourcingItemScreen() {
  const theme = useTheme();
  const t = useT();
  const params = useLocalSearchParams<{ offerId?: string }>();
  const offerId = typeof params.offerId === 'string' ? params.offerId : '';

  const [selection, setSelection] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState<number | null>(null);
  const [added, setAdded] = useState(false);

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
    return variantState.image ? [variantState.image, ...view.gallery.filter((uri) => uri !== variantState.image)] : view.gallery;
  }, [view, variantState.image]);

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

  return (
    <AppScreen scroll>
      {/* 1 — Product Gallery */}
      <AppText variant="caption" color={theme.colors.muted}>{t('zs.item.sectionGallery')}</AppText>
      <SwipeGallery images={gallery} height={300} unavailableKey="zs.card.noImage" />

      {/* 2 — Product Information */}
      <SectionTitle label={t('zs.item.sectionInfo')} />
      <AppText variant="bodyStrong">{view.title}</AppText>
      {view.titleTranslation ? (
        <AppText variant="caption" color={theme.colors.muted}>{view.titleTranslation} — {t('zs.item.providerTranslation')}</AppText>
      ) : null}
      {view.description ? <AppText variant="caption" color={theme.colors.muted}>{view.description}</AppText> : null}
      {view.categoryPath ? <AppText variant="caption">#{view.categoryPath}</AppText> : null}
      {view.cargoNumber ? <AppText variant="caption">SKU: {view.cargoNumber}</AppText> : null}
      {view.soldOut ? <AppText variant="caption" style={{ color: theme.status.danger.fg }}>{t('zs.item.soldOut')}</AppText> : null}
      {view.productUrl ? (
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(view.productUrl!)}>
          <AppText variant="caption" style={{ textDecorationLine: 'underline' }}>{t('zs.item.originalLink')} ↗</AppText>
        </Pressable>
      ) : null}

      {/* 3 — Pricing (شرائح حقيقية) */}
      <SectionTitle label={t('zs.item.sectionPricing')} />
      {view.tiers.length > 0 ? (
        <View style={[styles.tierTable, { borderColor: theme.colors.lineControl }]}>
          <View style={styles.tierRow}>
            <AppText variant="caption" color={theme.colors.muted}>{t('zs.item.qtyHeader')}</AppText>
            <AppText variant="caption" color={theme.colors.muted}>{t('zs.item.unitHeader')}</AppText>
          </View>
          {view.tiers.map((tier) => (
            <View key={`${tier.min}-${tier.max ?? '∞'}`} style={styles.tierRow}>
              <AppText variant="body">{tier.max !== null ? `${tier.min}–${tier.max}` : `${tier.min}+`}</AppText>
              <AppText variant="body">{tier.price !== null ? `¥${formatCny(tier.price)}` : t('zs.item.unavailable')}</AppText>
            </View>
          ))}
        </View>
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

      {/* 5 — Quantity */}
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

      {/* 6 — Supplier */}
      <SectionTitle label={t('zs.item.sectionSupplier')} />
      <AppText variant="body">{view.supplier.name ?? t('zs.item.unavailable')}</AppText>
      <AppText variant="caption" color={theme.colors.muted}>
        {view.supplier.location ? `${view.supplier.location} · ` : ''}{view.supplier.rating ? `${view.supplier.rating}` : ''}
      </AppText>
      {view.tradeScore ? <AppText variant="caption" color={theme.colors.muted}>tradeScore: {view.tradeScore}</AppText> : null}

      <View style={{ marginTop: 16, marginBottom: 32 }}>
        <Button testID="zs-item-add" label={added ? t('zs.item.addedCart', { qty: effectiveQuantity, price: priceFallback }) : t('zs.item.addCart')} tone="commerce" block onPress={() => void onAdd()} />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  tierTable: { borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.md, overflow: 'hidden' },
  tierRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  variantChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.full, borderWidth: StyleSheet.hairlineWidth },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  qtyBtn: { width: 34, height: 34, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
});

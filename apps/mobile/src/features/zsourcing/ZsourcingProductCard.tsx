/**
 * Z Sourcing — بطاقة نتائج v3 (هوية v3 المعتمدة من المالك 29/11): صورة بنسبة
 * حرة (إيقاع Masonry) + شارة «Usine vérifiée» من sellerIdentities الموثّقة +
 * سعر بختم v3 الأحمر + تقريب ≈TND بسعر الصرف من الخادم + MOQ + مبيعات مختصرة
 * + سطر المورّد. كل حقل من الحقول المستخرَجة حصراً — الغائب يُعلَن غائباً.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import type { ZsourcingItem } from '@/api/zsourcing';
import { AppImage } from '@/design/appImage';
import { RADIUS, veil } from '@/design/tokens.mobile';
import { useTheme } from '@/design/theme';
import { AppText } from '@/design/ui';

import { buildCardVM, formatCny, salesShort, tndApproxLabel, zsLayoutRatio } from './model';
import { ZS_METRICS, zsPalette } from './zsTheme';
import { zsT } from './zsT';

export function ZsourcingProductCard({ item, onOpenDetails, onAddToCart, tndPerCny = null, ratio }: {
  item: ZsourcingItem;
  onOpenDetails: (offerId: string) => void;
  onAddToCart: (item: ZsourcingItem) => void;
  /** سعر الصرف المرجعي المرفق من الخادم — غائب ⇒ سطر ≈TND يُخفى بصدق. */
  tndPerCny?: number | null;
  /** نسبة الصورة من Masonry (zsLayoutRatio) — تُحسب هنا إن لم تُمرَّر. */
  ratio?: number;
}) {
  const theme = useTheme();
  const vm = buildCardVM(item);
  const [added, setAdded] = useState(false);
  /* تنظيف مؤقّت الحالة عند التفكيك — وإلا بقي مقبض مفتوح يمنع خروج jest في CI. */
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (addedTimer.current) clearTimeout(addedTimer.current); }, []);
  const palette = zsPalette(theme.mode === 'dark');

  const image = vm.gallery[0] ?? null;
  const aspect = ratio ?? zsLayoutRatio(vm.offerId);
  const tnd = tndApproxLabel(vm.priceCny, tndPerCny);
  const soldShort = salesShort(vm.soldCountLabel === null ? null : Number(vm.soldCountLabel));
  const sellerIdentities = typeof item.raw?.sellerIdentities === 'string' && item.raw.sellerIdentities.trim()
    ? item.raw.sellerIdentities.trim()
    : (Array.isArray(item.raw?.sellerIdentities) && item.raw.sellerIdentities.length ? String(item.raw.sellerIdentities[0]) : null);
  const verified = sellerIdentities !== null;

  return (
    <View testID={`zs-card-${vm.offerId}`} style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
      <Pressable testID={`zs-details-${vm.offerId}`} accessibilityRole="button" onPress={() => onOpenDetails(vm.offerId)}>
        <View style={[styles.imageWrap, { backgroundColor: palette.skA }, aspect ? { aspectRatio: aspect } : null]}>
          {image ? (
            <AppImage uri={image} style={styles.image} recyclingKey={`zs-card-${vm.offerId}`} decorative />
          ) : (
            <View testID="zs-gallery-empty" style={styles.imagePlaceholder}>
              <Ionicons name="image-outline" size={theme.iconSize.lg} color={palette.muted} />
              <AppText variant="caption" style={{ textAlign: 'center', color: palette.muted }}>{zsT('zs.card.noImage')}</AppText>
            </View>
          )}
          {vm.gallery.length > 1 ? (
            <View style={[styles.countBadge, { backgroundColor: veil(0.55) }]}>
              <AppText variant="caption" style={{ color: palette.surface }}>{vm.gallery.length}</AppText>
            </View>
          ) : null}
          {verified ? (
            <View testID={`zs-verified-${vm.offerId}`} style={[styles.badge, { backgroundColor: palette.jade }]}>
              <Ionicons name="checkmark" size={theme.iconSize.xs} color={palette.surface} />
              <AppText variant="caption" style={{ color: palette.surface }}>{zsT('zs.card.verified')}</AppText>
            </View>
          ) : null}
        </View>
        <View style={styles.body}>
          <AppText variant="caption" numberOfLines={2} style={[styles.title, { color: palette.ink }]}>{vm.title}</AppText>
          {vm.priceCny !== null ? (
            <View style={styles.priceRow}>
              <AppText variant="h3" style={[styles.priceUnit, { color: palette.seal }]}>{`¥${formatCny(vm.priceCny)}`}</AppText>
              {tnd ? <AppText variant="caption" style={{ color: palette.muted }}>{tnd}</AppText> : null}
            </View>
          ) : (
            <AppText variant="bodyStrong" style={{ color: palette.ink }}>{vm.priceLabel ?? zsT('zs.card.priceUnavailable')}</AppText>
          )}
          <View style={styles.metaRow}>
            <AppText variant="caption" style={{ color: palette.muted }}>
              {vm.moqLabel ? `${zsT('zs.card.moq')} : ${vm.moqLabel}` : zsT('zs.card.moqUnset')}
            </AppText>
            {soldShort ? (
              <AppText variant="caption" style={{ color: palette.muted }}>
                {zsT('zs.card.sold', { count: soldShort })}
              </AppText>
            ) : null}
            {vm.deliveryTime ? (
              <AppText variant="caption" numberOfLines={1} style={{ color: palette.muted }}>
                {zsT('zs.card.delivery', { value: vm.deliveryTime })}
              </AppText>
            ) : null}
          </View>
          {vm.supplier ? (
            <View style={styles.supplierRow}>
              <View style={[styles.avatar, { backgroundColor: palette.indigo }]}>
                <AppText variant="caption" style={{ color: palette.surface }}>{vm.supplier.slice(0, 1)}</AppText>
              </View>
              <AppText variant="caption" numberOfLines={1} style={[styles.supplierName, { color: palette.ink }]}>{vm.supplier}</AppText>
            </View>
          ) : null}
        </View>
      </Pressable>
      <Pressable
        testID={`zs-add-${vm.offerId}`}
        accessibilityRole="button"
        accessibilityLabel={added ? zsT('zs.card.added') : zsT('zs.card.addToCart')}
        onPress={() => { setAdded(true); if (addedTimer.current) clearTimeout(addedTimer.current); addedTimer.current = setTimeout(() => setAdded(false), 2500); onAddToCart(item); }}
        style={[styles.addBtn, { backgroundColor: added ? palette.jade : palette.ink }]}
      >
        <Ionicons name={added ? 'checkmark' : 'add-outline'} size={theme.iconSize.md} color={added ? palette.surface : palette.surface} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: ZS_METRICS.cardRadius, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  imageWrap: { width: '100%' },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12 },
  countBadge: { position: 'absolute', bottom: 6, right: 6, borderRadius: RADIUS.full, paddingHorizontal: 6, paddingVertical: 2 },
  badge: { position: 'absolute', top: 7, left: 7, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: RADIUS.sm, paddingHorizontal: 6, paddingVertical: 2 },
  body: { padding: 8, gap: ZS_METRICS.bodyGap },
  title: { minHeight: 30 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' },
  priceUnit: {},
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  supplierRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  avatar: { width: 24, height: 24, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  supplierName: { flex: 1 },
  addBtn: { position: 'absolute', bottom: 8, right: 8, width: 32, height: 32, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
});

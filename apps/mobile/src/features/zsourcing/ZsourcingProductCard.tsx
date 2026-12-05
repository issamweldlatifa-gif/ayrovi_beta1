/**
 * Z Sourcing — بطاقة نتائج v4 (أمر المالك 05/12): صورة مربّعة 1:1 بشبكة موحّدة،
 * عنوان نظيف قصير (سطران بحد أقصى)، السعر النهائي بالدينار بارز (محوّلنا على fx
 * المرجعي — الحريف لا يرى اليوان)، MOQ، وشارة تطابق خفيفة إن وفرها المزوّد.
 * اسم المصنع لا يُعرض للحريف (أمر 05/12: إخفاء تفاصيل المورّد عن الحريف).
 * كل حقل من الحقول المستخرَجة حصراً — الغائب يُعلَن غائباً.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import type { ZsourcingItem } from '@/api/zsourcing';
import { AppImage } from '@/design/appImage';
import { RADIUS, veil } from '@/design/tokens.mobile';
import { useTheme } from '@/design/theme';
import { AppText } from '@/design/ui';

import { buildCardVM, matchBadgeFromRaw, salesShort, tndPriceLabel } from './model';
import { ZS_METRICS, zsPalette } from './zsTheme';
import { zsT } from './zsT';

export function ZsourcingProductCard({ item, onOpenDetails, onAddToCart, tndPerCny = null }: {
  item: ZsourcingItem;
  onOpenDetails: (offerId: string) => void;
  onAddToCart: (item: ZsourcingItem) => void;
  /** سعر الصرف المرجعي المرفق من الخادم — غائب ⇒ سطر السعر يُعلَن غائباً بصدق. */
  tndPerCny?: number | null;
}) {
  const theme = useTheme();
  const vm = buildCardVM(item);
  const [added, setAdded] = useState(false);
  /* تنظيف مؤقّت الحالة عند التفكيك — وإلا بقي مقبض مفتوح يمنع خروج jest في CI. */
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (addedTimer.current) clearTimeout(addedTimer.current); }, []);
  const palette = zsPalette(theme.mode === 'dark');

  const image = vm.gallery[0] ?? null;
  const tnd = tndPriceLabel(vm.priceCny, tndPerCny);
  const soldShort = salesShort(vm.soldCountLabel === null ? null : Number(vm.soldCountLabel));
  const match = matchBadgeFromRaw(item.raw);
  const sellerIdentities = typeof item.raw?.sellerIdentities === 'string' && item.raw.sellerIdentities.trim()
    ? item.raw.sellerIdentities.trim()
    : (Array.isArray(item.raw?.sellerIdentities) && item.raw.sellerIdentities.length ? String(item.raw.sellerIdentities[0]) : null);
  const verified = sellerIdentities !== null;

  return (
    <View testID={`zs-card-${vm.offerId}`} style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
      <Pressable testID={`zs-details-${vm.offerId}`} accessibilityRole="button" onPress={() => onOpenDetails(vm.offerId)}>
        <View style={[styles.imageWrap, { backgroundColor: palette.skA }]}>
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
          {match ? (
            <View testID={`zs-match-${vm.offerId}`} style={[styles.badge, { top: 32, backgroundColor: match.exact ? palette.seal : palette.surface }]}>
              <AppText variant="caption" style={{ color: match.exact ? palette.surface : palette.ink }}>
                {match.exact ? zsT('zs.card.matchExact') : zsT('zs.card.matchSimilar', { value: Math.round(match.value * 100) })}
              </AppText>
            </View>
          ) : null}
        </View>
        <View style={styles.body}>
          <AppText variant="caption" numberOfLines={2} style={[styles.title, { color: palette.ink }]}>{vm.title}</AppText>
          {tnd ? (
            <AppText variant="h3" style={[styles.priceUnit, { color: palette.seal }]}>{tnd}</AppText>
          ) : (
            <AppText variant="bodyStrong" style={{ color: palette.ink }}>
              {vm.priceCny !== null ? zsT('zs.card.fxUnavailable') : vm.priceLabel ?? zsT('zs.card.priceUnavailable')}
            </AppText>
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
        </View>
      </Pressable>
      <Pressable
        testID={`zs-add-${vm.offerId}`}
        accessibilityRole="button"
        accessibilityLabel={added ? zsT('zs.card.added') : zsT('zs.card.addToCart')}
        onPress={() => { setAdded(true); if (addedTimer.current) clearTimeout(addedTimer.current); addedTimer.current = setTimeout(() => setAdded(false), 2500); onAddToCart(item); }}
        style={[styles.addBtn, { backgroundColor: added ? palette.jade : palette.ink }]}
      >
        <Ionicons name={added ? 'checkmark' : 'add-outline'} size={theme.iconSize.md} color={palette.surface} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: ZS_METRICS.cardRadius, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  imageWrap: { width: '100%', aspectRatio: 1 },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12 },
  countBadge: { position: 'absolute', bottom: 6, right: 6, borderRadius: RADIUS.full, paddingHorizontal: 6, paddingVertical: 2 },
  badge: { position: 'absolute', top: 7, left: 7, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: RADIUS.sm, paddingHorizontal: 6, paddingVertical: 2 },
  body: { padding: 8, gap: ZS_METRICS.bodyGap },
  title: { minHeight: 30 },
  priceUnit: {},
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  addBtn: { position: 'absolute', bottom: 8, right: 8, width: 32, height: 32, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
});

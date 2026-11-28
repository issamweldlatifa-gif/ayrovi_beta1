/**
 * Z Sourcing — بطاقة نتائج مضغوطة (تصميم A+ المعتمد من المالك 28/11 — أسلوب
 * Alibaba App): صورة مربعة + سعر عريض + MOQ + سطر مبيعات/إعادة شراء — شبكة
 * عمودين. العنوان المترجم من المزوّد (subjectTrans) أولى والصيني ثانوياً.
 * البطاقة من الحقول المستخرَجة حصراً — الغائب يُعلَن غائباً.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import type { ZsourcingItem } from '@/api/zsourcing';
import { AppImage } from '@/design/appImage';
import { RADIUS, veil } from '@/design/tokens.mobile';
import { useTheme } from '@/design/theme';
import { AppText } from '@/design/ui';
import { useT, type TranslationKey } from '@/i18n';

import { buildCardVM } from './model';

export function ZsourcingProductCard({ item, onOpenDetails, onAddToCart }: {
  item: ZsourcingItem;
  onOpenDetails: (offerId: string) => void;
  onAddToCart: (item: ZsourcingItem) => void;
}) {
  const theme = useTheme();
  const t = useT();
  const vm = buildCardVM(item);
  const [added, setAdded] = useState(false);

  const image = vm.gallery[0] ?? null;
  const priceLine = vm.priceLabel ?? t('zs.card.priceUnavailable');

  return (
    <View testID={`zs-card-${vm.offerId}`} style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.line }]}>
      <Pressable testID={`zs-details-${vm.offerId}`} accessibilityRole="button" onPress={() => onOpenDetails(vm.offerId)}>
        <View style={[styles.imageWrap, { backgroundColor: theme.colors.elevatedSurface }]}>
          {image ? (
            <AppImage uri={image} style={styles.image} recyclingKey={`zs-card-${vm.offerId}`} decorative />
          ) : (
            <View testID="zs-gallery-empty" style={styles.imagePlaceholder}>
              <Ionicons name="image-outline" size={theme.iconSize.lg} color={theme.colors.muted} />
              <AppText variant="caption" color={theme.colors.muted} style={{ textAlign: 'center' }}>{t('zs.card.noImage')}</AppText>
            </View>
          )}
          {vm.gallery.length > 1 ? (
            <View style={styles.countBadge}>
              <AppText variant="caption" style={{ color: theme.colors.surface }}>{vm.gallery.length}</AppText>
            </View>
          ) : null}
        </View>
        <View style={styles.body}>
          <AppText variant="caption" numberOfLines={2} style={styles.title}>{vm.title}</AppText>
          {vm.titleZh ? (
            <AppText variant="caption" color={theme.colors.muted} numberOfLines={1}>{vm.titleZh}</AppText>
          ) : null}
          <AppText variant="bodyStrong" numberOfLines={1}>{priceLine}</AppText>
          <AppText variant="caption" color={theme.colors.muted} numberOfLines={1} style={styles.metaLine}>
            {vm.moqLabel ? `${t('zs.card.moq')} : ${vm.moqLabel}` : t('zs.card.moqUnset')}
          </AppText>
          <View style={styles.metaRow}>
            {vm.soldCountLabel ? (
              <AppText variant="caption" color={theme.colors.muted} numberOfLines={1}>
                {t('zs.card.sold', { count: vm.soldCountLabel })}
              </AppText>
            ) : null}
            {vm.repurchaseLabel ? (
              <AppText variant="caption" style={{ color: theme.status.success.fg }}>✓ {vm.repurchaseLabel}</AppText>
            ) : null}
            {vm.deliveryTime ? (
              <AppText variant="caption" color={theme.colors.muted} numberOfLines={1}>{vm.deliveryTime}</AppText>
            ) : null}
          </View>
        </View>
      </Pressable>
      <Pressable
        testID={`zs-add-${vm.offerId}`}
        accessibilityRole="button"
        accessibilityLabel={added ? t('zs.card.added') : t('zs.card.addToCart')}
        onPress={() => { setAdded(true); onAddToCart(item); }}
        style={[styles.addBtn, { backgroundColor: added ? theme.colors.accentSoft : theme.colors.ink }]}
      >
        <Ionicons name={added ? 'checkmark' : 'add-outline'} size={theme.iconSize.md} color={added ? theme.colors.ink : theme.colors.surface} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.md, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', flex: 1, margin: 4 },
  imageWrap: { width: '100%', aspectRatio: 1 },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12 },
  countBadge: { position: 'absolute', bottom: 6, right: 6, borderRadius: RADIUS.full, backgroundColor: veil(0.55), paddingHorizontal: 6, paddingVertical: 2 },
  body: { padding: 8, gap: 2 },
  title: { minHeight: 30 },
      metaLine: { marginTop: 1 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2, alignItems: 'center' },
    addBtn: { position: 'absolute', bottom: 8, right: 8, width: 32, height: 32, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
});

/** مساحة أسماء الترجمة المستعملة هنا (فحص نوعي). */
export type ZsourcingCardKeys = TranslationKey;

/**
 * Z Sourcing — بطاقة المنتج (الأمر §5 حرفياً): صورة + سحب + مؤشر عدد الصور +
 * اسم + وصف مختصر + سعر ابتدائي + العملة الأصلية + MOQ + المورّد + زر التفاصيل
 * + زر الإضافة لسلة التوريد. البطاقة غير مزدحمة: الصورة أولاً ثم الأساس التجاري.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { ZsourcingItem } from '@/api/zsourcing';
import { useTheme } from '@/design/theme';
import { AppText, Button } from '@/design/ui';
import { RADIUS } from '@/design/tokens.mobile';
import { useT, type TranslationKey } from '@/i18n';

import { buildCardVM } from './model';
import { SwipeGallery } from './SwipeGallery';

export function ZsourcingProductCard({ item, onOpenDetails, onAddToCart }: {
  item: ZsourcingItem;
  onOpenDetails: (offerId: string) => void;
  onAddToCart: (item: ZsourcingItem) => void;
}) {
  const theme = useTheme();
  const t = useT();
  const vm = buildCardVM(item);
  const [added, setAdded] = useState(false);

  const priceLine = vm.priceLabel
    ? t('zs.card.priceFrom', { price: vm.priceLabel.replace('¥', '') })
    : t('zs.card.priceUnavailable');

  return (
    <View testID={`zs-card-${vm.offerId}`} style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.line }]}>
      <SwipeGallery images={vm.gallery} height={200} label={vm.title} />
      <View style={styles.body}>
        <AppText variant="bodyStrong" numberOfLines={2}>{vm.title}</AppText>
        {vm.description ? (
          <AppText variant="caption" color={theme.colors.muted} numberOfLines={2}>
            {vm.description}
            {vm.descriptionFromProvider ? ` — ${t('zs.item.providerTranslation')}` : ''}
          </AppText>
        ) : null}
        <AppText variant="bodyStrong" style={{ marginTop: 6 }}>{priceLine}{vm.unit ? ` / ${vm.unit}` : ''} · CNY</AppText>
        <AppText variant="caption" color={theme.colors.muted}>
          {t('zs.card.moq')}: {vm.moqLabel ?? t('zs.card.moqUnset')}
          {vm.soldCountLabel ? ` · ${vm.soldCountLabel}${vm.unit ? ` ${vm.unit}` : ''}` : ''}
          {vm.estimatedSalesLabel ? ` · ≈¥${vm.estimatedSalesLabel}` : ''}
        </AppText>
        <AppText variant="caption" color={theme.colors.muted}>
          {t('zs.card.supplier')}: {vm.supplier ?? t('zs.card.supplierUnset')}
        </AppText>
        {vm.deliveryTime ? <AppText variant="caption" color={theme.colors.muted}>{vm.deliveryTime}</AppText> : null}
        <View style={styles.actions}>
          <Pressable testID={`zs-details-${vm.offerId}`} accessibilityRole="button" onPress={() => onOpenDetails(vm.offerId)} style={styles.detailsBtn}>
            <AppText variant="button">{t('zs.card.details')}</AppText>
          </Pressable>
          <Button
            testID={`zs-add-${vm.offerId}`}
            label={added ? t('zs.card.added') : t('zs.card.addToCart')}
            tone={added ? 'quiet' : 'commerce'}
            onPress={() => { setAdded(true); onAddToCart(item); }}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth, marginBottom: 16, overflow: 'hidden' },
  body: { padding: 12, gap: 4 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  detailsBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: RADIUS.md, borderWidth: StyleSheet.hairlineWidth },
});

/** مساحة أسماء الترجمة المستعملة هنا (فحص نوعي). */
export type ZsourcingCardKeys = TranslationKey;

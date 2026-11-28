/**
 * Z Sourcing — شاشة البحث (الأمر §4 حرفياً): حقل كلمات + زر بحث + رفع صورة
 * (هاتف/كاميرا) + معاينة قبل الإرسال + حذف/استبدال + مؤشر تحميل + حالة البحث
 * + ترتيب وفلاتر **الموثّقة فقط** + تحميل المزيد. واجهة جديدة بهوية ZAYROVI.
 */
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';

import { searchZsourcing, searchZsourcingImage, type ZsourcingItem, type ZsourcingSearchPayload } from '@/api/zsourcing';
import { AppScreen } from '@/design/layout';
import { useTheme } from '@/design/theme';
import { RADIUS } from '@/design/tokens.mobile';
import { AppText, Button } from '@/design/ui';
import { useT } from '@/i18n';

import { mapZsourcingFailure, sortToParams, type ZsourcingSort } from './model';
import { ZsourcingProductCard } from './ZsourcingProductCard';

const PAGE_SIZE = 20;
type PickedPhoto = { uri: string; name: string; type: string };

function SortChip({ label, active, onPress, testID }: { label: string; active: boolean; onPress: () => void; testID: string }) {
  const theme = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, { borderColor: active ? theme.colors.ink : theme.colors.lineControl, backgroundColor: active ? theme.colors.accentSoft : 'transparent' }]}
    >
      <AppText variant="caption" color={active ? theme.colors.ink : theme.colors.muted}>{label}</AppText>
    </Pressable>
  );
}

export function ZsourcingSearchScreen() {
  const theme = useTheme();
  const t = useT();
  const queryClient = useQueryClient();

  const [query, setQuery] = useState('');
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [sort, setSort] = useState<ZsourcingSort>('relevance');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [moqMax, setMoqMax] = useState('');
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<ReturnType<typeof mapZsourcingFailure> | null>(null);
  const [products, setProducts] = useState<ZsourcingItem[]>([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [info, setInfo] = useState<{ count: number; durationMs: number; zh: string; isChinese: boolean } | null>(null);
  const [noMore, setNoMore] = useState(false);
  const [addedOfferId, setAddedOfferId] = useState<string | null>(null);

  const runSearch = async (reset: boolean) => {
    if (loading) return;
    if (!query.trim() && !photo) {
      setFailure({ kind: 'generic', code: t('zs.search.needInput') as string });
      return;
    }
    setLoading(true);
    setFailure(null);
    const page = reset ? 1 : pageIndex + 1;
    try {
      const payload: ZsourcingSearchPayload = photo
        ? await searchZsourcingImage(photo)
        : await searchZsourcing({
          query: query.trim(),
          pageIndex: page,
          pageSize: PAGE_SIZE,
          ...sortToParams(sort),
          ...(Number(priceMin) > 0 ? { priceStartCny: Number(priceMin) } : {}),
          ...(Number(priceMax) > 0 ? { priceEndCny: Number(priceMax) } : {}),
          ...(Number(moqMax) > 0 ? { moqEnd: Number(moqMax) } : {}),
        });
      const list = payload.products ?? [];
      setProducts(reset ? list : [...products, ...list]);
      setPageIndex(page);
      setNoMore(list.length === 0);
      setInfo({
        count: list.length,
        durationMs: payload.durationMs,
        zh: payload.zhQueryUsed ?? query.trim(),
        isChinese: payload.queryIsChinese !== false,
      });
    } catch (error) {
      setFailure(mapZsourcingFailure(error));
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async (fromCamera: boolean) => {
    const permission = fromCamera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    setPhoto({ uri: asset.uri, name: `zsourcing-${Date.now()}.jpg`, type: asset.mimeType ?? 'image/jpeg' });
  };

  const failureText = (value: NonNullable<typeof failure>): string => {
    switch (value.kind) {
      case 'notConfigured': return t('zs.error.notConfigured');
      case 'rateLimit': return t('zs.error.rateLimit');
      case 'queryTooLong': return t('zs.error.queryTooLong');
      case 'imageFormat': return t('zs.error.imageFormat');
      case 'generic': return t('zs.error.generic', { code: value.code });
    }
  };

  return (
    <AppScreen scroll>
      <View style={styles.header}>
        <AppText variant="h2">{t('zs.search.title')}</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel={t('zs.cart.title')} onPress={() => router.push('/zsourcing/cart')} style={styles.cartBtn} testID="zs-open-cart">
          <Ionicons name="file-tray-full-outline" size={theme.iconSize.md} color={theme.colors.ink} />
        </Pressable>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          testID="zs-query"
          value={query}
          onChangeText={setQuery}
          placeholder={t('zs.search.placeholder')}
          placeholderTextColor={theme.colors.muted}
          style={[styles.input, { borderColor: theme.colors.lineControl, color: theme.colors.ink, backgroundColor: theme.colors.surface }]}
          returnKeyType="search"
          onSubmitEditing={() => void runSearch(true)}
        />
        <Button testID="zs-search" label={t('zs.search.action')} busy={loading} onPress={() => void runSearch(true)} />
      </View>

      <View style={styles.imageRow}>
        <Button testID="zs-pick-gallery" label={t('zs.search.pickGallery')} tone="quiet" leading={<Ionicons name="images-outline" size={theme.iconSize.sm} />} onPress={() => void pickImage(false)} />
        <Button testID="zs-pick-camera" label={t('zs.search.pickCamera')} tone="quiet" leading={<Ionicons name="camera-outline" size={theme.iconSize.sm} />} onPress={() => void pickImage(true)} />
      </View>

      {photo ? (
        <View testID="zs-photo-preview" style={[styles.preview, { borderColor: theme.colors.lineControl }]}>
          <AppText variant="caption" color={theme.colors.muted}>{t('zs.search.previewTitle')}</AppText>
          <View style={styles.imageRow}>
            <Button testID="zs-photo-remove" label={t('zs.search.remove')} tone="quiet" onPress={() => setPhoto(null)} />
            <Button testID="zs-photo-replace" label={t('zs.search.replace')} tone="quiet" onPress={() => void pickImage(false)} />
          </View>
        </View>
      ) : null}

      <View style={styles.sortRow}>
        <SortChip testID="zs-sort-relevance" label={t('zs.search.sortRelevance')} active={sort === 'relevance'} onPress={() => setSort('relevance')} />
        <SortChip testID="zs-sort-price-asc" label={t('zs.search.sortPriceAsc')} active={sort === 'priceAsc'} onPress={() => setSort('priceAsc')} />
        <SortChip testID="zs-sort-price-desc" label={t('zs.search.sortPriceDesc')} active={sort === 'priceDesc'} onPress={() => setSort('priceDesc')} />
        <SortChip testID="zs-sort-sales" label={t('zs.search.sortSales')} active={sort === 'sales'} onPress={() => setSort('sales')} />
        <SortChip testID="zs-filters-toggle" label={t('zs.search.filters')} active={filtersOpen} onPress={() => setFiltersOpen(!filtersOpen)} />
      </View>

      {filtersOpen ? (
        <View testID="zs-filters" style={[styles.filters, { borderColor: theme.colors.lineControl }]}>
          <TextInput testID="zs-filter-price" value={priceMin} onChangeText={setPriceMin} placeholder={t('zs.search.filterPrice')} placeholderTextColor={theme.colors.muted} style={[styles.filterInput, { borderColor: theme.colors.lineControl, color: theme.colors.ink }]} keyboardType="numeric" />
          <TextInput testID="zs-filter-price-max" value={priceMax} onChangeText={setPriceMax} placeholder="max" placeholderTextColor={theme.colors.muted} style={[styles.filterInput, { borderColor: theme.colors.lineControl, color: theme.colors.ink }]} keyboardType="numeric" />
          <TextInput testID="zs-filter-moq" value={moqMax} onChangeText={setMoqMax} placeholder={t('zs.search.filterMoq')} placeholderTextColor={theme.colors.muted} style={[styles.filterInput, { borderColor: theme.colors.lineControl, color: theme.colors.ink }]} keyboardType="numeric" />
          <Button label={t('zs.search.apply')} onPress={() => void runSearch(true)} />
        </View>
      ) : null}

      {failure ? (
        <View testID="zs-failure" style={[styles.failure, { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.status.danger.border }]}>
          <AppText variant="caption">{failureText(failure!)}</AppText>
        </View>
      ) : null}
      {loading ? <AppText testID="zs-loading" variant="caption" color={theme.colors.muted}>…</AppText> : null}
      {info && !loading ? (
        <AppText testID="zs-status" variant="caption" color={theme.colors.muted}>
          {t('zs.search.status', { count: info.count, duration: info.durationMs, zh: info.zh })}
          {!info.isChinese ? ` ${t('zs.search.notChinese')}` : ''}
        </AppText>
      ) : null}

      {products.map((item) => (
        <ZsourcingProductCard
          key={item.offerId}
          item={item}
          onOpenDetails={(offerId) => router.push({ pathname: '/zsourcing/item', params: { offerId } })}
          onAddToCart={(added) => { setAddedOfferId(added.offerId); queryClient.invalidateQueries({ queryKey: ['zsourcing'] }); }}
        />
      ))}
      {addedOfferId ? <AppText variant="caption">{t('zs.card.added')}</AppText> : null}

      {products.length > 0 && !loading && !noMore ? (
        <Button testID="zs-more" label={t('zs.search.more')} tone="quiet" block onPress={() => void runSearch(false)} />
      ) : null}
      {noMore ? <AppText variant="caption" color={theme.colors.muted}>{t('zs.search.noMore')}</AppText> : null}

      <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.1688.com')} style={{ paddingVertical: 10 }}>
        <AppText variant="caption" color={theme.colors.muted}>1688.com</AppText>
      </Pressable>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 },
  cartBtn: { padding: 8, borderRadius: RADIUS.sm },
  searchRow: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 12 },
  input: { flex: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.md, paddingHorizontal: 12, paddingVertical: 12 },
  imageRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  preview: { marginTop: 12, padding: 12, borderRadius: RADIUS.md, borderWidth: StyleSheet.hairlineWidth, gap: 8 },
  sortRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.full, borderWidth: StyleSheet.hairlineWidth },
  filters: { marginTop: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 10, borderRadius: RADIUS.md, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center' },
  filterInput: { borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 8, minWidth: 120 },
  failure: { marginTop: 10, padding: 10, borderRadius: RADIUS.md },
});

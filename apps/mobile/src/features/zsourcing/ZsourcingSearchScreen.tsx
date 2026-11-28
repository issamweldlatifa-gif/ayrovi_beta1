/**
 * Z Sourcing — شاشة البحث (تصميم A+ المعتمد من المالك 28/11 — تجربة Alibaba
 * الكاملة): حقل كلمات + شريحة كاميرا تفتح ورقة «Album | Historique de
 * recherche» + التقاط/اختيار صورة بضغط تلقائي إلى JPEG ≤1024px + أنيميشن
 * «Recherche en cours» + نتائج شبكة عمودين + فرز وفلاتر **الموثّقة فقط**
 * تعيد البحث فعلياً عند كل ضغطة + تحميل المزيد.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';

import {
  searchZsourcing, searchZsourcingImage, searchZsourcingImageUrl,
  type ZsourcingItem, type ZsourcingSearchPayload,
} from '@/api/zsourcing';
import { AppImage } from '@/design/appImage';
import { AppScreen } from '@/design/layout';
import { BRAND } from '@/design/tokens.generated';
import { RADIUS, frost, veil } from '@/design/tokens.mobile';
import { useTheme } from '@/design/theme';
import { AppText, Button } from '@/design/ui';
import { useT } from '@/i18n';

import { mapZsourcingFailure, sortToParams, type ZsourcingSort } from './model';
import { pushZsourcingHistory, readZsourcingHistory } from './searchHistory';
import { ZsourcingProductCard } from './ZsourcingProductCard';

const PAGE_SIZE = 20;
type PickedPhoto = { uri: string; name: string; type: string };

/** ضغط الصورة المختارة إلى JPEG نظيف قبل الإرسال (PNG/HEIC الكبيرة كان سبب فشل البحث البصري). */
async function compressForUpload(uri: string): Promise<PickedPhoto> {
  try {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 1024 } }],
      { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG },
    );
    return { uri: result.uri, name: `zsourcing-${Date.now()}.jpg`, type: 'image/jpeg' };
  } catch {
    return { uri, name: `zsourcing-${Date.now()}.jpg`, type: 'image/jpeg' };
  }
}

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

/** ورقة الكاميرا (شاشة ① في التصميم المعتمد): التقاط + ألبوم + سجل البحث. */
function CameraSheet({ visible, onClose, onCaptured, history, onPickHistory }: {
  visible: boolean;
  onClose: () => void;
  onCaptured: (uri: string) => void;
  history: string[];
  onPickHistory: (query: string) => void;
}) {
  const theme = useTheme();
  const t = useT();
  const [sheetTab, setSheetTab] = useState<'album' | 'history'>('album');

  const capture = async (fromCamera: boolean) => {
    const permission = fromCamera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    onClose();
    onCaptured(asset.uri);
  };

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <View testID="zs-camera-sheet" style={[styles.cameraScreen, { backgroundColor: theme.colors.ink }]}>
        <View style={styles.cameraTop}>
          <Pressable testID="zs-camera-close" accessibilityRole="button" accessibilityLabel={t('zs.search.cancel')} onPress={onClose} style={styles.cameraTopBtn}>
            <Ionicons name="close" size={theme.iconSize.lg} color={theme.colors.surface} />
          </Pressable>
        </View>
        <View style={styles.cameraBody}>
          <Pressable
            testID="zs-camera-capture"
            accessibilityRole="button"
            accessibilityLabel={t('zs.search.pickCamera')}
            onPress={() => void capture(true)}
            style={styles.captureRing}
          >
            <View style={styles.captureInner}>
              <Ionicons name="search-outline" size={theme.iconSize.lg} color={theme.colors.ink} />
            </View>
          </Pressable>
          <View style={styles.modeSwitch}>
            <View style={styles.modeActive}><AppText variant="bodyStrong" style={{ color: theme.colors.ink }}>{t('zs.camera.mode')}</AppText></View>
          </View>
        </View>
        <View style={[styles.albumSheet, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sheetTabs}>
            <Pressable testID="zs-sheet-album" accessibilityRole="button" onPress={() => setSheetTab('album')} style={styles.sheetTab}>
              <AppText variant="bodyStrong" style={{ opacity: sheetTab === 'album' ? 1 : 0.45 }}>{t('zs.camera.album')}</AppText>
            </Pressable>
            <Pressable testID="zs-sheet-history" accessibilityRole="button" onPress={() => setSheetTab('history')} style={styles.sheetTab}>
              <AppText variant="bodyStrong" style={{ opacity: sheetTab === 'history' ? 1 : 0.45 }}>{t('zs.camera.history')}</AppText>
            </Pressable>
            <Pressable testID="zs-sheet-close" accessibilityRole="button" accessibilityLabel={t('zs.search.cancel')} onPress={onClose} style={{ marginLeft: 'auto', padding: 6 }}>
              <Ionicons name="chevron-down" size={theme.iconSize.md} color={theme.colors.muted} />
            </Pressable>
          </View>
          {sheetTab === 'album' ? (
            <View style={styles.sheetBody}>
              <Button testID="zs-pick-gallery" label={t('zs.search.pickGallery')} tone="quiet" block leading={<Ionicons name="images-outline" size={theme.iconSize.sm} />} onPress={() => void capture(false)} />
              <Button testID="zs-pick-camera" label={t('zs.search.pickCamera')} tone="quiet" block leading={<Ionicons name="camera-outline" size={theme.iconSize.sm} />} onPress={() => void capture(true)} />
            </View>
          ) : (
            <View style={styles.sheetBody}>
              {history.length === 0 ? (
                <AppText variant="caption" color={theme.colors.muted}>{t('zs.camera.emptyHistory')}</AppText>
              ) : (
                history.map((entry) => (
                  <Pressable
                    key={entry}
                    testID={`zs-history-${entry}`}
                    accessibilityRole="button"
                    onPress={() => { onClose(); onPickHistory(entry); }}
                    style={[styles.historyRow, { borderColor: theme.colors.lineControl }]}
                  >
                    <Ionicons name="search-outline" size={theme.iconSize.sm} color={theme.colors.muted} />
                    <AppText variant="body" numberOfLines={1} style={{ flex: 1 }}>{entry}</AppText>
                  </Pressable>
                ))
              )}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

/** أنيميشن الانتظار (شاشة ② في التصميم المعتمد): نبض الصورة + نقاط متحركة + إلغاء. */
function SearchingOverlay({ visible, photoUri, onCancel }: { visible: boolean; photoUri: string | null; onCancel: () => void }) {
  const theme = useTheme();
  const t = useT();
  const pulse = useRef(new Animated.Value(1)).current;
  const dots = useRef([new Animated.Value(0.15), new Animated.Value(0.15), new Animated.Value(0.15)]).current;

  useEffect(() => {
    if (!visible) return;
    const loops: Animated.CompositeAnimation[] = [
      Animated.loop(Animated.sequence([
        Animated.timing(pulse, { toValue: 1.06, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])),
    ];
    dots.forEach((dot, index) => {
      loops.push(Animated.loop(Animated.sequence([
        Animated.delay(index * 220),
        Animated.timing(dot, { toValue: 1, duration: 320, useNativeDriver: true }),
        Animated.timing(dot, { toValue: 0.15, duration: 320, useNativeDriver: true }),
      ])));
    });
    loops.forEach((animation) => animation.start());
    return () => loops.forEach((animation) => animation.stop());
  }, [visible, pulse, dots]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View testID="zs-searching-overlay" style={styles.overlay}>
        {photoUri ? (
          <Animated.View style={[styles.overlayImage, { transform: [{ scale: pulse }] }]}>
            <AppImage uri={photoUri} style={StyleSheet.absoluteFill} decorative />
          </Animated.View>
        ) : null}
        <View style={styles.overlayTextRow}>
          <AppText variant="bodyStrong" style={{ color: theme.colors.surface }}>{t('zs.search.searching')}</AppText>
          {dots.map((dot, index) => (
            <Animated.Text key={index} style={{ color: theme.colors.surface, opacity: dot }}>.</Animated.Text>
          ))}
        </View>
        <Pressable testID="zs-search-cancel" accessibilityRole="button" accessibilityLabel={t('zs.search.cancel')} onPress={onCancel} style={styles.overlayCancel}>
          <Ionicons name="close" size={theme.iconSize.md} color={theme.colors.surface} />
        </Pressable>
      </View>
    </Modal>
  );
}

export function ZsourcingSearchScreen() {
  const theme = useTheme();
  const t = useT();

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
  const [info, setInfo] = useState<{ count: number; durationMs: number; zh: string; isChinese: boolean; mode: 'text' | 'image' } | null>(null);
  const [noMore, setNoMore] = useState(false);
  const [cameraSheet, setCameraSheet] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const params = useLocalSearchParams<{ q?: string; similarImage?: string }>();
  const deepLinkHandled = useRef(false);

  const applyPayload = useCallback((payload: ZsourcingSearchPayload, reset: boolean, mode: 'text' | 'image') => {
    const list = payload.products ?? [];
    setProducts((previous) => (reset ? list : [...previous, ...list]));
    setInfo({
      count: list.length,
      durationMs: payload.durationMs,
      zh: payload.zhQueryUsed ?? '',
      isChinese: payload.queryIsChinese !== false,
      mode,
    });
    return list.length;
  }, []);

  /** البحث النصي — الفرز/الفلاتر تمرّ للمزوّد بالبارامترات الموثّقة حصراً. */
  const runSearch = useCallback(async (reset: boolean, sortOverride?: ZsourcingSort, queryOverride?: string) => {
    const effectiveQuery = (queryOverride ?? query).trim();
    if (loading) return;
    if (!effectiveQuery && !photo) {
      setFailure({ kind: 'generic', code: t('zs.search.needInput') as string });
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setFailure(null);
    const page = reset ? 1 : pageIndex + 1;
    const effectiveSort = sortOverride ?? sort;
    try {
      const payload = await searchZsourcing({
        query: effectiveQuery,
        pageIndex: page,
        pageSize: PAGE_SIZE,
        ...sortToParams(effectiveSort),
        ...(Number(priceMin) > 0 ? { priceStartCny: Number(priceMin) } : {}),
        ...(Number(priceMax) > 0 ? { priceEndCny: Number(priceMax) } : {}),
        ...(Number(moqMax) > 0 ? { moqEnd: Number(moqMax) } : {}),
      }, { signal: controller.signal });
      applyPayload(payload, reset, 'text');
      setPageIndex(page);
      setNoMore((payload.products ?? []).length === 0);
      await pushZsourcingHistory(effectiveQuery);
      setHistory(await readZsourcingHistory());
    } catch (error) {
      if (!controller.signal.aborted) setFailure(mapZsourcingFailure(error));
    } finally {
      setLoading(false);
    }
  }, [applyPayload, loading, moqMax, pageIndex, photo, priceMax, priceMin, query, sort, t]);

  /** البحث بالصورة المرفوعة — ضغط JPEG ثم رفع، مع أنيميشن الانتظار والإلغاء. */
  const runImageSearch = useCallback(async (picked: PickedPhoto) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setFailure(null);
    try {
      const payload = await searchZsourcingImage(picked, { signal: controller.signal });
      applyPayload(payload, true, 'image');
      setPageIndex(1);
      setNoMore(true); // الموثّق: بحث الصورة صفحة واحدة — لا ترقيم مختلَع.
    } catch (error) {
      if (!controller.signal.aborted) setFailure(mapZsourcingFailure(error));
    } finally {
      setLoading(false);
    }
  }, [applyPayload]);

  /** بحث الصورة برابط (زر «بحث مشابه» من التفاصيل) — الموثّق imageUrl بالتناوب. */
  const runImageUrlSearch = useCallback(async (imageUrl: string) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setFailure(null);
    try {
      const payload = await searchZsourcingImageUrl(imageUrl, { signal: controller.signal });
      applyPayload(payload, true, 'image');
      setPageIndex(1);
      setNoMore(true); // بحث الصورة صفحة واحدة موثّقة — لا ترقيم مختلَع.
    } catch (error) {
      if (!controller.signal.aborted) setFailure(mapZsourcingFailure(error));
    } finally {
      setLoading(false);
    }
  }, [applyPayload]);

  /** رابط عميق: صورة مشابهة من التفاصيل أو استعلام من السجل. */
  useEffect(() => {
    if (deepLinkHandled.current) return;
    deepLinkHandled.current = true;
    const similar = typeof params.similarImage === 'string' && /^https?:\/\//i.test(params.similarImage) ? params.similarImage : '';
    if (similar) { void runImageUrlSearch(similar); return; }
    const prefilled = typeof params.q === 'string' && params.q.trim() ? params.q.trim() : '';
    if (prefilled) { setQuery(prefilled); void runSearch(true, undefined, prefilled); }
  }, [params.q, params.similarImage, runImageUrlSearch, runSearch]);

  const failureText = (value: NonNullable<typeof failure>): string => {
    switch (value.kind) {
      case 'notConfigured': return t('zs.error.notConfigured');
      case 'rateLimit': return t('zs.error.rateLimit');
      case 'queryTooLong': return t('zs.error.queryTooLong');
      case 'imageFormat': return t('zs.error.imageFormat');
      case 'generic': return t('zs.error.generic', { code: value.code });
    }
  };

  // النصان مفكّكان سطراً سطراً — الماسح النصّي يبتلع المفاتيح المتداخلة بنفس السطر.
  let statusText = '';
  if (info) {
    if (info.mode === 'image') {
      statusText = t('zs.search.statusImage', { count: info.count, duration: info.durationMs });
    } else {
      statusText = t('zs.search.status', { count: info.count, duration: info.durationMs, zh: info.zh });
      if (!info.isChinese) statusText = `${statusText} ${t('zs.search.notChinese')}`;
    }
  }

  return (
    <AppScreen scroll={false}>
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
        <Pressable testID="zs-camera-open" accessibilityRole="button" accessibilityLabel={t('zs.search.pickCamera')} onPress={() => setCameraSheet(true)} style={[styles.cameraBtn, { borderColor: theme.colors.lineControl }]}>
          <Ionicons name="camera-outline" size={theme.iconSize.md} color={theme.colors.ink} />
        </Pressable>
        <Button testID="zs-search" label={t('zs.search.action')} busy={loading} onPress={() => void runSearch(true)} />
      </View>

      {photo ? (
        <View testID="zs-photo-preview" style={[styles.preview, { borderColor: theme.colors.lineControl }]}>
          <AppImage uri={photo.uri} style={styles.previewThumb} decorative />
          <View style={styles.previewActions}>
            <Button testID="zs-photo-remove" label={t('zs.search.remove')} tone="quiet" onPress={() => { setPhoto(null); setProducts([]); setInfo(null); }} />
            <Button testID="zs-photo-replace" label={t('zs.search.replace')} tone="quiet" onPress={() => setCameraSheet(true)} />
          </View>
        </View>
      ) : null}

      {/* الفرز يعيد البحث فعلياً عند كل ضغطة (إصلاح شكوى المالك 28/11) — والبحث بالصورة بلا فرز موثّق فيخفى. */}
      {(!info || info.mode === 'text') ? (
        <View style={styles.sortRow}>
          <SortChip testID="zs-sort-relevance" label={t('zs.search.sortRelevance')} active={sort === 'relevance'} onPress={() => { setSort('relevance'); void runSearch(true, 'relevance'); }} />
          <SortChip testID="zs-sort-price-asc" label={t('zs.search.sortPriceAsc')} active={sort === 'priceAsc'} onPress={() => { setSort('priceAsc'); void runSearch(true, 'priceAsc'); }} />
          <SortChip testID="zs-sort-price-desc" label={t('zs.search.sortPriceDesc')} active={sort === 'priceDesc'} onPress={() => { setSort('priceDesc'); void runSearch(true, 'priceDesc'); }} />
          <SortChip testID="zs-sort-sales" label={t('zs.search.sortSales')} active={sort === 'sales'} onPress={() => { setSort('sales'); void runSearch(true, 'sales'); }} />
          <SortChip testID="zs-filters-toggle" label={t('zs.search.filters')} active={filtersOpen} onPress={() => setFiltersOpen(!filtersOpen)} />
        </View>
      ) : null}

      {filtersOpen && (!info || info.mode === 'text') ? (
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
      {info && !loading ? (
        <AppText testID="zs-status" variant="caption" color={theme.colors.muted}>{statusText}</AppText>
      ) : null}

      <FlatList
        testID="zs-results"
        data={products}
        numColumns={2}
        keyExtractor={(item) => item.offerId}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.gridContent}
        renderItem={({ item }) => (
          <ZsourcingProductCard
            item={item}
            onOpenDetails={(offerId) => router.push({ pathname: '/zsourcing/item', params: { offerId } })}
            onAddToCart={() => undefined}
          />
        )}
        ListEmptyComponent={loading && !photo ? (
          <View style={styles.loadingRow}><ActivityIndicator size="small" color={theme.colors.muted} /></View>
        ) : null}
        ListFooterComponent={products.length > 0 && !loading && !noMore && (!info || info.mode === 'text') ? (
          <View style={styles.footer}>
            <Button testID="zs-more" label={t('zs.search.more')} tone="quiet" block onPress={() => void runSearch(false)} />
          </View>
        ) : noMore && !loading && info ? (
          <AppText variant="caption" color={theme.colors.muted} style={styles.noMore}>{t('zs.search.noMore')}</AppText>
        ) : null}
      />

      <CameraSheet
        visible={cameraSheet}
        onClose={() => setCameraSheet(false)}
        onCaptured={(uri) => void pickAndSearchFromSheet(uri)}
        history={history}
        onPickHistory={(entry) => { setQuery(entry); void runSearch(true, undefined, entry); }}
      />
      <SearchingOverlay
        visible={loading && (photo !== null || info?.mode === 'image')}
        photoUri={photo?.uri ?? null}
        onCancel={() => { abortRef.current?.abort(); setLoading(false); }}
      />
    </AppScreen>
  );

  /** صورة مختارة من ورقة الكاميرا مباشرة — نفس مسار الضغط والبحث. */
  async function pickAndSearchFromSheet(uri: string) {
    const compressed = await compressForUpload(uri);
    setPhoto(compressed);
    await runImageSearch(compressed);
  }
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 },
  cartBtn: { padding: 8, borderRadius: RADIUS.sm },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 12 },
  input: { flex: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.md, paddingHorizontal: 12, paddingVertical: 12 },
  cameraBtn: { borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.md, padding: 12 },
  preview: { marginTop: 10, padding: 10, borderRadius: RADIUS.md, borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', gap: 10 },
  previewThumb: { width: 46, height: 46, borderRadius: RADIUS.sm },
  previewActions: { flexDirection: 'row', gap: 8, flex: 1 },
  sortRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.full, borderWidth: StyleSheet.hairlineWidth },
  filters: { marginTop: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 10, borderRadius: RADIUS.md, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center' },
  filterInput: { borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 8, minWidth: 120 },
  failure: { marginTop: 10, padding: 10, borderRadius: RADIUS.md },
  gridContent: { paddingTop: 10, paddingBottom: 32 },
  gridRow: { gap: 8 },
  loadingRow: { paddingVertical: 24, alignItems: 'center' },
  footer: { marginTop: 8, marginBottom: 8 },
  noMore: { textAlign: 'center', paddingVertical: 12 },
  cameraScreen: { flex: 1 },
  cameraTop: { flexDirection: 'row', justifyContent: 'flex-end', padding: 16 },
  cameraTopBtn: { padding: 6 },
  cameraBody: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 16 },
  captureRing: { width: 78, height: 78, borderRadius: RADIUS.full, borderWidth: 4, borderColor: BRAND.white, alignItems: 'center', justifyContent: 'center' },
  captureInner: { width: 58, height: 58, borderRadius: RADIUS.full, backgroundColor: BRAND.white, alignItems: 'center', justifyContent: 'center' },
  modeSwitch: { marginTop: 16, backgroundColor: veil(0.92), borderRadius: RADIUS.full, paddingHorizontal: 16, paddingVertical: 8 },
  modeActive: { backgroundColor: BRAND.white, borderRadius: RADIUS.full, paddingHorizontal: 16, paddingVertical: 6 },
  albumSheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, maxHeight: 320 },
  sheetTabs: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  sheetTab: { paddingVertical: 4 },
  sheetBody: { gap: 8, marginTop: 12 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 10 },
  overlay: { flex: 1, backgroundColor: veil(0.94), alignItems: 'center', justifyContent: 'center' },
  overlayImage: { width: 210, height: 158, borderRadius: RADIUS.md, overflow: 'hidden' },
  overlayTextRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 24 },
    overlayCancel: { marginTop: 40, width: 44, height: 44, borderRadius: RADIUS.full, borderWidth: 1.5, borderColor: frost(0.5), alignItems: 'center', justifyContent: 'center' },
});

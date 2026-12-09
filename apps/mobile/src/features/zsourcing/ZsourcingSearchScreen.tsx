/**
 * Z Sourcing — شاشة البحث v3 (هوية v3 المعتمدة من المالك 29/11 «هوية v3
 * كاملة»): هيرو نيلي بتموجات سيغايها ومشاهد متبدّلة (توقف بالخلفية ومع
 * «تقليل الحركة») + حقل البحث داخل الهيرو + نتائج Masonry بعمودين (كل بطاقة
 * إلى العمود الأقصر) + ورقة فلاتر سفلية (AppSheet) ببارامترات **الموثّقة
 * فقط** وعدّاد نتائج حي من المزوّد (قرار المالك: live — يستهلك كريدت ويُعلَن)
 * + فرز يعيد البحث فعلياً + رحلة الكاميرا (Album/Historique + ضغط JPEG +
 * أنيميشن الانتظار) كما اعتمدت سابقاً.
 *
 * البنية من نموذج المالك z-sourcing-v3.html؛ والرموز من zsTheme.ts (هوية v3
 * فاتح/داكن تتبع النظام). لا AI في البحث إطلاقاً — كل الفلاتر بارامترات
 * Nexscope الموثّقة حصراً.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';

import {
  searchZsourcing, searchZsourcingImage, searchZsourcingImageUrl,
  type ZsourcingItem, type ZsourcingSearchPayload,
} from '@/api/zsourcing';
import { AppImage } from '@/design/appImage';
import { BrandEyeLoader } from '@/design/BrandEntrance';
import { AppScreen } from '@/design/layout';
import { Skeleton } from '@/design/skeleton';
import { BRAND } from '@/design/tokens.generated';
import { RADIUS, veil } from '@/design/tokens.mobile';
import { useTheme } from '@/design/theme';
import { AppText, Button } from '@/design/ui';
import { AppSheet } from '@/design/sheet/AppSheet';

import { mapZsourcingFailure, sortToParams, type ZsourcingSort } from './model';
import { pushZsourcingHistory, readZsourcingHistory } from './searchHistory';
import { ZsourcingProductCard } from './ZsourcingProductCard';
import { ZS_METRICS, zsPalette } from './zsTheme';
import { zsT } from './zsT';

const PAGE_SIZE = 20;
type PickedPhoto = { uri: string; name: string; type: string };
/** الفلاتر المطبّقة — كلها بارامترات مزوّد موثّقة (سعر/MOQ/مبيعات). */
type ZsFilters = { priceMin: string; priceMax: string; moqMax: string; salesMin: string };
const EMPTY_FILTERS: ZsFilters = { priceMin: '', priceMax: '', moqMax: '', salesMin: '' };
const MOQ_PRESETS = [0, 1, 10, 100];
const SALES_PRESETS = [0, 100, 1000, 5000];

function filterParams(filters: ZsFilters): Record<string, number> {
  const params: Record<string, number> = {};
  if (Number(filters.priceMin) > 0) params.priceStartCny = Number(filters.priceMin);
  if (Number(filters.priceMax) > 0) params.priceEndCny = Number(filters.priceMax);
  if (Number(filters.moqMax) > 0) params.moqEnd = Number(filters.moqMax);
  if (Number(filters.salesMin) > 0) params.saleCountMin = Number(filters.salesMin);
  return params;
}

function filtersActive(filters: ZsFilters): boolean {
  return Object.values(filterParams(filters)).length > 0;
}

/** ضغط الصورة المختارة إلى JPEG نظيف قبل الإرسال (PNG/HEIC الكبيرة كانت سبب فشل البحث البصري). */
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

/** تموجات سيغايها من النموذج المعتمد — pattern دوائر متحدة المركز شفافة. */
function ZsWaves() {
  return (
    <Svg style={StyleSheet.absoluteFill} aria-hidden>
      <Defs>
        <Pattern id="zs-waves" width={ZS_METRICS.heroWavesStep} height={ZS_METRICS.heroWavesStep / 2} patternUnits="userSpaceOnUse">
          {[20, 14, 8].map((r) => (
            <Circle key={`a${r}`} cx={ZS_METRICS.heroWavesStep / 2} cy={ZS_METRICS.heroWavesStep / 2} r={r} fill="none" stroke={BRAND.white} strokeOpacity={0.15} strokeWidth={1.2} />
          ))}
          {[20, 14, 8].map((r) => (
            <Circle key={`b${r}`} cx={0} cy={0} r={r} fill="none" stroke={BRAND.white} strokeOpacity={0.15} strokeWidth={1.2} />
          ))}
          {[20, 14, 8].map((r) => (
            <Circle key={`c${r}`} cx={ZS_METRICS.heroWavesStep} cy={0} r={r} fill="none" stroke={BRAND.white} strokeOpacity={0.15} strokeWidth={1.2} />
          ))}
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#zs-waves)" />
    </Svg>
  );
}

/**
 * الهيرو: مشاهد مولّدة (لا صور منتجات — بيانات مزوّد لا تحتوي بانرات؛ عند
 * اعتماد المالك صوراً تُستبدل الشرائح بصوره بقرار لاحق). التبديل كل 4.5s
 * بتلاشٍ ناعم، ويتوقف عند خفاء التطبيق ومع «تقليل الحركة».
 */
function ZsHero({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const palette = zsPalette(theme.mode === 'dark');
  const scenesRef = useRef([new Animated.Value(1), new Animated.Value(0), new Animated.Value(0)]);
  const sceneIndex = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [motionAllowed, setMotionAllowed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled?.().then((reduced: boolean) => {
      if (!cancelled) setMotionAllowed(!reduced);
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!motionAllowed) return;
    const scenes = scenesRef.current;
    timerRef.current = setInterval(() => {
      if (AppState.currentState !== 'active') return; // خفاء التطبيق ⇒ الحركة تتوقف.
      const previous = sceneIndex.current;
      sceneIndex.current = (previous + 1) % scenes.length;
      Animated.parallel([
        Animated.timing(scenes[previous], { toValue: 0, duration: 900, useNativeDriver: true }),
        Animated.timing(scenes[sceneIndex.current], { toValue: 1, duration: 900, useNativeDriver: true }),
      ]).start();
    }, ZS_METRICS.heroSlideMs);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [motionAllowed]);

  /* ثلاث لوحات ألوان مشتقّة من هوية v3 — زخرفة خلفية لا بيانات. */
  const sceneHues: [string, string, string][] = [
    [palette.jade, palette.seal, palette.indigo],
    [palette.seal, palette.jadeSoft, palette.indigo2],
    [palette.jade, palette.indigo2, palette.seal],
  ];

  return (
    <View testID="zs-hero">
      <LinearGradient colors={[palette.indigo2, palette.indigo]} style={styles.heroGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <ZsWaves />
        {sceneHues.map((hues, index) => (
          <Animated.View key={index} accessibility-hidden style={[StyleSheet.absoluteFill, { opacity: scenesRef.current[index] }]} pointerEvents="none">
            <View style={[styles.heroOrb, { backgroundColor: hues[0], top: -26, left: '8%' }]} />
            <View style={[styles.heroOrb, { backgroundColor: hues[1], top: 6, left: '62%' }]} />
            <View style={[styles.heroOrb, { backgroundColor: hues[2], top: 44, left: '34%' }]} />
          </Animated.View>
        ))}
        {children}
      </LinearGradient>
      {/* الحافة المنحنية للنموذج (ارتفاع 22) — تلفّ الخلفية بلون الصفحة. */}
      <View style={[styles.heroEdge, { backgroundColor: palette.bg }]} />
    </View>
  );
}

function SortChip({ label, active, onPress, testID }: { label: string; active: boolean; onPress: () => void; testID: string }) {
  const theme = useTheme();
  const palette = zsPalette(theme.mode === 'dark');
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, { borderColor: active ? palette.ink : palette.line, backgroundColor: active ? palette.sealSoft : 'transparent' }]}
    >
      <AppText variant="caption" style={{ color: active ? palette.seal : palette.muted }}>{label}</AppText>
    </Pressable>
  );
}

function FilterChipGroup({ title, presets, value, onChange, testPrefix, anyLabel }: {
  title: string;
  presets: number[];
  value: number;
  onChange: (value: number) => void;
  testPrefix: string;
  anyLabel: string;
}) {
  const theme = useTheme();
  const palette = zsPalette(theme.mode === 'dark');
  return (
    <View style={styles.sheetGroup}>
      <AppText variant="bodyStrong" style={{ color: palette.ink }}>{title}</AppText>
      <View style={styles.sheetOptions}>
        {presets.map((preset) => {
          const active = value === preset;
          const label = preset === 0 ? anyLabel : String(preset);
          return (
            <Pressable
              key={preset}
              testID={`${testPrefix}-${preset}`}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(preset)}
              style={[styles.sheetOpt, { borderColor: active ? palette.seal : palette.line, backgroundColor: active ? palette.sealSoft : palette.bg }]}
            >
              <AppText variant="caption" style={{ color: active ? palette.seal : palette.ink }}>{label}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** ورقة الكاميرا (رحلة ① المعتمدة): التقاط + ألبوم + سجل البحث — كما اعتمدت. */
function CameraSheet({ visible, onClose, onCaptured, history, onPickHistory }: {
  visible: boolean;
  onClose: () => void;
  onCaptured: (uri: string) => void;
  history: string[];
  onPickHistory: (query: string) => void;
}) {
  const theme = useTheme();
  const [sheetTab, setSheetTab] = useState<'album' | 'history'>('album');

  const capture = async (fromCamera: boolean) => {
    const permission = fromCamera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    /* القصّ إلزامي قبل الإرسال (أمر المالك 05/12): الحريف يحدّد المنتج ويتجاهل
     * الخلفية — قصّ مربّع بسيط موثوق عبر allowsEditing، ويبقى الإلغاء حرّاً. */
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.8, allowsEditing: true, aspect: [1, 1] })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8, allowsEditing: true, aspect: [1, 1] });
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    onClose();
    onCaptured(asset.uri);
  };

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <View testID="zs-camera-sheet" style={styles.cameraScreen}>
        <View style={styles.cameraTop}>
          <Pressable testID="zs-camera-close" accessibilityRole="button" accessibilityLabel={zsT('zs.search.cancel')} onPress={onClose} style={styles.cameraTopBtn}>
            <Ionicons name="close" size={theme.iconSize.lg} color={BRAND.white} />
          </Pressable>
        </View>
        <View style={styles.cameraBody}>
          <Pressable
            testID="zs-camera-capture"
            accessibilityRole="button"
            accessibilityLabel={zsT('zs.search.pickCamera')}
            onPress={() => void capture(true)}
            style={styles.captureRing}
          >
            <View style={styles.captureInner}>
              <Ionicons name="search-outline" size={theme.iconSize.lg} color={BRAND.white} />
            </View>
          </Pressable>
          <View style={styles.modeSwitch}>
            <View style={styles.modeActive}><AppText variant="bodyStrong" style={{ color: BRAND.white }}>{zsT('zs.camera.mode')}</AppText></View>
          </View>
        </View>
        <View style={styles.albumSheet}>
          <View style={styles.sheetTabs}>
            <Pressable testID="zs-sheet-album" accessibilityRole="button" onPress={() => setSheetTab('album')} style={styles.sheetTab}>
              <AppText variant="bodyStrong" style={{ color: BRAND.white, opacity: sheetTab === 'album' ? 1 : 0.45 }}>{zsT('zs.camera.album')}</AppText>
            </Pressable>
            <Pressable testID="zs-sheet-history" accessibilityRole="button" onPress={() => setSheetTab('history')} style={styles.sheetTab}>
              <AppText variant="bodyStrong" style={{ color: BRAND.white, opacity: sheetTab === 'history' ? 1 : 0.45 }}>{zsT('zs.camera.history')}</AppText>
            </Pressable>
            <Pressable testID="zs-sheet-close" accessibilityRole="button" accessibilityLabel={zsT('zs.search.cancel')} onPress={onClose} style={{ marginLeft: 'auto', padding: 6 }}>
              <Ionicons name="chevron-down" size={theme.iconSize.md} color={BRAND.white} />
            </Pressable>
          </View>
          {sheetTab === 'album' ? (
            <View style={styles.sheetBody}>
              <Button testID="zs-pick-gallery" label={zsT('zs.search.pickGallery')} tone="quiet" block leading={<Ionicons name="images-outline" size={theme.iconSize.sm} />} onPress={() => void capture(false)} />
              <Button testID="zs-pick-camera" label={zsT('zs.search.pickCamera')} tone="quiet" block leading={<Ionicons name="camera-outline" size={theme.iconSize.sm} />} onPress={() => void capture(true)} />
            </View>
          ) : (
            <View style={styles.sheetBody}>
              {history.length === 0 ? (
                <AppText variant="caption" style={{ color: BRAND.white }}>{zsT('zs.camera.emptyHistory')}</AppText>
              ) : (
                history.map((entry) => (
                  <Pressable
                    key={entry}
                    testID={`zs-history-${entry}`}
                    accessibilityRole="button"
                    onPress={() => { onClose(); onPickHistory(entry); }}
                    style={styles.historyRow}
                  >
                    <Ionicons name="search-outline" size={theme.iconSize.sm} color={BRAND.white} />
                    <AppText variant="body" numberOfLines={1} style={{ flex: 1, color: BRAND.white }}>{entry}</AppText>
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

/** أنيميشن الانتظار (رحلة ② المعتمدة): نبض الصورة + نقاط + إلغاء — كما اعتمدت. */
function SearchingOverlay({ visible, photoUri, onCancel }: { visible: boolean; photoUri: string | null; onCancel: () => void }) {
  const theme = useTheme();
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
          <AppText variant="bodyStrong" style={{ color: BRAND.white }}>{zsT('zs.search.searching')}</AppText>
          {dots.map((dot, index) => (
            <Animated.Text key={index} style={{ color: BRAND.white, opacity: dot }}>.</Animated.Text>
          ))}
        </View>
        <Pressable testID="zs-search-cancel" accessibilityRole="button" accessibilityLabel={zsT('zs.search.cancel')} onPress={onCancel} style={styles.overlayCancel}>
          <Ionicons name="close" size={theme.iconSize.md} color={BRAND.white} />
        </Pressable>
      </View>
    </Modal>
  );
}

/** قوالب Masonry بنسب متفاوتة (نفس توزيع النتائج) — لا قفز عند ظهور النتائج. */
function ZsSkeleton() {
  const theme = useTheme();
  const palette = zsPalette(theme.mode === 'dark');
  const pulse = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0.55, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  /* شبكة موحّدة مربّعة (أمر المالك 05/12) — نفس شكل البطاقات فلا قفز عند ظهور النتائج. */
  return (
    <View testID="zs-skeleton" style={styles.gridRow} accessibility-hidden>
      {Array.from({ length: 6 }, (_, index) => (
        <Animated.View key={index} style={[styles.skCard, { backgroundColor: palette.skA, opacity: pulse }]} />
      ))}
    </View>
  );
}

export function ZsourcingSearchScreen() {
  const theme = useTheme();
  const palette = zsPalette(theme.mode === 'dark');

  const [query, setQuery] = useState('');
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [sort, setSort] = useState<ZsourcingSort>('relevance');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [applied, setApplied] = useState<ZsFilters>(EMPTY_FILTERS);
  const [draft, setDraft] = useState<ZsFilters>(EMPTY_FILTERS);
  const [count, setCount] = useState<{ status: 'idle' | 'counting' | 'done'; value: number | null }>({ status: 'idle', value: null });
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<ReturnType<typeof mapZsourcingFailure> | null>(null);
  const [products, setProducts] = useState<ZsourcingItem[]>([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [fxTnd, setFxTnd] = useState<number | null>(null);
  const [info, setInfo] = useState<{ count: number; durationMs: number; zh: string; isChinese: boolean; mode: 'text' | 'image' } | null>(null);
  const [noMore, setNoMore] = useState(false);
  const [cameraSheet, setCameraSheet] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const lastQueryRef = useRef('');

  const params = useLocalSearchParams<{ q?: string; similarImage?: string }>();
  const deepLinkHandled = useRef(false);

  const applyPayload = useCallback((payload: ZsourcingSearchPayload, reset: boolean, mode: 'text' | 'image') => {
    const list = payload.products ?? [];
    setProducts((previous) => (reset ? list : [...previous, ...list]));
    if (payload.fx) setFxTnd(payload.fx.tndPerCny);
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
  const runSearch = useCallback(async (reset: boolean, sortOverride?: ZsourcingSort, queryOverride?: string, filtersOverride?: ZsFilters) => {
    const effectiveQuery = (queryOverride ?? query).trim();
    const effectiveFilters = filtersOverride ?? applied;
    if (loading) return;
    if (!effectiveQuery && !photo) {
      setFailure({ kind: 'generic', code: zsT('zs.search.needInput') as string });
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setFailure(null);
    lastQueryRef.current = effectiveQuery;
    const page = reset ? 1 : pageIndex + 1;
    const effectiveSort = sortOverride ?? sort;
    try {
      const payload = await searchZsourcing({
        query: effectiveQuery,
        pageIndex: page,
        pageSize: PAGE_SIZE,
        ...sortToParams(effectiveSort),
        ...filterParams(effectiveFilters),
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
  }, [applyPayload, loading, pageIndex, photo, query, sort, applied]);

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
      setNoMore(true);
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

  /**
   * العدّاد الحي لورقة الفلاتر (قرار المالك 29/11: live): نداء موثّق للعدد
   * الكلي `total` من المزوّد ب debounce 500ms — يستهلك كريدت ويُعلَن داخل
   * الورقة بنص صادق. العدّ يعمل على آخر كلمة بحث فعّالة.
   */
  useEffect(() => {
    if (!filtersOpen) return;
    const effectiveQuery = (lastQueryRef.current || query).trim();
    if (!effectiveQuery) return;
    let cancelled = false;
    const controller = new AbortController();
    setCount({ status: 'counting', value: null });
    const timer = setTimeout(() => {
      searchZsourcing({
        query: effectiveQuery,
        pageIndex: 1,
        pageSize: 10,
        ...filterParams(draft),
      }, { signal: controller.signal })
        .then((payload) => {
          if (cancelled) return;
          setCount(payload.total != null ? { status: 'done', value: payload.total } : { status: 'idle', value: null });
        })
        .catch(() => { if (!cancelled) setCount({ status: 'idle', value: null }); });
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [filtersOpen, draft, query]);

  const openSheet = () => { setDraft(applied); setFiltersOpen(true); };
  const applySheet = () => {
    setApplied(draft);
    setFiltersOpen(false);
    void runSearch(true, undefined, undefined, draft);
  };
  const clearFilterKey = (key: keyof ZsFilters) => {
    const next = { ...applied, [key]: '' };
    setApplied(next);
    void runSearch(true, undefined, undefined, next);
  };


  // النصان مفكّكان سطراً سطراً — الماسح النصّي يبتلع المفاتيح المتداخلة بنفس السطر.
  let statusText = '';
  if (info) {
    if (info.mode === 'image') {
      statusText = zsT('zs.search.statusImage', { count: info.count, duration: info.durationMs });
    } else {
      statusText = zsT('zs.search.status', { count: info.count, duration: info.durationMs, zh: info.zh });
      if (!info.isChinese) statusText = `${statusText} ${zsT('zs.search.notChinese')}`;
    }
  }

  const failureText = (value: NonNullable<typeof failure>): string => {
    switch (value.kind) {
      case 'notConfigured': return zsT('zs.error.notConfigured');
      case 'rateLimit': return zsT('zs.error.rateLimit');
      case 'queryTooLong': return zsT('zs.error.queryTooLong');
      case 'imageFormat': return zsT('zs.error.imageFormat');
      case 'generic': return value.providerCode
        ? zsT('zs.error.upstream', { code: value.code, providerCode: value.providerCode, message: value.message ?? '' })
        : zsT('zs.error.generic', { code: value.code });
    }
  };

  const activeChips: { key: keyof ZsFilters; label: string }[] = [];
  if (Number(applied.priceMin) > 0 || Number(applied.priceMax) > 0) {
    activeChips.push({ key: 'priceMin', label: `¥${Number(applied.priceMin) > 0 ? applied.priceMin : 0}–${Number(applied.priceMax) > 0 ? applied.priceMax : '∞'}` });
  }
  if (Number(applied.moqMax) > 0) activeChips.push({ key: 'moqMax', label: `MOQ ≤ ${applied.moqMax}` });
  if (Number(applied.salesMin) > 0) activeChips.push({ key: 'salesMin', label: `${zsT('zs.filter.salesTitle')} ≥ ${applied.salesMin}` });

  const showSortRow = !info || info.mode === 'text';

  return (
    <AppScreen scroll={false}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        testID="zs-scroll"
      >
        <ZsHero>
          <View style={styles.heroTop}>
            <AppText variant="h3" style={styles.heroWordmark}>{zsT('zs.search.title')}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel={zsT('zs.cart.title')} onPress={() => router.push('/zsourcing/cart')} style={styles.heroCart} testID="zs-open-cart">
              <Ionicons name="file-tray-full-outline" size={theme.iconSize.md} color={BRAND.white} />
            </Pressable>
          </View>
          <View style={styles.searchRow}>
            <TextInput
              testID="zs-query"
              value={query}
              onChangeText={setQuery}
              placeholder={zsT('zs.search.placeholder')}
              placeholderTextColor={palette.muted}
              style={[styles.input, { color: palette.ink, backgroundColor: palette.surface }]}
              returnKeyType="search"
              onSubmitEditing={() => void runSearch(true)}
            />
            <Pressable testID="zs-camera-open" accessibilityRole="button" accessibilityLabel={zsT('zs.search.pickCamera')} onPress={() => setCameraSheet(true)} style={[styles.cameraBtn, { backgroundColor: palette.surface }]}>
              <Ionicons name="camera-outline" size={theme.iconSize.md} color={palette.ink} />
            </Pressable>
            <Pressable testID="zs-search" accessibilityRole="button" accessibilityLabel={zsT('zs.search.action')} onPress={() => void runSearch(true)} style={{ backgroundColor: palette.seal, borderRadius: RADIUS.md, paddingHorizontal: 16, paddingVertical: 12 }}>
              {loading ? (
                /* v10.8 (أمر المالك): اللوغو المتحرك في بلاصة الدائرة — العين تتحرك
                 * طول البحث على ختم الوضع الحبري. */
                <BrandEyeLoader size={22} />
              ) : (
                <AppText variant="bodyStrong" style={{ color: BRAND.white }}>{zsT('zs.search.action')}</AppText>
              )}
            </Pressable>
          </View>
        </ZsHero>

        {photo ? (
          <View testID="zs-photo-preview" style={[styles.preview, { borderColor: palette.line }]}>
            <AppImage uri={photo.uri} style={styles.previewThumb} decorative />
            <View style={styles.previewActions}>
              <Button testID="zs-photo-remove" label={zsT('zs.search.remove')} tone="quiet" onPress={() => { setPhoto(null); setProducts([]); setInfo(null); }} />
              <Button testID="zs-photo-replace" label={zsT('zs.search.replace')} tone="quiet" onPress={() => setCameraSheet(true)} />
            </View>
          </View>
        ) : null}

        {/* الفرز يعيد البحث فعلياً عند كل ضغطة (إصلاح شكوى المالك) — والبحث بالصورة بلا فرز موثّق فيخفى. */}
        {showSortRow ? (
          <View style={styles.sortRow}>
            <SortChip testID="zs-sort-relevance" label={zsT('zs.search.sortRelevance')} active={sort === 'relevance'} onPress={() => { setSort('relevance'); void runSearch(true, 'relevance'); }} />
            <SortChip testID="zs-sort-price-asc" label={zsT('zs.search.sortPriceAsc')} active={sort === 'priceAsc'} onPress={() => { setSort('priceAsc'); void runSearch(true, 'priceAsc'); }} />
            <SortChip testID="zs-sort-price-desc" label={zsT('zs.search.sortPriceDesc')} active={sort === 'priceDesc'} onPress={() => { setSort('priceDesc'); void runSearch(true, 'priceDesc'); }} />
            <SortChip testID="zs-sort-sales" label={zsT('zs.search.sortSales')} active={sort === 'sales'} onPress={() => { setSort('sales'); void runSearch(true, 'sales'); }} />
            <SortChip testID="zs-filters-toggle" label={zsT('zs.search.filters')} active={filtersOpen || filtersActive(applied)} onPress={openSheet} />
          </View>
        ) : null}

        {showSortRow && activeChips.length > 0 ? (
          <View testID="zs-active-chips" style={styles.sortRow}>
            {activeChips.map((chip) => (
              <Pressable
                key={chip.key}
                accessibilityRole="button"
                accessibilityLabel={zsT('zs.chip.clear', { label: chip.label })}
                onPress={() => clearFilterKey(chip.key)}
                style={[styles.chip, { borderColor: palette.seal, backgroundColor: palette.sealSoft }]}
              >
                <AppText variant="caption" style={{ color: palette.seal }}>{chip.label}</AppText>
                <Ionicons name="close" size={theme.iconSize.xs} color={palette.seal} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {failure ? (
          <View testID="zs-failure" style={[styles.failure, { borderWidth: StyleSheet.hairlineWidth, borderColor: palette.seal }]}>
            <AppText variant="caption" style={{ color: palette.ink }}>{failureText(failure!)}</AppText>
          </View>
        ) : null}
        {info && !loading ? (
          <AppText testID="zs-status" variant="caption" style={{ marginTop: 8, marginHorizontal: 16, color: palette.muted }}>{statusText}</AppText>
        ) : null}

        {loading && products.length === 0 && !photo ? <ZsSkeleton /> : null}

        {products.length > 0 ? (
          <View testID="zs-results" style={styles.gridRow}>
            {products.map((item) => (
              <View key={item.offerId} style={styles.gridCell}>
                <ZsourcingProductCard
                  item={item}
                  tndPerCny={fxTnd}
                  onOpenDetails={(offerId) => router.push({ pathname: '/zsourcing/item', params: { offerId } })}
                  onAddToCart={() => undefined}
                />
              </View>
            ))}
          </View>
        ) : null}

        {loading && products.length > 0 ? (
          /* v10.8 (أمر المالك): فراغ رسمي يقطع لين تطلع النتايج الجاية — لا دائرة. */
          <View style={styles.loadingRow}><Skeleton width="38%" height={14} radius={7} color={palette.muted} /></View>
        ) : null}

        {products.length > 0 && !loading && !noMore && (!info || info.mode === 'text') ? (
          <View style={styles.footer}>
            <Button testID="zs-more" label={zsT('zs.search.more')} tone="quiet" block onPress={() => void runSearch(false)} />
          </View>
        ) : noMore && !loading && info ? (
          <AppText variant="caption" style={[styles.noMore, { color: palette.muted }]}>{zsT('zs.search.noMore')}</AppText>
        ) : null}
      </ScrollView>

      <AppSheet
        open={filtersOpen}
        onDismiss={() => setFiltersOpen(false)}
        header={<AppText variant="bodyStrong">{zsT('zs.filter.title')}</AppText>}
        footer={(
          <View style={styles.sheetFooter}>
            <AppText variant="caption" testID="zs-filter-count" style={{ color: palette.muted }}>
              {count.status === 'done' && count.value !== null
                ? zsT('zs.filter.count', { count: count.value })
                : count.status === 'counting'
                  ? zsT('zs.filter.counting')
                  : ''}
            </AppText>
            <Button testID="zs-filter-apply" label={count.status === 'done' && count.value === 0 ? zsT('zs.filter.countNone') : zsT('zs.search.apply')} onPress={applySheet} />
          </View>
        )}
      >
        <View testID="zs-filters">
          <View style={styles.sheetGroup}>
            <AppText variant="bodyStrong" style={{ color: palette.ink }}>{zsT('zs.filter.priceTitle')}</AppText>
            <View style={styles.priceRangeRow}>
              <TextInput
                testID="zs-filter-price"
                value={draft.priceMin}
                onChangeText={(value) => setDraft({ ...draft, priceMin: value })}
                placeholder={zsT('zs.filter.min')}
                placeholderTextColor={palette.muted}
                keyboardType="numeric"
                style={[styles.filterInput, { borderColor: palette.line, color: palette.ink, backgroundColor: palette.bg }]}
              />
              <AppText variant="caption" style={{ color: palette.muted }}>—</AppText>
              <TextInput
                testID="zs-filter-price-max"
                value={draft.priceMax}
                onChangeText={(value) => setDraft({ ...draft, priceMax: value })}
                placeholder={zsT('zs.filter.max')}
                placeholderTextColor={palette.muted}
                keyboardType="numeric"
                style={[styles.filterInput, { borderColor: palette.line, color: palette.ink, backgroundColor: palette.bg }]}
              />
            </View>
          </View>
          <FilterChipGroup
            title={zsT('zs.filter.moqTitle')}
            presets={MOQ_PRESETS}
            value={Number(draft.moqMax) || 0}
            onChange={(value) => setDraft({ ...draft, moqMax: value > 0 ? String(value) : '' })}
            testPrefix="zs-filter-moq"
            anyLabel={zsT('zs.filter.any')}
          />
          <FilterChipGroup
            title={zsT('zs.filter.salesTitle')}
            presets={SALES_PRESETS}
            value={Number(draft.salesMin) || 0}
            onChange={(value) => setDraft({ ...draft, salesMin: value > 0 ? String(value) : '' })}
            testPrefix="zs-filter-sales"
            anyLabel={zsT('zs.filter.any')}
          />
          <AppText variant="caption" style={styles.creditNote}>{zsT('zs.filter.creditNote')}</AppText>
        </View>
      </AppSheet>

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
  scrollContent: { paddingBottom: 32 },
  heroGrad: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 32 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroWordmark: { color: BRAND.white },
  heroCart: { padding: 8, borderRadius: RADIUS.sm },
  heroOrb: { position: 'absolute', width: 120, height: 120, borderRadius: 60, opacity: ZS_METRICS.heroOrbOpacity },
  heroEdge: { height: ZS_METRICS.heroEdgeHeight, borderTopLeftRadius: ZS_METRICS.heroEdgeHeight, borderTopRightRadius: ZS_METRICS.heroEdgeHeight, marginTop: -ZS_METRICS.heroEdgeHeight },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 10 },
  input: { flex: 1, borderRadius: RADIUS.md, paddingHorizontal: 12, paddingVertical: 12 },
  cameraBtn: { borderRadius: RADIUS.md, padding: 12 },
  preview: { marginTop: 10, marginHorizontal: 16, padding: 10, borderRadius: RADIUS.md, borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', gap: 10 },
  previewThumb: { width: 46, height: 46, borderRadius: RADIUS.sm },
  previewActions: { flexDirection: 'row', gap: 8, flex: 1 },
  sortRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, paddingHorizontal: 16 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.full, borderWidth: StyleSheet.hairlineWidth },
  failure: { marginTop: 10, marginHorizontal: 16, padding: 10, borderRadius: RADIUS.md },
  gridRow: { flexDirection: 'row', flexWrap: 'wrap', gap: ZS_METRICS.cardGap, paddingHorizontal: 16, marginTop: 10 },
  gcol: { flex: 1, gap: ZS_METRICS.cardGap },
  skCard: { width: '48%', aspectRatio: 1, borderRadius: ZS_METRICS.cardRadius },
  gridCell: { width: '48.2%' },
  loadingRow: { paddingVertical: 24, alignItems: 'center' },
  footer: { marginTop: 8, marginBottom: 8, paddingHorizontal: 16 },
  noMore: { textAlign: 'center', paddingVertical: 12 },
  sheetGroup: { marginBottom: 16, gap: 8 },
  sheetOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sheetOpt: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.sm, borderWidth: StyleSheet.hairlineWidth },
  priceRangeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  filterInput: { flex: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 8 },
  creditNote: { marginTop: 4 },
  sheetFooter: { gap: 8 },
  cameraScreen: { flex: 1, backgroundColor: BRAND.black },
  cameraTop: { flexDirection: 'row', justifyContent: 'flex-end', padding: 16 },
  cameraTopBtn: { padding: 6 },
  cameraBody: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 16 },
  captureRing: { width: 78, height: 78, borderRadius: RADIUS.full, borderWidth: 4, borderColor: BRAND.white, alignItems: 'center', justifyContent: 'center' },
  captureInner: { width: 58, height: 58, borderRadius: RADIUS.full, backgroundColor: BRAND.white, alignItems: 'center', justifyContent: 'center' },
  modeSwitch: { marginTop: 16, backgroundColor: veil(0.92), borderRadius: RADIUS.full, paddingHorizontal: 16, paddingVertical: 8 },
  modeActive: { backgroundColor: BRAND.white, borderRadius: RADIUS.full, paddingHorizontal: 16, paddingVertical: 6 },
  albumSheet: { backgroundColor: BRAND.black, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, maxHeight: 320 },
  sheetTabs: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  sheetTab: { paddingVertical: 4 },
  sheetBody: { gap: 8, marginTop: 12 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: StyleSheet.hairlineWidth, borderColor: BRAND.white, borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 10 },
  overlay: { flex: 1, backgroundColor: veil(0.94), alignItems: 'center', justifyContent: 'center' },
  overlayImage: { width: 210, height: 158, borderRadius: RADIUS.md, overflow: 'hidden' },
  overlayTextRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 24 },
  overlayCancel: { marginTop: 40, width: 44, height: 44, borderRadius: RADIUS.full, borderWidth: 1.5, borderColor: BRAND.white, alignItems: 'center', justifyContent: 'center' },
});

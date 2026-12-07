/** One startup presentation only. Never delays the app behind an unbounded animation callback.
 *
 * v10.2 — the owner's verdict (05/12, « دعنا نبدا بل مرحله »): the app-open splash is the
 * owner's zayrovi-loading.html APPLIED TO THE WAIT:
 *  • the pupil MOVES the whole time (his look cycle, 3.6 s loop) — a static page « يبعث جمود »;
 *  • the yellow page STAYS until the interface's FIRST data is ready (even a little: the hero,
 *    the first thing a customer sees) — the customer never lands on a frozen/empty interface;
 *  • a safety cap still reveals the app if the data never lands (never trap anyone).
 * Sequence: pop (.7 s) → the eye looks around while the data loads → reveal (settle 0.86 +
 * cover dissolve) as soon as the first paint has its data. No black anywhere, no surround.
 *
 * v10.3 — the owner's device screenshots (00:48): on cold start the wait showed the DOT
 * ALONE (the ring/stem dropped) and the OS splash banded over the app. Two real causes,
 * two fixes: (1) the mark's Svg box was FRACTIONAL (137.6 dp) — the same paths render
 * fine at integer sizes in the header logo, so the box is rounded now; (2) the window
 * background is the owner's YELLOW from the first frame and the native splash is released
 * at the first frame (both layers share the same yellow + mark, so the handoff is
 * seamless — no band, no white flash). The behavior contract (pop/look/floor/cap) is
 * unchanged.
 *
 * v10.4 — the owner's screenshots (14:14): the OS splash shows the FULL mark, then the
 * in-app wait still shows the dot alone — the mark's Svg (ring+stem) drops on the device
 * while the SAME paths render in the header logo. Verdict: the static mark is now a
 * GENERATED IMAGE from the master (`splash-icon-mark.png`, no eye baked in — images
 * render everywhere, the hero and the app icon are the proof), and the animated pupil
 * stays the only Svg overlay (it rendered on the device). One master, same geometry:
 * the image's disc fills its box exactly like the inline Svg did, so the overlay math
 * (master units → dp) is unchanged.
 *
 * v10.5 — the owner's screenshots (14:06): the wait itself was FULL and moving, but the
 * reveal showed the screen SPLIT — the app's elevated surfaces (header shadow, hero card,
 * floating tab bar) composited ABOVE the overlay on Android, where `zIndex` alone does
 * not lift a sibling over another subtree's elevation. Structural fix, not a patch:
 *  • the overlay carries `elevation` higher than any app surface — one FULL page until
 *    the exit completes, nothing of the app composites above it;
 *  • the overlay itself is TRANSPARENT and the yellow page is its cover layer — so the
 *    exit is ONE clean crossfade to the composed interface (no hard cut, no two halves). */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { BRAND_LOGO, SPLASH_LOGO } from './brandSymbol';
import { useReduceMotion } from './motion';
import { BRAND } from './tokens.generated';

/** Final scale of the splash logo as it fades (a gentle step back, not a zoom). */
export const SETTLE_SCALE = 0.86;
/** The owner's pop: 700 ms, from 55 % (cubic-bezier(.2,.9,.3,1.2)). */
export const POP_MS = 700;
export const POP_FROM = 0.55;
/** The owner's look cycle: the pupil visits five poses in 3.6 s (zayrovi-loading.html, verbatim). */
export const LOOK_MS = 3600;
/** The owner's reveal moment (his model: 2.4 s) — the splash never leaves EARLIER than this. */
export const MIN_VISIBLE_MS = 2_400;
/** Safety: the data never landed → reveal anyway. A blocked customer is worse than a loading one. */
export const SPLASH_MAX_MS = 12_000;
/** Pupil poses in MASTER units (the pupil's centre sits at the owner's 7.9, 9.7 offset from the disc centre). */
export const PUPIL_POSES = [
  [0, 0],
  [-13.9, -14.7],
  [0.1, -15.7],
  [-7.9, 0.3],
  [-15.9, -3.7],
] as const;
/** Fractions of the look cycle (cumulative keyframes of the owner's ay-look keyframes). */
const LOOK_KEYS: { at: number; pose: number }[] = [
  { at: 0, pose: 0 }, { at: 0.12, pose: 0 }, { at: 0.18, pose: 1 }, { at: 0.3, pose: 1 },
  { at: 0.36, pose: 2 }, { at: 0.48, pose: 2 }, { at: 0.54, pose: 3 }, { at: 0.66, pose: 3 },
  { at: 0.72, pose: 4 }, { at: 0.84, pose: 4 }, { at: 0.92, pose: 0 }, { at: 1, pose: 0 },
];

/** The eye: loops the owner's five poses until unmount (it keeps moving during the whole wait). */
function useLookAnimation(reduce: boolean) {
  const look = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  useEffect(() => {
    if (reduce) { look.setValue({ x: 0, y: 0 }); return undefined; }
    const steps = LOOK_KEYS.slice(1).map((key, index) => {
      const previous = LOOK_KEYS[index];
      const [x, y] = PUPIL_POSES[key.pose];
      return Animated.timing(look, {
        toValue: { x, y }, duration: Math.max(1, Math.round((key.at - previous.at) * LOOK_MS)),
        easing: key.pose === previous.pose ? Easing.linear : Easing.inOut(Easing.quad), useNativeDriver: true,
      });
    });
    const cycle = Animated.loop(Animated.sequence(steps));
    cycle.start();
    return () => cycle.stop();
  }, [reduce, look]);
  return look;
}

/**
 * v10.7 (أمر المالك: «واجهة فراغات رمادية قاعدة تعبّي... والعين تتحرك في الوسط»):
 * العين الناظرة كشاشة تحميل مستقلة — نفس العلامة (صورة الماستر بلا عين) والعين
 * المتحركة الوحيدة فوقها — تُركَّب في وسط الواجهة الهيكلية الرمادية فالحريف
 * «ينبظ» أن الواجهة قاعدة تتحمل. حركة reduce: العين ثابتة في المنتصف.
 */
export function BrandEyeLoader({ size = 72, testID = 'brand-eye-loader' }: { size?: number; testID?: string }) {
  const reduce = useReduceMotion();
  const look = useLookAnimation(reduce);
  const fade = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  const started = useRef(false);
  /* نبض الظهور اللطيف للعين المستقلة — 0→1 مرة واحدة (نفس روح الـpop بلا تكرار ولا مؤقّت معلّق). */
  useEffect(() => {
    if (reduce || started.current) return;
    started.current = true;
    Animated.timing(fade, { toValue: 1, duration: POP_MS, easing: Easing.bezier(0.2, 0.9, 0.3, 1.2), useNativeDriver: true }).start();
  }, [reduce, fade]);
  const box = Math.round(size);
  const scale = box / BRAND_LOGO.width; // master units -> dp
  /* زخرفية للإتاحة (مخفية) لكنها قابلة للاستعلام في العقود — لا إخفاء للشجرة */
  return (
    <Animated.View testID={testID} accessibilityElementsHidden
      style={{ width: box, height: box, opacity: fade }}>
      <Image source={require('../../assets/images/splash-icon-mark.png')} style={{ width: box, height: box }} resizeMode="contain" />
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, {
          transform: [
            { translateX: look.x.interpolate({ inputRange: [-20, 1], outputRange: [-20 * scale, scale] }) },
            { translateY: look.y.interpolate({ inputRange: [-20, 1], outputRange: [-20 * scale, scale] }) },
          ],
        }]}
      >
        <Svg width={box} height={box} viewBox={BRAND_LOGO.viewBox}>
          <Path d={BRAND_LOGO.pupil} fill={BRAND.black} />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

export function BrandEntrance({ ready, onShown, onDone }: { ready: boolean; onShown: () => void; onDone: () => void }) {
  const reduce = useReduceMotion();
  const pop = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  const settle = useRef(new Animated.Value(0)).current;
  const cover = useRef(new Animated.Value(1)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const look = useLookAnimation(reduce);
  const callbacks = useRef({ onShown, onDone }); callbacks.current = { onShown, onDone };
  const [measured, setMeasured] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);
  const [capped, setCapped] = useState(false);
  const revealed = useRef(false);
  const shown = useRef(false);
  const onLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    if (layout.width <= 0 || layout.height <= 0) return;
    setMeasured(true);
    if (!shown.current) { shown.current = true; callbacks.current.onShown(); }
  };
  // The pop plays once on paint; the eye loop runs underneath it and keeps running during the wait.
  useEffect(() => {
    if (reduce || measured) return;
    Animated.timing(pop, { toValue: 1, duration: POP_MS, easing: Easing.bezier(0.2, 0.9, 0.3, 1.2), useNativeDriver: true }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measured, reduce]);
  useEffect(() => {
    if (!measured) return;
    const min = setTimeout(() => setMinElapsed(true), Math.max(0, MIN_VISIBLE_MS - POP_MS));
    const cap = setTimeout(() => setCapped(true), SPLASH_MAX_MS);
    return () => { clearTimeout(min); clearTimeout(cap); };
  }, [measured]);
  // The reveal: data ready (and never before the owner's 2.4 s) — or the safety cap.
  useEffect(() => {
    if (!measured || revealed.current) return;
    if (!((ready && (minElapsed || reduce)) || capped)) return;
    revealed.current = true;
    let live = true;
    const complete = () => { if (live) callbacks.current.onDone(); };
    if (reduce) { cover.setValue(0); complete(); return; }
    const sequence = Animated.sequence([
      Animated.timing(settle, { toValue: 1, duration: 420, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.timing(cover, { toValue: 0, duration: 240, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]);
    const deadline = setTimeout(complete, 900);
    sequence.start(complete);
    return () => { live = false; clearTimeout(deadline); sequence.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measured, ready, minElapsed, capped, reduce, settle, cover]);
  /* درس الجهاز (لقطات المالك 00:48): حجم عشري يُسقط مسارات العلامة على بعض الأجهزة —
   * الصحيح الطبيعي هو حجمها المعتمد مقرّباً إلى بكسل كامل (الهيدر والأفاتار أعداد صحيحة وترندر). */
  const box = Math.round(SPLASH_LOGO.height);
  const scale = box / BRAND_LOGO.width; // master units -> dp
  const markStyle = {
    opacity: pop.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }),
    transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [POP_FROM, 1] }) }],
  };
  const settleStyle = {
    opacity: settle.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    transform: [{ scale: settle.interpolate({ inputRange: [0, 1], outputRange: [1, SETTLE_SCALE] }) }],
  };
  /* v10.6 (لقطات المالك 16:53): التركيب حصري — قبل الكشف لا شيء في الشجرة غير السبلاش
   * (app/_layout.tsx)، فلا توجد أصلاً أسطح مرتفعة قد تركّب فوقه. الجذر عاد للصفحة الصفراء
   * الكاملة الخالصة: محاولتا zIndex (v10.3) وelevation (v10.5) فشلتا على الجهاز لأن المعركة
   * نفسها خاطئة — الحل أن يكون السبلاش هو الوحيد المركَّب، لا أن يُرفع فوق آخر. */
  return <Animated.View onLayout={onLayout} testID="brand-entrance" accessibilityRole="progressbar" style={[StyleSheet.absoluteFill, { zIndex: 1000, backgroundColor: BRAND.yellow, alignItems: 'center', justifyContent: 'center', opacity: fade }]}>
    <Animated.View testID="brand-splash-cover" pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: BRAND.yellow, alignItems: 'center', justifyContent: 'center', opacity: cover }]}>
      <Animated.View testID="brand-splash-mark" style={[markStyle, settleStyle]}>
        <View style={{ width: box, height: box }}>
          {/* v10.4: the STATIC mark is a generated IMAGE (no eye baked in) — the device drops
           * the mark's Svg; images render everywhere. The moving pupil below is the ONLY eye. */}
          <Image
            source={require('../../assets/images/splash-icon-mark.png')}
            style={{ width: box, height: box }}
            resizeMode="contain"
          />
          <Animated.View
            testID="brand-splash-pupil"
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, {
              transform: [
                { translateX: look.x.interpolate({ inputRange: [-20, 1], outputRange: [-20 * scale, scale] }) },
                { translateY: look.y.interpolate({ inputRange: [-20, 1], outputRange: [-20 * scale, scale] }) },
              ],
            }]}
          >
            <Svg width={box} height={box} viewBox={BRAND_LOGO.viewBox}>
              <Path d={BRAND_LOGO.pupil} fill={BRAND.black} />
            </Svg>
          </Animated.View>
        </View>
      </Animated.View>
    </Animated.View>
  </Animated.View>;
}

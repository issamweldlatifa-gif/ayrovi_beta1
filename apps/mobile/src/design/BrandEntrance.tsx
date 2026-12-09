/**
 * v10.8 (أمر المالك 09/12/2026: «نحيلقو الاصفر لبان هذا — Skeleton كيما فيسبوك/يوتيوب،
 * واللوغو المتحرك في وسط الشاشة لين تتحمل الصفحة») — الصفحة الصفراء (BrandEntrance
 * v10.2–v10.7) أُحيلت للتقاعد: افتتاح التطبيق هو سبلاش النظام على قماش الهوية
 * (رمادي فاتح/حبري + العلامة، app.json) ويُحرَّر عند أول إطار واجهة، والانتظار
 * داخل الواجهة كله فراغات رسمية (Skeleton بالشيمر) — وهنا تسكن العين الناظرة.
 *
 * BrandEyeLoader: العين المستقلة «اللي يحبها المالك» — نفس الماستر (صورة مولّدة
 * بلا عين مدمجة، درس الجهاز v10.4) والعين المتحركة Svg وحيدة فوقها (نظرة 3.6s بخمس
 * وضعيات، بلا سقف لأنها ليست حاجزًا بل زخرفة انتظار). تُركَّب في وسط الواجهات
 * الهيكلية وفي الأزرار المشغولة (v10.8: Custom Branded Loader في بلاصة الدائرة).
 */
import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { BRAND_LOGO } from './brandSymbol';
import { useReduceMotion } from './motion';
import { BRAND } from './tokens.generated';

/** The owner's pop: 700 ms, from the fade-in of the standalone eye. */
export const POP_MS = 700;
/** The owner's look cycle: the pupil visits five poses in 3.6 s (zayrovi-loading.html, verbatim). */
export const LOOK_MS = 3600;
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

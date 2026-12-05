/** One startup presentation only. Never delays the app behind an unbounded animation callback.
 *
 * v10 handoff (« a. », owner's app-open model zayrovi-loading.html applied to the NATIVE app, 05:22):
 * the splash is the owner's YELLOW PAGE #FBB80F with the ink mark, the logo POPS in (.7s,
 * cubic-bezier(.2,.9,.3,1.2), from 55 %) and the PUPIL LOOKS AROUND (the owner's look cycle, 3.6s:
 * five poses) until the handoff. The logo then settles (scale 1 → SETTLE_SCALE while fading out) and
 * the yellow cover dissolves into the app's canvas: one soft cross-fade, never a cut.
 * No black anywhere: the icon, the avatar and this splash carry NO surround. */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { BrandLogo, brandLogoWidth } from './BrandMark';
import { BrandLoadingIndicator } from './LoadingScreen';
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

function useLookAnimation(reduce: boolean) {
  const look = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  useEffect(() => {
    if (reduce) { look.setValue({ x: 0, y: 0 }); return undefined; }
    const steps = LOOK_KEYS.slice(1).map((key, index) => {
      const previous = LOOK_KEYS[index];
      const [x, y] = PUPIL_POSES[key.pose];
      return Animated.timing(look, {
        toValue: { x, y }, duration: Math.max(1, Math.round((key.at - previous.at) * LOOK_MS)),
        easing: key.pose === LOOK_KEYS[index].pose ? Easing.linear : Easing.inOut(Easing.quad), useNativeDriver: true,
      });
    });
    const cycle = Animated.loop(Animated.sequence(steps));
    cycle.start();
    return () => cycle.stop();
  }, [reduce, look]);
  return look;
}

export function BrandEntrance({ ready, onShown, onDone }: { ready: boolean; onShown: () => void; onDone: () => void }) {
  const reduce = useReduceMotion();
  const [waiting, setWaiting] = useState(false);
  const pop = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  const settle = useRef(new Animated.Value(0)).current;
  const cover = useRef(new Animated.Value(1)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const look = useLookAnimation(reduce);
  const callbacks = useRef({ onShown, onDone }); callbacks.current = { onShown, onDone };
  const [measured, setMeasured] = useState(false);
  const shown = useRef(false);
  const onLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    if (layout.width <= 0 || layout.height <= 0) return;
    setMeasured(true);
    if (!shown.current) { shown.current = true; callbacks.current.onShown(); }
  };
  useEffect(() => {
    if (!measured) return;
    if (reduce) { cover.setValue(0); setWaiting(true); return; }
    let live = true;
    const complete = () => { if (live) { cover.setValue(0); setWaiting(true); } };
    const sequence = Animated.sequence([
      Animated.timing(pop, { toValue: 1, duration: POP_MS, easing: Easing.bezier(0.2, 0.9, 0.3, 1.2), useNativeDriver: true }),
      Animated.delay(300),
      Animated.timing(settle, { toValue: 1, duration: 420, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.delay(80),
      Animated.timing(cover, { toValue: 0, duration: 240, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]);
    const deadline = setTimeout(complete, 1800);
    sequence.start(complete);
    return () => { live = false; clearTimeout(deadline); sequence.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measured, reduce, settle, cover]);
  useEffect(() => {
    if (!ready || !waiting) return;
    let finished = false;
    const done = () => { if (!finished) { finished = true; callbacks.current.onDone(); } };
    if (reduce) { done(); return; }
    const exit = Animated.timing(fade, { toValue: 0, duration: 180, useNativeDriver: true });
    const deadline = setTimeout(done, 260); exit.start(done);
    return () => { finished = true; clearTimeout(deadline); exit.stop(); };
  }, [ready, waiting, reduce, fade]);
  const box = SPLASH_LOGO.height;
  const width = brandLogoWidth(box);
  const scale = width / BRAND_LOGO.width; // master units -> dp
  const markStyle = {
    opacity: pop.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }),
    transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [POP_FROM, 1] }) }],
  };
  const settleStyle = {
    opacity: settle.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    transform: [{ scale: settle.interpolate({ inputRange: [0, 1], outputRange: [1, SETTLE_SCALE] }) }],
  };
  return <Animated.View onLayout={onLayout} testID="brand-entrance" accessibilityRole="progressbar" style={[StyleSheet.absoluteFill, { zIndex: 1000, backgroundColor: BRAND.white, alignItems: 'center', justifyContent: 'center', opacity: fade }]}>
    {waiting ? <BrandLoadingIndicator /> : null}
    <Animated.View testID="brand-splash-cover" pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: BRAND.yellow, alignItems: 'center', justifyContent: 'center', opacity: cover }]}>
      <Animated.View testID="brand-splash-mark" style={[markStyle, settleStyle]}>
        <View style={{ width, height: box }}>
          <BrandLogo height={box} tone="light" />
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
            <Svg width={width} height={box} viewBox={BRAND_LOGO.viewBox}>
              <Path d={BRAND_LOGO.pupil} fill={BRAND.black} />
            </Svg>
          </Animated.View>
        </View>
      </Animated.View>
    </Animated.View>
  </Animated.View>;
}

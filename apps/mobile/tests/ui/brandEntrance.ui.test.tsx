import { act, render, fireEvent } from '@testing-library/react-native';
import { Animated, Image, StyleSheet } from 'react-native';
import Svg from 'react-native-svg';
import { BrandEntrance, BrandEyeLoader, SETTLE_SCALE } from '@/design/BrandEntrance';
import { Path } from 'react-native-svg';
import { BRAND_LOGO, SPLASH_LOGO } from '@/design/brandSymbol';
import appJson from '../../app.json';
import { BRAND } from '@/design/tokens.generated';
import { TabHomeIcon } from '@/design/TabNavIcons';
let mockReduce = false;
let mockMode = 'light';
jest.mock('@/design/motion', () => ({ useReduceMotion: () => mockReduce }));
jest.mock('@/design/theme', () => ({ useTheme: () => ({ mode: mockMode, colors: { ink: '#0A0A0A', muted: '#666666', line: '#E5E5E5' }, iconSize: { md: 24 } }) }));
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); mockReduce = false; mockMode = 'light'; });
it('keeps the Home symbol monochrome in both selection states and themes', () => {
  const tree = render(<TabHomeIcon color="black" focused={false} />);
  expect(tree.UNSAFE_getByType(Svg).props.stroke).toBe('#0A0A0A');
  tree.rerender(<TabHomeIcon color="black" focused />);
  expect(tree.UNSAFE_getByType(Svg).props.stroke).toBe('#0A0A0A');
  mockMode = 'dark';
  tree.rerender(<TabHomeIcon color="black" focused={false} />);
  expect(tree.UNSAFE_getByType(Svg).props.stroke).toBe('#FFFFFF');
  tree.rerender(<TabHomeIcon color="black" focused />);
  expect(tree.UNSAFE_getByType(Svg).props.stroke).toBe('#FFFFFF');
});
it('releases the native splash after paint, waits for the FIRST DATA and completes once even if callbacks are lost', () => {
  jest.useFakeTimers();
  const stub = { start: jest.fn(), stop: jest.fn(), reset: jest.fn() };
  jest.spyOn(Animated, 'sequence').mockReturnValue(stub as never);
  jest.spyOn(Animated, 'loop').mockReturnValue(stub as never);
  const onDone = jest.fn(), onShown = jest.fn();
  const tree = render(<BrandEntrance ready={false} onShown={onShown} onDone={onDone} />);
  expect(onShown).not.toHaveBeenCalled();
  fireEvent(tree.getByTestId('brand-entrance'), 'layout', { nativeEvent: { layout: { width: 390, height: 800, x: 0, y: 0 } } });
  expect(onShown).toHaveBeenCalledTimes(1);
  // data arrives early: the owner's model still holds the page until 2.4 s
  tree.rerender(<BrandEntrance ready onShown={onShown} onDone={onDone} />);
  act(() => jest.advanceTimersByTime(1_000));
  expect(onDone).not.toHaveBeenCalled();
  act(() => jest.advanceTimersByTime(900)); // the 2.4 s floor fires (set at layout, minus the pop)
  expect(onDone).not.toHaveBeenCalled(); // the exit chain schedules its own deadline — next step
  act(() => jest.advanceTimersByTime(1_100));
  expect(onDone).toHaveBeenCalledTimes(1); // the exit deadline fired
  tree.unmount();
  act(() => jest.advanceTimersByTime(2_000));
  expect(onDone).toHaveBeenCalledTimes(1);
});

it('never leaves before 2.4 s and NEVER traps: the safety cap reveals without data', () => {
  jest.useFakeTimers();
  const stub = { start: jest.fn(), stop: jest.fn(), reset: jest.fn() };
  jest.spyOn(Animated, 'sequence').mockReturnValue(stub as never);
  jest.spyOn(Animated, 'loop').mockReturnValue(stub as never);
  const onDone = jest.fn();
  const tree = render(<BrandEntrance ready={false} onShown={() => {}} onDone={onDone} />);
  fireEvent(tree.getByTestId('brand-entrance'), 'layout', { nativeEvent: { layout: { width: 390, height: 800, x: 0, y: 0 } } });
  act(() => jest.advanceTimersByTime(6_000));
  expect(onDone).not.toHaveBeenCalled(); // data still absent — the eye keeps the page alive
  act(() => jest.advanceTimersByTime(6_000)); // the 12 s cap fires — the reveal is armed
  act(() => jest.advanceTimersByTime(1_100)); // its exit deadline completes
  expect(onDone).toHaveBeenCalledTimes(1); // a blocked customer is worse than a loading one
});
it('skips the expanding motion with reduced motion and never blocks a ready app', () => {
  mockReduce = true;
  const onDone = jest.fn();
  const sequence = jest.spyOn(Animated, 'sequence');
  const tree = render(<BrandEntrance ready onShown={() => {}} onDone={onDone} />);
  fireEvent(tree.getByTestId('brand-entrance'), 'layout', { nativeEvent: { layout: { width: 390, height: 800, x: 0, y: 0 } } });
  expect(sequence).not.toHaveBeenCalled();
  expect(onDone).toHaveBeenCalledTimes(1);
});

it('settles the splash logo at the reveal (gentle step back while fading) and never replays on rotation', () => {
  const onShown = jest.fn();
  const sequence = jest.spyOn(Animated, 'sequence');
  const loop = jest.spyOn(Animated, 'loop');
  const tree = render(<BrandEntrance ready onShown={onShown} onDone={() => {}} />);
  const layout = (width: number, height: number) => fireEvent(tree.getByTestId('brand-entrance'), 'layout', { nativeEvent: { layout: { width, height, x: 0, y: 0 } } });
  layout(390, 780);
  act(() => jest.advanceTimersByTime(1_800)); // the 2.4 s floor fires
  act(() => jest.advanceTimersByTime(1_200)); // the reveal exit runs and completes
  expect(onShown).toHaveBeenCalledTimes(1);
  expect(sequence).toHaveBeenCalledTimes(1); // the settle chain, exactly once
  layout(780, 390); // rotation: no replay
  act(() => jest.advanceTimersByTime(1_000));
  expect(sequence).toHaveBeenCalledTimes(1);
  expect(loop).toHaveBeenCalledTimes(1); // the eye loop, started once
  expect(SETTLE_SCALE).toBeGreaterThan(0.8);
  expect(SETTLE_SCALE).toBeLessThan(1);
});

it("BrandEyeLoader (v10.7): the standalone eye for the gray skeleton interface — same master, one moving pupil", () => {
  const tree = render(<BrandEyeLoader size={76} />);
  const paths = tree.UNSAFE_getAllByType(Path);
  expect(paths).toHaveLength(1); // العين المتحركة هي العين الوحيدة (الصورة بلا عين مدمجة)
  expect(paths[0].props.d).toBe(BRAND_LOGO.pupil);
  expect(paths[0].props.fill).toBe(BRAND.black);
  const eye = tree.UNSAFE_getByProps({ testID: 'brand-eye-loader' });
  expect(eye.props.style.width).toBe(76);
  expect(Number.isInteger(eye.props.style.height)).toBe(true);
});

it("starts as the YELLOW page of the owner: same #FBB80F background, ink « a. », pop, the pupil looks (05:22)", () => {
  const tree = render(<BrandEntrance ready={false} onShown={() => {}} onDone={() => {}} />);
  const splash = (appJson.expo.plugins as unknown[]).find((p): p is [string, { backgroundColor: string; imageWidth: number; dark: { backgroundColor: string } }] => Array.isArray(p) && p[0] === 'expo-splash-screen')![1];
  expect(appJson.expo.backgroundColor).toBe(BRAND.yellow); // أول إطار أصفر — بلا وميض أبيض (لقطات المالك 00:48)
  expect(SPLASH_LOGO.imageWidth).toBe(splash.imageWidth);
  expect(BRAND.yellow).toBe(splash.backgroundColor);
  expect(splash.dark.backgroundColor).toBe(splash.backgroundColor);
  // v10.6 (لقطات 16:53): التركيب حصري — السبلاش وحيد في الشجرة قبل الكشف، فالجذر عاد
  // صفحة صفراء كاملة خالصة (لا معركة رفع: zIndex وelevation فشلا على الجهاز).
  const entranceStyle = StyleSheet.flatten(tree.getByTestId('brand-entrance').props.style);
  expect(entranceStyle.backgroundColor).toBe(BRAND.yellow);
  expect(entranceStyle.elevation).toBeUndefined();
  // v10.4 (device shots 14:14): the STATIC mark is the generated IMAGE from the master
  // (the device drops the mark's Svg; images render everywhere - hero and app icon prove it),
  // and the moving pupil stays the only Svg above it.
  const markImage = tree.UNSAFE_getByType(Image);
  expect(JSON.stringify(markImage.props.source)).toContain('splash-icon-mark');
  const paths = tree.UNSAFE_getAllByType(Path);
  expect(paths).toHaveLength(1);
  expect(paths[0].props.d).toBe(BRAND_LOGO.pupil); // the moving pupil is the ONLY eye
  expect(paths[0].props.fill).toBe(BRAND.black);
  const pupilOverlay = tree.getByTestId('brand-splash-pupil');
  expect(pupilOverlay).toBeTruthy();
  // درس الجهاز (لقطات 00:48): الحجم العشري يُسقط المسارات على الجهاز — الصندوق بكسل كامل حصراً (الآن للعين)
  const svg = tree.UNSAFE_getAllByType(Svg).find((s) => s.findAll((n) => n.type === Path && n.props.d === BRAND_LOGO.pupil).length > 0)!;
  // درس الجهاز (لقطات 00:48): الحجم العشري يُسقط الحلقة والساق على الجهاز — الصندوق بكسل كامل حصراً
  expect(svg.props.height).toBe(Math.round(SPLASH_LOGO.height));
  expect(Number.isInteger(svg.props.width)).toBe(true);
  expect(SPLASH_LOGO.width).toBeCloseTo(splash.imageWidth * SPLASH_LOGO.share, 1);
});

import { act, render, fireEvent } from '@testing-library/react-native';
import { Animated, StyleSheet } from 'react-native';
import Svg from 'react-native-svg';
import { BrandEntrance, SETTLE_SCALE } from '@/design/BrandEntrance';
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
it('releases the native splash after paint, waits for readiness and completes once even if animation callbacks are lost', () => {
  jest.useFakeTimers();
  const stub = { start: jest.fn(), stop: jest.fn(), reset: jest.fn() };
  jest.spyOn(Animated, 'sequence').mockReturnValue(stub as never);
  jest.spyOn(Animated, 'loop').mockReturnValue(stub as never);
  const onDone = jest.fn(), onShown = jest.fn();
  const tree = render(<BrandEntrance ready={false} onShown={onShown} onDone={onDone} />);
  expect(onShown).not.toHaveBeenCalled();
  fireEvent(tree.getByTestId('brand-entrance'), 'layout', { nativeEvent: { layout: { width: 390, height: 800, x: 0, y: 0 } } });
  expect(onShown).toHaveBeenCalledTimes(1);
  act(() => jest.advanceTimersByTime(2000)); // past the 1800 ms safety deadline (pop chain = 1740 ms)
  expect(onDone).not.toHaveBeenCalled();
  tree.rerender(<BrandEntrance ready onShown={onShown} onDone={onDone} />);
  act(() => jest.advanceTimersByTime(300));
  expect(onDone).toHaveBeenCalledTimes(1);
  tree.unmount();
  act(() => jest.advanceTimersByTime(2000));
  expect(onDone).toHaveBeenCalledTimes(1);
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

it('settles the splash logo (gentle step back while fading) and does not replay on rotation', () => {
  const onShown = jest.fn();
  const sequence = jest.spyOn(Animated, 'sequence');
  const tree = render(<BrandEntrance ready={false} onShown={onShown} onDone={() => {}} />);
  const layout = (width: number, height: number) => fireEvent(tree.getByTestId('brand-entrance'), 'layout', { nativeEvent: { layout: { width, height, x: 0, y: 0 } } });
  layout(390, 780); layout(780, 390);
  expect(onShown).toHaveBeenCalledTimes(1);
  expect(sequence.mock.calls.length).toBeGreaterThanOrEqual(1); // the settle chain (the look loop may add its own)
  const mark = StyleSheet.flatten(tree.getByTestId('brand-splash-mark').props.style);
  expect(mark.opacity).toBe(1);
  expect(mark.transform).toEqual([{ scale: 1 }]);
  expect(SETTLE_SCALE).toBeGreaterThan(0.8);
  expect(SETTLE_SCALE).toBeLessThan(1);
});

it("starts as the YELLOW page of the owner: same #FBB80F background, ink « a. », pop, the pupil looks (05:22)", () => {
  const tree = render(<BrandEntrance ready={false} onShown={() => {}} onDone={() => {}} />);
  const splash = (appJson.expo.plugins as unknown[]).find((p): p is [string, { backgroundColor: string; imageWidth: number; dark: { backgroundColor: string } }] => Array.isArray(p) && p[0] === 'expo-splash-screen')![1];
  expect(SPLASH_LOGO.imageWidth).toBe(splash.imageWidth);
  expect(BRAND.yellow).toBe(splash.backgroundColor);
  expect(splash.dark.backgroundColor).toBe(splash.backgroundColor);
  expect(StyleSheet.flatten(tree.getByTestId('brand-splash-cover').props.style).backgroundColor).toBe(splash.backgroundColor);
  expect(splash.backgroundColor).toBe(BRAND.yellow); // the owner's yellow page — no black anywhere
  const paths = tree.UNSAFE_getAllByType(Path);
  expect(paths.find((p) => p.props.d === BRAND_LOGO.disc)!.props.fill).toBe(BRAND.yellow);
  expect(paths.find((p) => p.props.d === BRAND_LOGO.ring)!.props.fill).toBe(BRAND.black);
  expect(paths.find((p) => p.props.d === BRAND_LOGO.stem)!.props.fill).toBe(BRAND.black);
  // the ANIMATED pupil overlay exists on top of the mark (it looks around — pop + look, owner's model)
  const pupilOverlay = tree.getByTestId('brand-splash-pupil');
  expect(pupilOverlay).toBeTruthy();
  const svg = tree.UNSAFE_getAllByType(Svg).find((s) => s.findAll((n) => n.type === Path && n.props.d === BRAND_LOGO.ring).length > 0)!;
  expect(svg.props.height).toBe(SPLASH_LOGO.height);
  expect(svg.props.width).toBeCloseTo(SPLASH_LOGO.width, 1);
  expect(SPLASH_LOGO.width).toBeCloseTo(splash.imageWidth * SPLASH_LOGO.share, 1);
});

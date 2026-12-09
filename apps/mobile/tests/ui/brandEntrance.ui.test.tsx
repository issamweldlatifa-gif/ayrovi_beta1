/**
 * v10.8 — العين الناظرة المستقلة (BrandEyeLoader) — «اللي نحبوه» عند المالك.
 *
 * الصفحة الصفراء (BrandEntrance v10.2–v10.7) أُحيلت للتقاعد بأمر المالك 09/12/2026
 * («نحيلقو الاصفر لبان هذا») — افتتاح التطبيق صار سبلاش النظام على قماش الهوية
 * (app.json: رمادي فاتح/حبري + العلامة) والانتظار الداخلي فراغات Skeleton بالشيمر.
 * ما بقي في هذا الملف: العين المتحركة (نفس الماستر: صورة مولّدة بلا عين + pupille Svg
 * وحيدة) ورمز التبويب الرئيسي.
 */
import { render } from '@testing-library/react-native';
import { Animated, Image } from 'react-native';
import Svg from 'react-native-svg';
import { Path } from 'react-native-svg';
import { BrandEyeLoader } from '@/design/BrandEntrance';
import { BRAND_LOGO } from '@/design/brandSymbol';
import { BRAND } from '@/design/tokens.generated';
import { TabHomeIcon } from '@/design/TabNavIcons';

let mockReduce = false;
let mockMode = 'light';
jest.mock('@/design/motion', () => ({ useReduceMotion: () => mockReduce }));
jest.mock('@/design/theme', () => ({ useTheme: () => ({ mode: mockMode, colors: { ink: '#0A0A0A', muted: '#666666', line: '#E5E5E5' }, iconSize: { md: 24 } }) }));
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); mockReduce = false; mockMode = 'light'; });

describe('BrandEyeLoader (v10.8) — العين الناظرة المستقلة', () => {
  it('same master: the generated IMAGE (no baked eye) and the moving pupil as the ONLY Svg eye', () => {
    const tree = render(<BrandEyeLoader size={76} />);
    const paths = tree.UNSAFE_getAllByType(Path);
    expect(paths).toHaveLength(1); // العين المتحركة هي العين الوحيدة (الصورة بلا عين مدمجة)
    expect(paths[0].props.d).toBe(BRAND_LOGO.pupil);
    expect(paths[0].props.fill).toBe(BRAND.black);
    // v10.4 (درس الجهاز): العلامة الثابتة صورة مولّدة من الماستر — لا تركيبة Svg تُسقط
    const images = tree.UNSAFE_getAllByType(Image);
    expect(images).toHaveLength(1);
    expect(JSON.stringify(images[0].props.source)).toContain('splash-icon-mark');
    const eye = tree.UNSAFE_getByProps({ testID: 'brand-eye-loader' });
    expect(eye.props.style.width).toBe(76);
    expect(Number.isInteger(eye.props.style.height)).toBe(true);
    expect(tree.UNSAFE_getByType(Svg).props.height).toBe(76); // صندوق بكسل كامل حصراً
  });

  it('the look cycle starts exactly once and stops on unmount', () => {
    const animation = { start: jest.fn(), stop: jest.fn(), reset: jest.fn() };
    const loop = jest.spyOn(Animated, 'loop').mockReturnValue(animation);
    const tree = render(<BrandEyeLoader size={40} />);
    expect(loop).toHaveBeenCalledTimes(1);
    expect(animation.start).toHaveBeenCalledTimes(1);
    tree.unmount();
    expect(animation.stop).toHaveBeenCalledTimes(1);
  });

  it('reduced motion: the eye stays visible and static — no loop', () => {
    mockReduce = true;
    const loop = jest.spyOn(Animated, 'loop');
    const tree = render(<BrandEyeLoader size={40} />);
    expect(tree.UNSAFE_getAllByType(Path)).toHaveLength(1);
    expect(loop).not.toHaveBeenCalled();
  });

  it('the fractional size rounds to a full pixel (device lesson v10.4)', () => {
    const tree = render(<BrandEyeLoader size={72.4} />);
    const eye = tree.UNSAFE_getByProps({ testID: 'brand-eye-loader' });
    expect(eye.props.style.width).toBe(72);
    expect(Number.isInteger(eye.props.style.height)).toBe(true);
  });
});

describe('رمز التبويب الرئيسي', () => {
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
});

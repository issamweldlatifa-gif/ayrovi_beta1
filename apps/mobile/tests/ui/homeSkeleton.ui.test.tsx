/**
 * v10.7 — الواجهة الهيكلية الرمادية (أمر المالك بعد لقطة RedotPay: «واجهة مع
 * sections كانها فراغات برمادي قاعدة تعبّي... والعين تتحرك في الوسط»):
 *  1. البنية: صف ترويسة + بطاقة هيرو + أربع أصناف + وسط به العين + بقية البنية؛
 *  2. العين: نفس الماستر (صورة بلا عين + العين المتحركة الوحيدة فوقها)؛
 *  3. الصدق: فراغات رسمية (theme.colors.skeleton) بلا محتوى وهمي؛
 *  4. reduce-motion: الفراغات ثابتة والعين ساكنة ظاهرة.
 */
import { render, screen } from '@testing-library/react-native';
import { Animated } from 'react-native';
import Svg from 'react-native-svg';

import { ThemeProvider } from '../../src/design/theme';
import { I18nProvider } from '../../src/i18n';
import { PrefsProvider } from '../../src/state/prefs';
import { BrandEyeLoader } from '../../src/design/BrandEntrance';
import { HomeSkeletonScreen } from '../../src/features/home/HomeSkeletonScreen';
import { Path } from 'react-native-svg';
import { BRAND_LOGO } from '../../src/design/brandSymbol';

jest.mock('expo-image-picker', () => ({ MediaTypeOptions: { Images: 'Images' } }));

let mockReduce = false;
jest.mock('../../src/design/motion', () => ({ useReduceMotion: () => mockReduce }));
afterEach(() => { jest.restoreAllMocks(); mockReduce = false; });

function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PrefsProvider>
      <I18nProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </I18nProvider>
    </PrefsProvider>
  );
}

describe('الواجهة الهيكلية الرمادية (v10.7)', () => {
  it('يبني بنية الحوم بفراغات رسمية: ترويسة + هيرو + أصناف + بطاقة — بلا محتوى وهمي', () => {
    render(<Providers><HomeSkeletonScreen /></Providers>);
    /* الفراغات مخفية إتاحةً (accessibilityElementsHidden) فلا يجدها getByTestId —
     * الاستعلام بخصائصها مباشرة. */
    expect(screen.UNSAFE_getByProps({ testID: 'home-skeleton-hero' })).toBeTruthy();
    expect(screen.UNSAFE_getByProps({ testID: 'home-skeleton-card' })).toBeTruthy();
    // لا نصّ ولا صور منتجات — الفراغ شكل انتظار لا بيانات (الغائب غائب)
    expect(screen.UNSAFE_queryAllByType(Svg)).toHaveLength(1); // العين وحدها ترسم Svg
  });

  it('العين في الوسط: صورة الماستر بلا عين مدمجة + العين المتحركة الوحيدة فوقها — تدور مرة واحدة', () => {
    const loop = jest.spyOn(Animated, 'loop');
    render(<Providers><HomeSkeletonScreen /></Providers>);
    const eye = screen.UNSAFE_getByProps({ testID: 'brand-eye-loader' });
    expect(eye).toBeTruthy();
    const paths = screen.UNSAFE_getAllByType(Path);
    expect(paths).toHaveLength(1);
    expect(paths[0].props.d).toBe(BRAND_LOGO.pupil); // العين المتحركة هي العين الوحيدة
    expect(loop).toHaveBeenCalledTimes(1); // حلقة النظر — مرة واحدة لا أكثر
  });

  it('حركة مخفّضة: العين ظاهرة ساكنة وبلا حلقة — لا جمود ولا حركة', () => {
    mockReduce = true;
    const loop = jest.spyOn(Animated, 'loop');
    render(<Providers><HomeSkeletonScreen /></Providers>);
    expect(screen.UNSAFE_getByProps({ testID: 'brand-eye-loader' })).toBeTruthy();
    expect(loop).not.toHaveBeenCalled();
  });

  it('العين المستقلة BrandEyeLoader: الحجم مقرّب لبكسل كامل (درس الجهاز v10.4)', () => {
    render(<Providers><BrandEyeLoader size={72.4} /></Providers>);
    const eye = screen.UNSAFE_getByProps({ testID: 'brand-eye-loader' });
    expect(eye.props.style.width).toBe(72);
    expect(Number.isInteger(eye.props.style.height)).toBe(true);
  });
});

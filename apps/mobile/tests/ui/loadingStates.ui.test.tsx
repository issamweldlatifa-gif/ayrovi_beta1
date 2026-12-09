/**
 * v10.8 (أمر المالك 09/12/2026: «في بلاصة الـ Spinner العادي وقت الصفحة ولا الـ data
 * تتحمل نعملو Skeleton Loader كيما متاع فيسبوك/يوتيوب — البلايص الفارغة تبان بالرمادي
 * وتعمل أنيماسيون خفيفة لين يطلع المحتوى... واللوغو المتحرك في وسط الشاشة») —
 * عقود نظام التحميل الموحّد:
 *  1. LoadingBlock = فراغات رسمية بالشيمر — لا دائرة دوّارة ولا حلقة v9 القديمة؛
 *  2. Skeleton = رمادي الهوية يقطعه شعاع لمعان واحد (shimmer)؛
 *  3. ProductSkeleton = بنية صفحة المنتج (صورة + عنوان + سعر + شريط شراء) بلا محتوى وهمي؛
 *  4. زر busy = العين المتحركة (Custom Branded Loader) — آخر سبينر أُسقط.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { ThemeProvider } from '../../src/design/theme';
import { I18nProvider } from '../../src/i18n';
import { PrefsProvider } from '../../src/state/prefs';
import { LoadingBlock } from '../../src/design/states';
import { ListSkeleton, Skeleton } from '../../src/design/skeleton';
import { ProductSkeleton } from '../../src/features/product/ProductSkeleton';
import { Button } from '../../src/design/ui';
import { BrandEyeLoader } from '../../src/design/BrandEntrance';

let mockReduce = false;
jest.mock('../../src/design/motion', () => ({ useReduceMotion: () => mockReduce }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: { children?: React.ReactNode }) => children ?? null }));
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

describe('نظام التحميل الموحّد (v10.8)', () => {
  it('LoadingBlock: three official placeholders — no spinning circle, no legacy ring', () => {
    render(<Providers><LoadingBlock /></Providers>);
    expect(screen.getByTestId('loading-skeleton')).toBeTruthy();
    expect(screen.UNSAFE_getAllByType(Skeleton)).toHaveLength(3);
    expect(screen.UNSAFE_queryAllByType(ActivityIndicator)).toHaveLength(0);
    expect(screen.queryByTestId('loading-spinner')).toBeNull();
  });

  it('Skeleton: the identity gray swept by ONE light beam (shimmer, Facebook/YouTube model)', () => {
    render(<Providers><Skeleton width={160} height={20} testID="shimmer-block" /></Providers>);
    // الفراغ مخفي إتاحةً (accessibilityElementsHidden) — الاستعلام بخصائصه (درس v10.7).
    // العقدتان تحملان testID (المكوّن والـView المضيف) — نأخذ الحاملة للنمط المرئي.
    const block = screen.UNSAFE_getAllByProps({ testID: 'shimmer-block' }).find((node) => node.props.style)!;
    const flat = Array.isArray(block.props.style) ? Object.assign({}, ...block.props.style) : block.props.style;
    expect(typeof flat.backgroundColor).toBe('string'); // الرمادي الرسمي حاضر
    // الشعاع يُقاس من عرض الفراغ (onLayout) — نحاكي القياس فتشعّ الواجهة
    fireEvent(block, 'layout', { nativeEvent: { layout: { width: 160, height: 20, x: 0, y: 0 } } });
    expect(screen.UNSAFE_getAllByType(LinearGradient)).toHaveLength(1); // شعاع واحد يقطع
  });

  it('ListSkeleton: avatar + two lines per row (the comments/feeds model)', () => {
    render(<Providers><ListSkeleton count={2} /></Providers>);
    expect(screen.UNSAFE_getAllByType(Skeleton)).toHaveLength(2 * 3);
  });

  it('ProductSkeleton: the product page shape (photo, title, price, buy bar) — nothing invented', () => {
    render(<Providers><ProductSkeleton /></Providers>);
    expect(screen.getByTestId('product-skeleton')).toBeTruthy();
    expect(screen.UNSAFE_getAllByType(Skeleton).length).toBeGreaterThanOrEqual(6);
    expect(screen.UNSAFE_queryAllByType(ActivityIndicator)).toHaveLength(0);
  });

  it('busy button: the moving eye (Branded Loader) — never a dashed circle', () => {
    render(<Providers><Button label="ادفع" tone="commerce" busy onPress={() => {}} testID="pay" /></Providers>);
    expect(screen.UNSAFE_getByProps({ testID: 'pay-busy' })).toBeTruthy();
    expect(screen.UNSAFE_getByType(BrandEyeLoader)).toBeTruthy();
    expect(screen.UNSAFE_queryAllByType(ActivityIndicator)).toHaveLength(0);
  });
});

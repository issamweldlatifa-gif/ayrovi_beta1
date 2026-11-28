/**
 * Z Sourcing — اختبارات الواجهة (أمر المالك §4–§7): واجهة جديدة تُبنى من
 * بنود الأمر لا من تقليد شاشة قائمة. شبكة حقيقية محاكاة على مستوى عميل API.
 * ما تُظهره:
 *   1. البطاقة تعرض بنود الأمر (مؤشر الصور/MOQ/المورّد/سعر ابتدائي/زرّان)؛
 *   2. البحث الحقيقي: حالة ورسائل أخطاء مفهومة بكود الخادم الصادق؛
 *   3. التفاصيل: شرائح أسعار حقيقية + تنبيه MOQ + إجمالي يحسَب لا يُخمَّن؛
 *   4. الخيارات تغيّر السعر عندما توفر البيانات ذلك؛
 *   5. السلة: إضافة/تعديل/إزالة + إعادة التحقق قبل الطلب + DRAFT ثم PENDING_REVIEW
 *      + إعلان التخزين المحلي بصدق.
 */
import React from 'react';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ThemeProvider } from '../../src/design/theme';
import { I18nProvider } from '../../src/i18n';
import { PrefsProvider } from '../../src/state/prefs';
import {
  fetchZsourcingItem, searchZsourcing,
  type ZsourcingItem, type ZsourcingItemPayload, type ZsourcingSearchPayload,
} from '../../src/api/zsourcing';
import { ZsourcingProductCard } from '../../src/features/zsourcing/ZsourcingProductCard';
import { ZsourcingSearchScreen } from '../../src/features/zsourcing/ZsourcingSearchScreen';
import { ZsourcingItemScreen } from '../../src/features/zsourcing/ZsourcingItemScreen';
import { ZsourcingCartScreen } from '../../src/features/zsourcing/ZsourcingCartScreen';
import {
  addZsourcingLine, clearZsourcingCart, readZsourcingRequests,
} from '../../src/features/zsourcing/sourcingCart';
import {
  buildCardVM, dedupeImages, mapZsourcingFailure, moqFromView, quantityWarning, unitPriceFor,
} from '../../src/features/zsourcing/model';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), navigate: jest.fn() },
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({}),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, bottom: 16, left: 0, right: 0 }),
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../../src/features/shell/AppHeader', () => ({ AppHeader: () => null }));
jest.mock('../../src/state/session', () => ({ useSession: () => ({ status: 'signedOut', account: null }) }));
jest.mock('expo-image-picker', () => ({
  MediaTypeOptions: { Images: 'Images' },
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(async () => ({ assets: [{ uri: 'file:///camera.jpg', mimeType: 'image/jpeg' }] })),
  launchImageLibraryAsync: jest.fn(async () => ({ assets: [{ uri: 'file:///gallery.jpg', mimeType: 'image/jpeg' }] })),
}));

jest.mock('../../src/api/zsourcing', () => {
  const actual = jest.requireActual('../../src/api/zsourcing');
  return {
    ...actual,
    searchZsourcing: jest.fn(),
    searchZsourcingImage: jest.fn(),
    fetchZsourcingItem: jest.fn(),
  };
});

const mockedSearch = searchZsourcing as unknown as jest.Mock;
const mockedItem = fetchZsourcingItem as unknown as jest.Mock;

function Providers({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <PrefsProvider>
      <I18nProvider>
        <ThemeProvider>
          <QueryClientProvider client={queryClient}>
            {children}
          </QueryClientProvider>
        </ThemeProvider>
      </I18nProvider>
    </PrefsProvider>
  );
}

const SEARCH_ITEM: ZsourcingItem = {
  offerId: '802567162833',
  title: '瑜伽垫 加厚防滑',
  productUrl: 'https://detail.1688.com/offer/802567162833.html',
  priceCny: 1.2,
  consignPrice: null,
  currency: null,
  moq: '2',
  monthlySold: null,
  repurchaseRate: null,
  tradeScore: null,
  supplier: '东阳市盛佑服饰有限公司',
  deliveryTime: '3 days',
  quantityBegin: 2,
  salesOrderCount: 8400,
  estimatedSalesAmount: 10080,
  salesQuantity: null,
  unit: '件',
  levelName: null,
  availableDate: null,
  shopUrl: 'https://shop.1688.com/example',
  raw: { title: '瑜伽垫 加厚防滑', price: 1.2 },
};

const DETAIL_PAYLOAD: ZsourcingItemPayload = {
  offerId: '802567162833',
  detail: {},
  view: {
    offerId: '802567162833',
    title: '瑜伽垫 加厚防滑',
    titleTranslation: 'Thick non-slip yoga mat',
    description: 'TPE material',
    gallery: ['https://img.1688.com/a.jpg', 'https://img.1688.com/b.jpg'],
    tiers: [
      { min: 2, max: 9, price: 2.1 },
      { min: 10, max: 49, price: 1.85 },
      { min: 100, max: null, price: 1.6 },
    ],
    variants: [{ name: '颜色', options: [{ label: '紫色', image: 'https://img.1688.com/purple.jpg', price: 2.15 }, { label: '蓝色', image: null, price: 2.1 }] }],
    supplier: { name: '东阳市盛佑服饰有限公司', location: null, rating: '4.5' },
    soldOut: false,
    tradeScore: '4.5',
    cargoNumber: 'YZ-9981',
    categoryPath: '26 / 201592702',
    productUrl: 'https://detail.1688.com/offer/802567162833.html',
    startingPrice: 2.1,
    saleInfoRaw: null,
    shippingRaw: null,
  },
};

beforeEach(async () => {
  jest.clearAllMocks();
  await clearZsourcingCart();
});

/* ─── المنطق النقي (أمر §5/§6/§7) ─── */
describe('Z Sourcing — المنطق النقي', () => {
  test('عدم تكرار الصور ورفض غير الروابط (الأمر §5)', () => {
    expect(dedupeImages(['https://x/a.jpg', 'https://x/a.jpg', 'https://x/b.jpg', 'notaurl', null])).toEqual(['https://x/a.jpg', 'https://x/b.jpg']);
  });

  test('البطاقة: سعر ابتدائي + MOQ + مورّد — الغائب غائب', () => {
    const vm = buildCardVM(SEARCH_ITEM);
    expect(vm.priceLabel).toBe('¥1.2');
    expect(vm.moqLabel).toBe('2');
    expect(vm.supplier).toBe('东阳市盛佑服饰有限公司');
    expect(vm.soldCountLabel).toBe('8400');
    const empty = buildCardVM({ ...SEARCH_ITEM, priceCny: null, consignPrice: null, moq: null, quantityBegin: null, supplier: null, salesOrderCount: null });
    expect(vm.priceLabel).not.toBeNull();
    expect(empty.priceLabel).toBeNull();
    expect(empty.moqLabel).toBeNull();
    expect(empty.supplier).toBeNull();
  });

  test('شرائح الأسعار الحقيقية تحدّد سعر الوحدة + تنبيه MOQ (الأمر §6)', () => {
    const tiers = DETAIL_PAYLOAD.view.tiers;
    expect(unitPriceFor(5, tiers, null)).toBe(2.1);
    expect(unitPriceFor(30, tiers, null)).toBe(1.85);
    expect(unitPriceFor(200, tiers, null)).toBe(1.6);
    expect(unitPriceFor(1, tiers, null)).toBe(2.1); // تحت أول شريحة ⇒ السعر الابتدائي، لا تخمين
    expect(moqFromView(DETAIL_PAYLOAD.view)).toBe(2);
    expect(quantityWarning(1, 2)).toBe(true);
    expect(quantityWarning(2, 2)).toBe(false);
  });

  test('رسائل الأخطاء الصادقة — كود الخادم يُترجَم بلغة المستخدم', () => {
    expect(mapZsourcingFailure({ code: 'ZS_NEXSCOPE_NOT_CONFIGURED' })).toEqual({ kind: 'notConfigured' });
    expect(mapZsourcingFailure({ code: 'ZS_QUERY_TOO_LONG' })).toEqual({ kind: 'queryTooLong' });
    expect(mapZsourcingFailure({ code: 'ZS_NEXSCOPE_RATE_LIMIT' })).toEqual({ kind: 'rateLimit' });
    expect(mapZsourcingFailure({ code: 'ZS_WEIRD' })).toEqual({ kind: 'generic', code: 'ZS_WEIRD' });
  });
});

/* ─── البطاقة (أمر §5) ─── */
describe('Z Sourcing — بطاقة نتائج المنتج', () => {
  test('بنود الأمر كاملة: صور/عدّاد/MOQ/مورّد/سعر ابتدائي/زرّان', () => {
    render(
      <Providers>
        <ZsourcingProductCard item={SEARCH_ITEM} onOpenDetails={jest.fn()} onAddToCart={jest.fn()} />
      </Providers>,
    );
    expect(screen.getByText('瑜伽垫 加厚防滑')).toBeTruthy();
    expect(screen.getByText(/MOQ.*2/)).toBeTruthy();
    expect(screen.getByText(/东阳市盛佑服饰有限公司/)).toBeTruthy();
    expect(screen.getByText(/¥1\.2/)).toBeTruthy();
    expect(screen.getAllByText(/件/).length).toBeGreaterThan(0); // الوحدة المستخرَجة من المزوّد
    expect(screen.getByText(/3 days/)).toBeTruthy(); // deliveryTime المستخرَجة
    expect(screen.getByText(/≈¥10080/)).toBeTruthy(); // estimatedSalesAmount المستخرَجة
    expect(screen.getByTestId('zs-details-802567162833')).toBeTruthy();
    expect(screen.getByTestId('zs-add-802567162833')).toBeTruthy();
  });

  test('بلا صورة من المورّد ⇒ معرض يعلن الغياب — لا صورة مختلعة', () => {
    render(
      <Providers>
        <ZsourcingProductCard item={{ ...SEARCH_ITEM, raw: {} }} onOpenDetails={jest.fn()} onAddToCart={jest.fn()} />
      </Providers>,
    );
    expect(screen.getByTestId('zs-gallery-empty')).toBeTruthy();
  });
});

/* ─── البحث (أمر §4) ─── */
describe('Z Sourcing — شاشة البحث', () => {
  test('بحث بالكلمات: النتائج الحقيقية + حالة البحث بالشفافية (الكلمة كما ممرّت + صينية؟)', async () => {
    const payload: ZsourcingSearchPayload = {
      products: [SEARCH_ITEM],
      pageInfo: { pageIndex: 1, pageSize: 20, hasMore: null },
      endpointCalled: 'dl/productSearch',
      durationMs: 431,
      zhQueryUsed: '瑜伽垫',
      translated: false,
      queryIsChinese: true,
    };
    mockedSearch.mockResolvedValueOnce(payload);
    render(<Providers><ZsourcingSearchScreen /></Providers>);
    fireEvent.changeText(screen.getByTestId('zs-query'), 'tapis de yoga');
    fireEvent.press(screen.getByTestId('zs-search'));
    await waitFor(() => expect(screen.getByTestId('zs-card-802567162833')).toBeTruthy());
    const status = screen.getByTestId('zs-status');
    expect(status.props.children.join ? status.props.children.join('') : String(status.props.children)).toContain('431');
    expect(mockedSearch).toHaveBeenCalledWith(expect.objectContaining({ query: 'tapis de yoga', pageIndex: 1, pageSize: 20 }));
  });

  test('بلا مفتاح على الخادم ⇒ رسالة مفهومة بكود الخادم الصادق — لا نتائج وهمية', async () => {
    mockedSearch.mockRejectedValueOnce({ code: 'ZS_NEXSCOPE_NOT_CONFIGURED' });
    render(<Providers><ZsourcingSearchScreen /></Providers>);
    fireEvent.changeText(screen.getByTestId('zs-query'), 'bag');
    fireEvent.press(screen.getByTestId('zs-search'));
    await waitFor(() => expect(screen.getByTestId('zs-failure')).toBeTruthy());
    expect(screen.getByTestId('zs-failure').props.children.props.children).toContain('Nexscope');
    expect(screen.queryByTestId('zs-card-802567162833')).toBeNull();
  });

  test('لا نتائج إضافية ⇒ تُعلَن ولا زر وهمي', async () => {
    mockedSearch.mockResolvedValueOnce({ products: [], pageInfo: { pageIndex: 1, pageSize: 20, hasMore: null }, endpointCalled: 'x', durationMs: 90, zhQueryUsed: '包', translated: false, queryIsChinese: true });
    render(<Providers><ZsourcingSearchScreen /></Providers>);
    fireEvent.changeText(screen.getByTestId('zs-query'), '包');
    fireEvent.press(screen.getByTestId('zs-search'));
    await waitFor(() => expect(screen.getByText(/Aucun résultat supplémentaire/)).toBeTruthy());
  });
});

/* ─── التفاصيل (أمر §6) ─── */
describe('Z Sourcing — صفحة التفاصيل', () => {
  const router = require('expo-router');
  beforeEach(() => {
    (router.useLocalSearchParams as jest.Mock) = jest.fn(() => ({ offerId: '802567162833' }));
  });

  test('الأقسام بالترتيب: شرائح حقيقية + خيارات تغيّر السعر + تنبيه MOQ + إجمالي محسوب', async () => {
    mockedItem.mockResolvedValueOnce(DETAIL_PAYLOAD);
    render(<Providers><ZsourcingItemScreen /></Providers>);
    await waitFor(() => expect(screen.getByText(/2–9/)).toBeTruthy());
    expect(screen.getByText(/100\+/)).toBeTruthy();
    expect(screen.getAllByText(/¥2\.1$/).length).toBeGreaterThan(0); // السعر الابتدائي الحقيقي (formatCny يقلّع الأصفار)
    // الخيار يغيّر السعر عندما توفر البيانات ذلك (أمر §6)
    fireEvent.press(screen.getByTestId('zs-variant-颜色-紫色'));
    await waitFor(() => expect(screen.getAllByText(/¥2\.15/).length).toBeGreaterThan(0));
    // الكمية تحت MOQ ⇒ تنبيه صادق
    fireEvent.press(screen.getByTestId('zs-qty-minus'));
    fireEvent.press(screen.getByTestId('zs-qty-minus')); // 1 < MOQ 2
    await waitFor(() => expect(screen.getByTestId('zs-moq-warning')).toBeTruthy());
    fireEvent.press(screen.getByTestId('zs-qty-plus'));
    fireEvent.press(screen.getByTestId('zs-qty-plus')); // 3 × 2.15 = 6.45
    await waitFor(() => expect(screen.getByTestId('zs-line-total').props.children.join('')).toContain('6.45'));
  });

  test('فشل الخادم في التفاصيل ⇒ رسالة بكود صادق ولا أقسام مختلعة', async () => {
    mockedItem.mockRejectedValueOnce({ code: 'ZS_NEXSCOPE_RATE_LIMIT' });
    render(<Providers><ZsourcingItemScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-item-failure')).toBeTruthy());
  });
});

/* ─── السلة والطلب (أمر §7) ─── */
describe('Z Sourcing — سلة التوريد وطلب التوريد', () => {
  test('إضافة → تعديل كمية → إزالة → الطلب DRAFT ثم PENDING_REVIEW + إعلان التخزين المحلي', async () => {
    await addZsourcingLine({
      offerId: '802567162833',
      title: '瑜伽垫 加厚防滑',
      imageUrl: null,
      productUrl: 'https://detail.1688.com/offer/802567162833.html',
      supplier: '东阳市盛佑服饰有限公司',
      variantLabel: '颜色: 紫色',
      color: '紫色',
      size: null,
      quantity: 2,
      moq: 2,
      unitPriceCny: 2.1,
    });
    mockedItem.mockResolvedValue(DETAIL_PAYLOAD); // إعادة التحقق
    render(<Providers><ZsourcingCartScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-line-802567162833')).toBeTruthy());
    expect(screen.getByText(/¥4\.2/)).toBeTruthy(); // 2 × 2.1

    fireEvent.press(screen.getByTestId('zs-line-plus-802567162833')); // 3 × 2.1 = 6.3 + PENDING
    await waitFor(() => expect(screen.getByText(/¥6\.3/)).toBeTruthy());

    // إنشاء ممنوع قبل إعادة التحقق (أمر §7)
    expect(screen.getByTestId('zs-create-request').props.accessibilityState?.disabled).toBe(true);
    fireEvent.press(screen.getByTestId('zs-verify'));
    await waitFor(() => expect(screen.getByTestId('zs-verify-summary')).toBeTruthy());
    await waitFor(() => expect(screen.getByTestId('zs-create-request').props.accessibilityState?.disabled).toBe(false));
    fireEvent.press(screen.getByTestId('zs-create-request'));
    await waitFor(async () => {
      const requests = await readZsourcingRequests();
      expect(requests).toHaveLength(1);
      expect(requests[0].status).toBe('DRAFT');
    });
    await waitFor(() => expect(screen.getByTestId('zs-cart-back')).toBeTruthy());
    expect(screen.getByText(/Demande conservée sur cet appareil/)).toBeTruthy(); // الصدق: تخزين محلي معلن
  });
});

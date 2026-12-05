/**
 * Z Sourcing — اختبارات الواجهة (v4 — أمر المالك 05/12: إعادة هيكلة عرض Nexscope):
 *   1. البطاقة: صورة مربّعة 1:1 + عنوان نظيف + الدينار بارز فقط (fx غائب ⇒ يُعلَن) + MOQ + شارة إن وُجدت؛
 *   2. الفرز يعيد البحث فعلياً بالبارامترات الموثّقة + القصّ قبل رفع الصورة؛
 *   3. رحلة الكاميرا: ورقة Album/Historique + ضغط JPEG + بحث الصورة + أنيميشن الانتظار؛
 *   4. التفاصيل v4: Thumbnails + تكبير + دينار حي + عدّادات لكل مقاس + تبويبان (مواصفات/صور تفاصيل) + بلا مصنع للّحريف؛
 *   5. دمج أسطر السلة المتطابقة + SKU وصورة المتغير مع السطر؛
 *   6. السلة: إعادة التحقق + DRAFT ثم PENDING_REVIEW ثم الإرسال إلى الفريق (CRM).
 */
import React from 'react';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ThemeProvider } from '../../src/design/theme';
import { I18nProvider } from '../../src/i18n';
import { PrefsProvider } from '../../src/state/prefs';
import {
  fetchZsourcingItem, searchZsourcing, searchZsourcingImage, submitZsourcingOrder,
  type ZsourcingItem, type ZsourcingItemPayload, type ZsourcingSearchPayload,
} from '../../src/api/zsourcing';
import { ZsourcingProductCard } from '../../src/features/zsourcing/ZsourcingProductCard';
import { ZsourcingSearchScreen } from '../../src/features/zsourcing/ZsourcingSearchScreen';
import { ZsourcingItemScreen } from '../../src/features/zsourcing/ZsourcingItemScreen';
import { ZsourcingCartScreen } from '../../src/features/zsourcing/ZsourcingCartScreen';
import {
  addZsourcingLine, clearZsourcingCart, readZsourcingCart, readZsourcingRequests, ZSOURCING_REQUESTS_KEY,
} from '../../src/features/zsourcing/sourcingCart';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  buildCardVM, dedupeImages, mapZsourcingFailure, matchBadgeFromRaw, moqFromView, normalizeTitle,
  piecesLabel, quantityWarning, stripHtml, sumNestedPieces, sumPieces, tndPriceLabel, unitPriceFor,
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
jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: jest.fn(async () => ({ uri: 'file:///compressed.jpg' })),
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
}));

jest.mock('../../src/api/zsourcing', () => {
  const actual = jest.requireActual('../../src/api/zsourcing');
  return {
    ...actual,
    searchZsourcing: jest.fn(),
    searchZsourcingImage: jest.fn(),
    searchZsourcingImageUrl: jest.fn(),
    fetchZsourcingItem: jest.fn(),
    submitZsourcingOrder: jest.fn(),
  };
});

const mockedSearch = searchZsourcing as unknown as jest.Mock;
const mockedImageSearch = searchZsourcingImage as unknown as jest.Mock;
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
    description: '<p>TPE material</p> <img src="https://img.1688.com/desc.jpg"> épais &amp; antidérapant',
    descriptionImages: [],
    shippingEstimate: { cost: null, text: null },
    gallery: ['https://img.1688.com/a.jpg', 'https://img.1688.com/b.jpg'],
    attributes: [{ name: 'Matériau', value: 'TPE' }, { name: 'Lieu d\u2019origine', value: 'Chine' }],
    tiers: [
      { min: 2, max: 9, price: 2.1 },
      { min: 10, max: 49, price: 1.85 },
      { min: 100, max: null, price: 1.6 },
    ],
    variants: [{ name: '颜色', options: [{ label: '紫色', stock: null, skuId: 'sku-1', image: 'https://img.1688.com/purple.jpg', price: 2.15 }, { label: '蓝色', stock: null, skuId: null, image: null, price: 2.1 }] }],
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
  fx: { tndPerCny: 0.5, source: 'pricing_config', fetchedAt: '2026-12-05T09:00:00Z' },
};

/* بنية بمقاسات (أمر المالك 05/12): عدّاد لكل مقاس + طلب عدة مقاسات في سلة واحدة. */
const SIZE_PAYLOAD: ZsourcingItemPayload = {
  offerId: '802567162833',
  detail: {},
  view: {
    ...DETAIL_PAYLOAD.view,
    titleTranslation: null,
    variants: [
      { name: '颜色', options: [{ label: '紫色', stock: null, skuId: null, image: 'https://img.1688.com/purple.jpg', price: null }, { label: '蓝色', stock: null, skuId: null, image: 'https://img.1688.com/blue.jpg', price: null }] },
      { name: '尺码', options: [{ label: 'L', stock: 34, skuId: 'sku-L', image: null, price: 2.05 }, { label: 'XL', stock: null, skuId: null, image: null, price: null }] },
    ],
  },
  fx: { tndPerCny: 0.5, source: 'pricing_config', fetchedAt: '2026-12-05T09:00:00Z' },
};

beforeEach(async () => {
  jest.clearAllMocks();
  await clearZsourcingCart();
});

/* ─── المنطق النقي ─── */
describe('Z Sourcing — المنطق النقي', () => {
  test('عدم تكرار الصور ورفض غير الروابط', () => {
    expect(dedupeImages(['https://x/a.jpg', 'https://x/a.jpg', 'https://x/b.jpg', 'notaurl', null])).toEqual(['https://x/a.jpg', 'https://x/b.jpg']);
  });

  test('البطاقة: العنوان المترجم أولى والصيني ثانوياً — حقول المزوّد حصراً', () => {
    const vm = buildCardVM(SEARCH_ITEM);
    expect(vm.title).toBe('瑜伽垫 加厚防滑'); // لا ترجمة من المزوّد ⇒ الصيني كما هو
    expect(vm.titleZh).toBeNull();
    expect(vm.priceLabel).toBe('¥1.2');
    expect(vm.moqLabel).toBe('2');
    expect(vm.soldCountLabel).toBe('8400');

    const translated = buildCardVM({ ...SEARCH_ITEM, raw: { ...SEARCH_ITEM.raw, subjectTrans: 'Thick anti-slip yoga mat' } });
    expect(translated.title).toBe('Thick anti-slip yoga mat'); // ترجمة المزوّد أولى (شكوى المالك)
    expect(translated.titleZh).toBe('瑜伽垫 加厚防滑');
  });

  test('صورة البطاقة من المفتاح الموثّق imageUrl أولاً (سبب Image non fournie)', () => {
    const withDocumentedImage = buildCardVM({ ...SEARCH_ITEM, raw: { imageUrl: 'https://cbu01.alicdn.com/img/x.jpg' } });
    expect(withDocumentedImage.gallery).toEqual(['https://cbu01.alicdn.com/img/x.jpg']);
  });

  test('stripHtml: وسوم تُقلع وكيانات تُفك (بلا HTML خام في التفاصيل)', () => {
    expect(stripHtml('<p>TPE</p><br>épais &amp; antidérapant <img src="https://x/i.jpg">')).toBe('TPE\népais & antidérapant');
    expect(stripHtml('<div>ق</div>')).toBe('ق');
  });

  test('شرائح الأسعار الحقيقية تحدّد سعر الوحدة + تنبيه MOQ', () => {
    const tiers = DETAIL_PAYLOAD.view.tiers;
    expect(unitPriceFor(5, tiers, null)).toBe(2.1);
    expect(unitPriceFor(30, tiers, null)).toBe(1.85);
    expect(unitPriceFor(200, tiers, null)).toBe(1.6);
    expect(unitPriceFor(1, tiers, null)).toBe(2.1);
    expect(moqFromView(DETAIL_PAYLOAD.view)).toBe(2);
    expect(quantityWarning(1, 2)).toBe(true);
    expect(quantityWarning(2, 2)).toBe(false);
  });

  test('عنوان نظيف (أمر 05/12): دمج التكرار التسويقي + قصّ 80 حرفاً على حدود كلمة', () => {
    expect(normalizeTitle('瑜伽垫 瑜伽垫 瑜伽垫 | 加厚防滑 | 加厚防滑')).toBe('瑜伽垫 · 加厚防滑');
    const long = normalizeTitle('x'.repeat(30) + ' ' + 'y'.repeat(30) + ' ' + 'z'.repeat(30));
    expect(long.length).toBeLessThanOrEqual(81); // 80 + علامة القطع
    expect(long.endsWith('…')).toBe(true);
    expect(long.endsWith(' '.repeat(1))).toBe(false);
  });

  test('الدينار النهائي (أمر 05/12): محوّلنا على fx — fx غائب ⇒ null بصدق', () => {
    expect(tndPriceLabel(1.2, 0.44)).toBe('0,53 DT');
    expect(tndPriceLabel(6.45, 0.5)).toBe('3,23 DT');
    expect(tndPriceLabel(1.2, null)).toBeNull();
    expect(tndPriceLabel(null, 0.44)).toBeNull();
  });

  test('شارة التطابق من المزوّد حصراً (إن وجدت) — الغائب غائب', () => {
    expect(matchBadgeFromRaw({ similarity: 0.98 })).toEqual({ exact: true, value: 0.98 });
    expect(matchBadgeFromRaw({ matchScore: 76 })).toEqual({ exact: false, value: 0.76 });
    expect(matchBadgeFromRaw({})).toBeNull();
    expect(matchBadgeFromRaw(null)).toBeNull();
    expect(matchBadgeFromRaw(undefined)).toBeNull();
  });

  test('مجاميع القطع: عدّادات لكل مقاس داخل كل لون (B2B)', () => {
    expect(sumNestedPieces({ '紫色': { L: 2, XL: 3 }, '蓝色': { L: 1 } })).toBe(6);
    expect(piecesLabel({ L: 2, XL: 3 })).toBe('L:2 · XL:3');
    expect(sumPieces({ L: 0 })).toBe(0);
  });

  test('رسائل الأخطاء الصادقة — كود الخادم يُترجَم بلغة المستخدم', () => {
    expect(mapZsourcingFailure({ code: 'ZS_NEXSCOPE_NOT_CONFIGURED' })).toEqual({ kind: 'notConfigured' });
    expect(mapZsourcingFailure({ code: 'ZS_QUERY_TOO_LONG' })).toEqual({ kind: 'queryTooLong' });
    expect(mapZsourcingFailure({ code: 'ZS_NEXSCOPE_RATE_LIMIT' })).toEqual({ kind: 'rateLimit' });
    expect(mapZsourcingFailure({ code: 'ZS_WEIRD' })).toEqual({ kind: 'generic', code: 'ZS_WEIRD' });
    // بلاغ المالك 05/12: سبب المنبع الحقيقي يصل الشاشة (providerCode + رسالة Nexscope)
    expect(mapZsourcingFailure({ code: 'ZS_NEXSCOPE_UPSTREAM_CODE', providerCode: '500', message: 'upstream busy' }))
      .toEqual({ kind: 'generic', code: 'ZS_NEXSCOPE_UPSTREAM_CODE', providerCode: '500', message: 'upstream busy' });
    expect(mapZsourcingFailure({ code: 'ZS_NEXSCOPE_UPSTREAM_CODE' }))
      .toEqual({ kind: 'generic', code: 'ZS_NEXSCOPE_UPSTREAM_CODE', providerCode: undefined, message: undefined });
  });
});

/* ─── دمج أسطر السلة المتطابقة (شكوى المالك: السلة تكرر السطر) ─── */
describe('Z Sourcing — دمج أسطر السلة المتطابقة', () => {
  test('3 إضافات بنفس المنتج/المتغير ⇒ سطر واحد بكمية 3 — وسعر الأحدث يُعتمد بصدق PENDING', async () => {
    const base = {
      offerId: '802567162833',
      title: '瑜伽垫 加厚防滑',
      imageUrl: null,
      productUrl: 'https://detail.1688.com/offer/802567162833.html',
      supplier: '东阳市盛佑服饰有限公司',
      variantLabel: '颜色: 紫色',
      color: '紫色',
      size: null,
      quantity: 1,
      moq: 2,
      unitPriceCny: 2.1,
    };
    await addZsourcingLine(base);
    await addZsourcingLine(base);
    await addZsourcingLine({ ...base, quantity: 1, unitPriceCny: 2.15 });
    const lines = await readZsourcingCart();
    expect(lines).toHaveLength(1);
    expect(lines[0].quantity).toBe(3);
    expect(lines[0].unitPriceCny).toBe(2.15);
    expect(lines[0].lineTotalCny).toBe(6.45);
    expect(lines[0].verification).toBe('PENDING');
  });

  test('متغير مختلف ⇒ سطر مستقل — لا دمج خاطئ', async () => {
    const base = {
      offerId: '802567162833',
      title: '瑜伽垫 加厚防滑',
      imageUrl: null,
      productUrl: null,
      supplier: null,
      variantLabel: '颜色: 紫色',
      color: '紫色',
      size: null,
      quantity: 1,
      moq: 2,
      unitPriceCny: 2.1,
    };
    await addZsourcingLine(base);
    await addZsourcingLine({ ...base, variantLabel: '颜色: 蓝色', color: '蓝色' });
    const lines = await readZsourcingCart();
    expect(lines).toHaveLength(2);
  });
});

/* ─── البطاقة المضغوطة (تصميم A+) ─── */
describe('Z Sourcing — بطاقة النتائج المضغوطة', () => {
  test('صورة مربعة + الدينار بارز (الحريف لا يرى اليوان — أمر 05/12) + MOQ + مبيعات + زرّان', () => {
    render(
      <Providers>
        <ZsourcingProductCard item={SEARCH_ITEM} tndPerCny={0.44} onOpenDetails={jest.fn()} onAddToCart={jest.fn()} />
      </Providers>,
    );
    expect(screen.getByText('瑜伽垫 加厚防滑')).toBeTruthy();
    expect(screen.getByText('0,53 DT')).toBeTruthy();
    expect(screen.queryByText(/¥1\.2/)).toBeNull(); // اليوان لا يُعرض للحريف
    expect(screen.getByText(/MOQ : 2/)).toBeTruthy();
    expect(screen.getByText(/8,4k vendus/)).toBeTruthy();
    expect(screen.getByTestId('zs-details-802567162833')).toBeTruthy();
    expect(screen.getByTestId('zs-add-802567162833')).toBeTruthy();
  });

  test('fx غائب ⇒ غياب السعر يُعلَن بصدق — لا يوان ولا رقم مختلَع (أمر 05/12)', () => {
    render(
      <Providers>
        <ZsourcingProductCard item={SEARCH_ITEM} onOpenDetails={jest.fn()} onAddToCart={jest.fn()} />
      </Providers>,
    );
    expect(screen.getByText('Prix TND indisponible — taux de change absent.')).toBeTruthy();
    expect(screen.queryByText(/¥/)).toBeNull();
  });

  test('شارة التطابق تظهر فقط حين يوفرها المزوّد (أمر المالك: إن وجدت)', () => {
    render(
      <Providers>
        <ZsourcingProductCard item={{ ...SEARCH_ITEM, raw: { ...SEARCH_ITEM.raw, similarity: 0.98 } }} tndPerCny={0.44} onOpenDetails={jest.fn()} onAddToCart={jest.fn()} />
      </Providers>,
    );
    expect(screen.getByTestId('zs-match-802567162833')).toBeTruthy();
    expect(screen.getByText('Match exact')).toBeTruthy();
  });

  test('بلا صورة من المورّد ⇒ البطاقة تُعلن الغياب — لا صورة مختلعة', () => {
    render(
      <Providers>
        <ZsourcingProductCard item={{ ...SEARCH_ITEM, raw: {} }} onOpenDetails={jest.fn()} onAddToCart={jest.fn()} />
      </Providers>,
    );
    expect(screen.getByTestId('zs-gallery-empty')).toBeTruthy();
  });
});

/* ─── البحث (تصميم A+: شبكة + فرز فعلي + رحلة كاميرا) ─── */
describe('Z Sourcing — شاشة البحث', () => {
  test('بحث بالكلمات: نتائج شبكة عمودين + حالة شفافة (الكلمة كما ممرّت)', async () => {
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
    expect(mockedSearch).toHaveBeenCalledWith(
      expect.objectContaining({ query: 'tapis de yoga', pageIndex: 1, pageSize: 20 }),
      expect.objectContaining({ signal: expect.anything() }),
    );
  });

  test('الفرز يعيد البحث فعلياً — سعر تصاعدي يمرّ للمزوّد بالبارامترات الموثّقة', async () => {
    mockedSearch.mockResolvedValue({ products: [], pageInfo: { pageIndex: 1, pageSize: 20, hasMore: null }, endpointCalled: 'x', durationMs: 12, zhQueryUsed: '包', translated: false, queryIsChinese: true });
    render(<Providers><ZsourcingSearchScreen /></Providers>);
    fireEvent.changeText(screen.getByTestId('zs-query'), '包');
    fireEvent.press(screen.getByTestId('zs-search'));
    await waitFor(() => expect(mockedSearch).toHaveBeenCalled());
    fireEvent.press(screen.getByTestId('zs-sort-price-asc'));
    await waitFor(() => expect(mockedSearch).toHaveBeenLastCalledWith(expect.objectContaining({ sortField: 'price', sortType: 'asc' }), expect.objectContaining({ signal: expect.anything() })));
    fireEvent.press(screen.getByTestId('zs-sort-sales'));
    await waitFor(() => expect(mockedSearch).toHaveBeenLastCalledWith(expect.objectContaining({ sortField: 'saleCount30d', sortType: 'desc' }), expect.objectContaining({ signal: expect.anything() })));
  });

  test('رحلة الكاميرا: ورقة Album/Historique تفتح والاختيار يضغط JPEG ثم يبحث بالصورة', async () => {
    const payload: ZsourcingSearchPayload = {
      products: [SEARCH_ITEM],
      pageInfo: { pageIndex: 1, pageSize: 20, hasMore: null },
      endpointCalled: 'dl/imageSearch',
      durationMs: 3820,
      translated: false,
      queryIsChinese: false,
    };
    mockedImageSearch.mockResolvedValueOnce(payload);
    render(<Providers><ZsourcingSearchScreen /></Providers>);
    fireEvent.press(screen.getByTestId('zs-camera-open'));
    await waitFor(() => expect(screen.getByTestId('zs-camera-sheet')).toBeTruthy());
    fireEvent.press(screen.getByTestId('zs-pick-gallery'));
    await waitFor(() => expect(mockedImageSearch).toHaveBeenCalledTimes(1));
    const { manipulateAsync } = require('expo-image-manipulator');
    expect(manipulateAsync).toHaveBeenCalledWith('file:///gallery.jpg', [{ resize: { width: 1024 } }], { compress: 0.7, format: 'jpeg' });
    expect(mockedImageSearch.mock.calls[0][0]).toMatchObject({ uri: 'file:///compressed.jpg', type: 'image/jpeg' });
    await waitFor(() => expect(screen.getByTestId('zs-card-802567162833')).toBeTruthy());
    const status = screen.getByTestId('zs-status');
    expect(status.props.children.join ? status.props.children.join('') : String(status.props.children)).toContain('image');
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

/* ─── التفاصيل بثلاثة تبويبات (تصميم A+) ─── */
describe('Z Sourcing — صفحة التفاصيل', () => {
  const router = require('expo-router');
  beforeEach(() => {
    (router.useLocalSearchParams as jest.Mock) = jest.fn(() => ({ offerId: '802567162833' }));
    (router.router.push as jest.Mock).mockClear();
  });

  test('الدينار الحيّ (أمر 05/12): شرائح بالدينار + اللون يغيّر السعر + الإجمالي يتبع الكمية', async () => {
    mockedItem.mockResolvedValueOnce(DETAIL_PAYLOAD);
    render(<Providers><ZsourcingItemScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-line-total')).toBeTruthy());
    expect(screen.getAllByText(/2–9/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('1,05 DT').length).toBeGreaterThan(0); // 2.1 × 0.5
    fireEvent.press(screen.getByTestId('zs-variant-颜色-紫色'));
    await waitFor(() => expect(screen.getAllByText('1,08 DT').length).toBeGreaterThan(0)); // 2.15 × 0.5
    fireEvent.press(screen.getByTestId('zs-qty-minus'));
    fireEvent.press(screen.getByTestId('zs-qty-minus'));
    await waitFor(() => expect(screen.getByTestId('zs-moq-warning')).toBeTruthy());
    fireEvent.press(screen.getByTestId('zs-qty-plus'));
    fireEvent.press(screen.getByTestId('zs-qty-plus'));
    const lineTotal = screen.getByTestId('zs-line-total').props.children;
    await waitFor(() => expect(String(Array.isArray(lineTotal) ? lineTotal.join('') : lineTotal)).toContain('3,23 DT')); // 6.45 × 0.5
  });

  test('fx غائب في التفاصيل ⇒ غياب السعر يُعلَن بصدق (لا يوان للحريف)', async () => {
    mockedItem.mockResolvedValueOnce({ ...DETAIL_PAYLOAD, fx: undefined });
    render(<Providers><ZsourcingItemScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-line-total')).toBeTruthy());
    expect(screen.getAllByText('Prix TND indisponible — taux de change absent.').length).toBeGreaterThan(0);
    expect(screen.queryByText(/¥2\.1/)).toBeNull();
  });

  test('Thumbnails + التكبير (أمر 05/12): صف مصغّرات تحت المعرض والعارض يفتح ويُغلق', async () => {
    mockedItem.mockResolvedValueOnce(DETAIL_PAYLOAD);
    render(<Providers><ZsourcingItemScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-thumbs')).toBeTruthy());
    expect(screen.getByTestId('zs-thumb-0')).toBeTruthy();
    expect(screen.getByTestId('zs-thumb-1')).toBeTruthy();
    fireEvent.press(screen.getByTestId('zs-thumb-1'));
    fireEvent.press(screen.getByTestId('zs-zoom-open'));
    await waitFor(() => expect(screen.getByTestId('zs-zoom-close')).toBeTruthy());
    fireEvent.press(screen.getByTestId('zs-zoom-close'));
    await waitFor(() => expect(screen.queryByTestId('zs-zoom-close')).toBeNull());
  });

  test('عدّاد لكل مقاس (أمر 05/12): +/− لكل مقاس بالمخزون وطلب عدة مقاسات بسلة واحدة', async () => {
    mockedItem.mockResolvedValueOnce(SIZE_PAYLOAD);
    render(<Providers><ZsourcingItemScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-size-row-L')).toBeTruthy());
    expect(screen.getByText('Stock : 34')).toBeTruthy(); // المخزون بجانب المقاس — من المزوّد حصراً
    fireEvent.press(screen.getByTestId('zs-size-plus-L'));
    fireEvent.press(screen.getByTestId('zs-size-plus-L'));
    fireEvent.press(screen.getByTestId('zs-size-plus-XL'));
    await waitFor(() => expect(screen.getByTestId('zs-size-count-L').props.children).toBe(2));
    expect(screen.getByTestId('zs-size-count-XL').props.children).toBe(1);
    fireEvent.press(screen.getByTestId('zs-item-add'));
    await waitFor(async () => {
      const lines = await readZsourcingCart();
      expect(lines).toHaveLength(2); // مقاسان ⇒ سطران — B2B بضغطة واحدة
      expect(lines[0].variantLabel).toBe('颜色: 紫色 · 尺码: L');
      expect(lines[0].quantity).toBe(2);
      expect(lines[0].skuId).toBe('sku-L');
      expect(lines[0].variantImage).toBe('https://img.1688.com/purple.jpg');
      expect(lines[1].variantLabel).toBe('颜色: 紫色 · 尺码: XL');
    });
  });

  test('تبويب المواصفات: جدول من المزوّد + وصف نظيف بلا وسوم HTML — ظاهر افتراضياً', async () => {
    mockedItem.mockResolvedValueOnce(DETAIL_PAYLOAD);
    render(<Providers><ZsourcingItemScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-tab-specs')).toBeTruthy());
    expect(screen.getByTestId('zs-spec-table')).toBeTruthy();
    expect(screen.getByText('Matériau')).toBeTruthy();
    expect(screen.getByText('TPE')).toBeTruthy();
    const description = screen.getByTestId('zs-description');
    const text = description.props.children.join ? description.props.children.join('') : String(description.props.children);
    expect(text).not.toContain('<p>');
    expect(text).not.toContain('<img');
    expect(text).toContain('TPE material');
    expect(text).toContain('& antidérapant'); // الكيان فُكّ
  });

  test('تبويب صور التفاصيل: الغائب يُعلَن بصدق (أمر 05/12)', async () => {
    mockedItem.mockResolvedValueOnce(DETAIL_PAYLOAD);
    render(<Providers><ZsourcingItemScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-tab-details')).toBeTruthy());
    fireEvent.press(screen.getByTestId('zs-tab-details'));
    await waitFor(() => expect(screen.getByText('Images détaillées non communiquées par le fournisseur.')).toBeTruthy());
  });

  test('تبويب صور التفاصيل: صور المصنع تُعرض بمعرض موحّد (max-width 100%)', async () => {
    mockedItem.mockResolvedValueOnce({ ...DETAIL_PAYLOAD, view: { ...DETAIL_PAYLOAD.view, descriptionImages: ['https://img.1688.com/detail1.jpg'] } });
    render(<Providers><ZsourcingItemScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-tab-details')).toBeTruthy());
    fireEvent.press(screen.getByTestId('zs-tab-details'));
    await waitFor(() => expect(screen.getByTestId('zs-detail-images')).toBeTruthy());
  });

  test('إخفاء المصنع عن الحريف (أمر 05/12): لا اسم مصنع ولا شريط مورّد في الصفحة', async () => {
    mockedItem.mockResolvedValueOnce(DETAIL_PAYLOAD);
    render(<Providers><ZsourcingItemScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-line-total')).toBeTruthy());
    expect(screen.queryByText(/东阳市盛佑服饰有限公司/)).toBeNull();
    expect(screen.queryByTestId('zs-reco-unavailable')).toBeNull();
    expect(screen.queryByTestId('zs-tab-overview')).toBeNull();
  });

  test('زر البحث المشابه يفتح بحث الصورة برابط الصورة المعروضة (الصورة الرئيسية = لون العرض الافتراضي)', async () => {
    mockedItem.mockResolvedValueOnce(DETAIL_PAYLOAD);
    render(<Providers><ZsourcingItemScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-similar')).toBeTruthy());
    fireEvent.press(screen.getByTestId('zs-similar'));
    await waitFor(() => expect(router.router.push).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/zsourcing', params: expect.objectContaining({ similarImage: 'https://img.1688.com/purple.jpg' }) }),
    ));
  });

  test('فشل الخادم في التفاصيل ⇒ رسالة بكود صادق ولا أقسام مختلعة', async () => {
    mockedItem.mockRejectedValueOnce({ code: 'ZS_NEXSCOPE_RATE_LIMIT' });
    render(<Providers><ZsourcingItemScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-item-failure')).toBeTruthy());
  });
});

/* ─── السلة والطلب ─── */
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
    mockedItem.mockResolvedValue(DETAIL_PAYLOAD);
    render(<Providers><ZsourcingCartScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-line-802567162833')).toBeTruthy());
    expect(screen.getByText(/¥4\.2/)).toBeTruthy();

    fireEvent.press(screen.getByTestId('zs-line-plus-802567162833'));
    await waitFor(() => expect(screen.getByText(/¥6\.3/)).toBeTruthy());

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
    expect(screen.getByText(/Demande conservée sur cet appareil/)).toBeTruthy();
  });

  test('الإرسال إلى الفريق (أمر 05/12 — تكامل CRM): الأسطر كاملة تصل والطلب يصير SUBMITTED', async () => {
    const submitMock = submitZsourcingOrder as unknown as jest.Mock;
    submitMock.mockResolvedValueOnce({ orderId: 'zsord_test1', itemsCount: 1, totalCny: 4.2, totalTnd: 2.1 });
    /* عزل كامل: الطلبات المخزّنة من اختبارات سابقة تُمسح — طلب واحد محدّد. */
    await AsyncStorage.removeItem(ZSOURCING_REQUESTS_KEY);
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
      skuId: 'sku-1',
      variantImage: 'https://img.1688.com/purple.jpg',
    });
    mockedItem.mockResolvedValue(DETAIL_PAYLOAD);
    render(<Providers><ZsourcingCartScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-line-802567162833')).toBeTruthy());
    fireEvent.press(screen.getByTestId('zs-verify'));
    await waitFor(() => expect(screen.getByTestId('zs-create-request').props.accessibilityState?.disabled).toBe(false));
    fireEvent.press(screen.getByTestId('zs-create-request'));
    await waitFor(() => expect(screen.getByTestId(/zs-request-submit-/)).toBeTruthy());
    fireEvent.press(screen.getByTestId(/zs-request-submit-/));
    await waitFor(() => expect(screen.getByTestId('zs-submit-note')).toBeTruthy());
    expect(screen.getByText(/Demande envoyée ✓/)).toBeTruthy();
    expect(submitMock).toHaveBeenCalledWith(expect.objectContaining({
      requestId: expect.any(String),
      lines: [expect.objectContaining({ offerId: '802567162833', skuId: 'sku-1', variantImage: 'https://img.1688.com/purple.jpg', unitPriceCny: 2.1 })],
    }));
    const submittedId = String(submitMock.mock.calls[0][0].requestId);
    const requests = await readZsourcingRequests();
    expect(requests.find((request) => request.requestId === submittedId)?.status).toBe('SUBMITTED');
    expect(requests.find((request) => request.requestId === submittedId)?.submittedAt).not.toBeNull();
    expect(screen.getByText(/Envoyée à l'équipe ✓/)).toBeTruthy();
  });

  test('بلا جلسة ⇒ رسالة صادقة تحثّ الدخول — لا خداع (أمر 05/12)', async () => {
    const submitMock = submitZsourcingOrder as unknown as jest.Mock;
    submitMock.mockRejectedValueOnce({ code: 'ZS_AUTH_REQUIRED' });
    await AsyncStorage.removeItem(ZSOURCING_REQUESTS_KEY);
    await addZsourcingLine({
      offerId: '802567162833',
      title: '瑜伽垫 加厚防滑',
      imageUrl: null,
      productUrl: null,
      supplier: null,
      variantLabel: '',
      color: null,
      size: null,
      quantity: 1,
      moq: null,
      unitPriceCny: null,
    });
    mockedItem.mockResolvedValue(DETAIL_PAYLOAD);
    render(<Providers><ZsourcingCartScreen /></Providers>);
    await waitFor(() => expect(screen.getByTestId('zs-line-802567162833')).toBeTruthy());
    fireEvent.press(screen.getByTestId('zs-verify'));
    await waitFor(() => expect(screen.getByTestId('zs-create-request').props.accessibilityState?.disabled).toBe(false));
    fireEvent.press(screen.getByTestId('zs-create-request'));
    await waitFor(() => expect(screen.getByTestId(/zs-request-submit-/)).toBeTruthy());
    fireEvent.press(screen.getByTestId(/zs-request-submit-/));
    await waitFor(() => expect(screen.getByText(/Connecte-toi pour envoyer/)).toBeTruthy());
  });
});

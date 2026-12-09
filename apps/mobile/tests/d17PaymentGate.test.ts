/**
 * v11.0 — بوابة وسيلة الدفع D17 المحاكاة (أمر المالك 09/12/2026: «كومندات وهم
 * عن طريق دفع D17 للفيديوهات الإشهارية — تتععد كانها حقيقية»):
 *  • بلا علم (`EXPO_PUBLIC_DEMO_PAYMENTS`): D17 تبقى مغلقة — الإنتاج والويب
 *    لا يعرضانها (كما كانت: رقم وحده لا يصنع خلاصاً)؛
 *  • بالعلم (APK العرض حصراً): D17 تتاح في القائمة.
 * الصدق السيرفري محفوظ في الحالتين: الخادم يسجل الوسيلة غير المثبتة
 * `PENDING_SELECTION` — لا ادّعاء خصم في أي بيانات.
 *
 * القناة حقيقية هنا: `src/config/flags` وحدة أوراق بلا تبعيات RN، والعلم يُقرأ
 * من env عند تحميل الوحدة — `resetModules` يعيد التقييم مع تغيّر البيئة.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

const POLICY = {
  governorates: ['Tunis'],
  deposit: { percent: 30, cardDiscountPercent: 0 },
};

afterEach(() => {
  delete process.env.EXPO_PUBLIC_DEMO_PAYMENTS;
  vi.resetModules();
});

describe('وسيلة D17 في السلة — علم وضع العرض', () => {
  it('بلا العلم: D17 معلنة لكنها غير متاحة (نفس سلوك الإنتاج والويب)', async () => {
    const { paymentChoices, parseCommercePolicy } = await import('../src/api/checkout');
    const choices = paymentChoices(parseCommercePolicy(POLICY));
    const d17 = choices.find((choice) => choice.id === 'D17');
    expect(d17).toBeDefined();
    expect(d17!.available).toBe(false);
  });

  it('بالعلم (APK العرض حصراً): D17 تتاح في القائمة', async () => {
    process.env.EXPO_PUBLIC_DEMO_PAYMENTS = '1';
    const { paymentChoices, parseCommercePolicy } = await import('../src/api/checkout');
    const choices = paymentChoices(parseCommercePolicy(POLICY));
    expect(choices.find((choice) => choice.id === 'D17')!.available).toBe(true);
    // FLOUCI تبقى مغلقة حتى في وضع العرض — لا بوابة لها إطلاقاً.
    expect(choices.find((choice) => choice.id === 'FLOUCI')!.available).toBe(false);
  });
});

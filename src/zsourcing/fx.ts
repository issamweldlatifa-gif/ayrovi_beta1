/**
 * Z Sourcing — سعر الصرف المرجعي «≈ TND» (قرار المالك 29/11: استعمال API الصرف
 * الموجود في النظام — لا سعر ثابت مُختلَع مثل 0.43).
 *
 * المصدر: `pricing_config.fx_extra_rates.CNY` الذي يملؤه `src/services/fxRates.ts`
 * (ExchangeRate-API الحي + إعادة التحميل admin «Actualiser les taux»). القيمة
 * معدّل السوق الخام بلا أي هامش تجاري: بطاقة التوريد أداة قراءة للمشتري، والهوامش
 * تبقى في محرك `calculatePrice` حصراً — و«≈» في الواجهة تُعلن أنّها تقريب.
 * غياب CNY (بنية قديمة أو فشل مزوّد الصرف) ⇒ null بصدق — الواجهة تخفي السطر.
 */
import type { QatafoDatabase } from '../db/database';
import type { ZSourcingFx } from './types';

const CNY_SANITY_BAND: [number, number] = [0.001, 20];

export function zsourcingFx(db: QatafoDatabase): ZSourcingFx {
  try {
    const rules = db.getPricingRules();
    const rate = rules.extraRates?.CNY;
    const parsed = Number(rate);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed < CNY_SANITY_BAND[0] || parsed > CNY_SANITY_BAND[1]) {
      return { tndPerCny: null, source: 'absent', fetchedAt: null };
    }
    return {
      tndPerCny: Math.round(parsed * 1e6) / 1e6,
      source: 'pricing_config',
      fetchedAt: rules.fxUpdatedAt ? String(rules.fxUpdatedAt) : null,
    };
  } catch {
    return { tndPerCny: null, source: 'absent', fetchedAt: null };
  }
}

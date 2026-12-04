/**
 * AYWEBs — عقد التقاط الحي بعد توحيد المنصات (05/12، حكم المالك «APK واحد»).
 *
 * الغلاف Capacitor وActivity القارئ تقرّعا — العقد الذي بقي هو ما يخص الأسطح
 * الحية فقط:
 *  • تدفق الالتقاط في تطبيق الزبائن RN (apps/mobile) — مسودة التأكيد ماتت،
 *    والقراءة عند اللمس بدون حلول معاد استخدامها؛
 *  • السكربت المخدوم من الخادم لكل المتاجر المسجلة (shared/aywebsStores) —
 *    مصدر واحد للقارئ، لا قوائم نطاقات منسوخة.
 *
 * (الحدود القديمة CAPTURE_SCRIPT_MAX_BYTES وباريتي التأخير مع Activity الميت
 * سُجّلت في سجل التقاعد — الوريث الحي للتدفق الناتيف هو تطبيق RN.)
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { AYWEBS_STORES } from '../shared/aywebsStores';
import { describeAyWebsCaptureScript } from '../src/aywebs/captureScript';

const RN_CAPTURE_FLOW = readFileSync('apps/mobile/src/features/aywebs/captureFlow.ts', 'utf8');

describe('AYWEBs — السكربت المخدوم لكل المتاجر المسجلة (مصدر واحد)', () => {
  it('لكل متجر (وبدون سجل) سكربت قارئ مخدوم غير فارغ', () => {
    const ids: Array<string | null> = [null, ...AYWEBS_STORES.map((store) => store.id)];
    for (const id of ids) {
      const served = describeAyWebsCaptureScript(id);
      expect(served.text.length, `${id ?? 'legacy'} : سكربت فارغ؟`).toBeGreaterThan(500);
    }
  });

  it('لا قوائم نطاقات marchands منسوخة في السكربت المخدوم — النطاق من store_id', () => {
    for (const store of AYWEBS_STORES) {
      for (const domain of store.domains) {
        // السكربت المخدم لا يضمّن قائمة نطاقات (القارئ يجيء من store_id فقط)
        expect(describeAyWebsCaptureScript(store.id).text).not.toContain(`host === '${domain}'`);
      }
    }
  });
});

describe('AYWEBs — تدفق الالتقاط في تطبيق الزبائن RN', () => {
  it('تأخيرات إعادة المحاولة «بدون سعر» معلنة وثابتة', () => {
    expect(RN_CAPTURE_FLOW).toMatch(/AYWEBS_CAPTURE_PRICE_RETRY_DELAYS_MS = \[450, 1200, 1600\]/);
  });

  it('لا قراءة مزدوجة موروثة (مسودة تأكيد ملغاة)', () => {
    expect(RN_CAPTURE_FLOW).not.toContain('AYWEBS_SELECTION_CONFIRM_DELAY_MS');
  });
});

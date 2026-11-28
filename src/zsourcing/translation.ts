/**
 * Z Sourcing — تحضير كلمة البحث (تصحيح المالك 28/11: **لا AI في البحث إطلاقاً**).
 *
 * AI Core لمحادثة CLEAN حصراً ولم يُفعَّل بعد — لا يُستهلك في البحث بالكلمات
 * ولا بالصور. كلمة البحث تمرّ إلى المزوّد **كما هي**؛ zhQuery الصريحة لها
 * الأولوية. الموثّق رسمياً: keyWord صيني مبسّط ≤50 حرفاً — وما زاد يُرفض
 * بصدق قبل كلفة المزوّد. سلوك المزوّد مع غير الصينية يُرصد حيّاً بالجامع
 * (LIVE-EVIDENCE.md) ويُعلن كما هو — لا تخمين ولا ترجمة عندنا.
 */
import { ZSourcingError } from './nexscope';

/** الموثّق رسمياً من Nexscope: keyWord ≤50 حرفاً. */
export const ZS_KEYWORD_MAX_LENGTH = 50;

/** الأغلبية صينية؟ — شفافية للواجهة (تلميح المستعمل)، لا قرار ترجمة. */
export function looksChinese(query: string): boolean {
  const trimmed = query.trim();
  if (!trimmed) return false;
  const cjk = (trimmed.match(/[\u4e00-\u9fff]/g) ?? []).length;
  return cjk * 2 >= trimmed.length;
}

export interface PreparedSearchQuery {
  /** الكلمة التي تُرسل فعلاً إلى المزوّد — كما أدخلها المستعمل، بلا تحويل. */
  effective: string;
  /** مصدرها: صينية صريحة من المتصل (zhQuery) أو مرور مباشر للكلمة الأصلية. */
  source: 'explicit-zh' | 'as-is';
}

/**
 * التحضير الوحيد: صينية صريحة تُقدَّم، وإلا الكلمة تمر كما هي.
 * ما زاد عن الموثّق (≤50) يُرفض بصدق قبل نداء المزوّد — لا هدر credits
 * ولا كلمة مقتطعة لا يعرفها المستعمل.
 */
export function prepareSearchQuery(query: string, zhQuery?: string): PreparedSearchQuery {
  const explicit = typeof zhQuery === 'string' ? zhQuery.trim() : '';
  if (explicit) {
    if (explicit.length > ZS_KEYWORD_MAX_LENGTH) {
      throw new ZSourcingError(
        'ZS_QUERY_TOO_LONG',
        `zhQuery تتجاوز الموثّق (${ZS_KEYWORD_MAX_LENGTH} حرفاً) — أرسل صينية ≤${ZS_KEYWORD_MAX_LENGTH}.`,
        400,
      );
    }
    return { effective: explicit, source: 'explicit-zh' };
  }
  const trimmed = query.trim();
  if (trimmed.length > ZS_KEYWORD_MAX_LENGTH) {
    throw new ZSourcingError(
      'ZS_QUERY_TOO_LONG',
      `كلمة البحث تتجاوز الموثّق (${ZS_KEYWORD_MAX_LENGTH} حرفاً) — ابحث بكلمة أقصر أو استعمل بحث الصورة.`,
      400,
    );
  }
  return { effective: trimmed, source: 'as-is' };
}


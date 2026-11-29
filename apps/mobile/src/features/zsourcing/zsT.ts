/**
 * Z Sourcing — لغة الواجهة: الفرنسية حصراً (قرار المالك 29/11: «لغة فقط
 * فرنسية أو إنجليزية»). الأداة تتجاهل لغة التطبيق العامّة وتقرأ قاموس fr
 * دائماً — والمفاتيح موجودة في ar أيضاً لسلامة حراسة copy (لكن لا تُعرض).
 * النص الصيني الأصلي من المزوّد يبقى ظاهراً حيث وثّقه التصميم («Texte original»).
 */
import { translate, type TranslationKey, type Vars } from '@/i18n/keys';

export function zsT(key: TranslationKey, vars?: Vars): string {
  return translate('fr', key, vars);
}

export type ZsTranslate = typeof zsT;

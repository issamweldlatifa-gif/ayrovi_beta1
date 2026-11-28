/**
 * Z Sourcing — طبقة الترجمة إلى الصينية المبسّطة (وثائق Nexscope: keyWord صيني ≤50 حرفاً).
 *
 * مبدأ المالك (D20 §7 + أمر Z Sourcing): لا استحواذ — الترجمة **adapter مستقلّ**
 * فوق AI Core (القدرات المشتركة)، وZ Sourcing يستهلكها لا يملكها.
 * المفتاح على الخادم حصراً؛ بلا مفتاح ⇒ رفض صادق — لا تمرير كلمات غير صينية
 * إلى Nexscope خلف كلفتها (درس الشواهد: البحث عن غير الصيني يهدر credits).
 */
import type { AiCompletionRequest } from '../ai-core/contracts';
import { getZayroviAiCore } from '../ai-core/core';

import { ZSourcingError } from './nexscope';

const CACHE_MAX = 200;
const cache = new Map<string, string>();

/** الأغلبية صينية؟ (لا نعيد ترجمة ما المزوّد يقبله أصلاً — صفر كلفة بلا داعٍ). */
export function looksChinese(query: string): boolean {
  const trimmed = query.trim();
  if (!trimmed) return false;
  const cjk = (trimmed.match(/[\u4e00-\u9fff]/g) ?? []).length;
  return cjk * 2 >= trimmed.length;
}

const TRANSLATE_INSTRUCTIONS = [
  'You translate retail search queries into Simplified Chinese for 1688 wholesale search.',
  'Output ONLY the translation — one line, no quotes, no explanations, no pinyin.',
  'Keep product nouns and material words (ex: leather bags → 女式真皮包). Never add words.',
].join(' ');

/** تنظيف مخرجات المزوّد: سطر واحد، بلا اقتباسات/ fences — ما عادش نؤمن مخرجات عشوائية. */
function cleanTranslation(raw: string): string {
  const line = raw
    .split('\n')
    .map((part) => part.trim())
    .find((part) => part.length > 0) ?? '';
  const stripped = line.replace(/^["'«`]+|["'»`]+$/g, '').replace(/^```(?:\w+)?|```$/g, '').trim();
  return stripped.slice(0, 50); // الموثّق: keyWord ≤50 حرفاً
}

export interface ZsourcingTranslation { zh: string; translated: boolean; cached: boolean }

export async function translateQueryToZh(
  query: string,
  options: { timeoutMs?: number } = {},
): Promise<ZsourcingTranslation> {
  const trimmed = query.trim();
  if (looksChinese(trimmed)) return { zh: trimmed, translated: false, cached: false };

  const cached = cache.get(trimmed);
  if (cached) return { zh: cached, translated: true, cached: true };

  const provider = getZayroviAiCore().responses();
  if (!provider.isConfigured()) {
    throw new ZSourcingError(
      'ZS_TRANSLATION_UNAVAILABLE',
      'بحث الكلمات عند Nexscope يتطلّب صينية مبسّطة، وطبقة الترجمة غير مضبوطة على الخادم — استعمل بحث الصورة أو أدخل zhQuery صينياً.',
      503,
    );
  }

  const request: AiCompletionRequest = {
    workload: 'assistant',
    modelClass: 'fast',
    instructions: TRANSLATE_INSTRUCTIONS,
    messages: [{ role: 'user', content: [{ type: 'text', text: trimmed.slice(0, 200) }] }],
    maxOutputTokens: 80,
    temperature: 0,
  };
  let raw = '';
  try {
    const result = await provider.complete(request, AbortSignal.timeout(options.timeoutMs ?? 12_000));
    raw = result.textBlocks.join('');
  } catch (error) {
    throw new ZSourcingError('ZS_TRANSLATION_UNAVAILABLE', 'فشلت طبقة الترجمة — لم نمرّر كلمة غير مضمونة إلى المزوّد.', 503,
      error instanceof Error ? error.name : null);
  }
  const zh = cleanTranslation(raw);
  if (!zh) {
    throw new ZSourcingError('ZS_TRANSLATION_UNAVAILABLE', 'الترجمة ردّت فارغة — لم نمرّر كلمة غير مضمونة إلى المزوّد.', 503);
  }
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(trimmed, zh);
  return { zh, translated: true, cached: false };
}

/** للاختبارات: تفريغ ذاكرة الترجمة (لا تأثير إنتاجياً). */
export function resetZsourcingTranslationCacheForTests(): void {
  cache.clear();
}

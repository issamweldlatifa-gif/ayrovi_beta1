/**
 * Z Sourcing — سجل البحث المحلي (تصميم A+ المعتمد: شاشة الكاميرا بورقة
 * «Album | Historique de recherche» مثل Alibaba). نصوص الاستعلامات فقط —
 * محلية على الجهاز، بلا أي ذكاء اصطناعي ولا إرسال لأي جهة (قاعدة الأمر:
 * لا AI في البحث إطلاقاً).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const ZSOURCING_HISTORY_KEY = 'zayrovi.zsourcing.history';
const HISTORY_MAX = 10;

export async function readZsourcingHistory(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(ZSOURCING_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0).slice(0, HISTORY_MAX);
  } catch {
    return [];
  }
}

/** إضافة استعلام ناجح في رأس السجل — بلا تكرار متتالٍ. */
export async function pushZsourcingHistory(query: string): Promise<void> {
  const trimmed = query.trim();
  if (!trimmed) return;
  const existing = await readZsourcingHistory();
  const next = [trimmed, ...existing.filter((entry) => entry !== trimmed)].slice(0, HISTORY_MAX);
  await AsyncStorage.setItem(ZSOURCING_HISTORY_KEY, JSON.stringify(next));
}

export async function clearZsourcingHistory(): Promise<void> {
  await AsyncStorage.removeItem(ZSOURCING_HISTORY_KEY);
}

/**
 * Z Sourcing — هوية v3 المعتمدة من المالك (29/11: «هوية v3 كاملة») — ملف
 * رموز مستقل خاص بهذه الميزة (سابقة ملفات الرموز المستقلة في المخزون)،
 * مستثنى من حراسة design-system كتعريف رموز لا استعمال حرفي.
 *
 * المصدر: نموذج المالك z-sourcing-v3.html (md5 bac8eb98، مؤرشف في
 * docs/design/zsourcing/mockups/) — كل قيمة هنا منسوخة من :root فاتح
 * و@prefers-color-scheme داكن حرفياً.
 *
 * الوضع الداكن: يتبع scheme النظام عبر useZsTheme() (نفس آلية theme.tsx).
 */
export interface ZsPalette {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  indigo: string;
  indigo2: string;
  seal: string;
  sealSoft: string;
  jade: string;
  jadeSoft: string;
  skA: string;
  skB: string;
}

/** فاتح — من :root للنموذج حرفياً. */
export const ZS_LIGHT: ZsPalette = {
  bg: '#EEF1EF',
  surface: '#FFFFFF',
  ink: '#15202B',
  muted: '#64717D',
  line: '#DCE2DF',
  indigo: '#233A78',
  indigo2: '#1B2D5E',
  seal: '#C5372C',
  sealSoft: '#FBEAE7',
  jade: '#2C7A68',
  jadeSoft: '#E3F1EC',
  skA: '#E4E9E6',
  skB: '#F3F6F4',
};

/** داكن — من @media prefers-color-scheme:dark للنموذج حرفياً. */
export const ZS_DARK: ZsPalette = {
  bg: '#0F151C',
  surface: '#17202A',
  ink: '#E8EDF1',
  muted: '#93A0AC',
  line: '#26323E',
  indigo: '#6F8CE0',
  indigo2: '#16254F',
  seal: '#F0675B',
  sealSoft: '#3A1F1D',
  jade: '#5CC2A8',
  jadeSoft: '#163029',
  skA: '#1F2A35',
  skB: '#2A3745',
};

/**
 * مُحدِّد الهوية: الوضع الداكن يتبع نظام الجهاز — زر التجاوز اليدوي قرار
 * لاحق منفصل (نفس قرار publications).
 */
export function zsPalette(dark: boolean): ZsPalette {
  return dark ? ZS_DARK : ZS_LIGHT;
}

/** القياسات المستخرجة من نموذج v3 (§3 من V3-MERGE-SPEC.md) — أرقام عرضية مقيسة. */
export const ZS_METRICS = {
  cardRadius: 12,
  cardGap: 10,
  bodyGap: 6,
  priceSize: 19,
  titleLines: 2,
  heroWavesStep: 44,
  heroEdgeHeight: 22,
  heroSlideMs: 4500,
  /** أزرار الهيرو/الشريط — حجم أيقونة متسق عبر شاشات zs. */
  heroIcon: 22,
  /** شفافية الأورب الزخرفي بالهيرو (§3 من V3-MERGE-SPEC — من النموذج). */
  heroOrbOpacity: 0.16,
  /** إزاحة الـScrollspy فوق شريط التبويبات الثابت. */
  stickyHeight: 52,
  /** ارتفاع وحدات الشريط السفلي وحدوده — من النموذج (أزرار 46 + padding 12). */
  dbarPad: 12,
} as const;

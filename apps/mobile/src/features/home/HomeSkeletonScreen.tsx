/**
 * الواجهة الهيكلية الرمادية (v10.7 — أمر المالك بعد لقطة RedotPay: «واجهة مع
 * sections كانها فراغات برمادي قاعدة تعبّي... وعود ينبظ بأنها قاعدة تتحمل،
 * والعين تتحرك في الوسط»): نفس بنية شاشة الحوم مرسومة بفراغات رمادية رسمية
 * (Skeleton — jeton `theme.colors.skeleton` #F2F2F2) والعين الناظرة في الوسط.
 *
 * الصدق: لا محتوى وهمي — الفراغات تُظهر الشكل المنتظر فقط، وكل قسم حقيقي يملأ
 * مكانه حين تصل بياناته (الأقسام ترسم نفسها عند الجاهزية) — القاعدة «الغائب
 * غائب» صامدة: الفراغ شكل انتظار لا بيانات.
 */
import { View } from 'react-native';

import { BrandEyeLoader } from '@/design/BrandEntrance';
import { Skeleton } from '@/design/skeleton';
import { useTheme } from '@/design/theme';

export function HomeSkeletonScreen() {
  const theme = useTheme();
  /* الشكل الانتظاري مرئي للإتاحة كبنية فارغة — الفراغات نفسها مخفية داخل Skeleton */
  return (
    <View testID="home-skeleton"
      style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8 }}>
      {/* صف الترويسة: الرمز + حبّة Plus + الجرزان — بنفس توزيع AppHeader الثابت. */}
      <View style={styles.headerRow}>
        <Skeleton width={44} height={44} radius={22} />
        <View style={{ flex: 1 }} />
        <Skeleton width={110} height={34} radius={17} />
        <Skeleton width={34} height={34} radius={17} />
        <Skeleton width={34} height={34} radius={17} />
      </View>
      {/* بطاقة الهيرو: نفس النسبة البطولية للبطاقة الحقيقية. */}
      <Skeleton style={{ alignSelf: 'stretch', aspectRatio: 4 / 3 }} radius={theme.radius.lg} testID="home-skeleton-hero" />
      {/* صف الأصناف: أربع دوائر وشريط صغير تحت كل واحدة. */}
      <View style={styles.categories}>
        {[0, 1, 2, 3].map((index) => (
          <View key={index} style={styles.category}>
            <Skeleton width={64} height={64} radius={32} />
            <Skeleton width={44} height={10} radius={5} style={{ marginTop: 8 }} />
          </View>
        ))}
      </View>
      {/* الوسط: العين الناظرة — «لقو ليطور في وسط» (أمر المالك) — المرن يمدها. */}
      <View style={styles.eyeCenter}>
        <BrandEyeLoader size={76} />
      </View>
      {/* بقية البنية: عنوان قسم + بطاقة كبيرة + سطران. */}
      <Skeleton width={'40%'} height={16} radius={8} />
      <Skeleton style={{ alignSelf: 'stretch', marginTop: 12 }} height={140} radius={theme.radius.lg} testID="home-skeleton-card" />
      <View style={styles.rows}>
        <Skeleton width={'70%'} height={12} radius={6} />
        <Skeleton width={'55%'} height={12} radius={6} />
      </View>
    </View>
  );
}

const styles = {
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  categories: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
  category: { alignItems: 'center' },
  eyeCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  rows: { gap: 8, marginTop: 12, marginBottom: 24 },
} as const;

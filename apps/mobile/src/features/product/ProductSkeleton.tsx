/**
 * v10.8 (أمر المالك 09/12: «تفاصيل منتج: التصويرة الكبيرة والعنوان والسوم يبانو
 * بالرمادي قبل ما يطلعو») — هيكل صفحة المنتج: صورة 1:1 (نسبة بطاقات مرحلة ج)
 * + عنوان + سعر + تفاصيل + شريط الشراء — فراغات رسمية بالشيمر، بلا محتوى وهمي
 * (الغائب غائب).
 */
import { View } from 'react-native';

import { Skeleton } from '@/design/skeleton';
import { useTheme } from '@/design/theme';

export function ProductSkeleton() {
  const theme = useTheme();
  return (
    <View testID="product-skeleton" style={{ gap: 12, paddingTop: 8 }}>
      <Skeleton height={260} radius={theme.radius.lg} />
      <Skeleton width="72%" height={18} radius={9} />
      <Skeleton width="42%" height={26} radius={8} />
      <Skeleton width="30%" height={12} radius={6} />
      <Skeleton height={120} radius={theme.radius.card} />
      <Skeleton height={52} radius={theme.radius.control} />
    </View>
  );
}

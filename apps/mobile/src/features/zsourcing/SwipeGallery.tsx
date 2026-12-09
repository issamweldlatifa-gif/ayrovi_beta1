/**
 * Z Sourcing — معرض الصور القابل للسحب (الأمر §5: Swipe Gallery + مؤشر عدد
 * الصور + معالجة الصور غير المتاحة + عدم تكرار الصور).
 */
import { useMemo, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { AppImage } from '@/design/appImage';
import { Skeleton } from '@/design/skeleton';
import { RADIUS, veil } from '@/design/tokens.mobile';
import { useTheme } from '@/design/theme';
import { AppText } from '@/design/ui';
import { useT, type TranslationKey } from '@/i18n';

export function SwipeGallery({ images, height, label, unavailableKey = 'zs.card.noImage' as TranslationKey, index: controlledIndex, onIndexChange }: {
  images: string[];
  height: number;
  /** اسم المنتج — الصورة تحمل ما تبيه، والغائبة تُعلن زخرفية بصدق. */
  label?: string;
  /** رسالة الصورة الغائبة — غائبها غائب، ما ناخترعوش. */
  unavailableKey?: TranslationKey;
  /** فهرس متحكَّم به (Thumbnails تحت المعرض — أمر المالك 05/12)؛ غائب ⇒ حالة داخلية. */
  index?: number;
  /** إشعار تغيّر الفهرس للأب (التزامن مع الصور المصغّرة). */
  onIndexChange?: (index: number) => void;
}) {
  const theme = useTheme();
  const t = useT();
  const width = useMemo(() => Dimensions.get('window').width - 32, []);
  const [internalIndex, setInternalIndex] = useState(0);
  const index = controlledIndex ?? internalIndex;
  const setIndex = (next: number) => {
    if (controlledIndex === undefined) setInternalIndex(next);
    onIndexChange?.(next);
  };

  if (images.length === 0) {
    return (
      <View testID="zs-gallery-empty" style={[styles.placeholder, { height, backgroundColor: theme.colors.elevatedSurface }]}>
        <Ionicons name="image-outline" size={theme.iconSize.lg} color={theme.colors.muted} />
        <AppText variant="caption" color={theme.colors.muted}>{t(unavailableKey)}</AppText>
      </View>
    );
  }

  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={64}
        onScroll={(event) => {
          const next = Math.round(event.nativeEvent.contentOffset.x / width);
          if (next !== index && next >= 0 && next < images.length) setIndex(next);
        }}
      >
        {images.map((uri, position) => (
          <View key={`${uri}-${position}`} style={{ width, height }}>
            {/* v10.8 (أمر المالك): الفراغ الرسمي تحت الصورة — ي shimmer لين تطلع الصورة
                وتغطيه، لا دائرة دوّارة فوقها. */}
            <Skeleton width="100%" style={{ height: '100%' }} radius={0} />
            <AppImage
              uri={uri}
              style={{ width, height }}
              recyclingKey={`zs-${uri.slice(-24)}-${position}`}
              {...(label ? { accessibilityLabel: label } : { decorative: true })}
            />
          </View>
        ))}
      </ScrollView>
      {images.length > 1 ? (
        <View style={styles.badge}>
          <AppText variant="caption" color={theme.colors.surface}>
            {index + 1}/{images.length}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: RADIUS.md },

  badge: {
    position: 'absolute', bottom: 8, right: 8, paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: RADIUS.sm, backgroundColor: veil(0.55),
  },
});

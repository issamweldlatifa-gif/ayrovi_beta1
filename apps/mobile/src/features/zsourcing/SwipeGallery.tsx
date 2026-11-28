/**
 * Z Sourcing — معرض الصور القابل للسحب (الأمر §5: Swipe Gallery + مؤشر عدد
 * الصور + معالجة الصور غير المتاحة + عدم تكرار الصور).
 */
import { useMemo, useState } from 'react';
import { ActivityIndicator, Dimensions, ScrollView, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { AppImage } from '@/design/appImage';
import { useTheme } from '@/design/theme';
import { AppText } from '@/design/ui';
import { useT, type TranslationKey } from '@/i18n';

export function SwipeGallery({ images, height, unavailableKey = 'zs.card.noImage' as TranslationKey }: {
  images: string[];
  height: number;
  /** رسالة الصورة الغائبة — غائبها غائب، ما ناخترعوش. */
  unavailableKey?: TranslationKey;
}) {
  const theme = useTheme();
  const t = useT();
  const width = useMemo(() => Dimensions.get('window').width - 32, []);
  const [index, setIndex] = useState(0);

  if (images.length === 0) {
    return (
      <View testID="zs-gallery-empty" style={[styles.placeholder, { height, backgroundColor: theme.colors.elevatedSurface }]}>
        <Ionicons name="image-outline" size={34} color={theme.colors.muted} />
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
            <AppImage uri={uri} style={{ width, height }} recyclingKey={`zs-${uri.slice(-24)}-${position}`} />
            <ActivityIndicator style={styles.loader} size="small" color={theme.colors.muted} />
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
  placeholder: { alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12 },
  loader: { position: 'absolute', top: 6, right: 10 },
  badge: {
    position: 'absolute', bottom: 8, right: 8, paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.55)',
  },
});

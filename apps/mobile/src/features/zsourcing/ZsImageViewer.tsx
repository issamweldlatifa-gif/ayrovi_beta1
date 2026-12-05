/**
 * Z Sourcing — عارض التقريب (أمر المالك 05/12: «خاصية التكبير»): نقر مزدوج
 * (نقرة) بين 1× و2×، وقرص بإصبعين حتى 4× — نمط LensGalleryViewer المعتمد.
 * عرض فقط: الصور نفسها من المعرض، بلا بيانات جديدة.
 */
import { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Modal, Pressable, StyleSheet, View } from 'react-native';
import { veil } from '@/design/tokens.mobile';
import Ionicons from '@expo/vector-icons/Ionicons';

import { VIDEO_BACKDROP } from '@/design/tokens.mobile';
import { BRAND } from '@/design/tokens.generated';
import { useTheme } from '@/design/theme';
import { AppText } from '@/design/ui';
import { zsT } from './zsT';

export function ZsImageViewer({ visible, images, index, onClose }: {
  visible: boolean;
  images: string[];
  index: number;
  onClose: () => void;
}) {
  const theme = useTheme();
  const width = Dimensions.get('window').width;
  const height = Dimensions.get('window').height;
  const scale = useRef(new Animated.Value(1)).current;
  const zoomedRef = useRef(false);
  const uri = images[index] ?? images[0] ?? null;

  useEffect(() => { if (!visible) { scale.setValue(1); zoomedRef.current = false; } }, [visible, scale]);

  const applyScale = (value: number) => {
    scale.setValue(value);
    zoomedRef.current = value > 1.01;
  };

  const pinch = useMemo(() => ({
    onStartShouldSetPanResponder: (event: { nativeEvent: { touches: unknown[] } }) => event.nativeEvent.touches.length >= 2,
    onMoveShouldSetPanResponder: (event: { nativeEvent: { touches: unknown[] } }) => event.nativeEvent.touches.length >= 2,
    onPanResponderMove: (event: { nativeEvent: { touches: { pageX: number; pageY: number }[] } }) => {
      const touches = event.nativeEvent.touches;
      if (touches.length < 2) return;
      const distance = Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
      applyScale(Math.max(1, Math.min(4, distance / (Math.min(width, height) * 0.5))));
    },
    onPanResponderRelease: () => { if (!zoomedRef.current) applyScale(1); },
  }), [height, width]);

  if (!uri) return null;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable
          testID="zs-zoom-canvas"
          accessibilityRole="imagebutton"
          {...pinch}
          onPress={() => applyScale(zoomedRef.current ? 1 : 2)}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          <Animated.Image
            source={{ uri }}
            style={{ width, height, transform: [{ scale }] }}
            resizeMode="contain"
          />
        </Pressable>
        <Pressable
          testID="zs-zoom-close"
          accessibilityRole="button"
          accessibilityLabel={zsT('zs.search.cancel')}
          onPress={onClose}
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={theme.iconSize.lg} color={BRAND.white} />
        </Pressable>
        {images.length > 1 ? (
          <AppText variant="caption" style={styles.counter}>
            {index + 1}/{images.length}
          </AppText>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  /* خلفية العارض الكامل — ثابت الرؤية الموثّق نفسه المستعمل في LensGalleryViewer. */
  root: { flex: 1, backgroundColor: VIDEO_BACKDROP },
  closeBtn: { position: 'absolute', top: 48, right: 16, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: veil(0.5) },
  counter: { position: 'absolute', bottom: 40, alignSelf: 'center', color: BRAND.white },
});

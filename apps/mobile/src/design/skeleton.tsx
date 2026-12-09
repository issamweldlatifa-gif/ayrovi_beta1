/**
 * Squelettes de chargement — la forme du contenu PENDANT qu'il arrive.
 *
 * v10.8 (commande du propriétaire, 09/12/2026 : « نحب في بلاصة الـ Spinner العادي وقت الصفحة
 * ولا الـ data تتحمل، نعملو Skeleton Loader كيما متاع فيسبوك/يوتيوب — البلايص الفارغة تبان
 * بالرمادي وتعمل أنيماسيون خفيفة Shimmer ولا Pulse لين يطلع المحتوى ») : le bloc est le gris
 * officiel (#F2F2F2, `theme.colors.skeleton`) traversé par UN faisceau de lumière qui balaie
 * (shimmer) — la forme attendue reste visible, aucune donnée n'est inventée (règle : le
 * présent est présent, l'absent est absent). Le balayage n'indique AUCUNE progression :
 * il dit seulement « l'écran est vivante ».
 *
 * Accessibilité : une demande RÉELLE du système (`useReduceMotion()` —
 * AccessibilityInfo) fige le bloc — gris plein, immobile, lisible.
 */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { frost } from './tokens.mobile';
import { useReduceMotion } from './motion';
import { useTheme } from './theme';

export function Skeleton({
  style, width = '100%', height = 16, radius, testID, color,
}: {
  style?: StyleProp<ViewStyle>;
  /** `DimensionValue` : un nombre de points ou un pourcentage (`'80%'`). */
  width?: number | `${number}%`;
  height?: number;
  radius?: number;
  testID?: string;
  /** Une surface spécifique peut renforcer le gris sans créer un autre composant. */
  color?: string;
}) {
  const theme = useTheme();
  const [span, setSpan] = useState(0);
  const phase = useRef(new Animated.Value(-1)).current;
  /* v10.8 : la vraie demande du système (AccessibilityInfo) et NON le jeton statique
   * `motion.reduced` (qui vaut 0 en permanence — l'ancien squelette n'a JAMAIS pulsé,
   * c'est exactement ce que voyait le propriétaire : du gris immobile). */
  const reduced = useReduceMotion();

  useEffect(() => {
    if (reduced || span <= 0) return; // mouvement réduit : bloc statique, lisible
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(phase, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(phase, { toValue: -1, duration: 0, useNativeDriver: true }),
        Animated.delay(180),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [phase, span, reduced]);

  const onLayout = (event: LayoutChangeEvent) => setSpan(event.nativeEvent.layout.width);

  return (
    <View
      testID={testID}
      accessibilityElementsHidden
      onLayout={onLayout}
      style={[
        styles.block,
        {
          width,
          height,
          borderRadius: radius ?? theme.radius.sm,
          // Gris clair officiel (#F2F2F2) : la couleur de chargement de l'identité.
          backgroundColor: color ?? theme.colors.skeleton,
        },
        style,
      ]}
    >
      {span > 0 && !reduced ? (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, {
            transform: [{ translateX: phase.interpolate({ inputRange: [-1, 1], outputRange: [-span, span] }) }],
          }]}
        >
          <LinearGradient
            colors={[frost(0), frost(0.8), frost(0)]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Le héros de l'accueil : un bloc média pleine largeur, ratio 16/9. */
export function HeroSkeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return <Skeleton style={[{ aspectRatio: 16 / 9, borderRadius: theme.radius.card }, style]} testID="skeleton-hero" />;
}

/** Réserve l'encombrement d'une carte Hero, sans contenu fictif. */
export function HeroCarouselSkeleton({ width, height }: { width: number; height: number }) {
  const theme = useTheme();
  return <Skeleton width={width} height={height} radius={theme.radius.lg} testID="skeleton-hero-carousel" />;
}

/** Une rangée de liste : vignette + deux lignes de texte. */
export function ListRowSkeleton() {
  const theme = useTheme();
  return (
    <View style={[styles.row, { borderTopColor: theme.colors.line }]}>
      <Skeleton width={56} height={56} radius={theme.radius.control} />
      <View style={styles.rowText}>
        <Skeleton height={14} width="80%" />
        <Skeleton height={12} width="55%" />
      </View>
    </View>
  );
}

/** `count` rangées — pour panier, commandes, favoris, historique, commentaires. */
export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View testID="skeleton-list">
      {Array.from({ length: count }, (_, index) => (
        <ListRowSkeleton key={index} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { alignSelf: 'stretch', overflow: 'hidden' },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1, gap: 8 },
});

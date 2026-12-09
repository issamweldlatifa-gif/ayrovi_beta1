import { ReelViewerText } from './ReelViewerChrome';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/design/ui';
import { useTheme } from '@/design/theme';
import { useT } from '@/i18n';
import { RADIUS, REEL_FOLLOW_PILL } from '@/design/tokens.mobile';
import { usePublisherFollow } from '@/features/publications/usePublisherFollow';

/** Reuses Publication's persisted relation and write service, not a second business core. */
export function ReelFollow({
  publisherId,
  onAuth,
  onFollowed,
  onMedia = false,
}: {
  publisherId: string;
  onAuth: () => void;
  onFollowed?: () => void;
  onMedia?: boolean;
}) {
  const theme = useTheme();
  const t = useT();
  const follow = usePublisherFollow(publisherId, onAuth, onFollowed);
  const ink = onMedia ? theme.colors.onMedia : theme.colors.ink;
  const label = follow.state === 'error'
    ? t('publication.followRetry')
    : follow.state === 'pending'
      ? '…'
      : follow.state === 'following'
        ? t('publication.following')
        : t('publication.follow');
  const following = follow.state === 'following';
  return (
    <View style={{ gap: 4, maxWidth: '48%', flexShrink: 1 }}>
      <Pressable
        testID="reel-follow"
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: follow.disabled, selected: following }}
        disabled={follow.disabled}
        onPress={follow.press}
        style={({ pressed }) => [styles.follow, onMedia && styles.followPill, {
          // v10.9 (أمر المالك، مرجع دوين: «زر Follow ولّي أزرق»): غير تابع = حبة
          // مالئة بالأزرق (أزرق Z-Reactions نفسه — عائلة واحدة)، تابع = حبة شفافة
          // بإطار أبيض فوق الفيديو. على البطاقة (خارج الفيديو): الحبر كما كان.
          ...(onMedia && !following ? { backgroundColor: REEL_FOLLOW_PILL } : null),
          ...(onMedia && following ? { borderWidth: StyleSheet.hairlineWidth * 2, borderColor: theme.colors.onMedia } : null),
          opacity: pressed ? theme.opacity.dimmed : 1,
        }]}
      >
        {onMedia
          ? <ReelViewerText tone="publisher" color={theme.colors.onMedia} numberOfLines={1}>{label}</ReelViewerText>
          : <AppText variant="label" color={ink}>{`· ${label}`}</AppText>}
      </Pressable>
      {follow.writeFailed ? (
        <AppText accessibilityRole="alert" variant="caption" color={ink}>
          {t('publication.followError')}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  follow: {
    minHeight: 44,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** حبة المرجع على الفيديو: مالئة/مؤطرة، هدف لمسة 44 مع دوران الحبة 36. */
  followPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
});

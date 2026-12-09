/**
 * v11.0 — ورقة الدفع عبر D17 (أمر المالك 09/12/2026: «كومندات وهم عن طريق دفع
 * D17 — تتعدي كانها حقيقية» للفيديوهات الإشهارية). تُركَّب في APK العرض حصراً
 * (`DEMO_PAYMENTS`) عند اختيار وسيلة D17 في السلة:
 *   تأكيد → معالجة بالعلامة (العين الناظرة — عملية كبيرة كيما الدفع) → نجاح ✓.
 * الصدق: لا شعار D17 (علامة جهة أخرى — نص مطبعي فقط)، ولا ادّعاء خصم في
 * البيانات: الطلبية تُسجَّل بعدها بـ`PENDING_SELECTION` فالفريق يراها كما هي.
 */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { AppText } from '@/design/ui';
import { BrandEyeLoader } from '@/design/BrandEntrance';
import { useTheme } from '@/design/theme';
import { useT } from '@/i18n';
import { RADIUS } from '@/design/tokens.mobile';
import { AppSheet } from '@/design/sheet/AppSheet';
import { useReduceMotion } from '@/design/motion';

/** محاكاة زمن المعالجة الحقيقية (لأجل العرض) — والبديل المخفّض يتجاوزها فوراً. */
export const D17_PROCESS_MS = 1400;
export const D17_SUCCESS_MS = 900;

export function D17PaymentSheet({
  open, amountLabel, onClose, onPaid,
}: {
  open: boolean;
  /** المبلغ المنسّق (formatMoney) — العجز الحقيقي الوحيد الذي تعرضه الورقة. */
  amountLabel: string;
  onClose: () => void;
  /** يُستدعى مرة واحدة بعد النجاح: الطلبية تُرسَل للخادم عندئذ. */
  onPaid: () => void;
}) {
  const theme = useTheme();
  const t = useT();
  const reduce = useReduceMotion();
  const [stage, setStage] = useState<'confirm' | 'processing' | 'paid'>('confirm');
  /*
   * النمط المعتمد في الكودبَيس (publications.tsx / PublisherInfoSheet): الورقة
   * تُربَط عند الفتح وتُزال من الشجرة بعد انتهاء حركة الإغلاق (`onClosed`) — لا
   * محتوى خفيّاً بقيمة pointerEvents none فوق الصفحة على الجهاز.
   */
  const [mounted, setMounted] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (open) setMounted(true);
    else { setStage('confirm'); timers.current.forEach(clearTimeout); timers.current = []; }
    return () => { timers.current.forEach(clearTimeout); timers.current = []; };
  }, [open]);

  const progress = useRef(new Animated.Value(0)).current;
  const confirm = () => {
    if (stage !== 'confirm') return;
    setStage('processing');
    if (reduce) { setStage('paid'); onPaid(); return; }
    Animated.timing(progress, { toValue: 1, duration: D17_PROCESS_MS, easing: Easing.linear, useNativeDriver: true }).start();
    timers.current.push(setTimeout(() => {
      setStage('paid');
      timers.current.push(setTimeout(() => { timers.current.forEach(clearTimeout); timers.current = []; onPaid(); }, D17_SUCCESS_MS));
    }, D17_PROCESS_MS));
  };

  if (!mounted) return null;

  return (
    <AppSheet
      open={open}
      presentation="bottom"
      heightRatio={0.42}
      surfaceColor={theme.colors.surface}
      onDismiss={onClose}
      onClosed={() => { setMounted(false); onClose(); }}
    >
      <View testID="d17-sheet" style={styles.body}>
        {/* الوسيلة: نص مطبعي «D17» — لا شعار جهة أخرى. */}
        <View style={styles.methodRow}>
          {/* أزرق Z-Reactions الواحد (#0866D8 عبر رمزه) — لا حرفي خارج الرموز. */}
          <View style={[styles.badge, { backgroundColor: theme.colors.reactionLike }]}><AppText variant="bodyStrong" color={theme.colors.onMedia}>D17</AppText></View>
          <AppText variant="label" color={theme.colors.ink}>{t('d17.sheet.title')}</AppText>
        </View>
        <AppText variant="caption" color={theme.colors.muted}>{t('d17.sheet.hint')}</AppText>

        {/* المبلغ: العجز الحقيقي الوحيد المعلن. */}
        <View style={[styles.amount, { backgroundColor: theme.colors.canvas }]}>
          <AppText variant="caption" color={theme.colors.muted}>{t('d17.sheet.amount')}</AppText>
          <AppText variant="bodyStrong" color={theme.colors.ink} testID="d17-amount">{amountLabel}</AppText>
        </View>

        {stage === 'confirm' ? (
          <Pressable
            testID="d17-pay"
            accessibilityRole="button"
            accessibilityLabel={t('d17.sheet.pay')}
            onPress={confirm}
            style={({ pressed }) => [styles.pay, { backgroundColor: theme.colors.ink, opacity: pressed ? theme.opacity.dimmed : 1 }]}
          >
            <AppText variant="bodyStrong" color={theme.colors.canvas}>{t('d17.sheet.pay')}</AppText>
          </Pressable>
        ) : null}

        {stage === 'processing' ? (
          <View testID="d17-processing" accessibilityRole="progressbar" style={styles.center}>
            <BrandEyeLoader size={56} />
            <AppText variant="label" color={theme.colors.muted}>{t('d17.sheet.processing')}</AppText>
          </View>
        ) : null}

        {stage === 'paid' ? (
          <View testID="d17-success" accessibilityLiveRegion="polite" style={styles.center}>
            <Ionicons name="checkmark-circle" size={theme.iconSize.xl} color={theme.status.success.fg} accessibilityElementsHidden />
            <AppText variant="bodyStrong" color={theme.status.success.fg}>{t('d17.sheet.success')}</AppText>
          </View>
        ) : null}
      </View>
    </AppSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
  methodRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: {
    width: 52, height: 36, borderRadius: RADIUS.md,
    alignItems: 'center', justifyContent: 'center',
  },
  amount: {
    borderRadius: RADIUS.md, padding: 16, gap: 4,
    alignItems: 'flex-start',
  },
  pay: {
    minHeight: 48, borderRadius: RADIUS.full,
    alignItems: 'center', justifyContent: 'center',
  },
  center: { alignItems: 'center', gap: 10, paddingVertical: 12 },
});

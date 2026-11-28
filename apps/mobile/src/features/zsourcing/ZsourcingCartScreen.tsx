/**
 * Z Sourcing — سلة التوريد وطلب التوريد (الأمر §7): سطر السلة يحتفظ بحقول
 * الأمر كاملة؛ الوظائف: تعديل الكمية، إزالة، **إعادة التحقق من السعر والتوفر
 * قبل الطلب**، ثم إنشاء Sourcing Request بحالة DRAFT → PENDING_REVIEW —
 * ليس شراء نهائياً ولا قبولاً من المورّد. التخزين محلي والسبب معلَن في الشاشة.
 */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { fetchZsourcingItem } from '@/api/zsourcing';
import { AppScreen } from '@/design/layout';
import { RADIUS } from '@/design/tokens.mobile';
import { useTheme } from '@/design/theme';
import { AppText, Button } from '@/design/ui';
import { useT } from '@/i18n';

import {
  createZsourcingRequest,
  markZsourcingRequestPendingReview,
  readZsourcingCart,
  readZsourcingRequests,
  removeZsourcingLine,
  replaceZsourcingCart,
  updateZsourcingLine,
  type ZsourcingCartLine,
  type ZsourcingRequest,
} from './sourcingCart';

export function ZsourcingCartScreen() {
  const theme = useTheme();
  const t = useT();
  const [lines, setLines] = useState<ZsourcingCartLine[]>([]);
  const [requests, setRequests] = useState<ZsourcingRequest[]>([]);
  const [verifying, setVerifying] = useState(false);
  const [verifySummary, setVerifySummary] = useState<{ fresh: number; stale: number } | null>(null);

  const reload = useCallback(async () => {
    setLines(await readZsourcingCart());
    setRequests(await readZsourcingRequests());
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  /** إعادة التحقق السطر-بسطر (تباعد بسيط يحترم حد النداءات المرصود حيّاً). */
  const verifyAll = async () => {
    if (verifying || lines.length === 0) return;
    setVerifying(true);
    setVerifySummary(null);
    const updated: ZsourcingCartLine[] = [];
    let fresh = 0;
    let stale = 0;
    for (const line of lines) {
      try {
        const result = await fetchZsourcingItem(line.offerId);
        const view = result.view;
        const newPrice = view.startingPrice;
        const soldOut = view.soldOut === true;
        const note = soldOut ? t('zs.item.soldOut') : (newPrice !== null && line.unitPriceCny !== null && newPrice !== line.unitPriceCny)
          ? `¥${line.unitPriceCny} → ¥${newPrice}`
          : '';
        updated.push({
          ...line,
          unitPriceCny: newPrice ?? line.unitPriceCny,
          lineTotalCny: (newPrice ?? line.unitPriceCny) !== null ? Math.round((newPrice ?? line.unitPriceCny!)! * line.quantity * 100) / 100 : null,
          verification: soldOut ? 'STALE' : 'FRESH',
          verificationNote: note,
          lastVerifiedAt: Date.now(),
        });
        if (!soldOut) fresh += 1; else stale += 1;
      } catch {
        updated.push({ ...line, verification: 'UNAVAILABLE', verificationNote: t('zs.item.unavailable'), lastVerifiedAt: Date.now() });
        stale += 1;
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    await replaceZsourcingCart(updated);
    setLines(updated);
    setVerifySummary({ fresh, stale });
    setVerifying(false);
  };

  const canCreate = lines.length > 0 && lines.every((line) => line.verification === 'FRESH');

  const onCreate = async () => {
    const { requests: next } = await createZsourcingRequest();
    setRequests(next);
    setLines([]);
    setVerifySummary(null);
  };

  return (
    <AppScreen scroll>
      <View style={styles.header}>
        <AppText variant="h2">{t('zs.cart.title')}</AppText>
        <Pressable accessibilityRole="button" onPress={() => router.back()} testID="zs-cart-back">
          <AppText variant="caption">✕</AppText>
        </Pressable>
      </View>

      {lines.length === 0 ? <AppText variant="caption" color={theme.colors.muted}>{t('zs.cart.empty')}</AppText> : null}
      {lines.map((line) => (
        <View key={line.lineId} testID={`zs-line-${line.offerId}`} style={[styles.line, { borderColor: theme.colors.lineControl }]}>
          <AppText variant="bodyStrong" numberOfLines={2}>{line.title}</AppText>
          <AppText variant="caption" color={theme.colors.muted}>
            {line.variantLabel || '—'} · MOQ: {line.moq ?? '—'} · {line.unitPriceCny !== null ? `¥${line.unitPriceCny}` : '—'} (CNY)
          </AppText>
          <AppText variant="caption">
            {t('zs.cart.lines', { count: line.quantity })} → {line.lineTotalCny !== null ? `¥${line.lineTotalCny}` : '—'}
            {line.verification === 'FRESH' ? ' ✓' : line.verification === 'UNAVAILABLE' ? ' ⚠' : line.verification === 'STALE' ? ' !' : ' ?'}
          </AppText>
          {line.verificationNote ? <AppText variant="caption" style={{ color: theme.status.danger.fg }}>{line.verificationNote}</AppText> : null}
          <View style={styles.lineActions}>
            <Button testID={`zs-line-minus-${line.offerId}`} label="−" tone="quiet" onPress={() => void updateZsourcingLine(line.lineId, { quantity: line.quantity - 1 }).then(setLines)} />
            <Button testID={`zs-line-plus-${line.offerId}`} label="+" tone="quiet" onPress={() => void updateZsourcingLine(line.lineId, { quantity: line.quantity + 1 }).then(setLines)} />
            <Button testID={`zs-line-remove-${line.offerId}`} label={t('zs.cart.remove')} tone="quiet" onPress={() => void removeZsourcingLine(line.lineId).then(setLines)} />
          </View>
        </View>
      ))}

      {lines.length > 0 ? (
        <>
          <Button testID="zs-verify" label={t('zs.cart.verify')} tone="quiet" block busy={verifying} onPress={() => void verifyAll()} />
          {verifySummary ? (
            <AppText testID="zs-verify-summary" variant="caption" color={theme.colors.muted}>
              {t('zs.cart.verified', { fresh: verifySummary.fresh, stale: verifySummary.stale })}
            </AppText>
          ) : null}
          <Button testID="zs-create-request" label={t('zs.cart.create')} block disabled={!canCreate} onPress={() => void onCreate()} />
          {!canCreate ? <AppText variant="caption" color={theme.colors.muted}>{t('zs.cart.verifyBlocked')}</AppText> : null}
        </>
      ) : null}

      {requests.length > 0 ? (
        <>
          <AppText variant="bodyStrong" style={{ marginTop: 16 }}>{t('zs.cart.requests')}</AppText>
          {requests.map((request) => (
            <View key={request.requestId} testID={`zs-request-${request.requestId}`} style={[styles.line, { borderColor: theme.colors.lineControl }]}>
              <AppText variant="caption">
                {t(request.status === 'PENDING_REVIEW' ? 'zs.cart.statusPENDING_REVIEW' : 'zs.cart.statusDRAFT')} · {t('zs.cart.lines', { count: request.lines.length })}
              </AppText>
              {request.status === 'DRAFT' ? (
                <Button
                  testID={`zs-request-pending-${request.requestId}`}
                  label={t('zs.cart.statusPENDING_REVIEW')}
                 
                  tone="quiet"
                  onPress={() => void markZsourcingRequestPendingReview(request.requestId).then(setRequests)}
                />
              ) : null}
            </View>
          ))}
        </>
      ) : null}

      <AppText variant="caption" color={theme.colors.muted} style={{ marginTop: 16, marginBottom: 32 }}>
        {t('zs.cart.localNotice')}
      </AppText>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4, marginBottom: 8 },
  line: { borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS.md, padding: 12, marginBottom: 10, gap: 4 },
  lineActions: { flexDirection: 'row', gap: 8, marginTop: 6 },
});

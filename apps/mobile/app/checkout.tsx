/**
 * الشراء — P5، الشريحة 2: من السلّة إلى **طلب حقيقي**.
 *
 * الخطوات: العنوان → وسيلة الخلاص → إرسال → تأكيد من الخادم.
 *
 * قواعد ما تتزحلقش:
 *  • **الطلب يتخلق قبل الخلاص** (`PENDING_SELECTION` في الجسم): الطلب هو المرجع،
 *    والخلاص يتعلّق بيه بمعرّفه. الكارطة تُفتح بعد ما الطلب يوجد.
 *  • **الوسيلة المعلنة = الوسيلة الممكنة**: `paymentChoices` تربط إعلان الخادم
 *    (`paymentMethods`) بالتوفّر التقني (بوابة، RIB، حساب بريدي). المقفولة تتعرض
 *    بعلاش — بلا زرّ يخلّيك تكمل وتُرفض في الأخير.
 *  • **الرقم التونسي والوضعية** يتحقّقوا قبل الإرسال (نفس قواعد الويب)، والرفض
 *    يجي بالسبب.
 *  • **العربون من الخادم**: النسبة تتعرض من السياسة، والمبلغ الفعلي يجي في ردّ
 *    إنشاء الطلب — ما نحسبوش عربوناً في الجهاز.
 *  • **بلا «نجاح» مصنوع**: بلا `orderNumber` من الخادم ما فماش شاشة نجاح.
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Pressable, StyleSheet, View,
  type LayoutChangeEvent, type ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';

import { AppText, Button, PurchaseBar, Card, Field, KeyValue } from '@/design/ui';
import { SubScreen } from '@/design/subScreen';
import { JourneyProgress, type JourneyStep } from '@/features/checkout/JourneyProgress';
import { resolveJourneyStep, journeyCompletion } from '@/features/checkout/journey';
import { ErrorBlock, LoadingBlock } from '@/design/states';
import { useTheme } from '@/design/theme';
import { RHYTHM } from '@/design/rhythm';
import { rowDirectionFor } from '@/design/layoutLogic';
import { useI18n } from '@/i18n';
import { isApiError, userMessage } from '@/api/errors';
import { createAddress, fetchAddresses, type Address } from '@/api/account';
import { DeliveryFields, DeliveryMethod } from '@/features/personal/DeliveryFields';
import { checkoutDeliverySelection, deliveryDraft, isDeliveryComplete, orderAddress, ORDER_ADDRESS_MAX, type DeliveryDraft } from '@/features/personal/deliveryAddress';
import { zayroviCartReadiness, fetchZayroviCart } from '@/api/cart';
import {
  availablePaymentChoices, checkoutRefusalText, fetchCommercePolicy, initiateCardPayment, paymentChoices,
  refuseCheckout, resolvePaymentMethod, submitCheckout, type CheckoutResult,
} from '@/api/checkout';
import { DEMO_PAYMENTS } from '@/config/flags';
import { D17PaymentSheet } from '@/features/checkout/D17PaymentSheet';
import { useSessionId } from '@/session/session';
import { useSession } from '@/state/session';
import { formatMoney } from '@/format/money';

/**
 * Filet de sécurité de l'écran : si le rendu de la commande lève, expo-router
 * affiche le repli (arabe + français, bouton « عاود ») à la place de l'écran —
 * l'application reste ouverte, l'utilisateur peut revenir. Voir
 * `src/design/AppErrorBoundary.tsx` et la cause du 25/10/2026 (ordre des hooks).
 */
export { RouteErrorBoundary as ErrorBoundary } from '@/design/AppErrorBoundary';

export default function CheckoutScreen() {
  const session = useSession();
  return <CheckoutForViewer key={session.status === 'signedIn' ? session.account?.id ?? 'guest' : 'guest'} session={session} />;
}

function CheckoutForViewer({ session }: { session: ReturnType<typeof useSession> }) {
  const theme = useTheme();
  const { t, locale } = useI18n();
  const sessionId = useSessionId();
  const queryClient = useQueryClient();

  const account = session.account;
  const authenticated = session.status === 'signedIn' && Boolean(account);

  const cartQuery = useQuery({
    queryKey: ['cart', 'zayrovi'],
    enabled: Boolean(sessionId),
    queryFn: ({ signal }) => fetchZayroviCart({ sessionId, signal }),
    staleTime: 0,
  });
  const policyQuery = useQuery({
    queryKey: ['commerce', 'policy'],
    queryFn: ({ signal }) => fetchCommercePolicy({ signal }),
    staleTime: 5 * 60_000,
  });
  const addressesQuery = useQuery({
    queryKey: ['account', 'addresses', authenticated ? account?.id : undefined],
    enabled: authenticated,
    queryFn: ({ signal }) => fetchAddresses({ signal }),
    staleTime: 60_000,
  });

  const [addressSelection, setAddressSelection] = useState<ReturnType<typeof checkoutDeliverySelection> | null>(null);
  const [billingEmail, setBillingEmail] = useState<{ accountId: string; value: string } | null>(null);
  const [terms, setTerms] = useState(false);
  const [method, setMethod] = useState('');
  const [note, setNote] = useState('');
  const [result, setResult] = useState<CheckoutResult | null>(null);
  /*
   * v11.0 (أمر المالك: «كومندات وهم عن طريق دفع D17 — تتعدي كانها حقيقية»): في
   * APK العرض، اختيار D17 يفتح ورقة الدفع المحاكاة (المبلغ → معالجة بالعلامة →
   * نجاح) قبل إرسال الطلبية. الصدق محفوظ: الطلبية تُرسَل كما تُرسَل كل الطلبيات —
   * الخادم يسجلها بـ`PENDING_SELECTION` (الوسيلة لم تُثبت لديه) فالفريق يراها
   * بصدق، ولا يُدّعى خصم حقيقي في أي بيانات. الإنتاج والويب: D17 مغلقة.
   */
  const [d17Open, setD17Open] = useState(false);
  const demoD17 = DEMO_PAYMENTS && method === 'D17';
  const confirmOrder = () => {
    if (demoD17) { setD17Open(true); return; }
    submit.mutate();
  };

  /* ── مسلك الطلب: المرحلة تُقرا من **التمرير**، موش من عدّاد ────────────── */
  const scrollRef = useRef<ScrollView | null>(null);
  const offsets = useRef<Record<string, number>>({});
  const [activeStep, setActiveStep] = useState(0);

  const steps = useMemo<JourneyStep[]>(() => [
    { id: 'address', label: t('checkout.step.address'), icon: 'location-outline' },
    { id: 'payment', label: t('checkout.step.payment'), icon: 'card-outline' },
    { id: 'confirm', label: t('checkout.step.confirm'), icon: 'checkmark-circle-outline' },
  ], [t]);

  const remember = useCallback((key: string) => (event: LayoutChangeEvent) => {
    offsets.current[key] = event.nativeEvent.layout.y;
  }, []);

  const handleScroll = useCallback((event: { nativeEvent: { contentOffset: { y: number } } }) => {
    setActiveStep(resolveJourneyStep(event.nativeEvent.contentOffset.y, offsets.current));
  }, []);

  const goToStep = useCallback((index: number) => {
    const key = ['address', 'payment', 'confirm'][index];
    const y = offsets.current[key ?? ''] ?? 0;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 72), animated: true });
  }, []);

  const policy = policyQuery.data ?? null;
  const cart = cartQuery.data ?? null;
  const cartGate = useMemo(() => zayroviCartReadiness(cart), [cart]);
  const choices = useMemo(() => (policy ? paymentChoices(policy) : []), [policy]);
  const available = useMemo(() => (policy ? availablePaymentChoices(policy) : []), [policy]);
  const addresses = authenticated ? addressesQuery.data ?? [] : [];

  /* نفس حكم الخادم: كان الإيميل موثّق والتلفون لا، الإيميل يتقفل على المؤكّد. */
  const emailLocked = Boolean(account?.emailVerified) && !account?.phoneVerified;
  const contactEmail = !emailLocked && billingEmail && billingEmail.accountId === account?.id
    ? billingEmail.value : account?.email ?? '';

  const contact = { recipientName: authenticated ? account?.displayName : '', phone: authenticated ? account?.phone : '' };
  const { draft, addressId } = addressSelection ?? checkoutDeliverySelection(addresses, contact);
  const changeDelivery = (field: keyof DeliveryDraft, value: string) => {
    saveAddress.reset();
    setAddressSelection(previous => ({ addressId: '', draft: { ...(previous?.draft ?? draft), [field]: value } }));
  };
  const pickAddress = (address: Address) => {
    saveAddress.reset();
    setAddressSelection({ addressId: address.id, draft: deliveryDraft(address) });
  };
  const name = draft.recipientName;
  const phone = draft.phone;
  const governorate = draft.governorate;
  const addressLine = orderAddress(draft);
  const saveAddress = useMutation({
    mutationFn: async () => {
      if (!authenticated || !account?.id || !isDeliveryComplete(draft)) throw new Error('Address is incomplete');
      const address = await createAddress({ ...draft, label: t('addresses.home') });
      if (!address) throw new Error('Malformed address');
      return address;
    },
    onSuccess: (address) => {
      setAddressSelection({ addressId: address.id, draft: deliveryDraft(address) });
      queryClient.setQueryData<Address[]>(['account', 'addresses', account?.id], rows => [address, ...(rows ?? []).filter(row => row.id !== address.id)]);
      void queryClient.invalidateQueries({ queryKey: ['account', 'addresses', account?.id] });
    },
  });

  const submit = useMutation({
    mutationFn: async () => {
      const refusal = refuseCheckout({ authenticated }, {
        name, email: contactEmail, phone, address: addressLine, termsAccepted: terms,
      });
      if (refusal) throw Object.assign(new Error(refusal), { code: refusal });

      const resolved = resolvePaymentMethod(method, {
        anyAvailable: available.length > 0,
        isAvailable: (id) => available.some((choice) => choice.id === id),
      });
      if ('refusal' in resolved) throw Object.assign(new Error('PAYMENT_UNAVAILABLE'), { code: 'PAYMENT_UNAVAILABLE' });

      const order = await submitCheckout({
        name, email: contactEmail, phone, city: governorate, address: addressLine,
        deliveryMode: 'home', latitude: null, longitude: null, locale, termsAccepted: true,
      }, { sessionId });

      // الكارطة بعد الطلب: الخلاص يتعلّق بمرجع موجود. الفشل ما يضيّعش الطلب.
      if (resolved.method === 'CARD') {
        try {
          const payment = await initiateCardPayment(order.orderId);
          await WebBrowser.openBrowserAsync(payment.payUrl);
        } catch {
          // الطلب موجود: نقولوها بصراحة ونخلّيو الباب مفتوح للخلاص من صفحة الطلب.
        }
      }
      return order;
    },
    onSuccess: (order) => {
      setResult(order);
      setNote('');
      queryClient.invalidateQueries({ queryKey: ['cart', 'zayrovi'] });
      queryClient.invalidateQueries({ queryKey: ['account', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['account', 'overview', account?.id] });
    },
    onError: (error) => {
      const refusal = checkoutRefusalText(error);
      if (refusal.key) {
        setNote(t(refusal.key as never));
        return;
      }
      // كود مجهول (الخادم سبق التطبيق): رسالة بلغة المستعمل + الكود للترصّد.
      // نص الخادم فرنسي دائماً — ما نعرضوهش لمستعمل عربي.
      const base = isApiError(error) ? userMessage(error)[locale] : t('checkout.failed');
      setNote(refusal.code ? `${base} (${refusal.code})` : base);
    },
  });

  /**
   * شرط واحد لكل حاجة ⇒ ما يتباعدوش.
   *
   * مؤشّر يقول «الدفع تمّ» والزرّ معطّل هو كذبة بصريّة؛ وزرّ مفعّل يولّي
   * لخطأ `PAYMENT_UNAVAILABLE` بعد الضغطة هو كذبة أسوء. الحلّ: الشروط تتكتب
   * مرّة وحدة، وتُستعمل في **المؤشّر والزرّ** معاً.
   */
  const addressValid = isDeliveryComplete(draft) && draft.addressLine.trim().length > 3
    && addressLine.length <= ORDER_ADDRESS_MAX && (!policy?.governorates.length || policy.governorates.includes(governorate));
  /** هل الدفع **جاهز**؟ موش «مكتمل»: ما فمّاش بوّابة ⇒ الخادم يأجّل الدفع (`PENDING_SELECTION`) موش يرفضو. */
  const paymentChosen = Boolean(method) && available.some((choice) => choice.id === method);
  const paymentReady = available.length > 0 ? paymentChosen : true;
  const completedSteps = journeyCompletion({ addressValid, paymentValid: paymentReady });

  const canSubmit = Boolean(sessionId)
    && cartGate.canCheckout
    && authenticated
    && addressValid
    && paymentReady
    && !saveAddress.isPending
    && terms;

  /* ── شاشة التأكيد: كل رقم من الخادم ───────────────────────────────────── */
  if (result) {
    return (
      <SubScreen title={t('checkout.doneTitle')} subtitle={t('checkout.doneHint')} fallback="/panier">
        <Card>
          <KeyValue label={t('checkout.orderNumber')} value={result.orderNumber} />
          <KeyValue label={t('checkout.total')} value={`${formatMoney(result.totalTND)}`} />
          <KeyValue label={t('checkout.items')} value={String(result.itemCount)} />
          {result.deposit.amountTND != null ? (
            <KeyValue
              label={t('checkout.deposit', { percent: String(result.deposit.percent ?? '') })}
              value={`${formatMoney(result.deposit.amountTND)}`}
            />
          ) : null}
          {result.deposit.balanceTND != null ? (
            <KeyValue label={t('checkout.balance')} value={`${formatMoney(result.deposit.balanceTND)}`} />
          ) : null}
          {result.message ? (
            <AppText variant="caption" color={theme.colors.muted}>{result.message}</AppText>
          ) : null}
          <Button label={t('checkout.openOrder')} onPress={() => router.replace(`/orders/${result.orderId}`)} />
          <Button label={t('checkout.backToCart')} tone="quiet" onPress={() => router.replace('/panier')} />
        </Card>
      </SubScreen>
    );
  }

  /* ── بوّابات حقيقية قبل الفورم ─────────────────────────────────────────── */
  if (!authenticated) {
    return (
      <SubScreen title={t('checkout.title')} subtitle={t('checkout.hint')} fallback="/panier">
        <Card>
          <AppText variant="body">{t('checkout.authRequired')}</AppText>
          <Button label={t('checkout.signIn')} onPress={() => router.push('/sign-in')} />
        </Card>
      </SubScreen>
    );
  }

  return (
    <SubScreen
      title={t('checkout.title')}
      subtitle={t('checkout.hint')}
      fallback="/panier"
      scrollRef={scrollRef}
      onScroll={handleScroll}
      sticky={(
        <JourneyProgress
          steps={steps}
          activeIndex={activeStep}
          completed={completedSteps}
          onStepPress={goToStep}
        />
      )}
    >
      {cartQuery.isError ? <ErrorBlock error={cartQuery.error} onRetry={() => cartQuery.refetch()} /> : null}
      {policyQuery.isError ? <ErrorBlock error={policyQuery.error} onRetry={() => policyQuery.refetch()} /> : null}
      {!policy && policyQuery.isPending ? <LoadingBlock /> : null}

      {cart ? (
        <Card title={t('checkout.summary')}>
          <KeyValue label={t('checkout.items')} value={String(cart.units)} />
          <KeyValue label={t('checkout.subtotalProducts')} value={`${formatMoney(cart.productSubtotalTND)}`} />
          <KeyValue label={t('checkout.delivery')} value={`${formatMoney(cart.deliveryTND)}`} />
          <KeyValue label={t('checkout.total')} value={`${formatMoney(cart.totalTND)}`} />
          {!cartGate.canCheckout ? (
            <AppText variant="caption" color={theme.status.danger.fg}>
              {cartGate.blockReason === 'EMPTY' ? t('checkout.cartEmpty') : t('cart.blockedBody', { count: cartGate.staleLines.length })}
            </AppText>
          ) : null}
        </Card>
      ) : null}

      <Card title={t('checkout.addressTitle')} hint={t('checkout.addressHint')} onLayout={remember('address')}>
        <DeliveryMethod />
        {addresses.length ? <>
          <AppText variant="bodyStrong" accessibilityRole="header">{t('checkout.savedAddresses')}</AppText>
          {addresses.map(address => {
            const active = addressId === address.id;
            return <Pressable key={address.id} accessibilityRole="radio" accessibilityState={{ checked: active }}
              disabled={submit.isPending || saveAddress.isPending} onPress={() => pickAddress(address)}
              style={[styles.address, { borderColor: active ? theme.colors.action : theme.colors.lineControl,
                backgroundColor: active ? theme.colors.accentSoft : theme.colors.canvas,
                borderRadius: theme.radius.control, minHeight: theme.geometry.minTarget }]}>
              <AppText variant="label" color={active ? theme.colors.onAccentSoft : theme.colors.ink}>{address.label || address.recipientName}</AppText>
              <AppText variant="caption" color={theme.colors.muted}>
                {[address.addressLine, address.city, address.governorate].filter(Boolean).join(' · ')}
              </AppText>
            </Pressable>;
          })}
          <Button label={t('addresses.new')} tone="quiet" disabled={submit.isPending || saveAddress.isPending}
            onPress={() => { saveAddress.reset(); setAddressSelection({ addressId: '', draft: deliveryDraft(contact) }); }} />
        </> : null}
        <DeliveryFields draft={draft} change={changeDelivery} governorates={policy?.governorates} disabled={submit.isPending || saveAddress.isPending} />
        {addressLine.length > ORDER_ADDRESS_MAX ? <AppText accessibilityRole="alert" color={theme.status.danger.fg}>{t('addresses.tooLong')}</AppText> : null}
        {authenticated && !addressId && addressValid ? <Button label={t('addresses.saveForLater')} tone="quiet" busy={saveAddress.isPending}
          disabled={submit.isPending} onPress={() => saveAddress.mutate()} /> : null}
        {saveAddress.isError ? <AppText accessibilityRole="alert" color={theme.status.danger.fg}>{userMessage(saveAddress.error)[locale]}</AppText> : null}
        {saveAddress.isSuccess ? <AppText accessibilityLiveRegion="polite">{t('addresses.saved')}</AppText> : null}
        <Field label={t('checkout.email')} value={contactEmail} autoCapitalize="none" keyboardType="email-address" maxLength={254}
          editable={authenticated && !emailLocked && !submit.isPending}
          onChangeText={value => { if (account && !emailLocked) setBillingEmail({ accountId: account.id, value }); }} />
        {emailLocked ? <AppText variant="caption" color={theme.colors.muted}>{t('checkout.emailLocked')}</AppText> : null}
        {policy?.deliveryDelay ? <AppText variant="caption" color={theme.colors.muted}>{t('checkout.deliveryDelay', { delay: policy.deliveryDelay })}</AppText> : null}
      </Card>

      {policy ? (
        <Card title={t('checkout.paymentTitle')} hint={t('checkout.paymentHint')} onLayout={remember('payment')}>
          {choices.map((choice) => {
            const active = method === choice.id;
            return (
              <Pressable
                key={choice.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active, disabled: !choice.available }}
                disabled={!choice.available}
                onPress={() => setMethod(choice.id)}
                style={[styles.choice, {
                  borderColor: active ? theme.colors.action : theme.colors.lineControl,
                  backgroundColor: active ? theme.colors.surface : theme.colors.canvas,
                  borderRadius: theme.radius.control,
                  minHeight: theme.geometry.minTarget,
                  opacity: choice.available ? 1 : 0.6,
                }]}
              >
                <AppText variant="label" >{t(choice.labelKey as never)}</AppText>
                <AppText variant="caption" color={choice.available ? theme.colors.muted : theme.status.danger.fg}>
                  {choice.available ? t(choice.hintKey as never) : t(choice.blockedKey as never)}
                </AppText>
              </Pressable>
            );
          })}

          {available.length === 0 ? (
            <AppText variant="caption" color={theme.colors.muted}>{t('checkout.noPaymentYet')}</AppText>
          ) : null}

          <KeyValue
            label={t('checkout.depositTerms', { percent: String(policy.deposit.percent) })}
            value={policy.deposit.companyName}
          />
          {policy.deposit.cardDiscountPercent > 0 ? (
            <AppText variant="caption" color={theme.colors.muted}>
              {t('checkout.cardDiscount', { percent: String(policy.deposit.cardDiscountPercent) })}
            </AppText>
          ) : null}
          {method === 'BANK_TRANSFER' && policy.deposit.bankRib ? (
            <KeyValue label={t('checkout.bankRib')} value={policy.deposit.bankRib} />
          ) : null}
          {method === 'POSTE' && policy.deposit.posteAccount ? (
            <KeyValue label={t('checkout.posteAccount')} value={policy.deposit.posteAccount} />
          ) : null}
          {policy.deposit.reviewDelay ? (
            <AppText variant="caption" color={theme.colors.muted}>{policy.deposit.reviewDelay}</AppText>
          ) : null}
        </Card>
      ) : null}

      {policy && (policy.deposit.unavailableRefundPolicy || policy.deposit.reviewDelay) ? (
        /* شروط معلنة قبل الخلاص: سياسة الاسترجاع ومدّة المراجعة — من الخادم،
           باش ما يبقاش فيها كلام مخبّى يوصل بعد الفلوس. */
        <Card title={t('checkout.policyTitle')} hint={t('checkout.policyHint')}>
          {policy.deposit.unavailableRefundPolicy ? (
            <AppText variant="caption" color={theme.colors.muted}>{policy.deposit.unavailableRefundPolicy}</AppText>
          ) : null}
          {policy.deposit.reviewDelay ? (
            <AppText variant="caption" color={theme.colors.muted}>{policy.deposit.reviewDelay}</AppText>
          ) : null}
        </Card>
      ) : null}

      <Card title={t('checkout.confirmTitle')} onLayout={remember('confirm')}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: terms }}
          onPress={() => setTerms((current) => !current)}
          style={[styles.terms, { flexDirection: rowDirectionFor(theme.isRTL), minHeight: theme.geometry.minTarget }]}
        >
          <View style={[styles.box, {
            borderColor: terms ? theme.colors.ink : theme.colors.lineControl,
            backgroundColor: terms ? theme.colors.ink : 'transparent',
            borderRadius: theme.radius.control,
          }]}>
            {terms ? <AppText variant="caption" color={theme.colors.canvas}>✓</AppText> : null}
          </View>
          <AppText variant="caption" style={styles.termsText}>{t('checkout.terms')}</AppText>
        </Pressable>

        {note ? (
          <AppText variant="caption" color={theme.status.danger.fg} accessibilityRole="alert">{note}</AppText>
        ) : null}

        {/* 18/11 : Commander = bouton d'achat jaune court, total à gauche. */}
        <PurchaseBar
          amount={cart ? formatMoney(cart.totalTND) : null}
          caption={t('checkout.total')}
          label={t('checkout.submit')}
          onPress={confirmOrder}
          busy={submit.isPending}
          disabled={!canSubmit || submit.isPending}
          testID="checkout-submit"
        />
        {demoD17 ? (
          <D17PaymentSheet
            open={d17Open}
            amountLabel={cart ? formatMoney(cart.totalTND) : ''}
            onClose={() => setD17Open(false)}
            onPaid={() => { setD17Open(false); submit.mutate(); }}
          />
        ) : null}
        <AppText variant="caption" color={theme.colors.muted}>{t('checkout.submitHint')}</AppText>
      </Card>
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  address: { borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: RHYTHM.related, paddingVertical: RHYTHM.tight, gap: RHYTHM.inline, justifyContent: 'center' },
  choice: { borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: RHYTHM.related, paddingVertical: RHYTHM.tight, gap: RHYTHM.inline, justifyContent: 'center' },
  terms: { alignItems: 'center', gap: RHYTHM.related, marginTop: RHYTHM.inline },
  termsText: { flex: 1, minWidth: 0 },
  box: { width: 22, height: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

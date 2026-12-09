/**
 * v11.0 — وضع الدفع D17 الديمو (أمر المالك 09/12/2026: «كومندات وهم عن طريق
 * دفع D17 — تتععد كانها حقيقية» للفيديوهات الإشهارية).
 *
 * العلم مُفعَّل هنا عبر mock لـ`@/config/app` — أي أن هذه السيناريوهات تصف
 * APK العرض حصراً (EXPO_PUBLIC_DEMO_PAYMENTS=1 في الـworkflow). الاختبارات
 * الأخرى (checkoutDelivery) تعمل بلا علم: D17 غير متاحة، السلوك كما كان.
 *
 * ما تُثبته هذه السيناريوهات — والصدق المحفوظ:
 *  • اختيار D17 يفتح ورقة الدفع المحاكاة (تأكيد → معالجة بالعلامة → نجاح)؛
 *  • بعد النجاح تُرسَل الطلبية عبر submitCheckout كالعادة — دون paymentMethod —
 *    فالخادم يسجلها PENDING_SELECTION: لا وسيلة مدفوعة زائفة في البيانات.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Checkout from '../../app/checkout';
import { fetchAddresses, type Address } from '@/api/account';
import { submitCheckout, type CheckoutResult } from '@/api/checkout';
import { ThemeProvider } from '@/design/theme';
import { I18nProvider } from '@/i18n';
import { PrefsProvider } from '@/state/prefs';

const mockSession = jest.fn();
jest.mock('@/state/session', () => ({ useSession: () => mockSession() }));
jest.mock('@/session/session', () => ({ useSessionId: () => 'test-session' }));
jest.mock('@/config/flags', () => ({ DEMO_PAYMENTS: true }));
jest.mock('@/api/account', () => ({ fetchAddresses: jest.fn(), createAddress: jest.fn() }));
jest.mock('@/api/cart', () => ({ fetchZayroviCart: jest.fn(async () => ({ units: 1, items: [], totalTND: 80, productSubtotalTND: 70, deliveryTND: 10 })),
  zayroviCartReadiness: () => ({ canCheckout: true, staleLines: [], blockReason: '' }) }));
jest.mock('@/api/checkout', () => ({ ...jest.requireActual('@/api/checkout'), fetchCommercePolicy: jest.fn(async () =>
  jest.requireActual('@/api/checkout').parseCommercePolicy({ governorates: ['Tunis'], deposit: { percent: 30, cardDiscountPercent: 0 } })), submitCheckout: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true } }));
jest.mock('expo-web-browser', () => ({}));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

const home: Address = { id: 'home', label: 'Maison test', recipientName: 'Sami Test', phone: '+21698123456', addressLine: '10 Rue Test',
  city: 'Tunis', postalCode: '1000', deliveryNotes: '', governorate: 'Tunis', isDefault: true };

beforeEach(() => {
  jest.clearAllMocks();
  mockSession.mockReturnValue({ status: 'signedIn', account: { id: 'buyer', email: 'buyer@example.test', emailVerified: true, phoneVerified: false } });
  jest.mocked(fetchAddresses).mockResolvedValue([home]);
});

async function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  render(<QueryClientProvider client={client}><PrefsProvider><I18nProvider><ThemeProvider><Checkout /></ThemeProvider></I18nProvider></PrefsProvider></QueryClientProvider>);
  await waitFor(() => expect(screen.getByLabelText('Rue et numéro').props.value).toBe(home.addressLine));
}

it('ouvre la feuille D17 simulée depuis le panier, la joue bout par bout puis envoie la commande', async () => {
  jest.mocked(submitCheckout).mockResolvedValue({ orderId: 'd17', orderNumber: 'CMD-D17', totalTND: 80, itemCount: 1, deposit: {} } as CheckoutResult);
  await mount();

  // D17 devient un choix sélectionnable dans la liste des moyens de paiement.
  fireEvent.press(screen.getByRole('button', { name: /^D17$/ }));

  // « Confirmer la commande » n'envoie pas tout de suite : elle ouvre la feuille.
  fireEvent.press(screen.getByRole('checkbox'));
  fireEvent.press(await screen.findByRole('button', { name: 'Confirmer la commande', disabled: false }));
  expect(submitCheckout).not.toHaveBeenCalled();
  expect(screen.getByTestId('d17-sheet')).toBeTruthy();
  expect(screen.getByTestId('d17-amount').props.children).toBe('80.00 TND');

  // Étape de traitement (_brandeye), puis l'écran de succès.
  fireEvent.press(screen.getByTestId('d17-pay'));
  expect(await screen.findByTestId('d17-processing')).toBeTruthy();
  expect(await screen.findByTestId('d17-success', {}, { timeout: 4000 })).toBeTruthy();

  // Le paiement « réussi » déclenche l'envoi réel de la commande — sans
  // paymentMethod : le serveur enregistre PENDING_SELECTION, en toute honnêteté.
  await waitFor(() => expect(submitCheckout).toHaveBeenCalledWith(expect.objectContaining({ name: 'Sami Test', city: 'Tunis' }), { sessionId: 'test-session' }));
  await waitFor(() => expect(screen.queryByTestId('d17-sheet')).toBeNull());
  // La commande enregistrée vient du serveur : écran de résultat réel, pas un
  // succès fabriqué par la feuille.
  expect(await screen.findByText('Commande enregistrée')).toBeTruthy();
});

it('laisse le client annuler la feuille D17 et revenir au panier sans créer de commande', async () => {
  await mount();
  fireEvent.press(screen.getByRole('button', { name: /^D17$/ }));
  fireEvent.press(screen.getByRole('checkbox'));
  fireEvent.press(await screen.findByRole('button', { name: 'Confirmer la commande', disabled: false }));
  expect(screen.getByTestId('d17-sheet')).toBeTruthy();

  // L'annulation passe par le voile de la feuille (libellé système « Fermer ») :
  // aucune commande ne part — le paiement simulé ne soumet jamais à moitié.
  fireEvent.press(screen.getByRole('button', { name: 'Fermer' }));
  expect(submitCheckout).not.toHaveBeenCalled();

  // Elle peut être rouverte : elle repart de l'étape de confirmation, prête à
  // rejouer le paiement en entier (les étapes internes sont réinitialisées).
  fireEvent.press(screen.getByRole('button', { name: 'Confirmer la commande', disabled: false }));
  fireEvent.press(screen.getByTestId('d17-pay'));
  expect(await screen.findByTestId('d17-processing')).toBeTruthy();
  expect(submitCheckout).not.toHaveBeenCalled();
});

import { shouldRetryQuery, queryRetryDelay } from '@/api/queryRetry';
/**
 * Racine de l'application : fournisseurs, polices, écran de démarrage.
 *
 * Ordre imposé : Préférences → Langue → Thème → Requêtes → Session → Navigation.
 * Les préférences viennent en premier parce que la langue et le thème en
 * dépendent ; on ne peint rien tant que le disque n'a pas répondu.
 *
 * La session vient APRÈS le thème et la langue (ses écrans en ont besoin) et
 * AVANT la navigation : au premier rendu, l'application sait déjà si elle
 * parle en tant que visiteur ou en tant que client connecté.
 */
import { useEffect, type ReactNode } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { NetworkStateType, useNetworkState } from 'expo-network';
import { View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FONT_SOURCES } from '@/config/app';
import { ThemeProvider, useTheme } from '@/design/theme';
import { I18nProvider } from '@/i18n';
import { PlaybackWifiProvider, PrefsProvider, usePrefs } from '@/state/prefs';
import { LoyaltyDemoProvider } from '@/features/loyalty/LoyaltyDemoProvider';
import { SessionProvider, useSession } from '@/state/session';
import { useDeepLinkRouting } from '@/features/links/useDeepLinkRouting';
import { usePushNotifications } from '@/features/notifications/usePush';
import { useSessionId } from '@/session/session';
import { NetworkBanner } from '@/design/NetworkBanner';
import { AppErrorBoundary, RouteErrorBoundary } from '@/design/AppErrorBoundary';
import { useImageCacheGuard } from '@/design/appImage';
import { useReduceMotion } from '@/design/motion';
import { stackMotion } from '@/design/navigationMotion';

/*
 * v10.8 (09/12/2026) : le splash natif n'est PLUS retenu et la page jaune a vécu —
 * le splash système peint le CANVAS de l'identité (gris clair / encre + la marque,
 * app.json) et se libère à la première trame de contenu (`SplashScreen.hideAsync`
 * sur la jauge `readyToPaint`). L'attente intérieure est faite de FRAGMENTS
 * officiels (Skeleton shimmer) et de l'œil (BrandEyeLoader) — plus aucun écran
 * de démarrage maison. Retenir le splash natif faisait BANDER l'écran système
 * au-dessus de l'app (captures du propriétaire 00:48) pendant le montage.
 */

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // One recovery for transient failures; never retry auth, cancellation or bad data.
      retry: shouldRetryQuery,
      retryDelay: queryRetryDelay,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

/**
 * Filet de sécurité d'expo-router : si une route lève pendant son rendu, elle
 * est remplacée par ce repli au lieu de fermer l'application.
 */
export { RouteErrorBoundary as ErrorBoundary };

function Navigation() {
  const theme = useTheme();
  const reduceMotion = useReduceMotion();
  const motion = stackMotion(theme.isRTL, reduceMotion);
  /*
   * التركيب الحصري (v10.6 — لقطات المالك 16:53): السبلاش والتطبيق لا يعيشان معاً في نفس
   * الإطار أبداً. كل محاولة تركيب التطبيق تحت طبقة الغطاء فشلت على الجهاز (zIndex ثم
   * elevation): الأسطح المرتفعة (ظل الهيدر، بطاقة الهيرو، شريط التبويبات العائم) تركّبت
   * فوق السبلاش «شطر بشطر». البنيوي: قبل الكشف لا شيء في الشجرة سوى سبلاش العلامة — لا
   * يمكن لأي عنصر أن يركّب فوقه؛ عند الكشف تبدّل حالة واحدة في نفس الإطار: السبلاش يُفكّ
   * والتطبيق يُركّب. الاستعلامات (الهيرو وما حوله) تشتغل تحت السبلاش كالمعتاد لأن الهوكس
   * في جسم Navigation لا تعتمد على الشرط — البيانات جاهزة عند لحظة الكشف.
   */
  const { ready, locale } = usePrefs();
  const sessionId = useSessionId();
  const [fontsLoaded, fontError] = useFonts(FONT_SOURCES);
  // `isConnected === false` = coupure avérée ; `null` = inconnu, on n'affiche rien.
  const network = useNetworkState();
  const offline = network.isConnected === false;

  // Les polices sont embarquées : un échec est un défaut de construction, pas
  // une raison de rester sur l'écran de démarrage — on rend avec la police
  // système plutôt que de bloquer l'utilisateur sur un écran figé.
  const readyToPaint = ready && (fontsLoaded || Boolean(fontError));
  /*
   * v10.8 (أمر المالك 09/12/2026: «نحيلقو الاصفر لبان هذا — Skeleton كيما فيسبوك/يوتيوب»):
   * لا صفحة صفراء داخل التطبيق — افتتاح الهوية هو سبلاش النظام نفسه (قماش رمادي فاتح/حبري
   * + العلامة الكاملة بعينها، app.json) ويُحرَّر عند أول إطار واجهة حقيقية. الانتظار داخل
   * الواجهة كله فراغات رسمية (Skeleton بالشيمر) والعين المستقلة (BrandEyeLoader) في
   * مواضعها — درس v10.6 صامد بلا طبقات أصلاً: المحتوى إما مركَّب وحده أو غير موجود،
   * لا شيء يُركَّب فوق شيء.
   */
  useEffect(() => {
    if (readyToPaint) SplashScreen.hideAsync().catch(() => {});
  }, [readyToPaint]);

  // Purge le cache disque d'images si l'empreinte de build de l'APK a changé.
  useImageCacheGuard();

  // Subscribe immediately; queue links until the navigator is ready.
  useDeepLinkRouting(readyToPaint);

  // Notifications : l'appareil s'annonce au serveur, qui dit s'il peut
  // réellement envoyer. Branché ici — au démarrage — pour qu'une commande
  // passée plus tard puisse être annoncée.
  usePushNotifications(sessionId, locale);

  const content = readyToPaint ? (
    <PlaybackWifiProvider connected={network.type === NetworkStateType.WIFI && network.isConnected === true}>
    <View style={{ flex: 1, backgroundColor: theme.colors.canvas }}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      {/* Hors ligne : bandeau DANS LE FLUX — le contenu est poussé, jamais
          recouvert (un `absolute` ici violerait le verrou §17). */}
      {offline ? <NetworkBanner /> : null}
      {/* `Stack` n'a pas de prop `style` : le View flex:1 lui rend la place. */}
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.canvas },
            // Mouvement des réseaux sociaux (11/11) : on POUSSE l'écran depuis le
            // bord de lecture, retour au geste — jamais un écran qui « apparaît ».
            ...motion.push,
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="panier" />
          <Stack.Screen name="sonim-assistant" options={motion.sheet} />
          {/* Média plein écran : fondu (la vidéo/caméra ne glisse pas). */}
          <Stack.Screen name="z-lens" options={motion.media} />
          <Stack.Screen name="lens" options={motion.media} />
          <Stack.Screen name="reels-viewer" options={motion.media} />
          <Stack.Screen name="watch-shop" />
          <Stack.Screen name="highlight-viewer" options={{ ...motion.media, presentation: 'fullScreenModal' }} />
          <Stack.Screen name="reels" options={motion.media} />
          <Stack.Screen name="stories" options={motion.media} />
          {/* Connexion : présentée par-dessus l'onglet courant, refermée au succès. */}
          <Stack.Screen name="sign-in" options={{ presentation: 'modal', ...motion.sheet }} />
          <Stack.Screen name="forgot" options={{ presentation: 'modal', ...motion.sheet }} />
          <Stack.Screen name="orders" />
        </Stack>
      </View>
    </View>
    </PlaybackWifiProvider>
  ) : null;
  return <View style={{ flex: 1 }}>{content}</View>;
}

function AccountLoyaltyScope({ children }: { children: ReactNode }) {
  const { status, account } = useSession();
  return <LoyaltyDemoProvider owner={status === 'signedIn' && account?.id ? `account:${account.id}` : 'guest'}>{children}</LoyaltyDemoProvider>;
}

export default function RootLayout() {
  return (
    <>
      <SafeAreaProvider>
        <PrefsProvider>
          <I18nProvider>
            <ThemeProvider>
              <QueryClientProvider client={queryClient}>
                <SessionProvider>
                  <AccountLoyaltyScope>
                    <AppErrorBoundary resetKey="root">
                      <Navigation />
                    </AppErrorBoundary>
                  </AccountLoyaltyScope>
                </SessionProvider>
              </QueryClientProvider>
            </ThemeProvider>
          </I18nProvider>
        </PrefsProvider>
      </SafeAreaProvider>
    </>
  );
}

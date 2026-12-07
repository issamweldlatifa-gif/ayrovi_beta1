import { useQueryClient } from '@tanstack/react-query';
import { highlightsKey } from '@/api/zayroviHighlights';
import { HighlightsSection } from '@/features/highlights/HighlightsSection';
/**
 * Accueil — باب الدخول للتطبيق.
 *
 * ── البنية المطلوبة ────────────────────────────────────────────────────────
 *  1. هيدر **ثابت**، شفاف عند الأعلى ويأخذ سطح الثيم بعد التمرير؛ فيه شعار
 *     يرجّع للرئيسية، وحساب وسلّة وقائمة؛
 *  2. **هيرو**: مساحة إشهار (صورة أو فيديو أو كتابة، بحسب ما يبعثو الخادم)؛
 *  3. **تبويبان** — Zayrovi News وSocial Commerce — يفتحو شاشات **جوّا
 *     التطبيق**، موش صفحات في المتصفح؛
 *  4. ثم الأقسام الاختيارية: عرض اليوم، Cover، Stories، Black Friday، Clean
 *     (Lens)، Reels • Shop، Watshis — كل واحد يختفي وحدو كي ما عندوش محتوى؛
 *  5. **الفوتر** بخلفية سوداء: الهوية، القنوات الرسمية، ووسائل الخلاص.
 *
 * ── المسافات بين الأقسام ──────────────────────────────────────────────────
 * ما عادش الشاشة تحطّ فواصل بين أقسام ممكن ما تظهرش: (48 dp فراغ × 2) كانوا
 * يولّيو ثقب أبيض كي قسمين متتاليَين غايبين. كل قسم يحمل الفاصل متاعو.
 *
 * ── شنوّا يسيّر البار السفلي ──────────────────────────────────────────────
 * تمرير هاذي الشاشة يغذّي `design/chrome`: البار ينسحب نزولاً ويرجع صعوداً.
 * أمّا **الهيدر ما يتحرّكش** — هاذا نصّ الطلب التاني.
 *
 * ── فلوس وتوفّر ────────────────────────────────────────────────────────────
 * حتى سعر ما يتحسب هنا. الأرقام الجاية من الخادم، واللي موش أكيد يتقال،
 * ما يتلزّقش بتقدير من الجهاز.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from 'expo-router';

import { AppScreen, FullBleed } from '@/design/layout';
import { AppHeader } from '@/features/shell/AppHeader';
import { HeroCarousel, type HeroTint } from '@/features/home/HeroCarousel';
import { DailyOfferCard } from '@/features/home/DailyOfferCard';
import { useHomeDailyOffer } from '@/api/zayroviNews';
import { HomeTabs } from '@/features/home/HomeTabs';
import { HomeSkeletonScreen } from '@/features/home/HomeSkeletonScreen';
import { HomeCover } from '@/features/home/HomeCover';
import { StoriesSection } from '@/features/home/StoriesSection';
import { BlackFridaySection } from '@/features/home/BlackFridaySection';
import { useBlackFriday } from '@/api/blackFriday';
import { queryKeys, useStories, useStoriesShowcase } from '@/api/hooks';
import { LensHomeBlock } from '@/features/home/LensHomeBlock';
import { ReelsShopSection } from '@/features/home/ReelsShopSection';
import { Footer } from '@/features/shell/Footer';
import { registerScrollToTopHandler } from '@/features/shell/scrollToTop';
import {
  useHeroCarouselSettings, useHeroSlides,
} from '@/api/hooks';
import { luminanceOfHex } from '@/features/home/heroPalette';
import { homeLoadFailed } from '@/features/home/homeState';
import { HomeOfflineBlock } from '@/features/home/HomeOfflineBlock';

/**
 * Barre d'état lisible sur le fond de la photo Hero active : le header prend la
 * couleur exacte du haut de la photo, parfois sombre ⇒ icônes système claires.
 * Seulement quand l'accueil est affiché et le header au sommet ; sinon la barre
 * d'état de l'application (thème) reprend la main.
 */
function HeroStatusBar({ background }: { background: string | null }) {
  const focused = useIsFocused();
  if (!focused || background === null) return null;
  return <StatusBar style={luminanceOfHex(background) > 0.5 ? 'dark' : 'light'} />;
}

/**
 * La géométrie n'est plus calculée ici : `AppScreen` possède la zone sûre, le
 * défilement et les marges (§18.2). L'écran ne décrit plus QUE son contenu.
 *
 * La réserve haute est `insets.top + theme.chrome.header`, appliquée par la
 * primitive : l'en-tête transparent se superpose sans rien décaler.
 */
/**
 * Filet de sécurité de l'écran : si le rendu lève, expo-router affiche le repli
 * (arabe + français, bouton « عاود ») à la place de l'écran — l'application
 * reste ouverte, l'utilisateur peut revenir. Voir `src/design/AppErrorBoundary.tsx`
 * et la cause du 25/10/2026 (ordre des hooks). Toute route en a un : c'est
 * vérifié par `tests/error-boundary-coverage.test.ts`.
 */
export { RouteErrorBoundary as ErrorBoundary } from '@/design/AppErrorBoundary';

export default function HomeScreen() {
  const [refreshing, setRefreshing] = useState(false);
  // Couleur de la carte Hero active : le header la reprend (en haut de page).
  const [heroBackground, setHeroBackground] = useState<string | null>(null);
  // Teintes + avancement du carrousel : l'en-tête se fond au même rythme.
  const [heroTint, setHeroTint] = useState<HeroTint | null>(null);
  /**
   * Remontée en haut de page (re-tap sur l'onglet Accueil, mot-symbole de
   * l'en-tête) : l'écran prête sa `ScrollView` à `AppScreen` et se déclare
   * une fois au montage — l'accueil reste monté sous les onglets, la
   * déclaration vit donc tout le long de la session.
   */
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    registerScrollToTopHandler(() => scrollRef.current?.scrollTo({ y: 0, animated: true }));
    return () => registerScrollToTopHandler(null);
  }, []);

  const blackFriday = useBlackFriday();
  const dailyOffer = useHomeDailyOffer();
  const client = useQueryClient();
  const stories = useStories();
  const storiesShowcase = useStoriesShowcase();
  const heroSlides = useHeroSlides();
  const heroCarouselSettings = useHeroCarouselSettings();

  const reload = useCallback(() => {
    setRefreshing(true);
    Promise.allSettled([
      heroSlides.refetch(), heroCarouselSettings.refetch(), stories.refetch(), storiesShowcase.refetch(), blackFriday.refetch(), dailyOffer.refetch(),
      client.invalidateQueries({ queryKey: highlightsKey }), client.invalidateQueries({ queryKey: queryKeys.homeCover }),
      // Ces deux rubriques ont leur PROPRE requête : sans elles, un
      // tirer-pour-rafraîchir laissait Clean et Reels sur du contenu périmé.
      client.invalidateQueries({ queryKey: ['lens-hero'] }), client.invalidateQueries({ queryKey: queryKeys.reels }),
    ]).finally(() => setRefreshing(false));
  }, [heroSlides, heroCarouselSettings, stories, storiesShowcase, blackFriday, dailyOffer, client]);

  /*
   * v10.7 (أمر المالك: «واجهة فراغات رمادية قاعدة تعبّي والعين في الوسط»): أول تحميل
   * يعرض الواجهة الهيكلية الرمادية الكاملة (بنية الشاشة نفسها + العين الناظرة في الوسط)
   * ثم تملأ الأقسام بوصول بياناتها كل على حدة — الحريف «ينبظ» أن الواجهة قاعدة تتحمل.
   * isPending حصراً: إعادة الجلب لاحقاً تحتفظ بالمحتوى (لا رجوع للفراغات).
   */
  const homePending = heroSlides.isPending || heroCarouselSettings.isPending;

  return (
    <AppScreen
      // شفاف · ثابت · والصفحة تمرّ من تحتو — الـ`absolute` الوحيد المسموح (§3)
      overlayHeader={({ scrolled }) => (
        <>
          <HeroStatusBar background={scrolled ? null : heroBackground} />
          <AppHeader scrolled={scrolled} heroBackground={heroBackground} heroTint={heroTint} />
        </>
      )}
      // البار السفلي يضيف منطقته الآمنة لنفسو، والمحتوى ما يضيفهاش (§4.3-3)
      hasBottomBar
      // تمرير الشاشة يسيّر انسحاب البار (Q8)
      chrome
      onRefresh={reload}
      refreshing={refreshing}
      scrollRef={scrollRef}
      testID="home"
    >
      {homePending ? <HomeSkeletonScreen /> : (
      <>
      {/* الهيرو الوحيد والديناميكي : يُدار كله من Admin → Hero (بطاقات + إعدادات). */}
      <View testID="home-hero-tabs">
        <HeroCarousel
          settings={heroCarouselSettings}
          slides={heroSlides}
          onActiveBackgroundChange={setHeroBackground}
          onTintChange={setHeroTint}
        />

        {/* التبويبات تظهر على نفس لون نهاية تدرّج الهيرو لانتقال بصري متصل. */}
        {/* التبويبات يفتحو جوّا التطبيق */}
        <HomeTabs tint={heroTint} />
      </View>

      {/* Hors ligne : seulement si TOUT a échoué (voir homeState.ts). */}
      {homeLoadFailed([heroSlides, heroCarouselSettings, stories, storiesShowcase, blackFriday, dailyOffer]) ?
        <HomeOfflineBlock onRetry={reload} /> : null}

      {dailyOffer.data?.showHome ? <DailyOfferCard daily={dailyOffer.data} /> : null}

      {/* Cover d'accueil — médias CRM plein écran, texte et bouton posés dessus. */}
      <HomeCover />

      <StoriesSection />

      {blackFriday.data ? <BlackFridaySection campaign={blackFriday.data} /> : null}

      {/* Lens — même contenu que le site (Admin → LENS) ; le bouton ouvre Lens dans l'app. */}
      <LensHomeBlock />

      {/* Reels • Shop — vignettes verticales ; un toucher ouvre la visionneuse plein écran. */}
      <ReelsShopSection />

      <HighlightsSection />

      {/*
        الفوتر — خلفية سوداء عرض كامل.
        `FullBleed` يلغي هامش الشاشة بنفس القيمة اللي خلقـتو، على أي مقاس؛
        موش `marginHorizontal: -16` مكتوب باليد اللي يولّي غالط على اللوحي.
      */}
      <FullBleed>
        <Footer />
      </FullBleed>
      </>
      )}
    </AppScreen>
  );
}

import React, {useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  Easing,
  ImageBackground,
  Pressable,
  StatusBar,
  Text,
  TextInput,
  Vibration,
  View,
  useWindowDimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {Circle, Path} from 'react-native-svg';
import {SafeAreaProvider, useSafeAreaInsets} from 'react-native-safe-area-context';
import {SERVICE_ORIGIN} from './src/config';
import {BUILD_INFO} from './src/buildInfo';
import {dateLabel, timeLabel} from './src/format';
import lockWallpaper from './src/assets/lock.jpg';

/**
 * ZAYROVI Workspaces — écran de session mobile « lock screen + bottom sheet »
 * (directive propriétaire 01/12 : même facture que Super Admin, autre identité —
 * nom « Zayrovi Workspaces », fond « bloom » bleu, compte d'exploitation ADMIN)
 * (directive propriétaire, transcription fidèle de mac-login-mobile.html) :
 * photo plein cadre assombrie, horloge géante à la seconde, m MODAL vitré en
 * bas (poignée, avatar, nom, champ secret 52px, bouton Log in blanc, hint,
 * lien Password hint) ; Shake 450 ms à chaque échec (+ vibration,message conservé
 * si « réduire les animations ») ; voile Welcome 500 ms ; session ouverte =
 * identité + état système réel + fermeture. Aucune surface interne.
 * Le secret n'est JAMAIS validé côté client : POST /api/admin/auth/login sur
 * le service live. Champ email OPTIONNEL (directive propriétaire 26/11 : les
 * comptes créés depuis le tableau de bord Super Admin doivent pouvoir ouvrir
 * la session) : email rempli → ce compte précis (le serveur authentifie
 * l'email fourni — même endpoint, mêmes sessions, aucun changement de modèle
 * d'authentification) ; email vide → comportement historique inchangé
 * (surface « workspaces » → premier compte ADMIN actif, prérogatives
 * d'administration retirées le 01/12 ; même throttle serveur, erreurs
 * génériques, 2FA gérée sur la même saisie).
 * Vérification console 02/12 : le serveur authentifie l'email fourni avec la
 * même session et le même throttle (flux testé de bout en bout côté tests).
 * Robustesse (retour propriétaire 26/11 : « crash » à la connexion) : chaque
 * appel réseau est borné (45 s) et tout échec — réseau, DNS, service froid —
 * passe par fail() avec message lisible ; le bouton ne peut plus rester
 * coincé (busy toujours relâché), l'application ne ferme plus jamais sur un
 * rejet de promesse non géré.
 */

type Phase = 'lock' | 'welcome' | 'session';
type Mode = 'password' | 'otp';

const HINT_DEFAULT = 'Votre mot de passe est requis pour ouvrir la session.';
const HINT_OTP = 'Saisissez le code à 6 chiffres de votre application d\u2019authentification.';
const HINT_HELP_PASSWORD = 'Le secret est vérifié côté serveur — aucune donnée n\u2019est stockée ici.';

/** Tout appel est borné : un service froid (Render) ne doit jamais figer l'écran. */
const REQUEST_TIMEOUT_MS = 45_000;

async function postJson(path: string, body: unknown) {
  const response = await fetch(SERVICE_ORIGIN + path, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const payload = await response.json().catch(() => ({}));
  return {status: response.status, payload: payload as Record<string, unknown>};
}

/* ── Icônes de la barre d'état (silhouette de la maquette, tracés identiques) ── */

const AvatarGlyph = ({size}: {size: number}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="rgba(255,255,255,0.88)">
    <Circle cx={12} cy={8} r={4.2} />
    <Path d="M3.5 22c.6-4.6 4.2-7 8.5-7s7.9 2.4 8.5 7z" />
  </Svg>
);

const EyeIcon = ({show}: {show: boolean}) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <Circle cx={12} cy={12} r={3} />
    {show ? <Path d="M4 4l16 16" /> : null}
  </Svg>
);

/* ── Écran interne (a accès aux insets et dimensions) ── */

const Screen: React.FC = () => {
  const {width, height} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = height < 640;
  const wide = width >= 700;

  const [phase, setPhase] = useState<Phase>('lock');
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [value, setValue] = useState('');
  const [secure, setSecure] = useState(true);
  const [focused, setFocused] = useState(false);
  const [hint, setHint] = useState({text: HINT_DEFAULT, error: false});
  const [busy, setBusy] = useState(false);
  const [identity, setIdentity] = useState('');
  const [systemUp, setSystemUp] = useState<boolean | null>(null);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const pendingSecret = useRef('');
  const sheetY = useRef(new Animated.Value(0)).current;
  const overlayOp = useRef(new Animated.Value(1)).current;
  const welcomeOp = useRef(new Animated.Value(0)).current;
  const shakeX = useRef(new Animated.Value(0)).current;
  const unlockOp = useRef(new Animated.Value(0)).current;

  // Horloge — mise à jour chaque seconde.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // État système réel (coin réseau du verrou : vivant ou pas).
  useEffect(() => {
    let active = true;
    fetch(SERVICE_ORIGIN + '/api/ready', {signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)})
      .then(r => {
        if (active) {
          setSystemUp(r.ok);
        }
      })
      .catch(() => {
        if (active) {
          setSystemUp(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // « Réduire les animations » : la secousse est retirée, le message reste.
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  // Bouton retour Android = Échap de la maquette : referme le MODAL.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase === 'lock' && sheetOpen) {
        closeSheet();
        return true;
      }
      return false;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, sheetOpen]);

  const sheetEasing = Easing.bezier(0.2, 0.8, 0.2, 1);

  const openSheet = () => {
    setSheetOpen(true);
    Animated.parallel([
      Animated.timing(sheetY, {toValue: 0, duration: reduceMotion ? 0 : 380, easing: sheetEasing, useNativeDriver: true}),
      Animated.timing(overlayOp, {toValue: 1, duration: reduceMotion ? 0 : 300, useNativeDriver: true}),
      Animated.timing(unlockOp, {toValue: 0, duration: reduceMotion ? 0 : 250, useNativeDriver: true}),
    ]).start();
  };

  const closeSheet = () => {
    setSheetOpen(false);
    inputRef.current?.blur();
    Animated.parallel([
      Animated.timing(sheetY, {toValue: height + 80, duration: reduceMotion ? 0 : 380, easing: sheetEasing, useNativeDriver: true}),
      Animated.timing(overlayOp, {toValue: 0, duration: reduceMotion ? 0 : 300, useNativeDriver: true}),
      Animated.timing(unlockOp, {toValue: 1, duration: reduceMotion ? 0 : 250, useNativeDriver: true}),
    ]).start();
  };

  // Secousse : mêmes keyframes que la maquette (450 ms), rejouable à chaque échec.
  const shake = () => {
    if (reduceMotion) {
      Vibration.vibrate(200);
      return;
    }
    Vibration.vibrate(200);
    shakeX.setValue(0);
    Animated.sequence([
      Animated.timing(shakeX, {toValue: -10, duration: 68, useNativeDriver: true}),
      Animated.timing(shakeX, {toValue: 9, duration: 68, useNativeDriver: true}),
      Animated.timing(shakeX, {toValue: -7, duration: 68, useNativeDriver: true}),
      Animated.timing(shakeX, {toValue: 5, duration: 68, useNativeDriver: true}),
      Animated.timing(shakeX, {toValue: -3, duration: 68, useNativeDriver: true}),
      Animated.timing(shakeX, {toValue: 0, duration: 110, useNativeDriver: true}),
    ]).start();
  };

  const fail = (message: string) => {
    shake();
    setHint({text: message, error: true});
    setValue('');
    setBusy(false);
    inputRef.current?.focus();
  };

  const submit = async () => {
    if (busy || !value.trim()) {
      return;
    }
    setBusy(true);
    try {
      // Email rempli → ce compte précis (comptes créés depuis le tableau de
      // bord) ; email vide → la surface déclarée fait résoudre par le serveur
      // le compte d'exploitation (premier ADMIN actif) — jamais le compte
      // propriétaire.
      const trimmedEmail = email.trim().toLowerCase();
      const body =
        mode === 'password'
          ? {password: value, surface: 'workspaces', ...(trimmedEmail ? {email: trimmedEmail} : {})}
          : {password: pendingSecret.current, otp: value.trim(), surface: 'workspaces'};
      const login = await postJson('/api/admin/auth/login', body);
      if (login.status === 401 && login.payload.code === 'TOTP_REQUIRED') {
        pendingSecret.current = value;
        setMode('otp');
        setValue('');
        setBusy(false);
        setHint({text: HINT_OTP, error: false});
        return;
      }
      if (login.status !== 200 || login.payload.success !== true) {
        return fail(String(login.payload.error || 'Mot de passe incorrect.'));
      }
      const me = await fetch(SERVICE_ORIGIN + '/api/admin/auth/me', {signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)});
      const mePayload = (await me.json().catch(() => ({}))) as {
        data?: {user?: {name?: string; email?: string; role?: string}};
      };
      const user = mePayload?.data?.user;
      if (String(user?.role ?? '') !== 'ADMIN') {
        await postJson('/api/admin/auth/logout', {});
        return fail('Connexion refusée — cet écran est réservé aux comptes d\u2019exploitation (rôle ADMIN).');
      }
      pendingSecret.current = '';
      setIdentity(String(user?.name || user?.email || 'Zayrovi Workspaces'));
      setPhase('welcome');
      Animated.timing(welcomeOp, {toValue: 1, duration: 500, useNativeDriver: true}).start();
      setTimeout(() => {
        setPhase('session');
        welcomeOp.setValue(0);
      }, 1500);
      setBusy(false);
    } catch {
      // Réseau coupé, DNS, service froid ou lent : message lisible — jamais un
      // rejet non géré (l'application ne ferme plus, le bouton se relâche).
      fail('Service injoignable — vérifiez la connexion internet, puis réessayez.');
    }
  };

  const resetEntry = () => {
    pendingSecret.current = '';
    setValue('');
    setSecure(true);
    setMode('password');
    setHint({text: HINT_DEFAULT, error: false});
  };

  const logout = async () => {
    try {
      await postJson('/api/admin/auth/logout', {});
    } catch {
      // La fermeture locale ne dépend pas du réseau — la session part ici
      // même si le service est injoignable (le cookie expire côté serveur).
    }
    resetEntry();
    setIdentity('');
    setPhase('lock');
    setSheetOpen(true);
    sheetY.setValue(0);
    overlayOp.setValue(1);
    unlockOp.setValue(0);
    inputRef.current?.focus();
  };

  const avatarSize = compact ? 64 : 84;
  const glyphSize = compact ? 42 : 54;
  const clockSize = compact ? 68 : 88;
  const topOffset = Math.max(12, insets.top);
  const clockTop = Math.max(70, insets.top + 56);
  const clockShadow = {textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: {width: 0, height: 2}, textShadowRadius: 18};

  return (
    <View style={styles.root}>
      <StatusBar hidden />
      <Text style={styles.buildStamp} accessibilityLabel="Version de la build">
        build {BUILD_INFO.id}{BUILD_INFO.at ? ` · ${BUILD_INFO.at}` : ''}
      </Text>
      <ImageBackground source={lockWallpaper} style={styles.wall} resizeMode="cover">
        {/* assombrissement dégradé — la photo reste lisible sous les textes blancs */}
        <LinearGradient
          style={styles.wallOverlay}
          colors={['rgba(0,0,0,0.25)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.45)']}
          locations={[0, 0.4, 1]}
        />

        {/* date + heure géante */}
        <View style={[styles.clock, {top: clockTop}]}>
          <Text style={[styles.date, clockShadow]}>{dateLabel(now)}</Text>
          <Text style={[styles.time, clockShadow, {fontSize: clockSize}]}>{timeLabel(now)}</Text>
        </View>

        {/* ouverture du MODAL quand il est refermé */}
        <Animated.View
          pointerEvents={phase === 'lock' && !sheetOpen ? 'auto' : 'none'}
          style={[styles.unlockWrap, {bottom: Math.max(34, insets.bottom), opacity: unlockOp}]}>
          <Pressable style={({pressed}) => [styles.unlock, pressed && styles.pressed]} onPress={openSheet}>
            <Text style={styles.unlockText}>Unlock</Text>
          </Pressable>
        </Animated.View>

        {/* assombrissement du MODAL */}
        <Animated.View
          pointerEvents={phase === 'lock' && sheetOpen ? 'auto' : 'none'}
          style={[styles.overlay, {opacity: overlayOp}]}>
          <Pressable style={styles.overlayPress} onPress={closeSheet} accessibilityLabel="Fermer le panneau" />
        </Animated.View>

        {/* MODAL — bottom sheet vitré */}
        {phase === 'lock' ? (
          <Animated.View
            style={[
              styles.sheet,
              {paddingBottom: Math.max(28, insets.bottom), transform: [{translateY: sheetY}, {translateX: shakeX}]},
              wide ? {left: (width - 420) / 2, width: 420} : null,
            ]}>
            <Pressable onPress={closeSheet} accessibilityLabel="Fermer" accessibilityRole="button" style={styles.grabPress}>
              <View style={styles.grab} />
            </Pressable>

            <View style={[styles.avatar, {width: avatarSize, height: avatarSize}]}>
              <AvatarGlyph size={glyphSize} />
            </View>
            <Text style={styles.name}>Zayrovi Workspaces</Text>

            {mode === 'password' ? (
              <View style={[styles.field, styles.emailField]}>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email (optionnel)"
                  placeholderTextColor="rgba(255,255,255,0.8)"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  returnKeyType="next"
                  accessibilityLabel="Email du compte (optionnel)"
                />
              </View>
            ) : null}

            <View
              style={[
                styles.field,
                focused && styles.fieldFocus,
              ]}>
              <TextInput
                ref={inputRef}
                style={styles.input}
                value={value}
                onChangeText={setValue}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder={mode === 'otp' ? 'Code de vérification' : 'Enter Password'}
                placeholderTextColor="rgba(255,255,255,0.8)"
                secureTextEntry={mode === 'password' && secure}
                keyboardType={mode === 'otp' ? 'number-pad' : 'default'}
                autoComplete={mode === 'otp' ? 'sms-otp' : 'password'}
                textContentType={mode === 'otp' ? 'oneTimeCode' : 'password'}
                returnKeyType="go"
                onSubmitEditing={() => {
                  void submit();
                }}
                autoFocus
                accessibilityLabel={mode === 'otp' ? 'Code de vérification' : 'Mot de passe'}
              />
              <Pressable
                onPress={() => setSecure(!secure)}
                style={styles.eye}
                accessibilityRole="button"
                accessibilityLabel={secure ? 'Show password' : 'Hide password'}>
                <EyeIcon show={!secure} />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                void submit();
              }}
              disabled={value.length === 0 || busy}
              style={({pressed}) => [
                styles.loginBtn,
                (value.length === 0 || busy) && styles.loginBtnDisabled,
                pressed && value.length > 0 && styles.pressed,
              ]}>
              <Text style={styles.loginText}>Log in</Text>
            </Pressable>

            <Text
              style={[styles.hint, hint.error && styles.hintError]}
              accessibilityLiveRegion="polite">
              {hint.text}
            </Text>
            <Pressable onPress={() => setHint({text: mode === 'otp' ? HINT_OTP : HINT_HELP_PASSWORD, error: false})}>
              <Text style={styles.link}>Password hint</Text>
            </Pressable>
          </Animated.View>
        ) : null}

        {/* voile Welcome (500 ms) puis session ouverte */}
        {phase === 'welcome' ? (
          <Animated.View style={[styles.welcome, {opacity: welcomeOp}]}>
            <Text style={styles.welcomeText}>Welcome</Text>
          </Animated.View>
        ) : null}

        {phase === 'session' ? (
          <View style={[styles.session, {paddingBottom: Math.max(34, insets.bottom)}]}>
            <View style={[styles.avatar, styles.sessionAvatar, {width: 84, height: 84}]}>
              <AvatarGlyph size={54} />
            </View>
            <Text style={styles.name}>{identity || 'Zayrovi Workspaces'}</Text>
            <View style={styles.stateRow}>
              <View style={[styles.stateDot, systemUp === false && styles.stateDotDown]} />
              <Text style={styles.stateText}>
                {systemUp === null ? 'Vérification…' : systemUp ? 'Système opérationnel' : 'Service indisponible'}
              </Text>
            </View>
            <Pressable style={({pressed}) => [styles.logout, pressed && styles.pressed]} onPress={() => void logout()}>
              <Text style={styles.logoutText}>Fermer la session</Text>
            </Pressable>
          </View>
        ) : null}
      </ImageBackground>
    </View>
  );
};

const App: React.FC = () => (
  <SafeAreaProvider>
    <Screen />
  </SafeAreaProvider>
);

const styles = {
  root: {flex: 1 as const, backgroundColor: '#0b1530'},
  buildStamp: {position: 'absolute' as const, bottom: 8, left: 14, color: 'rgba(255,255,255,0.55)', fontSize: 11, zIndex: 9},
  wall: {flex: 1 as const},
  wallOverlay: {...({} as object), position: 'absolute' as const, left: 0, right: 0, top: 0, bottom: 0},
        clock: {position: 'absolute' as const, left: 0, right: 0, alignItems: 'center' as const, zIndex: 2},
  date: {fontSize: 20, fontWeight: '600' as const, color: '#fff'},
  time: {fontSize: 88, fontWeight: '700' as const, lineHeight: 88, letterSpacing: -1.8, marginTop: 2, color: '#fff'},
  unlockWrap: {position: 'absolute' as const, left: 0, right: 0, alignItems: 'center' as const, zIndex: 3},
  unlock: {borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.22)', paddingHorizontal: 30, paddingVertical: 14},
  unlockText: {color: '#fff', fontSize: 16, fontWeight: '600' as const},
  overlay: {...({} as object), position: 'absolute' as const, left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.25)', zIndex: 3},
  overlayPress: {flex: 1 as const},
  sheet: {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingTop: 12,
    paddingHorizontal: 24,
    alignItems: 'center' as const,
  },
  grabPress: {paddingVertical: 6, paddingHorizontal: 20},
  grab: {width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.55)', marginBottom: 12},
  avatar: {
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 12,
  },
  sessionAvatar: {marginBottom: 12},
  name: {fontSize: 21, fontWeight: '600' as const, color: '#fff', marginBottom: 18, textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: {width: 0, height: 1}, textShadowRadius: 6},
  emailField: {marginBottom: 10},
  field: {
    width: '100%' as const,
    maxWidth: 380,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center' as const,
  },
  fieldFocus: {backgroundColor: 'rgba(255,255,255,0.32)', borderColor: 'rgba(255,255,255,0.7)'},
  input: {flex: 1 as const, color: '#fff', fontSize: 17, letterSpacing: 0.7, paddingRight: 52, paddingLeft: 22},
  eye: {position: 'absolute' as const, right: 6, top: 6, width: 40, height: 40, borderRadius: 20, alignItems: 'center' as const, justifyContent: 'center' as const},
  loginBtn: {
    marginTop: 14,
    width: '100%' as const,
    maxWidth: 380,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#fff',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  loginBtnDisabled: {opacity: 0.55},
  loginText: {color: '#12408f', fontSize: 17, fontWeight: '600' as const},
  pressed: {transform: [{scale: 0.98}], opacity: 0.9},
  hint: {marginTop: 14, minHeight: 38, textAlign: 'center' as const, fontSize: 14, fontWeight: '500' as const, color: '#fff', textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: {width: 0, height: 1}, textShadowRadius: 6},
  hintError: {color: '#fff'},
  link: {color: '#fff', fontSize: 14, fontWeight: '500' as const, textDecorationLine: 'underline' as const, marginTop: 2, marginBottom: 6},
  welcome: {...({} as object), position: 'absolute' as const, left: 0, right: 0, top: 0, bottom: 0, zIndex: 6, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: 'rgba(0,10,40,0.5)'},
  welcomeText: {fontSize: 28, fontWeight: '600' as const, color: '#fff'},
  session: {...({} as object), position: 'absolute' as const, left: 0, right: 0, bottom: 0, zIndex: 6, alignItems: 'center' as const},
  stateRow: {flexDirection: 'row' as const, alignItems: 'center' as const, gap: 9, marginTop: 2},
  stateDot: {width: 8, height: 8, borderRadius: 4, backgroundColor: '#34d17c'},
  stateDotDown: {backgroundColor: '#f26d6d'},
  stateText: {fontSize: 14, fontWeight: '500' as const, color: '#fff', textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: {width: 0, height: 1}, textShadowRadius: 6},
  logout: {
    marginTop: 16,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.38)',
    paddingHorizontal: 30,
    paddingVertical: 12,
  },
  logoutText: {color: '#fff', fontSize: 15, fontWeight: '500' as const},
};

export default App;

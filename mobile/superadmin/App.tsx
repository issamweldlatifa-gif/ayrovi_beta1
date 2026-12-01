import React, {useEffect, useMemo, useRef, useState} from 'react';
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
import ReactNativeBiometrics from 'react-native-biometrics';
import Console from './src/Console';
import {dateLabel, timeLabel} from './src/format';
import lockWallpaper from './src/assets/lock.jpg';

/**
 * ZAYROVI Super Admin — écran de session mobile « lock screen + bottom sheet »
 * (directive propriétaire, transcription fidèle de mac-login-mobile.html) :
 * photo plein cadre assombrie, horloge géante à la seconde, m MODAL vitré en
 * bas (poignée, avatar, nom, champ secret 52px, bouton Log in blanc, hint,
 * lien Password hint) ; Shake 450 ms à chaque échec (+ vibration,message conservé
 * si « réduire les animations ») ; voile Welcome 500 ms ; session ouverte =
 * identité + état système réel + fermeture. Aucune surface interne.
 * Le secret n'est JAMAIS validé côté client : POST /api/admin/auth/login sur
 * le service live (sans email → compte propriétaire SUPER_ADMIN unique ; même
 * throttle serveur, erreurs génériques, 2FA gérée sur la même saisie).
 */

type Phase = 'lock' | 'biometric' | 'welcome' | 'session';
type Mode = 'password' | 'otp';

const HINT_DEFAULT = 'Votre mot de passe est requis pour ouvrir la session.';
const HINT_OTP = 'Saisissez le code à 6 chiffres de votre application d\u2019authentification.';
const HINT_HELP_PASSWORD = 'Le secret est vérifié côté serveur — aucune donnée n\u2019est stockée ici.';

async function postJson(path: string, body: unknown) {
  const response = await fetch(SERVICE_ORIGIN + path, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body),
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

/** Empreinte digitale / visage — déverrouillage biométrique de la session. */
const BiometricGlyph = ({size}: {size: number}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round">
    <Path d="M12 10.6c0 3.4-.5 6.6-1.5 9.4" />
    <Path d="M8.4 12.6c.1 3-.5 5.9-1.8 8.4" />
    <Path d="M15.6 12.6c-.1 3 .5 5.9 1.8 8.4" />
    <Path d="M4.8 9.2a8 8 0 0 1 14.4 0" />
    <Path d="M2.6 13.2c-.4-1.2-.6-2.4-.6-3.7" />
    <Path d="M12 6.6a3.6 3.6 0 0 1 3.6 3.6c0 2.9-.4 5.7-1.2 8.3" />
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

  const [biometry, setBiometry] = useState<{available: boolean; type: string} | null>(null);
  const biometrics = useMemo(() => new ReactNativeBiometrics({allowDeviceCredentials: true}), []);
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

  // Déverrouillage biométrique (directive propriétaire 01/12) : à l'ouverture,
  // si une session du propriétaire est encore vivante (cookie de session) et que
  // l'appareil offre un capteur (empreinte/visage), l'écran biométrique s'ouvre
  // d'abord — le mot de passe reste le repli. Aucun secret biométrique n'est
  // stocké par l'application : le capteur système juge, le serveur confirme.
  useEffect(() => {
    let active = true;
    const sensor = biometrics.isSensorAvailable().catch(() => ({available: false, biometryType: ''}));
    const session = fetch(SERVICE_ORIGIN + '/api/admin/auth/me')
      .then(async (r) => {
        if (r.status !== 200) return null;
        const payload = await r.json().catch(() => ({}));
        const user = payload?.data?.user;
        return String(user?.role ?? '') === 'SUPER_ADMIN' ? user : null;
      })
      .catch(() => null);
    Promise.all([sensor, session]).then(([sensorResult, user]) => {
      if (!active) return;
      setBiometry({available: Boolean(sensorResult?.available), type: String(sensorResult?.biometryType || '')});
      if (!user) return;
      setIdentity(String(user?.name || user?.email || 'Super Admin'));
      setPhase(sensorResult?.available ? 'biometric' : 'session');
    });
    return () => { active = false; };
  }, [biometrics]);

  // État système réel (coin réseau du verrou : vivant ou pas).
  useEffect(() => {
    let active = true;
    fetch(SERVICE_ORIGIN + '/api/ready')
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
    const body =
      mode === 'password'
        ? {password: value}
        : {password: pendingSecret.current, otp: value.trim()};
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
    const me = await fetch(SERVICE_ORIGIN + '/api/admin/auth/me');
    const mePayload = (await me.json().catch(() => ({}))) as {
      data?: {user?: {name?: string; email?: string; role?: string}; csrfToken?: string};
    };
    const user = mePayload?.data?.user;
    if (String(user?.role ?? '') !== 'SUPER_ADMIN') {
      await postJson('/api/admin/auth/logout', {});
      return fail('Connexion refusée.');
    }
    pendingSecret.current = '';
    setIdentity(String(user?.name || user?.email || 'Super Admin'));
    setPhase('welcome');
    Animated.timing(welcomeOp, {toValue: 1, duration: 500, useNativeDriver: true}).start();
    setTimeout(() => {
      setPhase('session');
      welcomeOp.setValue(0);
    }, 1500);
    setBusy(false);
  };

  const resetEntry = () => {
    pendingSecret.current = '';
    setValue('');
    setSecure(true);
    setMode('password');
    setHint({text: HINT_DEFAULT, error: false});
  };

  const unlockBiometric = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const {success} = await biometrics.simplePrompt({
        promptMessage: 'Déverrouiller Super Admin',
        cancelButtonText: 'Annuler',
      });
      if (!success) return;
      const r = await fetch(SERVICE_ORIGIN + '/api/admin/auth/me');
      const payload = r.status === 200 ? await r.json().catch(() => ({})) : null;
      const user = payload?.data?.user;
      if (String(user?.role ?? '') !== 'SUPER_ADMIN') {
        setPhase('lock');
        return;
      }
      setIdentity(String(user?.name || user?.email || 'Super Admin'));
      setPhase('welcome');
      Animated.timing(welcomeOp, {toValue: 1, duration: 500, useNativeDriver: true}).start();
      setTimeout(() => {
        setPhase('session');
        welcomeOp.setValue(0);
      }, 900);
    } catch {
      setPhase('lock');
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await postJson('/api/admin/auth/logout', {});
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
      <ImageBackground source={lockWallpaper} style={styles.wall} resizeMode="cover">
        {/* assombrissement dégradé — la photo reste lisible sous les textes blancs */}
        <LinearGradient
          style={styles.wallOverlay}
          colors={['rgba(0,0,0,0.25)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.45)']}
          locations={[0, 0.4, 1]}
        />

        {/* date + heure géante — verrou uniquement (jamais dans la console) */}
        {phase === 'lock' ? (
        <View style={[styles.clock, {top: clockTop}]}>
          <Text style={[styles.date, clockShadow]}>{dateLabel(now)}</Text>
          <Text style={[styles.time, clockShadow, {fontSize: clockSize}]}>{timeLabel(now)}</Text>
        </View>
        ) : null}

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
            <Text style={styles.name}>Super Admin</Text>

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

        {/* écran de déverrouillage biométrique — même facture que le verrou */}
        {phase === 'biometric' ? (
          <View style={[styles.bioWrap, {paddingBottom: Math.max(34, insets.bottom)}]}>
            <View style={[styles.avatar, {width: avatarSize, height: avatarSize}]}>
              <AvatarGlyph size={glyphSize} />
            </View>
            <Text style={styles.name}>{identity || 'Super Admin'}</Text>
            <Text style={styles.bioText}>
              {biometry?.type === 'FaceID'
                ? 'Déverrouillez avec Face ID.'
                : biometry?.type === 'TouchID'
                  ? 'Déverrouillez avec Touch ID.'
                  : 'Déverrouillez avec votre empreinte.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Déverrouiller avec la biométrie"
              disabled={busy}
              style={({pressed}) => [styles.bioButton, pressed && styles.pressed, busy && styles.bioButtonBusy]}
              onPress={() => void unlockBiometric()}>
              <BiometricGlyph size={44} />
            </Pressable>
            <Pressable onPress={() => setPhase('lock')} accessibilityRole="button">
              <Text style={styles.link}>Utiliser le mot de passe</Text>
            </Pressable>
          </View>
        ) : null}

        {/* voile Welcome (500 ms) puis session ouverte */}
        {phase === 'welcome' ? (
          <Animated.View style={[styles.welcome, {opacity: welcomeOp}]}>
            <Text style={styles.welcomeText}>Welcome</Text>
          </Animated.View>
        ) : null}

        {phase === 'session' ? (
          <Console identity={identity} onLogout={() => void logout()} />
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
  bioWrap: {...({} as object), position: 'absolute' as const, left: 0, right: 0, top: 0, bottom: 0, zIndex: 5, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: 'rgba(6,8,26,0.55)', gap: 4},
  bioText: {...({} as object), color: 'rgba(255,255,255,0.82)', fontSize: 14.5, fontWeight: '500' as const, marginTop: 2, marginBottom: 16, textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: {width: 0, height: 1}, textShadowRadius: 6},
  bioButton: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 14,
  },
  bioButtonBusy: {...({} as object), opacity: 0.6},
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

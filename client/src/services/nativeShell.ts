import { getSessionId } from '../utils/session';

/**
 * توحيد المنصات (05/12، حكم المالك «APK واحد»): غلاف Capacitor تقرّع — الأسطح
 * الباقية كلها بلا هذا الجسر (المتجر ويب · /admin قشرة WebView بكوكيز · EXE جسر
 * IPC · تطبيق الزبائن RN بكوده الناتيف الخاص). كل دوال هذه الوحدة كانت no-op على
 * الويب أصلاً (isNativeApp=false) — السلوك محفوظ حرفياً على كل الأسطح الباقية،
 * والتصديرات كما هي حتى لا يُمس أي مستورد (AccountPage · nativeOAuth · AyWebs).
 */
const NATIVE_TOKEN_KEY = 'zayrovi_native_session_token';

/**
 * Application native (paquet embarqué) : le jeton de session client est gardé
 * hors cookie (origins croisés Capacitor → API) et rejoué en en-tête Bearer
 * par le pont nativeApiOrigin. Le web n'écrit jamais cette clé.
 */
export function rememberNativeSessionToken(token: string | undefined | null): void {
  if (!isNativeApp() || !token) return;
  try { window.localStorage.setItem(NATIVE_TOKEN_KEY, String(token)); } catch { /* silencieux */ }
}

export function getNativeSessionToken(): string {
  if (!isNativeApp()) return '';
  try { return window.localStorage.getItem(NATIVE_TOKEN_KEY) || ''; } catch { return ''; }
}

export function clearNativeSessionToken(): void {
  if (!isNativeApp()) return;
  try { window.localStorage.removeItem(NATIVE_TOKEN_KEY); } catch { /* silencieux */ }
}

export const isNativeApp = (): boolean => false;

/**
 * §9 — navigation marchande DANS l'app (parcours proxy-shopping reconstruit) :
 * la coque ouvre une WebView native avec barre flottante « Add to Cart » ;
 * la classification et le panier restent serveurs (§11, §16). Hors coque :
 * onglet externe (comportement web historique, §2 non destructif).
 */
export async function openAyWebsNativeBrowser(_url: string): Promise<boolean> {
  void _url;
  void getSessionId();
  return false;
}

export function openMerchantPage(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * Barre système : icônes claires sur les surfaces sombres (Lens/caméra),
 * foncées sur le blanc marchand. Cosmétique → ne casse jamais l'UI.
 */
export async function setNativeStatusBarForSurface(_darkSurface: boolean): Promise<void> {
  void _darkSurface;
}

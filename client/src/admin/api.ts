import { apiJson } from '../services/apiJson';

const CSRF_KEY = 'zayrovi_admin_csrf';
export const ADMIN_SESSION_EXPIRED_EVENT = 'zayrovi:admin-session-expired';

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: Record<string, unknown>;
  /** Charge utile complète de la réponse (ex. `errors` par champ, `problems` par carte). */
  body?: Record<string, any>;
  constructor(message: string, status: number, payload?: { code?: string; details?: Record<string, unknown>; [key: string]: unknown }) {
    super(message);
    this.status = status;
    this.code = payload?.code;
    this.details = payload?.details;
    this.body = payload as Record<string, any> | undefined;
  }
}

export function setCsrfToken(token?: string | null) {
  if (token) sessionStorage.setItem(CSRF_KEY, token);
  else sessionStorage.removeItem(CSRF_KEY);
}

export async function adminApi<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const csrf = sessionStorage.getItem(CSRF_KEY);
  if (csrf && !['GET','HEAD'].includes(String(options.method || 'GET').toUpperCase())) headers.set('x-csrf-token', csrf);
  const method = String(options.method || 'GET').toUpperCase();

  /* P1 — البناية الواحدة الذكية (تنفيذ 05/12): النقل الموحد. في السطح المضمنة (EXE
     « Zayrovi Workspaces ») الطلب يمر عبر جسر IPC (__zayroviApiFetch — نفس عقد
     services/apiJson الذي يستهلكه loginWorkspaces منذ اليوم الأول): نفس المسار
     النسبي، نفس العناوين (x-csrf-token يعبر الجسر كما على الويب)، نفس الجلسة.
     على الويب الجسر غائب → fetch الأصلي حرفياً كما كان (صفر رجوع). الرفع
     FormData يبقى على fetch الخام (الجسر ينقل JSON فقط — حدث موثق لحين
     تأسيس الرفع الناتيف). */
  const bridge = (globalThis as unknown as { __zayroviApiFetch?: (input: { url: string; method: string; body?: unknown; headers?: Record<string, string> }) => Promise<{ status: number; payload: any }> }).__zayroviApiFetch;
  if (bridge && !(options.body instanceof FormData)) {
    const rawBody = options.body === undefined ? undefined : typeof options.body === 'string' ? (() => { try { return JSON.parse(options.body as string); } catch { return options.body; } })() : options.body;
    const { status, payload } = await bridge({
      url: `/api/admin${endpoint}`,
      method,
      body: rawBody,
      headers: Object.fromEntries(headers.entries()),
    });
    if (!status || status >= 400) {
      if (status === 401 && endpoint !== '/auth/login') {
        setCsrfToken(null);
        window.dispatchEvent(new Event(ADMIN_SESSION_EXPIRED_EVENT));
      }
      throw new ApiError(
        payload?.error || `Erreur HTTP ${status}`,
        status,
        payload && typeof payload === 'object' ? payload : undefined,
      );
    }
    return payload as T;
  }

  const response = await fetch(`/api/admin${endpoint}`, { ...options, headers, credentials: 'same-origin' });
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    if (response.status === 401 && endpoint !== '/auth/login') {
      setCsrfToken(null);
      window.dispatchEvent(new Event(ADMIN_SESSION_EXPIRED_EVENT));
    }
    throw new ApiError(
      payload?.error || `Erreur HTTP ${response.status}`,
      response.status,
      payload && typeof payload === 'object' ? payload : undefined,
    );
  }
  return payload as T;
}

/**
 * Connexion. Avec la double authentification active, le serveur répond 401
 * `TOTP_REQUIRED` au premier envoi : l'écran demande alors le code et rappelle
 * `login` avec `otp` (code à 6 chiffres ou code de secours `abcd-efgh`).
 */
export async function login(email: string, password: string, otp?: string) {
  const body: Record<string, string> = { email, password };
  if (otp && otp.trim()) body.otp = otp.trim();
  const result = await adminApi<any>('/auth/login', { method: 'POST', body: JSON.stringify(body) });
  setCsrfToken(result.data.csrfToken);
  return result.data.user;
}

/**
 * Connexion « Zayrovi Workspaces » (directive propriétaire 01/12) : écran de session
 * sans email — le serveur résout lui-même le compte d'exploitation (premier compte
 * ADMIN actif) grâce à la surface déclarée dans le corps. Même throttle, mêmes
 * erreurs génériques, second facteur (TOTP) inchangé.
 */
export async function loginWorkspaces(password: string, otp?: string, email?: string) {
  const body: Record<string, string> = { password, surface: 'workspaces' };
  if (otp && otp.trim()) body.otp = otp.trim();
  // Email facultatif (retour propriétaire 02/12) : rempli → le serveur
  // authentifie CE compte précis ; vide → comportement historique (premier
  // compte ADMIN actif). Aucun changement de modèle d'authentification.
  const trimmedEmail = String(email ?? '').trim().toLowerCase();
  if (trimmedEmail) body.email = trimmedEmail;
  // Transport unique (services/apiJson) : fetch natif sur le web, pont IPC du
  // processus principal dans la surface embarquée (application Windows).
  const { status, payload } = await apiJson('/api/admin/auth/login', body);
  if (status !== 200 || payload?.success !== true) {
    throw new ApiError(String(payload?.error || 'Connexion refusée.'), status, payload ?? undefined);
  }
  setCsrfToken(payload.data.csrfToken);
  return payload.data.user;
}

export async function loadIdentity() {
  const result = await adminApi<any>('/auth/me');
  setCsrfToken(result.data.csrfToken);
  return result.data.user;
}

export async function logout() {
  try {
    await adminApi('/auth/logout', { method: 'POST' });
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) throw error;
  } finally {
    setCsrfToken(null);
  }
}

export function queryString(values: Record<string, unknown>) {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  });
  return params.toString();
}

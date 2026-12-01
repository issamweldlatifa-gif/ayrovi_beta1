import { apiJson } from '../../services/apiJson';

/**
 * Couche API de la console Super Admin (directive propriétaire 01/12 —
 * « مركز الرقابة ») : transport unique (services/apiJson — pont IPC dans
 * l'application Windows, fetch natif sur le web) + suivi du jeton CSRF.
 *
 * Le serveur fait TOURNER le jeton à chaque GET /auth/me : la couche capture
 * `data.csrfToken` de toute réponse qui en porte un, exactement comme la
 * coquille admin web (api.ts). Les écritures partent donc toujours avec le
 * jeton à jour — ni plus ni moins que le contrat du serveur.
 */

export class ConsoleApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let csrfToken = '';

export function setConsoleCsrf(token: string) {
  csrfToken = String(token || '');
}

export function getConsoleCsrf() {
  return csrfToken;
}

function captureCsrf(payload: any) {
  if (payload?.data?.csrfToken) csrfToken = String(payload.data.csrfToken);
}

async function transport(path: string, options: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown } = {}) {
  return apiJson(`/api/admin${path}`, options.body, options.method ?? 'GET', csrfToken ? { 'x-csrf-token': csrfToken } : undefined);
}

/** Requête « objet » : data seul (le serveur répond { success, data }). */
export async function consoleApi<T = any>(path: string, options: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown } = {}): Promise<T> {
  const { status, payload } = await transport(path, options);
  captureCsrf(payload);
  if (status !== 200 || payload?.success !== true) {
    throw new ConsoleApiError(String(payload?.error || 'Requête refusée.'), status, payload?.code);
  }
  return payload.data as T;
}

/** Requête « liste » : lignes + total de la pagination quand le serveur la fournit. */
export async function consoleList<T = any>(path: string, options: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown } = {}): Promise<{ rows: T[]; total: number }> {
  const { status, payload } = await transport(path, options);
  captureCsrf(payload);
  if (status !== 200 || payload?.success !== true) {
    throw new ConsoleApiError(String(payload?.error || 'Requête refusée.'), status, payload?.code);
  }
  const rows = Array.isArray(payload.data) ? payload.data : Array.isArray(payload.data?.rows) ? payload.data.rows : [];
  const total = Number(payload.pagination?.total ?? rows.length);
  return { rows: rows as T[], total };
}

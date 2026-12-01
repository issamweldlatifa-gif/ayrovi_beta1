/**
 * Appels API des surfaces embarquées — SOURCE UNIQUE du transport.
 *
 * Pourquoi ce fichier existe (directive propriétaire 01/12 : « سطح مكتب لازم
 * يكون logiciels حقيقي ») : les applications Windows empaquent maintenant
 * leur interface (build local, même facture que l'APK) au lieu d'afficher la
 * page du service. Une page locale (file://) ne peut pas parler HTTP au
 * service avec les credentials du site — le navigateur y appliquerait le
 * CORS et n'enverrait pas les cookies. Le processus principal d'Electron
 * expose donc un pont IPC (`window.__zayroviApiFetch`) : net.fetch vers le
 * service live, sans CORS, jar de cookies suivi par la fenêtre elle-même.
 *
 *   • Surfaces web (/superadmin, /admin) : pont absent → fetch natif,
 *     chemins relatifs — comportement historique EXACT (aucune régression).
 *   • Surfaces embarquées (EXE) : pont présent → les mêmes composants passent
 *     par le processus principal ; le service live reste la SEULE source de
 *     données (aucune copie locale, aucun serveur nouveau).
 *
 * `headers` sert au jeton CSRF de la console (x-csrf-token) : il traverse le
 * pont IPC tel quel, comme sur le web.
 */

export type ApiJsonResult = { status: number; payload: any };

type ApiBridge = (input: { url: string; method?: string; body?: unknown; headers?: Record<string, string> }) => Promise<ApiJsonResult>;

const bridge: ApiBridge | undefined = (globalThis as unknown as { __zayroviApiFetch?: ApiBridge }).__zayroviApiFetch;

export async function apiJson(
  url: string,
  body?: unknown,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'POST',
  headers?: Record<string, string>,
): Promise<ApiJsonResult> {
  if (bridge) return bridge({ url, method, body, headers });
  const response = await fetch(url, {
    method,
    headers: { ...(headers || {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  return { status: response.status, payload };
}

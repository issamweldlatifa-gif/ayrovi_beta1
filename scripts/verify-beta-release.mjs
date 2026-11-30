#!/usr/bin/env node
/** Read-only observer of the owner-confirmed beta host. Never logs in, submits
 * commands, grants memberships or exports runtime data. A push is NOT success. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BETA_ORIGIN = 'https://ayrovi-beta1-moo8.onrender.com';
export function matchesRevision(observed, expected) {
  return typeof observed === 'string' && /^[a-f0-9]{7,40}$/i.test(observed)
    && typeof expected === 'string' && /^[a-f0-9]{40}$/i.test(expected)
    && expected.toLowerCase().startsWith(observed.toLowerCase());
}
export function systemKeys() {
  const source = fs.readFileSync(path.join(root, 'shared/independentSystems.ts'), 'utf8');
  const keys = [...source.matchAll(/\{ id: 'IS\d+', key: '([a-z-]+)'/g)].map(m => m[1]);
  if (keys.length !== 16 || new Set(keys).size !== 16) throw Error('SIXTEEN_SYSTEM_REGISTRY_REQUIRED');
  return keys;
}
export async function boundedText(response, limit = 2 * 1024 * 1024) {
  const chunks = []; let size = 0;
  for await (const chunk of response.body ?? []) {
    size += chunk.length;
    if (size > limit) throw Error('PUBLIC_PROBE_BODY_LIMIT');
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}
const request = (url, fetcher) => fetcher(url, { method: 'GET', redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(10000) });
export async function verifyEntries(origin, keys, fetcher = fetch) {
  const checks = [];
  // Sequential/bounded GETs; do not turn an observation into a load test.
  for (const key of keys) {
    for (const suffix of ['/login', '']) {
      const response = await request(origin + '/' + key + suffix, fetcher);
      const html = await boundedText(response), csp = response.headers.get('content-security-policy') ?? '';
      const ok = response.status === 200 && html.includes('data-system="' + key + '"')
        && html.includes('id="login-form"') && csp.includes("default-src 'none'")
        && /script-src 'nonce-[^']+'/.test(csp) && csp.includes("frame-ancestors 'none'")
        && (response.headers.get('cache-control') ?? '').includes('no-store');
      checks.push({ path: '/' + key + suffix, status: response.status, protectedSystemDocument: ok });
      if (!ok) return { success: false, reason: 'SYSTEM_ENTRY_NOT_SERVED_OR_UNSAFE_HEADERS', checks };
    }
    const response = await request(origin + '/api/systems/' + key + '/auth/me', fetcher);
    const body = await boundedText(response, 65536); let code;
    try { code = JSON.parse(body).code; } catch { code = null; }
    const denied = response.status === 401 && code === 'SYSTEM_SESSION_REQUIRED'
      && (response.headers.get('cache-control') ?? '').includes('no-store')
      && !response.headers.has('set-cookie');
    checks.push({ path: '/api/systems/' + key + '/auth/me', status: response.status, unauthenticatedDeniedWithoutSessionIssuance: denied });
    if (!denied) return { success: false, reason: 'SYSTEM_AUTH_BOUNDARY_NOT_VERIFIED', checks };
  }
  return { success: true, checks };
}
const annotation = (kind, text) => console.log('::' + kind + '::' + String(text).replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A'));
export async function observe({ expected, branch, attempts = 24, intervalMs = 10000, fetcher = fetch, wait = ms => new Promise(r => setTimeout(r, ms)), origin = BETA_ORIGIN }) {
  if (!/^[a-f0-9]{40}$/i.test(expected ?? '')) throw Error('EXACT_DEPLOYMENT_COMMIT_REQUIRED');
  const report = { target: origin, expectedCommit: expected, expectedBranch: branch, success: false, readOnly: true,
    credentialsUsed: false, actualAccountAccessTested: false, deploymentTriggeredByThisObserver: false, observations: [] };
  for (let i = 0; i < attempts; i++) {
    try {
      const response = await request(origin + '/api/ready', fetcher);
      const body = await boundedText(response, 65536); let ready;
      try { ready = JSON.parse(body); } catch { ready = {}; }
      const commit = /^[a-f0-9]{7,40}$/i.test(ready.commit ?? '') ? ready.commit : 'unknown';
      const servedBranch = typeof ready.branch === 'string' && /^[\w/.-]{1,160}$/.test(ready.branch) ? ready.branch : 'unknown';
      report.observations.push({ attempt: i + 1, http: response.status, commit, branch: servedBranch });
      if (i === 0) annotation('notice', 'Observed beta: commit=' + commit + ', branch=' + servedBranch + ', requested=' + expected);
      if (response.status === 200 && matchesRevision(commit, expected)) {
        const entries = await verifyEntries(origin, systemKeys(), fetcher);
        Object.assign(report, entries);
        if (entries.success) annotation('notice', 'BETA_RELEASE_VERIFIED commit=' + commit + '; all 16 login/workspace documents and all 16 unauthenticated API denials verified. No memberships granted.');
        else annotation('error', 'Exact commit is served, but ' + entries.reason + '. Check ZAYROVI_INDEPENDENT_SYSTEMS=on on the existing service.');
        return report;
      }
    } catch {
      // Never print arbitrary network exception text, response bodies or URLs.
      report.observations.push({ attempt: i + 1, error: 'PUBLIC_READINESS_OR_SYSTEM_REQUEST_FAILED' });
    }
    if (i + 1 < attempts) await wait(intervalMs);
  }
  report.reason = 'EXPECTED_COMMIT_NOT_OBSERVED';
  const last = [...report.observations].reverse().find(o => o.commit);
  annotation('error', 'BETA_RELEASE_NOT_VERIFIED: requested commit did not appear. Last observed commit=' + (last?.commit ?? 'unknown') + ', branch=' + (last?.branch ?? 'unknown') + '. Check the existing service linked branch/auto-deploy or configure its beta deploy hook securely.');
  return report;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const report = await observe({ expected: process.env.GITHUB_SHA, branch: process.env.GITHUB_REF_NAME });
  const output = path.join(root, 'build-out/beta-release-observation.json');
  fs.mkdirSync(path.dirname(output), { recursive: true }); fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  if (!report.success) process.exitCode = 1;
}

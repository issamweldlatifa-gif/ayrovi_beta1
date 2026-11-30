import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { BETA_ORIGIN, matchesRevision, systemKeys, boundedText, verifyEntries, observe } from '../verify-beta-release.mjs';

const sha = 'a'.repeat(40), branch = 'arena/073fce74-ayrovi-beta1';
const headers = { 'cache-control': 'private, no-store', 'content-security-policy': "default-src 'none'; script-src 'nonce-synthetic'; frame-ancestors 'none'" };
function pages(url) {
  const path = new URL(url).pathname;
  if (path.endsWith('/auth/me')) return new Response(JSON.stringify({ code: 'SYSTEM_SESSION_REQUIRED' }), { status: 401, headers });
  const key = path.split('/')[1];
  return new Response('<body data-system="' + key + '"><form id="login-form"></form></body>', { status: 200, headers });
}
test('only real matching bounded commit identities verify a release', () => {
  for (const value of [sha, sha.slice(0, 12), sha.slice(0, 7), sha.toUpperCase()]) assert.equal(matchesRevision(value, sha), true);
  for (const value of ['unknown', 'local', '', 'a'.repeat(6), 'a'.repeat(41), 'b'.repeat(12), null]) assert.equal(matchesRevision(value, sha), false);
  assert.equal(matchesRevision('a'.repeat(7), 'a'.repeat(12)), false);
});
test('registry is sixteen real system keys; the target is the owner-confirmed host', () => {
  assert.equal(systemKeys().length, 16); assert.equal(new Set(systemKeys()).size, 16);
  assert.ok(systemKeys().includes('admin')); assert.equal(BETA_ORIGIN, 'https://ayrovi-beta1-moo8.onrender.com');
});
test('public probe bodies have a strict byte bound', async () => {
  assert.equal(await boundedText(new Response('hello'), 5), 'hello');
  await assert.rejects(boundedText(new Response('too many bytes'), 3), /PUBLIC_PROBE_BODY_LIMIT/);
});
test('verifies login/workspace plus unauthenticated denial without login or cookies', async () => {
  const calls = [];
  const result = await verifyEntries(BETA_ORIGIN, ['admin', 'crm'], async (url, options) => {
    calls.push(url); assert.equal(options.method, 'GET'); assert.equal(options.credentials, 'omit'); assert.equal(options.redirect, 'error'); return pages(url);
  });
  assert.equal(result.success, true); assert.equal(calls.length, 6);
});
test('a legacy SPA returning 200 is not a verified system entry', async () => {
  const result = await verifyEntries(BETA_ORIGIN, ['admin'], async () => new Response('<html>old SPA</html>', { headers }));
  assert.equal(result.success, false); assert.equal(result.reason, 'SYSTEM_ENTRY_NOT_SERVED_OR_UNSAFE_HEADERS');
});
test('missing CSP cannot pass as a published new interface', async () => {
  const result = await verifyEntries(BETA_ORIGIN, ['admin'], async () => new Response('<body data-system="admin"><form id="login-form"></form></body>'));
  assert.equal(result.success, false);
});
test('an auth endpoint issuing a cookie or returning success without a session fails', async () => {
  for (const status of [200, 401]) {
    const result = await verifyEntries(BETA_ORIGIN, ['admin'], async url => String(url).endsWith('/auth/me')
      ? new Response(JSON.stringify({ code: 'SYSTEM_SESSION_REQUIRED' }), { status, headers: { ...headers, 'set-cookie': 'synthetic=value' } }) : pages(url));
    assert.equal(result.success, false); assert.equal(result.reason, 'SYSTEM_AUTH_BOUNDARY_NOT_VERIFIED');
  }
});
test('an old live revision is never reported deployed and does not trigger system probes', async () => {
  let calls = 0;
  const result = await observe({ expected: sha, branch, attempts: 2, intervalMs: 0, wait: async () => {}, fetcher: async url => {
    calls++; assert.ok(String(url).endsWith('/api/ready')); return Response.json({ commit: 'b'.repeat(12), branch: 'old-branch' });
  }});
  assert.equal(result.success, false); assert.equal(result.reason, 'EXPECTED_COMMIT_NOT_OBSERVED'); assert.equal(calls, 2);
});
test('waits for the exact new revision, then verifies all sixteen systems', async () => {
  let readiness = 0, waits = 0;
  const result = await observe({ expected: sha, branch, attempts: 2, intervalMs: 0, wait: async () => { waits++; }, fetcher: async url => {
    if (String(url).endsWith('/api/ready')) return Response.json({ commit: ++readiness === 1 ? 'b'.repeat(12) : sha.slice(0, 12), branch });
    return pages(url);
  }});
  assert.equal(result.success, true); assert.equal(waits, 1); assert.equal(result.checks.length, 48);
  assert.equal(result.actualAccountAccessTested, false); assert.equal(result.deploymentTriggeredByThisObserver, false);
});
test('deploy hook validation is exact-host, signed-path and exact-ref, with no actual request', () => {
  const result = spawnSync('python', ['-c', `
import importlib.util
from urllib.parse import urlsplit, parse_qs
spec=importlib.util.spec_from_file_location('hook','scripts/architecture/request_beta_deploy.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
commit='a'*40
url=m.validated_hook_url('https://api.render.com/deploy/srv-synthetic?key=synthetic-not-a-real-key&ref=old',commit)
assert parse_qs(urlsplit(url).query)['ref']==[commit]
for value in ['http://api.render.com/deploy/srv-synthetic?key=x','https://other.invalid/deploy/srv-synthetic?key=x','https://api.render.com/v1/services/srv-synthetic?key=x','https://api.render.com/deploy/srv-synthetic']:
 try: m.validated_hook_url(value,commit)
 except ValueError: pass
 else: raise AssertionError('unsafe hook accepted')
print('Synthetic hook validation PASS; no network request')
`], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});
test('rollout config selects only this branch and the flag, preserving current service/storage', () => {
  const yaml = fs.readFileSync(new URL('../../render.yaml', import.meta.url), 'utf8');
  assert.match(yaml, /branch: arena\/073fce74-ayrovi-beta1/);
  assert.match(yaml, /key: ZAYROVI_INDEPENDENT_SYSTEMS\s+value: 'on'/);
  assert.match(yaml, /plan: starter/); assert.match(yaml, /sizeGB: 1/);
  assert.match(yaml, /mountPath: \/opt\/render\/project\/src\/data/);
  assert.match(yaml, /value: \/opt\/render\/project\/src\/data\/qatafo.sqlite/);
});

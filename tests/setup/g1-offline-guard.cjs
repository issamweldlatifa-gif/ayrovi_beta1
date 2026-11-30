/* G1 test-only preload. Never imported by the application or deployment.
   Parent runner starts with an allowlisted environment. Only loopback sockets
   for Supertest/Vitest are permitted; external DNS/TCP/fetch fail closed. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const dns = require('node:dns');
const { syncBuiltinESMExports } = require('node:module');
const root = path.resolve(process.env.G1_ISOLATED_ROOT || '/missing-g1-root');
if (process.env.NODE_ENV !== 'test' || process.cwd() !== root || !fs.existsSync(path.join(root, '.g1-isolated-worktree.json')) || fs.existsSync(path.join(root, '.git')) || fs.existsSync(path.join(root, '.env'))) {
  throw new Error('G1_ISOLATED_WORKTREE_REQUIRED');
}
const loopback = host => ['localhost', '127.0.0.1', '::1', '[::1]', '::ffff:127.0.0.1'].includes(String(host || 'localhost').toLowerCase());
const deny = kind => { throw new Error(`G1_EXTERNAL_NETWORK_BLOCKED:${kind}`); };
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const options = net._normalizeArgs(args)[0];
  if (options.path) {
    const resolved = path.resolve(String(options.path));
    if (!(resolved.startsWith(root + path.sep) || resolved.startsWith(require('node:os').tmpdir() + path.sep))) deny('unix-path');
  } else if (!loopback(options.host)) deny('tcp');
  return connect.apply(this, args);
};
// Resolve the explicit wildcard bind address for synthetic HTTPS listeners only.
// Outbound Socket.connect still allows LOOPBACK ONLY, not 0.0.0.0.
for (const name of ['lookup', 'resolve', 'resolve4', 'resolve6', 'resolveAny', 'resolveCname', 'resolveMx', 'resolveNaptr', 'resolveNs', 'resolvePtr', 'resolveSoa', 'resolveSrv', 'resolveTxt', 'reverse']) {
  if (typeof dns[name] !== 'function') continue;
  const original = dns[name];
  dns[name] = function (host, ...rest) { if (!loopback(host) && host !== '0.0.0.0') deny('dns'); return original.call(this, host, ...rest); };
  if (typeof dns.promises[name] === 'function') {
    const originalPromise = dns.promises[name];
    dns.promises[name] = async function (host, ...rest) { if (!loopback(host) && host !== '0.0.0.0') deny('dns-promise'); return originalPromise.call(this, host, ...rest); };
  }
}
if (globalThis.fetch) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async function (input, init) {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
    if (!['http:', 'https:'].includes(url.protocol) || !loopback(url.hostname)) deny('fetch');
    return originalFetch(input, init);
  };
}
syncBuiltinESMExports();

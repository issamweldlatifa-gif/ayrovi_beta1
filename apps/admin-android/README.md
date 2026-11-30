# ZAYROVI Admin — separate Android application source

**Status: actual owner-testing APK built successfully in [GitHub run 46353965725](https://github.com/issamweldlatifa-gif/ayrovi_beta1/actions/runs/46353965725), from commit `61c93dd054e4a40058bc78dc1a4a527e4d65aef8`. Assemble, lint, distinct testing-package check, debug-signature verification and checksum generation all passed. The APK ZIP is available as `ZAYROVI-Admin-owner-testing-debug` for seven days after upload. No production signature, installation or physical-device test is claimed; server deployment is separate.** This is not the customer application and not the offline design prototype.

## Technical choice / boundaries

This batch implements a small Android-native **hybrid container for the real HTTPS Admin/system workspaces**. The shared server interface is the source of business interaction; it is not duplicated into a fabricated native dashboard. This is an explicit technical choice for the new Admin app, not a change to the existing customer's embedded/Expo/Capacitor architecture or permission governance. No customer Android/mobile files, credentials, sessions or package identifiers are changed.

Why: it reuses the already implemented system authentication, HttpOnly cookies, MFA checks, CSRF/origin enforcement, revisioned commands, audit and receipts **without introducing a native bearer-token/SSO broker or a second identity store**. It depends on network and on those real interfaces being deployed/operational; it cannot make incomplete system ports complete. A future native task implementation must preserve the same contracts and have its own device/accessibility review.

The app uses its own private WebView cookie container. Admin's existing account/password remain unchanged; every system still needs explicit membership and its own path-scoped session. Native installation and navigating an Admin link do not mint a destination session or grant authority. Logout inside a system uses the real server command for that system; it is not represented as global sign-out. No password, session token or cookie is copied into JavaScript, logs, preferences, code or chat.

## Implemented source

- Distinct package `app.zayrovi.admin`; owner-testing debug package `app.zayrovi.admin.testing`. It does not replace the customer APK.
- Explicit build-time HTTPS origin with no default/guessed host. Sixteen path keys are compiled from the existing shared system registry. Initial page `/admin`; `/system-key` and `/system-key/login` navigation. Real Admin launchpad supplies the sixteen destinations.
- Existing server-side account/password/MFA, memberships, action/resource permissions, CSRF and revocation are retained. No bootstrap or password reset.
- TLS errors cancelled, cleartext and mixed content prohibited, no `addJavascriptInterface`, file/content access disabled, no third-party cookies, no remote multiwindow/popups, no offline mutation queue or automatic command retry. Main-document interception also checks the exact allowed system path (not merely the host); `data:` is permitted only as a subresource for the unchanged official logo, not a top-level document. Safe Browsing is explicitly enabled. Native form resubmission is refused instead of replaying a POST through Back/reload. HTTP/TLS/network failures retain an error status rather than being overwritten by document-finished feedback. These are source-level protections awaiting native/device verification; server authorization remains mandatory. Executable content remains governed by server CSP nonces.
- Native navigation chrome with explicit home/reload confirmation, safe-area/IME insets, system Back, private screenshot protection, cache disabled/cleared and app backup disabled. Real behavior still needs emulator/device execution.
- Legacy complex Web tasks use an explicit trusted-origin browser handoff with a separate browser session. No credential/cookie transfer. Untrusted origins/navigation and arbitrary downloads are blocked.
- Launcher icons are byte-identical copies of the existing official customer launcher artwork, not a new Admin logo. App label/package distinguish the tools. Primary color comes from the approved dossier token source.

## Build, not release

Requires JDK 17+, Android SDK platform 36 and build-tools 36.0.0, Gradle 8.11.1 / existing wrapper, network access to Android build repositories, and a **verified existing beta1 origin**. No purchase, new host or domain is needed.

```sh
# Public verified origin only. Do not supply passwords/tokens as build variables.
export ZAYROVI_ADMIN_ORIGIN='https://YOUR-VERIFIED-EXISTING-HOST'
python scripts/architecture/check_admin_android_source.py # Source/XML only, not compilation.
node scripts/admin-apk-preflight.mjs
apps/admin-android/gradlew :app:assembleDebug :app:lintDebug
```

The example is a placeholder, not a usable deployment URL. `.github/workflows/admin-owner-testing-apk.yml` builds/lints/verifies the testing package and debug signature and uploads an APK/checksum on relevant pushes to **this session branch only**, with a manual trigger retained. This was explicitly authorized after the earlier manual-only preparation. The push build uses `https://ayrovi-beta1-moo8.onrender.com`, the existing repo host explicitly confirmed by the owner. It embeds no account/password/token and has no production secrets, publish/deploy step or write permissions. Host confirmation is not evidence that the new server interfaces are already deployed or enabled; the default-off feature/release gates remain. Consult the GitHub run and `docs/implementation/releases/2026-11-29-admin-github-build-01/` for actual results, not this workflow declaration. Release keystore/signing/distribution are not fabricated. Debug build is owner testing only, and not production acceptance.

## Blocking acceptance / remaining work

1. **Completed on GitHub:** native compilation/lint/package/debug-signature/checksum passed in run 46353965725. The first runs failed an API-27-only theme attribute in the API-26 base resource; it was moved to `values-v27`, retaining API 26 support without suppressing lint. The local source/XML check now has twelve assertions. Source-only reports still intentionally do not claim native execution; the GitHub run is the actual build evidence.
2. Verify existing host/build/config and independent-system feature state; do not point the app at a guessed host or turn on incomplete operations to make a screenshot.
3. Real owner sign-in with the unchanged Admin password/MFA; own identity and explicit system membership tests. Never grant every account all permissions.
4. Physical Android tests: startup, system Back, RTL, 200% text, keyboard/insets, TLS failure, origin/navigation rejection, network loss, session expiry/revocation, request uncertainty/reconciliation, app background/restore, clipboard/keyboard and private-cache behavior.
5. Per-screen implementation/integration remains incomplete across the full dossier. Native task-specific home/inbox/notifications/approvals/manual receiving are not claimed complete by embedding existing Web forms. No push provider, camera permission, stock posting or financial action is invented.
6. **Updated owner scope:** this is an experimental beta with no real orders/transactions, per owner. Prior owner operational acceptance is waived as a pre-delivery gate and full production snapshot/restore certification is deferred, not passed. Preserve existing experimental content/settings and authorization. See `docs/implementation/releases/2026-11-29-admin-github-build-01/OWNER-BETA-SCOPE.md` and `current-beta-gates.json`; do not reimpose the superseded production process assumptions on this beta. Actual absent functionality, runtime compatibility and device behavior remain engineering work.

Use `docs/implementation/releases/2026-11-29-experience-implementation-01/` for actual web/API tests and the complete mission ledger. Native-source/static inspection is not a replacement for an actual APK build/device test.

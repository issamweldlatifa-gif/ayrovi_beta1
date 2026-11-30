#!/usr/bin/env python3
"""Bounded, dependency-free Admin Android SOURCE inspection. Not compilation,
WebView execution, penetration testing or device/owner acceptance. No network,
credentials or runtime DB. Prints exact hashes so this evidence cannot silently
certify a different native source revision.
"""
import hashlib
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / 'apps/admin-android'
ANDROID = '{http://schemas.android.com/apk/res/android}'


def audit():
    checks = []

    def check(name, passed):
        checks.append(dict(name=name, status='PASS_SOURCE_ONLY' if passed else 'FAIL'))

    manifest = ET.parse(APP / 'app/src/main/AndroidManifest.xml').getroot()
    application = manifest.find('application')
    java = (APP / 'app/src/main/java/app/zayrovi/admin/AdminActivity.java').read_text()
    gradle = (APP / 'app/build.gradle').read_text()
    check('Only Internet permission declared', [p.get(ANDROID + 'name') for p in manifest.findall('uses-permission')] == ['android.permission.INTERNET'])
    check('Cleartext and backups disabled', all(application.get(ANDROID + n) == 'false' for n in ('allowBackup', 'fullBackupContent', 'usesCleartextTraffic')))
    activities = application.findall('activity')
    check('Only dedicated launcher activity exported; no deep-link filter', len(activities) == 1 and activities[0].get(ANDROID + 'name') == '.AdminActivity' and len(manifest.findall('.//intent-filter')) == 1 and not manifest.findall('.//data'))
    check('TLS cancels and no native JavaScript bridge declared', 'handler.cancel()' in java and 'handler.proceed(' not in java and 'addJavascriptInterface(' not in java)
    check('WebView debugging, file/content access, mixed content and third-party cookies disabled', all(value in java for value in ('setWebContentsDebuggingEnabled(false)', 'setAllowFileAccess(false)', 'setAllowContentAccess(false)', 'MIXED_CONTENT_NEVER_ALLOW', 'setAcceptThirdPartyCookies(web, false)')))
    check('Main documents use system-path policy; no arbitrary origin-only document allowance', 'if (request.isForMainFrame()) return allowedPage(uri) ? null : blocked();' in java and 'private boolean allowedPage(Uri uri)' in java and 'if (!trustedOrigin(uri)) return false;' in java)
    check('Native form resubmission is refused rather than replayed', 'onFormResubmission(' in java and 'dontResend.sendToTarget();' in java and 'resend.sendToTarget();' not in java)
    check('HTTP/TLS error cannot be overwritten as successful document finish', 'onReceivedHttpError(' in java and 'if (!documentFailed && allowedPage(Uri.parse(url)))' in java)
    check('Distinct Admin and testing packages; WebView debug remains disabled', "applicationId 'app.zayrovi.admin'" in gradle and "applicationIdSuffix '.testing'" in gradle and 'debuggable false' in gradle)
    base_styles = ET.parse(APP / 'app/src/main/res/values/styles.xml').getroot()
    api27_styles = ET.parse(APP / 'app/src/main/res/values-v27/styles.xml').getroot()
    check('API 27 light-navigation attribute isolated from API 26 base theme',
          not base_styles.findall(".//item[@name='android:windowLightNavigationBar']")
          and bool(api27_styles.findall(".//style[@name='AdminTheme']/item[@name='android:windowLightNavigationBar']"))
          and "minSdk 26" in gradle)
    keys = re.findall(r"key:\s*'([a-z-]+)'", (ROOT / 'shared/independentSystems.ts').read_text())
    check('Registry still has exactly sixteen unique system keys', len(keys) == len(set(keys)) == 16)
    icons = []
    for copied in sorted((APP / 'app/src/main/res').glob('mipmap-*/ic_launcher.png')):
        original = ROOT / 'android/app/src/main/res' / copied.parent.name / copied.name
        icons.append(dict(path=str(copied.relative_to(ROOT)), source=str(original.relative_to(ROOT)), identical=copied.read_bytes() == original.read_bytes()))
    check('Official launcher artwork copied byte-identically', bool(icons) and all(icon['identical'] for icon in icons))
    # Parse all native XML to catch malformed resources, without claiming aapt lint.
    for xml in sorted((APP / 'app/src/main').rglob('*.xml')):
        ET.parse(xml)
    inputs = [p for p in APP.rglob('*') if p.is_file() and not {'build', '.gradle', '.idea'}.intersection(p.relative_to(APP).parts)]
    inputs += [Path(__file__).resolve(), ROOT / 'shared/independentSystems.ts', ROOT / 'docs/design/zayrovi-experience-dossier/content/design-tokens.json']
    return dict(scope='SOURCE_TEXT_AND_XML_INSPECTION_ONLY_NOT_NATIVE_EXECUTION', nativeCompilationExecuted=False, apkProduced=False, deviceAcceptance=False, hostVerified=False, checks=checks, officialArtwork=icons, inputSha256={str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(inputs)})


if __name__ == '__main__':
    report = audit()
    print(json.dumps(report, indent=2))
    sys.exit(0 if all(c['status'] == 'PASS_SOURCE_ONLY' for c in report['checks']) else 1)

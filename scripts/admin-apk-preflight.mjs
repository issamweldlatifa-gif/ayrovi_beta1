#!/usr/bin/env node
/** Local build prerequisites only. Never connects to a host or reads credentials.
 * A successful preflight is NOT runtime/owner/security acceptance.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const checks=[];
const check=(name,passed,detail)=>checks.push({name,status:passed?'PASS':'BLOCKED',detail});
let origin=null;try{const u=new URL(process.env.ZAYROVI_ADMIN_ORIGIN||'');if(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/'&&(!u.port||u.port==='443'))origin=u.origin;}catch{}
check('Explicit HTTPS Admin origin',!!origin,'Public origin only; no guessed host or embedded credentials. Live origin/build parity must be verified separately.');
const java=spawnSync('java',['-version'],{encoding:'utf8'});const version=(java.stderr||java.stdout||'').match(/version "(\d+)/)?.[1];
check('JDK 17 or newer',java.status===0&&Number(version)>=17,version?'Java '+version:'Java not available');
const sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT||'';
check('Android platform 36',!!sdk&&fs.existsSync(path.join(sdk,'platforms/android-36/android.jar')),'Uses explicit ANDROID_HOME / ANDROID_SDK_ROOT; does not install or modify SDKs.');
check('Android build tools 36',!!sdk&&fs.existsSync(path.join(sdk,'build-tools/36.0.0/aapt2')),'Android SDK build-tools;36.0.0 required for the prepared build job.');
check('Existing repository Gradle wrapper',fs.existsSync(path.join(root,'android/gradle/wrapper/gradle-wrapper.jar')),'Reuses existing wrapper; no customer Android source changes.');
const report={kind:'ADMIN_APK_BUILD_PREREQUISITES_ONLY',nativeBuildExecuted:false,apkProduced:false,liveHostVerified:false,productionAcceptance:false,origin,checks,blocked:checks.filter(c=>c.status!=='PASS').length};
console.log(JSON.stringify(report,null,2));if(report.blocked)process.exitCode=1;

// En premier : les clés de stockage à l'ancien nom passent sous `zayrovi…` avant toute lecture.
import './services/formerBrandStorage';
import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './styles/journey.css';
import { installNativeApiOrigin } from './services/nativeApiOrigin';
import { NavigationHistoryProvider } from './navigation/NavigationHistory';
import { CustomerIdentity } from './design/editorial/CustomerIdentity';
import { LocaleProvider } from './i18n/LocaleContext';
import { RouteMeta } from './navigation/RouteMeta';
import { BOOT_MARK_TRANSFORM, BRAND_MARK } from './design/brandSymbol';

// التطبيق الأصلي: سطر واحد يوحّد المسار — كل طلب نسبي يوجّه إلى أصل الـ API.
// على الويب: no-op مطلق (same-origin).
installNativeApiOrigin();

const isRecoveryPath = window.location.pathname === '/reset-password';
const PasswordRecovery = lazy(() => import('./components/CustomerPasswordRecovery').then(module => ({ default: module.CustomerPasswordRecovery })));
const isAdminPath = window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/');
const isSuperAdminPath = window.location.pathname === '/superadmin' || window.location.pathname.startsWith('/superadmin/');
const isConsolePath = window.location.pathname === '/console' || window.location.pathname.startsWith('/console/');
const PublicApp = lazy(() => import('./App').then((module) => ({ default: module.App })));
const AdminApp = lazy(() => import('./admin/AdminApp').then((module) => ({ default: module.AdminApp })));

/* P0 — الهدم الرسمي (05/12، أمر المالك «سكر p0»): برنامج /superadmin القديم مات —
   غرفة التحكم تُستضاف داخل الشل الذكي الموحد على /admin (فرع superadmin المشروط
   بالدور). الباب محروس لا مقفل: أي رابط قديم إلى /superadmin يحوّل إلى القسم
   المحروس (SUPER_ADMIN يرى الغرفة، أي دور آخر يرى بوابة الصلاحية الصادقة) —
   نفس عقد isKnownPagePath('/superadmin') في publicSeo يبقى صادقاً. */
if (isSuperAdminPath) {
  window.location.replace('/admin?section=superadmin');
}
/* P0 — حرق /console الرسمي (05/12، أمر المالك «احرقو»): كونسول الحوكمة الفرنسي
   المزدوج مات — حوكمتها داخل الشل الموحد (غرفة التحكم + control + erp-*). الباب
   محروس: أي رابط قديم يحوّل إلى الشل نفسه الذي يقرر ماذا يرسم دورك. */
if (isConsolePath) {
  window.location.replace('/admin');
}

/**
 * Écran de chargement ZAYROVI — même dessin que le chargeur statique de index.html :
 * le symbole « Za. » (v9 : cercle jaune, z évidé) au centre d'un anneau clair, un arc plus foncé tourne pendant que les modules
 * se chargent. React remplace le contenu statique de #root au premier rendu ; ce
 * fallback prend le relais sans page blanche ni saut visuel (les styles vivent dans
 * index.html — couleurs comprises —, le tracé du symbole dans `design/brandSymbol`).
 */
const loading = (
  <div className="ay-boot" role="status" aria-live="polite" aria-label="ZAYROVI">
    <svg className="ay-boot-svg" viewBox="0 0 136 136" aria-hidden="true" focusable="false" data-brand="zayrovi-loader">
      <circle className="ay-boot-track" cx="68" cy="68" r="65" />
      <path className="ay-boot-arc" d="M 68 3 A 65 65 0 0 1 129.08 45.77" />
      <path className="ay-boot-symbol" transform={BOOT_MARK_TRANSFORM} d={BRAND_MARK.d} />
    </svg>
  </div>
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LocaleProvider>
      <NavigationHistoryProvider>
        <RouteMeta />
        <Suspense fallback={loading}>
          {isAdminPath ? <AdminApp /> : isSuperAdminPath || isConsolePath ? loading : <CustomerIdentity>{isRecoveryPath ? <PasswordRecovery reset /> : <PublicApp />}</CustomerIdentity>}
        </Suspense>
      </NavigationHistoryProvider>
    </LocaleProvider>
  </React.StrictMode>
);

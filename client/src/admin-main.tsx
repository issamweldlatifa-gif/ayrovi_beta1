import './services/formerBrandStorage';
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './styles/journey.css';
// ZADM-UIX Phase 6 (Design Freeze v1.0, ratifié 30/11) : les tokens Management sont
// chargés ADDITIVEMENT — aucune règle existante n'est remplacée (A-5).
import './design/management-tokens.css';
import { AdminApp } from './admin/AdminApp';
import { LocaleProvider } from './i18n/LocaleContext';
import { NavigationHistoryProvider } from './navigation/NavigationHistory';

// P0/P1 — البناية الواحدة الذكية (05/12): /console تقرّعت بأمر المالك («احرقو») —
// الحوكمة تعيش داخل الشل الموحد (غرفة التحكم لSUPER_ADMIN، أقسام control/erp للباقي).
// admin.html يخدم الآن البرنامج الموحد حصراً؛ الجلد 'mg' ثابت على الجذر (scoping
// admin-v5-skin.css). /console نفسها تحوّل محروس من main.tsx إلى /admin.
document.documentElement.dataset.consoleSkin = 'mg';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><LocaleProvider><NavigationHistoryProvider><AdminApp /></NavigationHistoryProvider></LocaleProvider></React.StrictMode>,
);

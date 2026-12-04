import { createRoot } from 'react-dom/client';
import { FONT_STACK } from '../../../shared/brand.generated';
import { AdminApp } from './AdminApp';
import { SurfaceCrashGuard } from '../services/surfaceCrashGuard';

/**
 * P1 — البناية الواحدة الذكية (اعتماد المالك «موافق» على mockup 71-p1 — 04/12):
 * سطح العمل المضمنة (EXE « Zayrovi Workspaces ») تخدم **نفس البرنامج الحي** —
 * AdminApp كما على الويب: القفل المشترك (loginWorkspaces — إيميل اختياري + 2FA،
 * دور ADMIN) → الجلسة (BackOfficeSession) → الشل v6 المعتمد. لا واجهة ثانية
 * ولا بيانات وهمية — كل البيانات من الخدمة الحية عبر جسر IPC
 * (__zayroviApiFetch → apiJson)، وadminApi نفسها أصبحت تعبر الجسر (النقل
 * الموحد) فتعمل الشاشات المدمجة كلها داخل EXE كما على الويب.
 *
 * عقد المصادقة لم يُمس: نفس endpoint الدخول الرسمي، نفس throttle وsame
 * أخطاء، نفس 2FA — الفرق الوحيد عن الويب هو طبقة النقل. العملية المعتمدة:
 * تحقق المالك من هذه السطح (لقطة EXE/APK) ثم تقاعد workspaces-surface-v5
 * (757 سطراً + css) في commit منفصل قابل للرجوع.
 */
document.documentElement.style.setProperty('--font-primary', FONT_STACK);

const container = document.getElementById('root');
if (!container) throw new Error('surface: root missing');
createRoot(container).render(<SurfaceCrashGuard><AdminApp /></SurfaceCrashGuard>);

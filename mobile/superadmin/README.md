# Super Admin — تطبيق Android (React Native أصيل)

تطبيق الجوال الرسمي لحساب المالك — **شاشة قفل + مركز الرقابة**، بنفس بنيويّ الويب واللوجيسيال Windows.

## ما هو

- **الحزمة**: `com.zayrovi.superadmin` · الاسم الظاهر «Super Admin» · RN 0.88 / Hermes
- **شاشة القفل**: صورة الجبال (العمودية 9:16)، ساعة بالثانية، إدخال واحد للكلمة السرية، اهتزاز عند الفشل، Shut Down/Restart حقيقيان — بلا شريط محاكاة للإشارة/البطارية (الهاتف يعرض حقيقته)
- **مركز الرقابة** (بعد الدخول): خمسة تابات أسفل الشاشة — État · Activité · Comptes · Perf · Sécurité — نفس مناصب الويب/EXE بالحرف، هوية بنفسجية `#4B25DB`
- **الدخول**: `POST /api/admin/auth/login` **بلا إيميل** → السيرفر يحل على حساب المالك `SUPER_ADMIN`؛ 2FA على نفس الإدخال
- **الحسابات**: أي حساب غير `SUPER_ADMIN` يُرفض هنا (هذا قفل المالك — حسابات التشغيل لها تطبيق «Zayrovi Workspaces» المنفصل)

## البناء والتسليم

- **البناء الرسمي**: GitHub Actions — `.github/workflows/superadmin-mobile-apk.yml` → artifact `ZAYROVI-SuperAdmin-apk` (تثبيت مباشر فوق القديم)
- محلياً (للتطوير): `npm install` ثم `npx react-native run-android` (Metro) — والفحص: `npx tsc -p . --noEmit && npx jest`
- **الخدمة الحية**: `src/config.ts` → `SERVICE_ORIGIN` (Render) — بلا سيرفر وسيط

## المرجع

الوثيقة المرجعية الكاملة (المناصب، المصادر، الأمان، Runbook، النواقص):
`docs/SUPER_ADMIN_CONTROL_CENTER_AR.md` — في جذر المستودع.

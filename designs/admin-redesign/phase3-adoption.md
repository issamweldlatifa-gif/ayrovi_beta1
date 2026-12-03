# Phase 3 — قرار الاعتماد الرسمي (Adoption Record)
التاريخ: 03/12/2026 · قرارات المالك: **«انا اعتمدها موافق»** ثم **«Shell قديم يحذف ويعوض كله بل جديد»**.

## القرار النهائي: الاستبدال الكامل
1. **القالب الأم** (09-master-workspace — 14 بلاطة) — معتمد.
2. **مساحة العمل v6** (V6Workspace + محرك الشاشة العام ZcV6ResourceScreen) — معتمدة وصارت **الشل الوحيد** لـ`/admin`: زر التبديل والراية القديمة حُذفا من الكود.
3. **الشل القديم حُذف**: `BackOfficeShell.tsx` (الإطار: rail, worktabs, density/theme, screenbar) + `BackOfficeSearch` + `WorkTabStrip` + `shortcuts` + `TeamConnections` — أمسحت من الكود.
4. **المنطق محفوظ حرفياً** (الخط الأحمر): نواة الجلسة انتقلت كما هي إلى `BackOfficeSession.tsx` (روابط العمق `?section=&request=&focus=`، popstate، حارس القسم المجهول، `can()`، navigate مع حفظ المسار، مسودات المجلة، لغة المكتب) — وسجل الشاشات الحقيقية (52+ سطحاً) بقى حرفياً في `AdminSectionHost` ويُستضاف داخل إطار v6. **صفر تغيير في منطق أي شاشة**.
5. **الإشعارات وأمان الحساب (2FA) والخروج** مستضافة في هيدر v6 (نفس مكونات `/api/admin/notifications` و`/auth/2fa` وtestid `bo-account-security`).

## ما بقي قديماً عمداً (دين موثّق، يُحذف دورة دورة)
- شاشات الموظفين المخصصة (أحدمها منطقها كامل) تُعاد بالبلاطات مجموعة مجموعة: G03 التجارة → G06 CRM → G04 → G05 → G02 → G07 → G08 → G-ZS.
- `workspaces-surface-v5.tsx` (جدول مجمد) + CSS الطبقات القديمة (`admin-console.css`, `admin-unified.css`, سكنات v5/management/workspaces) تبقى **لأن الشاشات المدمجة تعتمدها** — تُحذف مع كل مجموعة بعد إعادة بنائها، مع حارس CI يمنع الزيادة.
- `admin-two-factor-console.test.tsx > 'la connexion demande le code…'` حمراء من قبل (تقرأ AdminApp بينما سلاسل TOTP في WorkspacesLockLogin) — دين سابق خارج نطاق هذا القرار.

## الاختبارات (العقود الحية)
- `back-office-shell.test.tsx` → **`back-office-v6-session.test.tsx`**: deep links، التصفية بالدور، محرك v6 للأسطح framework، الحالة الصادقة عند فشال الframework، بوابة الإشعارات، gel الجداول (بلاطة v6 = طبقة محرك).
- `back-office-foundation` / `notification-target` / `workbench` / `unified-workspaces` / `design-tokens` / `2FA` مكيّفة للشل الجديد. عقد أيقونات الإطار القديم أُزيل (الشل v6 لا يرسم أيقونات السجل).

## المتفق عليه بعد الاستقرار
- Super Admin (`/superadmin`) بنفس المنهجية في دورة لاحقة (§15).
- حذف CSS القديم دفعة مجموعة مجموعة + حارس CI.

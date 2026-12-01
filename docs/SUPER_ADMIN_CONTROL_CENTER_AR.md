# مركز الرقابة Super Admin — الوثيقة المرجعية (01/12/2026)

| | |
|---|---|
| **الحالة** | ✅ منفّذ وحيّ (commits `0a83167` · `e3d34dd` — deploy مؤكد على `/api/ready`) |
| **الأسطح** | ويب `/superadmin` · Logiciel Windows (EXE، واجهة مضمّنة) · APK Android (RN أصيل) |
| **القرار المصدر** | المالك 01/12: «مركز الرقابة» — المراحل 1→4 كول، هوية بنفسجية على خلفية الجبال |
| **علاقتها بوثائق سابقة** | تُكمّل `docs/design/command-uix/ZADM-UIX_SuperAdmin_Design_Decision.md` |

---

## 1. علاقة هذه الوثيقة بقرار التصميم السابق (ZADM-UIX)

وثيقة ZADM-UIX (01/12 صباحاً) تصف **شاشة القفل** فقط، وفيها ثلاث نقاط تجاوزها التطوير اللاحق (هي سجل تاريخي — لا تُعدَّل):

| نقطة في ZADM-UIX | الحالة الفعلية توا |
|---|---|
| تدفق الدخول: email → mot de passe → 2FA | ❌ مُلغى — الدخول **بلا إيميل** (السيرفر يحل على حساب المالك `SUPER_ADMIN` الوحيد) |
| «aucune donnée métier sur cet écran» | ما زالت صحيحة **لشاشة القفل** — لكن بعد ال>Welcome تفتح **الكونسول** التي تعرض بيانات (هذا قراَر «مركز الرقابة» الجديد) |
| `superadmin-design-d.css` + النماذج المرجعية | ❌ حُذفت (`git rm`) — الحيّ: `superadmin-macos.css` (lock) + `superadmin-console.css` (كونسول) |

## 2. المناصب الخمسة — الخريطة الكاملة (بطاقة × مصدر × نوع)

الكل قراءة من الخدمة الحية عند الطلب — **بلا كاش يكذب**: كل بطاقة تعرض «Service indisponible» بوضوح عند الفشل.

| المنصب | البطاقات | المصدر (API حي) | الكتابة؟ |
|---|---|---|---|
| **État du service** | حالة الخدمة (status/base/commit) · اليوم (محصّل/طلبات مؤكدة/مدفوعات معلقة) · عدادات القاعدة (طلبات 24h، حرفاء، منتجات، حسابات نشطة) | `GET /api/ready` · `GET /api/admin/reports/finance` · `GET /orders` · `/customers` · `/products` · `/users` | لا |
| **Activité** | Journal d'audit (فلترة بالمودول + ترقيم) · الجلسات المفتوحة | `GET /audit-logs?module&page` · `GET /auth/sessions` | لا |
| **Comptes** | إدارة حسابات التشغيل (إنشاء/تعطيل/كلمة سر/دور) | `GET /users` · `POST /users` · `PUT /users/:id` | نعم — `users:write` |
| **Performances** | KPIs الشهر · رسم 6 أشهر · قائمة المدفوعات المعلقة (قراءة فقط) | `GET /reports/finance?from&to` · `GET /orders?status=AWAITING_PAYMENT_VERIFICATION` | لا |
| **Sécurité** | حالة 2FA لكل حساب + reset · المنصة قراءة (environnement + self-test) · تصدير نسخة JSON محلية | `GET /users` · `PUT /users/:id` (`resetTwoFactor`) · `GET /core/environment[/self-test]` · `GET /settings` · `/audit-logs` | نعم (2FA reset) |

**endpoints مضافة حصراً لهذا المركز** (additive، مجرّبة في `tests/admin-sessions-console.test.ts`):
- `GET /api/admin/auth/sessions` — الجلسات الحية؛ الIDs المعروضة **بادئات SHA-256 مقصوصة (12 hex)** — لا كوكي ولا hash كامل.
- `DELETE /api/admin/auth/sessions/:id` — إغلاق جلسة عن بُعد + audit (`REVOKE_SESSION`).
- الحاجز: `users:read` — **حصراً SUPER_ADMIN** (حساب التشغيل ADMIN محجوب 403).

## 3. الأسطح الثلاثة — خريطة التكافؤ

نفس الكومبوننتات منطقياً، ثلاث منصات:

| السطح | الملفات | الواجهة | النقل |
|---|---|---|---|
| **ويب** `/superadmin` | `client/src/superadmin/SuperAdminApp.tsx` + `control/*` | rail جانبي | `fetch` عادي (same-origin) |
| **EXE Windows** | نفس الكود مضمّن عبر `scripts/build-surface.mjs` → `desktop/superadmin/app/` | نفس rail | **جسر IPC** (`services/apiJson.ts` → preload sandboxed → `net.fetch` بالعملية الرئيسية، jar cookies متتبع، بلا CORS) |
| **APK Android** | `mobile/superadmin/src/Console.tsx` (RN أصيل — نفس البنية بتابات لتحت) | تابات | `fetch(SERVICE_ORIGIN)` من `src/config.ts` |

**عقد النقل المشترك** (`client/src/services/apiJson.ts`): الويب بلا جسر = fetch تاريخي (صفر ريجريسيون)؛ الEXE بالجسر أوتوماتيكياً. **عقد CSRF**: `/auth/me` يدير **تدوير** الtoken — كل طبقة تلتقط `data.csrfToken` من أي response يجيه (`control/api.ts` ويب/EXE · `Console.tsx` RN) وكل كتابة تمشي بأحدث token.

## 4. الحسابات والأدوار (بعد توجيه Workspaces 01/12)

| | **SUPER_ADMIN** (حساب المالك، الوحيد) | **ADMIN / CONTENT / ORDER** (حسابات تشغيل) |
|---|---|---|
| شاشة الدخول | `/superadmin` (بلا إيميل) | `/admin` «Zayrovi Workspaces» (بلا إيميل، `surface: workspaces`) |
| مركز الرقابة Super Admin | ✅ كامل | ❌ 403 |
| settings:* · audit:read · ai:* · users:* | ✅ | ❌ (شلت من 01/12 — العمل تشغيل فقط) |
| المودلات التشغيلية (طلبات، محتوى، أسعار، مخزون…) | ✅ | ✅ حسب الدور |

- إنشاء حساب في الكونسول يعرض **أدوار التشغيل فقط** — لا يوجد مسار لحساب SUPER_ADMIN ثاني.
- تعطيل حساب أو تبديل كلمة سره ⇒ السيرفر يقطع جلساته فوراً (`DELETE FROM admin_sessions WHERE user_id=?`).
- المالك لا يستطيع تعطيل نفسه ولا تخفيض دوره (حماية موجودة في `PUT /users/:id`).

## 5. الأمان — العقود المجرّدة

1. **الجلسات**: قائمة حية + إغلاق عن بُعد بتأكيد زوج نقرات (Fermer → Confirmer) + audit دائم.
2. **2FA**: حالة كل حساب ظاهرة؛ «Réinitialiser» يلغي إعداده — العامل يعيد التهيئة عند دخوله القادم (`RESET_2FA` audité). المالك لا يُمسّ من هنا (إدارة 2FA الخاصة به في «Sécurité du compte»).
3. **النسخة اليدوية**: JSON محلي يضم: الحسابات (بلا hashes) · المفاتيح الإعدادية · آخر 100 audit · finance الشهر. **بلا سيرفر جديد، بلا خدمة خارجية، بلا أسرار** (password_hash لا يُصدَّر أبداً).
4. **الحدود الثابتة**: لا شراء ولا dual-write؛ بلا مزود مدفوع بلا كلمة المالك صريحة؛ العمل اليومي يبقى في Workspaces.

## 6. دليل المالك (Runbook) — الإجراءات الشائعة

| أريد أن… | الطريق في الكونسول |
|---|---|
| أتشيك سلامة النظام | **État du service** — نقطة خضراء + commit الديبلوي |
| أشوف شكون عمل شنوة | **Activité → Journal** — فلتر بالمودول، صفحات 20 |
| أغلق جلسة مشبوهة | **Activité → Sessions** → Fermer → **Confirmer** |
| أعمل حساب لموظف | **Comptes → + Nouveau compte** → الاسم/الإيميل/كلمة سر (12+)/**الدور** → Créer. الموظف يحل Workspaces (`/admin`) بنفس كلمة السر |
| أقطع موظف فوراً | **Comptes** → Désactiver (جلساته تقطع وحدو) |
| أبدل كلمة سر موظف | **Comptes → Mot de passe** (بجوار الحساب) |
| موظف فقد جهازه بالـ2FA | **Comptes أو Sécurité → Reset 2FA** — يعيد التهيئة عند دخوله |
| أشوف أداء الشهر | **Performances** — KPIs + الرسم + قائمة المعلقات |
| أخذ نسخة أمان | **Sécurité → Exporter l'instantané** — يتحمل محلياً JSON |

## 7. النواقص الوظيفية — القائمة المعتمدة للمرحلة القادمة (backlog)

مرتبة بالأولوية، بلا تواريخ (قرار المالك):

1. **بحث في الJournal** بالمستخدم/الإجراء (توا فلترة بالمودول برك).
2. **تصدير CSV** للjournal والجداول (نفس آلية `client/src/admin/csv.ts` الموجودة).
3. **فرض 2FA** على حسابات التشغيل (توا: حالة + reset — الفرض قرار بيانات).
4. **تحديث حي** للعدادات (توا polling كل 60 ثانية + pull-to-refresh في APK).
5. **جدولة النسخ الاحتياطية** داخل الكونسول (توا يدوية) — بلا خدمة مدفوعة.
6. **الإشعارات داخل الكونسول** (جرس الحدث موجود في shell تاع Workspaces، مش هنا).
7. **memberships** — معلقة صراحة على قرار المالك (بدون دفع بلا كلمته).
8. ملاحظة صيانة: جدول الحسابات يعرض القائمة كاملة — يُستكمل بترقيم إذا كبر العدد (غير ملحّ).

## 8. المرجعيات

- الكود: `client/src/superadmin/control/*` · `mobile/superadmin/src/Console.tsx` · `src/admin/routes.ts` (`/auth/sessions*`)
- الاختبارات: `tests/admin-sessions-console.test.ts` (+ RBAC في `admin-permission-boundaries`)
- النقل والسطحات: `client/src/services/apiJson.ts` · `desktop/superadmin/{main,preload}.js` · `scripts/build-surface.mjs`
- الأدوار: توجيه Workspaces 01/12 (انظر تاريخ الواجهة) · قرار البوابة الواحدة DEC-023
- وثيقة شاشة القفل (التاريخية): `docs/design/command-uix/ZADM-UIX_SuperAdmin_Design_Decision.md`

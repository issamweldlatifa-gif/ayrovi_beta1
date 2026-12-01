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

## 2. الأربعة عشر قسم — الخريطة الكاملة (توجيه 01/12 §4)

أربعة عشر قسم في أربع عائلات على الrail. الكل قراءة من الخدمة الحية عند الطلب — **بلا كاش يكذب**: كل بطاقة تعرض «Service indisponible» بوضوح عند الفشل. **لا قسم يكرر وظيفة مالكة**: الإدارة اليومية تبقى في Workspaces — الكونسول يراقب ويحكم ويضبط الوصول.

| العائلة | القسم | المحتوى | المصدر (API حي) | الكتابة؟ |
|---|---|---|---|---|
| **Coordination** | Dashboard | KPIs المنظومة · سلامة كل نظام · طلبات مراجعة · آخر تغييرات إدارية | `/api/ready` · `/users` · `/governance/requests` · `/orders?days=7` · `/audit-logs?module=USERS` | لا |
| | Systems | سجل 21 نظاماً (Vérifié / Implémenté / Planifié — «التسجيل لا يعني الجاهزية») + بطاقة كل نظام: وظيفة/حالة/مسؤول/اعتماديات | `systems-catalog.ts` (سجل صادق) + `/core/environment` | لا |
| | Integrations | الروابط بعقودها الصريحة + readiness | سجل التكاملات + `/core/environment` | لا |
| | Platform | بنية القراءة (env/self-test) · الأحداث · النسخ | `/core/environment[/self-test]` · `/core/events?limit=500` | النسخة اليدوية فقط |
| **Identité** | Users & Identity | حسابات التشغيل: إنشاء/تعطيل/كلمة سر/دور | `/users` CRUD | نعم — `users:write` |
| | Organizations | الشجرة (منظمات/فروع/أقسام/فرق) — القراءة من الكونسول، الإنشاء في Workspaces | `/core/organization` | لا |
| | Memberships | العضوية = بوابات الوصول لكل نظام؛ المدفوعة مجمّدة بقرار المالك | `/users` | لا |
| | Roles & Permissions | مصفوفة الأدوار الصادقة — صلاحية في نظام لا تفتح غيره | `/core/permissions/matrix` | لا |
| **Sécurité & Gouvernance** | Security Center | أحداث الأمان · حالة MFA · السياسات — **بلا أسرار خام** | `/audit-logs?module=USERS` (أحداث أمنية) · `/users` (totp_enabled) | لا |
| | Sessions | الجلسات الحية + إغلاق عن بُعد (Fermer → Confirmer) | `/auth/sessions` GET/DELETE | نعم (revoke) |
| | Governance | طلبات الحوكمة: سبب+أثر، قرار بمرجع إثبات (APPROVED يتطلب proof_ref) | `/governance/requests` + `/decide` | نعم |
| | Audit Explorer | من/ماذا/متى/أي نظام + **بحث حر** (مستخدم/إجراء/IP) | `/audit-logs?module&page` | لا |
| **Console** | Notifications | تدفق الأحداث الحساسة + سلامة المنصة (تحديث 60s) | `/audit-logs` + `/api/ready` | لا |
| | Settings | تفضيلات المتصفح فقط — لا إعداد سيرفر من هنا | localStorage | محلي |

**endpoints مضافة حصراً لهذا المركز** (additive، مجرّبة):
- `GET /api/admin/auth/sessions` — الجلسات الحية؛ الIDs المعروضة **بادئات SHA-256 مقصوصة (12 hex)** — لا كوكي ولا hash كامل. `DELETE /api/admin/auth/sessions/:id` — إغلاق + audit (`REVOKE_SESSION`). الحاجز `users:read`.
- `GET /api/admin/governance/requests` + `POST …/requests` + `POST …/requests/:id/decide` — ملف طلبات الحوكمة (`sa_governance_requests`): 6 أنواع، reason ≥10 حروف، APPROVED **يتطلب proof_ref**، إعادة القرار 409، audit (`GOVERNANCE_REQUEST`/`GOVERNANCE_DECIDE`). الحاجز `users:read`. **المرحلة الأولى تسجّل وتتتبّع القرارات؛ التنفيذ الآلي للعملية underlying مرحلة قادمة — لا ازدواج منطق مع كونسولات المالك.**
- `GET /api/admin/core/permissions/matrix` — المصفوفة الصادقة للأدوار المركزية (عرض ما هو موجود، لا مزاعم). الحاجز `users:read`.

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
| **APK Android** | `mobile/superadmin/src/Console.tsx` (RN أصيل — نفس الـ14 قسم: 4 عائلات بتابات كبيرة + chips الأقسام فوق المحتوى) | 4 تابات عائلات | `fetch(SERVICE_ORIGIN)` من `src/config.ts` |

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

| أريد أن… | الطريق في الكونسول (14 قسم) |
|---|---|
| أتشيك سلامة المنظومة كلها من مكان واحد | **Dashboard** — نقطة خضراء + حالة كل نظام + طلبات مراجعة |
| أشوف شكون عمل شنوة | **Audit Explorer** — فلتر بالمودول + بحث حر، صفحات 20 |
| أغلق جلسة مشبوهة | **Sessions** → Fermer → **Confirmer** |
| أعمل حساب لموظف | **Users & Identity → + Nouveau compte** → الاسم/الإيميل/كلمة سر (12+)/**الدور** → Créer. الموظف يحل Workspaces (`/admin`) بنفس كلمة السر |
| أقطع موظف فوراً | **Users & Identity** → Désactiver (جلساته تقطع وحدو) |
| أبدل كلمة سر موظف | **Users & Identity → Mot de passe** (بجوار الحساب) |
| موظف فقد جهازه بالـ2FA | **Users & Identity أو Security Center → Reset 2FA** — يعيد التهيئة عند دخوله |
| نشوف حالة نظام معيّن (واش مخطط/منفذ/مُتحقق) | **Systems** → بطاقة النظام — الحالة صادقة: Vérifié ≠ Implémenté ≠ Planifié |
| أعطي أو أنقص صلاحية | **Governance → + Nouvelle demande** (السبب + الأثر) → القرار بمرجع إثبات — الصلاحية نفسها تتغير في مكانها المالك، الكونسول يوثّق |
| أراجع مين يقدر يعمل شنوة | **Roles & Permissions** — المصفوفة الصادقة |
| أخذ نسخة أمان | **Platform → Sauvegardes → Exporter l'instantané** — يتحمل محلياً JSON |

## 7. النواقص الوظيفية — القائمة المعتمدة للمرحلة القادمة (backlog)

مرتبة بالأولوية، بلا تواريخ (قرار المالك):

1. **تصدير CSV** للjournal والجداول (نفس آلية `client/src/admin/csv.ts` الموجودة).
2. **فرض 2FA** على حسابات التشغيل (توا: حالة + reset — الفرض قرار بيانات).
3. **جدولة النسخ الاحتياطية** داخل الكونسول (توا يدوية) — بلا خدمة مدفوعة.
4. **التنفيذ الآلي لقرارات الحوكمة** — المرحلة الأولى (منجزة) تسجّل الطلب والقرار والإثبات؛ الربط الآلي بالعملية underlying (تغيير دور فعلي…) مرحلة قادمة بلا ازدواج منطق.
5. **memberships المدفوعة** — معلقة صراحة على قرار المالك (بدون دفع بلا كلمته).
6. ملاحظة صيانة: جدول الحسابات يعرض القائمة كاملة — يُستكمل بترقيم إذا كبر العدد (غير ملحّ).

منجزة من الbacklog القديم (توجيه 01/12): بحث الjournal (Audit Explorer) · القسم المخصص للجلسات · تدفق الإشعارات · تحديث 60s.

## 8. المرجعيات

- الكود: `client/src/superadmin/control/*` (كونسول 14 قسم: `SuperAdminConsole.tsx` + `sections/*` + `systems-catalog.ts`) · `mobile/superadmin/src/Console.tsx` · `src/admin/routes.ts` (`/auth/sessions*`, `/governance/*`) · `src/admin/governance.ts`
- الاختبارات: `tests/admin-sessions-console.test.ts` · `tests/admin-governance.test.ts` (+ RBAC في `admin-permission-boundaries`)
- النقل والسطحات: `client/src/services/apiJson.ts` · `desktop/superadmin/{main,preload}.js` · `scripts/build-surface.mjs`
- الأدوار: توجيه Workspaces 01/12 (انظر تاريخ الواجهة) · قرار البوابة الواحدة DEC-023
- وثيقة شاشة القفل (التاريخية): `docs/design/command-uix/ZADM-UIX_SuperAdmin_Design_Decision.md`

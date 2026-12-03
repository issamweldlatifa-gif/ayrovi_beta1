# الحجم الحقيقي للمشروع — ما تحت ال63 قسم (جواب برمجي موثق)
تاريخ: 03/12/2026 · سؤال المالك: «هل ال63 تشمل شاشات ERP/CRM/CMS كلها، أم أيضاً صفحات التشغيل الداخلية والنوافذ والإجراءات؟»

## الجواب المباشر — بالأرقام من الكود

**ال63 رقم أعلى مستوى فقط (مداخل التنقل).** التحليل البرمجي لما تحتها:

| السطح | العدد | المصدر البرمجي |
|---|---|---|
| أقسام موجّهة (قائمة رئيسية) | **63** | `nav:{group}` في resources.ts (61 في التحليل + entry آخر — سلف فرع) |
| مكونات مخصصة (صفحات كاملة بمنطقها) | **51** | `surface:'custom'` + component — قائمة الملفات موثقة |
| شاشات تفصيل (view منفرد) | **36** | action `view` لكل مورد |
| نماذج إنشاء | **9** | action `create` |
| نماذج تعديل | **22** | action `edit` |
| شاشات داخلية بالمستوى الأعلى خارج القائمة | **5** | AdminApp: overview · board · invoices · members · tools |
| مكونات فيها نوافذ/أدراج/لوحات (Modals/Drawers) | **17 ملفاً** | grep Modal/Drawer/Panel |
| تبويبات/خطوات داخلية في المخصصات (ويزارد arrival، خطوات magazine، تبويبات lens-lab، تابات dashboard) | لم تُفكك بعد | Phase 1 يفككها ملفاً ملفاً |

**≈ 150–175 سطح عرض حقيقي** (+ شاشات الدخول والصلاحيات) — تقدير المالك «180+» قريب جداً من الصحيح، والفارق هو التبويبات الداخلية التي تفككها Phase 1.

## المعطى الحاسم للخطة

- **51 من 63 مكون مخصص** — يعني «Master Template + محرك» لا يوحّد سوى ~12 شاشة إطار؛ الموحد الحقيقي هو **نظام المكونات المشتركة** (بطاقات/جداول/نماذج/نوافذ/حالات) الذي تُعاد بناء المخصصات **بلاطاته** — بالضبط Master Template في برنامج المالك.
- ال9 توكنز/الطبقات المتراكمة تُغادر عند بناء النظام الموحد (كل شاشة مبنية من بلاطات v6 لا تحتاج skins).

## خريطة المجموعات G01–G08 على الجرد الحقيقي (12 مجموعة)

| المجموعة | الأقسام الحقيقية (المفاتيح) | العدد |
|---|---|---|
| **G01** Core Workspace & Navigation | Command Center: dashboard · control + ال5 شاشات الداخلية (overview/board/invoices/members/tools) + الهيكل (شل/تابات/لوحة أوامر) | 2+5+هيكل |
| **G02** ERP & Finance | Finance: reports + الفواتير/المقبوضات الداخلية + erp-organization · erp-employees | ~4 |
| **G03** Commerce & Orders | orders · pricing · promos · merchant-ops · ads-ops | 5 |
| **G04** Catalogue & Inventory | products · brands · catalogue-products · catalogue-categories · catalogue-brands · inventory · inventory-movements · inventory-stocktakes | 8 |
| **G05** Purchasing & Logistics | purchasing · aywebs-purchases · purchasing-orders · purchasing-receipts · logistics · arrival-ingestion | 6 |
| **G06** CRM & Customer Care | customers · assistant-support · crm-dashboard · crm-parties · crm-contacts · crm-activities · crm-tasks · crm-issues | 8 |
| **G07** CMS & Social Commerce | arrivals · promotions · stories · news · hero · public-nav · social · magazine-agent · lens-section · home-sections · zayrovi-news · zayrovi-highlights · home-featured · interface · design | 15 |
| **G08** Platform Operations & Administration | users · settings · audit · erp-audit · erp-permissions · erp-events · erp-environment · platform-ops · intelligence · assistant | 10 |
| **مستقل — G-ZS** Discovery & Sourcing (استقلال محفوظ) | discovery-sources · discovery-markets · lens-requests · ai-discovery · zsourcing-console · lens-lab | 6 |

(ads-ops وanted في Content برمجياً لكنها تجارية تشغيلياً — مكانها الطبيعي G03، القرار النهائي للمالك.)

## خطوات الانطلاق الثلاث (اقتراح المالك المعتمد)

1. **Phase 1 عميق**: خريطة تقنية لكل قسم من ال63 — وظائفه، أفعاله ال8، صلاحياته (من requireAdmin في routes.ts)، API prefix، أعمدته وحقوله، تبويباته الداخلية، اعتمادياته — **مستخرجة برمجياً** إلى `05-section-map.md` (+ تحقق يدوي من المخصصات).
2. **Master Workspace نهائي**: تطوير mockup الشاشة 1 إلى القالب الأم بكل مكوناته ال14 (من قائمة المالك: Shell/Sidebar/Topbar/PageHeader/KPI/Tables/Search&Filters/Forms/Details/Modals/Notifications/Loading&Empty/Error/Permission states).
3. **بعد الاعتماد**: تنفيذ G01→G08 الواحد تلو الآخر (تحليل←تصميم←ربط←اختبار←اعتماد).

## الخطوط الحمراء (من برنامج المالك — حاكمة)

ممنوع حذف وظائف · تغيير السياسات المالية/التجارية · إضعاف الصلاحيات والأمان · استبدال Backend · بيانات وهمية في التشغيلي · المساس باستقلال الأنظمة (Finance/CRM/CMS/Z Sourcing) · نشر غير قابل للاسترجاع.

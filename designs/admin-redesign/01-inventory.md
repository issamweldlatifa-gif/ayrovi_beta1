# جرد كونسول الإدارة — قبل إعادة التصميم من الجذر (v6)
تاريخ: 03/12/2026 · المصدر: `src/back-office/resources.ts` + `client/src/admin/AdminApp.tsx` — استخراج برمجي، صفر تخمين.

## 1) الجرد الكامل للشاشات — 12 مجموعة، 63 شاشة موجّهة

| المجموعة | العدد | الشاشات (المفاتيح الحقيقية) |
|---|---|---|
| **Content & Social Commerce** | 16 | arrivals · promotions · stories · news · hero · public-nav · social · magazine-agent · lens-section · home-sections · zayrovi-news · zayrovi-highlights · home-featured · interface · design · ads-ops |
| **Platform Operations** | 10 | erp-employees · erp-organization · erp-permissions · erp-audit · audit · erp-events · erp-environment · settings · users · platform-ops |
| **CRM & Customer Care** | 8 | customers · assistant-support · crm-dashboard · crm-parties · crm-contacts · crm-activities · crm-tasks · crm-issues |
| **Discovery & Sourcing** | 6 | discovery-sources · discovery-markets · lens-requests · ai-discovery · zsourcing-console · lens-lab |
| **Catalogue** | 5 | products · brands · catalogue-products · catalogue-categories · catalogue-brands |
| **Purchasing** | 4 | purchasing · aywebs-purchases · purchasing-orders · purchasing-receipts |
| **Commerce** | 4 | pricing · promos · orders · merchant-ops |
| **Inventory** | 3 | inventory · inventory-movements · inventory-stocktakes |
| **Analytics & Intelligence** | 2 | assistant · intelligence |
| **Command Center** | 2 | dashboard · control |
| **Logistics & Shipping** | 2 | arrival-ingestion · logistics |
| **Finance** | 1 | reports |

## 2) أنماط العرض الموجودة (تشريح الشاشات الحالية)

- **لوحات قيادة**: dashboard، crm-dashboard، control، intelligence — بطاقات مؤشرات + رسوم + قوائم مهام.
- **جداول موارد** (~44 شاشة): قائمة + أعمدة + فلاتر + إجراءات صف (list/view/create/edit/delete/approve/export/assign — 8 إجراءات قياسية `RESOURCE_ACTIONS`).
- **نماذج**: نفس محرك الحقول (`BackOfficeFieldDef`) — حقول نصية/اختيار/رفع/تواريخ.
- **تدفقات خاصة**: arrival-ingestion (استقبال معطيات)، magazine-agent (توليد)، lens-lab (تجارب عدسة)، zsourcing-console (قراءة فقط)، interface/design (تخصيص الواجهة).
- **حوكمة**: audit ×2، erp-audit، erp-events، erp-environment، permissions.

## 3) البنية التقنية المجرّدة (ما الذي يُبنى عليه)

- كل مورد يصرّح: `columns` + `fields` + `actions` + `statusVocabulary` + `api.prefix` — محرك واحد يرسم 44 شاشة جدول من الإعلانات.
- مكونات مخصصة محفوظة (`surface: 'custom'`) لما لها منطق خاص.
- الصلاحيات تُفلتر القائمة والشاشات (ADMIN/CONTENT_MANAGER/ORDER_MANAGER…).
- الرُؤوس: `/api/admin/*` فقط — لا endpoints جديدة في إعادة التصميم.

## 4) الدَّين البصري الحالي (سبب إعادة البناء)

- 6 عائلات توكنز متعايشة: `--admin-*` (918) · `--zayrovi-*` (855) · `--bo-*` (367) · `--zv5-*` (151) · `--office-*` (114) · `--mg-*` (3).
- 9 طبقات CSS متراكبة + 3 سكنات تتنازع بالكاسكيد (management → workspaces → v5) ≈ 4,000 سطر.
- شريط جانبي كحلي + شاشة dashboard ببطاقات بنفسجية = لغة 30/11، لا علاقة لها بالهيكل الناتيف v5 المعتمد.
- لا Ctrl+K، لا طيّات، لا حالات صادقة موحدة، لا chip مصدر — قدرات v5 غائبة كلياً عن الكونسول.

## 5) قرارات الجرد للتصميم

1. الشاشات تُبنى **شاشة شاشة** بهذا الترتيب (اعتماد المالك على كل واحدة): مركز القيادة → جدول الطلبيات (النمط المرجعي للجداول) → الكتالوغ (نمط بطاقات المنتجات) → العملاء/CRM → المحتوى → المشتريات/المخزون → اللوجستيك → المالية → Platform Ops (الحوكمة).
2. المجموعات الـ12 تتوزع على **شريط علوي** (8 تابات + «الكل» عبر لوحة الأوامر) بدل الشريط الجانبي الكحلي.
3. كل شاشة تحترم عقود الصلاحيات الحالية حرفياً — إعادة تصميم لا تمنح ولا تسلب صلاحية.

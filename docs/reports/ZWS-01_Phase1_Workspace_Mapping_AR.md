# ZWS-01 — Phase 1 : Workspace Architecture & Migration Plan

**خريطة المطابقة: الكود الفعلي (62 قسم / 7 مجموعات / 16 WS من v0.1) ⇒ الهيكل المستهدف (12 WS — أمر المالك)**
قاعدة الأمر: هذه خريطة تنظيمية مستهدفة، **ليست تصريحاً بحذف أو دمج**. كل تغيير له سبب، وكل وظيفة موجودة لها مكان في الهدف.

---

## 1. القرار المعماري للانتقال (بدون كسر)

- **الnav مشتقة من سجل واحد** (`resources.ts` → `/api/admin/back-office/navigation`): إعادة التجميع = تعديل `nav.group` فقط — **صفر مسحاقات** للsections أو APIs أو الصلاحيات أو الdeep links (`?section=` يبقى بكل ال63 معرّفاً + aliases).
- **الانتقال بالدفعات**: مجموعة واحدة أو اثنتان في كل جولة تنفيذ، مع اختبار ال32 تعاقد بعد كل جولة. تمت الجولة 1 (ZWS-01): مجموعتا **Découverte & Sourcing** جديداً (discovery-sources، discovery-markets، zsourcing-console، lens-lab، ai-discovery).
- المسميات المستهدفة تُعرض بالتسمية الرسمية: **ZAYROVI Workspace (Management)** (مطبّقة على شاشة الجلسة وعنوان التبويب).

## 2. جدول المطابقة الكامل

**WS01 — Command Center** (القيادة ومراقبة العمليات)
| القسم الحالي | الوظائف | الناقص | الحكم |
|---|---|---|---|
| `dashboard` (Vue générale 1) | KPIs يومية + رسم الطلبات + آخر الطلبات + WorkbenchQueues | مؤشرات Sourcing & Discovery (لا مصدر خادمي بلا telemetry) · Purchasing/Logistics KPIs (المصادر موجودة) | **يوسّع** — المرحلة القادمة بلا أرقام وهمية |
| `control` | إطار الأنظمة الستة | — | يبقى مدخل القيادة الثانوي |

**WS02 — Commerce** (الطلبات)
`orders` (كامل) · `pricing` · `promos` · `customers` (قراءة تشغيلية؛ ملكية الحرفاء CRM) · `aywebs-purchases` (أوامر مشتريات AYWEBs — تُبقى قريبة من الطلبات المدفوعة) — **انتقال من Commerce الحالية، لا نقص وظيفي**. التكرار `merchant-ops` (تجار — مستقبلية D07) يُعلّم «مستقبلية» داخل WS02 أو يبقى مقفلاً.

**WS03 — Finance** (المالية والمعاملات)
`reports` + `FinanceWorkspace` · أدلة الدفع/العربون من `orders` (قراءة فقط في القيادة) — **لا ledger جديد** (Master Plan §10: لا نقل ملكية بيانات).

**WS04 — Catalogue**
`catalogue-products` · `catalogue-categories` · `catalogue-brands` — canonical. القديم `products`/`brands`/`promotions` **legacy محفوظ** (قيد «لا حذف») مع canonicalOf قائم أصلاً في السجل.

**WS05 — Inventory**
`inventory` · `inventory-movements` · `inventory-stocktakes` — مكتمل (SYS05). **لا كميات موازية في AYWEBS** (خريطة v0.1 حرفياً).

**WS06 — Purchasing** (المشتريات والموردون)
`purchasing` · `purchasing-orders` · `purchasing-receipts` — مكتمل ومفصول عن طلب البيع. **تظل مستقلة تماماً عن WS09** (قاعدة المالك).

**WS07 — Logistics & Shipping** (الوصول والتجهيز والتسليم)
`logistics` (إطار) · `arrival-ingestion` (وصول) · DhlTrackingCheck — v0.1 (WS07) نصّت: «تجميع مقترح لمسارين مميزين؛ لا نظام WHS خارجي» — WHS تبقى **planned**.

**WS08 — CRM & Customer Care**
`crm-dashboard` · `crm-parties` · `crm-contacts` · `crm-activities` · `crm-tasks` · `crm-issues` · `assistant-support` — CRM 360 مكتمل. ملكية بيانات الحرفاء هنا حصراً (حد SYS09).

**WS09 — Discovery & Sourcing** ⭐ أولوية خاصة
| القسم | الوظائف | الحكم |
|---|---|---|
| `zsourcing-console` **(جديد)** | بحث كلمات/صورة، MOQ وpaliers، مقارنة ≤6، سجل جلسة، أكواد أخطاء | **منفّذ** — محرك `src/zsourcing` لم يُمسّ |
| `discovery-sources` | سجل مصادر الويب العالمية (ميتاداتا) | منتقل من Catalogue — موجود |
| `discovery-markets` | طبقة الأسواق | منتقل — موجود |
| `lens-lab` | بان د'يساي Z Lens | منتقل — **يظل Z Lens، لا دمج** |
| `ai-discovery` | إشارات 30 يوم (مظلة IS14) | منتقل — موجود |
| `lens-requests` | مراجعات Lens | **اقتراح نقل** من Commerce إلى WS09 (الجولة 2 — مع بقائه orders:write) |
| الناقص | سجل عمليات مركزي + مؤشرات القيادة | **جدول telemetry ⇒ قرار المالك** |

**WS10 — Content & Social Commerce**
الـ16 من Contenu (news، magazine-agent، social، stories، hero، home-featured، home-sections، zayrovi-news، zayrovi-highlights، lens-section، public-nav، arrivals، promotions، interface، design، ads-ops) — مكتملة. `ads-ops` تظل **إطار مستقبلي** (D08: لا حملات فعلية بلا قرار).

**WS11 — Analytics & Intelligence** (التحليلات والتقارير)
`intelligence` (مظلة IS14) · `erp-events` · قراءة من `reports` — ZPIC/ZDRE **مخططان ويعلنان مخططين** (لا بناء بلا أمر).

**WS12 — Platform Operations** (تشغيل المنصة)
`platform-ops` (`/ops/metrics`) · `erp-environment` · `erp-audit` + `audit` (سجلان حقيقيان، جنباً إلى جنب بأسماء واضحة) · `erp-permissions` (عرض) · `settings` · `users` · `erp-employees` · `erp-organization` — مع حدود الهوية: **الهوية المركزية SUPER ADMIN، وWorkspace يحتفظ بالملف/الفرق/المهام/طلبات الوصول فقط** (لا نظام هوية موازٍ). `assistant` (أداة AI الداخلية) في WS12 أو WS11 — قرار عرض لا ملكية.

## 3. الـ62 قسم: لا قسم بلا بيت

Vue générale (2) → WS01 · CRM (6) → WS08 · Catalogue (5) → WS04 + WS09 · Commerce (18) → WS02/03/05/06/07/09 · Contenu (16) → WS10 · ERP (7) → WS12 (+logistics→WS07) · Système (8) → WS12/WS11. **المجموع = 12 WS، صفر قسم ضائع، صفر وظيفة محذوفة.**

## 4. خطة الانتقال التنفيذية

| الجولة | المحتوى | الحالة |
|---|---|---|
| **جولة 1 (ZWS-01)** | WS09 كاملة + تسمية ZAYROVI Workspace (Management) + تقرير التدقيق | **منفّذة ومجربة** (32/32 foundation + 122/122 عقود) |
| جولة 2 | WS01 Command Center الموسّع (مصادر حقيقية فقط) + نقل `lens-requests` و`arrival-ingestion` | بانتظار جولة المالك |
| جولة 3 | إعادة التسمية الكاملة للمجموعات السبع ⇒ 12 WS + رفع canonicalOf للlegacy | بعد اعتماد الجدول أعلاه |
| جولة 4 | تحسين UX العام (states، RTL، responsive) + جدول telemetry إذا اعتمد المالك | بعد اعتماد |

## 5. سجل قرارات المالك المعلّقة (موحّد)

1. **جدول `sourcing_operations`** (سجل مركزي + KPIs القيادة للبحث/الأخطاء/الجودة) — schema جديد ⇒ اعتماد منفصل.
2. اعتماد **جدول المطابقة** (فوق) لفتح جولة 3.
3. **مفتاح Nexscope** في env لتشغيل البحث الحي (الكونسول تعرض 503 صادق حتى ذلك).
4. D05/D07/D08/D12 من الDossier — لم تُفتح ولا تُفترض.

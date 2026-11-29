# Z Sourcing — سجل التنفيذ الحي (أمر المالك 28/11 — Master Directive v1.0)
**القاعدة:** هذا سجل مرحلي بالحقائق الفعلية — ما نُفِّذ، الملفات، الاختبارات، العوائق — بلا تقارير نظرية. يُحدَّث عند نهاية كل مرحلة.
**الحالة الحالية:** المراحل 1–2–3(البنية) نُفِّذت — **نقطة التوقف الأولى واقفة عند مفتاح Nexscope على الخادم** (إجراء المالك).

---

## المرحلة 1 · فحص API وتأكيد الوظائف — **منفّذة بالتوثيق الرسمي**

**المصادر (التقاط 28/11):** وثائق nexscope.ai الرسمية (`/api-docs/1688-product-search` · `/api-docs/1688-product-detail` · `/api-docs/1688-search-by-image` · `/api-docs/1688-product-billboard`) + مستودعها الرسمي `github.com/nexscope-ai/nexscope-ecommerce-api` (225 واجهة موثّقة، آخر commit 19/11/2026).

| الوظيفة | الحالة الموثّقة | النقطة الموثّقة |
|---|---|---|
| Product Search | ✅ | `POST api.nexscope.ai/dl/productSearch` — keyWord **صيني مبسّط ≤50 حرفاً**، pageIndex/pageSize **10–100**، sortField (price/consignPrice/orderCount7d/30d/saleCount/saleVolume/offerCreateTime)، فلاتر سعر/طلبات/**startQuantity (MOQ)**/سنوات TrustPass |
| Image Search | ✅ | `POST …/skills/1688-search-by-image/run` — imageUrl/**imageBase64**/imageId بالتناوب، PNG/JPG/JPEG فقط (**WEBP/GIF مرفوضان**)، pageSize **≤50**، sort {price\|rePurchaseRate\|monthSold}، يرد: title/price/MOQ/monthly sales/repurchase/trade score/seller identity |
| Product Details | ✅ | `POST …/skills/1688-product-detail/run` — **offerId نصّي** (حفظ المعرّفات الطويلة) + currency اختياري → منتج/SKU/أسعار/لوجستيك/مورّد |
| Product Images · Variants · Wholesale tiers | ✅ عبر التفاصيل | المسارات الدقيقة داخل الاستجابة **تُثبَّت حيّاً** — الوثائق نفسها تقول إن أمثلة الرد «historical fixture… must not be used to infer top-level field paths» |
| Supplier Information | ✅ | company (بحث) + supplier/seller identity (صورة وتفاصيل) |
| Sales Information | ✅ | orderCount7d/30d · saleCount · saleVolume + monthlySold/rePurchaseRate (صورة) |
| Product URL | ✅ | `products.asinUrl` |
| Pagination | ✅ | pageIndex/pageSize (بحث) · page/pageSize+imageId (صورة) |
| Billboard (للاستكشاف) | ✅ إضافي | `1688-product-billboard` — لوحات الأكثر مبيعاً (34 حقل طلب) |
| **MCP لـCLEAN** | ✅ **رسمي معلن** | أسماء MCP لكل واجهة (`nexscope_1688_product_search` …) + MCP بعيد موثّق (`llms-install.md` لنطاق `mcp:tools`) — المرحلة 9 ممكنة كما هي؛ وبديلنا: MCP server خاص بنا فوق خدمات Z Sourcing |
| غلاف الاستجابة | ✅ | `{code,msg,data,ts,time,cost,traceId}` — **code===0 نجاح**؛ HTTP 200 قد يحمل خطأ عمل (موثّق: **11209** مفتاح غير صالح)؛ 429/503 بوّة دخول مع `Retry-After` |
| الكلفة | ⚠️ بنظام credits | بحث الكلمات: **Avg 19 (نطاق 10–19) credits/نداء** — تحويل credits→عملة **Unknown حتى صفحة التسعير/أول فاتورة** |

**عوائق المرحلة 1:** لا عائق توثيقي. القيد الوحيد: لا مفتاح في بيئتنا ⇒ **لا اختبار حي ممكن هنا** — نقطة التوقف تُنفَّذ أول ما يُوضع المفتاح في Render env (إجراء المالك؛ المفتاح لا يُطلب في الشات — قاعدة دائمة).

## المرحلة 2 · تعطيل مسار Apify بأمان — **منفّذة**

- **عَلَم:** `SBASE_APIFY_DISABLED` (truthy: 1/true/yes/on) — مرفوع ⇒ مسارات sbase الثلاثة (بحث/بطاقة/صورة) ترفض 503 بكود `SBASE_APIFY_DISABLED` **قبل أي استهلاك**؛ الجاهزية (`/api/sbase/health`) تعلن `legacyApifyDisabled` بشفافية. الافتراضي: المسار القديم نشط — لا شيء انكسر اليوم (قاعدة 3).
- **لا حذف**: apify.ts كامل + كود الميت Ali + الإعدادات سليمة (قاعدة 1 و12) — إزالة العَلَم تعيد كل شيء كما كان (اختبار يثبت ذلك).
- **المهام المجدولة**: فحص كامل — **لا يوجد أي setInterval/cron يستدعي Apify** في الخادم (المؤقتات القائمة: push/lens-cache/housekeeping/backup فقط) ⇒ لا استهلاك خفي قائم اليوم، والحارس اليومي (P1-A(a)) يحمي أي نداء متبقٍّ عند رفع العلم.
- **لا تأثير على أنظمة أخرى**: Apify لم يكن مستخدَماً خارج src/sbase إطلاقاً (فحص grep شامل).

## المرحلة 3 · تكامل Nexscope (البنية) — **منفّذة كطبقة + مسارات؛ الحي معلق على المفتاح**

| الملف | المحتوى |
|---|---|
| `src/zsourcing/types.ts` | النموذج الموحد (`ZSourcingProduct/Provider`) — **الحقول الموثّقة فقط تُسَمّى** والباقي في `raw` (مرور شفاف حتى نقطة التوقف) |
| `src/zsourcing/nexscope.ts` | Adapter: Bearer من env حصراً (لا في السجلات ولا الردود) · غلاف code===0 · 11209→AUTH · 429/503→RATE_LIMIT مع `Retry-After` · **لا إعادة تلقائية** (لا طلبات مكرّرة — مثبت باختبار «مرة واحدة حصراً») · Network/Timeout/Malformed بأكواد `ZS_NEXSCOPE_*` صادقة |
| `src/zsourcing/routes.ts` | `POST /api/zsourcing/search\|image\|item` — بلا مفتاح ⇒ 503 صادق (لا واجهة شكلية)؛ صورة بلا بادئة base64 + رفض WEBP/GIF **محلياً مجاناً قبل النداء**؛ offerId نصّي 6–20 خانة |
| `src/server.ts` | التركيب + rate limit مستقل (30/10د) — مسار جديد لا يلمس أحداً |
| `vitest.config.mts` | hermeticity: NEXSCOPE_API_KEY/SBASE_APIFY_DISABLED/timeout مفرّغة في الاختبارات |

## الاختبارات — النتائج الفعلية (28/11)

`tsc --noEmit` ✓ نظيف · vitest **76/76** في الملفات الأربعة المعنية: `zsourcing.test.ts` **11/11** (غلاف/11209/429+Retry-After/Network/Timeout/دون التكرار/سقوف pageSize/base64 نقي/نصّية offerId/إسقاط بلا معرّف) · `sbase-apify-flag.test.ts` **5/5** (رفض الثلاثة قبل أي نداء + شفافية الجاهزية + **العودة بعد رفع العلم**) · `sbase.test.ts` 53/53 · `sbase-budget.test.ts` 7/7. **لا فشل متبقٍّ.**

## نقطة التوقف الأولى (أمر المالك) — **اجتازت بالشواهد الحية (28/11)**

**الآلية:** بيئة التطوير محجوبة عن الخادم ⇒ جامع الشواهد يعمل من runner GitHub (`tests/zsourcing-live-probe.mjs` — Node خالص، صفر رموز، workflow `zsourcing-live-probe.yml`). الشواهد تُرفع كـannotations تُقرأ آلياً.

**الشواهد الفعلية (runs 46160439698 + 46160693840):**
1. **بحث الكلمات ✓✓ (مرتان، ثبات كامل):** http=200 — **10 منتجات حقيقية** لـ«瑜伽垫»، معرّفات نصّية سليمة؛ عينات: `802567162833 | 东阳市盛佑服饰有限公司 | 1.2 CNY` · `1068509265583 | 徐水区湘元缝纫制品厂 | 10.19 CNY` · `1096109356989 | 义乌市彧劭电子商务商行 | 1.61 CNY`.
2. **بحث الصورة ✓ (يعمل):** الجولة 1: غلاف نجاح 200 (0 نتائج لصورة 1×1 غير معبرة — اختبار صورة معبرة عند مرحلة الواجهة)؛ الجولة 2: 429 حقيقية من Nexscope أعادها المسار **بأكوادنا الصادقة** `ZS_NEXSCOPE_RATE_LIMIT`.
3. **التفاصيل ✓:** الجولة 1: رد حي 200 بمحتوى (الشاهد الثالث مكتمل)؛ الجولة 2: 429 صادقة.
4. **اكتشاف تشغيلي جوهري:** حد الطلبات عند Nexscope **فعلي ومشغّل** (4 نداءات متتالية خفّضته) ⇒ (أ) تكملة واجب الأمر «إعادة محاولة بلا تكرار»: الـadapter يعيد **مرة واحدة** بعد نافذة Retry-After الموثّقة للطلبات المرفوضة عند البوّة فقط (لم تُنفَّذ فوق — لا كلفة ولا تكرار)؛ ما نُفِّذ فعلاً لا يُعاد أبداً (مثبت بالاختبارات). (ب) الكاش يصبح ضرورة تشغيلية للمرحلة 10 لا ترفاً.
5. **مفاتيح الاستجابة الحية المرصودة — بحث:** `salesOrderCount, deliveryTime, quantityBegin, availableDate, levelName, title, shopUrl, asinUrl, estimatedSalesAmount, consignPrice, unit, sourceType, price, salesQuantity` — أُدرجت في `types.ts` (quantityBegin مرشّح MOQ البحث).
6. **مفاتيح التفاصيل الحية (الجولة 3 — run 46161147454، بعد فجوة 12 ث بين الأطوار أنهت 429):** `detail.product` = **skuList** (المتغيرات: ألوان/مقاسات/أسعار) · **saleInfo** · **shippingInfo** · **companyName** (المورّد) · **productImage** · **productAttributes** (المواصفات) · subject · subjectTrans (ترجمة من المزوّد!) · description · sellerOpenId · offerIdentities · tradeScore · createDate · invoiceInfo · topCategoryId/thirdCategoryId · isSelect · soldOut · tags · productCargoNumber · certificates · errcode — **تطابق مخطط الوثائق الرسمية** (data.product.offerId/subject/skuList/saleInfo/shippingInfo/companyName) — أساس مباشر لبناء صفحة التفاصيل (المرحلة 6) وقيود types.ts.
6. **حالة عَلَم Apify على الخادم:** `legacyApifyDisabled=false` — العلم لم يُرفع بعد (الافتراضي)، والرفع قرار المالك عند تشغيل المسار الجديد.

**تصحيح CI أثناء الجولة:** تثبيت Node في الجامع ضُبط `22.23.4` حرفياً مطابقةً لـ`scripts/check-node-security.cjs` (كان يكسر workflow الأمني + الطبقة العليا لvitest على runner) — workflow الأمني عاد أخضر.

**أسئلة مفتوحة موثّقة بصدق (تُحسم في المراحل القادمة):** المسارات الداخلية لskuList (شرائح الأسعار/الألوان/المقاسات — تُرصد عند بناء المرحلة 6 بصورة منتج حية) · صورة معبرة لاختبار بحث الصورة · hasMore/إجمالي الصفحات · تحويل credits→عملة لملاءمة حارس الميزانية · سلوك كلمات غير صينية قبل ربط طبقة الترجمة (مع subjectTrans من المزوّد كمساعد).

## المرحلة 4 → 8 · واجهة البحث + البطاقات + التفاصيل + السلة + الطلب — **منفّذة (28/11)**

**قاعدة التوجيه المالك (29/11): البطاقة تُبنى من الحقول المستخرَجة فعلاً من المزوّد** — المرصودة حيّاً حصراً (`title, subjectTrans, price, consignPrice, quantityBegin→MOQ, salesOrderCount/salesQuantity, estimatedSalesAmount, unit, deliveryTime, company, shopUrl/asinUrl`) — الغائب يُعلَن غائباً، ما ناخترعوش.

| الملف | المرحلة | المحتوى |
|---|---|---|
| `src/zsourcing/translation.ts` | 3→4 | **طبقة الترجمة zh — adapter مستقلّ فوق AI Core** (workload assistant): كلمة صينية ⇒ مرور مباشر بلا كلفة؛ غير صينية ⇒ ترجمة تُنظَّف (≤50 حرفاً) وتُخزَّن؛ بلا مفتاح ⇒ رفض صادق لا يمرّر كلمة غير مضمونة للمزوّد |
| `src/zsourcing/detail.ts` | 6 | **مُوحِّد التفاصيل** من المفاتيح الحية: شرائح أسعار حقيقية (beginAmount/endAmount/price) · متغيرات من skuList (تجميع بمجموعات مع صورها وأسعارها) · معرض بلا تكرار · مورّد · soldOut · cargoNumber — **الغائب غائب** |
| `src/zsourcing/routes.ts` | — | البحث يرجّع `zhQueryUsed` + `translated` (شفافية الأمر §4)؛ التفاصيل ترجّع `view` الموحّد + الخام |
| `apps/mobile/src/api/zsourcing.ts` | 4 | عميل مستقلّ — المفتاح على الخادم، النموذج موحّد بلا بنية Nexscope في الجهاز |
| `features/zsourcing/model.ts` | 5 | منطق نقي: `buildCardVM` من الحقول المستخرَجة · `unitPriceFor` من الشرائح الحقيقية · تنبيه MOQ · رسائل الفشل الصادقة |
| `features/zsourcing/ZsourcingSearchScreen.tsx` | 4 | حقل كلمات + زر بحث + رفع صورة (هاتف/كاميرا) + **معاينة قبل الإرسال + حذف/استبدال** + مؤشر تحميل + حالة البحث (عدد/زمن/الكلمة الصينية/هل ترجمت) + **ترتيب وفلاتر الموثّقة فقط** + تحميل المزيد + رسائل مفهومة |
| `features/zsourcing/ZsourcingProductCard.tsx` | 5 | بنود الأمر §5: صور بسحب + مؤشر عدد الصور + اسم + وصف (ترجمة المزوّد) + سعر ابتدائي بالعملة الأصلية + MOQ + المورّد + زرّا التفاصيل والإضافة — بلا ازدحام |
| `features/zsourcing/ZsourcingItemScreen.tsx` | 6 | أقسام §6 بالترتيب: معرض كبير → معلومات (ترجمة المزوّد/رابط أصلي/SKU) → جدول شرائح **حقيقية** → خيارات تغيّر الصورة والسعر عندما توفر البيانات → كمية مع MOQ وتنبيه وإجمالي محسوب → مورّد (الفعلي ≠ غير المتوفر) |
| `features/zsourcing/SwipeGallery.tsx` | 5 | Swipe Gallery + مؤشر n/N + معالجة الصورة الغائبة بصدق |
| `features/zsourcing/sourcingCart.ts` + `ZsourcingCartScreen.tsx` | 7+8 | **سلة توريد مستقلة** لا تخلط بسلة AYWEBS بحقول الأمر كاملة؛ إضافة/تعديل/إزالة + **إعادة تحقق سطر-بسطر قبل الطلب**؛ الطلب DRAFT → PENDING_REVIEW — ليس شراء ولا قبول مورّد |
| `app/zsourcing{,/item,/cart}.tsx` | — | مسارات expo-router مستقلة |

**قرار معماري معلَن في الشاشة (قاعدة 11):** التخزين الخادمي لطلبات التوريد يحتاج **جدولاً جديداً** (`zsourcing_requests` / `zsourcing_request_lines`) — لا جدول قائم يناسب (social_cart_requests ملك Commerce Social بلا استحواذ) ⇒ التخزين محلي (جهاز) حتى قرار المالك، **معلَن لل مستعمل داخل الواجهة** بصدق.

## الاختبارات — المراحل 4–8 (28/11)

`tsc` (جذر+موبايل) ✓ نظيف · vitest **85/85** (zsourcing 20: ترجمة zh 4 + مُوحِّد التفاصيل 4 + adapter 12) · jest UI موبايل **12/12 zsourcing** (بنود البطاقة · بحث بشفافية · رفض صادق · شرائح حقيقية · تغيّر السعر بالخيار · تنبيه MOQ · إجمالي محسوب · دورة السلة الكاملة حتى PENDING_REVIEW) + **23/23 sbase** قائمة. ما لم يُختبر بعد حيّاً: فلو الواجهة على جهاز حقيقي (مرحلة 11 — اختبارات شاملة على منتجات 1688 حقيقية عبر CI probe).

## المراحل 9–11 — **منفّذة (28/11)** + شواهد حية

| الملف | المرحلة | المحتوى |
|---|---|---|
| `src/zsourcing/mcp.ts` | 9 | **نقطة MCP لCLEAN فوق خدماتنا**: JSON-RPC 2.0 على `POST /api/zsourcing/mcp` — `initialize` / `tools/list` / `tools/call`؛ أدوات `zsourcing_search` (أي لغة ⇒ ترجمة آلية) + `zsourcing_search_by_image` (base64 نقي) + `zsourcing_item_detail` (offerId `^\d{6,20}$`)؛ الرد `content[0].text` + `structuredContent` مقتطع (≤10 منتجات، بلا خام — اقتصاد سياق CLEAN)؛ أخطاء المزوّد ⇒ `isError:true` بأكواد `ZS_*`؛ `GET /api/zsourcing/mcp/health` يعلن `providerConfigured` بلا أسرار. CLEAN لا يرى Nexscope ولا المفتاح. 6 اختبارات |
| `docs/design/zsourcing/SBASE-READINESS.md` | 10 | خريطة 8 خدمات مشتركة (اتصال/صلاحيات/مستخدمون/طلبات/سجلات/أخطاء/ملفات/إشعارات) ← الموجود ← عقد P2؛ جدولا `zsourcing_requests`/`zsourcing_request_lines` بانتظار قرار المالك؛ حدود: S BASE خدمات، Z Sourcing بحث/استخراج/سلة/طلبات، Nexscope عبر adapter، CLEAN عبر MCP |
| `.github/workflows/zsourcing-live-probe.yml` | 11 | **جامع شواهد حي** على منتجات 1688 حقيقية من runner GitHub (الsandbox محجوب عن Nexscope/Render): ① بحث كلمات ② بحث صورة ③ تفاصيل بقبولية §6 ④ جاهزية sbase ⑤ بحث مترجم حي. الشواهد تُكتب آلياً في `LIVE-EVIDENCE.md` (git push + fallback contents API) وتصعد annotations |

**جذر CI المُغلق (28/11):** GitHub يشغّل بلوكات `run` بـ`bash -e -o pipefail` — فحص صادق exit=1 كان يقتل البلوك قبل cat/annotations/evidence (`set +e` في أول البلوك). وقبلها `|| true` كانت تُخمد الدفع — أعيدت الكتابة بلا مسارات صامتة.

**إصلاحات المُوحِّد المبنية على الشواهد الحية** (بيانات مرصودة لا افتراضات — runs 46170606809/46171110725):
- `productImage` كائن `{images:[…]}` لا مصفوفة نصوص — `collectImages` يعالجه.
- صور الـSKU بالمفتاح `skuImageUrl`؛ خصائص المتغيرات `attributes[].{attributeId, valueTrans}` — التجميع باسم المحور أو `attributeId` (بلا خلط محاور).
- **الشرائح الرسمية للمزوّد في `saleInfo.priceRanges` بصيغة `{startQuantity, price}`** (startQuantity=1 مرصود من المزوّد نفسه يثبت دلالة min) — تراتب: priceRanges المباشر → saleInfo.priceRanges → أسعار sku المميزة.

**نتيجة الجولة الحية (run 46171878321 — commit 6586b49):** ① ✓ (200، 10 منتجات حقيقية) · ② ✓ · **③ ✓ قبولية §6 حيّاً — شرائح=1 · متغيرات=2 · صور=18 · مورّد=نعم** · ④ ✓ · **⑤ ✗ حاجب بيئي معلن أدناه**. zsourcing suite **28/28** (أُضيف اختبارا الشكل الحي) · tsc نظيف.

**حاجب ⑤ وحيد (قرار مالك):** الترجمة الآلية ترفض 503 `ZS_TRANSLATION_UNAVAILABLE` بصدق — الجذر بالكود: AI Core يوجّه `responses()` إلى **AnthropicAdapter حصراً** (`src/ai-core/core.ts` — OpenAI مرشّح غير مُوجَّه) و`isConfigured` = وجود `ANTHROPIC_API_KEY` (`src/ai-core/adapters/anthropic/AnthropicAdapter.ts:300`)، ومفاتيح Render المنصوبة NEXSCOPE+OPENAI فقط ⇒ NOT_CONFIGURED. الخياران: (أ) إضافة `ANTHROPIC_API_KEY` إلى Render env، أو (ب) إذن مالك بتغيير توجيه AI Core (fallback نحو المرشّح OpenAI) — (ب) تلمس نظاماً آخر فلا تُنفَّذ دون إذن.

## إلغاء Apify كاملاً + أيقونة Z Sourcing الواضحة — **منفّذ (28/11 مساءً، أمر المالك)**

**أمر المالك الجديد** («تلغي نظام apify كاملاً دون أي أثر وتحط نظام جديد في أيقونة نتاعو واضح») يعكس صراحة قاعدة «لا حذف Apify» السابقة — والقاعدة الأحدث هي الحاكمة.

| النطاق | التنفيذ |
|---|---|
| الخادم | `isApifyLegacyDisabled` منعكس: **معطّل افتراضياً بلا أي env** — كل مسارات apify القديمة (search/item/image) ترفض 503 `SBASE_APIFY_DISABLED` قبل أي استهلاك؛ الرجوع الطارئ فقط بمفتاح صريح `SBASE_APIFY_ENABLED` (لا يُضبط على Render). الكود يبقى للرجوع والمقارنة (قاعدة النسخ الاحتياطية) |
| الواجهة | تبويب **S Base القديم حذف كلياً بلا أي أثر**: `(tabs)/sbase.tsx` + `app/sbase/item.tsx` + `features/sbase/` (SbaseScreens 735 سطراً + ItemScreen + logic + Skeleton) + `api/sbase.ts` + مفاتيح i18n الميتة (`tabs.sbase` + 101×2 `sbase.*`) + اختبار واجهته |
| الأيقونة | تبويب جديد `zsourcing` في نفس الخانة بأيقونة **صندوق التوريد** (`TabSourcingIcon` — نفس الشبكة 24/الخط 1.5) وlabel `tabs.zsourcing` (Sourcing / التوريد) — السلة زرها الواضح في رأس الشاشة (`zs-open-cart` → `/zsourcing/cart`) |
| الجامع | ④ محدّث: يتوقع `legacyApifyDisabled=true` بعد النشر |
| اختبار البوابة | describe جديد في `tests/sbase.test.ts`: المسارات الثلاثة القديمة ترفض 503 + readiness يعلن الإلغاء — 33 محفوظة للرجوع + 3 بوابة = 36 |
| suites | zsourcing 28/28 · sbase 36/36 · موبايل vitest 1392/1395 (3 bridge env-only معروفة) · jest UI zsourcing 12/12 · tsc نظيفان |

## إصلاح جودة التجربة الحية + اعتماد تصميم A+ — **منفّذ (28/11 ليل، أمر المالك)**

المالك جرّب حيّاً وأبلغ 6 عيوب (بحث الصور صامت · الفرز لا يخدم · بطاقات عملاقة بلا صور · HTML خام بآلاف الكلمات · السلة تكرر السطر · الترجمة غائبة). ثم عاين لقطات Alibaba/Made-in-China واعتمد **تصميم A+** (تجربة Alibaba الكاملة) من جولتَي mockups (12 اتجاهاً مُعرضة في `docs/design/zsourcing/mockups/`).

| العيب | السبب الجذري المرصود | الإصلاح |
|---|---|---|
| الفرز لا يخدم | الشيبس تغيّر الحالة فقط دون نداء جديد | كل ضغطة شريحة فرز تُطلق بحثاً جديداً (`runSearch(true, sortOverride)`) بالبارامترات الموثّقة حصراً (`sortField`/`sortType`) — الشيبس تُخفى في نتائج الصورة (بلا فرز موثّق لها) |
| بطاقات بلا صور «Image non fournie» | `itemImages` يفحص 7 مفاتيح raw فقط والمزوّد يرسل **`imageUrl`** (الموثّق رسمياً) | `imageUrl` أولى في السلسلة + اختبار نوعي |
| بحث الصورة صامت | بلا ضغط (PNG/HEIC كبيرة) وبلا تغذية بصرية | ضغط `expo-image-manipulator` إلى JPEG ≤1024px/0.7 + أنيميشن «Recherche en cours» (نبض + نقاط + إلغاء AbortController) + ورقة كاميرا A+ (Album/Historique de recherche بسجل AsyncStorage محلي) |
| HTML خام بآلاف الكلمات | `description` المزوّد يمرّ كما هو | الخادم: `sanitizeDescription` (قلع وسوم + فك كيانات + قصّ 800 حرف) + `extractDescriptionImages` (صور الوصف → المعرض) + `extractSpecAttributes` (productAttributes → جدول)؛ العرض: `stripHtml` حزام أمان + «Voir plus» |
| السلة تكرر السطر | `addZsourcingLine` ينشئ سطراً جديداً دائماً | دمج على (offerId+variantLabel+color+size): الكمية تُجمع، سعر الأحدث يُعتمد، الثقة تعود PENDING بصدق |
| الترجمة غائبة | `subjectTrans` كان وصفاً حصراً | العنوان الرئيسي = `subjectTrans` عند توفره والصيني ثانوياً |

**تصميم A+ المعتمد (شبكة Alibaba):** بطاقة مضغوطة عمودان (صورة مربعة + سعر عريض + MOQ + مبيعات/إعادة شراء + زر Panier على الصورة) · تفاصيل بثلاثة تبويبات **Aperçu/Détails/Autres produits** (معرض + صور مصغّرة + شرائح أسعار أفقية + زر بحث مشابه يبحث برابط الصورة عبر `imageUrl` الموثّق؛ جدول مواصفات + وصف نظيف؛ بطاقة المورّد بحقوله الفعلية والتوصيات الغائبة تُعلن غائباً).

**حدود الصدق المحفوظة:** التوصيات غير متوفرة من المزوّد ⇒ قسم يعلن غيابها (`zs-reco-unavailable`) · بحث الصورة صفحة واحدة (لا ترقيم مُختلَع) · حراسات المستودع صارمة مرتّعة من جديد: design-system (بلا ألوان حرفية/رادیوس/فونت‌وايت/أحجام — BRAND/veil/frost/RADIUS فقط) · accessibility (لكل زر أيقوني label) · copy contract (حذف 6 مفاتيح ميتة + فك تداخل السطر الذي يبتلع المفاتيح) · sheet-motion (بلا animationType slide).

**الشواهد:** موبايل vitest **1395/1395** · jest UI zsourcing **21/21** · حراسات 40/40 · جذر zsourcing+sbase **64/64** · tsc نظيفان (جذر + موبايل). الخادم: `searchByImage` يقبل `imageUrl|imageBase64` بالتناوب (الموثّق) والمسار يقبل رابطاً عاماً بلا رفع ملف.

## دمج v3 — هوية v3 كاملة على الموبايل (29/11، منفّذة)

قرارات المالك بالاستبيان: هوية v3 كاملة · Similaires بحث فئة حي · عدّاد فلاتر حي · الصرف من API الموجود. التنفيذ الكامل بالتفصيل في `V3-MERGE-SPEC.md §8`. خلاصة: موبايل vitest 1395/1395 · jest UI 21/21 · حراسات خضراء كاملة · جذر موجّه 68/68 · tsc ×2 ✓. ثغرة موثّقة أُصلحت: فلاتر MOQ كانت تسقط في routes.ts ولا تصل المزوّد.

## بوابة APK — قرار `--forceExit` على test:ui (29/11، موثّق)

«Tests composants» كانت تفشل في CI برمز 1 رغم مرور كل الاختبارات: jest لا يخرج («Jest did not exit») فلا يُبنى APK. التشخيص الكامل والشواهد في `V3-MERGE-SPEC.md §8.1`: **13 مجموعة من 82 تعلّق بعد نجاحها** (كلها لم تلمسها v3 — التسريب قديم وحدّي)، ولا مقبض قابل للتسمية (detector فارغ، مستشعر `_getActiveHandles` الحقيقي فارغ عند T+0 وT+24s)، ونفس الأمر خرج ذاتياً على CI في workflow آخر على نفس الcommit. القرار: `--forceExit` على سكربت test:ui حصراً — الاختبارات ذاتها بلا تغيير (506 تأكيداً شرطاً للـAPK)، فقط إنهاء العملية بعد اكتمالها. الشاهد النهائي محلياً: **82/82 · 506/506 · exit 0 · 57s**. مع هذا القيد يضاف تنظيفا مؤقّتات وقائيان في zsourcing (addedTimer في ProductCard، noteTimers في ItemScreen).

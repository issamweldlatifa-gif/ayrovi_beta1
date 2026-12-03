# 03 — خريطة API وقواعد البيانات والارتباطات

## 1) راوتر الإدارة — `src/admin/routes.ts`: **120 endpoint**

| الطريقة | المسار | الحارس |
|---|---|---|
| POST | `/auth/login` | جلسة admin |
| GET | `/auth/me` | جلسة admin |
| GET | `/lens-performance` | `dashboard:read` |
| GET | `/lens-hero` | `content:read` |
| PUT | `/lens-hero` | `content:write` |
| GET | `/zayrovi-highlights` | `content:read` |
| GET | `/zayrovi-highlights/reels` | `content:read` |
| PUT | `/zayrovi-highlights` | `content:write` |
| GET | `/zayrovi-news` | `content:read` |
| GET | `/zayrovi-news/sources` | `content:read` |
| PUT | `/zayrovi-news` | `content:write` |
| GET | `/home-black-friday` | `content:read` |
| GET | `/home-black-friday/products` | `content:read` |
| PUT | `/home-black-friday/products/:id/price` | `pricing:write` |
| PUT | `/home-black-friday` | `content:write` |
| GET | `/stories-showcase` | `content:read` |
| PUT | `/stories-showcase` | `content:write` |
| GET | `/hero-slides/manage` | `content:read` |
| GET | `/hero-slides/preview` | `content:read` |
| POST | `/hero-slides/drafts` | `content:write` |
| PUT | `/hero-slides/drafts/:id` | `content:write` |
| POST | `/hero-slides/drafts/:id/discard` | `content:write` |
| DELETE | `/hero-slides/:id` | `content:write` |
| POST | `/hero-slides/reorder` | `content:write` |
| POST | `/hero-slides/discard-all` | `content:write` |
| POST | `/hero-slides/publish` | `content:write` |
| GET | `/home-blocks` | `content:read` |
| PUT | `/home-blocks` | `content:write` |
| GET | `/home-cover` | `content:read` |
| PUT | `/home-cover` | `content:write` |
| GET | `/hero-carousel-settings` | `content:read` |
| PUT | `/hero-carousel-settings` | `content:write` |
| POST | `/auth/logout` | جلسة admin |
| GET | `/auth/sessions` | `users:read` |
| DELETE | `/auth/sessions/:id` | `users:read` |
| GET | `/zsourcing/operations` | `commerce:read` |
| POST | `/auth/change-password` | جلسة admin |
| GET | `/dashboard` | `dashboard:read` |
| GET | `/aywebs/analytics` | `commerce:read` |
| GET | `/funnel` | `commerce:read` |
| GET | `/zayrovix-reviews` | `commerce:read` |
| GET | `/zayrovix-reviews/:id` | `commerce:read` |
| PUT | `/zayrovix-reviews/:id` | `orders:write` |
| GET | `/assistant-support` | `commerce:read` |
| GET | `/assistant-support/:id` | `commerce:read` |
| POST | `/lens-lab/run` | `settings:write` |
| GET | `/lens-lab/history` | `reports:read` |
| POST | `/lens-lab/:id/evaluate` | `settings:write` |
| GET | `/publication-feed-settings` | `content:read` |
| PUT | `/publication-feed-settings` | `content:write` |
| GET | `/publication-insights` | `content:read` |
| GET | `/social-commerce/edition` | `content:read` |
| PUT | `/social-commerce/edition` | `content:write` |
| GET | `/publications` | `content:read` |
| POST | `/publications` | `content:write` |
| PUT | `/publications/:id` | `content:write` |
| DELETE | `/publications/:id` | `content:write` |
| GET | `/reels` | `content:read` |
| POST | `/reels` | `content:write` |
| PUT | `/reels/:id` | `content:write` |
| DELETE | `/reels/:id` | `content:write` |
| GET | `/story-publishers` | `content:read` |
| POST | `/story-publishers` | `content:write` |
| PUT | `/story-publishers/:id` | `content:write` |
| DELETE | `/story-publishers/:id` | `content:write` |
| GET | `/stories-stats` | `content:read` |
| GET | `/magazine-agent/status` | `content:read` |
| GET | `/magazine-drafts` | `content:read` |
| GET | `/magazine-drafts/:id` | `content:read` |
| POST | `/magazine-agent/generate` | `content:write` |
| PUT | `/magazine-drafts/:id/save` | `content:write` |
| PUT | `/magazine-drafts/:id/prepare` | `content:write` |
| DELETE | `/magazine-drafts/:id` | `content:write` |
| GET | `/ai-discovery` | `reports:read` |
| POST | `/ai-suggestions/approve` | `ai:write` |
| PUT | `/assistant-support/:id` | `orders:write` |
| GET | `/orders` | `commerce:read` |
| GET | `/orders/:id` | `commerce:read` |
| PUT | `/orders/:id/status` | `orders:write` |
| PUT | `/orders/:id/payment` | `payments:write` |
| POST | `/orders/:id/refunds` | `payments:write` |
| GET | `/orders/:id/deposit-proof` | `commerce:read` |
| GET | `/payment-proofs/:id/file` | `commerce:read` |
| GET | `/payment-proofs/pending` | `commerce:read` |
| POST | `/orders/:id/deposit/review` | `payments:write` |
| PUT | `/orders/:id/delivery` | `orders:write` |
| GET | `/notifications` | `commerce:read` |
| POST | `/notifications/:id/read` | `orders:write` |
| POST | `/notifications/read-all` | `orders:write` |
| GET | `/reports/finance` | `reports:read` |
| GET | `/expenses` | `reports:read` |
| GET | `/zayrovix/stats` | `reports:read` |
| POST | `/expenses` | `reports:write` |
| DELETE | `/expenses/:id` | `reports:write` |
| GET | `/orders/:id/invoice` | `commerce:read` |
| POST | `/orders/:id/invoice/issue` | `payments:write` |
| POST | `/orders/:id/invoice/resend` | `payments:write` |
| GET | `/customers` | `commerce:read` |
| GET | `/customers/:id` | `commerce:read` |
| GET | `/customer-accounts` | `commerce:read` |
| GET | `/customer-accounts/:id` | `commerce:read` |
| PUT | `/customer-accounts/:id/status` | `orders:write` |
| DELETE | `/customer-accounts/:id/devices/:handle` | `orders:write` |
| GET | `/pricing` | `commerce:read` |
| PUT | `/pricing` | `pricing:write` |
| POST | `/pricing/fx-refresh` | `pricing:write` |
| GET | `/promos` | `commerce:read` |
| PUT | `/promos/:id` | `pricing:write` |
| POST | `/promos` | `pricing:write` |
| DELETE | `/promos/:id` | `pricing:write` |
| POST | `/pricing/preview` | `commerce:read` |
| GET | `/settings` | `settings:read` |
| PUT | `/settings/:id` | `settings:write` |
| GET | `/users` | `users:write` |
| POST | `/users` | `users:write` |
| PUT | `/users/:id` | `users:write` |
| GET | `/audit-logs` | `audit:read` |
| GET | `/media-originals/:filename` | `content:write` |
| POST | `/uploads` | `content:write` |
| GET | `/reports/orders.csv` | `commerce:read` |

## 2) جداول SQLite: **187 جدول**

توزيع بالبادئة: `ayweb_`×28 · `customer_`×17 · `crm_`×14 · `erp_`×13 · `crm360_`×10 · `zayrovix_`×7 · `catalogue_`×5 · `publication_`×5 · `social_`×5 · `admin_`×4 · `assistant_`×4 · `hero_`×4 · `home_`×4 · `inventory_`×4 · `lens_`×4 · `ai_`×3 · `order_`×3 · `system_`×3 · `discovery_`×2 · `goods_`×2 · `ocerex_`×2 · `payment_`×2 · `product_`×2 · `promotion_`×2

<details><summary>الأسماء الكاملة</summary>

`admin_bootstrap_reset_usage` · `admin_notifications` · `admin_sessions` · `admin_users` · `ai_knowledge` · `ai_learning_events` · `ai_shadow_run_records` · `applied_data_migrations` · `arrivals` · `assistant_feedback` · `assistant_support_tickets` · `assistant_tool_audit` · `assistant_tool_idempotency` · `audit_logs` · `ayweb_audit_logs` · `ayweb_capture_controls` · `ayweb_capture_hourly` · `ayweb_cart_add_requests` · `ayweb_cart_items` · `ayweb_cart_zayrovi_links` · `ayweb_carts` · `ayweb_checkout_fees` · `ayweb_consolidations` · `ayweb_domain_events` · `ayweb_evidence` · `ayweb_order_items` · `ayweb_order_links` · `ayweb_orders` · `ayweb_packages` · `ayweb_payments` · `ayweb_product_variants` · `ayweb_products` · `ayweb_purchase_attempts` · `ayweb_purchase_requests` · `ayweb_recent_stores` · `ayweb_sessions` · `ayweb_shipping` · `ayweb_store_capabilities` · `ayweb_store_domains` · `ayweb_store_requests` · `ayweb_stores` · `ayweb_warehouse_items` · `aywebs_events` · `brands` · `cart_items` · `catalogue_attribute_values` · `catalogue_attributes` · `catalogue_categories` · `catalogue_media` · `catalogue_variants` · `content_products` · `crm360_activities` · `crm360_communications` · `crm360_contacts` · `crm360_issues` · `crm360_notes` · `crm360_parties` · `crm360_party_links` · `crm360_relationships` · `crm360_status_events` · `crm360_tasks` · `crm_arrival_client_stores` · `crm_arrival_clients` · `crm_arrival_sources` · `crm_arrivals` · `crm_categories` · `crm_extracted_products` · `crm_extraction_jobs` · `crm_schema_migrations` · `crm_shipment_cartons` · `crm_shipment_dispatches` · `crm_shipments` · `crm_store_source_profiles` · `crm_stores` · `crm_warehouse_dispatches` · `customer_accounts` · `customer_addresses` · `customer_auth_identities` · `customer_auth_mail_jobs` · `customer_auth_rate_limits` · `customer_email_code_challenges` · `customer_email_verifications` · `customer_favorites` · `customer_native_handoffs` · `customer_notifications` · `customer_oauth_states` · `customer_otp_challenges` · `customer_password_resets` · `customer_preferences` · `customer_push_devices` · `customer_push_dispatched` · `customer_sessions` · `customers` · `customs_categories` · `deliveries` · `discovery_markets` · `discovery_sources` · `erp_audit_changes` · `erp_branches` · `erp_departments` · `erp_employees` · `erp_events` · `erp_governance_changes` · `erp_governance_policies` · `erp_notification_deliveries` · `erp_organizations` · `erp_role_permissions` · `erp_sequences` · `erp_system_memberships` · `erp_teams` · `expenses` · `finance_gift_card_specimens` · `funnel_events` · `goods_receipt_lines` · `goods_receipts` · `hero_carousel_settings` · `hero_events` · `hero_slide_drafts` · `hero_slides` · `home_blocks` · `home_cover_settings` · `home_cover_slides` · `home_featured_settings` · `inventory_stock_items` · `inventory_stock_movements` · `inventory_stocktake_lines` · `inventory_stocktakes` · `invoices` · `lens_analysis_cache` · `lens_evaluations` · `lens_hero_settings` · `lens_lab_runs` · `magazine_drafts` · `news_items` · `ocerex_events` · `ocerex_extractions` · `ops_metrics_hourly` · `order_items` · `order_refunds` · `order_status_history` · `orders` · `payment_proofs` · `payment_transactions` · `payments` · `price_watchers` · `pricing_config` · `product_arrivals` · `product_profiles` · `products` · `promo_rules` · `promotion_arrivals` · `promotion_products` · `promotions` · `public_nav_items` · `publication_blocks` · `publication_dislikes` · `publication_feed_settings` · `publication_follows` · `publication_preferences` · `publications` · `purchase_order_lines` · `purchase_orders` · `reels` · `sa_governance_requests` · `settings` · `social_cart_requests` · `social_comment_reactions` · `social_comment_replies` · `social_interaction_totals` · `social_loves` · `stories` · `stories_showcase_settings` · `story_interactions` · `story_publishers` · `suppliers` · `system_command_receipts` · `system_memberships` · `system_sessions` · `team_connection_members` · `team_connection_requests` · `zayrovix_events` · `zayrovix_events_new` · `zayrovix_lens_traces` · `zayrovix_live_events` · `zayrovix_review_requests` · `zayrovix_search_history` · `zayrovix_search_history_new`

</details>

## 3) الراوترات المركّبة (server.ts)

| Mount | النظام | العلاقة بالكونسول |
|---|---|---|
| `/api/admin` | createAdminRouter | الكونسول التشغيلية |
| `/api/zsourcing` · `/api/zsourcing/mcp` | Z Sourcing | **مستقل** — zsourcing-console يستهلكه قراءةً (kind:none) |
| `/api/v1/aywebs` | AYWEBS | يغذي aywebs-purchases |
| `/api/sbase` | S-BASE | بحث/صور المصادر |
| `/api/zayrovix` | Lens | lens-requests · lens-lab |
| `/api/ocerex` | Ocerex | تكامل خارجي |
| `/api/assistant` | المساعد | تذاكر assistant-support |
| `/api/public` · `/api/customer` · `/api/checkout` | العمومي | بياناتها تصل الكونسول عبر /api/admin |

## 4) مورد → API → جداول مرجحة

| سطح | prefix | جداول مرجحة | الثقة |
|---|---|---|---|
| S-001 `dashboard` | `/dashboard` | — | TBF |
| S-002 `control` | `/dashboard` | — | TBF |
| S-003 `orders` | `/orders` | `ayweb_order_items` · `ayweb_order_links` · `ayweb_orders` | مقاسة |
| S-004 `pricing` | `/pricing` | `pricing_config` | مقاسة |
| S-005 `promos` | `/promos` | `promo_rules` | مقاسة |
| S-006 `merchant-ops` | `/catalogue/products` | — | TBF |
| S-007 `reports` | `/reports/finance` | — | TBF |
| S-008 `products` | `None` | — | TBF |
| S-009 `brands` | `None` | — | TBF |
| S-010 `catalogue-products` | `/catalogue/products` | `ayweb_product_variants` · `ayweb_products` · `content_products` | مقاسة |
| S-011 `catalogue-categories` | `/catalogue/categories` | — | TBF |
| S-012 `catalogue-brands` | `/catalogue/brands` | `brands` | مقاسة |
| S-013 `inventory` | `/inventory/stock` | `inventory_stock_items` | مقاسة |
| S-014 `inventory-movements` | `/inventory/movements` | `inventory_stock_movements` | مقاسة |
| S-015 `inventory-stocktakes` | `/inventory/stocktakes` | `inventory_stocktake_lines` · `inventory_stocktakes` | مقاسة |
| S-016 `aywebs-purchases` | `/aywebs/orders` | `ayweb_order_items` · `ayweb_order_links` · `ayweb_orders` | مقاسة |
| S-017 `purchasing` | `/purchasing/suppliers` | `suppliers` | مقاسة |
| S-018 `purchasing-orders` | `/purchasing/orders` | `purchase_order_lines` · `purchase_orders` | مقاسة |
| S-019 `purchasing-receipts` | `/purchasing/receipts` | `goods_receipt_lines` · `goods_receipts` | مقاسة |
| S-020 `arrival-ingestion` | `/arrival-ingestion` | `crm_arrival_client_stores` · `crm_arrival_clients` · `crm_arrival_sources` | مقاسة |
| S-021 `logistics` | `/orders` | — | TBF |
| S-022 `crm-dashboard` | `/crm/dashboard` | — | TBF |
| S-023 `crm-parties` | `/crm/parties` | `crm360_party_links` | مقاسة |
| S-024 `crm-contacts` | `/crm/contacts` | `crm360_contacts` | مقاسة |
| S-025 `crm-activities` | `/crm/activities` | — | TBF |
| S-026 `crm-tasks` | `/crm/tasks` | `crm360_tasks` | مقاسة |
| S-027 `crm-issues` | `/crm/issues` | `crm360_issues` | مقاسة |
| S-028 `customers` | `/customers` | `customer_accounts` · `customer_addresses` · `customer_auth_identities` | مقاسة |
| S-029 `assistant-support` | `/assistant-support` | `assistant_support_tickets` | مقاسة |
| S-030 `discovery-sources` | `None` | — | TBF |
| S-031 `discovery-markets` | `None` | — | TBF |
| S-032 `zsourcing-console` | `/api/zsourcing` | — | TBF |
| S-033 `lens-requests` | `/zayrovix-reviews` | `zayrovix_review_requests` | مقاسة |
| S-034 `lens-lab` | `/lens-lab` | `lens_lab_runs` | مقاسة |
| S-035 `ai-discovery` | `/ai-discovery` | `discovery_markets` · `discovery_sources` | مقاسة |
| S-036 `news` | `None` | — | TBF |
| S-037 `magazine-agent` | `/magazine-agent` | `magazine_drafts` | مقاسة |
| S-038 `social` | `/reels` | `reels` | مقاسة |
| S-039 `hero` | `None` | — | TBF |
| S-040 `home-featured` | `/home-cover` | `home_cover_settings` · `home_cover_slides` | مقاسة |
| S-041 `home-sections` | `/home-blocks` | `home_blocks` | مقاسة |
| S-042 `stories` | `None` | — | TBF |
| S-043 `zayrovi-news` | `/zayrovi-news` | `hero_carousel_settings` · `home_cover_settings` · `home_featured_settings` | مقاسة |
| S-044 `lens-section` | `/lens-hero` | `lens_hero_settings` | مقاسة |
| S-045 `public-nav` | `None` | — | TBF |
| S-046 `zayrovi-highlights` | `/zayrovi-highlights` | `hero_carousel_settings` · `home_cover_settings` · `home_featured_settings` | مقاسة |
| S-047 `arrivals` | `None` | — | TBF |
| S-048 `promotions` | `None` | — | TBF |
| S-049 `interface` | `/settings` | — | TBF |
| S-050 `design` | `/settings` | — | TBF |
| S-051 `ads-ops` | `/promotions` | — | TBF |
| S-052 `intelligence` | `/assistant` | — | TBF |
| S-053 `assistant` | `None` | — | TBF |
| S-054 `platform-ops` | `/ops/metrics` | — | TBF |
| S-055 `erp-employees` | `/core/employees` | `erp_employees` | مقاسة |
| S-056 `erp-organization` | `/core/organization` | `erp_organizations` | مقاسة |
| S-057 `erp-permissions` | `/core/permissions` | `erp_role_permissions` | مقاسة |
| S-058 `erp-audit` | `/core/audit` | — | TBF |
| S-059 `erp-events` | `/core/events` | `erp_events` | مقاسة |
| S-060 `erp-environment` | `/core/modules` | — | TBF |
| S-061 `settings` | `/settings` | `hero_carousel_settings` · `home_cover_settings` · `home_featured_settings` | مقاسة |
| S-062 `users` | `/users` | `admin_users` | مقاسة |
| S-063 `audit` | `/audit-logs` | — | TBF |

## 5) تكاملات خارجية (imports server.ts)
FX rates · PriceWatch · Push dispatch · SmartLink scraper · Visual extractor · Photoroom · Konnect/Stripe webhooks · Mail · OCR · PDF.
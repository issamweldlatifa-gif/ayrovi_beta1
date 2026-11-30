/** Executable field ownership for the operational ports. No policy/role grants here. */
export const DEFINITION_FIELDS = ['name','description','slug','brand_id','category_id','product_type','source_url','source_platform','image','additional_images','attributes','fiche_labels','status'] as const;
export const SYSTEM_OWNERSHIP = {
  catalogue: {
    authoritative: ['products.definition','catalogue_variants','catalogue_categories','brands.definition','catalogue_media.references','catalogue_attributes','catalogue_attribute_values'],
    forbiddenProductWrites: ['id','product_code','visibility','original_price','currency','converted_price','customs_fee','final_price','compare_at_price','stock_status','express_available'],
    productFields: DEFINITION_FIELDS,
    dependencies: ['commerce:read-only existing price projection','inventory:no quantities/reservations here','cms:product-id links; no file deletion'],
    atomicity: 'sequence + definition + mirrors + attributes + audit + derived events + command receipt in one local transaction',
  },
  crm: {
    authoritative: ['crm360_parties','crm360_contacts','crm360_tasks','crm360_activities','crm360_notes','crm360_party_links','crm360_status_events'],
    forbiddenWrites: ['customer_accounts','customers','orders','payments','inventory_stock_items','suppliers'],
    dependencies: ['identity:explicit account link only','commerce:explicit order/contact links only','erp:employee actor and notification outbox'],
    atomicity: 'relationship/task change + timeline + audit + local notification intention + command receipt in one local transaction',
    identityRule: 'No phone-based identity merge or account/recipient edits (DEC-020)',
  },
  cms: {
    authoritative: ['news_items.editorial','reels.editorial','content_products.reel-references','stories.editorial','content_products.story-references'],
    forbiddenWrites: ['products','pricing_config','orders','payments','inventory_stock_items'],
    dependencies: ['catalogue:reference existing product id only','commerce:never compute price','public:existing publication reader/lifecycle'],
    atomicity: 'editorial row + existing audit/event writer + command receipt in one local transaction',
    scope: 'News, Reels and Stories editorial ports; Hero, layouts and historical experiments retain their legacy workflows until parity gates',
  },
} as const;
export type OperationalSystem = keyof typeof SYSTEM_OWNERSHIP;

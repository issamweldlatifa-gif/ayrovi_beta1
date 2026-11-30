/** Owner-approved 16-system identities. Entries are NOT claims of completed migration. */
export const INDEPENDENT_SYSTEMS = [
  { id: 'IS01', key: 'control', name: 'Control', purpose: 'Operational overview and management intelligence', owns: 'management views', reads: 'authorized aggregate projections', stage: 'access-foundation' },
  { id: 'IS02', key: 'commerce', name: 'Commerce', purpose: 'Orders, commercial rules and trusted pricing', owns: 'orders, contacts, quotes and agreed price snapshots', reads: 'Catalogue definitions, Inventory availability, Finance collection', stage: 'access-foundation' },
  { id: 'IS03', key: 'finance', name: 'Finance', purpose: 'Collection, financial records and financial effects', owns: 'collection records, payments and financial effects', reads: 'Commerce operation references', stage: 'access-foundation' },
  { id: 'IS04', key: 'catalogue', name: 'Catalogue', purpose: 'Product identities, definitions, variants and taxonomy', owns: 'product definition, categories, brands and media references', reads: 'read-only existing price projection; no pricing authority', stage: 'definition-operations-port' },
  { id: 'IS05', key: 'inventory', name: 'Inventory', purpose: 'Quantities, reservations and stock movements', owns: 'stock, reservations and inventory movement references', reads: 'Catalogue identities, Commerce and Purchasing operations', stage: 'access-foundation' },
  { id: 'IS06', key: 'purchasing', name: 'Purchasing', purpose: 'Suppliers, purchasing and controlled receiving', owns: 'suppliers, purchase orders and goods receipts', reads: 'Catalogue identities, Inventory receiving contract', stage: 'access-foundation' },
  { id: 'IS07', key: 'logistics', name: 'Logistics', purpose: 'Fulfillment and shipment execution', owns: 'fulfillment operations and shipment tracking', reads: 'Commerce fulfillment instructions; never payment inference', stage: 'access-foundation' },
  { id: 'IS08', key: 'crm', name: 'CRM', purpose: 'Relationships, follow-ups and customer activity', owns: 'relationships, follow-ups, activities and explicit links', reads: 'explicit identity/commercial reference links; no phone auto-merge or financial projection in this port', stage: 'relationship-operations-port' },
  { id: 'IS09', key: 'discovery', name: 'Discovery', purpose: 'Source discovery and non-binding suggestions', owns: 'source observations and discovery suggestions', reads: 'authorized source metadata; no binding quote or stock authority', stage: 'access-foundation' },
  { id: 'IS10', key: 'aywebs-ops', name: 'AYWEBS Operations', purpose: 'External shopping execution and exceptions', owns: 'AYWEBS operational records and source execution', reads: 'Commerce instructions and Finance effects', stage: 'access-foundation' },
  { id: 'IS11', key: 'cms', name: 'CMS', purpose: 'Editorial content and publication workflows', owns: 'editorial content, publication links and public media', reads: 'Catalogue product references; no price ownership', stage: 'news-editorial-operations-port' },
  { id: 'IS12', key: 'merchant-ops', name: 'Merchant Operations', purpose: 'Reserved merchant operations boundary', owns: 'future scope only; no invented merchant operations', reads: 'none implemented', stage: 'future-boundary' },
  { id: 'IS13', key: 'ads-ops', name: 'Ads Operations', purpose: 'Reserved advertising operations boundary', owns: 'future scope only; no invented advertising operations', reads: 'none implemented', stage: 'future-boundary' },
  { id: 'IS14', key: 'intelligence', name: 'Intelligence', purpose: 'Analysis and decision support', owns: 'analytical projections, not transactional truth', reads: 'authorized domain projections', stage: 'access-foundation' },
  { id: 'IS15', key: 'admin', name: 'Administration', purpose: 'Identity, organization, memberships, permissions and audit', owns: 'identity governance and system access memberships', reads: 'access audit; no commercial or financial operations', stage: 'access-governance' },
  { id: 'IS16', key: 'platform', name: 'Platform Operations', purpose: 'Technical operations, recovery and platform health', owns: 'platform operation evidence and technical configuration', reads: 'scoped operational telemetry; no commercial authority', stage: 'access-foundation' },
] as const;
export type SystemKey = typeof INDEPENDENT_SYSTEMS[number]['key'];
export function independentSystem(key: unknown) { return INDEPENDENT_SYSTEMS.find(s => s.key === key) ?? null; }
export function systemCapabilities(key: SystemKey): string[] {
  return key === 'admin' ? ['access:read', 'access:manage']
    : key === 'catalogue' ? ['catalogue:read','catalogue:write','catalogue:approve','catalogue:archive']
    : key === 'crm' ? ['workspace:read','crm:read','crm:write','crm:archive']
    : key === 'cms' ? ['workspace:read','cms:read','cms:write','cms:publish','cms:archive']
    : ['workspace:read'];
}

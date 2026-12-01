/**
 * P2.0 — Back Office Shell + Resource Framework (côté serveur).
 *
 * Cette phase n’ajoute AUCUNE capacité : elle donne aux capacités existantes une coquille, une
 * navigation dérivée et un descripteur de ressource servi par l’API. Les tests ci-dessous figent
 * donc surtout ce qui ne doit PAS changer : les deep links, les droits de chaque rôle, les
 * contrats des écrans legacy, et le fait qu’un bouton grisé par le framework ne peut pas
 * contredire la route qu’il appelle.
 */
import { beforeAll, describe, expect, test } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { app, db } from '../src/server';
import { ALL_ADMIN_PERMISSIONS, hasPermission } from '../src/admin/permissions';
import { can } from '../src/erp-core/permissions';
import { ERP_MODULES } from '../src/erp-core/modules';
import { backOfficeSections, canSeeSection } from '../src/back-office/navigation';
import { resourceDescriptors, resourceDescriptorBySection } from '../src/back-office/resources';
import { BACK_OFFICE_FRAMEWORK_VERSION } from '../src/back-office/routes';

const suffix = Date.now();
type Session = { agent: ReturnType<typeof request.agent>; csrf: string };

async function loginAs(role: 'ADMIN' | 'CONTENT_MANAGER' | 'ORDER_MANAGER', superAgent: any, superCsrf: string): Promise<Session> {
  const email = `bo-${role.toLowerCase()}-${suffix}@test.zayrovi.com`;
  const password = 'BackOffice2026!x';
  const insert = await superAgent.post('/api/admin/users').set('x-csrf-token', superCsrf)
    .send({ name: `BackOffice ${role}`, email, password, role });
  expect(insert.status, JSON.stringify(insert.body)).toBe(201);
  const agent = request.agent(app);
  const login = await agent.post('/api/admin/auth/login').send({ email, password });
  expect(login.status).toBe(200);
  return { agent, csrf: login.body.data.csrfToken };
}

describe('back office shell (P2.0)', () => {
  let superAdmin: Session;
  let admin: Session;
  let content: Session;
  let orders: Session;

  beforeAll(async () => {
    const agent = request.agent(app);
    const login = await agent.post('/api/admin/auth/login').send({ email: 'admin@zayrovi.com', password: 'ZayroviBeta2026!' });
    expect(login.status).toBe(200);
    superAdmin = { agent, csrf: login.body.data.csrfToken };
    admin = await loginAs('ADMIN', superAdmin.agent, superAdmin.csrf);
    content = await loginAs('CONTENT_MANAGER', superAdmin.agent, superAdmin.csrf);
    orders = await loginAs('ORDER_MANAGER', superAdmin.agent, superAdmin.csrf);
  });

  test('le PDF administratif est protégé par les mêmes droits que la lecture de commande', async () => {
    expect((await request(app).get('/api/admin/orders/nonexistent/invoice')).status).toBe(401);
    expect((await content.agent.get('/api/admin/orders/nonexistent/invoice')).status).toBe(403);
    expect((await orders.agent.get('/api/admin/orders/nonexistent/invoice')).status).toBe(404);
  });

  describe('le registre de ressources est la source unique', () => {
    test('les 10 ressources du moteur générique sont dérivées, pas recopiées', () => {
      const descriptors = resourceDescriptors().filter((descriptor) => descriptor.surface === 'framework');
      // `public-nav` (2026-09-22) : la barre publique sous l'en-tête est une ressource du moteur,
      // donc son écran, ses droits et son audit sont ceux du framework — aucun écran dédié.
      expect(descriptors.map((descriptor) => descriptor.section).sort()).toEqual(
        ['arrivals', 'assistant', 'brands', 'discovery-markets', 'discovery-sources', 'hero', 'news', 'products', 'promotions', 'public-nav'].sort());
      // Les colonnes viennent de ResourceConfig : vérifier une colonne = vérifier le moteur.
      const products = descriptors.find((descriptor) => descriptor.section === 'products')!;
      expect(products.fields.map((field) => field.key)).toEqual(
        ['name', 'description', 'image', 'additional_images', 'brand_id', 'brand_name', 'category', 'source_url', 'source_platform', 'original_price', 'currency', 'express_available', 'stock_status', 'status']);
      // GLOBAL DISCOVERY — la source d'un produit est un champ libre (toute boutique
      // mondiale), plus une liste fermée de plateformes.
      expect(products.fields.find((field) => field.key === 'source_platform')!.type).toBe('text');
      expect(products.fields.find((field) => field.key === 'additional_images')!.type).toBe('list');
      expect(products.fields.find((field) => field.key === 'express_available')!.type).toBe('boolean');
      expect(products.fields.find((field) => field.key === 'original_price')!.type).toBe('number');
      expect(products.statuses).toEqual(['DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED']);
    });

    test('aucune clé, aucune section, aucun alias dupliqué', () => {
      const descriptors = resourceDescriptors();
      const keys = descriptors.map((descriptor) => descriptor.key);
      const sections = descriptors.flatMap((descriptor) => [descriptor.section, ...(descriptor.aliases ?? [])]);
      expect(new Set(keys).size).toBe(keys.length);
      expect(new Set(sections).size).toBe(sections.length);
    });

    test(' chaque module cité existe dans le registre ERP ou dans le moteur de permissions', () => {
      const registry = new Set(ERP_MODULES.map((module) => module.key));
      // Vocabulaires existants : les préfixes legacy réels + les modules connus du moteur ERP.
      const engineModules = new Set<string>([
        ...ALL_ADMIN_PERMISSIONS.map((permission) => permission.split(':')[0]),
        'core', 'cms', 'catalog', 'sales', 'crm', 'customers', 'finance', 'users', 'ai', 'employees',
        'organization', 'permissions', 'audit', 'reports', 'settings', 'support', 'marketing', 'inventory',
        'purchasing', 'accounting', 'shipping', 'automation',
      ]);
      for (const descriptor of resourceDescriptors()) {
        expect(registry.has(descriptor.module), `module ${descriptor.module} absent du registre`).toBe(true);
        if (descriptor.permissionModule) expect(engineModules.has(descriptor.permissionModule), `permissionModule ${descriptor.permissionModule} inconnu`).toBe(true);
        for (const permission of Object.values(descriptor.permissions)) {
          const [moduleKey, action] = String(permission).split(':');
          expect(engineModules.has(moduleKey), `permission ${permission} sur un module inconnu`).toBe(true);
          expect(descriptor.actions.length).toBeGreaterThan(0);
          expect(['read', 'write', 'create', 'update', 'delete', 'approve', 'export', 'assign', 'manage']).toContain(action);
        }
      }
    });

    test('le self-test du framework ne remonte aucun problème', async () => {
      const result = await superAdmin.agent.get('/api/admin/back-office/self-test');
      expect(result.status).toBe(200);
      expect(result.body.data.problems).toEqual([]);
      expect(result.body.data.status).toBe('ok');
      expect(result.body.data.frameworkVersion).toBe(BACK_OFFICE_FRAMEWORK_VERSION);
      expect(result.body.data.frameworkRendered).toBe(10); // Stories utilise désormais son éditeur dédié.
    });
  });

  describe('deep links : rien de ce qui fonctionnait ne doit cesser de répondre', () => {
    test('les 36 identifiants de section couvrent la navigation legacy ET les alias', () => {
      const sections = new Set(backOfficeSections());
      // La liste vient de l’AdminApp d’origine - la section « trust-bar » et la section
      // « annonces » (retirée avec la barre d’annonces) sont supprimées + les 2 sections hors nav
      // atteignables par deep link (`hero`, `stories`).
      const expected = [
        'dashboard', 'arrivals', 'products', 'promotions', 'social', 'news', 'magazine-agent', 'brands',
        'lens-section', 'home-sections', 'catalogue-products',
        'catalogue-categories', 'catalogue-brands', 'arrival-ingestion', 'orders', 'lens-requests',
        'assistant-support', 'lens-lab', 'ai-discovery', 'customers', 'pricing', 'reports', 'erp-employees',
        'erp-organization', 'erp-permissions', 'erp-audit', 'erp-events', 'erp-environment', 'interface',
        'design', 'assistant', 'settings', 'users', 'audit', 'hero', 'stories', 'home-featured',
      ];
      for (const section of expected) expect(sections.has(section), `section perdue: ${section}`).toBe(true);
      expect(expected.length).toBe(37); // 37 - « Visuels d’accueil » (hero-visuals) supprimée le 2026-10-10 ; + « Section à la une » (2026-10-10)
      // P2.2 a ajouté trois surfaces (le stock). Elles sont citées nommément : une section
      // nouvelle ne doit jamais apparaître sans être écrite ici.
      for (const section of ['inventory', 'inventory-movements', 'inventory-stocktakes']) {
        expect(sections.has(section), `section P2.2 absente: ${section}`).toBe(true);
      }
      // 38 legacy + `hero-slides` (alias de deep link) + les 3 entrées du stock (P2.2)
      // + les 3 entrées des achats (P2.3) + les 6 entrées du CRM 360 (E5) = 51.
      // Valeur mesurée, pas déduite.
      for (const section of ['purchasing', 'purchasing-orders', 'purchasing-receipts']) {
        expect(sections.has(section), `section P2.3 absente: ${section}`).toBe(true);
      }
      for (const section of ['crm-dashboard', 'crm-parties', 'crm-contacts', 'crm-activities', 'crm-tasks', 'crm-issues']) {
        expect(sections.has(section), `section E5 absente: ${section}`).toBe(true);
      }
      // 2026-09-22 : `public-nav` (barre publique sous l'en-tête) s'ajoute aux surfaces dérivées.
      expect(sections.has('public-nav'), 'section public-nav absente').toBe(true);
      // GLOBAL DISCOVERY : les registres « sources » et « marchés » rejoignent les
      // surfaces dérivées — la couche de découverte est administrable.
      for (const section of ['discovery-sources', 'discovery-markets']) {
        expect(sections.has(section), `section GLOBAL DISCOVERY absente: ${section}`).toBe(true);
      }
      // 2026-09-23 : le moteur de promotions (grille jour + règles ciblées) ajoute
      // sa surface d'administration dans Commerce.
      for (const section of ['promos']) {
        expect(sections.has(section), `section promos absente: ${section}`).toBe(true);
      }
      // 2026-10-10 : un seul Hero — « Visuels d’accueil » et « Carrousel Hero » sont fusionnés
      // dans l’entrée « Hero » (section `hero`) ; leurs sections disparaissent du menu.
      expect(sections.has('hero-carousel'), 'section hero-carousel doit être fusionnée').toBe(false);
      expect(sections.has('hero-visuals'), 'section hero-visuals doit être supprimée').toBe(false);
      // 2026-10-10 : + la section « à la une » (accueil mobile).
      expect(sections.has('home-featured'), 'section home-featured absente').toBe(true);
      expect(sections.has('zayrovi-news'), 'section zayrovi-news absente').toBe(true);
      expect(sections.has('zayrovi-highlights')).toBe(true);
      // Organisation « 16 systèmes » (v0.1, 30/11) : six écrans d'agrégation/cadre — cités
      // nommément, une section nouvelle n'apparaît jamais sans être écrite ici.
      for (const section of ['control', 'logistics', 'merchant-ops', 'ads-ops', 'intelligence', 'platform-ops']) {
        expect(sections.has(section), `section 16 systèmes absente: ${section}`).toBe(true);
      }
      // ZWS-01 (WS09) : la console d'exploitation Z Sourcing — la section nouvelle est
      // écrite ici nommément, conformément à la règle du registre.
      for (const section of ['zsourcing-console']) {
        expect(sections.has(section), `section ZWS-01 absente: ${section}`).toBe(true);
      }
      expect(sections.size).toBe(64); // 63 + la console Z Sourcing (ZWS-01, WS09).
    });

    test('la navigation serveur couvre exactement les entrées de la barre latérale legacy', () => {
      // Liste figée telle qu'elle était écrite dans `AdminApp.tsx` avant P2.0 (`navGroups`).
      // Depuis P2.0, le client ne contient plus AUCUNE liste de navigation : la source est le
      // registre serveur. Ce snapshot est donc la preuve d'équivalence — il ne doit jamais être
      // « aligné » sur le serveur, c'est l'inverse qui est engagé.
      const legacyIds = [
        'dashboard', 'arrivals', 'products', 'promotions', 'social', 'news', 'magazine-agent', 'brands',
        'lens-section', 'home-sections', 'catalogue-products',
        'catalogue-categories', 'catalogue-brands', 'arrival-ingestion', 'orders', 'lens-requests',
        'assistant-support', 'lens-lab', 'ai-discovery', 'customers', 'pricing', 'reports', 'erp-employees',
        'erp-organization', 'erp-permissions', 'erp-audit', 'erp-events', 'erp-environment', 'interface',
        'design', 'assistant', 'settings', 'users', 'audit',
      ];
      expect(legacyIds.length).toBe(34); // 35 - « Visuels d’accueil » supprimée le 2026-10-10
      // 1) chaque id legacy est bien un descripteur enregistré, à la même section ;
      for (const id of legacyIds) {
        expect(resourceDescriptorBySection(id)?.section, `descripteur manquant pour ${id}`).toBe(id);
      }
      // 2) la navigation calculée rend exactement ce même ensemble, ni plus ni moins —
      // aux trois entrées du stock près, seules entrées ajoutées depuis P2.0 ;
      const p22Additions = ['inventory', 'inventory-movements', 'inventory-stocktakes'];
      // P2.3 a ajouté trois autres surfaces (les achats), citées de la même façon.
      const p23Additions = ['purchasing', 'purchasing-orders', 'purchasing-receipts'];
      // E5 a ajouté six surfaces (CRM 360), citées nommément — la preuve d'équivalence grandit,
      // elle ne s'aligne jamais sur le serveur.
      const crmAdditions = ['crm-dashboard', 'crm-parties', 'crm-contacts', 'crm-activities', 'crm-tasks', 'crm-issues'];
      // 2026-09-22 : la barre publique sous l'en-tête devient une entrée de navigation à part entière.
      const publicNavAdditions = ['public-nav'];
      // GLOBAL DISCOVERY : registres administrables des sources et des marchés.
      const globalDiscoveryAdditions = ['discovery-sources', 'discovery-markets'];
      // 2026-09-23 : le moteur de promotions ajoute sa surface (section « promos »).
      const promoEngineAdditions = ['promos'];
      // 2026-10-10 : la page de gestion des cartes Hero devient UNE entrée de menu (« Hero »).
      const heroSlidesAdditions = ['hero'];
      // 2026-10-10 : la section « à la une » de l'accueil mobile (réglages admin) devient une entrée.
      const homeFeaturedAdditions = ['home-featured'];
      // 2026-10-19 : la file « Achats AYWEBs » (commandes payées à acheter chez le marchand).
      const aywebsPurchaseAdditions = ['aywebs-purchases'];
      // 2026-11-06 : Stories officielles dispose de son éditeur navigable dédié.
      const officialStoriesAdditions = ['stories'];
      const newsroomAdditions = ['zayrovi-news', 'zayrovi-highlights'];
      // Organisation « 16 systèmes » (v0.1, 30/11) : six écrans d'agrégation/cadre — la preuve
      // d'équivalence grandit nommément, elle ne s'aligne jamais silencieusement sur le serveur.
      const sixteenSystemsAdditions = ['control', 'logistics', 'merchant-ops', 'ads-ops', 'intelligence', 'platform-ops'];
      // ZWS-01 (WS09) : la console d'exploitation Z Sourcing rejoint la preuve d'équivalence.
      const sourcingConsoleAdditions = ['zsourcing-console'];
      const navigable = backOfficeSections();
      const sections = resourceDescriptors()
        .filter((descriptor) => descriptor.nav && navigable.includes(descriptor.section))
        .map((descriptor) => descriptor.section)
        .sort();
      expect(sections).toEqual([...[...legacyIds, ...p22Additions, ...p23Additions, ...crmAdditions, ...publicNavAdditions, ...globalDiscoveryAdditions, ...promoEngineAdditions, ...heroSlidesAdditions, ...homeFeaturedAdditions, ...aywebsPurchaseAdditions, ...officialStoriesAdditions, ...newsroomAdditions, ...sixteenSystemsAdditions, ...sourcingConsoleAdditions].sort()]);
      // 3) et le client ne réintroduit aucune copie de cette liste.
      const adminApp = fs.readFileSync(path.resolve(process.cwd(), 'client/src/admin/AdminApp.tsx'), 'utf8');
      expect(adminApp, 'le client ne doit plus porter de liste de navigation').not.toContain('const navGroups');
      expect(adminApp).toContain('<BackOfficeShell');
    });

    test('le SPA continue de servir une section legacy et une section du framework', async () => {
      const legacy = await superAdmin.agent.get('/admin?section=hero');
      expect(legacy.status).toBe(200);
      expect(legacy.headers['content-type']).toContain('text/html');
      const framework = await superAdmin.agent.get('/admin?section=catalogue-products');
      expect(framework.status).toBe(200);
    });
  });

  describe('navigation dérivée du registre + permissions + statut de module', () => {
    test('SUPER_ADMIN voit les 34 entrées legacy + les 3 du stock (P2.2) + les 3 des achats (P2.3) + les 6 du CRM 360 (E5) + la barre publique + la section promos + le carrousel Hero + la gestion des cartes Hero + la section à la une + les Stories officielles et Zayrovi News + les 6 écrans de l’organisation « 16 systèmes » (30/11)', async () => {
      const result = await superAdmin.agent.get('/api/admin/back-office/navigation');
      expect(result.status).toBe(200);
      const items = result.body.data.groups.flatMap((group: any) => group.items);
      expect(items.length).toBe(63);
      expect(result.body.data.counts).toMatchObject({ sections: 63, visible: 63 });
      // Carte cible 12 espaces (قرار المالك رقم 3) — regroupement de présentation :
      // sections, APIs et permissions inchangées ; Z Sourcing reste un espace autonome.
      expect(result.body.data.groups.map((group: any) => group.label)).toEqual(
        ['Command Center', 'Commerce', 'Finance', 'Catalogue', 'Inventory', 'Purchasing', 'Logistics & Shipping', 'CRM & Customer Care', 'Discovery & Sourcing', 'Content & Social Commerce', 'Analytics & Intelligence', 'Platform Operations']);
    });

    test('un rôle ne voit que ce que la permission autorise — sans jamais enlever davantage', async () => {
      const cases: Array<[Session, string[], string[]]> = [
        [content, ['products', 'news', 'public-nav', 'zayrovi-news', 'zayrovi-highlights'], ['users', 'erp-permissions', 'lens-lab', 'erp-employees', 'customers']],
        [orders, ['orders', 'arrival-ingestion'], ['users', 'settings', 'products', 'erp-audit', 'zayrovi-news', 'zayrovi-highlights']],
        [admin, ['reports', 'products', 'arrival-ingestion'], ['users', 'erp-permissions', 'erp-employees']],
      ];
      for (const [session, allowed, denied] of cases) {
        const result = await session.agent.get('/api/admin/back-office/navigation');
        const visible = new Set(result.body.data.groups.flatMap((group: any) => group.items.map((item: any) => item.section)));
        for (const section of allowed) expect(visible.has(section), `${section} devrait être visible`).toBe(true);
        for (const section of denied) expect(visible.has(section), `${section} ne devrait pas être visible`).toBe(false);
      }
    });

    test("la visibilité calculée est identique à l’ancienne règle, rôle par rôle", () => {
      for (const role of ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'ORDER_MANAGER'] as const) {
        for (const descriptor of resourceDescriptors().filter((item) => item.nav)) {
          const expected = hasPermission(role, descriptor.navPermission as any);
          const decided = canSeeSection(db, role, { navPermission: descriptor.navPermission, module: descriptor.module });
          if (expected) expect(decided, `${role} ne doit pas perdre ${descriptor.section}`).toBe(true);
        }
      }
    });

    test("un module planifié n’apparaît jamais comme un écran cliquable", async () => {
      const result = await superAdmin.agent.get('/api/admin/back-office/navigation');
      const sections = result.body.data.groups.flatMap((group: any) => group.items.map((item: any) => item.section));
      const roadmap = result.body.data.roadmap.map((entry: any) => entry.module);
      // P2.2 a sorti `inventory` de la roadmap en le construisant, P2.3 idem pour `purchasing` ;
      // les modules restés planifiés doivent y être ET ne jamais devenir des écrans cliquables.
      expect(roadmap).not.toContain('inventory');
      expect(roadmap).not.toContain('purchasing');
      expect(roadmap).toContain('accounting');
      for (const planned of roadmap) expect(sections.some((section: string) => section.includes(planned)), `module planifié ${planned} ne doit pas être une entrée`).toBe(false);
    });

    test('le contexte expose l’identité employé et les domaines, sans secret', async () => {
      const result = await admin.agent.get('/api/admin/back-office/context');
      expect(result.status).toBe(200);
      expect(result.body.data.frameworkVersion).toBe(BACK_OFFICE_FRAMEWORK_VERSION);
      expect(result.body.data.role).toBe('ADMIN');
      expect(result.body.data.legacyPermissions).toContain('content:write');
      expect(result.body.data.legacyPermissions).not.toContain('users:write');
      expect(result.body.data.domains.map((domain: any) => domain.key)).toEqual(['ERP', 'COMMERCE', 'CRM', 'CONTENT']);
      expect(JSON.stringify(result.body)).not.toContain('csrf');
      expect(JSON.stringify(result.body)).not.toContain('password');
    });
  });

  describe('descripteurs servis au client + capacités réelles', () => {
    test('la liste des ressources est lisible par tout compte administrateur authentifié', async () => {
      const result = await content.agent.get('/api/admin/back-office/resources');
      expect(result.status).toBe(200);
      const resources = result.body.data.resources as any[];
      expect(resources.length).toBeGreaterThanOrEqual(40);
      expect(result.body.data.modules.map((section: any) => section.section))
        .toEqual(['CORE', 'OPERATIONS', 'FINANCE', 'CONTENT', 'SYSTEM']);
      const news = resources.find((item) => item.key === 'cms.news')!;
      expect(news.visible).toBe(true);
      const users = resources.find((item) => item.key === 'system.user-account')!;
      expect(users.visible).toBe(false);
      // Aucune table n’est exposée au client par mégarde : seule la route l’est.
      expect(JSON.stringify(news)).not.toContain('"table"');
    });

    test('une ressource inconnue répond 404 avec un code, jamais 500', async () => {
      const result = await admin.agent.get('/api/admin/back-office/resources/nope.nope');
      expect(result.status).toBe(404);
      expect(result.body.code).toBe('RESOURCE_NOT_FOUND');
    });

    test('une capacité ne peut pas contredire la route que le bouton appelle', async () => {
      const result = await content.agent.get('/api/admin/back-office/resources/cms.arrivals');
      expect(result.status).toBe(200);
      const capabilities = result.body.data.capabilities as Record<string, boolean | null>;
      // `arrivals` est écrit par le moteur générique sous content:write : le framework doit dire la
      // même chose, ni plus (sinon on grise un bouton valide) ni moins (sinon on en laisse un faux).
      expect(capabilities.edit).toBe(hasPermission('CONTENT_MANAGER', 'content:write'));
      expect(capabilities.list).toBe(true);
      // Le moteur ERP est la décision, pas une seconde autorité : même résultat, même question.
      expect(capabilities.edit).toBe(can(db, 'CONTENT_MANAGER', { module: 'cms', action: 'write', resourceType: 'arrival' }).allowed);
    });

    test('une action sans clé ERP déclarée reste « indécise », jamais refusée', async () => {
      const result = await orders.agent.get('/api/admin/back-office/resources/support.ticket');
      expect(result.status).toBe(200);
      expect(result.body.data.capabilities.edit).toBeNull();
      const list = await orders.agent.get('/api/admin/assistant-support');
      expect([200, 403]).toContain(list.status);
    });

    test('les statuts viennent du vocabulaire partagé, avec ton et libellé', async () => {
      const result = await admin.agent.get('/api/admin/back-office/resources/sales.order');
      expect(result.body.data.status.values).toEqual([
        'CREATED', 'AWAITING_DEPOSIT', 'AWAITING_PAYMENT_VERIFICATION', 'CONFIRMED', 'PREPARING',
        'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']);
      expect(result.body.data.statuses[0]).toMatchObject({ value: 'CREATED', label: 'Créée', tone: 'neutral' });
      expect(result.body.data.statuses[9]).toMatchObject({ value: 'CANCELLED', tone: 'danger' });
    });
  });

  describe('recherche globale', () => {
    beforeAll(async () => {
      // Une donnée de recherche, créée par la voie canonique (le moteur générique), pas par un INSERT.
      const created = await admin.agent.post('/api/admin/brands').set('x-csrf-token', admin.csrf)
        .send({ name: `Cherchable ${suffix}`, category: 'FASHION', display_order: 5, active: 1, description: 'marque de test' });
      expect(created.status, JSON.stringify(created.body)).toBe(201);
    });

    test('un terme court ne déclenche aucune requête', async () => {
      const result = await admin.agent.get('/api/admin/back-office/search?q=a');
      expect(result.status).toBe(200);
      expect(result.body.data.hits).toEqual([]);
      expect(result.body.data.sources).toEqual([]);
    });

    test('les résultats portent un deep link existant, pas une route inventée', async () => {
      const result = await admin.agent.get(`/api/admin/back-office/search?q=${encodeURIComponent(`Cherchable ${suffix}`)}`);
      expect(result.status).toBe(200);
      const hit = result.body.data.hits.find((item: any) => item.resource === 'cms.brands');
      expect(hit, JSON.stringify(result.body.data)).toBeTruthy();
      expect(hit.href).toBe(`/admin?section=brands&id=${encodeURIComponent(hit.id)}`);
      expect(resourceDescriptorBySection('brands')).toBeTruthy();
    });

    test('une source non autorisée est signalée comme sautée, jamais interrogée', async () => {
      const result = await content.agent.get('/api/admin/back-office/search?q=whatever');
      const sources = result.body.data.sources as any[];
      const skipped = sources.filter((source) => source.skipped === 'permission').map((source) => source.resource);
      expect(skipped).toEqual(expect.arrayContaining(['sales.order', 'crm.party', 'core.employee']));
      expect(sources.some((source) => source.resource === 'cms.brands' && !source.skipped)).toBe(true);
    });

    test('une recherche est une lecture de données clients : elle est auditée, une ligne', async () => {
      const before = db.get<{ n: number }>('SELECT COUNT(*) n FROM audit_logs WHERE module=?', 'BACK_OFFICE')!.n;
      const result = await admin.agent.get('/api/admin/back-office/search?q=zayrovi');
      expect(result.status).toBe(200);
      const after = db.get<{ n: number }>('SELECT COUNT(*) n FROM audit_logs WHERE module=?', 'BACK_OFFICE')!.n;
      expect(after - before).toBe(1);
      const row = db.get<any>('SELECT action, user_id, resource_type, ip_address, employee_code FROM audit_logs WHERE module=? ORDER BY created_at DESC LIMIT 1', 'BACK_OFFICE');
      expect(row.action).toBe('ACCESS');
      expect(row.resource_type).toBe('search');
      expect(row.user_id).toBeTruthy();
    });

    test('la recherche n’est pas ouverte aux non-connectés', async () => {
      const anonymous = await request(app).get('/api/admin/back-office/search?q=zayrovi');
      expect(anonymous.status).toBe(401);
    });
  });

  describe('non-régression des systèmes existants (la coquille ne remplace rien)', () => {
    test('les surfaces appelées par l’admin aujourd’hui répondent comme avant', async () => {
      const checks: Array<[Session, string, number]> = [
        [content, '/api/admin/news', 200],
        [content, '/api/admin/products', 200],
        [content, '/api/admin/ai-knowledge', 403],
        [admin, '/api/admin/orders?page=1&pageSize=5', 200],
        [admin, '/api/admin/catalogue/meta', 200],
        [admin, '/api/admin/core/modules', 200],
        // Directive propriétaire (01/12) — « Zayrovi Workspaces » : le journal d'audit
        // sort du compte d'exploitation (ADMIN) ; il reste détenue par SUPER_ADMIN.
        [admin, '/api/admin/core/audit?limit=5', 403],
        [admin, '/api/admin/arrival-ingestion/arrivals', 200],
        [admin, '/api/admin/reports/finance', 200],
        [orders, '/api/admin/customers', 200],
      ];
      for (const [session, url, expected] of checks) {
        const response = await session.agent.get(url);
        expect(`${response.status} ${url}`, JSON.stringify(response.body).slice(0, 160)).toBe(`${expected} ${url}`);
      }
    });

    test('la coquille n’a ajouté aucune route publique ni aucun chemin nouveau pour une capacité existante', () => {
      const adminRoutes = fs.readFileSync(path.resolve(process.cwd(), 'src/admin/routes.ts'), 'utf8');
      expect(adminRoutes).toContain("router.use('/back-office', createBackOfficeRouter(db))");
      expect(adminRoutes).toContain('registerFrameworkResources(resources)');
      // Les chemins générés par le moteur sont intacts (le descripteur ne les a pas renommés).
      for (const name of ['arrivals', 'products', 'promotions', 'stories', 'news', 'brands', 'hero-slides', 'ai-knowledge']) {
        expect(adminRoutes, `ressource ${name} toujours décrite côté serveur`).toMatch(new RegExp(`^  '?${name}'?: \\{`, 'm'));
      }
    });

    test('le module back-office n’écrit dans aucune table métier', () => {
      const files = ['routes.ts', 'resources.ts', 'navigation.ts', 'search.ts'] as const;
      for (const file of files) {
        const source = fs.readFileSync(path.resolve(process.cwd(), 'src/back-office', file), 'utf8');
        expect(source, `${file} ne doit pas écrire`).not.toMatch(/INSERT INTO|UPDATE\s+\w+\s+SET|DELETE FROM/);
      }
    });

    test('les permissions legacy restent le plancher : aucune chaîne nouvelle ajoutée au Set', () => {
      // 17 depuis le correctif G1 (D-09, ratifié par le propriétaire le 30/11) : `catalog:read`
      // a rejoint la liste. Il nomme un accès déjà exercé — `GET /api/admin/catalogue/meta`
      // répondait 200 à l'ADMIN avant le miroir ERP (contrat « répondent comme avant ») —
      // exactement comme ses prédécesseurs de la closure gate P1 et `settings:read`. La
      // vérification d'étroitesse est portée par `tests/admin-permission-boundaries.test.ts`
      // (seuls SUPER_ADMIN, parité miroir, et ADMIN reçoivent la seed ; CONTENT_MANAGER et
      // ORDER_MANAGER restent inchangés). Ce que ce test protège ici reste inchangé :
      // aucune chaîne `back-office:*` n'entre dans le Set.
      expect(ALL_ADMIN_PERMISSIONS).toHaveLength(17);
      expect(ALL_ADMIN_PERMISSIONS).toContain('settings:read');
      expect(ALL_ADMIN_PERMISSIONS).toContain('catalog:read');
      expect(ALL_ADMIN_PERMISSIONS.filter((permission) => permission.startsWith('back-office'))).toEqual([]);
    });
  });

  /**
   * Régression 2026-09-22 — l'écran généré par `ResourceWorkspace` (premier écran concerné :
   * la barre publique sous l'en-tête) ne chargeait aucune liste et se croyait sans droits :
   * la fonction de chargement existait sans être appelée, et les capacités n'étaient lues que
   * dans la liste `/resources`, qui ne les porte pas. Ces deux assertions tiennent le contrat.
   */
  describe('écran du framework : chargement et capacités réelles', () => {
    const workspace = () => fs.readFileSync(path.resolve(process.cwd(), 'client/src/admin/back-office/ResourceWorkspace.tsx'), 'utf8');
    test('la liste se charge au montage, sans dépendre de la page courante', () => {
      const source = workspace();
      expect(source, 'la liste doit être chargée par un effet').toMatch(/useEffect\(\(\) => \{[\s\S]*?void load\(1\)/);
      expect(source, 'la page courante ne doit pas re-déclencher un chargement en boucle').toContain('const pageRef = useRef(pagination.page);');
    });
    test('les capacités viennent de la matrice centrale, pas d’une seconde autorité', () => {
      const source = workspace();
      expect(source).toContain('capabilitiesFor(descriptor.section)');
      expect(source).toContain('loadCapabilities(descriptor.section)');
      expect(source, 'aucune règle locale ne doit remplacer la matrice').not.toContain("permissions.includes(");
    });
  });

  describe("contrat d'icônes de la navigation (P3/T2)", () => {
    const shellPath = 'client/src/admin/back-office/BackOfficeShell.tsx';
    const spritePath = 'client/src/components/QatafoIcons.tsx';
    const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

    /** Les clés de la carte `ICONS` du client, lues dans la source (pas de liste dupliquée ici). */
    function iconCard(): string[] {
      const shell = read(shellPath);
      const match = shell.match(/const ICONS: Record<[\s\S]*?=\s*\{([\s\S]*?)\n\};/);
      expect(match, `${shellPath} doit déclarer ICONS`).toBeTruthy();
      return [...match![1].matchAll(/\b([A-Z][A-Za-z0-9]*)\s*[:,]/g)].map((m) => m[1]);
    }

    test('le registre serveur ne peut pas promettre une icône que le client ne sait pas rendre', () => {
      const card = new Set(iconCard());
      const declared = resourceDescriptors()
        .filter((descriptor) => descriptor.nav?.icon)
        .map((descriptor) => descriptor.nav!.icon as string);
      // 2026-09-22 : la barre publique sous l'en-tête ajoute une entrée (icône LayoutGrid).
      // GLOBAL DISCOVERY : +2 (Globe2, MapPin — sources et marchés).
      // 2026-09-23 : le moteur de promotions ajoute son entrée (icône Tag).
      // 2026-10-09 : le carrousel Hero ajoute son entrée (icône Palette).
      // 2026-10-10 : le Hero unique est l’entrée « Hero » (icône LayoutGrid) ; les entrées
      // « Visuels d’accueil » et « Carrousel Hero » sont supprimées.
      // 2026-10-10 : la section « à la une » (icône Sparkles) ajoute son entrée.
      // Organisation « 16 systèmes » (v0.1, 30/11) : +6 entrées avec icônes (ChartLine, Truck,
      // ShoppingBag, Tag, Sparkles, Settings — toutes rendues par le sprite éditorial).
      // ZWS-01 (WS09) : la console Z Sourcing ajoute son entrée (icône ScanSearch).
      expect(declared.length).toBe(63); // 62 + la console Z Sourcing (ZWS-01).
      const missing = [...new Set(declared)].filter((name) => !card.has(name));
      expect(missing, 'noms d\u2019icône sans clé dans ICONS').toEqual([]);
    });

    test('chaque clé de la carte est bien exportée par le sprite partagé', () => {
      const exports = new Set(
        [...read(spritePath).matchAll(/^export (?:const|function) ([A-Z][A-Za-z0-9]*)/gm)].map((m) => m[1]),
      );
      const unknown = iconCard().filter((name) => !exports.has(name));
      expect(unknown, `ICONS référence un composant absent de ${spritePath}`).toEqual([]);
    });

    test('un nom non couvert rend un glyphe du sprite, plus une classe CSS sans masque', () => {
      const shell = read(shellPath);
      expect(shell).toMatch(/ICONS\[name\]\s*\?\?\s*Grid/);
      // plus aucun rendu ne retombe sur la classe dont le masque dépendait d'une var inexistante
      expect(shell).not.toMatch(/className=\{`bo-nav-icon/);
      expect(shell).not.toMatch(/<i\s+className=\{`bo-nav-icon/);
    });
  });
});

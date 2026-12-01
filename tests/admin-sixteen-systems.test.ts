import { describe, expect, it } from 'vitest';
import { ERP_MODULES } from '../src/erp-core/modules';
import { registerFrameworkResources, resourceDescriptors } from '../src/back-office/resources';
import { hasPermission } from '../src/admin/permissions';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Organisation « 16 systèmes » (ordre MALK 30/11 — Experience-Dossier v1 IS01..IS16).
 *
 * Contrats : six écrans d'agrégation/cadre complètent l'organisation AU-DESSUS des capacités
 * existantes — aucune table nouvelle, aucun nom de permission nouveau, aucun chemin d'API
 * inventé ; Merchant/Ads restent des CADRES conceptuels (D07/D08) sans bouton factice ;
 * Control n'est qu'une lecture exécutive (D01).
 */
const SECTION_MODULE: Array<{ section: string; module: string; navPermission: string; group: string; component: string }> = [
  { section: 'control', module: 'control', navPermission: 'dashboard:read', group: 'Command Center', component: 'ControlPage' },
  { section: 'logistics', module: 'logistics-hub', navPermission: 'commerce:read', group: 'Logistics & Shipping', component: 'LogisticsPage' },
  { section: 'merchant-ops', module: 'merchant-ops', navPermission: 'settings:read', group: 'Commerce', component: 'MerchantOpsPage' },
  { section: 'ads-ops', module: 'ads-ops', navPermission: 'settings:read', group: 'Content & Social Commerce', component: 'AdsOpsPage' },
  { section: 'intelligence', module: 'intelligence-hub', navPermission: 'ai:read', group: 'Analytics & Intelligence', component: 'IntelligencePage' },
  { section: 'platform-ops', module: 'platform-ops', navPermission: 'settings:read', group: 'Platform Operations', component: 'PlatformOpsPage' },
];

describe('Organisation « 16 systèmes » — registres serveur', () => {

  it('déclare les six modules ERP des nouveaux écrans — statut actif et permission de base existante', () => {
    for (const entry of SECTION_MODULE) {
      const module = ERP_MODULES.find(candidate => candidate.key === entry.module);
      expect(module, `module ERP ${entry.module} manquant`).toBeTruthy();
      expect(module?.status).toBe('active');
      expect(module?.adminSection).toBe(entry.section);
      const permissions = ['dashboard:read', 'commerce:read', 'settings:read', 'ai:read'];
      expect(permissions, `basePermission ${module?.basePermission} inventée`).toContain(module?.basePermission);
    }
  });

  it('expose les six descripteurs de navigation avec la permission legacy exacte — sans élargir personne', () => {
    registerFrameworkResources({});
    const descriptors = resourceDescriptors();
    for (const entry of SECTION_MODULE) {
      const descriptor = descriptors.find(candidate => candidate.section === entry.section);
      expect(descriptor, `descripteur ${entry.section} manquant`).toBeTruthy();
      expect(descriptor?.navPermission).toBe(entry.navPermission);
      expect(descriptor?.nav?.group).toBe(entry.group);
      expect(descriptor?.component).toBe(entry.component);
      expect(descriptor?.surface).toBe('custom');
      expect(descriptor?.api.kind).toBe('none');
    }
    // Les deep links des nouvelles sections sont atteignables (section + alias).
    const sections = descriptors.flatMap(candidate => [candidate.section, ...(candidate.aliases ?? [])]);
    for (const entry of SECTION_MODULE) expect(sections).toContain(entry.section);
  });

  it('SUPER_ADMIN détient toutes les gates des six écrans — les autres rôles n’en gagnent aucun', () => {
    for (const permission of ['dashboard:read', 'commerce:read', 'settings:read', 'ai:read']) {
      expect(hasPermission('SUPER_ADMIN', permission as never)).toBe(true);
    }
    // CONTENT_MANAGER / ORDER_MANAGER ne voient ni cadres marchands/pub, ni intelligence, ni plateforme.
    expect(hasPermission('CONTENT_MANAGER', 'settings:read' as never)).toBe(false);
    expect(hasPermission('ORDER_MANAGER', 'ai:read' as never)).toBe(false);
    // ORDER_MANAGER garde le commerce et la logistique (écrans d'agrégation de son périmètre).
    expect(hasPermission('ORDER_MANAGER', 'commerce:read' as never)).toBe(true);
  });
});

describe('Organisation « 16 systèmes » — sincérité des écrans de cadre', () => {
  const source = readFileSync(resolve(__dirname, '../client/src/admin/SystemsSixteen.tsx'), 'utf8');

  it('les cadres Merchant/Ads citent leurs décisions bloquantes D07/D08 et n’offrent aucune action exécutable', () => {
    expect(source).toContain('IS12/D07');
    expect(source).toContain('IS13/D08');
    expect(source).toContain('D07');
    expect(source).toContain('D08');
    // Aucun bouton d'action marchande/publicitaire : pas de POST, pas de mutation, pas de formulaire.
    expect(source).not.toMatch(/adminApi<[^>]*>\([^)]*,\s*\{[^}]*method:\s*['"]POST/);
    expect(source).not.toMatch(/method:\s*['"](POST|PUT|PATCH|DELETE)['"]/);
    expect(source).not.toMatch(/<form[\s>]/);
  });

  it('Control est un agrégat en lecture seule (D01) et le dit', () => {
    expect(source).toContain('IS01/D01');
    expect(source).toContain('IS07');
    expect(source).toContain('IS14');
    expect(source).toContain('IS16');
    // Toutes les données passent par des lectures (compteurs queueTotal + adminApi GET sans écriture).
    expect(source).toMatch(/queueTotal\('\/orders\?/);
    expect(source).toMatch(/adminApi<any>\(['"]\/ops\/metrics/);
  });

  it('le registre client des espaces couvre les seize systèmes et classe les six nouveaux écrans', () => {
    const workspaces = readFileSync(resolve(__dirname, '../client/src/admin/back-office/workspaces.ts'), 'utf8');
    for (const section of SECTION_MODULE.map(entry => entry.section)) {
      expect(workspaces).toContain(`'${section}'`);
    }
    expect(workspaces).toContain("['dashboard', 'control']");
    // Carte cible 12 espaces (قرار 3) — les cadres D07/D08 restent classés sans devenir exécutables.
    expect(workspaces).toContain('SYSTEM_WORKSPACE_COUNT = 12');
    expect(workspaces).toContain("fr: 'Command Center'");
    expect(workspaces).toContain("fr: 'Platform Operations'");
  });
});

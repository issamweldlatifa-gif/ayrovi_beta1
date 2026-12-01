import { describe, expect, it } from 'vitest';
import { buildOfficeWorkspaces, officeItemLabel, SYSTEM_WORKSPACE_COUNT, TEAM_BY_WORKSPACE } from '../client/src/admin/back-office/workspaces';
import type { BackOfficeNavItem } from '../client/src/admin/back-office/framework';

const item = (section: string, permitted = true): BackOfficeNavItem => ({ section, permitted, label: section, description: '', icon: 'Home', group: 'Old', domain: 'ERP', moduleKey: 'module', moduleStatus: 'active', surface: 'custom', navPermission: 'dashboard:read' });

describe('Organisation « 12 espaces » — carte cible (قرار المالك رقم 3)', () => {
  it('expose exactement seize systèmes organisés + l’accueil, sans jamais perdre ni dupliquer une destination', () => {
    const items = ['dashboard', 'customers', 'orders', 'inventory', 'home-sections', 'erp-permissions', 'future-module'].map(section => item(section));
    const result = buildOfficeWorkspaces([{ label: 'Old', domain: 'ERP', items: [...items, items[2], item('news', false)] }]);
    // Ordre de la carte cible : overview, commerce, finance, catalogue, inventory, purchasing,
    // logistics, crm, discovery, cms, intelligence, platform (+ repli).
    expect(result.map(group => group.key)).toEqual(['overview', 'commerce', 'inventory', 'crm', 'cms', 'platform', 'other']);
    // Aucune destination perdue ni dupliquée — l'ordre du rail est celui du registre, pas celui de l'entrée.
    expect(result.flatMap(group => group.items).map(entry => entry.section).sort()).toEqual(items.map(entry => entry.section).sort());
    expect(result.find(group => group.key === 'commerce')?.items.map(entry => entry.section)).toEqual(['orders']);
  });
  it('denombre douze espaces — ni plus, ni moins — et garde un repli pour les écrans non classés', () => {
    expect(SYSTEM_WORKSPACE_COUNT).toBe(12);
    const only = buildOfficeWorkspaces([{ label: 'Old', domain: 'ERP', items: [item('reports')] }]);
    expect(only.map(group => group.key)).toEqual(['finance']);
    const orphan = buildOfficeWorkspaces([{ label: 'Old', domain: 'ERP', items: [item('section-inconnue')] }]);
    expect(orphan.map(group => group.key)).toEqual(['other']);
    expect(orphan[0].items.map(entry => entry.section)).toEqual(['section-inconnue']);
  });
  it('place la finance dans son propre espace uniquement si permise (contrat historique conservé)', () => {
    expect(buildOfficeWorkspaces([{ label: 'Old', domain: 'ERP', items: [item('reports', false)] }])).toEqual([]);
    const finance = buildOfficeWorkspaces([{ label: 'Old', domain: 'ERP', items: [item('reports')] }]);
    expect(finance.map(group => group.key)).toEqual(['finance']);
    expect(finance[0].items.map(entry => entry.section)).toEqual(['reports']);
  });
  it('nomme les écrans dans les deux langues sans changer les identifiants', () => {
    expect(officeItemLabel(item('orders'), 'fr')).toBe('Commandes & factures');
    expect(officeItemLabel(item('orders'), 'ar')).toBe('الطلبات والفواتير');
    expect(officeItemLabel(item('control'), 'ar')).toBe('القيادة التنفيذية — قراءة فقط');
    expect(officeItemLabel(item('logistics'), 'fr')).toBe('Arrivages & préparation');
    expect(officeItemLabel(item('merchant-ops'), 'ar')).toBe('التجار — مستقبلية (حدود D07)');
    expect(officeItemLabel(item('ads-ops'), 'fr')).toBe('Publicité — futur (cadre D08)');
    expect(officeItemLabel(item('intelligence'), 'ar')).toBe('مظلة البيانات والذكاء');
    expect(officeItemLabel(item('platform-ops'), 'ar')).toBe('التشغيل وخدمات المنصّة');
    expect(officeItemLabel(item('future-module'), 'ar')).toBe('future-module');
  });
  it('rattache les équipes connectées par espace sans créer de grant (présentation seule)', () => {
    expect(TEAM_BY_WORKSPACE.crm).toBe('crm');
    expect(TEAM_BY_WORKSPACE.commerce).toBe('erp');
    expect(TEAM_BY_WORKSPACE.finance).toBe('finance');
    expect(TEAM_BY_WORKSPACE.cms).toBe('cms');
    expect(TEAM_BY_WORKSPACE.platform).toBe('admin');
    // Les cadres D07/D08 ne reçoivent aucune équipe : présentation seule, jamais un grant.
    expect(Object.keys(TEAM_BY_WORKSPACE)).not.toContain('merchant');
    expect(Object.keys(TEAM_BY_WORKSPACE)).not.toContain('ads');
  });
});

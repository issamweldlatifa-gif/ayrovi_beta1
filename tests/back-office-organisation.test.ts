/**
 * Organisation de la console — carte cible 12 espaces (قرار المالك رقم 3, 26/11) :
 * chaque groupe suit le flux de travail, la présentation seule change (aucune route,
 * aucune permission nouvelle).
 *  • Content & Social Commerce : éditorial → accueil → campagnes → apparence → cadre D08 ;
 *  • Commerce                  : ventes → prix → promotions → cadre marchands (D07).
 * Les anciens écrans Produits/Marques vivent dans WS04 Catalogue (snapshot legacy figé).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const source = readFileSync('src/back-office/resources.ts', 'utf8');

function navOrder(section: string): { group: string; order: number } {
  const at = source.indexOf(`section: '${section}'`);
  expect(at, `section ${section}`).toBeGreaterThan(-1);
  const match = /nav: \{ group: '([^']+)', order: (\d+)/.exec(source.slice(at, at + 900));
  expect(match, `nav ${section}`).toBeTruthy();
  return { group: match![1], order: Number(match![2]) };
}

function expectFlow(group: string, sections: string[]) {
  const orders = sections.map((section) => {
    const nav = navOrder(section);
    expect(nav.group, section).toBe(group);
    return nav.order;
  });
  expect([...orders].sort((a, b) => a - b)).toEqual(orders);
  expect(new Set(orders).size).toBe(orders.length);
}

describe('organisation des groupes', () => {
  it('Content & Social Commerce : éditorial, accueil, campagnes, apparence, cadre D08', () => {
    expectFlow('Content & Social Commerce', [
      'news', 'magazine-agent', 'social',
      'hero', 'home-featured', 'home-sections', 'stories', 'lens-section',
      'arrivals', 'promotions',
      'interface', 'design', 'ads-ops',
    ]);
  });

  it('Commerce : ventes → prix → promotions → cadre marchands (D07)', () => {
    expectFlow('Commerce', [
      'orders', 'pricing', 'promos', 'merchant-ops',
    ]);
  });

  it('les espaces WS05..WS09 suivent l’ordre réel du registre (carte cible)', () => {
    expectFlow('Inventory', ['inventory', 'inventory-movements', 'inventory-stocktakes']);
    expectFlow('Purchasing', ['aywebs-purchases', 'purchasing', 'purchasing-orders', 'purchasing-receipts']);
    expectFlow('Logistics & Shipping', ['arrival-ingestion', 'logistics']);
    expectFlow('CRM & Customer Care', ['crm-dashboard', 'crm-parties', 'crm-contacts', 'crm-activities', 'crm-tasks', 'crm-issues', 'customers', 'assistant-support']);
    expectFlow('Discovery & Sourcing', ['discovery-sources', 'discovery-markets', 'zsourcing-console', 'lens-requests', 'lens-lab', 'ai-discovery']);
  });

  it('les doublons legacy se présentent comme anciens écrans', () => {
    expect(source).toContain("label: 'Produits (ancien écran)'");
    expect(source).toContain("label: 'Marques (ancien écran)'");
    const search = readFileSync('src/back-office/search.ts', 'utf8');
    expect(search).toContain("label: 'Produits (ancien écran)'");
    expect(search).toContain("label: 'Marques (ancien écran)'");
  });
});

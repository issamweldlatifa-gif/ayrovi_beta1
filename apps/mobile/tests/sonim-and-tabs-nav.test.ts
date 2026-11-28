/**
 * Contrat des six onglets de navigation et de Sonim.
 *
 * Garantit :
 *   1. l'ordre exact `index` · `lens` · `sonim` · `aywebs` · `zsourcing` · `account` (+ `social`, `gift-cards` et `cart` masqués) ;
 *   2. la surface opaque bord à bord, sans ombre interne Android ;
 *   3. les icônes vectorielles officielles intégrées (`TabNavIcons`, `react-native-svg`)
 *      de taille égale (`24 × 24` pt) et le médaillon `AYWEBs` `24 × 24` sans fond gris (`background={null}`) ;
 *   4. la normalisation des outils Sonim (`get_order_status`, `calculate_price`,
 *      `search_products`, `escalate_to_human`) et des pièces jointes multimodales.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { assistantOutgoingMessages, streamAssistantChat, type StreamFetch } from '../src/api/assistant';
import {
  applySonimToolEvent,
  buildSonimBrowserRoute,
  cleanSonimText,
  sonimStateTranslationKey,
  type SonimChatMessage,
} from '../src/features/sonim/sonimModel';

const ROOT = path.resolve(__dirname, '..');

describe('barre du bas opaque et bord à bord (six onglets)', () => {
  const layout = readFileSync(path.join(ROOT, 'app/(tabs)/_layout.tsx'), 'utf8');
  const navIcons = readFileSync(path.join(ROOT, 'src/design/TabNavIcons.tsx'), 'utf8');
  const tokensMobile = readFileSync(path.join(ROOT, 'src/design/tokens.mobile.ts'), 'utf8');

  it('respecte l’ordre exact Accueil · Lens · Clean · AYWEBs · Cartes cadeaux · Profil (+ cart masqué) et masque la barre sur Lens, Sonim et Panier', () => {
    const names = Array.from(layout.matchAll(/<Tabs\.Screen[\s\S]*?\bname="([^"]+)"/g), (m) => m[1]);
    // 19/11 : `S Base` (recherche marchande indépendante) prend la place de
    // `Cartes cadeaux` dans la barre ; les cartes basculent en bandeau sous le
    // hero de leur propre écran et gardent une route valide (`href: null`).
    expect(names).toEqual(['index', 'lens', 'sonim', 'aywebs', 'zsourcing', 'account', 'social', 'gift-cards', 'cart']);
    expect(layout).toMatch(/name="cart"\s+options=\{\{\s*href:\s*null,\s*tabBarStyle:\s*\{\s*display:\s*'none'\s*\}/);
    expect(layout).toContain('backBehavior="history"');
    const lensBlock = /<Tabs\.Screen\s+name="lens"[\s\S]*?\/>/.exec(layout)?.[0] ?? '';
    expect(lensBlock).toContain("tabBarStyle: { display: 'none' }");
    expect(lensBlock).toContain("router.push('/z-lens')");

    const rootLayout = readFileSync(path.join(ROOT, 'app/_layout.tsx'), 'utf8');
    expect(rootLayout).toContain('<Stack.Screen name="panier" />');
    expect(rootLayout).toContain('<Stack.Screen name="z-lens" options={motion.media} />');
    expect(existsSync(path.join(ROOT, 'app/panier.tsx'))).toBe(true);
    expect(existsSync(path.join(ROOT, 'app/z-lens.tsx'))).toBe(true);

    const appJson = JSON.parse(readFileSync(path.join(ROOT, 'app.json'), 'utf8'));
    const fontPlugin = appJson.expo.plugins.find((entry: unknown) => Array.isArray(entry) && entry[0] === 'expo-font');
    expect(fontPlugin).toBeTruthy();
    expect(fontPlugin[1].fonts).toEqual([
      './assets/fonts/ZayroviExtracted-Regular.ttf',
      './assets/fonts/ZayroviExtracted-Medium.ttf',
      './assets/fonts/ZayroviExtracted-SemiBold.ttf',
      './assets/fonts/ZayroviExtracted-Bold.ttf',
      './assets/fonts/ZayroviExtracted-Heading.ttf',
      './assets/fonts/NotoSansArabic-Regular.ttf',
      './assets/fonts/NotoSansArabic-Bold.ttf',
    ]);
  });

  it('applique une surface pleine opaque collée tout en bas (zéro transparence, zéro vide sous la barre)', () => {
    expect(layout).toContain('TAB_BAR_SURFACE[theme.mode]');
    expect(layout).not.toContain('TAB_BAR_GLASS');
    // 12/11/2026 : la barre GLISSE au lieu de disparaître. Le seul calque
    // positionné est le support de glissement, collé bord à bord en bas
    // (aucun vide dessous) ; la barre elle-même reste pleine et opaque.
    expect(layout.match(/position: 'absolute'/g) ?? []).toHaveLength(1);
    expect(layout).toContain("slider: { position: 'absolute', left: 0, right: 0, bottom: 0 }");
    expect(layout).not.toMatch(/tabBarStyle: chromeHidden/);
    expect(layout).not.toContain("backgroundColor: 'transparent'");
    expect(layout).toContain('paddingBottom: insets.bottom');
    expect(layout).toContain('backgroundColor: surface.background');
    expect(layout).toContain('borderTopColor: surface.border');
    expect(layout).toContain('...theme.elevation.none');
    expect(layout).not.toContain('...theme.elevation.medium');

    const block = /export const TAB_BAR_SURFACE = \{([\s\S]*?)\} as const;/.exec(tokensMobile)?.[1] ?? '';
    expect(block).toContain('BRAND.white');
    expect(block).toContain('BRAND.black');
    expect(block).not.toContain('alpha(');
  });

  it('uses the approved reference glyphs with a shared monochrome stroke and a local Clean color exception', () => {
    expect(navIcons).toContain("from 'react-native-svg'");
    expect(navIcons).toContain('TAB_ICON_STROKE = 1.5');
    expect(navIcons).toContain('strokeWidth={TAB_ICON_STROKE}');
    expect(navIcons).toContain('export const TabSonimIcon = TabCleanIcon');
    expect(navIcons).toContain('export const TabAywebsPawIcon = TabAyWebsIcon');
    expect(layout).not.toContain('AYWEBS_WORDMARK_TINT');
    expect(layout).toContain('tabBarShowLabel: false');
  });});

describe('Sonim — modèle et outils serveur', () => {
  const baseMessage: SonimChatMessage = { id: 'a1', role: 'assistant', text: '' };

  it('nettoie les titres et gras markdown superflus', () => {
    expect(cleanSonimText('### **Bonjour** Sonim\n\n\nVoici le prix.')).toBe('Bonjour Sonim\n\nVoici le prix.');
  });

  it('normalise calculate_price, get_order_status, search_products et escalate_to_human', () => {
    const withPrice = applySonimToolEvent(baseMessage, 'calculate_price', {
      breakdown: {
        totalTND: 245.5,
        convertedPriceTND: 180,
        customsFeeTND: 30,
        shippingFeeTND: 20,
        serviceFeeTND: 15.5,
        expressFeeTND: 0,
      },
    });
    expect(withPrice.priceBreakdown?.totalTND).toBe(245.5);

    const withOrder = applySonimToolEvent(baseMessage, 'get_order_status', {
      order: {
        orderId: 'AYR-1042',
        statusLabel: 'En transit',
        carrier: 'DHL',
        trackingCode: 'TRK99',
        history: [{ status: 'SHIPPED', label: 'Expédié', at: '2026-10-28T08:00:00Z' }],
      },
    });
    expect(withOrder.orders).toHaveLength(1);
    expect(withOrder.orders?.[0]?.orderId).toBe('AYR-1042');

    const withProducts = applySonimToolEvent(baseMessage, 'search_products', {
      products: [
        {
          id: 'p1',
          title: 'Veste ZARA',
          source: 'ZARA',
          sourceUrl: 'https://www.zara.com/fr/fr/veste-p1.html',
          image: 'https://static.zara.net/p1.jpg',
          price: 49.95,
          currency: 'EUR',
          priceTnd: 198.4,
        },
      ],
    });
    expect(withProducts.products).toHaveLength(1);
    expect(buildSonimBrowserRoute(withProducts.products![0].sourceUrl)).toBe(
      '/aywebs/browser?url=https%3A%2F%2Fwww.zara.com%2Ffr%2Ffr%2Fveste-p1.html',
    );

    const withTicket = applySonimToolEvent(baseMessage, 'escalate_to_human', {
      ticket: { id: 'SUP-778' },
    });
    expect(withTicket.supportTicket).toEqual({ id: 'SUP-778' });
    expect(sonimStateTranslationKey('reasoning')).toBe('sonim.state.reasoning');
  });

  it('préserve les pièces jointes image valides et supporte le repli SSE sans ReadableStream', async () => {
    const outgoing = assistantOutgoingMessages([
      {
        role: 'user',
        text: 'Combien coûte cet article ?',
        attachments: [{ id: 'img1', dataUrl: 'data:image/jpeg;base64,/9j/4AAQ', type: 'image/jpeg' }],
      },
    ]);
    expect(outgoing).toHaveLength(1);
    expect(outgoing[0].attachments).toHaveLength(1);

    const bufferedFetch: StreamFetch = async () => ({
      status: 200,
      ok: true,
      body: null,
      text: async () => 'data: {"type":"delta","text":"Bonjour"}\n\ndata: {"type":"done","model":"m1"}\n\n',
    });
    const deltas: string[] = [];
    const run = streamAssistantChat(
      { conversationId: 'conv-sonim', sessionId: 'sess-sonim', messages: [{ role: 'user', text: 'Salut' }] },
      (ev) => {
        if (ev.type === 'delta') deltas.push(ev.text);
      },
      { fetchImpl: bufferedFetch },
    );
    expect(await run.finished).toBe('done');
    expect(deltas).toEqual(['Bonjour']);
  });
});

describe('Zayrovi Extracted Sans — parité de la source web et du mobile', () => {
  function readFontMetrics(relPath: string): {
    numGlyphs: number; usWeightClass: number; version: string; family: string;
    unitsPerEm: number; ascender: number; descender: number; lineGap: number;
    gposSha256: string; cff: boolean; variable: boolean;
  } {
    const buf = readFileSync(path.join(ROOT, relPath));
    const numTables = buf.readUInt16BE(4);
    let numGlyphs = 0;
    let usWeightClass = 0;
    let headOffset = 0;
    let hheaOffset = 0;
    let nameTableOffset = 0;
    let nameTableStorageOffset = 0;
    let cff = false;
    let variable = false;
    let gposSha256 = '';
    for (let i = 0; i < numTables; i++) {
      const rec = 12 + i * 16;
      const tag = buf.toString('ascii', rec, rec + 4);
      const offset = buf.readUInt32BE(rec + 8);
      if (tag === 'maxp') numGlyphs = buf.readUInt16BE(offset + 4);
      if (tag === 'OS/2') usWeightClass = buf.readUInt16BE(offset + 4);
      if (tag === 'head') headOffset = offset;
      if (tag === 'hhea') hheaOffset = offset;
      if (tag === 'name') {
        nameTableOffset = offset;
        nameTableStorageOffset = buf.readUInt16BE(offset + 4);
      }
      if (tag === 'CFF ') cff = true;
      if (tag === 'fvar') variable = true;
      if (tag === 'GPOS') {
        const length = buf.readUInt32BE(rec + 12);
        gposSha256 = createHash('sha256').update(buf.subarray(offset, offset + length)).digest('hex');
      }
    }
    const names = new Map<number, string>();
    const nameCount = buf.readUInt16BE(nameTableOffset + 2);
    for (let i = 0; i < nameCount; i++) {
      const rec = nameTableOffset + 6 + i * 12;
      const platformId = buf.readUInt16BE(rec);
      const nameId = buf.readUInt16BE(rec + 6);
      if (![1, 2, 5, 16].includes(nameId)) continue;
      const length = buf.readUInt16BE(rec + 8);
      const stringOffset = buf.readUInt16BE(rec + 10);
      const value = Buffer.from(buf.subarray(nameTableOffset + nameTableStorageOffset + stringOffset, nameTableOffset + nameTableStorageOffset + stringOffset + length));
      const decoded = platformId === 0 || platformId === 3
        ? value.swap16().toString('utf16le').replace(/\0/g, '')
        : value.toString('ascii').replace(/\0/g, '');
      if (!names.has(nameId) || platformId === 0 || platformId === 3) names.set(nameId, decoded);
    }
    return {
      numGlyphs, usWeightClass, version: names.get(5) ?? '', family: names.get(16) ?? names.get(1) ?? '',
      unitsPerEm: buf.readUInt16BE(headOffset + 18),
      ascender: buf.readInt16BE(hheaOffset + 4), descender: buf.readInt16BE(hheaOffset + 6), lineGap: buf.readInt16BE(hheaOffset + 8),
      gposSha256, cff, variable,
    };
  }

  it('embarque les poids et largeurs observés issus du WOFF2 extrait, avec métriques verticales et GPOS conservés', () => {
    const build = JSON.parse(readFileSync(path.resolve(ROOT, '../../assets/fonts/zayrovi-extracted-fonts.json'), 'utf8'));
    const instances = [
      [400, 'Regular', 102.5], [520, 'Medium', 102.5], [650, 'SemiBold', 102.5],
      [700, 'Bold', 102.5], [520, 'Heading', 112.5],
    ] as const;
    for (const [weight, subfamily, width] of instances) {
      const relative = `assets/fonts/ZayroviExtracted-${subfamily}.ttf`;
      const bytes = readFileSync(path.join(ROOT, relative));
      const record = build.static_instances.find((entry: { file: string }) => entry.file === `apps/mobile/${relative}`);
      expect(record).toBeTruthy();
      expect(record.width).toBe(width);
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(record.sha256);
      expect(bytes.equals(readFileSync(path.resolve(ROOT, `../../assets/fonts/ZayroviExtracted-${subfamily}.ttf`)))).toBe(true);
      expect(readFontMetrics(relative)).toMatchObject({
        numGlyphs: 438, usWeightClass: weight, version: 'Version 1.700', family: 'Zayrovi Extracted Sans',
        unitsPerEm: 1000, ascender: 964, descender: -250, lineGap: 0,
        gposSha256: record.gpos.sha256, cff: false, variable: false,
      });
    }
    expect(existsSync(path.join(ROOT, 'assets/fonts/NotoSansArabic-Regular.ttf'))).toBe(true);
    expect(existsSync(path.join(ROOT, 'assets/fonts/NotoSansArabic-Bold.ttf'))).toBe(true);
  });

  it('AYWEBs garde la carte compacte pour le mode interactif et l’image pleine largeur pour la confirmation', () => {
    const src = readFileSync(path.join(ROOT, 'src/features/aywebs/AddToCartSheet.tsx'), 'utf8');
    expect(src).toContain('productBand:');
    expect(src).toContain('productCard:');
    expect(src).toMatch(/productThumb:\s*\{\s*width:\s*92,\s*height:\s*92/);
    expect(src).toContain('capturePhoto:');
    expect(src).toContain('aywebs-sheet-purchase-footer');
    expect(src).toContain('<SalePrice');
    // Plus de seconde feuille : la feuille se ferme, le navigateur propose « Voir le panier ».
    expect(src).not.toContain('aywebs-sheet-success');
    const browser = readFileSync(path.join(ROOT, 'app/aywebs/browser.tsx'), 'utf8');
    expect(browser).toContain("router.push('/panier')");
  });

  it('affiche SizeSheet en feuille compacte du bas (AppSheet presentation="bottom") sans boîte lavande', () => {
    const ficheSrc = readFileSync(path.join(ROOT, 'src/features/product/ProductFiche.tsx'), 'utf8');
    const startIdx = ficheSrc.indexOf('function SizeSheet(');
    const endIdx = ficheSrc.indexOf('function CartReservedSheet(', startIdx);
    const sizeSheetBlock = ficheSrc.slice(startIdx, endIdx);
    expect(sizeSheetBlock).toContain('<AppSheet');
    expect(sizeSheetBlock).toContain('presentation="bottom"');
    expect(sizeSheetBlock).not.toContain('sheetTop');
    expect(sizeSheetBlock).not.toContain('recommendBanner');
  });
});

/**
 * ZAYROVI Board Generator v1 — plugin Figma (يُلصق داخل Figma ثم Run).
 * يرسم أوتوماتيكياً: لوحة ألوان الهوية + 3 شاشات من ZAYROVI Workspaces
 * (القفل · كاطالوغ ال12 مساحة · الطلبيات) بنفس tokens الكونسول Native.
 * زر التشغيل في يد المالك — الكود يرسم، Figma تحفظ، والنسخة الجديدة تعاود Run.
 */

const HEX = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return {r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255};
};

const ACCENT = HEX('#0866FF');
const NAVY = HEX('#0b1530');
const BG = HEX('#eef2fa');
const WHITE = HEX('#ffffff');
const INK = HEX('#12244a');
const MUTED = HEX('#5f6f95');
const OK = HEX('#17a34a');
const CARD = HEX('#dbe3f4');

const solid = (color, opacity) => {
  const paint = {type: 'SOLID', color};
  return opacity === undefined ? [paint] : [{...paint, opacity}];
};

const mkText = (chars, size, weight, color, opacity) => {
  const t = figma.createText();
  try {
    t.fontName = {family: 'Inter', style: weight};
  } catch (e) {
    t.fontName = {family: 'Inter', style: 'Regular'};
  }
  t.characters = chars;
  t.fontSize = size;
  t.fills = solid(color, opacity);
  return t;
};

const mkFrame = (name, w, h, fill, radius) => {
  const f = figma.createFrame();
  f.name = name;
  f.resize(w, h);
  f.cornerRadius = radius;
  f.fills = fill;
  return f;
};

const vertical = (f, gap, padX, padY) => {
  f.layoutMode = 'VERTICAL';
  f.primaryAxisSizingMode = 'AUTO';
  f.counterAxisSizingMode = 'AUTO';
  f.itemSpacing = gap;
  f.paddingLeft = padX;
  f.paddingRight = padX;
  f.paddingTop = padY;
  f.paddingBottom = padY;
  return f;
};

const chip = (chars, bgPaint, fg) => {
  const c = vertical(figma.createFrame(), 0, 10, 5);
  c.cornerRadius = 10;
  c.fills = bgPaint;
  c.appendChild(mkText(chars, 10.5, 'Bold', fg));
  return c;
};

const fonts = ['Regular', 'Medium', 'Bold', 'Semi Bold'].map(async (style) => {
  try { await figma.loadFontAsync({family: 'Inter', style}); } catch (e) { /* fallback Regular */ }
});

(async () => {
  await Promise.all(fonts);
  figma.currentPage.name = 'ZAYROVI Board v1';

  /* ── 1) لوحة الهوية ── */
  const palette = vertical(mkFrame('ZAYROVI — الهوية', 8, 8, WHITE, 0), 14, 18, 18);
  palette.appendChild(mkText('ZAYROVI — ألوان الهوية', 16, 'Bold', INK));
  const swatches = vertical(figma.createFrame(), 10, 0, 0);
  swatches.layoutMode = 'HORIZONTAL';
  for (const [label, color, text] of [
    ['ACCENT 0866FF', ACCENT, WHITE], ['NAVY 0b1530', NAVY, WHITE],
    ['BG eef2fa', BG, INK], ['INK 12244a', INK, WHITE],
    ['MUTED 5f6f95', MUTED, WHITE], ['OK 17a34a', OK, WHITE],
  ]) {
    const sw = vertical(figma.createFrame(), 4, 12, 12);
    sw.cornerRadius = 12;
    sw.fills = solid(color);
    sw.appendChild(mkText(label, 10.5, 'Bold', text));
    swatches.appendChild(sw);
  }
  palette.appendChild(swatches);

  /* ── 2) شاشة القفل ── */
  const lock = mkFrame('1 · Verrouillage', 300, 620, solid(NAVY), 28);
  lock.layoutMode = 'VERTICAL';
  lock.primaryAxisSizingMode = 'FIXED';
  lock.counterAxisSizingMode = 'FIXED';
  lock.primaryAxisAlignItems = 'CENTER';
  lock.counterAxisAlignItems = 'CENTER';
  lock.itemSpacing = 18;
  const lockCol = vertical(figma.createFrame(), 18, 0, 0);
  lockCol.counterAxisAlignItems = 'CENTER';
  lockCol.appendChild(mkText('Mercredi 2 décembre', 18, 'Medium', WHITE, 0.85));
  lockCol.appendChild(mkText('20:40', 64, 'Bold', WHITE));
  const avatar = figma.createEllipse();
  avatar.resize(84, 84);
  avatar.fills = solid(WHITE, 0.28);
  lockCol.appendChild(avatar);
  lockCol.appendChild(mkText('Workspace démo', 19, 'Bold', WHITE));
  const dotRow = vertical(figma.createFrame(), 6, 0, 0);
  dotRow.layoutMode = 'HORIZONTAL';
  dotRow.counterAxisAlignItems = 'CENTER';
  const dot = figma.createEllipse();
  dot.resize(9, 9);
  dot.fills = solid(OK);
  dotRow.appendChild(dot);
  dotRow.appendChild(mkText('Système opérationnel', 13, 'Medium', WHITE, 0.9));
  lockCol.appendChild(dotRow);
  const pill = vertical(mkFrame('champ', 8, 8, solid(WHITE, 0.22), 30), 0, 26, 14);
  pill.appendChild(mkText('••••••••', 15, 'Medium', WHITE, 0.9));
  lockCol.appendChild(pill);
  const out = vertical(mkFrame('sortir', 8, 8, solid(WHITE, 0.14), 26), 0, 26, 13);
  out.appendChild(mkText('Fermer la session', 14.5, 'Semi Bold', WHITE));
  lockCol.appendChild(out);
  lockCol.appendChild(mkText('build 6e9ba06 · 2026-12-02T18:32Z', 10.5, 'Medium', WHITE, 0.55));
  lock.appendChild(lockCol);

  /* ── 3) كاطالوغ ال12 مساحة ── */
  const home = mkFrame('2 · ZAYROVI Workspaces', 300, 620, solid(BG), 28);
  home.layoutMode = 'VERTICAL';
  home.primaryAxisSizingMode = 'FIXED';
  home.counterAxisSizingMode = 'FIXED';
  home.itemSpacing = 10;
  home.paddingLeft = 12; home.paddingRight = 12; home.paddingTop = 14; home.paddingBottom = 14;
  const head = vertical(figma.createFrame(), 2, 14, 12);
  head.cornerRadius = 16; head.fills = solid(WHITE);
  head.appendChild(mkText('ZAYROVI Workspaces', 16, 'Bold', INK));
  head.appendChild(mkText('Workspace démo · build 6e9ba06', 10.5, 'Medium', MUTED));
  home.appendChild(head);
  const health = vertical(figma.createFrame(), 0, 14, 11);
  health.cornerRadius = 16; health.fills = solid(WHITE);
  health.layoutMode = 'HORIZONTAL'; health.counterAxisAlignItems = 'CENTER'; health.itemSpacing = 8;
  const dot2 = figma.createEllipse(); dot2.resize(9, 9); dot2.fills = solid(OK);
  health.appendChild(dot2);
  health.appendChild(mkText('Système opérationnel', 13, 'Semi Bold', INK));
  home.appendChild(health);
  for (const [code, label, live, hint] of [
    ['WS01', 'Command Center', true, 'Tableau de bord'],
    ['WS02', 'Commerce', true, 'Commandes'],
    ['WS03', 'Finance', true, 'Rapports financiers'],
    ['WS04', 'Catalogue', false, 'Géré depuis la console web (/admin)'],
  ]) {
    const card = vertical(figma.createFrame(), 6, 14, 12);
    card.cornerRadius = 16; card.fills = solid(WHITE);
    const top = vertical(figma.createFrame(), 8, 0, 0);
    top.layoutMode = 'HORIZONTAL'; top.counterAxisAlignItems = 'CENTER';
    top.appendChild(mkText(code, 11.5, 'Bold', ACCENT));
    top.appendChild(mkText(label, 14.5, 'Bold', INK));
    top.appendChild(chip(live ? 'natif' : 'web', live ? solid(HEX('#e3eeff')) : solid(HEX('#f1f3f8')), live ? ACCENT : MUTED));
    card.appendChild(top);
    card.appendChild(mkText(hint, 11.5, 'Regular', MUTED));
    home.appendChild(card);
  }

  /* ── 4) شاشة الطلبيات ── */
  const orders = mkFrame('3 · Commandes', 300, 620, solid(BG), 28);
  orders.layoutMode = 'VERTICAL';
  orders.primaryAxisSizingMode = 'FIXED';
  orders.counterAxisSizingMode = 'FIXED';
  orders.itemSpacing = 10;
  orders.paddingLeft = 12; orders.paddingRight = 12; orders.paddingTop = 14; orders.paddingBottom = 14;
  const ohead = vertical(figma.createFrame(), 2, 14, 12);
  ohead.cornerRadius = 16; ohead.fills = solid(WHITE);
  ohead.appendChild(mkText('Commandes', 16, 'Bold', INK));
  ohead.appendChild(mkText('WS02 · Commerce — données live', 10.5, 'Medium', MUTED));
  orders.appendChild(ohead);
  for (const [ref, amount, status, date, ok] of [
    ['#ZV-2451', '1 240,00 TND', 'VALIDÉE', '02/12 18:04', true],
    ['#ZV-2450', '310,50 TND', 'EN_COURS', '02/12 16:47', false],
    ['#ZV-2449', '2 980,00 TND', 'VALIDÉE', '02/12 12:31', true],
  ]) {
    const card = vertical(figma.createFrame(), 8, 14, 12);
    card.cornerRadius = 16; card.fills = solid(WHITE);
    const top = vertical(figma.createFrame(), 8, 0, 0);
    top.layoutMode = 'HORIZONTAL'; top.counterAxisAlignItems = 'CENTER';
    const refT = mkText(ref, 14, 'Bold', INK);
    top.appendChild(refT);
    top.appendChild(chip(status, ok ? solid(HEX('#e7f6ec')) : solid(HEX('#fdf1e7')), ok ? OK : HEX('#b45309')));
    card.appendChild(top);
    const bottom = vertical(figma.createFrame(), 8, 0, 0);
    bottom.layoutMode = 'HORIZONTAL'; bottom.counterAxisAlignItems = 'CENTER'; bottom.primaryAxisAlignItems = 'SPACE_BETWEEN';
    bottom.appendChild(mkText(amount, 13, 'Bold', INK));
    bottom.appendChild(mkText(date, 11, 'Regular', MUTED));
    card.appendChild(bottom);
    orders.appendChild(card);
  }

  const row = vertical(figma.createFrame(), 26, 0, 0);
  row.layoutMode = 'HORIZONTAL';
  row.appendChild(lock);
  row.appendChild(home);
  row.appendChild(orders);
  const column = vertical(figma.createFrame(), 30, 0, 0);
  column.appendChild(palette);
  column.appendChild(row);
  figma.currentPage.appendChild(column);
  figma.viewport.scrollAndZoomIntoView([column]);
  figma.closePlugin('✓ Board ZAYROVI v1 انرسم — 3 شاشات + الهوية');
})();

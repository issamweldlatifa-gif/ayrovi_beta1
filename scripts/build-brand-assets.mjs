/** Canonical identity master -> web/native vectors and icons. No database writes.
 *
 * v10 (05 Dec 2026) — « a. » : yellow disc #FBB80F, black « a » (annulus ring + stem)
 * + pupil dot that ANIMATES in the loading screens (owner's exact SVG geometry from
 * zayrovi-loading.html / zayrovi-page-loading-focus.html). One master
 * (assets/brand/zayrovi-2026-11/logo.json):
 *  - light : ink parts   (site and app headers, auth screens, documents, on yellow/light);
 *  - dark  : white parts (black bands: og, e-mail, splash tiles);
 *  - mono  : ONE-colour silhouette with knocked-out counters (alpha masks: Android
 *            notification + themed icons, one-colour print).
 * The v9 « Za. » mark is RETIRED everywhere (owner: « يتحذف شعار z و a » — the new a.
 * is the only mark, application + site + team).
 */
import fs from 'node:fs';
import sharp from 'sharp';

const dir = 'assets/brand/zayrovi-2026-11';
const master = JSON.parse(fs.readFileSync(`${dir}/logo.json`, 'utf8'));
const { logo, colors } = master;
export const VERSION = master.version; // cache-busting query for every public logo URL: ?v=<version>
const { yellow: YELLOW, ink: INK, white: WHITE } = colors;
const TRACK = '#E5E5E5';
const num = (n, digits = 4) => Number(n.toFixed(digits));

// ---- Placement helpers -----------------------------------------------------------------------------------
/** Transform centring the mark (disc r = logo.width/2 = 130) so its disc has radius `radius` in a box. */
const fitMark = (box, radius) => `translate(${num(box / 2 - radius)} ${num(box / 2 - radius)}) scale(${num(radius / (logo.width / 2), 9)})`;

/** The mark body. tone: 'light' (ink parts) | 'dark' (white parts) | a colour string (one-colour silhouette). */
/** withPupil=false: the mark WITHOUT its eye — the RN brand entrance overlays the ANIMATED pupil on it (v10.4: the device drops the mark's Svg, the image renders always). */
const markBody = (tone = 'light', transform = '', withPupil = true) => {
  if (tone !== 'light' && tone !== 'dark') {
    return `<g${transform ? ` transform="${transform}"` : ''}><path fill="${tone}" fill-rule="evenodd" d="${logo.mono}"/></g>`;
  }
  const ink = tone === 'dark' ? WHITE : INK;
  return `<g${transform ? ` transform="${transform}"` : ''}>`
    + `<path fill="${YELLOW}" d="${logo.disc}"/>`
    + `<path fill="${ink}" fill-rule="evenodd" d="${logo.ring}"/>`
    + `<path fill="${ink}" d="${logo.stem}"/>`
    + (withPupil ? `<path fill="${ink}" d="${logo.pupil}"/>` : '')
    + `</g>`;
};
const logoBody = markBody; // v10: the full logo IS the mark (single round symbol)

const svg = (w, h, body, title = 'ZAYROVI') => `<svg xmlns="http://www.w3.org/2000/svg" width="${num(w, 2)}" height="${num(h, 2)}" viewBox="0 0 ${num(w, 2)} ${num(h, 2)}" role="img" aria-label="ZAYROVI"><title>${title}</title>${body}</svg>\n`;
const rect = (w, h, color, rx = 0) => (color ? `<rect width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ''} fill="${color}"/>` : '');
/** Square tile with the mark: the disc has radius `radius` × size; `tone` per markBody. */
const markTile = (size, { radius, background = null, tone = 'light', round = false, rx = 0, pupil = true }) =>
  svg(size, size, (round ? `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${background}"/>` : rect(size, size, background, rx)) + markBody(tone, fitMark(size, radius * size), pupil), 'a.');

const writePng = async (file, input, width, height = width) => {
  fs.mkdirSync(file.substring(0, file.lastIndexOf('/')), { recursive: true });
  await sharp(Buffer.from(input), { density: 72 }).resize(width, height, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 }).toFile(file);
};

// ---- Native splash geometry --------------------------------------------------------------------------------
// expo-splash-screen draws a square `imageWidth` dp image centred on a flat black background. The mark is round:
// its share of that square's width. BrandEntrance redraws it at exactly this size for a seamless handoff.
const SPLASH_SHARE = 0.86;
const appJson = JSON.parse(fs.readFileSync('apps/mobile/app.json', 'utf8'));
const splashPlugin = appJson.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-splash-screen')[1];
for (const bg of [splashPlugin.backgroundColor, splashPlugin.dark?.backgroundColor, appJson.expo.android.adaptiveIcon.backgroundColor])
  if (String(bg).toUpperCase() !== YELLOW) throw new Error(`app.json: launch background ${bg} must be ${YELLOW} (the owner's yellow page, 05:22)`);
const splashWidth = num(splashPlugin.imageWidth * SPLASH_SHARE, 2);
const SPLASH = { imageWidth: splashPlugin.imageWidth, share: SPLASH_SHARE, width: splashWidth, height: splashWidth };

// Loading ring: 136 box, ring r = 65 (track 4, arc 6). The mark's disc has radius 52 -> 10 px clear of the arc.
const BOOT_MARK_RADIUS = 52;
const BOOT_TRANSFORM = fitMark(136, BOOT_MARK_RADIUS);

// ---- Social icon (account avatar): the mark ALONE — no tile, no surround (owner 05:22) ----------------------
const SOCIAL = { radius: 0.5, width: 260, height: 260 };

// ---- Generated TypeScript (client + native share one file) -------------------------------------------------
const ts = `/** GENERATED from assets/brand/zayrovi-2026-11/logo.json (v${VERSION}, « a. ») by npm run brand:build — do not edit.
 * Geometry only: the colours live in the design tokens (ZAYROVI yellow #FBB80F for the mark, ink, white).
 * Owner's master 05/12/2026: disc + ring (evenodd annulus) + stem + pupil (animatable in loading screens).
 * The v9 « Za. » is retired. */
export const BRAND_LOGO = ${JSON.stringify({ width: logo.width, height: logo.height, viewBox: logo.viewBox, disc: logo.disc, ring: logo.ring, stem: logo.stem, pupil: logo.pupil, mono: logo.mono }, null, 2)} as const;
/** The mark (v10 « a. ») — disc r = 130 in a 260 box, centre 130. */
export const BRAND_MARK = ${JSON.stringify({ width: logo.width, height: logo.height, viewBox: logo.viewBox, disc: logo.disc, ring: logo.ring, stem: logo.stem, pupil: logo.pupil, mono: logo.mono }, null, 2)} as const;
/** Loading ring (136 box): the mark's disc has radius ${BOOT_MARK_RADIUS}. */
export const BOOT_MARK_TRANSFORM = '${BOOT_TRANSFORM}';
/** Social icon (account avatar): the mark alone — no tile (owner 05:22 « ليس هناك حول ايقونة أي سواد »). */
export const SOCIAL_ICON = ${JSON.stringify({ radius: 0.5, width: 260, height: 260 })} as const;
/** Native splash geometry (app.json expo-splash-screen, black background, dark master), in dp. */
export const SPLASH_LOGO = ${JSON.stringify(SPLASH)} as const;
`;
for (const file of ['client/src/design/brandSymbol.ts', 'apps/mobile/src/design/brandSymbol.ts']) fs.writeFileSync(file, ts);
fs.rmSync('apps/mobile/src/design/brandWordmark.ts', { force: true });

// ---- Web (client/public/media) -----------------------------------------------------------------------------
const media = 'client/public/media';
const logoSvg = (tone) => svg(logo.width, logo.height, markBody(tone), 'a.');
fs.writeFileSync(`${media}/logo-zayrovi-logo-light.svg`, logoSvg('light'));
fs.writeFileSync(`${media}/logo-zayrovi-logo-dark.svg`, logoSvg('dark'));
fs.writeFileSync(`${media}/logo-zayrovi-mark.svg`, svg(logo.width, logo.height, markBody('light'), 'a.'));
// Historical file names (stored interface configs, old pages): same official mark, by surface tone.
for (const [tone, surface] of [['black', 'light'], ['white', 'dark']]) {
  fs.writeFileSync(`${media}/logo-zayrovi-wordmark-${tone}.svg`, logoSvg(surface));
  for (const suffix of ['', '-violet']) fs.writeFileSync(`${media}/logo-zayrovi-lockup-${tone}${suffix}.svg`, logoSvg(surface));
  await writePng(`${media}/logo-zayrovi-lockup-${tone}-violet.png`, logoSvg(surface), 1200, Math.round((1200 / logo.width) * logo.height));
}
// Official account avatar = the mark alone (yellow disc + ink a), transparent around — no tile.
fs.writeFileSync(`${media}/logo-zayrovi-avatar.svg`, markTile(512, { radius: 0.5 }));
// Browser tab favicon: the mark alone, transparent (the disc fills the tile).
fs.writeFileSync(`${media}/logo-zayrovi-icon.svg`, markTile(512, { radius: 0.5 }));
fs.writeFileSync(`${media}/logo-zayrovi-loading.svg`, svg(136, 136,
  `<style>.arc{transform-origin:68px 68px;animation:turn 1100ms linear infinite}@keyframes turn{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.arc{animation:none}}</style><circle cx="68" cy="68" r="65" fill="none" stroke="${TRACK}" stroke-width="4"/><path class="arc" d="M 68 3 A 65 65 0 0 1 129.08 45.77" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` + markBody('light', BOOT_TRANSFORM)));
// Small square symbol (account, assistant, app header fallback): the mark, transparent.
await writePng(`${media}/logo-zayrovi.png`, markTile(512, { radius: 0.47 }), 512);
await writePng(`${media}/logo-zayrovi-light.png`, markTile(512, { radius: 0.47 }), 512);
// PWA icons: the mark alone, transparent corners. apple-touch: the mark on its own yellow (iOS forbids alpha).
for (const [name, size] of [['192', 192], ['512', 512]])
  await writePng(`${media}/logo-zayrovi-${name}.png`, markTile(size, { radius: 0.5 }), size);
await writePng(`${media}/logo-zayrovi-apple-touch.png`, markTile(180, { radius: 0.5, background: YELLOW }), 180);
// Social share card (og:image / twitter:image): 1200 × 630, black, dark master centred.
const og = svg(1200, 630, rect(1200, 630, INK) + markBody('dark', `translate(${num((1200 - 260 * 0.9) / 2)} ${num((630 - 260 * 0.9) / 2)}) scale(${num(0.9, 2)})`), 'ZAYROVI');
await writePng(`${media}/og-zayrovi.png`, og, 1200, 630);

// E-mail header band (black): the dark master, background baked in. Shown at 40 px high -> drawn at 3x.
const mailH = 120, mailW = mailH;
await writePng(`${media}/logo-zayrovi-email-dark.png`, svg(mailW, mailH, rect(mailW, mailH, INK) + markBody('dark', fitMark(mailW, mailW * 0.36)), 'ZAYROVI'), mailW, mailH);

// ---- Server documents (invoices): inline SVG strings, no network, printable --------------------------------
const inline = (tone, height) => svg(height, height, '', 'ZAYROVI')
  .replace(/viewBox="[^"]*"/, `viewBox="${logo.viewBox}"`).replace('</svg>', `${markBody(tone)}</svg>`).trim();
fs.mkdirSync('shared', { recursive: true });
fs.writeFileSync('shared/brandLogo.generated.ts', `// GENERATED from assets/brand/zayrovi-2026-11/logo.json (v${VERSION}, « a. ») by npm run brand:build — do not edit.
/** Official logo as inline SVG for server documents. light = on light (ink parts), dark = on black (white parts). */
export const BRAND_LOGO_VERSION = ${JSON.stringify(VERSION)};
export const BRAND_LOGO_SVG = ${JSON.stringify({ light: inline('light', 40), dark: inline('dark', 40) }, null, 2)} as const;
/** Public path of the e-mail header image (black band, dark master), 40 px high in the template. */
export const BRAND_LOGO_EMAIL = ${JSON.stringify({ path: `/media/logo-zayrovi-email-dark.png?v=${VERSION}`, width: 40, height: 40 })} as const;
`);

// ---- Expo (apps/mobile/assets/images) ----------------------------------------------------------------------
const expo = 'apps/mobile/assets/images';
for (const [name, size, body] of [
  ['icon', 1024, markTile(1024, { radius: 0.5 })],                                        // the mark alone, transparent corners
  ['adaptive-icon', 1024, markTile(1024, { radius: 0.30 })],                              // foreground, transparent (bg #FBB80F)
  ['adaptive-icon-monochrome', 1024, markTile(1024, { radius: 0.30, tone: WHITE })],      // Android 13 themed icon (alpha)
  ['notification-icon', 96, markTile(96, { radius: 0.38, tone: WHITE })],                 // status bar: alpha-only, white
  ['favicon', 64, markTile(64, { radius: 0.5 })],
  ['splash-icon', 1024, markTile(1024, { radius: 0.43 })],                                // on #FBB80F (app.json)
  ['splash-icon-dark', 1024, markTile(1024, { radius: 0.43 })],
  ['splash-icon-mark', 1024, markTile(1024, { radius: 0.5, pupil: false })],              // v10.4: the RN splash's STATIC mark (no eye, disc fills the tile like the inline Svg did) — BrandEntrance overlays the moving pupil on the image (the Svg mark dropped on the owner's device)             // v10.4: the RN splash's STATIC mark (no eye) — BrandEntrance overlays the moving pupil on the image (the Svg mark dropped on the owner's device)
]) await writePng(`${expo}/${name}.png`, body, size);

// ---- Capacitor inputs (android/ is generated from these by npm run android:assets) -------------------------
await writePng('assets/icon.png', markTile(1024, { radius: 0.5 }), 1024);
for (const name of ['splash', 'splash-dark']) await writePng(`assets/${name}.png`, markTile(2732, { radius: 0.3, background: YELLOW }), 2732);

// ---- Static boot screens in client/index.html (same master as main.tsx) ------------------------------------
// Guard only: the boot screens live inline in index.html (owner's splash + focus models, written by hand) and
// draw from the SAME geometry; this build verifies the file still carries them.
const htmlPath = 'client/index.html';
const html = fs.readFileSync(htmlPath, 'utf8');
if (!html.includes('data-brand="zayrovi-boot"')) throw new Error('client/index.html: boot splash (data-brand="zayrovi-boot") missing — re-sync with the v10 master.');
console.log(`zayrovi v${VERSION} « a. »: mark (light/dark), avatar (mark alone), favicon, loading, PWA + og, Expo icons/splash (yellow page, ink mark) and Capacitor inputs generated.`);

/**
 * Logo v10 « a. » (05/12/2026) — the owner's NEW official mark, replacing « Za. » (v9) EVERYWHERE
 * (application, site, team): « شعار جديد ... شعار z و a يتحذف ». A yellow disc #FBB80F, a heavy black
 * « a » (annulus ring + rectangular stem) and a pupil dot that ANIMATES in the loading screens.
 *
 * The geometry is the owner's EXACT SVG (his zayrovi-loading.html / zayrovi-page-loading-focus.html,
 * viewBox -130..130), transposed 1:1 into the 260-box master (assets/brand/zayrovi-2026-11/logo.json).
 * His TWO loading screens live verbatim inline in client/index.html.
 *
 * Pins:
 *   1. ONE master shared by web / native / static boot / server documents (mobile copy identical);
 *   2. the owner's geometry, pinned contour by contour, with the derived stroke and containment rules;
 *   3. light / dark renderings and the historical file names; the retired logos are deleted for good;
 *   4. the owner's two loading screens (splash pop + look, focus draw + stem + look + breathe),
 *      reduced-motion = static full mark;
 *   5. placements v10 (nav, footer, admin, account, auth, e-mails, invoices, meta) and the SHIPPED
 *      pixels of every raster: centring, flat black tiles, Android safe zones, alpha masks.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, test } from "vitest";
import { BRAND_LOGO, BRAND_MARK, BOOT_MARK_TRANSFORM, SOCIAL_ICON, SPLASH_LOGO } from "../client/src/design/brandSymbol";
import { BRAND_LOGO_EMAIL, BRAND_LOGO_SVG } from "../shared/brandLogo.generated";

const masterDir = "assets/brand/zayrovi-2026-11";
const master = JSON.parse(fs.readFileSync(`${masterDir}/logo.json`, "utf8"));
const read = (file: string) => fs.readFileSync(file, "utf8");
const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const file = path.join(dir, e.name);
    return e.isDirectory() ? (e.name === "node_modules" ? [] : walk(file)) : [file];
  });
const INK = "#0A0A0A";
const WHITE = "#FFFFFF";
const YELLOW = "#FBB80F";

/** Contour openings of the RETIRED logos: enough to recognise them, not the drawings themselves. */
const RETIRED = {
  "heart-handshake v6": "M543.29 86.58C544.32 87.5 545.34 88.43 546.4 89.38",
  "Z 2026-10": "M 1537.9 0.4 C 1531.9 0.6 1484.5 3.1 1466.9 4.2",
  "zebra Z v7": "M806 0C807 0 807 0 808 0C808 0 809 0 809 0C810 0 811 0 811 0C812 0 812",
  "zebra Z v7 solid": "M147.02 0L834.85 0A127.59 127.59 0 0 1 929.92 212.68",
  "v9 ring « Za. »": "M985.8 618.4A500 500 0 1 0",
  "v9 a": "M1153.2 715.7C1089.0 709.4",
  "v9 dot": "M1470.2 653.3A58.2 58.2 0 1 0",
};

type Pick = (r: number, g: number, b: number, a: number) => boolean;
const yellow: Pick = (r, g, b, a) => r > 200 && g > 130 && g < 210 && b < 90 && a > 160;
const white: Pick = (r, g, b, a) => r > 160 && g > 160 && b > 160 && a > 160;

async function mask(input: string | Buffer, pick: Pick) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let left = info.width, top = info.height, right = -1, bottom = -1;
  const m = Buffer.alloc(info.width * info.height);
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      if (pick(data[i], data[i + 1], data[i + 2], data[i + 3])) {
        m[y * info.width + x] = 255;
        left = Math.min(left, x); top = Math.min(top, y);
        right = Math.max(right, x); bottom = Math.max(bottom, y);
      }
    }
  expect(right).toBeGreaterThan(left);
  return { m, data, info, box: { left, top, right, bottom } };
}
async function normalised(input: string | Buffer, pick: Pick) {
  const { m, info, box } = await mask(input, pick);
  return sharp(m, { raw: { width: info.width, height: info.height, channels: 1 } })
    .extract({ left: box.left, top: box.top, width: box.right - box.left + 1, height: box.bottom - box.top + 1 })
    .resize(160, 100, { fit: "fill" }).raw().toBuffer();
}
/** The yellow parts of the v10 mark = the disc as PAINTED: ink parts drawn OVER it. */
const reference = () => {
  const vb = BRAND_LOGO.viewBox;
  const [, , w, h] = vb.split(" ").map(Number);
  const body = `<path fill="${YELLOW}" d="${BRAND_LOGO.disc}"/><path fill="${INK}" fill-rule="evenodd" d="${BRAND_LOGO.ring}"/>`
    + `<path fill="${INK}" d="${BRAND_LOGO.stem}"/><path fill="${INK}" d="${BRAND_LOGO.pupil}"/>`;
  return normalised(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w / 2)}" height="${Math.round(h / 2)}" viewBox="${vb}">${body}</svg>`), yellow);
};
const iou = (a: Buffer, b: Buffer) => {
  let union = 0, inter = 0;
  for (let i = 0; i < a.length; i++) {
    const p = a[i] > 128, q = b[i] > 128;
    if (p || q) union++;
    if (p && q) inter++;
  }
  return inter / union;
};

describe("v10 « a. » — master, sources and the retired logos", () => {
  test("the owner's ONE master is shared across web, native, boot and documents", () => {
    expect(master.version).toBe("10.1");
    expect(master.colors).toMatchObject({ yellow: YELLOW, ink: INK, white: WHITE });
    // Every contour of the generated module comes verbatim from the master.
    for (const key of ["disc", "ring", "stem", "pupil", "mono"] as const)
      expect(BRAND_LOGO[key]).toBe(master.logo[key]);
    // BRAND_MARK = the full logo (v10: the logo IS the round mark) — same object, field for field.
    expect(BRAND_MARK).toEqual(BRAND_LOGO);
    // The native client consumes the very same generated file.
    expect(read("apps/mobile/src/design/brandSymbol.ts")).toBe(read("client/src/design/brandSymbol.ts"));
    // The static boot splash draws the owner's mark inline (his exact pupil placement).
    expect(read("client/index.html")).toContain(`<circle class="pupil" cx="7.9" cy="9.7" r="16.7"/>`);
    // Server documents inline both tones with the ring contour.
    for (const tone of ["light", "dark"] as const) expect(BRAND_LOGO_SVG[tone]).toContain(`d="${BRAND_LOGO.ring}"`);
    // The system yellow followed the new master.
    expect(read("apps/mobile/src/design/tokens.generated.ts")).toContain(`yellow: "${YELLOW}"`);
    expect(read("client/src/design/editorial/tokens.generated.css")).toContain(`--ay-e-brand-yellow: ${YELLOW};`);
  });

  test("the owner's exact geometry: disc, annulus ring, stem, pupil — derived from his stroke model", () => {
    // His mark(): circle r130 yellow + circle r55 stroke 39.6 black + stem polygon + pupil r16.7 at (7.9, 9.7).
    expect(BRAND_LOGO.disc).toBe("M0 130a130 130 0 1 0 260 0a130 130 0 1 0 -260 0Z");
    expect(BRAND_LOGO.ring).toBe("M130 55.2a74.8 74.8 0 1 0 .01 0ZM130 94.8a35.2 35.2 0 1 1 -.01 0Z");
    expect(BRAND_LOGO.stem).toBe("M169.6 90.4 205 70.2 205 204.8 169.6 204.8Z");
    expect(BRAND_LOGO.pupil).toBe("M121.2 139.7a16.7 16.7 0 1 0 33.4 0a16.7 16.7 0 1 0 -33.4 0Z");
    // The annulus IS his stroked circle: r55 ± stroke/2 (39.6) -> radii 74.8 / 35.2 around the centre.
    expect(130 - 74.8).toBeCloseTo(55.2, 1);
    expect(74.8 - 55).toBeCloseTo(39.6 / 2, 1);
    expect(55 - 35.2).toBeCloseTo(39.6 / 2, 1);
    // The pupil (his cx 7.9 cy 9.7 relative to the centre) stays inside the counter (r 35.2).
    const [px, py, pr] = [121.2 + 16.7 - 130, 139.7 - 130, 16.7];
    expect(Math.hypot(px, py) + pr).toBeLessThan(35.2);
    // The stem is joined to the bowl: its left edge crosses the annulus body (35.2 < dist < 74.8).
    const edge = Math.hypot(169.6 - 130, 130 - 130);
    expect(edge).toBeGreaterThan(35.2);
    expect(edge).toBeLessThan(74.8);
    // And stays inside the disc (r 130) at its farthest corner.
    expect(Math.hypot(205 - 130, 204.8 - 130)).toBeLessThan(130);
    // The one-colour silhouette knocks out the counter, the pupil and the outside of the disc.
    for (const fragment of [BRAND_LOGO.disc, "M130 94.8a35.2 35.2 0 1 0 .01 0Z", BRAND_LOGO.stem, BRAND_LOGO.pupil])
      expect(BRAND_LOGO.mono).toContain(fragment);
    expect(master.rules.pupil).toMatch(/ANIME|S'ANIME/);
  });

  test("renderings: light = ink a, dark = white a; the disc is always yellow", () => {
    const light = read("client/public/media/logo-zayrovi-logo-light.svg");
    const dark = read("client/public/media/logo-zayrovi-logo-dark.svg");
    const inkParts = (svg: string, ink: string) => {
      expect(svg).toContain(`<path fill="${YELLOW}" d="${BRAND_LOGO.disc}"/>`);
      expect(svg).toContain(`<path fill="${ink}" fill-rule="evenodd" d="${BRAND_LOGO.ring}"/>`);
      expect(svg).toContain(`<path fill="${ink}" d="${BRAND_LOGO.stem}"/>`);
      expect(svg).toContain(`<path fill="${ink}" d="${BRAND_LOGO.pupil}"/>`);
    };
    inkParts(light, INK);
    inkParts(dark, WHITE);
    for (const svg of [light, dark]) {
      expect(svg).not.toMatch(/<(?:text|rect|image)\b/); // no background, no live text
      expect(svg).toContain('aria-label="ZAYROVI"');
    }
    // Historical names carry the official mark by surface tone (stored configs keep working).
    expect(read("client/public/media/logo-zayrovi-lockup-black-violet.svg")).toBe(light);
    expect(read("client/public/media/logo-zayrovi-lockup-white-violet.svg")).toBe(dark);
    expect(read("client/public/media/logo-zayrovi-wordmark-white.svg")).toBe(dark);
    // Tab favicon + bare mark: the symbol alone on transparent ground.
    const icon = read("client/public/media/logo-zayrovi-icon.svg");
    expect(icon).toContain(`<path fill="${YELLOW}" d="${BRAND_LOGO.disc}"/>`);
    expect(icon).not.toMatch(/<rect\b/);
    expect(read("client/public/media/logo-zayrovi-mark.svg")).toContain(`<path fill="${YELLOW}" d="${BRAND_LOGO.disc}"/>`);
  });

  test("the retired logos are deleted permanently: no source, module or contour remains", () => {
    for (const gone of [
      "apps/mobile/src/design/brandWordmark.ts",
      "client/src/design/zMark.ts",
      "apps/mobile/src/design/zMark.ts",
      "client/src/admin/zayrovi-a-mark.png",
    ]) expect(fs.existsSync(gone), gone).toBe(false);
    const files = [
      ...walk("client/src"), ...walk("apps/mobile/src"), ...walk("client/public"), ...walk("assets"),
      ...walk("scripts"), "client/index.html",
    ].filter((f) => /\.(?:tsx?|m?js|html|svg|json|txt|py|webmanifest)$/.test(f));
    for (const [name, fingerprint] of Object.entries(RETIRED))
      expect(files.filter((file) => read(file).includes(fingerprint)), name).toEqual([]);
    expect(files.filter((f) => /\?v=9\./.test(read(f)))).toEqual([]);
    expect(files.filter((f) => /ay-boot-symbol/.test(read(f)))).toEqual([]);
  });
});

describe("v10 « a. » — the owner's two loading screens", () => {
  test("boot splash (app open): yellow page, pop, the pupil looks around — reduced motion static", () => {
    const html = read("client/index.html");
    expect(html).toContain('data-brand="zayrovi-boot"');
    expect(html).toMatch(/\.ay-boot \{ background: #FBB80F; \}/);
    expect(html).toContain('<circle r="130" fill="#FBB80F"/>');
    expect(html).toContain('<circle class="ring" r="55"/>');
    expect(html).toContain('<path class="stem" d="M39.6 -39.6 75 -59.8 75 74.8 39.6 74.8Z"/>');
    expect(html).toContain('<circle class="pupil" cx="7.9" cy="9.7" r="16.7"/>');
    for (const kf of ["@keyframes ay-pop", "@keyframes ay-look", "translate(-13.9px,-14.7px)", "translate(.1px,-15.7px)", "translate(-7.9px,.3px)", "translate(-15.9px,-3.7px)"])
      expect(html).toContain(kf);
    expect(html).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });

  test("page loading (focus): the ring draws, the stem grows, the pupil pops and looks, the disc breathes", () => {
    const html = read("client/index.html");
    expect(html).toMatch(/\.ay-load \{ background: #F3F4F6; \}/);
    expect(html).toMatch(/@media \(prefers-color-scheme: dark\) \{ \.ay-load \{ background: #000; \} \}/);
    for (const kf of ["@keyframes ay-draw", "@keyframes ay-stem", "@keyframes ay-focus-look", "@keyframes ay-breathe"])
      expect(html).toContain(kf);
    expect(html).toContain("stroke-dasharray: 345.6"); // his r55 ring circumference
    expect(html).toMatch(/\.ay-load \.disc \{ fill: #FBB80F;/);
    // The React Suspense fallback and the shell's page loader reuse the very same screen.
    expect(read("client/src/main.tsx")).toContain('className="ay-load"');
    expect(read("client/src/admin/v6/tiles.tsx")).toContain("ZcPageLoad");
    expect(read("client/src/admin/v6/V6Workspace.tsx")).toContain("<ZcPageLoad />");
    // The standalone loader asset + its consumers follow v10.
    const loader = read("client/public/media/logo-zayrovi-loading.svg");
    expect(loader).toContain(BOOT_MARK_TRANSFORM);
    expect(read("client/src/design/BrandLoadingIndicator.tsx")).toContain("?v=10.1");
    expect(read("client/src/shop/LoadingView.tsx")).toContain("<BrandLoadingIndicator size={64} />");
  });
});

describe("v10 « a. » — placements", () => {
  test("site, admin, account, auth, e-mails, invoices and native headers carry the official logo", () => {
    const nav = read("client/src/components/Navbar.tsx");
    expect(nav).toContain("overHero ? '/media/logo-zayrovi-logo-dark.svg?v=10.1' : '/media/logo-zayrovi-logo-light.svg?v=10.1'");
    expect(nav).toContain('className="h-8 w-auto object-contain"');
    expect(read("client/src/components/Footer.tsx")).toContain('src="/media/logo-zayrovi-logo-dark.svg?v=10.1"');
    expect(read("client/src/admin/AdminApp.tsx")).toContain("/media/logo-zayrovi-loading.svg?v=10.1");
    expect(read("client/src/components/CustomerAccountPage.tsx")).toContain("/media/logo-zayrovi-logo-light.svg?v=10.1");
    expect(read("src/services/invoice.ts")).toContain("${BRAND_LOGO_SVG.light}");
    expect(read("src/customer/accountMail.ts")).toContain("BRAND_LOGO_EMAIL.path");
    expect(BRAND_LOGO_EMAIL.path).toBe(`/media/logo-zayrovi-email-dark.png?v=10.1`);
    const html = read("client/index.html");
    expect(html).toContain('<meta property="og:image" content="https://zayrovi.com/media/og-zayrovi.png?v=10.1" />');
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/media/logo-zayrovi-icon.svg?v=10.1" />');
    expect(read("apps/mobile/src/features/shell/AppHeader.tsx")).toContain("pathname === '/' ? LOGO_SIZE.home : LOGO_SIZE.header");
    // The approved login screen wears the new mark (the blue raster is retired) — nothing else changed.
    const login = read("client/src/admin/WorkspacesLockLogin.tsx");
    expect(login).toContain("<ZayroviMark");
    expect(login).not.toContain("a-mark");
    expect(read("client/src/admin/workspaces-lock.css")).toContain(".wl-mbrand svg");
    // The smart shell header: the official mark, not the retired Z button.
    const tiles = read("client/src/admin/v6/tiles.tsx");
    expect(tiles).toContain("ZayroviMark");
    expect(tiles).not.toMatch(/>\s*Z<\/button>/);
  });
});

describe("v10 « a. » — shipped pixels", () => {
  test.each([
    ["apps/mobile/assets/images/icon.png", 0.93],
    ["apps/mobile/assets/images/adaptive-icon.png", 0.93],
    ["apps/mobile/assets/images/splash-icon.png", 0.93],
    ["apps/mobile/assets/images/splash-icon-dark.png", 0.93],
    ["apps/mobile/assets/images/splash-icon-mark.png", 0.93],
    ["client/public/media/logo-zayrovi-192.png", 0.85],
    ["client/public/media/logo-zayrovi-512.png", 0.93],
    ["client/public/media/og-zayrovi.png", 0.93],
    ["client/public/media/logo-zayrovi-email-dark.png", 0.93],
    ["assets/icon.png", 0.93],
    ["client/public/media/logo-zayrovi.png", 0.93],
    ["apps/mobile/assets/images/favicon.png", 0.93],
  ] as const)("%s draws the actual v10 disc, centred", async (file, threshold) => {
    const expected = await reference();
    const { info, box } = await mask(file, yellow);
    expect(iou(await normalised(file, yellow), expected)).toBeGreaterThan(threshold);
    const cy = (box.top + box.bottom + 1) / 2 / info.height;
    expect(Math.abs(cy - 0.5)).toBeLessThan(0.01);
    expect(Math.abs((box.left + box.right + 1) / 2 / info.width - 0.5)).toBeLessThan(0.01);
  });

  test.each([
    "apps/mobile/assets/images/icon.png",
    "client/public/media/logo-zayrovi-512.png",
    "assets/icon.png",
  ])("%s has a TRANSPARENT background around the mark — no tile, no black (owner 05:22)", async (file) => {
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    // the disc touches the tile edges: the four CORNERS must stay fully transparent
    for (const [x, y] of [[1, 1], [info.width - 2, 1], [1, info.height - 2], [info.width - 2, info.height - 2]] as const) {
      const i = (y * info.width + x) * 4;
      expect(data[i + 3], `${file} corner ${x},${y}`).toBe(0);
    }
  });

  test.each(["assets/splash.png", "client/public/media/logo-zayrovi-apple-touch.png"])("%s sits on the owner's YELLOW page (no black)", async (file) => {
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    // locate the INK band (the a) — the background itself is yellow, so the yellow mask is useless here
    let top = info.height, bottom = -1;
    for (let y = 0; y < info.height; y++)
      for (let x = 0; x < info.width; x++) {
        const i = (y * info.width + x) * 4;
        if (data[i] < 80 && data[i + 1] < 80 && data[i + 2] < 80 && data[i + 3] > 160) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
      }
    expect(bottom).toBeGreaterThan(top);
    const pad = Math.ceil(info.width * 0.01);
    let off = 0, total = 0;
    for (let y = 0; y < info.height; y += 2)
      for (let x = 0; x < info.width; x += 2) {
        if (y >= top - pad && y <= bottom + pad) continue; // the mark's band
        const i = (y * info.width + x) * 4;
        total++;
        const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
        if (a === 255 && r < 100 && g < 100 && b < 100) off++; // any DARK pixel = the old black page
      }
    expect(total).toBeGreaterThan(1000);
    expect(off).toBe(0);
  });

  test.each([
    "apps/mobile/assets/images/adaptive-icon.png",
    "apps/mobile/assets/images/adaptive-icon-monochrome.png",
  ])("%s keeps every painted pixel inside the Android 66 dp safe zone", async (file) => {
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const c = info.width / 2, safe = (33 / 108) * info.width;
    let farthest = 0;
    for (let y = 0; y < info.height; y++)
      for (let x = 0; x < info.width; x++)
        if (data[(y * info.width + x) * 4 + 3] > 0) farthest = Math.max(farthest, Math.hypot(x + 0.5 - c, y + 0.5 - c));
    expect(farthest).toBeLessThanOrEqual(safe);
    expect(farthest).toBeGreaterThan(safe * 0.85);
  });

  test.each([
    "apps/mobile/assets/images/notification-icon.png",
    "apps/mobile/assets/images/adaptive-icon-monochrome.png",
  ])("%s is an alpha mask: white only, transparent background (Android tints it)", async (file) => {
    const { data } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let painted = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      painted++;
      expect(data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255).toBe(true);
    }
    expect(painted).toBeGreaterThan(0);
    expect(painted).toBeLessThan(data.length / 4 / 2);
    await mask(file, white);
  });

  test("Expo + Android config: canvas launch surfaces (v10.8 — the yellow page retired), themed monochrome, notification icon", () => {
    const expo = JSON.parse(read("apps/mobile/app.json")).expo;
    expect(expo.icon).toBe("./assets/images/icon.png");
    expect(expo.backgroundColor).toBe("#F2F2F2"); // v10.8 (09/12, « نحيلقو الاصفر لبان هذا »): la fenêtre partage le canvas clair
    expect(expo.android.adaptiveIcon).toEqual({
      foregroundImage: "./assets/images/adaptive-icon.png",
      monochromeImage: "./assets/images/adaptive-icon-monochrome.png",
      backgroundColor: YELLOW, // l'icône garde son disque jaune (la marque seule)
    });
    const plugin = (name: string) => expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === name)?.[1];
    const splash = plugin("expo-splash-screen");
    expect(splash.backgroundColor).toBe("#F2F2F2"); // v10.8: canvas clair — le jaune ne survit que DANS le disque de la marque
    expect(splash.dark.backgroundColor).toBe("#0A0A0A"); // canvas sombre (l'encre)
    expect(splash.imageWidth).toBe(SPLASH_LOGO.imageWidth);
    const entrance = read("apps/mobile/src/design/BrandEntrance.tsx");
    expect(entrance).not.toContain("export function BrandEntrance"); // la page jaune (v10.2–v10.7) est retirée
    expect(entrance).toContain("export function BrandEyeLoader"); // l'œil autonome reste (« اللي نحبوه »)
    expect(entrance).toContain("splash-icon-mark.png"); // l'image maître générée (leçon du device v10.4)
    expect(entrance).toContain("BRAND_LOGO.pupil"); // la pupille animée reste la seule œil
    expect(entrance).toContain("Math.round(size)"); // leçon du device : boîte en pixel plein
    const layout = read("apps/mobile/app/_layout.tsx");
    expect(layout).toContain("SplashScreen.hideAsync"); // le splash natif se libère à la première trame de contenu
    expect(layout).not.toContain("BrandEntrance"); // plus de page jaune dans la racine — le contenu existe ou n'existe pas
    expect(layout).not.toContain("bootDone");
    expect(layout).not.toContain("firstDataReady");
    const skeleton = read("apps/mobile/src/design/skeleton.tsx");
    expect(skeleton).toContain("LinearGradient"); // v10.8: le shimmer — UN faisceau de lumière balaie le gris (faisceau officiel `frost`)
    expect(skeleton).toContain("frost(");
    expect(skeleton).toContain("theme.colors.skeleton");
    const home = read("apps/mobile/src/features/home/HomeSkeletonScreen.tsx");
    expect(home).toContain('BrandEyeLoader'); // العين تتحرك في وسط الفراغات (أمر المالك)
    expect(home).toContain('theme.colors.skeleton'); // الفراغات الرمادية الرسمية — لا ألوان مخترعة
    expect(read("apps/mobile/app/(tabs)/index.tsx")).toContain('HomeSkeletonScreen');
    const ui = read("apps/mobile/src/design/ui.tsx");
    expect(ui).toContain("BrandEyeLoader size={22}"); // le bouton occupé = l'œil (Custom Branded Loader) — plus aucun cercle
    expect(fs.existsSync("apps/mobile/src/design/LoadingScreen.tsx")).toBe(false); // l'anneau à arc v9 est retiré
    expect(fs.existsSync("apps/mobile/src/design/LoadingSpinner.tsx")).toBe(false); // le cercle en pointillés est retiré

    expect(plugin("expo-notifications")).toEqual({ icon: "./assets/images/notification-icon.png", color: INK });
    for (const file of [expo.icon, expo.web.favicon, splash.image, splash.dark.image, ...Object.values(expo.android.adaptiveIcon).filter((v) => String(v).startsWith("./")), plugin("expo-notifications").icon])
      expect(fs.existsSync(path.join("apps/mobile", String(file))), String(file)).toBe(true);
  });

  test("official avatars (site + app) = the mark ALONE — no tile, no surround (owner 05:22)", () => {
    expect(SOCIAL_ICON.radius).toBe(0.5);
    const avatar = read("client/public/media/logo-zayrovi-avatar.svg");
    expect(avatar).not.toMatch(/<rect\b/); // no tile — the disc IS the shape
    expect(avatar).toContain(`<path fill="${YELLOW}" d="${BRAND_LOGO.disc}"/>`);
    expect(avatar).toContain(`<path fill="${INK}" fill-rule="evenodd" d="${BRAND_LOGO.ring}"/>`);
    expect(avatar).toContain(`<path fill="${INK}" d="${BRAND_LOGO.pupil}"/>`);
    for (const file of ["StoryFeed", "ReelsViewer", "FullscreenMediaHeader", "StoryCircles"])
      expect(read(`client/src/social/components/${file}.tsx`)).toContain('src="/media/logo-zayrovi-avatar.svg?v=10.1"');
    // The native avatar draws the same tile-free master.
    const native = read("apps/mobile/src/design/OfficialAvatar.tsx");
    expect(native).toContain("<Path d={BRAND_LOGO.disc} fill={BRAND.yellow} />");
    expect(native).toContain('<Path d={BRAND_LOGO.ring} fill={BRAND.black} fillRule={"evenodd" as never} />');
    expect(native).not.toContain("backgroundColor");
    expect(read("apps/mobile/src/features/reels/ReelPublisher.tsx")).toContain("<OfficialAvatar size={onMedia ? V.avatar : OFFICIAL_AVATAR.reel}");
  });
});

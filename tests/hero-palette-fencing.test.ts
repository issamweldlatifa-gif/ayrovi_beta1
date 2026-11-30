/** Real SQLite and isolated local files; controlled async extraction tests only
 * the completion fence. Existing hero-carousel tests exercise actual sharp. */
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { QatafoDatabase } from '../src/db/database';
import { refreshHeroSlidePalette, type HeroPalette } from '../src/services/heroPalette';

let db: QatafoDatabase, folder: string, image: string, file: string;
const stamp = '2026-11-29T00:00:00.000Z';
const red: HeroPalette = { dominant: '#ff0000', background: '#ffeeee', luminance: 0.2, version: 3 };
const blue: HeroPalette = { dominant: '#0000ff', background: '#eeeeff', luminance: 0.1, version: 3 };
const row = () => db.get<any>("SELECT * FROM hero_slides WHERE id='fenced-palette'");
function pending() {
  let finish!: (value: HeroPalette | null) => void;
  const extractPalette = vi.fn(() => new Promise<HeroPalette | null>(resolve => { finish = resolve; }));
  const work = refreshHeroSlidePalette(db, { id: 'fenced-palette', image }, { extractPalette });
  return { work, finish, extractPalette };
}
beforeEach(() => {
  if (process.env.G1_ISOLATED_ROOT !== process.cwd()) throw new Error('ISOLATED_HERO_FILES_REQUIRED');
  db = new QatafoDatabase(':memory:');
  const parent = path.join(process.cwd(), 'data/uploads'); fs.mkdirSync(parent, { recursive: true });
  folder = fs.mkdtempSync(path.join(parent, 'hero-fence-')); file = path.join(folder, 'original.bin');
  fs.writeFileSync(file, 'synthetic original pixels');
  image = '/uploads/' + path.relative(parent, file).split(path.sep).join('/');
  db.run(`INSERT INTO hero_slides (id,image,title,created_at,updated_at,palette) VALUES ('fenced-palette',?,'Original',?,?,'')`, image, stamp, stamp);
});
afterEach(() => { db?.close(); if (folder) fs.rmSync(folder, { recursive: true, force: true }); vi.restoreAllMocks(); });

it('applies current derived palette without changing the editorial revision or fields', async () => {
  const before = row();
  await refreshHeroSlidePalette(db, { id: before.id, image }, { extractPalette: async () => red });
  expect(row()).toEqual({ ...before, palette: JSON.stringify(red) });
});
it('discards completion for an image replaced while extraction was running', async () => {
  const p = pending();
  db.run("UPDATE hero_slides SET image='/uploads/newer.png',palette=?,updated_at=? WHERE id='fenced-palette'", JSON.stringify(blue), '2026-11-29T00:01:00.000Z');
  const newer = row(); p.finish(red); await p.work;
  expect(row()).toEqual(newer);
});
it('does not overwrite a palette already completed by another extractor of the same image', async () => {
  const old = pending();
  await refreshHeroSlidePalette(db, { id: 'fenced-palette', image }, { extractPalette: async () => blue });
  const newer = row(); old.finish(red); await old.work;
  expect(row()).toEqual(newer); expect(row().updated_at).toBe(stamp);
});
it('does not advance or overwrite a newer editorial change even with the same image', async () => {
  const p = pending();
  db.run("UPDATE hero_slides SET title='New title',bg_mode='manual',bg_color='#112233',updated_at=? WHERE id='fenced-palette'", '2026-11-29T00:02:00.000Z');
  const newer = row(); p.finish(red); await p.work;
  expect(row()).toEqual(newer);
});
it('discards old pixels if a file is replaced at the same path during extraction', async () => {
  const p = pending(), before = row();
  fs.writeFileSync(file, 'different pixels at identical URL'); p.finish(red); await p.work;
  expect(row()).toEqual(before);
});
it('does not recreate a deleted slide or write through to a newer incarnation', async () => {
  const first = pending(); db.run("DELETE FROM hero_slides WHERE id='fenced-palette'"); first.finish(red); await first.work;
  expect(row()).toBeUndefined();
  db.run(`INSERT INTO hero_slides (id,image,title,created_at,updated_at,palette) VALUES ('fenced-palette',?,'Second',?,?,'')`, image, stamp, stamp);
  const second = pending(); db.run("DELETE FROM hero_slides WHERE id='fenced-palette'");
  db.run(`INSERT INTO hero_slides (id,image,title,created_at,updated_at,palette) VALUES ('fenced-palette',?,'Third',?,?,'')`, image, stamp, '2026-11-29T00:03:00.000Z');
  const newer = row(); second.finish(red); await second.work; expect(row()).toEqual(newer);
});
it('rejects a stale caller before doing extraction and never fetches an HTTPS image', async () => {
  const extractPalette = vi.fn(async () => red);
  await refreshHeroSlidePalette(db, { id: 'fenced-palette', image: '/uploads/not-the-current-image.png' }, { extractPalette });
  db.run("UPDATE hero_slides SET image='https://example.invalid/image.png' WHERE id='fenced-palette'");
  await refreshHeroSlidePalette(db, { id: 'fenced-palette', image: 'https://example.invalid/image.png' }, { extractPalette });
  expect(extractPalette).not.toHaveBeenCalled();
});
it('leaves the prior cache unchanged on empty or failed extraction and on a removed file', async () => {
  const before = row();
  await refreshHeroSlidePalette(db, { id: 'fenced-palette', image }, { extractPalette: async () => null }); expect(row()).toEqual(before);
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  await refreshHeroSlidePalette(db, { id: 'fenced-palette', image }, { extractPalette: async () => { throw new Error('synthetic decode failure'); } });
  expect(row()).toEqual(before); expect(error).toHaveBeenCalledTimes(1);
  const p = pending(); fs.unlinkSync(file); p.finish(red); await p.work; expect(row()).toEqual(before);
});

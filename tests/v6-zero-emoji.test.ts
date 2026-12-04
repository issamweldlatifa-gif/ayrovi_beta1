/**
 * حارس CI — اعتماد العرض 10 (04/12): «صفر إيموجي في client/src/admin/v6/».
 * أي إيموجي/رمز مصوّر (Extended pictographic) في مصادر الشل v6 يُسقط البوابة.
 * مسموح صراحةً (مفردات الحالات الصادقة المعتمدة في القالب الأم): ✓ ✕ ∅ ◌ → والأرقام/الحروف.
 * الأيقونات تُرسم من السبرايت الموحد فقط (QatafoIcons → glyphs.json).
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ALLOWED = new Set(['✓', '✕', '∅', '◌', '→']);
const BANNED = /[\u{1F000}-\u{1FAFF}]|[\u{1F1E6}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{2B00}-\u{2BFF}]|[\u{FE0F}]|\u{FF0B}/gu;

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (
    entry.isDirectory() ? walk(`${dir}/${entry.name}`) : /\.(tsx|ts|css)$/.test(entry.name) ? [`${dir}/${entry.name}`] : []
  ));
}

describe('Phase 3 Kit — قاعدة «صفر إيموجي» في مصادر v6', () => {
  it('لا إيموجي في client/src/admin/v6 — الأيقونات من السبرايت الموحد فقط', () => {
    const files = walk('client/src/admin/v6');
    expect(files.length).toBeGreaterThan(0);
    const violations: string[] = [];
    for (const file of files) {
      const lines = readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, index) => {
        for (const match of line.matchAll(BANNED)) {
          if (!ALLOWED.has(match[0])) violations.push(`${path.relative(process.cwd(), file)}:${index + 1} «${match[0]}»`);
        }
      });
    }
    expect(violations, `إيموجي مرفوض (استعمل glyphs السبرايت):\n${violations.join('\n')}`).toEqual([]);
  });

  it('chrome v6 يرسم glyphs السبرايت المعتمدة في العرض 10 (Search/Bell/Refresh/Loader…)', () => {
    const tiles = readFileSync('client/src/admin/v6/tiles.tsx', 'utf8');
    for (const glyph of ['Search', 'Bell', 'X']) {
      expect(tiles).toMatch(new RegExp(`import \\{[^}]*\\b${glyph}\\b[^}]*\\} from '../../components/QatafoIcons'`));
    }
    const workspace = readFileSync('client/src/admin/v6/V6Workspace.tsx', 'utf8');
    for (const glyph of ['Lock', 'LogOut', 'RefreshCw', 'Info']) {
      expect(workspace).toContain(` ${glyph},`);
    }
    const engine = readFileSync('client/src/admin/v6/ZcV6ResourceScreen.tsx', 'utf8');
    for (const glyph of ['Eye', 'Pencil', 'Trash2', 'ArrowDown', 'Check', 'Plus']) {
      expect(engine).toContain(`${glyph}`);
    }
  });

  it('مفردات الحالات الصادقة المعتمدة (∅ ✕ ✓) تبقى طباعةً معلنة في القائمة المسموحة', () => {
    for (const mark of ['✓', '✕', '∅', '◌', '→']) {
      expect(ALLOWED.has(mark)).toBe(true);
    }
  });
});

/**
 * عقد « Aurore » — القفل الحي يرتدي النموذج 75 المعتمد من المالك (« موافق طبق » 05/12).
 *
 * ما يُثبته هذا العقد:
 * - الأجواء مرسومة بالكود (aurore/vignette/بطاقة زجاج) — صفر صور محمولة (الأداء على الهاتف).
 * - عالم العمل بلسان واحد فرنسي — لا حرف عربي في ملف القفل، ولا «ابقني مسجلاً» (ميت).
 * - الباب الواحد حرفياً (عقد v6-owner-door يفصّل الدورين — هنا التثبيت الهيكلي).
 * - الحقيقة الحية باقية: puce systèmes من /api/ready + ثيم متواصل + secousse.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('v6 — القفل Aurore (نموذج 75 المعتمد)', () => {
  const lock = readFileSync('client/src/admin/WorkspacesLockLogin.tsx', 'utf8');
  const css = readFileSync('client/src/admin/workspaces-lock.css', 'utf8');

  it('الأجواء مرسومة بالكود — صفر صور محمولة في القفل', () => {
    expect(lock).toContain('wl-aurora');
    expect(lock).toContain('wl-vignette');
    expect(lock).toContain('wl-card');
    // لا استيراد صورة — الفخامة بلا ثمن تصوير على الهاتف
    expect(lock).not.toContain('workspaces-bloom');
    expect(lock).not.toMatch(/import\s+\w+\s+from\s+['"].*\.webp['"]/);
    // طبقة CSS تحمل الشفق الحي: blobs + drift + blur واحد + reduced-motion
    expect(css).toContain('.wl-aurora');
    expect(css).toContain('@keyframes wl-drift');
    expect(css).toContain('prefers-reduced-motion');
    expect(css).toContain('backdrop-filter');
  });

  it('عالم العمل بلسان واحد — لا عربية في القفل ولا «ابقني مسجلاً» الميت', () => {
    expect(lock).not.toMatch(/[\u0600-\u06FF]/);
    expect(lock.toLowerCase()).not.toContain('rester connecté');
    expect(lock).toContain('Mot de passe');
    expect(lock).toContain('Connexion');
  });

  it('الحقيقة الحية باقية — puce systèmes من /api/ready + الثيم المتواصل + البناء', () => {
    expect(lock).toContain("apiJson('/api/ready', undefined, 'GET')");
    expect(lock).toContain('Tous les systèmes fonctionnent');
    expect(lock).toContain('data-theme={theme}');
    expect(lock).toContain("localStorage.getItem('wl-theme')");
    expect(lock).toContain('BUILD_INFO.id');
    // إطار الEXE يبقى بلا شريط مكرر (عقد EMBEDDED)
    expect(lock).toContain('EMBEDDED');
  });
});

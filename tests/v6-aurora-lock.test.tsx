/**
 * عقد القفل المعتمد حرفياً — النسختان النهائيتان للمالك (05/12): «عطيتك نموذج جديد
 * وعلي تلفون كفاش تكون وعلي سطح مكتب او نسخه حاسوب كفاش» — desktop-2 (تقسيم) و
 * mobile-2 (شعار a. بوحدة 720px) يُطبَّقان حرفياً على شاشتيهما.
 *
 * ما يُثبته هذا العقد:
 * - الحاسوب ≥881px: تقسيم 1fr/400px بفجوة 96 · «Zayrovi» أزرق 56px + الافتتاحية ·
 *   بطاقة بيضاء 28px · حقول 60px · زر 56px.
 * - الهاتف ≤880px: وحدة --u=720px · الشعار عند 25.7dvh · حقول 118u عند 40.9dvh ·
 *   زر 88u · بلا بطاقة (شفافة) · safe-area · الفجوة 26u.
 * - الشعار الأزرق a. المستورد · زر #0064E0 · تذييل © 2026 · العقود الحية (POST/
 *   TOTP/الباب الواحد/build/الطاقة) · absolute واحداً فقط (العين) · فرنسي حصراً.
 */
import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('v6 — القفل المعتمد حرفياً (نموذج المالك النهائي + شعار a.)', () => {
  const lock = readFileSync('client/src/admin/WorkspacesLockLogin.tsx', 'utf8');
  const css = readFileSync('client/src/admin/workspaces-lock.css', 'utf8');

  it('النسخة الحاسوبية حرفياً — التقسيم + الافتتاحية + البطاقة البيضاء', () => {
    expect(lock).toContain('Zayrovi</h1>');
    expect(lock).toContain('Un espace pour motiver vos équipes et faire avancer le travail, ensemble.');
    expect(css).toContain('grid-template-columns: 1fr 400px');
    expect(css).toContain('gap: 96px');
    expect(css).toContain('max-width: 1040px');
    expect(css).toContain('font-size: 56px');
    expect(css).toContain('border-radius: 28px');
    expect(css).toContain('height: 60px');
    expect(css).toContain('height: 56px');
    // الشعار الرسمي v10 «a.» في DOM (العلامة المولدة من الماستر — الأزرق تحذف بأمر المالك 05/12)
    expect(lock).toContain("import { ZayroviMark } from './v6/tiles';");
    expect(lock).toContain('<ZayroviMark size={84}');
    expect(existsSync('client/src/admin/zayrovi-a-mark.png')).toBe(false);
    expect(css).toMatch(/\.wl-mbrand \{ display: none; \}/);
  });

  it('النسخة الهاتفية حرفياً — وحدة 720px + الشعار عند 25.7dvh + بلا بطاقة', () => {
    expect(css).toContain('--u: calc(min(100vw, 520px) / 720)');
    expect(css).toContain('calc(25.7dvh - 42 * var(--u))');
    expect(css).toContain('calc(15.2dvh - 42 * var(--u))');
    expect(css).toContain('height: calc(118 * var(--u))');
    expect(css).toContain('height: calc(88 * var(--u))');
    expect(css).toContain('gap: calc(26 * var(--u))');
    expect(css).toContain('calc(84 * var(--u))');
    // البطاقة تصبح شفافة على الهاتف — الحقول تطفو على التدرج
    expect(css).toContain('background: transparent');
    expect(css).toContain('env(safe-area-inset-top)');
    // نقطة التحويل = نقطة ملف المالك نفسه
    expect(css).toContain('@media (max-width: 880px)');
  });

  it('نصوص النموذج حرفياً + الأزرق المعتمد + التذييل + العين بحالتين', () => {
    // الحقل بأمر المالك: ID / email (قرار 05/12 فجر — بعد الاعتماد)
    expect(lock).toContain('ID / email');
    expect(lock).not.toContain('Numéro mobile');
    expect(lock).toContain("'Mot de passe'");
    expect(lock).toContain('Se connecter');
    // سطر build ميت — «نحيها متورهاش»: لا BUILD_INFO في القفل، والتذييل التذييل النهائي فقط
    expect(lock).not.toContain('BUILD_INFO');
    expect(lock).not.toMatch(/build \{/);
    expect(lock).toContain('<p className="wl-foot">© 2026 Zayrovi</p>');
    expect(lock).toContain('aria-pressed={showSecret}');
    expect(lock).toContain('className="on"');
    expect(lock).toContain('className="off"');
    expect(css).toContain('--blue: #0064E0');
    expect(css).toContain('border-radius: 999px');
    expect(css).toContain('linear-gradient(100deg, #FFF0EC 0%, #F1F2FA 14%, #E9F2FF 38%, #E8F2FF 100%)');
  });

  it('العقود الحية حرفياً — المعرف + TOTP + الباب الواحد + الطاقة + build', () => {
    expect(lock).toContain('await loginWorkspaces(value, undefined, identifier)');
    expect(lock).toContain('await loginWorkspaces(pendingSecret.current, value)');
    expect(lock).toContain('TOTP_REQUIRED');
    expect(lock).toContain("role !== 'ADMIN' && role !== 'SUPER_ADMIN'");
    expect(lock).toContain('Porte unique');
    expect(lock).toContain('Shut Down');
    // بلا عناصر ماتت بأمر المالك
    expect(lock).not.toContain('toLocaleDateString');
    expect(lock).not.toContain('apiJson');
    expect(lock).not.toContain('getBattery');
  });

  it('قيد الطفو — absolute واحداً فقط (العين داخل حاوية النموذج النسبية)', () => {
    const abs = (css.match(/position: absolute/g) ?? []).length;
    expect(abs).toBe(1);
    expect(css).toMatch(/\.wl-pw \{ position: relative; \}/);
    // الخلفية أصل واحد معتمد — لا صور أخرى (الشعار SVG مولد، بلا أصول نقطية)
    expect(lock).not.toMatch(/import brandMark|\.png|\.webp|\.jpg/);
    // عالم العمل بلسان واحد — لا حرف عربي في ملف القفل
    expect(lock).not.toMatch(/[\u0600-\u06FF]/);
    expect(lock).not.toContain('rester connecté');
    // الخط: الانحراف الوحيد الموثق — بوابة الهوية (خط أحمر CI)
    expect(css).toContain('font-family: var(--font-primary)');
  });
});

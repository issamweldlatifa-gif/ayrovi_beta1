/**
 * عقد القفل النهائي — قرار المالك الصريح (05/12، مع مثال « User Login »):
 * «حاجه نظيفه وبسيطه... لا ايقونات ولا سيرفر حي... لا استرجاع كلمه مرور ولا
 * شي ولا email optionnelle ولا حتي حاجه» — نفّذ مباشرة بلا نموذج.
 *
 * ما يُثبته هذا العقد:
 * - القطع المرسومة من الجذر: بلا ساعة، بلا أيقونات (عدا أزرار الطاقة العقدية)،
 *   بلا puce systèmes، بلا بطارية/شبكة، بلا استرجاع كلمة سر، بلا بريد اختياري
 *   منفصل، بلا عين، بلا مبدّل ثيم، بلا سهم داخل الحقل.
 * - الحقل الواحد « E-mail ou ID » + كلمة السر — العقود الحية حرفياً (POST/تهدئة/TOTP/الباب الواحد).
 * - 100% تدفق: لا position:absolute في الورقة = التداخل مع الكيبورد مستحيل رياضياً.
 * - فرنسي حصراً (لا حرف عربي في ملف القفل) · بلا صور محمولة.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('v6 — القفل النهائي البسيط (قرار المالك «نفذ» 05/12)', () => {
  const lock = readFileSync('client/src/admin/WorkspacesLockLogin.tsx', 'utf8');
  const css = readFileSync('client/src/admin/workspaces-lock.css', 'utf8');

  it('لا شيء زائد — القطع المرسومة من الجذر بأمر المالك', () => {
    // بلا ساعة، بلا puce systèmes، بلا بطارية/شبكة، بلا ثيم
    expect(lock).not.toContain('toLocaleDateString');
    expect(lock).not.toContain('apiJson');
    expect(lock).not.toContain('getBattery');
    expect(lock).not.toContain('wl-theme');
    // بلا استرجاع كلمة سر، بلا بريد اختياري منفصل، بلا عين، بلا سهم داخل الحقل
    expect(lock).not.toContain('Mot de passe oublié');
    expect(lock).not.toContain('(optionnel)');
    expect(lock).not.toContain('wl-eye');
    expect(lock).not.toContain('wl-arrow');
    // بلا أيقونات — عدّا أزرار الطاقة العقدية الثلاثة (Shut Down / Restart / Rallumer)
    expect((lock.match(/<svg/g) ?? []).length).toBe(3);
    expect(lock).not.toContain('wl-status');
  });

  it('الحقل الواحد « E-mail ou ID » + كلمة السر — العقود الحية حرفياً', () => {
    expect(lock).toContain('E-mail ou ID');
    // الحقل الواحد يمرر لقرار الحل نفسه في السيرفر (بلا مساس)
    expect(lock).toContain('await loginWorkspaces(value, undefined, identifier)');
    expect(lock).toContain('await loginWorkspaces(pendingSecret.current, value)');
    // الباب الواحد (74): الدوران مقبولان، غيرهما مرفوض
    expect(lock).toContain("role !== 'ADMIN' && role !== 'SUPER_ADMIN'");
    // TOTP والتهدئة كما هي
    expect(lock).toContain('TOTP_REQUIRED');
    expect(lock).toContain('reason.status === 429');
    expect(lock).toContain('Porte unique');
  });

  it('مائة بالمائة تدفق — لا تداخل ممكن + فرنسي حصراً + بلا صور', () => {
    // لا position:absolute في الورقة كلها — الكيبورد لا يغطي شيئاً أبداً
    expect(css).not.toContain('position: absolute');
    expect(css).not.toContain('position:fixed');
    // الخلفية = تدرجات الشاشة نفسها — بلا طبقات ولا صور
    expect(css).toContain('radial-gradient');
    expect(lock).not.toMatch(/\.webp|\.png|\.jpg/);
    // عالم العمل بلسان واحد — لا حرف عربي في ملف القفل
    expect(lock).not.toMatch(/[\u0600-\u06FF]/);
    expect(lock).not.toContain('rester connecté');
    // حقول 16px تمنع زوم الهاتف
    expect(css).toContain('font-size: 16px');
  });
});

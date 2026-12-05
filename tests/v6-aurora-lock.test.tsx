/**
 * عقد القفل المعتمد حرفياً — نموذج المالك النهائي (05/12): «هذا نموذج لبش نطبقوه
 * كنظام تسجيل دخول وبش نطبق حرفيا» مع الشعار الأزرق «a.» الجديد (التوجه الأخير).
 *
 * ما يُثبته هذا العقد:
 * - النموذج حرفياً: شعار a. الأزرق المستورد · حقول كبسولة 999px · العين بحالتين ·
 *   زر أزرق #0064E0 · تذييل © 2026 · خلفية التدرج الفاتح الثابتة · مقاسا الهاتف/الحاسوب.
 * - العقود الحية حرفياً: POST عبر loginWorkspaces (المعرف → الحل السيرفري نفسه) ·
 *   TOTP · الباب الواحد (74) · build id · أزرار الطاقة الحقيقية.
 * - القيد المطلق: position:absolute في الورقة = واحداً فقط (العين داخل .wl-pw
 *   النسبي) — لا شيء يطفو فوق محتوى آخر، الكيبورد لا يغطي شيئاً.
 * - فرنسي حصراً في ملف القفل · الشعار الوحيد المسموح = أصل العلامة المعتمد.
 */
import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('v6 — القفل المعتمد حرفياً (نموذج المالك النهائي + شعار a.)', () => {
  const lock = readFileSync('client/src/admin/WorkspacesLockLogin.tsx', 'utf8');
  const css = readFileSync('client/src/admin/workspaces-lock.css', 'utf8');

  it('النموذج حرفياً — الشعار الأزرق + الكبسولات + العين + الأزرق 0064E0 + التذييل', () => {
    expect(lock).toContain("from './zayrovi-a-mark.png'");
    expect(existsSync('client/src/admin/zayrovi-a-mark.png')).toBe(true);
    // نصوص النموذج الحرفية
    expect(lock).toContain('Numéro mobile ou e-mail');
    expect(lock).toContain("'Mot de passe'");
    expect(lock).toContain('Se connecter');
    expect(lock).toContain('© 2026 Zayrovi');
    // العين بحالتين — المساران من النموذج نفسه
    expect(lock).toContain('aria-pressed={showSecret}');
    expect(lock).toContain('className="on"');
    expect(lock).toContain('className="off"');
    // CSS النموذج: كبسولات + الأزرق المعتمد + مقاسا الحاسوب والهاتف
    expect(css).toContain('--blue: #0064E0');
    expect(css).toContain('border-radius: 999px');
    expect(css).toContain('height: 68px');
    expect(css).toContain('height: 62px');
    expect(css).toContain('linear-gradient(100deg, #FFF0EC 0%, #F1F2FA 14%, #E9F2FF 38%, #E8F2FF 100%)');
    expect(css).toContain('env(safe-area-inset-top)');
  });

  it('العقود الحية حرفياً — المعرف + TOTP + الباب الواحد + الطاقة + build', () => {
    expect(lock).toContain('await loginWorkspaces(value, undefined, identifier)');
    expect(lock).toContain('await loginWorkspaces(pendingSecret.current, value)');
    expect(lock).toContain('TOTP_REQUIRED');
    expect(lock).toContain("role !== 'ADMIN' && role !== 'SUPER_ADMIN'");
    expect(lock).toContain('Porte unique');
    expect(lock).toContain('Shut Down');
    expect(lock).toContain('BUILD_INFO.id');
    // بلا عناصر ماتت بأمر المالك
    expect(lock).not.toContain('toLocaleDateString');
    expect(lock).not.toContain('apiJson');
    expect(lock).not.toContain('getBattery');
  });

  it('قيد الطفو — absolute واحداً فقط (العين داخل حاوية النموذج النسبية)', () => {
    const abs = (css.match(/position: absolute/g) ?? []).length;
    expect(abs).toBe(1);
    expect(css).toMatch(/\.wl-pw \{ position: relative; \}/);
    // الخلفية أصل واحد معتمد — لا صور أخرى
    expect(lock).toMatch(/import brandMark/);
    expect(lock).not.toMatch(/\.webp|\.jpg/);
    // عالم العمل بلسان واحد — لا حرف عربي في ملف القفل
    expect(lock).not.toMatch(/[\u0600-\u06FF]/);
    expect(lock).not.toContain('rester connecté');
  });
});

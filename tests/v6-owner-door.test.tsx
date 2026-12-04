/**
 * عقد الباب الواحد للمالك والموظف — نموذج 74 المعتمد من المالك (05/12).
 *
 * الثغرة التي أغلقها هذا العقد: القفل الحي كان مبنيا لعالم التشغيل حصراً — يرفض
 * المالك (SUPER_ADMIN) بعد مصادقة سليمة، وشاشة السوبر أدمن الخاصة هُدمت مع
 * برنامجها في P0 (f8cee7f) — معناها حساب المالك كان بلا باب إلا بجلسة قديمة.
 * الإصلاح: نفس القفل يقبل الدورين — السيرفر بلا مساس (نفس POST والتهدئة وال2FA)،
 * وبعد الباب الشل يرسم حسب الدور بالصلاحيات المعتمدة أصلاً (v6-superadmin-host:
 * غرفة التحكم لصاحبها فقط، وبوابة صادقة لغيره).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('v6 — الباب الواحد (نموذج 74)', () => {
  const lock = readFileSync('client/src/admin/WorkspacesLockLogin.tsx', 'utf8');

  it('القفل يقبل الدورين — المالك والموظف — ويرفض أي دور آخر', () => {
    expect(lock).toContain("role !== 'ADMIN' && role !== 'SUPER_ADMIN'");
    expect(lock).toContain("return fail('Connexion refusée.')");
    // عقد الباب الواحد موثق في الكود الحي
    expect(lock).toContain('Porte unique');
  });

  it('مسارا الدخول الحيان باقيان: بلا بريد = حل تلقائي · ببريد = الحساب المحدد', () => {
    // الحقل الواحد « E-mail ou ID » — يمرر لقرار الحل نفسه في السيرفر (فارغ = حل تلقائي، معبأ = الحساب المحدد)
    expect(lock).toContain('await loginWorkspaces(value, undefined, identifier)');
    // خطوة العامل الثاني (TOTP) باقية كما هي
    expect(lock).toContain('await loginWorkspaces(pendingSecret.current, value)');
    expect(lock).toMatch(/TOTP_REQUIRED|TOTP_INVALID/);
  });

  it('بعد الباب الشل يرسم حسب الدور — الاستضافة المضيفة للغرفة باقية بشرط الدور', () => {
    const admin = readFileSync('client/src/admin/AdminApp.tsx', 'utf8');
    // الباب الوحيد يظل نقطة الدخول
    expect(admin).toContain('<WorkspacesLockLogin onAuthenticated={setUser}/>');
    // غرفة التحكم تُرسم لصاحبها فقط (SUPER_ADMIN) وبوابة صادقة لغيره
    expect(admin).toMatch(/section==='superadmin'/);
    expect(admin).toContain('ZcPermissionGate permission="SUPER_ADMIN"');
  });
});

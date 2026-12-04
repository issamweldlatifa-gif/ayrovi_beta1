/**
 * P0 — البناية الواحدة الذكية: غرفة التحكم (SuperAdminConsole) تُستضاف في الشل المعتمد.
 *
 * ملاحظة بيئية موثقة (04/12): AdminSectionHost لا يُرسم ثابتاً تحت vitest — حتى مسارات
 * قديمة لم تُمس (users) تفشل برسم ثابت (قيود رسم static markup على رسم AdminApp الضخم
 * في بيئة node) — الاختبارات السابقة تجاوزتها بـ renderSection مزيّف. لذلك عقد الاستضافة
 * هنا بطبقتين صادقتين:
 *  1. رندر فعلي للمكوّنين المعنيين منفرداً (الكونسول الحي + بوابة الصلاحية).
 *  2. حراسة مصدرية لسلك الفرع: حصر بالدور، نفس الAPI، بند قائمة الحساب.
 * التحقق النهائي لقطة المالك من الإنتاج (moo8) — كما في العقد المعتمد.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import SuperAdminConsole from '../client/src/superadmin/control/SuperAdminConsole';
import { ZcPermissionGate } from '../client/src/admin/v6/tiles';

describe('P0 — استضافة غرفة التحكم في الشل الذكي (البناية الواحدة)', () => {
  it('الكونسول الحي يرسم بعائلاته الأربع — هو المحتوى المستضاف فعلاً', () => {
    const markup = renderToStaticMarkup(<SuperAdminConsole userName="isco" onLogout={() => {}} />);
    expect(markup).toContain('Coordination');
    expect(markup).toContain('Users &amp; Identity');
    expect(markup).toContain('Sécurité &amp; Gouvernance');
    expect(markup).toContain('Console');
  });

  it('بوابة الصلاحية الصادقة — أي دور آخر يرى الاسم والشرح ولا يسرب شيئاً', () => {
    const markup = renderToStaticMarkup(<ZcPermissionGate permission="SUPER_ADMIN" text="غرفة التحكم وحوكمة المنصة" />);
    expect(markup).toContain('SUPER_ADMIN');
    expect(markup).toContain('غرفة التحكم وحوكمة المنصة');
  });

  it('سجل الشاشات يحرس القسم بالدور قبل رسم أي شيء (نفس المكونات ونفس الAPI)', () => {
    const app = readFileSync('client/src/admin/AdminApp.tsx', 'utf8');
    expect(app).toContain("section==='superadmin'");
    expect(app).toContain("String(user.role||'').toUpperCase()==='SUPER_ADMIN'");
    expect(app).toContain('SuperAdminConsole');
    expect(app).toContain('ZcPermissionGate');
    expect(app).toContain("onLogout={()=>{void session.onLogout();}}");
  });

  it('قائمة الحساب في الشل تحمل بند غرفة التحكم حصراً لدور SUPER_ADMIN', () => {
    const v6 = readFileSync('client/src/admin/v6/V6Workspace.tsx', 'utf8');
    expect(v6).toContain('bo-superadmin-control');
    expect(v6).toContain("toUpperCase() === 'SUPER_ADMIN'");
    expect(v6).toContain("ctx.navigate('superadmin')");
  });
});

describe('عالم العمل بلسان واحد — قرار المالك 05/12 (حذف العربية من عالم العمل)', () => {
  it('معالج تبديل اللغة انسحب كلياً — بلا onLang في الشل وبلا زر في البلاطة', () => {
    const v6 = readFileSync('client/src/admin/v6/V6Workspace.tsx', 'utf8');
    expect(v6).not.toContain('onLang=');
    const tiles = readFileSync('client/src/admin/v6/tiles.tsx', 'utf8');
    expect(tiles).not.toContain("onClick={onLang}");
    // الجلسة تولد فرنسية — والمتجر عالم آخر بلا مساس
    const session = readFileSync('client/src/admin/back-office/BackOfficeSession.tsx', 'utf8');
    expect(session).toContain("useState<'ar' | 'fr'>('fr')");
  });
});

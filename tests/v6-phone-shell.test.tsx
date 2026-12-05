/**
 * عقد التجاوب الهاتفي — الشل نفسه يلبس الهاتف (نموذج 72 المعتمد من المالك 05/12).
 *
 * الحوافز: بلاغ المالك «تطبيق apk للعمل غير متجاوب ولا يشبه شكل هاتف» — التشخيص
 * الأمين: الشل بُني سطح مكتب أولاً وقالمة تجاوب الهاتف كانت القاعدة الوحيدة
 * (.zc-hide-sm عند 900px). العقد هنا يثبت القواعد الجديدة على نفس الكود:
 *  · هيدر مضغوط بسطر واحد (الشعار + زر بحث أيقوني + الجرس + اللغة + الأفاتار)
 *  · التابات العلوية تخفى ≤700px (الدرج «كل الشاشات» يغطي ال63)
 *  · شريط سفلي بروح التطبيقات (المركز · الطلبيات · الكل · الجرس · حسابي) —
 *    بلا حالة جديدة: نفس فعاليات الشل الحية يمررها المستهلك
 *  · نصوص الهيدر الفرعية والأدوار تخفى — لا اجتياح أفقياً
 * صفر مساس بالبيانات أو الصلاحيات — قواعد عرض فقط، على كل الأسطح الثلاثة.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ZcPhoneNav } from '../client/src/admin/v6/tiles';

describe('v6 — التجاوب الهاتفي (نموذج 72)', () => {
  it('الشريط السفلي يرسم بخمس فعاليات ويخفى على سطح المكتب (display:none افتراضياً)', () => {
    const markup = renderToStaticMarkup(
      <ZcPhoneNav lang="ar" onHome={() => {}} onOrders={() => {}} onAll={() => {}} showNotifications={true} notifications={2} onUser={() => {}} />,
    );
    expect(markup).toContain('المركز');
    expect(markup).toContain('الطلبيات');
    expect(markup).toContain('الكل');
    expect(markup).toContain('الجرس');
    expect(markup).toContain('حسابي');
    expect(markup).toContain('display:none');
    expect(markup).toContain('zc-phone-bar');
  });

  it('النسخة الفرنسية بعناوينها — والجرس يختفي بلا صلاحية (نفس عقد الجرس)', () => {
    const fr = renderToStaticMarkup(
      <ZcPhoneNav lang="fr" onHome={() => {}} onOrders={() => {}} onAll={() => {}} showNotifications={false} onUser={() => {}} />,
    );
    expect(fr).toContain('Centre');
    expect(fr).toContain('Commandes');
    expect(fr).toContain('Tout');
    expect(fr).toContain('Compte');
    expect(fr).not.toContain('Alertes');
  });

  it('حراسة المصدر: القواعد الهاتفية في ورقة الشل والشريط موصول بفعاليات الشل الحية', () => {
    const tiles = readFileSync('client/src/admin/v6/tiles.tsx', 'utf8');
    // قواعد العرض ≤700px
    expect(tiles).toContain('@media (max-width:700px)');
    expect(tiles).toContain('.zc-phone-bar{display:flex!important}');
    expect(tiles).toContain('.zc-topnav{display:none!important}');
    expect(tiles).toContain('.zc-phone-hide{display:none!important}');
    // سطح المكتب بلا شريط
    expect(tiles).toContain('@media (min-width:701px){.zc-phone-bar{display:none!important}}');
    // البلاطة نفسها بلا state (عرض فقط)
    expect(tiles).toContain('export const ZcPhoneNav');
    const navSlice = tiles.slice(tiles.indexOf('export const ZcPhoneNav'), tiles.indexOf('export const ZcSidebar'));
    expect(navSlice.length).toBeGreaterThan(0);
    expect(navSlice).not.toContain('useState');

    const v6 = readFileSync('client/src/admin/v6/V6Workspace.tsx', 'utf8');
    // توصيل نفس فعاليات الشل الحية — لا حالة جديدة
    expect(v6).toContain('<ZcPhoneNav');
    expect(v6).toMatch(/onHome=\{\(\) => ctx\.navigate\('dashboard'\)\}/);
    expect(v6).toMatch(/onOrders=\{\(\) => \{ ctx\.navigate\('orders'\)/);
    expect(v6).toMatch(/onAll=\{\(\) => setSidebarOpen\(true\)\}/);
    expect(v6).toMatch(/onUser=\{\(\) => setProfileOpen\(\(v\) => !v\)\}/);
    expect(v6).toMatch(/showNotifications=\{bellAllowed\}/);
  });

  it('الهيدر: زر بحث أيقوني للهاتف + نصوص مخفية — والبحث الأصلي يبقى لسطح المكتب', () => {
    const tiles = readFileSync('client/src/admin/v6/tiles.tsx', 'utf8');
    expect(tiles).toContain('className="zc-hide-sm" onClick={onCommand} title=');
    expect(tiles).toContain('className="zc-btn g sm zc-hide-sm"');
    expect(tiles).toMatch(/className="zc-phone-hide" style=\{\{ fontSize: 9\.5/);
  });
});

describe('فحص الجذر — الربط الحقيقي بعد لقطات المالك 05/12 (الشريط المقصوص)', () => {
  const tiles = readFileSync('client/src/admin/v6/tiles.tsx', 'utf8');
  const v6 = readFileSync('client/src/admin/v6/V6Workspace.tsx', 'utf8');

  it('عنصر شريط المجموعات يحمل الصنف zc-topnav فعلاً — قاعدة الإخفاء تعمل', () => {
    // لقطة المالك: الشريط ظهر مقصوصاً — السبب: القاعدة تستهدف صفاً غير موجود
    expect(tiles).toContain('className="zc-card zc-topnav"');
    expect(tiles).toContain('.zc-topnav{display:none!important}');
  });

  it('التوست يرتفع فوق شريط الهاتف — لا تغطية على الملاحة', () => {
    expect(tiles).toContain('className="zc-toast"');
    expect(tiles).toContain('.zc-toast{bottom:calc(74px + env(safe-area-inset-bottom,0px))!important}');
  });

  it('مركز القيادة يتكدس على الهاتف — الشبكة عمود واحد والKPI ثنائية', () => {
    expect(v6).toContain('className="zc-dash-grid"');
    expect(v6).toContain('className="zc-kpi-grid"');
    expect(tiles).toContain('.zc-dash-grid{grid-template-columns:1fr!important}');
    expect(tiles).toContain('.zc-kpi-grid{grid-template-columns:repeat(2,1fr)!important}');
  });

  it('الجداول تُمرَّر أفقياً على الهاتف — الوصول للبيانات قبل الإعادة شاشة بشاشة', () => {
    expect(tiles).toContain('className="zc-card zc-tablewrap"');
    expect(tiles).toContain('.zc-tablewrap{overflow-x:auto!important');
    expect(tiles).toContain('.zc-tablewrap table{min-width:560px}');
  });

  it('الشاشات القديمة المؤشرة (ancien تختفي من الشل — عرض فقط', () => {
    expect(v6).toContain("/\\(ancien/i.test(item.label)");
    expect(v6).toContain('قرار عرض فقط، لا مساس بسجل الملاحة');
  });
});

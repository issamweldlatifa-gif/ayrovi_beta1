/**
 * عقد درج «كل الشاشات» — الإخفاء الواعي للاتجاه.
 *
 * الحادثة 04/12 (لقطتا المالك من الإنتاج moo8): الإخفاء القديم translateX(105%) افترض
 * هندسة RTL — بالفرنسية (LTR) الدرج المسكّر كان يطيح داخل الشاشة (من left:0 يظهر
 * في 317→619px) والخلفية display:none فزر × لا يفعل شيئاً = «لوحة جانبية عالقة
 * مفتوحة» لا تُغلق إلا بقلب اللغة أو إعادة تحميل. الإصلاح من الجذر في ZcSidebar:
 * المكان المغلق يوافق الاتجاه + visibility:hidden تقتل الرسم حتى لو قُلب الاتجاه
 * والدرج مسكّر (لا اجتياح ظاهر أثناء قلب اللغة).
 */
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ZcSidebar } from '../client/src/admin/v6/tiles';

const props = {
  onClose: () => {},
  onNavigate: () => {},
  groups: [],
};

describe('v6 — درج كل الشاشات يختفي بالاتجاه الصحيح (حادثة 04/12)', () => {
  it('بالفرنسية (LTR): الدرج المسكّر خارج الشاشة يساراً — لا اجتياح داخل الشاشة', () => {
    const markup = renderToStaticMarkup(<ZcSidebar open={false} lang="fr" {...props} />);
    expect(markup).toContain('translateX(-105%)');
    expect(markup).not.toContain('translateX(105%)');
    expect(markup).toContain('visibility:hidden');
  });

  it('بالعربية (RTL): الدرج المسكّر خارج الشاشة يميناً — السلوك الأصلي محفوظ', () => {
    const markup = renderToStaticMarkup(<ZcSidebar open={false} lang="ar" {...props} />);
    expect(markup).toContain('translateX(105%)');
    expect(markup).not.toContain('translateX(-105%)');
    expect(markup).toContain('visibility:hidden');
  });

  it('مفتوح يرسم ظاهراً في الاتجاهين', () => {
    const fr = renderToStaticMarkup(<ZcSidebar open={true} lang="fr" {...props} />);
    expect(fr).toContain('translateX(0)');
    expect(fr).toContain('visibility:visible');
    const ar = renderToStaticMarkup(<ZcSidebar open={true} lang="ar" {...props} />);
    expect(ar).toContain('translateX(0)');
    expect(ar).toContain('visibility:visible');
  });

  it('حارس مصدري: الإخفاء المغلق مشروط بالاتجاه + visibility — لا رجوع لtranslateX واحد', () => {
    const src = readFileSync('client/src/admin/v6/tiles.tsx', 'utf8');
    expect(src).toContain("lang === 'ar' ? 'translateX(105%)' : 'translateX(-105%)'");
    expect(src).toContain("visibility: open ? 'visible' : 'hidden'");
    expect(src).not.toContain(": 'translateX(105%)', transition: 'transform .28s'");
  });
});

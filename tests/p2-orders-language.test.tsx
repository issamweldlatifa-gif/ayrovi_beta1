/**
 * P2 — اللمسة الأولى بالترحيل-باللمسة (05/12): شاشة الطلبيات تتكلم لغة المكتب.
 *
 * السبب التشغيلي المسجل من أدلة الإنتاج (لقطات المالك 04/12 على moo8): فلاتر
 * وعناوين وعدادات وشارات القائمة ظهرت فرنسية داخل شل عربي — بند «التوحيد اللغوي
 * في دورة بلاطاتها» المجدول في 70-one-smart-shell.md.
 *
 * الحدود الحمراء محفوظة: صفر مساس بالمنطق (نفس الاستعلامات، نفس الأزرار، نفس
 * الأنغام) — السلاسل فقط أصبحت ثنائية تُرسم بلغة OfficeLanguageContext (يزوّدها
 * BackOfficeSession من مبدّل الشل نفسه؛ افتراضي fr خارج المزوّد — الأسطح القديمة
 * بلا رجوع).
 */
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from '../client/src/design/admin/StatusBadge';
import { OfficeLanguageContext } from '../client/src/admin/back-office/OfficeLocale';

describe('P2 لمسة #1 — البلاطة المشتركة StatusBadge تتكلم لغة المكتب', () => {
  it('الافتراضي (خارج مزوّد الشل): فرنسي كما كان — الأسطح القديمة بلا رجوع', () => {
    expect(renderToStaticMarkup(<StatusBadge status="DELIVERED" />)).toContain('Livrée');
    expect(renderToStaticMarkup(<StatusBadge status="AWAITING_DEPOSIT" />)).toContain('Acompte attendu');
  });

  it('تحت مزوّد عربي (مبدّل الشل): العنوان العربي بنفس الأنغام والmarkup', () => {
    const ar = renderToStaticMarkup(
      <OfficeLanguageContext.Provider value="ar"><StatusBadge status="DELIVERED" /></OfficeLanguageContext.Provider>,
    );
    expect(ar).toContain('مُسلّم');
    expect(ar).toContain('status-badge--success');
    const arWait = renderToStaticMarkup(
      <OfficeLanguageContext.Provider value="ar"><StatusBadge status="AWAITING_PAYMENT_VERIFICATION" /></OfficeLanguageContext.Provider>,
    );
    expect(arWait).toContain('انتظار تحقق الدفع');
    expect(arWait).toContain('status-badge--warning');
  });

  it('الحالة المجهولة تُرسم كما تصل حرفياً (لا اختلاق عنوان)', () => {
    expect(renderToStaticMarkup(<StatusBadge status="SOMETHING_NEW" />)).toContain('SOMETHING_NEW');
  });
});

describe('P2 لمسة #1 — حراسة المصدر: قائمة الطلبيات بلا فرنسي صلب', () => {
  const app = readFileSync('client/src/admin/AdminApp.tsx', 'utf8');

  it('فلاتر القائمة تغلّفت بt() — لا « Tous les » صلب داخل كتلة OrdersPage', () => {
    expect(app).toContain("t('Tous les statuts','كل الحالات')");
    expect(app).toContain("t('Tous les paiements','كل الدفعات')");
    // الحارس محصور بكتلة الطلبيات (اللمسة #1) — باقي الشاشات لها لمساتها المجدولة
    // (التقصي: نفس السلسلة الصلبة في 9+ شاشة أخرى — سجل الترحيل في 70 يغطيها).
    const ordersBlock = app.slice(app.indexOf('const OrdersPage'), app.indexOf('const LensRequestsPage'));
    expect(ordersBlock).not.toContain("label:'Tous les statuts'");
    expect(ordersBlock).not.toContain("label:'Tous les paiements'");
  });

  it('أعمدة القائمة تغلّفت بt() — الطلب/العميل/الحالة/الدفع/العربون/الإجمالي', () => {
    expect(app).toContain("label:t('Commande','الطلب')");
    expect(app).toContain("label:t('Client','العميل')");
    expect(app).toContain("label:t('Statut','الحالة')");
    expect(app).toContain("label:t('Paiement','الدفع')");
    expect(app).toContain("label:t('Acompte','العربون')");
    expect(app).toContain("label:t('Total','الإجمالي')");
  });

  it('عدادات KPI وخط السير ثنائيا [fr, ar] يُرسمان وقت العرض', () => {
    expect(app).toContain("{ status: '', fr: 'Toutes', ar: 'الكل', count: total }");
    expect(app).toContain("fr: 'Acompte en attente', ar: 'عربون منتظر'");
    expect(app).toContain("{ status: 'CREATED', fr: 'Créée', ar: 'منشأ' }");
    expect(app).toContain('t(step.fr, step.ar)');
    // خط السير الملغى: الرسالة ثنائية
    expect(app).toContain("t('Commande annulée — le pipeline normal ne s’applique plus.'");
  });

  it('البلاطة المشتركة تستهلك سياق لغة المكتب — ولا نص فرنسي صلب في العرض', () => {
    const badge = readFileSync('client/src/design/admin/StatusBadge.tsx', 'utf8');
    expect(badge).toContain('OfficeLanguageContext');
    expect(badge).toContain('Record<string, [string, string]>');
    expect(badge).toContain("lang === 'ar' ? ar : fr");
  });
});

describe('P2 لمسة #2 — تفصيل الطلب (Modal) يتكلم لغة المكتب', () => {
  const app = readFileSync('client/src/admin/AdminApp.tsx', 'utf8');
  const ordersBlock = app.slice(app.indexOf('const OrdersPage'), app.indexOf('const LensRequestsPage'));

  it('لقطة CIF والعربون والفاتورة والاستردادات والشحن — العناوين مغلّفة', () => {
    expect(ordersBlock).toContain("t('Snapshot CIF figé (millimes)','لقطة CIF المجمّدة (مليمات)')");
    expect(ordersBlock).toContain("t('Acompte de confirmation','عربون التأكيد')");
    expect(ordersBlock).toContain("t('Émettre la facture','أصدر الفاتورة')");
    expect(ordersBlock).toContain("t('Remboursements','الاستردادات')");
    expect(ordersBlock).toContain("t('Enregistrer la livraison','سجّل التوصيل')");
    expect(ordersBlock).toContain("t('Articles','الأصناف')");
    expect(ordersBlock).toContain("t('Historique','السجل')");
  });

  it('قرار العربون الصادق ثنائي: اعتمد التحويل / ارفض — والأزرار نفسها بنفس الشروط', () => {
    expect(ordersBlock).toContain("{t('Valider le virement','اعتمد التحويل')}");
    expect(ordersBlock).toContain("{t('Refuser','ارفض')}");
    expect(ordersBlock).toContain("reviewDeposit('approve')");
    expect(ordersBlock).toContain("reviewDeposit('reject')");
  });

  it('لا عنوان فرنسي صلب في حقول تفصيل الطلب', () => {
    expect(ordersBlock).not.toContain('label="Montant de l’acompte"');
    expect(ordersBlock).not.toContain('label="Note d’approbation');
    expect(ordersBlock).not.toContain('label="Transporteur"');
    expect(ordersBlock).not.toContain('label="Motif (obligatoire)"');
    expect(ordersBlock).not.toContain(">Enregistrer le remboursement<");
    expect(ordersBlock).not.toContain('>Émettre la facture<');
  });
});

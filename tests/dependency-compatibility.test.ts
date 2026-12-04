import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(path.resolve('package.json'));

/**
 * عقد تحديثات الأمان — تبقى فقط الAPIs المستهلكة فعلاً بعد توحيد المنصات
 * (05/12، حكم المالك «APK واحد»): اختبارات Capacitor الثلاثة (مولّد الأصول ·
 * قالب tar · سكربت cap-assets) ماتت مع الغلاف android/ وحذف الdeps — تطبيق
 * الزبائن الرسمي apps/mobile (RN) ومسار Play عبر mobile-release-aab.yml.
 */
describe('security updates retain the APIs actually consumed by ZAYROVI', () => {
  it('mailparser still parses MIME and international sender/recipient names through nodemailer', async () => {
    const {simpleParser}=require('mailparser');
    const mail=await simpleParser('From: "ZAYROVI Client" <client@example.test>\r\nTo: support@example.test\r\nSubject: =?UTF-8?B?2LfZhNio?=\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nBonjour — مرحبا');
    expect(mail.from.value[0].address).toBe('client@example.test');
    expect(mail.to.value[0].address).toBe('support@example.test');
    expect(mail.subject).toBe('طلب');expect(mail.text).toContain('مرحبا');
  });
  it('query parsing keeps nested filters and rejects prototype keys', () => {
    const qs=require('qs');
    expect(qs.parse('filter[status]=PENDING&page=2')).toEqual({filter:{status:'PENDING'},page:'2'});
    expect(qs.parse('__proto__[polluted]=yes')).toEqual({});
    expect(({} as any).polluted).toBeUndefined();
  });
});

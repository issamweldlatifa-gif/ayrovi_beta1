/**
 * Z Sourcing — سجل العمليات الدائم (قرار المالك المعلّق رقم 1، منفَّذ).
 *
 * العقود المجمدة هنا:
 *  • كل نداء ناجح للبحث (كلمات/صورة) وكل تفصيل يسجّل صفّاً OK بمدته وendpointه
 *    وproviderه — بلا مساس بمنطق البحث (fetch محاكى، صفر شبكة)؛
 *  • كل فشل مزوّد يسجّل صفّاً ERROR بكودنا الصادق (ZS_NEXSCOPE_AUTH…)؛
 *  • الرفض المحلي (معرّف غير صالح، keyWord فارغ) لا يستهلك المزوّد ولا يُسجّل —
 *    لم يحدث نداء، فلا عملية؛
 *  • القراءة إدارية بحدّ commerce:read — حساب التشغيل ADMIN يُرفض (403) منذ
 *    توجيه Workspaces، والمالك يقرأ قائمة + ملخّص 24 ساعة.
 */
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import request from 'supertest';
import express from 'express';

import { app as serverApp, db as serverDb } from '../src/server';
import { createZSourcingRouter } from '../src/zsourcing/routes';
import { listSourcingOperations, summarizeSourcingOperations } from '../src/zsourcing/operations';
import { QatafoDatabase } from '../src/db/database';

const KEY = 'test_nk_key';

function stubFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response> | null) {
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const response = handler(String(url), init);
    if (response !== null && response !== undefined) return await response;
    return new Response(JSON.stringify({ error: 'unexpected-url' }), { status: 500 });
  }));
}

const envelopeOk = (data: unknown) => new Response(JSON.stringify({ code: 0, msg: 'success', data }), { status: 200 });

let db: QatafoDatabase;
let app: express.Express;

beforeEach(() => {
  process.env.NEXSCOPE_API_KEY = KEY;
  // قاعدة معزولة لكل اختبار (نفس نمط الاختبارات الأخرى).
  db = new QatafoDatabase(':memory:');
  app = express();
  app.use(express.json());
  app.use('/api/zsourcing', createZSourcingRouter(db));
});

afterEach(() => {
  delete process.env.NEXSCOPE_API_KEY;
  vi.unstubAllGlobals();
});

describe('سجل عمليات Z Sourcing — كتابة صادقة عند كل نداء', () => {
  test('بحث ناجح ⇒ صفّ OK بالمدة والendpoint والمزوّد والفلاتر الموثّقة', async () => {
    stubFetch(() => envelopeOk({ products: [{ asin: '789456123000', company: 'مصنع', consignPrice: 3.5 }], total: 42 }));
    const res = await request(app).post('/api/zsourcing/search').send({ query: '瑜伽垫', moqStart: 2, pageIndex: 1 });
    expect(res.status).toBe(200);
    const rows = listSourcingOperations(db, 20);
    expect(rows).toHaveLength(1);
    const row = rows[0] as any;
    expect(row.kind).toBe('search');
    expect(row.status).toBe('OK');
    expect(row.endpoint_called).toBe('dl/productSearch');
    expect(row.provider).toBe('nexscope');
    expect(row.result_total).toBe(42);
    expect(row.result_count).toBe(1);
    // القائمة ترجع الفلاتر محلّلة (filters_json غير مشروح للعميل عمداً).
    expect(row.filters.moqStart).toBe(2);
    expect(row.zh_query).toBe('瑜伽垫');
    expect(row.requested_by_name).toBeNull(); // الهوية: قرار حماية منفصل — صادق
  });

  test('فشل مزوّد ⇒ صفّ ERROR بكودنا الصادق — والرفض المحلي لا يُسجّل', async () => {
    stubFetch(() => new Response(JSON.stringify({ code: 11209 }), { status: 200 }));
    const fail = await request(app).post('/api/zsourcing/search').send({ query: '包' });
    expect(fail.status).toBe(503);
    let rows = listSourcingOperations(db, 20) as any[];
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('ERROR');
    expect(rows[0].error_code).toBe('ZS_NEXSCOPE_AUTH');

    // رفض محلي بلا نداء مزوّد (معرّف غير صالح) ⇒ لا صفّ جديد.
    const invalid = await request(app).post('/api/zsourcing/item').send({ offerId: 'abc' });
    expect(invalid.status).toBe(400);
    rows = listSourcingOperations(db, 20) as any[];
    expect(rows).toHaveLength(1);
  });

  test('الملخّص يحسب النجاح والفشل ومتوسط المدة', async () => {
    stubFetch(() => envelopeOk({ products: [{ asin: '789456123000' }], total: 5 }));
    await request(app).post('/api/zsourcing/search').send({ query: '包' });
    const summary = summarizeSourcingOperations(db, 24);
    expect(summary.total).toBe(1);
    expect(summary.ok).toBe(1);
    expect(summary.errors).toBe(0);
    expect(summary.avgDurationMs).toBeGreaterThanOrEqual(0);
    expect(summary.lastErrorCode).toBeNull();
  });
});

describe('قراءة السجل من الإدارة (قرار رقم 1) — commerce:read', () => {
  type Session = { agent: any; csrf: string };

  async function login(email: string, password: string): Promise<Session> {
    const agent = request.agent(serverApp);
    const response = await agent.post('/api/admin/auth/login').send({ email, password });
    expect(response.status, JSON.stringify(response.body)).toBe(200);
    return { agent, csrf: response.body.data.csrfToken };
  }

  test('حساب التشغيل (commerce:read) يقرأ — المجهول مرفوض — المالك يقرأ القائمة + الملخّص', async () => {
    const operatorEmail = `zsop-op-${Date.now()}@test.zayrovi.com`;
    const owner = await login('admin@zayrovi.com', 'ZayroviBeta2026!');
    const created = await owner.agent.post('/api/admin/users').set('x-csrf-token', owner.csrf)
      .send({ name: 'ZS Op', email: operatorEmail, password: 'ZsOpTest2026!x', role: 'ADMIN' });
    expect(created.status).toBe(201);
    const operator = await login(operatorEmail, 'ZsOpTest2026!x');
    // الكونسول تشغيلية (purchase people): commerce:read يقرأ السجل — القاعدة.
    expect((await operator.agent.get('/api/admin/zsourcing/operations')).status).toBe(200);
    // والقسم يظهر في navigation التشغيل (كان ميتاً باسم إذن غير صالح « orders:read »).
    const nav = await operator.agent.get('/api/admin/back-office/navigation');
    expect(nav.status).toBe(200);
    const sections: string[] = (nav.body.data.groups as Array<any>).flatMap((group: any) => group.items.map((item: any) => item.section));
    expect(sections).toContain('zsourcing-console');
    // بلا جلسة: مرفوض.
    expect((await request(serverApp).get('/api/admin/zsourcing/operations')).status).toBe(401);

    const read = await owner.agent.get('/api/admin/zsourcing/operations?limit=10');
    expect(read.status).toBe(200);
    expect(read.body.success).toBe(true);
    expect(read.body.data.summary).toMatchObject({ hours: 24, total: expect.any(Number) });
    expect(Array.isArray(read.body.data.rows)).toBe(true);

    // تنظيف (حساب الاختبار فقط).
    serverDb.run('DELETE FROM admin_users WHERE email=?', operatorEmail);
    serverDb.run('DELETE FROM admin_sessions WHERE user_id=(SELECT id FROM admin_users WHERE email=?)', operatorEmail);
  });
});

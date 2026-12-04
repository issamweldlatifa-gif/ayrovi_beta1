/**
 * P1 — البناية الواحدة الذكية: عقد النقل الموحد (تنفيذ mockup 71 المعتمد).
 *
 * الفكرة: سطح العمل المضمنة (EXE) تخدم نفس البرنامج الحي (AdminApp → الشل v6
 * المعتمد). الفرق الوحيد المسموح بين الويب وEXE هو طبقة النقل:
 *  - على الويب: الجسر غائب → fetch الخام بنفس المسار النسبي وحرفياً كما كان.
 *  - في EXE: الجسر __zayroviApiFetch موجود → نفس المسار نفس العناوين تعبر
 *    الجسر (نفس عقد services/apiJson الذي يعمل منذ اليوم الأول).
 * المصادقة لم تُمس: loginWorkspaces لا يزال يعبر apiJson، نفس endpoint، نفس 2FA.
 *
 * البيئة node: ننصب يدوياً sessionStorage/window/fetch الزائفة — adminApi لا
 * تلمس شيئاً آخر من DOM.
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adminApi, ApiError, ADMIN_SESSION_EXPIRED_EVENT, setCsrfToken } from '../client/src/admin/api';

type FakeStore = Record<string, string>;
let store: FakeStore;
let events: string[];
let fetchSpy: ReturnType<typeof vi.fn>;

beforeEach(() => {
  store = {};
  events = [];
  fetchSpy = vi.fn();
  vi.stubGlobal('sessionStorage', {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => { store[k] = v; },
    removeItem: (k: string) => { delete store[k]; },
  });
  vi.stubGlobal('window', { dispatchEvent: (e: Event) => { events.push(e.type); } });
  vi.stubGlobal('fetch', fetchSpy);
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete (globalThis as unknown as { __zayroviApiFetch?: unknown }).__zayroviApiFetch;
});

describe('P1 — النقل الموحد: adminApi يعبر الجسر في EXE ويبقى fetch خاماً على الويب', () => {
  it('وضع الجسر (EXE): نفس المسار النسبي + x-csrf-token يعبر + الpayload يعود كما هو', async () => {
    setCsrfToken('csrf-TKN-1');
    const bridge = vi.fn(async (_input: { url: string; method: string; headers: Record<string, string>; body: unknown }) => ({ status: 200, payload: { data: { ok: 42 } } }));
    (globalThis as unknown as { __zayroviApiFetch?: unknown }).__zayroviApiFetch = bridge;
    const result = await adminApi<{ data: { ok: number } }>('/back-office/navigation', { method: 'POST', body: JSON.stringify({ a: 1 }) });
    expect(result.data.ok).toBe(42);
    expect(bridge).toHaveBeenCalledTimes(1);
    const call = bridge.mock.calls[0][0] as { url: string; method: string; headers: Record<string, string>; body: unknown };
    expect(call.url).toBe('/api/admin/back-office/navigation');
    expect(call.method).toBe('POST');
    expect(call.headers['x-csrf-token']).toBe('csrf-TKN-1');
    // Headers.entries() يوحّد الأسماء لحالة صغيرة — عناوين HTTP غير حساسة للحالة.
    expect(call.headers['content-type']).toBe('application/json');
    expect(call.body).toEqual({ a: 1 });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(events).toEqual([]);
  });

  it('وضع الجسر: 401 يرمي ApiError الصادق ويطلق حدث انتهاء الجلسة ويمسح CSRF', async () => {
    setCsrfToken('csrf-TKN-2');
    (globalThis as unknown as { __zayroviApiFetch?: unknown }).__zayroviApiFetch = vi.fn(async () => ({ status: 401, payload: { error: 'Session expirée', code: 'SESSION_EXPIRED' } }));
    await expect(adminApi('/orders')).rejects.toMatchObject({ status: 401, code: 'SESSION_EXPIRED' });
    expect(events).toContain(ADMIN_SESSION_EXPIRED_EVENT);
    expect(store[Object.keys(store)[0]]).toBeUndefined();
  });

  it('وضع الجسر: خطأ 500 يرمي ApiError برسالة الخادم أو رقم HTTP', async () => {
    (globalThis as unknown as { __zayroviApiFetch?: unknown }).__zayroviApiFetch = vi.fn(async () => ({ status: 503, payload: {} }));
    await expect(adminApi('/dashboard')).rejects.toMatchObject({ status: 503 });
    await expect(adminApi('/dashboard')).rejects.toThrow('Erreur HTTP 503');
  });

  it('وضع الويب (بلا جسر): fetch خام بنفس المسار النسبي وcredentials same-origin — السلوك التاريخي حرفياً', async () => {
    fetchSpy.mockResolvedValue({
      ok: true, status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({ data: { ok: 7 } }),
    });
    const result = await adminApi<{ data: { ok: number } }>('/auth/me');
    expect(result.data.ok).toBe(7);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/admin/auth/me');
    expect(init.credentials).toBe('same-origin');
  });

  it('الرفع FormData: يبقى على fetch الخام حتى لو الجسر موجود (حد الJSON موثق)', async () => {
    (globalThis as unknown as { __zayroviApiFetch?: unknown }).__zayroviApiFetch = vi.fn(async () => ({ status: 200, payload: {} }));
    fetchSpy.mockResolvedValue({
      ok: true, status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({}),
    });
    const form = new FormData();
    form.append('file', 'x');
    await adminApi('/media', { method: 'POST', body: form });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const bridge = (globalThis as unknown as { __zayroviApiFetch: ReturnType<typeof vi.fn> }).__zayroviApiFetch;
    expect(bridge).not.toHaveBeenCalled();
    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(init.body).toBe(form);
  });
});

describe('P1 — حارس المصدر: نفس البرنامج على كل الأسطح، المصادقة كما هي', () => {
  it('سطح workspaces المضمنة تخدم AdminApp الحي (القفل المشترك → الجلسة → الشل v6)', () => {
    const entry = readFileSync('client/src/admin/workspaces-surface-entry.tsx', 'utf8');
    expect(entry).toContain('import { AdminApp }');
    expect(entry).toContain('<SurfaceCrashGuard><AdminApp /></SurfaceCrashGuard>');
    expect(entry).not.toContain('WorkspacesSurfaceV5');
  });

  it('المصادقة لم تُمس: loginWorkspaces يعبر apiJson بنفس endpoint الرسمي', () => {
    const api = readFileSync('client/src/admin/api.ts', 'utf8');
    expect(api).toContain("apiJson('/api/admin/auth/login'");
    expect(api).toContain("surface: 'workspaces'");
    // النقل الموحد: الجسر يبني نفس المسار النسبي
    expect(api).toContain('url: `/api/admin${endpoint}`');
  });

  it('حارس التاريخ: طبقات file:// تُكتب بلا عنوان عند رفض العنوان (الرجوع يعمل داخل EXE)', () => {
    const nav = readFileSync('client/src/navigation/NavigationHistory.tsx', 'utf8');
    expect(nav).toContain('catch');
    expect(nav).toMatch(/pushState\(nextState, ''\)/);
    expect(nav).toContain('حارس السطح المضمنة');
  });

  it('AdminApp نفسها هي التكوين الموحد: القفل المشترك نفسه على الويب وEXE', () => {
    const app = readFileSync('client/src/admin/AdminApp.tsx', 'utf8');
    expect(app).toContain('<WorkspacesLockLogin onAuthenticated={setUser}/>');
    expect(app).toContain('<BackOfficeProvider>');
    expect(app).toContain('<V6Workspace renderSection={renderSection}/>');
  });
});

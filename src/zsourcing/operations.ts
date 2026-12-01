import { randomUUID } from 'node:crypto';

import type { QatafoDatabase } from '../db/database';

/**
 * Z Sourcing — سجل العمليات الدائم (قرار المالك المعلّق رقم 1، منفَّذ هذه
 * الجولة بعد كلمته الصريحة). كل بحث (كلمات/صورة) وكل فتح تفصيل يُسجَّل هنا:
 * ما نُفّذ فعلاً، متى، بكم من الوقت، وبأي نتيجة — النجاح والفشل معاً. هذا هو
 * مصدر مؤشرات القيادة (Command Center) لبند « Sourcing & Discovery ».
 *
 * حدود صادقة:
 *  • لا هوية مسجّلة بعد: نقاط النهاية تخدم جلسات تطبيق الحريف والكونسول معاً
 *    (apps/mobile/src/api/zsourcing.ts) — ربط الهوية بالسجل يتطلب قرار حماية
 *    منفصل؛ العمود موجود ويُعرض فارغاً بصدق.
 *  • لا منطق بحث هنا: هذه الطبقة تكتب بعد نتيجة النداء، لا تلمس الترجمة ولا
 *    التقييم ولا MOQ (حدود أمر 28/11).
 *  • البيانات الشخصية: صفر — نص البحث والفلاتر الموثّقة والأكواد التقنية فقط.
 */

export type SourcingOperationKind = 'search' | 'image' | 'detail';
export type SourcingOperationStatus = 'OK' | 'ERROR';

export interface SourcingOperationEntry {
  kind: SourcingOperationKind;
  status: SourcingOperationStatus;
  queryText?: string;
  zhQuery?: string;
  filters?: Record<string, unknown>;
  resultTotal?: number | null;
  resultCount?: number | null;
  durationMs?: number | null;
  endpointCalled?: string | null;
  provider?: string | null;
  errorCode?: string | null;
}

const TABLE = 'zsourcing_operations';

export function ensureSourcingOperationsTable(db: QatafoDatabase): void {
  db.run(`CREATE TABLE IF NOT EXISTS ${TABLE} (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    status TEXT NOT NULL,
    error_code TEXT,
    query_text TEXT,
    zh_query TEXT,
    filters_json TEXT,
    result_total INTEGER,
    result_count INTEGER,
    duration_ms INTEGER,
    endpoint_called TEXT,
    provider TEXT,
    requested_by_name TEXT,
    created_at TEXT NOT NULL
  )`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_zsourcing_operations_created ON ${TABLE} (created_at DESC)`);
}

const clean = (value: unknown, max: number): string | null => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text === '' ? null : text.slice(0, max);
};

const intOrNull = (value: unknown): number | null => {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num) : null;
};

export function recordSourcingOperation(db: QatafoDatabase, entry: SourcingOperationEntry): void {
  ensureSourcingOperationsTable(db);
  db.run(
    `INSERT INTO ${TABLE} (id, kind, status, error_code, query_text, zh_query, filters_json,
       result_total, result_count, duration_ms, endpoint_called, provider, requested_by_name, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    `zsop_${randomUUID()}`,
    entry.kind,
    entry.status,
    clean(entry.errorCode, 80),
    clean(entry.queryText, 200),
    clean(entry.zhQuery, 120),
    entry.filters && Object.keys(entry.filters).length ? JSON.stringify(entry.filters).slice(0, 1000) : null,
    intOrNull(entry.resultTotal),
    intOrNull(entry.resultCount),
    intOrNull(entry.durationMs),
    clean(entry.endpointCalled, 80),
    clean(entry.provider, 60),
    null, // الهوية: قرار حماية منفصل (راجع رأس الملف)
    new Date().toISOString(),
  );
}

export function listSourcingOperations(db: QatafoDatabase, limit = 50): Array<Record<string, unknown>> {
  ensureSourcingOperationsTable(db);
  const bound = Math.min(Math.max(1, limit), 200);
  return db.all<Record<string, unknown>>(
    `SELECT id, kind, status, error_code, query_text, zh_query, filters_json,
            result_total, result_count, duration_ms, endpoint_called, provider, requested_by_name, created_at
       FROM ${TABLE} ORDER BY created_at DESC, id DESC LIMIT ?`,
    bound,
  ).map((row) => {
    let filters: unknown = null;
    try { filters = row.filters_json ? JSON.parse(String(row.filters_json)) : null; } catch { filters = null; }
    return { ...row, filters_json: undefined, filters };
  });
}

export interface SourcingOperationsSummary {
  hours: number;
  total: number;
  ok: number;
  errors: number;
  avgDurationMs: number | null;
  lastErrorCode: string | null;
  lastErrorAt: string | null;
}

export function summarizeSourcingOperations(db: QatafoDatabase, hours = 24): SourcingOperationsSummary {
  ensureSourcingOperationsTable(db);
  const since = new Date(Date.now() - Math.min(Math.max(1, hours), 720) * 3_600_000).toISOString();
  const row = db.get<{ total: number; ok: number; errors: number; avg_ms: number | null; last_error_code: string | null; last_error_at: string | null }>(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN status='OK' THEN 1 ELSE 0 END) AS ok,
            SUM(CASE WHEN status='ERROR' THEN 1 ELSE 0 END) AS errors,
            AVG(CASE WHEN status='OK' AND duration_ms IS NOT NULL THEN duration_ms END) AS avg_ms,
            (SELECT error_code FROM ${TABLE} WHERE status='ERROR' ORDER BY created_at DESC, id DESC LIMIT 1) AS last_error_code,
            (SELECT created_at FROM ${TABLE} WHERE status='ERROR' ORDER BY created_at DESC, id DESC LIMIT 1) AS last_error_at
       FROM ${TABLE} WHERE created_at >= ?`,
    since,
  );
  return {
    hours: Math.min(Math.max(1, hours), 720),
    total: Number(row?.total ?? 0),
    ok: Number(row?.ok ?? 0),
    errors: Number(row?.errors ?? 0),
    avgDurationMs: row?.avg_ms != null ? Math.round(Number(row.avg_ms)) : null,
    lastErrorCode: row?.last_error_code ?? null,
    lastErrorAt: row?.last_error_at ?? null,
  };
}

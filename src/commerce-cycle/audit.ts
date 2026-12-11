/**
 * ZAYROVI Commerce Cycle — التدقيق عبر الكتابة الوحيدة للنظام (نمط purchasing).
 * الوحدة لا تكتب في audit_logs مباشرة: كل تغيير يمر بـ`writeAuditEvent` فيأخذ
 * الممثّل + الهوية الموظفية + الفروق حقلاً بحقل + الحدث ERP المشتق. رفض الصلاحية
 * يكتبه المحرك نفسه — لا سجل رفض ثانٍ هنا.
 */
import type { Request } from 'express';
import type { QatafoDatabase } from '../db/database';
import { fieldDiff, writeAuditEvent, type ErpAuditContextInput } from '../erp-core/audit';
import { resolveEmployee } from '../erp-core/identity';

export const COMMERCE_CYCLE_AUDIT_MODULE = 'COMMERCE_CYCLE';

export interface CommerceCycleActor {
  id: string | null;
  name: string | null;
  ipAddress?: string | null;
}

const AUDIT_ACTIONS = ['CREATE', 'UPDATE', 'STATUS_CHANGE'] as const;
export type CommerceCycleAuditAction = (typeof AUDIT_ACTIONS)[number];

export const COMMERCE_CYCLE_TRANSITIONS = [
  'MERCHANT_DATA', 'COSTS', 'TRACKING_CHANGE', 'INBOUND_EVENT', 'SEND_WHS', 'CANCEL',
] as const;
export type CommerceCycleTransition = (typeof COMMERCE_CYCLE_TRANSITIONS)[number];

export function commerceCycleActorFromRequest(req: Request): CommerceCycleActor {
  const admin = (req as Request & { admin?: { id?: string; email?: string } }).admin;
  return {
    id: admin?.id ?? null,
    name: admin?.email ?? null,
    ipAddress: String(req.ip || ''),
  };
}

export function commerceCycleContext(db: QatafoDatabase, req?: Request): ErpAuditContextInput {
  const admin = (req as (Request & { admin?: { id?: string; name?: string } }) | undefined)?.admin;
  return {
    requestId: (req as (Request & { requestId?: string }) | undefined)?.requestId ?? null,
    sessionId: admin?.id ? String(admin.id).slice(0, 80) : null,
    userAgent: req ? String(req.headers['user-agent'] || '').slice(0, 300) || null : null,
    employee: admin?.id ? resolveEmployee(db, String(admin.id)) : null,
  };
}

export interface CommerceCycleAuditInput {
  actor: CommerceCycleActor;
  action: CommerceCycleAuditAction | string;
  resourceType: string;
  resourceId: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  note?: Record<string, unknown> | null;
  context?: ErpAuditContextInput | null;
}

/** نقطة التدقيق الوحيدة للوحدة — بنفس جسم auditPurchasing حرفياً. */
export function auditCommerceCycle(db: QatafoDatabase, input: CommerceCycleAuditInput): string {
  const after = input.after
    ? (input.note ? { ...input.after, ...input.note } : input.after)
    : (input.note ?? null);
  return writeAuditEvent(db, {
    actor: { id: input.actor.id, name: input.actor.name, ipAddress: input.actor.ipAddress ?? null },
    action: input.action,
    module: COMMERCE_CYCLE_AUDIT_MODULE,
    resource: { type: input.resourceType, id: input.resourceId },
    oldValues: input.before ?? null,
    newValues: after,
    fieldChanges: fieldDiff(input.before, input.after),
    context: input.context ?? undefined,
  });
}

/** انتقال حالة، محكى بـ`auditPurchasingTransition`: فعل المحرك + فعل العمل في الملاحظة. */
export function auditCommerceCycleTransition(
  db: QatafoDatabase,
  input: {
    actor: CommerceCycleActor;
    transition: CommerceCycleTransition;
    resourceType: string;
    resourceId: string | null;
    before?: Record<string, unknown> | null;
    after?: Record<string, unknown> | null;
    reason?: string | null;
    context?: ErpAuditContextInput | null;
  },
): string {
  return auditCommerceCycle(db, {
    actor: input.actor, action: 'STATUS_CHANGE', resourceType: input.resourceType, resourceId: input.resourceId,
    before: input.before ?? null, after: input.after ?? null,
    note: { transition: input.transition, ...(input.reason ? { reason: input.reason } : {}) },
    context: input.context ?? null,
  });
}

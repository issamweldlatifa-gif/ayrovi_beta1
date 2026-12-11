/**
 * ZAYROVI Commerce Cycle — الصلاحيات بيانات على محرك ERP (نمط purchasing P2.3).
 * لا نظام صلاحيات ثانٍ: بذور idempotent في `erp_role_permissions` + حراسة
 * `requireErpPermission` — رفضٌ هنا 403 مكتوب في السجل الموحّد تلقائياً.
 * `approve` (قرار الشحن إلى تونس) و`write` (استقبال الطرود) حقان منفصلان:
 * من يقرر الشحن ليس بالضرورة من يستقبل.
 */
import type { QatafoDatabase } from '../db/database';
import { requireAdmin } from '../admin/auth';
import { requireErpPermission } from '../erp-core/permissions';
import { COMMERCE_CYCLE_ACTIONS, COMMERCE_CYCLE_MODULE_KEY, COMMERCE_CYCLE_RESOURCES, type CommerceCycleAction } from './types';

const FULL_ACCESS_ROLES = ['ADMIN'] as const;
const READ_ONLY_ROLES: readonly string[] = [];

/**
 * عقد الوحدة: منحٌ واحد لكل (دور، فعل) بـ resource_type='*' — المحرك يطابق النجمة
 * على أي مورد، والفرادة (role,module,action) هي الحاكم على erp_role_permissions كلها.
 */
export const COMMERCE_CYCLE_SEED_GRANTS: ReadonlyArray<{ role: string; action: string; resourceType: string }> = [
  ...FULL_ACCESS_ROLES.flatMap((role) =>
    COMMERCE_CYCLE_ACTIONS.map((action) => ({ role, action, resourceType: '*' }))),
  ...READ_ONLY_ROLES.map((role) => ({ role, action: 'read', resourceType: '*' })),
];

/** Idempotent: سطر موجود — حتى وإن مسحته ورثة الصلاحيات إلى granted=0 — لا يُمسّ. */
export function seedCommerceCyclePermissions(db: QatafoDatabase): { seeded: number } {
  const now = new Date().toISOString();
  let seeded = 0;
  for (const grant of COMMERCE_CYCLE_SEED_GRANTS) {
    const id = `erpperm_${grant.role}_${COMMERCE_CYCLE_MODULE_KEY}_${grant.action}`;
    if (db.get<{ id: string }>('SELECT id FROM erp_role_permissions WHERE id=?', id)) continue;
    const clash = db.get<{ id: string }>(
      `SELECT id FROM erp_role_permissions WHERE role=? AND module_key=? AND action=? AND resource_type=? AND scope='all'`,
      grant.role, COMMERCE_CYCLE_MODULE_KEY, grant.action, grant.resourceType);
    if (clash) continue;
    db.run(`INSERT INTO erp_role_permissions (id,role,module_key,action,resource_type,scope,granted,origin,created_at,updated_at)
      VALUES (?,?,?,?,?,?,1,'SEED',?,?)`, id, grant.role, COMMERCE_CYCLE_MODULE_KEY, grant.action, grant.resourceType, 'all', now, now);
    seeded += 1;
  }
  return { seeded };
}

export function requireCommerceCycle(db: QatafoDatabase, action: CommerceCycleAction | string, resourceType: string) {
  return [
    requireAdmin(db),
    requireErpPermission(db, { module: COMMERCE_CYCLE_MODULE_KEY, action: String(action), resourceType, permissive: false }),
  ];
}

/**
 * ZAYROVI ERP Core — boot sequence (P1).
 *
 * Called once from src/server.ts right after the database instance exists, and
 * idempotent so a test can call it again. It only creates tables, mirrors the
 * legacy role map and backfills employee identities — it never touches an
 * existing row of an existing table.
 */
import type { QatafoDatabase } from '../db/database';
import { ensureSequencesSchema } from './sequences';
import { ensureIdentitySchema, backfillEmployeesFromAdminUsers } from './identity';
import { ensureAuditSchema } from './audit';
import { ensureEventsSchemaIfMissing } from './events';
import { ensurePermissionSchema, seedLegacyPermissions } from './permissions';
import { ensureGovernanceSchema } from './governance';
import { ensureNotificationSchema } from './notifications';
import { ensureAyWebsSchema } from '../aywebs/schema';

export interface ErpCoreBootReport {
  employeesCreated: number;
  permissionGrantsSeeded: number;
  storage: { publicRoot: string; privateRoot: string; publicDirs: string[]; privateDirs: string[] };
}

let lastReport: ErpCoreBootReport | null = null;

/** DDL only — safe to call from QatafoDatabase's constructor and from tests. */
export function ensureErpCoreSchema(db: QatafoDatabase): void {
  ensureSequencesSchema(db);
  ensureEventsSchemaIfMissing(db);
  ensureIdentitySchema(db);
  ensureAuditSchema(db);
  ensurePermissionSchema(db);
  // ZADM-UIX Phase 9 (M5, spécification ratifiée 30/11) : tables de gouvernance IAM
  // additives — adhésions (VIDE au démarrage), file maker-checker, politiques. Aucune
  // table existante modifiée, aucune adhésion présumée.
  ensureGovernanceSchema(db);
  ensureNotificationSchema(db);
  // AYWEBs (Master Order §42) : tables `ayweb_*`, numérotation AYW- et grants
  // `aywebs:*` dans le moteur ERP. Additif, idempotent, jamais bloquant.
  try {
    ensureAyWebsSchema(db);
  } catch (error: any) {
    console.warn('[erp-core] aywebs schema skipped:', error?.message || error);
  }
}

export function bootstrapErpCore(db: QatafoDatabase): ErpCoreBootReport {
  ensureErpCoreSchema(db);
  const { created } = backfillEmployeesFromAdminUsers(db);
  const { inserted } = seedLegacyPermissions(db);
  lastReport = {
    employeesCreated: created,
    permissionGrantsSeeded: inserted,
    storage: {
      publicRoot: 'data/uploads (et data/uploads/hero)',
      privateRoot: 'data/private/documents',
      publicDirs: ['hero'],
      privateDirs: ['invoices', 'payment-proofs', 'employee-documents', 'arrival-sources'],
    },
  };
  return lastReport;
}

export function lastErpCoreBootReport(): ErpCoreBootReport | null {
  return lastReport;
}

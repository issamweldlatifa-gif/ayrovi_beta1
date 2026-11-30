// Test-only configuration: run on a copied source tree via the G1 runner.
import base from '../../vitest.config.mts';
import { defineConfig } from 'vitest/config';
export default defineConfig({
  ...base,
  test: {
    ...base.test,
    include: [
      'tests/g1-catalogue-characterization.test.ts',
      'tests/g1-catalogue-security.test.ts',
      'tests/erp-core-foundation.test.ts',
      'tests/admin-bootstrap-security.test.ts',
      'tests/hardening.test.ts',
      'tests/schema-inspection.test.ts',
      'tests/schema-review.test.ts',
      'tests/database-reopen-preservation.test.ts',
      'tests/arrival-migration.test.ts',
      'tests/catalogue-foundation.test.ts',
      'tests/catalogue-seed-categories.test.ts',
      'tests/public-product-reads.test.ts',
      'tests/cart-catalog-price.test.ts',
      'tests/inventory-foundation.test.ts',
      'tests/purchasing-foundation.test.ts',
      'tests/admin-read-gates.test.ts',
      'tests/admin-permission-boundaries.test.ts',
      'tests/run-schema-safety.test.ts',
      'tests/sqlite-backup-restore.test.ts',
    ],
    maxWorkers: 1,
    fileParallelism: false,
    testTimeout: 40_000,
    hookTimeout: 40_000,
    env: {
      ...base.test?.env,
      ZAYROVI_BACKGROUND_JOBS: 'off',
      BACKUP_INTERVAL_HOURS: '0',
      BACKUP_REQUIRE_EXTERNAL: '0',
      BACKUP_S3_ENDPOINT: '', BACKUP_S3_BUCKET: '', BACKUP_S3_ACCESS_KEY_ID: '', BACKUP_S3_SECRET_ACCESS_KEY: '',
      STRIPE_SECRET_KEY: '', FIREBASE_SERVICE_ACCOUNT_JSON: '',
    },
  },
});

// G2/G3 implementation checks; previous G1 results remain historical evidence.
import base from './vitest.g1-catalogue.config.mts';
import { defineConfig } from 'vitest/config';
export default defineConfig({ ...base, test: { ...base.test,
  include: ['tests/independent-systems-foundation.test.ts', 'tests/g1-catalogue-security.test.ts', 'tests/catalogue-foundation.test.ts',
    'tests/admin-read-gates.test.ts', 'tests/admin-permission-boundaries.test.ts', 'tests/public-product-reads.test.ts',
    'tests/run-schema-safety.test.ts', 'tests/schema-inspection.test.ts', 'tests/schema-review.test.ts',
    'tests/database-reopen-preservation.test.ts', 'tests/sqlite-backup-restore.test.ts', 'tests/refund-account-index.test.ts'],
  hookTimeout: 80_000, testTimeout: 80_000,
} });

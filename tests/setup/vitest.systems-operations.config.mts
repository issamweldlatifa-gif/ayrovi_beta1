import base from './vitest.systems-foundation.config.mts';
import { defineConfig } from 'vitest/config';
export default defineConfig({...base,test:{...base.test,include:[...base.test.include,
  'tests/independent-system-operations.test.ts','tests/crm-foundation.test.ts','tests/crm-customer-integration.test.ts',
  'tests/catalogue-publications.test.ts','tests/zayrovi-news.test.ts','tests/publication-content.test.ts'],
  hookTimeout:90000,testTimeout:90000}});

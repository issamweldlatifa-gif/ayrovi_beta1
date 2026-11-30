// Existing-domain dependency baseline only. No independent supply-chain port is implied.
import base from './vitest.g1-catalogue.config.mts';
import { defineConfig } from 'vitest/config';
export default defineConfig({...base,test:{...base.test,include:[
 'tests/inventory-foundation.test.ts','tests/purchasing-foundation.test.ts',
 'tests/arrival-warehouse-dispatch.test.ts','tests/arrival-operational-fields.test.ts',
 'tests/delivery-modes.test.ts','tests/dhl-tracking.test.ts',
],hookTimeout:90000,testTimeout:90000}});

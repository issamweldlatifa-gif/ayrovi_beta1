// Existing order/payment/refund/delivery contracts, not an independent Commerce
// port or live-payment certification. Only run via the isolated offline runner.
import base from './vitest.g1-catalogue.config.mts';
import { defineConfig } from 'vitest/config';
export default defineConfig({...base,test:{...base.test,include:[
  'tests/commerce-core-mixed-cart-e2e.test.ts',
  'tests/checkout-order-rules.test.ts',
  'tests/payment-method-configuration.test.ts',
  'tests/payment-methods-tunisia.test.ts',
  'tests/refund-device-invoice.test.ts',
  'tests/refund-account-index.test.ts',
  'tests/aywebs-post-payment-flow.test.ts',
  'tests/aywebs-post-payment-policy.test.ts',
  'tests/delivery-modes.test.ts',
  'tests/arrival-warehouse-dispatch.test.ts',
],hookTimeout:90000,testTimeout:90000}});

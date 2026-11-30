// Additional G1 consumer coverage, not a replacement for the expanded security/schema run.
// Known schema-review failure from that run remains open and is not silently waived.
import base from './vitest.g1-catalogue.config.mts';
import { defineConfig } from 'vitest/config';
export default defineConfig({
  ...base,
  test: {
    ...base.test,
    include: [
      'tests/g1-catalogue-security.test.ts',
      'tests/g1-catalogue-consumers.test.ts',
      'tests/g1-runtime-file-links.test.ts',
      'tests/public-product-reads.test.ts',
      'tests/public-upload-policy.test.ts',
      'tests/catalogue-publications.test.ts',
      'tests/story-editorial.test.ts',
      'tests/publication-content.test.ts',
      'tests/social-commerce-cart.test.ts',
      'tests/cart-price-trust.test.ts',
      'tests/cart-line-identity.test.ts',
      'tests/media-links.test.ts',
      'tests/lens-live-stock.test.ts',
      'tests/product-page-live-stock.test.ts',
      'tests/adversarial-customer-isolation.test.ts',
    ],
    testTimeout: 80_000,
  },
});

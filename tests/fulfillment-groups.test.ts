import { describe, expect, test } from 'vitest';
import { classifyFulfillmentLine } from '../src/commerce-cycle/fulfillmentGroups';

describe('Fulfillment Groups classification', () => {
  test('keeps unknown sources visible as UNRESOLVED instead of guessing procurement', () => {
    expect(classifyFulfillmentLine({ sourcePlatform: 'UNKNOWN_MARKETPLACE' })).toBe('UNRESOLVED');
    expect(classifyFulfillmentLine({ sourcePlatform: 'ZAYROVI' })).toBe('UNRESOLVED');
  });

  test('only classifies catalog lines as stock when reservation quantity fully matches the order quantity', () => {
    expect(classifyFulfillmentLine({ productId: 'product-a' }, 3, 3)).toBe('STOCK');
    expect(classifyFulfillmentLine({ productId: 'product-a' }, 2, 3)).toBe('UNRESOLVED');
    expect(classifyFulfillmentLine({ productId: 'product-a' }, 0, 3)).toBe('UNRESOLVED');
  });

  test('recognizes only explicitly supported external procurement sources', () => {
    expect(classifyFulfillmentLine({ sourcePlatform: '1688' })).toBe('PROCUREMENT');
    expect(classifyFulfillmentLine({ sourcePlatform: 'generic' })).toBe('PROCUREMENT');
  });
});

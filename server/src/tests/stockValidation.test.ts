import { describe, expect, it } from 'vitest';
import { validateChallanStock, buildChallanNumber } from '../utils/stock.js';

describe('challan stock validation', () => {
  it('allows confirmation when stock is sufficient', () => {
    const result = validateChallanStock([
      { productId: 1, quantity: 2, currentStock: 10 },
      { productId: 2, quantity: 1, currentStock: 4 }
    ]);

    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('rejects confirmation when stock is insufficient', () => {
    const result = validateChallanStock([
      { productId: 1, quantity: 12, currentStock: 10 },
      { productId: 2, quantity: 1, currentStock: 2 }
    ]);

    expect(result.isValid).toBe(false);
    expect(result.errors).toEqual([
      { productId: 1, message: 'Insufficient stock for product 1. Available: 10, requested: 12.' }
    ]);
  });

  it('builds a challan number from date and counter', () => {
    expect(buildChallanNumber(7, '2026-08-12')).toBe('CH-20260812-000007');
  });
});

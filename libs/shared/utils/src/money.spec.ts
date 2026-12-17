import { formatCOP } from './money';

describe('formatCOP', () => {
  it('base: formats cents as COP currency', () => {
    expect(formatCOP(18990000)).toContain('189.900');
  });

  it('execution: formats a different amount', () => {
    expect(formatCOP(500000)).toContain('5.000');
  });

  it('returns to original result for same input (deterministic)', () => {
    expect(formatCOP(18990000)).toContain('189.900');
  });
});

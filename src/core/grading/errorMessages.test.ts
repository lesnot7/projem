import { componentErrorMessage, type ComponentRuleCode } from './errorMessages';

const CODES: ComponentRuleCode[] = [
  'DUPLICATE_FINAL',
  'DUPLICATE_MAKEUP',
  'MAKEUP_WITHOUT_FINAL',
  'INVALID_SCORE',
  'INVALID_WEIGHT',
  'KIND_IMMUTABLE',
  'COURSE_IMMUTABLE',
];

describe('componentErrorMessage', () => {
  it.each(CODES)('%s için dolu bir mesaj döner', (code) => {
    expect(componentErrorMessage(code).length).toBeGreaterThan(10);
  });

  it('mesajlar benzersizdir', () => {
    expect(new Set(CODES.map(componentErrorMessage)).size).toBe(CODES.length);
  });

  it('tür değişikliği mesajı eski metinle aynıdır', () => {
    expect(componentErrorMessage('KIND_IMMUTABLE')).toBe('Sınav / ödev türü değiştirilemez.');
  });
});

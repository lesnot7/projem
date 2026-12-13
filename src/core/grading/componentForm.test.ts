import {
  hasWeightField,
  nextNameOnKindChange,
  suggestedName,
  validateComponentForm,
  type ComponentFormValues,
} from './componentForm';

const base: ComponentFormValues = { name: 'Vize', kind: 'regular', weight: '40', score: '' };

describe('suggestedName / nextNameOnKindChange', () => {
  it('türe göre öneri verir', () => {
    expect([suggestedName('regular'), suggestedName('final'), suggestedName('makeup')]).toEqual([
      '',
      'Final',
      'Bütünleme',
    ]);
  });

  it('boş ad yeni türün önerisiyle dolar', () => {
    expect(nextNameOnKindChange('', 'regular', 'final')).toBe('Final');
    expect(nextNameOnKindChange('  ', 'regular', 'makeup')).toBe('Bütünleme');
  });

  it('önceki otomatik öneri yenisiyle değişir', () => {
    expect(nextNameOnKindChange('Final', 'final', 'makeup')).toBe('Bütünleme');
    expect(nextNameOnKindChange('Bütünleme', 'makeup', 'final')).toBe('Final');
    expect(nextNameOnKindChange('Final', 'final', 'regular')).toBe('');
  });

  it('elle yazılan özel metin korunur', () => {
    expect(nextNameOnKindChange('Dönem sonu', 'final', 'makeup')).toBe('Dönem sonu');
    expect(nextNameOnKindChange('Vize', 'regular', 'final')).toBe('Vize');
  });

  it('başka türün önerisi (otomatik olmayan) korunur', () => {
    // regular iken kullanıcı "Final" yazdıysa, bu regular'ın otomatik önerisi değildir.
    expect(nextNameOnKindChange('Final', 'regular', 'makeup')).toBe('Final');
  });
});

describe('validateComponentForm', () => {
  it('boş not null olur, 0 notu 0 kalır', () => {
    expect(validateComponentForm(base)).toEqual({ ok: true, value: { name: 'Vize', weight: 40, score: null } });
    expect(validateComponentForm({ ...base, score: '0' })).toEqual({
      ok: true,
      value: { name: 'Vize', weight: 40, score: 0 },
    });
  });

  it('ondalık virgül kabul edilir ve ad kırpılır', () => {
    expect(validateComponentForm({ ...base, name: ' Ödev ', weight: '12,5', score: '72,5' })).toEqual({
      ok: true,
      value: { name: 'Ödev', weight: 12.5, score: 72.5 },
    });
  });

  it('makeup ağırlığı yok sayar ve 0 kaydeder', () => {
    expect(hasWeightField('makeup')).toBe(false);
    expect(validateComponentForm({ name: 'Bütünleme', kind: 'makeup', weight: 'abc', score: '70' })).toEqual({
      ok: true,
      value: { name: 'Bütünleme', weight: 0, score: 70 },
    });
  });

  it('ad, ağırlık ve not hatalarını alan bazında verir', () => {
    const r = validateComponentForm({ name: ' ', kind: 'regular', weight: '', score: '101' });
    expect(r).toEqual({
      ok: false,
      errors: {
        name: 'Ad boş olamaz.',
        weight: 'Ağırlık gerekli.',
        score: 'Not 0 ile 100 arasında olmalıdır (boş bırakılabilir).',
      },
    });
  });

  it('aralık dışı ve sayı olmayan ağırlık reddedilir', () => {
    for (const weight of ['101', '-1', 'x']) {
      const r = validateComponentForm({ ...base, weight });
      expect(r.ok).toBe(false);
    }
  });
});

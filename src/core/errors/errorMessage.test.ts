import { errorMessage } from './errorMessage';

describe('errorMessage', () => {
  it('Error ise mesajını döner', () => {
    expect(errorMessage(new Error('disk dolu'))).toBe('disk dolu');
    expect(errorMessage(new TypeError('tür'))).toBe('tür');
  });

  it.each([
    ['metin', 'metin'],
    [42, '42'],
    [null, 'null'],
    [undefined, 'undefined'],
  ])('Error olmayan %p → %p', (value, expected) => {
    expect(errorMessage(value)).toBe(expected);
  });
});

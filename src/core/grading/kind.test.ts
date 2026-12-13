import { COMPONENT_KINDS, isFinalName } from './kind';

describe('isFinalName', () => {
  it.each(['Final', 'final', 'FINAL', 'FİNAL', 'fınal', '  Final  ', 'Fİnal', '\tfinal\n'])(
    '%j final sayılır',
    (name) => expect(isFinalName(name)).toBe(true),
  );

  it.each(['Final Sınavı', 'Finalx', 'Vize', 'Bütünleme', '', '   ', 'Fin al', 'fina'])(
    '%j final sayılmaz',
    (name) => expect(isFinalName(name)).toBe(false),
  );

  it('ayrışık (I + birleştirici nokta) İ de eşleşir', () => {
    expect(isFinalName('FI\u0307NAL')).toBe(true);
  });
});

describe('COMPONENT_KINDS', () => {
  it('üç tür vardır', () => {
    expect(COMPONENT_KINDS).toEqual(['regular', 'final', 'makeup']);
  });
});

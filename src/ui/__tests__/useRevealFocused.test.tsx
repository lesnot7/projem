import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { RevealField, RevealProvider } from '../RevealFieldContext';

const field = (
  <RevealField>
    {(h) => (
      <>
        <Text onPress={h.onFocus}>odak</Text>
        <Text onPress={h.onBlur}>bırak</Text>
      </>
    )}
  </RevealField>
);

describe('RevealField', () => {
  it('sağlayıcı yokken hata vermez (form ekranları, testler)', async () => {
    await render(field);
    screen.getByText('odak').props.onPress();
    screen.getByText('bırak').props.onPress();
  });

  it('sağlayıcıya odak ve bırakmayı iletir', async () => {
    const focusField = jest.fn();
    const blurField = jest.fn();
    await render(<RevealProvider value={{ focusField, blurField }}>{field}</RevealProvider>);
    screen.getByText('odak').props.onPress();
    screen.getByText('bırak').props.onPress();
    expect(focusField).toHaveBeenCalledTimes(1);
    expect(blurField).toHaveBeenCalledTimes(1);
  });
});

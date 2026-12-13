/**
 * `jest.mock('expo-router', () => require('.../mockExpoRouter').createExpoRouterMock())`
 * şeklinde kullanılır. Router/navigation nesneleri kararlıdır (gerçek davranış gibi).
 */
export function createExpoRouterMock() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { useEffect } = require('react') as typeof import('react');
  const router = {
    back: jest.fn(),
    replace: jest.fn(),
    dismissTo: jest.fn(),
    push: jest.fn(),
    canGoBack: jest.fn(() => true),
  };
  const navigation = {
    addListener: jest.fn(() => jest.fn()),
    dispatch: jest.fn(),
  };
  return {
    useRouter: () => router,
    useNavigation: () => navigation,
    useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
    Stack: { Screen: () => null },
    __router: router,
    __navigation: navigation,
  };
}

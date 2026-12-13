import { useWindowDimensions } from 'react-native';

import { columnsForWidth } from './columnsForWidth';

export interface ResponsiveLayout {
  width: number;
  columns: 1 | 2;
  isTablet: boolean;
}

/** Pencere genişliğine göre tek/çift sütun döner; ekranlar buna göre düzenlenir. */
export function useResponsiveLayout(): ResponsiveLayout {
  const { width } = useWindowDimensions();
  const columns = columnsForWidth(width);
  return { width, columns, isTablet: columns > 1 };
}

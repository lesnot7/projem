import type { BackupData } from '@/core/backup';
import {
  ABSENCE_COLUMNS,
  BASE_COLUMNS,
  COURSE_COLUMNS,
  FOCUS_SESSION_COLUMNS,
  GRADE_COMPONENT_COLUMNS,
  SETTING_COLUMNS,
} from '../repositories/columns';

export interface BackupTable {
  key: keyof BackupData;
  table: string;
  /** Sistem sütunları dahil, yedeğe giren tüm sütunlar. */
  columns: readonly string[];
  /** `id` dışında satırı tanımlayan benzersiz alan (yalnızca settings.key). */
  naturalKey?: string;
}

/** Yazma sırası = FK sırası: önce courses, sonra ona bağlı tablolar. */
export const BACKUP_TABLES: readonly BackupTable[] = [
  { key: 'courses', table: 'courses', columns: [...BASE_COLUMNS, ...COURSE_COLUMNS] },
  {
    key: 'gradeComponents',
    table: 'grade_components',
    columns: [...BASE_COLUMNS, ...GRADE_COMPONENT_COLUMNS],
  },
  { key: 'absences', table: 'absences', columns: [...BASE_COLUMNS, ...ABSENCE_COLUMNS] },
  {
    key: 'focusSessions',
    table: 'focus_sessions',
    columns: [...BASE_COLUMNS, ...FOCUS_SESSION_COLUMNS],
  },
  { key: 'settings', table: 'settings', columns: [...BASE_COLUMNS, ...SETTING_COLUMNS], naturalKey: 'key' },
];

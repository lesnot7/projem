import { isFinalName } from '@/core/grading/kind';
import type { Migration } from './types';

/**
 * grade_components.kind ('regular' | 'final' | 'makeup'). Mevcut satırlarda adı "Final" olan
 * (silinmişler dahil) `final` olur, diğerleri `regular`. `updatedAt` değişmez: bu bir kullanıcı
 * düzenlemesi değil çıkarımdır; yedek birleştirmede "daha yeni" sayılmasın.
 */
export const migration0002: Migration = {
  version: 2,
  up: async (db) => {
    await db.execAsync(
      `ALTER TABLE grade_components ADD COLUMN kind TEXT NOT NULL DEFAULT 'regular'
        CHECK (kind IN ('regular','final','makeup'));`,
    );
    const rows = await db.getAllAsync<{ id: string; name: string }>(
      'SELECT id, name FROM grade_components',
      [],
    );
    for (const row of rows) {
      if (isFinalName(row.name)) {
        await db.runAsync("UPDATE grade_components SET kind = 'final' WHERE id = ?", [row.id]);
      }
    }
  },
};

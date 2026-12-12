import type { Migration } from './types';

const BASE = `id TEXT PRIMARY KEY NOT NULL,
  createdAt TEXT,
  updatedAt TEXT NOT NULL,
  deletedAt TEXT`;

export const migration0001: Migration = {
  version: 1,
  up: async (db) => {
    await db.execAsync(`
CREATE TABLE courses (
  ${BASE},
  name TEXT NOT NULL,
  term TEXT,
  weeklyHours REAL NOT NULL DEFAULT 0,
  theoryHours REAL NOT NULL DEFAULT 0,
  practiceHours REAL NOT NULL DEFAULT 0,
  absenceLimitPercent REAL NOT NULL DEFAULT 30,
  passingGrade REAL NOT NULL DEFAULT 50,
  finalMinGrade REAL
);
CREATE TABLE grade_components (
  ${BASE},
  courseId TEXT NOT NULL REFERENCES courses(id),
  name TEXT NOT NULL,
  weight REAL NOT NULL,
  score REAL
);
CREATE TABLE absences (
  ${BASE},
  courseId TEXT NOT NULL REFERENCES courses(id),
  date TEXT NOT NULL,
  hours REAL NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('theory','practice')),
  note TEXT
);
CREATE TABLE focus_sessions (
  ${BASE},
  courseId TEXT REFERENCES courses(id),
  startedAt TEXT NOT NULL,
  plannedEndAt TEXT NOT NULL,
  completedAt TEXT,
  durationMin INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('work','break'))
);
CREATE TABLE settings (
  ${BASE},
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL
);
CREATE INDEX idx_components_course ON grade_components(courseId);
CREATE INDEX idx_absences_course ON absences(courseId);
CREATE INDEX idx_sessions_course ON focus_sessions(courseId);
`);
  },
};

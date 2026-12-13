export { calculateGrade } from './calculateGrade';
export { componentErrorMessage } from './errorMessages';
export type { ComponentRuleCode } from './errorMessages';
export { COMPONENT_KINDS, isFinalName } from './kind';
export type { ComponentKind } from './kind';
export { roundHalfUp, stabilize } from './round';
export type {
  ExamKind,
  GradeResult,
  GradeStatus,
  GradeWarning,
  GradeWarningCode,
  GradingComponent,
  GradingCourse,
} from './types';
export { validateComponents } from './validateComponents';
export type { ComponentError, ComponentErrorCode, ValidationResult } from './validateComponents';

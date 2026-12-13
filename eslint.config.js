const expoConfig = require('eslint-config-expo/flat');

/** Başka bir özelliğin (features/<ad>) içe aktarılmasını yasaklayan desenler (alias ve göreli yol). */
const crossFeature = (name) => [
  {
    group: [`@/features/${name}`, `@/features/${name}/*`, `**/features/${name}/**`, `../${name}/**`, `../../${name}/**`],
    message: `Özellikler birbirine bağlanamaz (${name}); ortak kod features/shared altına taşınmalı.`,
  },
];

module.exports = [
  { ignores: ['node_modules/**', '.expo/**', 'dist/**'] },
  ...expoConfig,
  {
    // Katman kuralı: core saf TS'dir; React, expo-*, RN ve data'ya bağlanamaz.
    files: ['src/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['react', 'react-*', 'react/*'], message: 'core, React import edemez.' },
            { group: ['expo', 'expo-*', 'expo/*'], message: 'core, expo import edemez.' },
            { group: ['@/data', '@/data/*', '**/data/**'], message: 'core, data katmanına bağlanamaz.' },
            { group: ['@/features/*', '@/ui/*', '**/features/**'], message: 'core üst katmanlara bağlanamaz.' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/courses/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...crossFeature('backup'), ...crossFeature('grading'), ...crossFeature('attendance'), ...crossFeature('pomodoro')] }],
    },
  },
  {
    files: ['src/features/backup/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...crossFeature('courses'), ...crossFeature('grading'), ...crossFeature('attendance'), ...crossFeature('pomodoro')] }],
    },
  },
  {
    files: ['src/features/grading/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...crossFeature('courses'), ...crossFeature('backup'), ...crossFeature('attendance'), ...crossFeature('pomodoro')] }],
    },
  },
  {
    files: ['src/features/attendance/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...crossFeature('courses'), ...crossFeature('backup'), ...crossFeature('grading'), ...crossFeature('pomodoro')] }],
    },
  },
  {
    files: ['src/features/pomodoro/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...crossFeature('courses'), ...crossFeature('backup'), ...crossFeature('grading'), ...crossFeature('attendance')] }],
    },
  },
  {
    // Özellikler birbirine bağlanamaz; ortak kod src/features/shared altındadır.
    files: ['src/features/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...crossFeature('courses'), ...crossFeature('backup'), ...crossFeature('grading'), ...crossFeature('attendance'), ...crossFeature('pomodoro')] }],
    },
  },
];

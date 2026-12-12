const expoConfig = require('eslint-config-expo/flat');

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
];

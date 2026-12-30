import ts from 'typescript-eslint'
export default [
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/storybook-static/**',
      'test-results/**',
      'playwright-report/**',
    ],
  },
  ...ts.configs.recommended,
  {
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: ['./*', '../*', '~/*', '@dopamine-studio/*/*'] },
      ],
    },
  },
]

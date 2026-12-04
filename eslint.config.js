import js from '@eslint/js'
import globals from 'globals'
import reactPlugin from 'eslint-plugin-react'

export default [
  { ignores: ['dist/**', 'node_modules/**', 'public/**', 'seo/**', 'api/**', 'src/theme/backup-theme-v1/**'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx,mjs}'],
    plugins: { react: reactPlugin },
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, __APP_VERSION__: 'readonly' },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: 'detect' } },
    rules: {
      'react/jsx-uses-vars': 'error',
      'react/jsx-uses-react': 'error',
      'no-undef': 'error',
      'no-unused-vars': ['warn', { varsIgnorePattern: '^(React|_)', args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }],
      'no-empty': ['warn', { allowEmptyCatch: true }],
    },
  },
  {
    // Build scripts, tests and config run in Node.
    files: ['scripts/**', 'e2e/**', '*.config.js', 'src/**/*.test.js', 'src/entry-prerender.jsx'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
]

import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig(
  globalIgnores(['dist/**', 'dist-lib/**']),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommended],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { caughtErrors: 'all' }],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'NewExpression[callee.name="Array"][arguments.length=1]',
          message: '请用数组字面量表示单个元素，或用 Array.from 显式指定长度。',
        },
      ],
    },
  },
)

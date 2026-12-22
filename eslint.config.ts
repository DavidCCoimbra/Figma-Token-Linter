import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig(
  globalIgnores(['dist', '.claude']),
  js.configs.recommended,
  tseslint.configs.strict,
  {
    files: ['src/rule/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'figma', message: 'src/rule must run without Figma. Pass plain data in from src/host.' },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/host', '**/host/**', '@figma/*'],
              message: 'src/rule must run without Figma. Pass plain data in from src/plugin.',
            },
          ],
        },
      ],
    },
  },
)

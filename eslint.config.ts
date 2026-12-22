import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import vue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'

export default defineConfig(
  globalIgnores(['dist', '.claude']),
  js.configs.recommended,
  tseslint.configs.strict,
  vue.configs['flat/essential'],
  {
    files: ['src/panel/**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
    rules: { 'no-undef': 'off' },
  },
  {
    files: ['demo/**/*.js'],
    languageOptions: { globals: { figma: 'readonly' } },
  },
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
  {
    files: ['src/plugin/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'figma', message: 'src/plugin reaches Figma only through Host.' },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [{ group: ['**/figmaHost', '**/seenNodes', '@figma/*'], message: 'src/plugin reaches Figma only through Host.' }],
        },
      ],
    },
  },
)

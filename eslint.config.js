import js from '@eslint/js'
import tseslint from 'typescript-eslint'

const node = Object.fromEntries(['Buffer', 'URL', 'console', 'process'].map((name) => [name, 'readonly']))

export default tseslint.config(
  { ignores: ['web/dist', 'coach/dist', 'coach/android', 'coach/ios', '.build'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ['tools/**', 'coach/tools/**'], languageOptions: { globals: node } },
  {
    files: ['coach/src/sw.js'],
    languageOptions: { globals: Object.fromEntries(['self', 'caches', 'URL', 'location', 'fetch', 'setTimeout'].map((name) => [name, 'readonly'])) },
  },
)

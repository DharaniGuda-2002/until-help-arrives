import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(js.configs.recommended, tseslint.configs.recommended, {
  // Node runs these files directly, so type imports must be marked.
  rules: { '@typescript-eslint/consistent-type-imports': 'error' },
});

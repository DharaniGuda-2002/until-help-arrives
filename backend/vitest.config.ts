import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Lets a test run the app's own release check, which uses this alias.
  resolve: { alias: { '@': fileURLToPath(new URL('../mobile/src', import.meta.url)) } },
});

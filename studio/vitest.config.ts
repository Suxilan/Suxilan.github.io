import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['studio/tests/**/*.{test,spec}.?(c|m)[jt]s?(x)'],
    exclude: ['**/node_modules/**', '**/.git/**'],
  },
});

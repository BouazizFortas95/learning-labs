import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative base: the built app can be served from any sub-folder.
  base: './',
  // No fallback page: a game that is missing must be an error, not this app inside itself.
  appType: 'mpa',
  plugins: [react()],
  test: { include: ['tests/**/*.test.ts'] },
});

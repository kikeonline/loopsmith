import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
export default defineConfig(({mode}) => ({
  // Keep test/dev optimizers from replacing each other's cached module files.
  cacheDir: `node_modules/.vite/${mode}`,
  // Audio loads on demand; pre-bundle it before the first Play to avoid late optimizer reloads.
  optimizeDeps: { include: ['@strudel/web'] },
  plugins: [tailwindcss(), sveltekit({ adapter: adapter({ fallback: 'index.html' }) })],
  test: { include: ['src/**/*.test.ts'] }
}));

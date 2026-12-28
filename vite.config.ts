import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'demo' ? './' : '/',
  build: mode === 'demo' ? { outDir: 'site' } : {
    lib: { entry: 'src/lib.ts', formats: ['es'], fileName: 'ootb', cssFileName: 'ootb' },
    rolldownOptions: { external: ['react', 'react-dom', 'react/jsx-runtime'] },
  },
  test: { environment: 'jsdom', globals: true },
}));

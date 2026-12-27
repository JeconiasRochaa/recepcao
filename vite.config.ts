import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(() => {
  const alias: Record<string, string> = { '@': path.resolve(__dirname, 'src') };
  return {
    plugins: [react()],
    resolve: { alias },
    build: {
      target: 'es2022',
      sourcemap: false,
      chunkSizeWarningLimit: 700,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            firebase: ['firebase/app', 'firebase/auth', 'firebase/database'],
            charts: ['recharts'],
          },
        },
      },
    },
    server: { port: 5173 },
  };
});

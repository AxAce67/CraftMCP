import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { pages } from './pages';

// In development, the relay (started with --cloud on port 8787) answers the API.
const relay = 'http://127.0.0.1:8787';

export default defineConfig({
  plugins: [react(), tailwindcss(), pages()],
  server: {
    proxy: { '/api': relay, '/.well-known': relay },
  },
  build: { sourcemap: false },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// バックエンドなし・すべてブラウザ内で完結するSPA。
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});

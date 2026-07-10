import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// バックエンドなし・すべてブラウザ内で完結するSPA。
// SINGLE_FILE=1 のときは CSS/JS を index.html に全インライン化し、
// 1枚の HTML で配布・共有できるようにする。
const single = process.env.SINGLE_FILE === '1';

export default defineConfig({
  plugins: [react(), ...(single ? [viteSingleFile()] : [])],
  server: {
    port: 5173,
  },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Cổng bận thì báo lỗi luôn, không tự nhảy sang 5174 (backend chỉ cho phép CORS từ 5173)
    strictPort: true,
  },
  // antd khá nặng nên file gộp vượt 500 kB là bình thường, nâng ngưỡng để khỏi cảnh báo
  build: { chunkSizeWarningLimit: 1500 },
});

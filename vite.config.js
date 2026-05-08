import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 本プログラムは、空間オーディオWebアプリをビルド・デプロイするためのVite設定ファイルです。

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/SpatialAudioPlayer/',
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { imagetools } from 'vite-imagetools'

// https://vite.dev/config/
// imagetools makes the AVIF and WebP versions listed in src/lib/pictures.ts. It skips public/
// unless told otherwise, and the images live there so that their URLs stay the same.
export default defineConfig({
  plugins: [react(), imagetools({ exclude: [] })],
});

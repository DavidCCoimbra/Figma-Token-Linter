import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  root: 'src/panel',
  publicDir: false,
  plugins: [vue(), viteSingleFile()],
  build: {
    outDir: '../../dist',
    emptyOutDir: false,
    modulePreload: false,
    rolldownOptions: { input: 'src/panel/ui.html' },
  },
})

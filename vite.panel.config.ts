import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  root: 'src/panel',
  publicDir: false,
  plugins: [viteSingleFile()],
  build: {
    outDir: '../../dist',
    emptyOutDir: false,
    modulePreload: false,
    rolldownOptions: { input: 'src/panel/ui.html' },
  },
})

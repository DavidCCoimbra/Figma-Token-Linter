import { readFileSync } from 'node:fs'
import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const BUNDLED = ['vue', '@tanstack/vue-virtual', '@fontsource-variable/inter']

function licences(): Plugin {
  return {
    name: 'licences',
    transformIndexHtml: {
      order: 'post',
      handler: (html) => {
        const texts = ['.', ...BUNDLED.map((name) => `node_modules/${name}`)].map((folder) => readFileSync(`${folder}/LICENSE`, 'utf8'))
        return html.replace('<html', () => `<!--\n${texts.join('\n\n')}\n-->\n<html`)
      },
    },
  }
}

export default defineConfig({
  root: 'src/panel',
  publicDir: false,
  plugins: [vue(), licences(), viteSingleFile()],
  build: {
    outDir: '../../dist',
    emptyOutDir: false,
    modulePreload: false,
    rolldownOptions: { input: 'src/panel/ui.html' },
  },
})

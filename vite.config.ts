import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const licenses = ['three', '@fontsource-variable/lora', '@fontsource/be-vietnam-pro']
  .map((pkg) => readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'))
  .join('\n\n')

export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: 'embedded-licenses',
      apply: 'build',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'dreamer.jpg',
          source: readFileSync('docs/dreamer.jpg'),
        })
        this.emitFile({
          type: 'asset',
          fileName: 'press-hall.jpg',
          source: readFileSync('docs/press-hall.jpg'),
        })
      },
      transformIndexHtml: (html) =>
        html.replace('</body>', '<script type="text/plain" id="licenses">' + licenses + '</script></body>'),
    },
  ],
  build: { target: 'es2022' },
})

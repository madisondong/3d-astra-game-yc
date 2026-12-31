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
      transformIndexHtml(html) {
        const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
        if (host) {
          const image = new URL('/dreamer.jpg', 'https://' + host)
          html = html.replace('content="/dreamer.jpg"', `content="${image.href}"`)
        }
        return html.replace('</body>', '<script type="text/plain" id="licenses">' + licenses + '</script></body>')
      },
    },
  ],
  build: { target: 'es2022' },
})

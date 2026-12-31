import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'

const at = (path: string) => new URL(path, import.meta.url)

/** Writes the service worker with the files of this build, so that the app opens without a connection. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    closeBundle() {
      if (!existsSync(at('dist/index.html'))) return
      // Other alphabets of the font are only fetched when needed.
      const assets = readdirSync(at('dist/assets')).filter((f) => !/vietnamese|latin-ext/.test(f)).map((f) => `assets/${f}`)
      const shell = ['./', 'catalog.json', 'manifest.webmanifest', 'icon-192.png', 'logo-ar.svg', 'logo-en.svg', ...assets]
      const hash = (parts: (string | Buffer)[]) => parts.reduce((h, p) => h.update(p), createHash('sha256')).digest('hex').slice(0, 10)
      const app = hash([readFileSync(at('dist/index.html')), readFileSync(at('dist/catalog.json')), ...assets])
      // Clips and rigs have to match, so all of them are dropped when one changes.
      const data = hash(
        ['clips', 'rigs', 'equipment', 'skins'].flatMap((dir) => readdirSync(at(`../data/${dir}`)).sort().map((f) => `${dir}/${f}:${statSync(at(`../data/${dir}/${f}`)).size}`)).concat(
          readdirSync(at('../data/rigs')).filter((f) => f.endsWith('.json')).sort().map((f) => readFileSync(at(`../data/rigs/${f}`), 'utf8')),
        ),
      )
      const worker = readFileSync(at('src/sw.js'), 'utf8')
        .replace('__APP__', app)
        .replace('__DATA__', data)
        .replace("['__SHELL__']", JSON.stringify(shell))
      writeFileSync(at('dist/sw.js'), worker)
    },
  }
}

/** Saves the pictures that tools/pictures.html draws. Only while developing. */
function pictures(): Plugin {
  return {
    name: 'pictures',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__picture', (request, response) => {
        const name = request.url?.slice(1) ?? ''
        if (request.method !== 'POST' || !/^(thumbs|muscles)\/[a-z0-9-]+\.webp$/.test(name)) {
          response.statusCode = 400
          return void response.end()
        }
        const parts: Buffer[] = []
        request.on('data', (part: Buffer) => parts.push(part))
        request.on('end', () => {
          mkdirSync(at('public/thumbs'), { recursive: true })
          mkdirSync(at('public/muscles'), { recursive: true })
          writeFileSync(at(`public/${name}`), Buffer.concat(parts))
          response.end('ok')
        })
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [offline(), pictures()],
  server: { fs: { allow: ['..'] }, watch: { ignored: ['**/public/**', '**/data/**'] } },
  build: { chunkSizeWarningLimit: 800, rollupOptions: { input: ['index.html', 'about/index.html', 'about/en/index.html', 'privacy/index.html'].map((f) => at(f).pathname) } },
})

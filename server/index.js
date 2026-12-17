import { config } from './config.js'
import { createApp } from './api.js'
import { withPayments } from './vault.js'
import { resolve } from 'node:path'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
const dev = process.argv.includes('--dev')
const cfg = await withPayments({ ...config(), dev })
const app = createApp(cfg)
const server = createServer(app)
if (dev) {
  const vite = await import('vite')
  const web = await vite.createServer({
    server: {
      middlewareMode: true,
      hmr: { server },
      fs: {
        deny: [
          '.env',
          '.env.*',
          '**/.git/**',
          '**/.work/**',
          '**/server/**',
          '**/*.pem',
          '**/*.key',
        ],
      },
    },
  })
  app.use(web.middlewares)
} else {
  const express = (await import('express')).default
  app.use(express.static('dist'))
  app.get('/{*path}', (_req, res) => res.sendFile(resolve('dist/index.html')))
}
server.listen(cfg.port, dev ? '127.0.0.1' : process.env.HOST || '127.0.0.1', () => {
  const localUrl = 'http://localhost:' + server.address().port
  console.log('Ghritva • ' + localUrl)
  if (process.platform === 'win32' && process.env.GHRITVA_OPEN_BROWSER === '1') {
    const browser = spawn('explorer.exe', [localUrl], { windowsHide: true, stdio: 'ignore' })
    browser.on('error', () => console.log('Open ' + localUrl + ' in your browser.'))
    browser.unref()
  }
})

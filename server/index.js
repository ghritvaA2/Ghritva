
import { config } from './config.js'
import { createApp } from './api.js'
import { withPayments } from './vault.js'
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'

// Environment configuration
const dev = process.argv.includes('--dev')

const cfg = await withPayments({
  ...config(),
  dev,
})

// Server configuration
const PORT = Number(process.env.PORT || cfg.port || 10000)

const HOST = dev
  ? '127.0.0.1'
  : process.env.HOST || '0.0.0.0'

// Initialize application
const app = createApp(cfg)
const server = createServer(app)

// Development mode
if (dev) {
  const vite = await import('vite')

  const web = await vite.createServer({
    server: {
      middlewareMode: true,

      hmr: {
        server,
      },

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
}

// Production mode
else {
  const express = (await import('express')).default

  const distPath = resolve('dist')
  const indexPath = resolve(distPath, 'index.html')

  // Verify production frontend build
  if (!existsSync(indexPath)) {
    console.error('Production build not found.')
    console.error(`Missing file: ${indexPath}`)
    console.error('Run npm run build before starting the server.')
    process.exit(1)
  }

  // Serve production frontend
  app.use(express.static(distPath))

  // SPA fallback
  app.get('/{*path}', (_req, res) => {
    res.sendFile(indexPath)
  })
}

// Server error handling
server.on('error', (error) => {
  console.error('Server startup failed:', error)
  process.exit(1)
})

// Start HTTP server
server.listen(PORT, HOST, () => {
  const localUrl = `http://localhost:${server.address().port}`

  console.log('========================================')
  console.log('Ghritva Server Started Successfully')
  console.log(`Environment : ${dev ? 'Development' : 'Production'}`)
  console.log(`Host        : ${HOST}`)
  console.log(`Port        : ${server.address().port}`)
  console.log(`Local URL   : ${localUrl}`)
  console.log('========================================')

  // Automatically open browser on Windows
  if (
    process.platform === 'win32' &&
    process.env.GHRITVA_OPEN_BROWSER === '1'
  ) {
    const browser = spawn('explorer.exe', [localUrl], {
      windowsHide: true,
      stdio: 'ignore',
    })

    browser.on('error', () => {
      console.log(`Open ${localUrl} in your browser.`)
    })

    browser.unref()
  }
})

// Graceful shutdown
function shutdown(signal) {
  console.log(`${signal} received. Shutting down server...`)

  const timeout = setTimeout(() => {
    console.error('Shutdown timed out.')
    process.exit(1)
  }, 10000)

  timeout.unref()

  server.close((error) => {
    clearTimeout(timeout)

    if (error) {
      console.error('Shutdown error:', error)
      process.exit(1)
    }

    console.log('Server closed successfully.')
    process.exit(0)
  })
}

process.once('SIGTERM', () => shutdown('SIGTERM'))
process.once('SIGINT', () => shutdown('SIGINT'))

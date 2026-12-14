import { createServer } from 'node:http'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import express from 'express'
import { createApp } from './app.ts'
import { LibraryStore } from './database.ts'
import { seed } from './seed.ts'

const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || (dev ? 5173 : 4173))
const directory = resolve(process.env.DATA_DIR || 'data')
mkdirSync(directory, { recursive: true })

const store = new LibraryStore(resolve(directory, 'library.sqlite'), process.env.EMPTY_LIBRARY === '1' ? undefined : seed)
const app = createApp(store, resolve(directory, 'uploads'))
const server = createServer(app)
if (dev) {
  const vite = await import('vite')
  const client = await vite.createServer({ server: { middlewareMode: true, hmr: { server } } })
  app.use(client.middlewares)
} else {
  app.use(express.static('dist'))
  app.get('/{*path}', (_req, res) => { res.sendFile(resolve('dist/index.html')) })
}

server.listen(port, '127.0.0.1', () => console.log('Knowledge Graph at http://127.0.0.1:' + port))
server.on('close', () => store.close())

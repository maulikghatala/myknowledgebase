import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import express from 'express'
import { ZodError } from 'zod'
import { LibraryError, type LibraryStore } from './database.ts'
import * as validate from './validation.ts'

function imageExtension(data: Buffer) {
  if (!Buffer.isBuffer(data)) throw new LibraryError('Choose an image to upload.')
  if (data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png'
  if (data.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpg'
  if (/^GIF8[79]a/.test(data.toString('ascii', 0, 6))) return 'gif'
  if (data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') return 'webp'
  throw new LibraryError('Choose a PNG, JPEG, GIF, or WebP image.')
}

export function createApp(store: LibraryStore, uploadDir: string) {
  const app = express()
  app.disable('x-powered-by')
  mkdirSync(uploadDir, { recursive: true })

  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff')
    const origin = req.headers.origin
    if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(req.hostname) ||
        (origin && origin !== 'http://' + req.headers.host)) {
      res.status(403).json({ error: 'Open the library from its local address.' })
      return
    }
    next()
  })

  app.use('/uploads', express.static(uploadDir, { fallthrough: false, immutable: true, maxAge: '1y' }))
  const api = express.Router()
  api.use(express.json({ limit: '6mb' }))
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  api.get('/library', (_req, res) => {
    res.json(store.library())
  })
  api.get('/articles/:id', (req, res) => {
    res.json(store.article(validate.id.parse(+req.params.id)))
  })
  api.post('/topics', (req, res) => {
    res.status(201).json({ id: store.addTopic(validate.topic.parse(req.body)) })
  })
  api.put('/topics/:id', (req, res) => {
    store.editTopic(validate.id.parse(+req.params.id), validate.topic.parse(req.body))
    res.sendStatus(204)
  })
  api.delete('/topics/:id', (req, res) => {
    store.deleteTopic(validate.id.parse(+req.params.id))
    res.sendStatus(204)
  })
  api.post('/items', (req, res) => {
    const id = store.addItem(validate.location.parse(req.body), validate.item.parse(req.body))
    res.status(201).json({ id })
  })
  api.put('/items/:id', (req, res) => {
    store.editItem(validate.id.parse(+req.params.id), validate.item.parse(req.body))
    res.sendStatus(204)
  })
  api.post('/items/:id/move', (req, res) => {
    store.moveItem(validate.id.parse(+req.params.id), validate.destination.parse(req.body))
    res.sendStatus(204)
  })
  api.delete('/items/:id', (req, res) => {
    store.deleteItem(validate.id.parse(+req.params.id))
    res.sendStatus(204)
  })
  const readImage = express.raw({ type: 'image/*', limit: '10mb' })
  api.post('/images', readImage, async (req, res) => {
    const name = randomUUID() + '.' + imageExtension(req.body)
    await writeFile(join(uploadDir, name), req.body, { flag: 'wx' })
    res.status(201).json({ url: '/uploads/' + name })
  })

  // The portrait is replaceable. Keep it out of the immutable article image URLs.
  const portrait = join(uploadDir, '.profile-photo')
  api.get('/profile-photo', async (_req, res) => {
    try {
      const photo = await readFile(portrait)
      res.type(imageExtension(photo)).send(photo)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      res.sendStatus(204)
    }
  })
  api.put('/profile-photo', readImage, async (req, res) => {
    imageExtension(req.body)
    const temporary = join(uploadDir, '.' + randomUUID())
    try {
      await writeFile(temporary, req.body, { flag: 'wx' })
      await rename(temporary, portrait)
    } finally {
      await rm(temporary, { force: true })
    }
    res.sendStatus(204)
  })
  api.delete('/profile-photo', async (_req, res) => {
    await rm(portrait, { force: true })
    res.sendStatus(204)
  })

  api.use((_req, res) => { res.status(404).json({ error: 'This path does not exist.' }) })
  app.use('/api', api)
  const onError: express.ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ZodError) {
      res.status(400).json({ error: error.issues[0].message })
    } else if (error instanceof LibraryError) {
      res.status(error.status).json({ error: error.message })
    } else if (error.status === 413) {
      res.status(413).json({ error: _req.is('image/*') ? 'Images must be 10 MB or smaller.' : 'This article is too large to save.' })
    } else if (error.status === 404 || error.status === 400) {
      res.status(error.status).json({ error: 'Invalid request or missing file.' })
    } else {
      console.error(error)
      res.status(500).json({ error: 'Could not access the library. Please try again.' })
    }
  }
  app.use(onError)
  return app
}

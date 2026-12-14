import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from '../server/app.ts'
import { LibraryStore } from '../server/database.ts'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')

async function openLibrary(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'library-uploads-'))
  const store = new LibraryStore(':memory:')
  let server = createApp(store, dir).listen(0, '127.0.0.1')
  t.after(() => {
    server.close()
    store.close()
    rmSync(dir, { recursive: true, force: true })
  })
  async function address() {
    await once(server, 'listening')
    const addr = server.address()
    assert.ok(addr && typeof addr !== 'string')
    return 'http://127.0.0.1:' + addr.port
  }
  return {
    host: await address(),
    async restart() {
      server.close()
      server = createApp(store, dir).listen(0, '127.0.0.1')
      return address()
    },
  }
}

test('the local API validates edits, handles images, and rejects cross-origin writes', async t => {
  const { host } = await openLibrary(t)
  const post = (path: string, data: object, origin = host) => fetch(host + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(data),
  })
  const topic = { title: 'Local topic', description: 'Notes', icon: 'book' }
  assert.equal((await post('/api/topics', topic, 'https://example.org')).status, 403)
  assert.equal((await post('/api/topics', { ...topic, title: ' ' })).status, 400)
  const result = await post('/api/topics', topic)
  assert.equal(result.status, 201)
  const { id: topicId } = await result.json()
  const location = { topicId, parentId: null }
  assert.equal((await post('/api/items', { ...location, kind: 'folder', title: 'Folder' })).status, 201)
  assert.equal((await post('/api/items', { ...location, kind: 'link', title: 'Link', url: 'file:///test' })).status, 400)
  const upload = (body: Buffer) => fetch(host + '/api/images', {
    method: 'POST', headers: { 'Content-Type': 'image/png' }, body: new Uint8Array(body),
  })
  assert.equal((await upload(Buffer.from('not an image'))).status, 400)
  const { url } = await (await upload(png)).json()
  assert.match(url, /^\/uploads\/[a-f0-9-]+\.png$/)
  const response = await fetch(host + url)
  assert.equal(response.headers.get('content-type'), 'image/png')
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), png)
  assert.equal((await fetch(host + '/api/articles/12345')).status, 404)
})

test('the profile photo survives restart, rejects invalid replacements, and is independent of article images', async t => {
  const library = await openLibrary(t)
  let host = library.host
  const portrait = () => host + '/api/profile-photo'
  const save = (data: Buffer, type = 'image/png') => fetch(portrait(), {
    method: 'PUT', headers: { 'Content-Type': type }, body: new Uint8Array(data),
  })
  assert.equal((await fetch(portrait())).status, 204)
  const upload = await fetch(host + '/api/images', {
    method: 'POST', headers: { 'Content-Type': 'image/png' }, body: new Uint8Array(png),
  })
  const { url } = await upload.json()
  assert.equal((await save(png)).status, 204)
  host = await library.restart()
  assert.equal((await save(Buffer.from('bad file'))).status, 400)
  assert.equal((await save(Buffer.alloc(10 * 1024 * 1024 + 1))).status, 413)
  const original = await fetch(portrait())
  assert.equal(original.headers.get('content-type'), 'image/png')
  assert.deepEqual(Buffer.from(await original.arrayBuffer()), png)

  const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64')
  assert.equal((await save(gif, 'image/gif')).status, 204)
  const updated = await fetch(portrait())
  assert.equal(updated.headers.get('content-type'), 'image/gif')
  assert.deepEqual(Buffer.from(await updated.arrayBuffer()), gif)
  assert.equal((await fetch(portrait(), { method: 'DELETE' })).status, 204)
  assert.equal((await fetch(portrait())).status, 204)
  assert.deepEqual(Buffer.from(await (await fetch(host + url)).arrayBuffer()), png)
})

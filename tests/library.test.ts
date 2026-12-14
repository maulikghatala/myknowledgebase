import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LibraryStore } from '../server/database.ts'
import { seed } from '../server/seed.ts'
import { item, topic } from '../server/validation.ts'
import type { ArticleDetails } from '../shared/model.ts'

const note: ArticleDetails = {
  kind: 'article',
  title: 'Read consistency',
  body: '## Case 1\n\nA write.\n\n### Result\n\nA read.',
  sources: [
    { title: 'HTTP', url: 'https://www.rfc-editor.org/rfc/rfc9110.html' },
    { title: '', url: 'https://example.org/reference' },
  ],
}

function sample() {
  const db = new LibraryStore(':memory:')
  const topicId = db.addTopic({ title: 'Systems', description: '', icon: 'layers' })
  const top = { topicId, parentId: null }
  const folder = db.addItem(top, { kind: 'folder', title: 'Folder' })
  const nested = db.addItem({ topicId, parentId: folder }, { kind: 'folder', title: 'Nested' })
  const section = db.addItem({ topicId, parentId: nested }, { kind: 'section', title: 'Section' })
  const article = db.addItem({ topicId, parentId: section }, note)
  const link = db.addItem(top, { kind: 'link', ...note.sources[0] })
  return { db, top, folder, nested, section, article, link }
}

test('topics count only articles, including those in subfolders', t => {
  const { db, top, article, link } = sample()
  t.after(() => db.close())
  db.editTopic(top.topicId, { title: 'New name', description: 'notes', icon: 'book' })
  const { topics } = db.library()
  assert.equal(topics.length, 1)
  assert.deepEqual({ ...topics[0] }, { id: top.topicId, title: 'New name', description: 'notes', icon: 'book', count: 1 })
  db.editItem(link, { kind: 'link', title: 'Updated', url: 'https://example.org' })
  assert.equal(db.library().items.find(i => i.id === link)?.title, 'Updated')
  db.editItem(article, { ...note, body: 'New content', sources: [] })
  assert.equal(db.article(article).body, 'New content')
  assert.deepEqual(db.article(article).sources, [])
  assert.throws(() => db.article(link))
})

test('invalid moves leave the complete tree and sibling order unchanged', t => {
  const { db, top, folder, nested, article, link } = sample()
  t.after(() => db.close())
  const original = db.library()
  for (const parentId of [folder, nested, article, link, 567]) {
    assert.throws(() => db.moveItem(folder, { ...top, parentId, beforeId: null }))
  }
  assert.throws(() => db.moveItem(link, { ...top, beforeId: article }))
  assert.throws(() => db.addItem({ ...top, parentId: link }, note))
  assert.deepEqual(db.library(), original)
})

test('reordering and moving branches preserve IDs, content, and references', t => {
  const { db, top, folder, article, link } = sample()
  t.after(() => db.close())
  db.moveItem(link, { ...top, beforeId: folder })
  assert.deepEqual(db.library().items.filter(i => !i.parentId).map(i => i.id), [link, folder])
  const topicId = db.addTopic({ title: 'Other', description: '', icon: 'book' })
  assert.throws(() => db.addItem({ topicId, parentId: folder }, note))
  db.moveItem(folder, { topicId, parentId: null, beforeId: null })
  db.deleteTopic(top.topicId)
  assert.equal(db.library().items.length, 4)
  assert.equal(db.article(article).topicId, topicId)
  assert.deepEqual(db.article(article).sources, note.sources)
  assert.equal(db.library().topics[0].count, 1)
  db.deleteItem(folder)
  assert.equal(db.library().items.length, 0)
  assert.throws(() => db.article(article))
})

test('a saved library survives reopening and a cleared one stays empty', t => {
  const dir = mkdtempSync(join(tmpdir(), 'library-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, 'library.sqlite')
  let db = new LibraryStore(path, seed)
  const topicId = db.library().topics[0].id
  const id = db.addItem({ topicId, parentId: null }, note)
  const expected = db.library()
  db.close()
  db = new LibraryStore(path, seed)
  assert.deepEqual(db.library(), expected)
  assert.equal(db.article(id).body, note.body)
  assert.deepEqual(db.article(id).sources, note.sources)
  for (const topic of db.library().topics) db.deleteTopic(topic.id)
  db.close()
  db = new LibraryStore(path, seed)
  assert.deepEqual(db.library(), { topics: [], items: [] })
  db.close()
})

test('validation rejects blank names, invalid links and unsafe reference protocols', () => {
  assert.throws(() => topic.parse({ title: '   ', description: '', icon: 'book' }))
  assert.throws(() => item.parse({ kind: 'link', title: 'Link', url: 'not a URL' }))
  assert.throws(() => item.parse({ ...note, sources: [{ title: 'Bad URL', url: 'javascript:alert(1)' }] }))
  assert.deepEqual(item.parse(note), note)
})

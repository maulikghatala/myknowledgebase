import { DatabaseSync } from 'node:sqlite'
import { branchIds, isContainer } from '../shared/model.ts'
import type { Article, Destination, Item, ItemDetails, Library, Location, Topic, TopicDetails } from '../shared/model.ts'

export class LibraryError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message)
  }
}

function requireRecord<T>(record: T | undefined): T {
  if (!record) throw new LibraryError('This entry no longer exists.', 404)
  return record
}

export class LibraryStore {
  private readonly db: DatabaseSync

  constructor(file: string, seed?: (store: LibraryStore) => void) {
    this.db = new DatabaseSync(file)
    this.db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;')
    // Only seed on database creation. An intentionally empty library must stay empty.
    if (this.db.prepare('PRAGMA user_version').get()?.user_version === 0) {
      this.transaction(() => {
        this.db.exec(`
          CREATE TABLE topics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            icon TEXT NOT NULL
          );
          CREATE TABLE items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            topicId INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
            parentId INTEGER REFERENCES items(id) ON DELETE CASCADE,
            position INTEGER NOT NULL,
            kind TEXT NOT NULL CHECK (kind IN ('folder','section','link','article')),
            title TEXT NOT NULL,
            url TEXT,
            body TEXT,
            sources TEXT
          );
          CREATE INDEX siblings ON items(topicId, parentId, position);
          CREATE INDEX children ON items(parentId);
          PRAGMA user_version = 1;
        `)
        seed?.(this)
      })
    }
  }

  close() {
    this.db.close()
  }

  private transaction(fn: () => void) {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      fn()
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }

  private items() {
    return this.db.prepare(`
      SELECT id, topicId, parentId, kind, title, url FROM items
      ORDER BY topicId, parentId, position, id
    `).all() as Item[]
  }

  library(): Library {
    const topics = this.db.prepare(`
      SELECT t.*, COUNT(i.id) AS count FROM topics t
      LEFT JOIN items i ON i.topicId = t.id AND i.kind = 'article'
      GROUP BY t.id ORDER BY t.id
    `).all() as unknown as Topic[]
    return { topics, items: this.items() }
  }

  article(id: number): Article {
    const row = requireRecord(this.db.prepare(`
      SELECT id, topicId, parentId, kind, title, url, body, sources
      FROM items WHERE id = ? AND kind = 'article'
    `).get(id))
    return { ...row, sources: JSON.parse(String(row.sources)) } as Article
  }

  addTopic({ title, description, icon }: TopicDetails) {
    const result = this.db.prepare('INSERT INTO topics (title, description, icon) VALUES (?, ?, ?)')
      .run(title, description, icon)
    return Number(result.lastInsertRowid)
  }

  editTopic(id: number, { title, description, icon }: TopicDetails) {
    requireRecord(this.db.prepare('UPDATE topics SET title = ?, description = ?, icon = ? WHERE id = ? RETURNING id')
      .get(title, description, icon, id))
  }

  deleteTopic(id: number) {
    requireRecord(this.db.prepare('DELETE FROM topics WHERE id = ? RETURNING id').get(id))
  }

  private checkLocation({ topicId, parentId }: Location) {
    requireRecord(this.db.prepare('SELECT id FROM topics WHERE id = ?').get(topicId))
    if (parentId === null) return
    const parent = requireRecord(this.db.prepare('SELECT * FROM items WHERE id = ?').get(parentId)) as Item
    if (parent.topicId !== topicId || !isContainer(parent)) {
      throw new LibraryError('Choose a folder or section in this topic.')
    }
  }

  addItem(location: Location, item: ItemDetails) {
    this.checkLocation(location)
    const { topicId, parentId } = location
    const result = this.db.prepare(`
      INSERT INTO items (topicId, parentId, position, kind, title, url, body, sources)
      SELECT ?, ?, COALESCE(MAX(position), -1) + 1, ?, ?, ?, ?, ?
      FROM items WHERE topicId = ? AND parentId IS ?
    `).run(topicId, parentId, item.kind, ...details(item), topicId, parentId)
    return Number(result.lastInsertRowid)
  }

  editItem(id: number, item: ItemDetails) {
    requireRecord(this.db.prepare(`
      UPDATE items SET title = ?, url = ?, body = ?, sources = ?
      WHERE id = ? AND kind = ? RETURNING id
    `).get(...details(item), id, item.kind))
  }

  deleteItem(id: number) {
    requireRecord(this.db.prepare('DELETE FROM items WHERE id = ? RETURNING id').get(id))
  }

  moveItem(id: number, target: Destination) {
    this.transaction(() => {
      this.checkLocation(target)
      const { topicId, parentId, beforeId } = target
      const items = this.items()
      requireRecord(items.find(entry => entry.id === id))
      const moving = branchIds(items, id)
      if (parentId !== null && moving.has(parentId)) {
        throw new LibraryError('A folder or section cannot be moved inside itself.')
      }

      const siblings = items.filter(entry => entry.topicId === topicId && entry.parentId === parentId && entry.id !== id)
        .map(entry => entry.id)
      const index = beforeId === null ? siblings.length : siblings.indexOf(beforeId)
      if (index < 0) throw new LibraryError('The selected position is no longer available.')
      siblings.splice(index, 0, id)

      const changeTopic = this.db.prepare('UPDATE items SET topicId = ? WHERE id = ?')
      for (const child of moving) changeTopic.run(topicId, child)
      this.db.prepare('UPDATE items SET parentId = ? WHERE id = ?').run(parentId, id)
      const setPosition = this.db.prepare('UPDATE items SET position = ? WHERE id = ?')
      siblings.forEach((sibling, position) => setPosition.run(position, sibling))
    })
  }
}

// References are ordered, edited and saved with their article as one JSON array.
function details(item: ItemDetails) {
  return [
    item.title,
    item.kind === 'link' ? item.url : null,
    item.kind === 'article' ? item.body : null,
    item.kind === 'article' ? JSON.stringify(item.sources) : null,
  ] as const
}

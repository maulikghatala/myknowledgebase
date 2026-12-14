import { useCallback, useRef, useState, type FormEvent } from 'react'
import { Link, useBeforeUnload, useBlocker, useLoaderData, useNavigate } from 'react-router'
import { Eye, Pencil } from 'lucide-react'
import { api, errorMessage } from '../api'
import { Dialog } from '../components/Dialog'
import { Header } from '../components/Header'
import { MarkdownInput } from '../components/MarkdownInput'
import { ReferenceFields } from '../components/ReferenceFields'
import type { articleData, topicData } from '../data'
import { Markdown } from '../markdown/Markdown'
import '../styles/editor.css'

export function Editor() {
  const { article, topic, parentId, library } = useLoaderData<typeof articleData | typeof topicData>()
  const parent = library.items.find(entry => entry.id === parentId)
  const links = library.items.flatMap(item =>
    item.topicId === topic.id && item.url ? [{ title: item.title, url: item.url }] : [])
  const [title, setTitle] = useState(article?.title || '')
  const [body, setBody] = useState(article?.body || '')
  const [sources, setSources] = useState(article?.sources || [])
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const saved = useRef(false)
  const dirty = title !== (article?.title || '') || body !== (article?.body || '') ||
    JSON.stringify(sources) !== JSON.stringify(article?.sources || [])
  const blocker = useBlocker(() => dirty && !saved.current)
  useBeforeUnload(useCallback(event => {
    if (dirty && !saved.current) {
      event.preventDefault()
      event.returnValue = true
    }
  }, [dirty]))

  async function save(event: FormEvent) {
    event.preventDefault()
    if (uploading || saving) return
    if (!title.trim()) {
      setError('Give your article a title before saving.')
      setPreview(false)
      window.scrollTo(0, 0)
      return
    }
    setSaving(true)
    setError('')
    try {
      const data = { kind: 'article' as const, title, body, sources }
      let id = article?.id
      if (id) await api.editItem(id, data)
      else id = (await api.addItem({ topicId: topic.id, parentId }, data)).id
      saved.current = true
      await navigate('/articles/' + id, { replace: true })
    } catch (reason) {
      setSaving(false)
      setError(errorMessage(reason))
      window.scrollTo(0, 0)
    }
  }

  return <>
    <title>{(article ? 'Edit article' : 'New article') + ' · ' + topic.title}</title>
    <Header topic={topic} actions={<div className="editor-actions">
      <Link className="button quiet" to={article ? '/articles/' + article.id : '/topics/' + topic.id} replace>Cancel</Link>
      <button type="submit" form="editor" className="button primary" disabled={saving || uploading}>
        {saving ? 'Saving…' : 'Save'}<span> article</span>
      </button>
    </div>} />
    <main className="wrap editor">
      <form id="editor" onSubmit={save} onKeyDown={event => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
          event.preventDefault()
          event.currentTarget.requestSubmit()
        }
      }}>
        <div className="editor-heading">
          <div>
            <h1>{article ? 'Edit article' : 'New article'}</h1>
            {parent && <p>In {parent.title}</p>}
          </div>
          <div className="mode-tabs" role="group" aria-label="Editor mode">
            <button type="button" aria-pressed={!preview} disabled={uploading} onClick={() => setPreview(false)}><Pencil /> Write</button>
            <button type="button" aria-pressed={preview} disabled={uploading} onClick={() => setPreview(true)}><Eye /> Preview</button>
          </div>
        </div>
        {error && <p role="alert" className="error">{error}</p>}
        <div hidden={preview}>
          <input className="title-input" placeholder="Article title" aria-label="Article title"
            value={title} maxLength={200} onChange={event => setTitle(event.target.value)} />
          <MarkdownInput value={body} onChange={setBody} uploading={uploading} setUploading={setUploading} report={setError} />
        </div>
        {preview && <article className="reading preview">
          <h1>{title || 'Untitled article'}</h1>
          {body ? <Markdown body={body} /> : <p>Switch to Write to add content.</p>}
        </article>}
        <ReferenceFields sources={sources} links={links} update={setSources} />
      </form>
    </main>
    {blocker.state === 'blocked' && <Dialog title="Discard unsaved changes?" submit="Discard" cancel="Keep writing"
      onSubmit={() => blocker.proceed()} close={() => { if (blocker.state === 'blocked') blocker.reset() }}>
      <p>Your changes to this article will be lost.</p>
    </Dialog>}
  </>
}

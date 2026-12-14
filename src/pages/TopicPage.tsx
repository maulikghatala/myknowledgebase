import {
  ArrowUpRight, ChevronDown, ChevronRight, FilePenLine, FileText, Folder,
  FolderInput, FolderPlus, Link2, ListPlus, Pencil, Plus, Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useLoaderData, useNavigate } from 'react-router'
import { isContainer, type Item } from '../../shared/model'
import { Header } from '../components/Header'
import { Menu, type Action } from '../components/Menu'
import { TopicMark } from '../components/TopicMark'
import { TopicDialog, type TopicAction } from '../components/TopicDialog'
import { ItemDialog, type ItemAction } from '../components/ItemDialog'
import { articleCount, domain, topicData } from '../data'
import '../styles/topic.css'

export function TopicPage() {
  const { library, topic } = useLoaderData<typeof topicData>()
  const [topicAction, setTopicAction] = useState<TopicAction>()
  const [itemAction, setItemAction] = useState<ItemAction>()
  const [folded, setFolded] = useState(new Set<number>())
  const navigate = useNavigate()
  const children = new Map<number | null, Item[]>()
  for (const entry of library.items) {
    if (entry.topicId !== topic.id) continue
    if (!children.has(entry.parentId)) children.set(entry.parentId, [])
    children.get(entry.parentId)!.push(entry)
  }

  function reveal(parentId: number | null) {
    const next = new Set(folded)
    while (parentId !== null) {
      next.delete(parentId)
      parentId = library.items.find(entry => entry.id === parentId)?.parentId ?? null
    }
    setFolded(next)
  }

  function newArticle(parentId: number | null) {
    return navigate(`/topics/${topic.id}/new` + (parentId ? '?parent=' + parentId : ''))
  }

  function addOptions(parentId: number | null): Action[] {
    return [
      { label: 'New article', icon: FilePenLine, run: () => newArticle(parentId) },
      { label: 'New folder', icon: FolderPlus, run: () => setItemAction({ type: 'add', kind: 'folder', parentId }) },
      { label: 'New section', icon: ListPlus, run: () => setItemAction({ type: 'add', kind: 'section', parentId }) },
      { label: 'Add link', icon: Link2, run: () => setItemAction({ type: 'add', kind: 'link', parentId }) },
    ]
  }

  function tree(parentId: number | null) {
    return <ul className="tree">
      {children.get(parentId)?.map(item => {
        const { id, title, url, kind } = item
        const group = isContainer(item)
        const open = !folded.has(id)
        const Arrow = open ? ChevronDown : ChevronRight
        return <li key={id} className={'item-' + kind}>
          <div className="entry">
            {group ? <button className="entry-title" aria-expanded={open} onClick={() => {
              const next = new Set(folded)
              if (open) next.add(id)
              else next.delete(id)
              setFolded(next)
            }}>
              <Arrow size={16} />
              {kind === 'folder' && <Folder size={19} />}
              <span>{title}</span>
            </button> : url ?
              <a className="entry-title" href={url} target="_blank" rel="noreferrer">
                <Link2 size={18} /><span>{title}</span><ArrowUpRight size={15} />
                <small>{domain(url)}</small>
              </a> :
              <Link className="entry-title" to={'/articles/' + id}><FileText size={18} /><span>{title}</span></Link>}
            {group && <Menu label={'Add to ' + title} actions={addOptions(id)}><Plus /></Menu>}
            <Menu label={'Options for ' + title} actions={[
              { label: 'Edit ' + kind, icon: Pencil, run: () => kind === 'article' ?
                navigate('/articles/' + id + '/edit') : setItemAction({ type: 'edit', item }) },
              { label: 'Move', icon: FolderInput, run: () => setItemAction({ type: 'move', item }) },
              { label: 'Delete ' + kind, icon: Trash2, run: () => setItemAction({ type: 'delete', item }) },
            ]} />
          </div>
          {group && open && (children.has(id) ? tree(id) :
            <button className="empty-entry" onClick={() => newArticle(id)}><Plus size={15} /> New article</button>)}
        </li>
      })}
    </ul>
  }

  return <>
    <title>{topic.title + ' · Library'}</title>
    <Header topic={topic} />
    <main className="wrap topic-page">
      <div className="topic-intro">
        <TopicMark icon={topic.icon} />
        <div>
          <h1>{topic.title}</h1>
          {topic.description && <p>{topic.description}</p>}
        </div>
        <Menu label="Topic options" actions={[
          { label: 'Edit topic', icon: Pencil, run: () => setTopicAction({ type: 'edit', topic }) },
          { label: 'Delete topic', icon: Trash2, run: () => setTopicAction({ type: 'delete', topic }) },
        ]} />
      </div>
      <section aria-labelledby="contents">
        <div className="section-heading">
          <h2 id="contents">Contents <span>{articleCount(topic.count)}</span></h2>
          <Menu label="Add content" actions={addOptions(null)} className="button primary">
            <Plus /> Add content
          </Menu>
        </div>
        {children.size ? tree(null) :
          <div className="empty-state">
            <FilePenLine size={34} />
            <h3>This topic is empty</h3>
            <p>Add a folder, section, or link, or start writing.</p>
            <Link className="button" to={'/topics/' + topic.id + '/new'}>New article</Link>
          </div>}
      </section>
    </main>
    {topicAction && <TopicDialog action={topicAction} close={() => setTopicAction(undefined)} />}
    {itemAction && <ItemDialog topicId={topic.id} library={library} action={itemAction}
      reveal={reveal} close={() => setItemAction(undefined)} />}
  </>
}

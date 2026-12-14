import { useState } from 'react'
import { useNavigate, useRevalidator } from 'react-router'
import { branchIds, isContainer, type Item, type Library, type Kind } from '../../shared/model'
import { api } from '../api'
import { Dialog } from './Dialog'

type BasicKind = Exclude<Kind, 'article'>
export type ItemAction =
  | { type: 'add'; kind: BasicKind; parentId: number | null }
  | { type: 'edit' | 'delete' | 'move'; item: Item }

interface Props {
  action: ItemAction
  topicId: number
  library: Library
  close: () => void
  reveal: (parentId: number | null) => void
}

export function ItemDialog({ action, topicId, library, close, reveal }: Props) {
  const { revalidate } = useRevalidator()
  if (action.type === 'move') {
    return <MoveDialog item={action.item} library={library} close={close} reveal={reveal} />
  }
  if (action.type === 'delete') {
    const { item } = action
    const nested = branchIds(library.items, item.id).size - 1
    return <Dialog title={`Delete ${item.kind}?`} submit={'Delete ' + item.kind}
      close={close} onSubmit={async () => {
        await api.removeItem(item.id)
        await revalidate()
      }}>
      <p>“{item.title}”{nested > 0 ? ` and ${nested} nested ${nested === 1 ? 'item' : 'items'}` : ''} will be permanently deleted. This cannot be undone.</p>
    </Dialog>
  }

  const item = action.type === 'edit' ? action.item : undefined
  const kind = action.type === 'add' ? action.kind : action.item.kind as BasicKind
  const label = kind === 'link' ? 'Add link' : 'Create ' + kind
  const parentId = action.type === 'add' ? action.parentId : action.item.parentId
  const parent = library.items.find(entry => entry.id === parentId)
  return <Dialog title={item ? 'Edit ' + kind : label} submit={item ? 'Save changes' : label}
    close={close} onSubmit={async data => {
      const title = String(data.get('title'))
      const details = kind === 'link' ? { kind, title, url: String(data.get('url')) } : { kind, title }
      if (item) await api.editItem(item.id, details)
      else await api.addItem({ topicId, parentId }, details)
      reveal(parentId)
      await revalidate()
    }}>
    {parent && !item && <p>Inside “{parent.title}”</p>}
    <label>{kind === 'link' ? 'Link title' : 'Name'}
      <input name="title" required maxLength={200} defaultValue={item?.title} />
    </label>
    {kind === 'link' && <label>URL
      <input name="url" type="url" placeholder="https://" required maxLength={4096} defaultValue={item?.url || ''} />
    </label>}
  </Dialog>
}

function MoveDialog({ item, library, close, reveal }: Pick<Props, 'library' | 'close' | 'reveal'> & { item: Item }) {
  const navigate = useNavigate()
  const { revalidate } = useRevalidator()
  const [topicId, setTopicId] = useState(item.topicId)
  const [parentId, setParentId] = useState(item.parentId)
  const moving = branchIds(library.items, item.id)
  const available = library.items.filter(i => i.topicId === topicId && !moving.has(i.id))
  const containers = available.filter(isContainer)
  const siblings = available.filter(i => i.parentId === parentId)

  function path(entry: Item): string {
    const parent = containers.find(i => i.id === entry.parentId)
    return parent ? path(parent) + ' / ' + entry.title : entry.title
  }

  return <Dialog title={'Move ' + item.kind} submit="Move" close={close} onSubmit={async data => {
    const beforeId = Number(data.get('before')) || null
    await api.moveItem(item.id, { topicId, parentId, beforeId })
    if (topicId !== item.topicId) await navigate('/topics/' + topicId)
    else {
      reveal(parentId)
      await revalidate()
    }
  }}>
    <p>Moving “{item.title}”{moving.size > 1 && ' and everything inside it'}.</p>
    <label>Topic
      <select value={topicId} onChange={e => { setTopicId(Number(e.target.value)); setParentId(null) }}>
        {library.topics.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
      </select>
    </label>
    <label>Destination
      <select value={parentId || ''} onChange={e => setParentId(Number(e.target.value) || null)}>
        <option value="">Top level</option>
        {containers.map(i => <option key={i.id} value={i.id}>{path(i)}</option>)}
      </select>
    </label>
    <label>Position
      <select key={topicId + '/' + parentId} name="before">
        <option value="">At the end</option>
        {siblings.map(i => <option key={i.id} value={i.id}>Before {i.title}</option>)}
      </select>
    </label>
  </Dialog>
}

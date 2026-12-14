import { Plus, X } from 'lucide-react'
import type { Reference } from '../../shared/model'

interface Props {
  sources: Reference[]
  links: Reference[]
  update: (values: Reference[]) => void
}

export function ReferenceFields({ sources, links, update }: Props) {
  function change(index: number, patch: Partial<Reference>) {
    update(sources.map((source, i) => i === index ? { ...source, ...patch } : source))
  }

  return <section className="reference-fields" aria-labelledby="reference-heading">
    <div className="section-heading">
      <h2 id="reference-heading">References</h2>
      <button type="button" className="button quiet" onClick={() => update([...sources, { title: '', url: '' }])}>
        <Plus /> Add reference
      </button>
    </div>
    <datalist id="topic-links">
      {links.map(({ url, title }, i) => <option key={i} value={url}>{title}</option>)}
    </datalist>
    {sources.map(({ title, url }, index) =>
      <div key={index} className="reference-row">
        <input aria-label={'Reference title ' + (index + 1)} type="text" placeholder="Title (optional)" maxLength={200}
          value={title} onChange={event => change(index, { title: event.target.value })} />
        <input aria-label={'Reference URL ' + (index + 1)} type="url" list="topic-links"
          placeholder="https://" required maxLength={4096} value={url} onChange={event => {
            const value = event.target.value
            const match = links.find(link => link.url === value)
            change(index, { url: value, title: title || match?.title || '' })
          }} />
        <button className="icon-button" type="button" title="Remove reference" aria-label={'Remove reference ' + (index + 1)}
          onClick={() => update(sources.filter((_, i) => i !== index))}><X /></button>
      </div>
    )}
  </section>
}

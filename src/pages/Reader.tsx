import { ArrowUpRight, ChevronDown, Link2, List, Pencil } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { Link, useLoaderData } from 'react-router'
import type { Reference } from '../../shared/model'
import { Header } from '../components/Header'
import { articleData, domain } from '../data'
import { Markdown } from '../markdown/Markdown'
import '../styles/reader.css'

function useOutline(content: RefObject<HTMLElement | null>, body: string) {
  const [headings, setHeadings] = useState<HTMLElement[]>([])
  const [current, setCurrent] = useState('')

  useEffect(() => {
    const elements = [...content.current!.querySelectorAll<HTMLElement>('[data-outline]')]
    setHeadings(elements)
    if (!elements.length) return

    function update() {
      const top = document.querySelector('header')!.offsetHeight
      let active = elements[0]
      for (const element of elements) {
        if (element.getBoundingClientRect().top > top + 80) break
        active = element
      }
      // Near the end, several anchors can share the same scroll position.
      // Respect an explicitly selected, visible section even on a short page.
      if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
        const target = elements.find(h => '#' + encodeURIComponent(h.id) === location.hash)
        if (target && target.getBoundingClientRect().top >= top) active = target
        else if (window.scrollY > 0) active = elements[elements.length - 1]
      }
      setCurrent(active.id)
    }
    update()
    const resize = new ResizeObserver(update)
    resize.observe(content.current!)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    window.addEventListener('hashchange', update)
    return () => {
      resize.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      window.removeEventListener('hashchange', update)
    }
  }, [content, body])
  return { headings, current }
}

function Outline({ headings, current }: ReturnType<typeof useOutline>) {
  const nav = useRef<HTMLElement>(null)

  useEffect(() => {
    const list = nav.current
    const active = list?.querySelector<HTMLElement>('[aria-current]')
    if (!list || !active) return
    const { top, bottom } = active.getBoundingClientRect()
    const bounds = list.getBoundingClientRect()
    if (top < bounds.top) list.scrollTop += top - bounds.top
    if (bottom > bounds.bottom) list.scrollTop += bottom - bounds.bottom
  }, [current])

  const startLevel = Math.min(...headings.map(h => Number(h.tagName.slice(1))))
  return <nav ref={nav} aria-label="Article outline" className="outline">
    {headings.length === 0 && <p>No section headings.</p>}
    {headings.map(h => <a key={h.id} href={'#' + h.id}
      style={{ paddingLeft: 14 + (Number(h.tagName.slice(1)) - startLevel) * 13 }}
      onClick={event => event.currentTarget.closest('details')?.removeAttribute('open')}
      aria-current={current === h.id ? 'location' : undefined}>{h.dataset.outline}</a>)}
  </nav>
}

function References({ sources }: { sources: Reference[] }) {
  return <div className="sources">
    {sources.length === 0 && <p>No references added.</p>}
    {sources.map(({ title, url }, i) =>
      <a href={url} target="_blank" rel="noreferrer" key={i}>
        <span>{title || domain(url)} <ArrowUpRight size={14} /></span>
        <small>{title ? domain(url) : url}</small>
      </a>)}
  </div>
}

export function Reader() {
  const { topic, article } = useLoaderData<typeof articleData>()
  const content = useRef<HTMLElement>(null)
  const outline = useOutline(content, article.body)
  return <>
    <title>{article.title + ' · Library'}</title>
    <Header topic={topic} wide actions={<Link className="button reader-edit" aria-label="Edit article" to={'/articles/' + article.id + '/edit'}>
      <Pencil /><span>Edit</span>
    </Link>} />
    <main key={article.id} className="wrap wide reader">
      <aside className="reader-side">
        <h2>On this page</h2>
        <Outline {...outline} />
      </aside>
      <div className="reader-mobile">
        <details name="sidebar">
          <summary><List /> Outline <ChevronDown /></summary>
          <Outline {...outline} />
        </details>
        <details name="sidebar">
          <summary><Link2 /> References ({article.sources.length}) <ChevronDown /></summary>
          <References sources={article.sources} />
        </details>
      </div>
      <article ref={content} className="reading">
        <h1>{article.title}</h1>
        <Markdown body={article.body} />
      </article>
      <aside className="reader-side">
        <h2>References</h2>
        <References sources={article.sources} />
      </aside>
    </main>
  </>
}

import { Ellipsis, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

export type Action = { label: string; icon: LucideIcon; run: () => void }
interface MenuProps {
  label: string
  actions: Action[]
  className?: string
  children?: ReactNode
}

export function Menu({ label, actions, className = 'icon-button', children }: MenuProps) {
  const [open, setOpen] = useState(false)
  const [above, setAbove] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const dismiss = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  return <div ref={root} className="menu" onKeyDown={event => {
    if (event.key === 'Escape' && open) close()
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const options = [...root.current!.querySelectorAll<HTMLButtonElement>('.menu-list button')]
      const current = options.indexOf(document.activeElement as HTMLButtonElement)
      const next = event.key === 'ArrowDown' ? current + 1 : current < 0 ? options.length - 1 : current - 1
      options[(next + options.length) % options.length]?.focus()
    }
  }}>
    <button ref={trigger} type="button" className={className} aria-label={label} aria-expanded={open}
      aria-controls={open ? id : undefined} onClick={() => {
        const rect = trigger.current!.getBoundingClientRect()
        setAbove(window.innerHeight - rect.bottom < actions.length * 42 + 24 && rect.top > window.innerHeight / 2)
        setOpen(!open)
      }}>{children || <Ellipsis size={21} />}</button>
    {open && <div id={id} className={'menu-list' + (above ? ' above' : '')}>
      {actions.map(({ label, icon: Icon, run }) => <button key={label} type="button"
        onClick={() => { close(); run() }}><Icon size={16} />{label}</button>)}
    </div>}
  </div>
}

import { ChevronRight, Moon, Sun } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import type { Topic } from '../../shared/model'

function ThemeSwitch() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light')
  function select(value: string) {
    setTheme(value)
    document.documentElement.dataset.theme = value
    try {
      localStorage.setItem('library-theme', value)
    } catch { /* Switching still works in browsers with storage disabled. */ }
  }

  return <div className="themes" role="group" aria-label="Appearance">
    <button type="button" aria-label="Light mode" title="Light mode"
      aria-pressed={theme === 'light'} onClick={() => select('light')}><Sun size={17} /></button>
    <button type="button" aria-label="Dark mode" title="Dark mode"
      aria-pressed={theme === 'dark'} onClick={() => select('dark')}><Moon size={16} /></button>
  </div>
}

interface HeaderProps {
  topic?: Topic
  actions?: ReactNode
  wide?: boolean
}

export function Header({ topic, actions, wide }: HeaderProps) {
  return <header className="site-header">
    <div className={'header-inner wrap' + (wide ? ' wide' : '')}>
      <nav aria-label={topic ? 'Breadcrumb' : 'Main'}>
        <NavLink className="brand" to="/" aria-label="Home" end>
          <svg viewBox="0 0 32 32" width="30" height="30" fill="currentColor" aria-hidden="true">
            <path d="M1 6q7-1 14 4v19Q8 24 1 25zm30 0q-7-1-14 4v19q7-5 14-4z" />
            <path fill="none" stroke="currentColor" strokeWidth="1.6" d="M5 3q6 0 11 4 5-4 11-4" />
          </svg>
          <span className="page-name">Home</span>
        </NavLink>
        <NavLink to="/library" className="library-link">
          <span className="page-name">Library</span>
        </NavLink>
        {topic && <>
          <ChevronRight className="crumb-chevron" size={15} />
          <Link className="crumb" to={'/topics/' + topic.id}>{topic.title}</Link>
        </>}
      </nav>
      <div className="header-actions">{actions}<ThemeSwitch /></div>
    </div>
  </header>
}

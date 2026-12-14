import { X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { errorMessage } from '../api'

interface DialogProps {
  title: string
  submit: string
  cancel?: string
  onSubmit: (form: FormData) => Promise<unknown> | void
  close: () => void
  children: ReactNode
}

export function Dialog({ title, submit, cancel, onSubmit, close, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const headingId = useId()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    element.querySelector<HTMLElement>('input:not([type="radio"]), select, .cancel')?.focus()
    return () => element.close()
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await onSubmit(new FormData(event.currentTarget))
      close()
    } catch (reason) {
      setError(errorMessage(reason))
      setBusy(false)
    }
  }

  return <dialog ref={dialog} aria-labelledby={headingId}
    onCancel={event => { event.preventDefault(); if (!busy) close() }}
    onClick={event => { if (!busy && event.target === event.currentTarget) close() }}>
    <form onSubmit={handleSubmit}>
      <div className="dialog-head">
        <h2 id={headingId}>{title}</h2>
        <button className="icon-button" aria-label="Close" type="button" disabled={busy} onClick={close}><X /></button>
      </div>
      {children}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="dialog-foot">
        <button className="button quiet cancel" type="button" onClick={close} disabled={busy}>{cancel || 'Cancel'}</button>
        <button className="button primary" type="submit" disabled={busy}>{busy ? 'Working…' : submit}</button>
      </div>
    </form>
  </dialog>
}

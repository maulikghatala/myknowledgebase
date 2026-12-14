import { Bold, CodeXml, Heading2, ImagePlus, Italic, Link2, Sigma, Workflow } from 'lucide-react'
import { useRef } from 'react'
import { api, errorMessage } from '../api'

interface Props {
  value: string
  onChange: (text: string) => void
  uploading: boolean
  setUploading: (state: boolean) => void
  report: (message: string) => void
}

export function MarkdownInput({ value, onChange, uploading, setUploading, report }: Props) {
  const text = useRef<HTMLTextAreaElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  function insert(prefix: string, placeholder: string, suffix = '', block = false) {
    const field = text.current!
    const { selectionStart: start, selectionEnd: end } = field
    const before = field.value.slice(0, start)
    const after = field.value.slice(end)
    const selected = field.value.slice(start, end) || placeholder
    const left = (block && before && !before.endsWith('\n') ? '\n\n' : '') + prefix
    const right = suffix + (block && after && !after.startsWith('\n') ? '\n\n' : '')
    onChange(before + left + selected + right + after)
    requestAnimationFrame(() => {
      field.focus()
      field.setSelectionRange(start + left.length, start + left.length + selected.length)
    })
  }

  async function upload(file: File) {
    report('')
    setUploading(true)
    try {
      const { url } = await api.upload(file)
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[[\]\\]/g, '') || 'Image'
      insert('![', alt, '](' + url + ')', true)
    } catch (error) {
      report(errorMessage(error))
    } finally {
      setUploading(false)
    }
  }

  const fence = '```'
  const tools = [
    { label: 'Heading', Icon: Heading2, run: () => insert('## ', 'Heading', '', true) },
    { label: 'Bold', Icon: Bold, run: () => insert('**', 'bold text', '**') },
    { label: 'Italic', Icon: Italic, run: () => insert('_', 'italic text', '_') },
    { label: 'Insert link', Icon: Link2, run: () => insert('[', 'link text', '](https://)') },
    { label: 'Code block', Icon: CodeXml, run: () => insert(fence + 'typescript\n', 'const value = 42', '\n' + fence, true) },
    { label: 'Math expression', Icon: Sigma, run: () => insert('$$\n', 'a^2 + b^2 = c^2', '\n$$', true) },
    { label: 'Mermaid diagram', Icon: Workflow, run: () => insert(fence + 'mermaid\n', 'flowchart LR\n  Input --> Output', '\n' + fence, true) },
    { label: 'Upload image', Icon: ImagePlus, run: () => fileInput.current?.click() },
  ]

  return <div className="markdown-input">
    <div className="toolbar" role="group" aria-label="Markdown formatting">
      {tools.map(({ label, Icon, run }) =>
        <button className="icon-button" key={label} type="button" title={label} aria-label={label}
          disabled={uploading} onClick={run}><Icon /></button>)}
      <input type="file" ref={fileInput} hidden accept="image/png,image/webp,image/jpeg,image/gif" onChange={event => {
        const file = event.target.files?.[0]
        if (file) upload(file)
        event.target.value = ''
      }} />
      <span aria-live="polite">{uploading ? 'Uploading…' : 'Markdown'}</span>
    </div>
    <textarea ref={text} value={value} aria-label="Article content" placeholder="Start writing in Markdown…"
      readOnly={uploading} onChange={event => onChange(event.target.value)} />
  </div>
}

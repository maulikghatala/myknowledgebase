import { memo } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'
import type { Root, RootContent } from 'hast'
import 'katex/dist/katex.min.css'
import { Diagram } from './Diagram'
import '../styles/markdown.css'

function plainText(node: RootContent): string {
  if (node.type === 'text') return node.value
  if (node.type === 'element') {
    if (node.tagName === 'img') return String(node.properties.alt || '')
    return node.children.map(plainText).join('')
  }
  return ''
}

// Assign anchors after Markdown parsing so code fences and inline formatting
// can't create false headings. Each occurrence gets its own anchor.
function headingIds() {
  return (tree: Root) => {
    const used = new Set<string>()
    function visit(node: RootContent) {
      if (node.type !== 'element') return
      if (/^h[1-6]$/.test(node.tagName)) {
        const title = plainText(node).trim() || 'Section'
        const base = title.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-') || 'section'
        let id = base
        let suffix = 1
        while (used.has(id)) id = base + '-' + suffix++
        used.add(id)
        node.properties.id = id
        node.properties.dataOutline = title
      }
      node.children.forEach(visit)
    }
    tree.children.forEach(visit)
  }
}

const components: Components = {
  pre({ node, children }) {
    const code = node?.children[0]
    if (code?.type === 'element' && Array.isArray(code.properties.className)
      && code.properties.className.includes('language-mermaid')) {
      return <Diagram source={plainText(code).trim()} />
    }
    return <pre tabIndex={0}>{children}</pre>
  },
  table({ children }) {
    return <div className="table-scroll"><table>{children}</table></div>
  },
  a({ href, title, children }) {
    const external = href?.startsWith('http') || href?.startsWith('//')
    return <a href={href} title={title} target={external ? '_blank' : undefined} rel="noreferrer">{children}</a>
  },
  img({ src, alt, title }) {
    return <img src={src || undefined} alt={alt || ''} title={title} loading="lazy" />
  },
}

export const Markdown = memo(function Markdown({ body }: { body: string }) {
  return <div className="prose">
    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[headingIds, [rehypeHighlight, { plainText: ['mermaid', 'math'] }], [rehypeKatex, { trust: false }]]}
      components={components}>{body}</ReactMarkdown>
  </div>
})

import { useEffect, useState } from 'react'

let nextDiagram = 0

async function renderDiagram(source: string) {
  const { default: mermaid } = await import('mermaid')
  const styles = getComputedStyle(document.documentElement)
  const color = (name: string) => styles.getPropertyValue('--' + name).trim()
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    suppressErrorRendering: true,
    theme: 'base',
    flowchart: { htmlLabels: false },
    themeVariables: {
      fontFamily: 'Inter Variable, Helvetica, sans-serif',
      fontSize: '15px',
      darkMode: document.documentElement.dataset.theme === 'dark',
      background: color('bg'),
      primaryColor: color('subtle'),
      primaryTextColor: color('ink'),
      primaryBorderColor: color('quiet'),
      lineColor: color('body'),
      secondaryColor: color('paper'),
      tertiaryColor: color('hover'),
      edgeLabelBackground: color('bg'),
      textColor: color('ink'),
    },
  })
  const { svg } = await mermaid.render('diagram-' + ++nextDiagram, source)
  // Keep generated markup isolated from the app's DOM.
  const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement
  const width = Number(root.getAttribute('viewBox')?.split(/\s+/)[2]) || 600
  return { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), width }
}

export function Diagram({ source }: { source: string }) {
  const [image, setImage] = useState<Awaited<ReturnType<typeof renderDiagram>>>()
  const [error, setError] = useState(false)

  useEffect(() => {
    let version = 0
    async function draw() {
      const current = ++version
      try {
        const result = await renderDiagram(source)
        if (version !== current) return
        setImage(result)
        setError(false)
      } catch {
        if (version === current) setError(true)
      }
    }
    draw()
    const observer = new MutationObserver(draw)
    observer.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    return () => { observer.disconnect(); version++ }
  }, [source])

  if (error) return <div className="diagram-error">
    <p>Couldn’t render the Mermaid diagram. Check the syntax.</p>
    <pre><code>{source}</code></pre>
  </div>
  return <figure className="diagram">
    {image ? <img src={image.src} alt={'Mermaid diagram. ' + source}
      style={{ width: image.width, minWidth: image.width * .8 }} /> : 'Rendering diagram…'}
  </figure>
}

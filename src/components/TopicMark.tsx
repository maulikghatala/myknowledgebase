import { useId } from 'react'
import type { TopicIcon } from '../../shared/model'

// Small isometric symbols share the same line weight and engraved side faces.
export function TopicMark({ icon }: { icon: TopicIcon }) {
  const patternId = useId()
  const ink = 'currentColor'
  const paper = 'var(--paper)'
  const hatch = 'url(#' + patternId + ')'

  function cube(x: number, y: number) {
    return <g transform={`translate(${x} ${y})`}>
      <path d="M0 5.5 10 0l10 5.5v11L10 22 0 16.5Z" fill={paper} />
      <path d="M0 5.5 10 11v11L0 16.5Z" fill={hatch} />
      <path d="M10 11 20 5.5" />
    </g>
  }

  const marks = {
    layers: <>{[22, 11, 0].map(offset =>
      <g key={offset} transform={`translate(0 ${offset})`}>
        <path d="M3 16 30 2l27 14v3L30 33 3 19Z" fill={paper} />
        <path d="m3 16 27 14 27-14v3L30 33 3 19Z" fill={hatch} />
        <path d="M30 30v3" />
      </g>
    )}</>,
    harness: <>
      <path d="m30 2 23 13v27L30 55 7 42V15Z" />
      <path d="M7 15 30 28l23-13M30 28v27" />
      <path d="M30 2v26L7 42m23-14 23 14" strokeDasharray="2.2 3" />
      {cube(20, 17)}
      {[[30, 2], [53, 15], [53, 42], [30, 55], [7, 42], [7, 15]].map(([x, y]) =>
        <circle key={x + ',' + y} cx={x} cy={y} r="2.7" fill={paper} />
      )}
    </>,
    network: <>
      <path d="M30 16v14L11 41m19-11 19 11" strokeWidth="2" />
      <circle cx="30" cy="30" r="2.5" fill={ink} />
      {cube(20, 1)}{cube(1, 32)}{cube(39, 32)}
    </>,
    server: <>{[26, 13, 0].map(offset =>
      <g key={offset} transform={`translate(0 ${offset})`}>
        <path d="M5 11 25 1l30 13v8L35 32 5 19Z" fill={paper} />
        <path d="M35 24 55 14v8L35 32Z" fill={hatch} />
        <path d="M5 11 35 24" />
        <circle cx="10" cy="17.4" r="1.1" fill={ink} stroke="none" />
        <path d="m19 21.3 11 4.8" />
      </g>
    )}</>,
    cloud: <>
      <path d="m7 24 8-5C16 9 26 3 32 3c9-1 16 6 17 16 12 2 13 20 3 25l-8 4H14Z" fill={hatch} />
      <path d="M12 49a12.8 12.8 0 0 1 0-25.5C13 13 21 7 29 7c10 0 16 8 16 18a12.5 12.5 0 0 1-4 24Z" fill={paper} />
      <path d="M45 25 49 19" />
    </>,
    book: <>
      <path d="M3 10 30 21l27-11v32L30 54 3 42Z" fill={hatch} />
      <path d="M6 4q13 2 24 13Q41 6 54 4v35Q41 41 30 50 19 41 6 39Z" fill={paper} />
      <path d="M30 17v33M11 15l13 6m-13 2 13 6m25-14-13 6m13 2-13 6" />
    </>,
  }
  return <svg className="topic-mark" width="60" height="60" viewBox="-2 -2 64 64"
    aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
    <defs>
      <pattern id={patternId} patternUnits="userSpaceOnUse" width="3" height="3">
        <path d="m-1 1 2-2M0 3 3 0m-1 4 2-2" strokeWidth="1" strokeLinecap="butt" />
      </pattern>
    </defs>
    {marks[icon]}
  </svg>
}

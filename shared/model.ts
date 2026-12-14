export const icons = ['layers', 'harness', 'network', 'server', 'cloud', 'book'] as const
export type TopicIcon = typeof icons[number]

export interface TopicDetails {
  title: string
  description: string
  icon: TopicIcon
}

export interface Topic extends TopicDetails {
  id: number
  count: number
}

export type Kind = 'folder' | 'section' | 'link' | 'article'
export type Location = { topicId: number; parentId: number | null }
export type Destination = Location & { beforeId: number | null }
export type Item = Location & { id: number; title: string; kind: Kind; url: string | null }
export type Library = { topics: Topic[]; items: Item[] }
export type Reference = { title: string; url: string }
export type ArticleDetails = { kind: 'article'; title: string; body: string; sources: Reference[] }
export type Article = Item & ArticleDetails
export type ItemDetails = ArticleDetails | ({ kind: 'link' } & Reference) | { kind: 'folder' | 'section'; title: string }

export function isContainer(item: Item) {
  return item.kind === 'folder' || item.kind === 'section'
}

// Traverse only the selected branch. The root itself belongs to the result.
export function branchIds(items: Item[], root: number) {
  const children = new Map<number, number[]>()
  for (const { id, parentId } of items) {
    if (parentId === null) continue
    if (!children.has(parentId)) children.set(parentId, [])
    children.get(parentId)!.push(id)
  }
  const result = new Set([root])
  for (const id of result) {
    for (const child of children.get(id) ?? []) result.add(child)
  }
  return result
}

import type { LoaderFunctionArgs } from 'react-router'
import { api } from './api'
import { isContainer } from '../shared/model'

export async function topicData({ params, request }: LoaderFunctionArgs) {
  const library = await api.library()
  const topic = library.topics.find(t => t.id === Number(params.topicId))
  if (!topic) throw new Error('This topic could not be found.')
  const parent = new URL(request.url).searchParams.get('parent')
  const parentId = parent ? Number(parent) : null
  if (parentId !== null && !library.items.some(i => i.topicId === topic.id && i.id === parentId && isContainer(i))) {
    throw new Error('This folder or section could not be found.')
  }
  return { library, topic, parentId, article: undefined }
}

export async function articleData({ params }: LoaderFunctionArgs) {
  const [library, article] = await Promise.all([api.library(), api.article(Number(params.id))])
  const topic = library.topics.find(t => t.id === article.topicId)
  if (!topic) throw new Error('This topic could not be found.')
  return { library, topic, parentId: article.parentId, article }
}

export function domain(url: string) {
  return new URL(url).hostname.replace(/^www\./, '')
}

export function articleCount(count: number) {
  return count + (count === 1 ? ' article' : ' articles')
}

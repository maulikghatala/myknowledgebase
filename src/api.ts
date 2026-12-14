import type { Article, Destination, ItemDetails, Library, Location, TopicDetails } from '../shared/model'

async function request<T>(path: string, method = 'GET', data?: unknown): Promise<T> {
  const file = data instanceof File
  const response = await fetch('/api' + path, {
    method,
    headers: data && !file ? { 'Content-Type': 'application/json' } : {},
    body: file ? data : JSON.stringify(data),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(error?.error || 'Could not reach the library. Please try again.')
  }
  if (response.status === 204) return undefined as T
  if (response.headers.get('content-type')?.startsWith('image/')) return response.blob() as Promise<T>
  return response.json()
}

export const api = {
  library: () => request<Library>('/library'),
  article: (id: number) => request<Article>('/articles/' + id),
  saveTopic: (data: TopicDetails, id?: number) =>
    id ? request<void>('/topics/' + id, 'PUT', data) : request('/topics', 'POST', data),
  removeTopic: (id: number) => request<void>('/topics/' + id, 'DELETE'),
  addItem: (location: Location, data: ItemDetails) =>
    request<{ id: number }>('/items', 'POST', { ...location, ...data }),
  editItem: (id: number, data: ItemDetails) => request<void>('/items/' + id, 'PUT', data),
  removeItem: (id: number) => request<void>('/items/' + id, 'DELETE'),
  moveItem: (id: number, data: Destination) => request<void>('/items/' + id + '/move', 'POST', data),
  upload: (file: File) => request<{ url: string }>('/images', 'POST', file),
  profilePhoto: async () => (await request<Blob | undefined>('/profile-photo')) ?? null,
  saveProfilePhoto: (file: File) => request<void>('/profile-photo', 'PUT', file),
  removeProfilePhoto: () => request<void>('/profile-photo', 'DELETE'),
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}

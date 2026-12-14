import { z } from 'zod'
import { icons } from '../shared/model.ts'

export const id = z.number().int().positive()
export const location = z.object({ topicId: id, parentId: id.nullable() })
export const destination = location.extend({ beforeId: id.nullable() })

const title = z.string().trim().min(1, 'Enter a title.').max(200)
const url = z.string().trim().max(4096).pipe(z.url({ protocol: /^https?$/i, error: 'Enter a full http or https URL.' }))
export const topic = z.object({
  title,
  description: z.string().trim().max(280),
  icon: z.enum(icons),
})
export const item = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('folder'), title }),
  z.object({ kind: z.literal('section'), title }),
  z.object({ kind: z.literal('link'), title, url }),
  z.object({
    kind: z.literal('article'),
    title,
    body: z.string().max(2_000_000),
    sources: z.array(z.object({ title: z.string().trim().max(200), url })),
  }),
])

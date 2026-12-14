import { z } from 'zod'
import { categories, priorities, statuses } from './models'
export const id = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid identifier')
const text = (max: number, min = 1) => z.string().trim().min(min).max(max)
export const profile = z.object({ name: text(70, 2) }).strict()
export const login = z
  .object({
    email: text(254).email().toLowerCase(),
    password: z
      .string()
      .min(8)
      .max(72)
      .refine((s) => Buffer.byteLength(s) <= 72, 'Maximum 72 bytes'),
  })
  .strict()
export const register = login.merge(profile)
export const edit = z
  .object({ title: text(140, 3), description: text(5000, 5), category: z.enum(categories) })
  .strict()
export const create = edit.extend({ priority: z.enum(priorities).default('Medium') })
export const actions = {
  edit: edit.partial(),
  assign: z.object({ assignedTo: id.nullable() }).strict(),
  status: z.object({ status: z.enum(statuses), resolutionSummary: text(2000).optional() }).strict(),
  priority: z.object({ priority: z.enum(priorities) }).strict(),
  comments: z.object({ content: text(2000) }).strict(),
  delete: z.object({ confirm: z.literal(true) }).strict(),
}
export const paging = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict()
export const directory = paging.extend({ search: text(80, 0).optional() })
export const filters = directory.extend({
  status: z.enum(statuses).optional(),
  category: z.enum(categories).optional(),
  priority: z.enum(priorities).optional(),
  assignedTo: id.or(z.literal('unassigned')).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'title', 'priority', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})
export function literal(s: string) {
  return new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
}

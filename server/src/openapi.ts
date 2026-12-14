import { z, ZodTypeAny } from 'zod'

import * as v from './validation'
import { statuses } from './models'
const str = z.string(),
  time = str.datetime(),
  count = z.number().int()
const user = z.object({
  _id: v.id,
  name: str,
  email: str.email(),
  role: z.enum(['USER', 'ADMIN']),
  createdAt: time,
})
const person = user.pick({ _id: true, name: true }).extend({ email: str.optional() })
const ref = z.union([v.id, person])
const ticket = v.create.extend({
  _id: v.id,
  ticketNumber: str,
  description: str.optional(),
  createdBy: ref,
  assignedTo: ref.nullable(),
  status: z.enum(statuses),
  createdAt: time,
  updatedAt: time,
  resolutionSummary: str.optional(),
  resolvedAt: time.optional(),
})
const comment = z.object({
  _id: v.id,
  content: str,
  authorId: ref,
  ticketId: v.id,
  createdAt: time,
  updatedAt: time,
})
const activity = z.object({
  _id: v.id,
  performedBy: ref,
  action: str,
  ticketId: v.id,
  createdAt: time,
  previousValue: str.optional(),
  newValue: str.optional(),
})
const error = z.object({
  success: z.literal(false),
  message: str,
  code: str,
  errors: z.array(z.unknown()),
})
function schema(value: ZodTypeAny) {
  const raw = z.toJSONSchema(value, { target: 'openapi-3.0', io: 'input' })
  return JSON.parse(JSON.stringify(raw))
}
const json = (value: ZodTypeAny) => ({ 'application/json': { schema: schema(value) } })
const paths: Record<string, Record<string, unknown>> = {}
function route(
  method: string,
  path: string,
  permission: string,
  output?: ZodTypeAny,
  body?: ZodTypeAny,
  query?: ZodTypeAny,
) {
  const parameters: object[] = []
  if (path.includes('{id}'))
    parameters.push({ name: 'id', in: 'path', required: true, schema: schema(v.id) })
  if (method !== 'get')
    parameters.push({
      name: 'X-ResolveDesk',
      in: 'header',
      required: true,
      schema: { type: 'string', enum: ['1'] },
    })
  if (query)
    for (const [name, s] of Object.entries(schema(query).properties))
      parameters.push({ name, in: 'query', schema: s })
  const status = !output ? 204 : method === 'post' && path !== '/auth/login' ? 201 : 200
  const responses: Record<string, unknown> = {}
  responses[status] = {
    description: 'Success',
    ...(output
      ? {
          content: json(
            z.object({
              success: z.literal(true),
              message: str,
              data: query ? z.array(output) : output,
              ...(query
                ? {
                    pagination: z.object({
                      page: count,
                      limit: count,
                      total: count,
                      totalPages: count,
                    }),
                  }
                : {}),
            }),
          ),
        }
      : {}),
  }
  for (const [code, description] of Object.entries({
    400: 'Invalid input',
    401: 'Sign in required',
    403: 'Forbidden or origin rejected',
    404: 'Missing or inaccessible',
    409: 'Conflict',
    429: 'Rate limited',
    500: 'Internal error',
  }))
    responses[code] = { description, content: json(error) }
  paths[path] ??= {}
  paths[path][method] = {
    summary: permission,
    parameters,
    responses,
    security: permission === 'Public' ? [] : [{ session: [] }],
    ...(body ? { requestBody: { required: true, content: json(body) } } : {}),
  }
}
route('get', '/health', 'Public', z.object({ connected: z.boolean() }))
route('post', '/auth/register', 'Public', user, v.register)
route('post', '/auth/login', 'Public', user, v.login)
route('post', '/auth/logout', 'Public')
for (const path of ['/users/me', '/auth/me']) route('get', path, 'Signed in', user)
route('patch', '/users/me', 'Signed in', user, v.profile)
for (const path of ['/users', '/users/admins'])
  route('get', path, 'Admin', user, undefined, v.directory)
const item = '/tickets/{id}',
  read = 'Owner or admin'
route('post', '/tickets', 'Signed in', ticket, v.create)
route('get', '/tickets', read, ticket, undefined, v.filters)
route('get', item, read, ticket)
route('patch', item, 'Owner while open', ticket, v.actions.edit)
route('delete', item, 'Admin or owner while open and unassigned', undefined, v.actions.delete)
for (const op of ['status', 'priority', 'assign'] as const)
  route('patch', item + '/' + op, 'Admin before closure', ticket, v.actions[op])
route('get', item + '/comments', read, comment, undefined, v.paging)
route('get', item + '/activities', read, activity, undefined, v.paging)
route('post', item + '/comments', read + ' before closure', comment, v.actions.comments)
route(
  'get',
  '/dashboard/stats',
  read,
  z.object({
    counts: z.record(z.string(), count),
    total: count,
    critical: count,
    recent: z.array(
      activity
        .pick({ _id: true, ticketId: true, action: true, createdAt: true })
        .extend({ title: str }),
    ),
  }),
)
route('get', '/dashboard/trends', read, z.array(z.object({ date: str, count })))
export const spec = {
  openapi: '3.0.3',
  info: {
    title: 'ResolveDesk',
    version: '1.0.0',
    description:
      'Writes require the configured client Origin and X-ResolveDesk: 1. Use a client at that origin for mutations.',
  },
  servers: [{ url: '/api/v1' }],
  paths,
  components: {
    securitySchemes: { session: { type: 'apiKey', in: 'cookie', name: 'rd_session' } },
  },
}

import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import helmet from 'helmet'
import logger from 'pino-http'
import { rateLimit } from 'express-rate-limit'
import { env } from './env'
import { authenticate, authorize, cookie, key, session, errors, Failure, ok } from './security'
import { User } from './models'
import * as v from './validation'
export const app = express()
const api = express.Router()
if (process.env.RENDER === 'true') app.set('trust proxy', 1)
app.use(
  logger({
    enabled: env.NODE_ENV !== 'test',
    serializers: {
      req: (r) => ({ id: r.id, method: r.method }),
      res: (r) => ({ status: r.statusCode }),
    },
  }),
  helmet(),
  cors({ origin: env.CLIENT_URL, credentials: true }),
)
const limit = (max: number) =>
  rateLimit({
    windowMs: 60000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests. Try again in a minute.',
      code: 'RATE_LIMIT',
      errors: [],
    },
  })
app.use('/api/v1', api)
api.get('/health', (_, res) =>
  ok(
    res,
    { connected: mongoose.connection.readyState === 1 },
    mongoose.connection.readyState === 1 ? 200 : 503,
  ),
)
api.use(
  limit(240),
  (req, res, next) => {
    res.set('Cache-Control', 'private, no-store')
    if (
      req.method !== 'GET' &&
      req.method !== 'HEAD' &&
      (req.headers.origin !== env.CLIENT_URL || req.get('X-ResolveDesk') !== '1')
    )
      throw new Failure(403, 'Invalid request origin or header')
    next()
  },
  express.json({ limit: '32kb' }),
)
const authLimit = limit(15)
api.post('/auth/register', authLimit, session(true))
api.post('/auth/login', authLimit, session(false))
api.post('/auth/logout', (_, res) => {
  res.clearCookie(key, cookie).status(204).end()
})
api.use(authenticate)
api.get(['/auth/me', '/users/me'], (_, res) => ok(res, res.locals.user))
api.patch('/users/me', async (req, res) =>
  ok(
    res,
    await User.findByIdAndUpdate(res.locals.user._id, v.profile.parse(req.body), { new: true }),
  ),
)
api.get(['/users', '/users/admins'], authorize, async (req, res) => {
  const { page, limit, search } = v.directory.parse(req.query)
  const regex = v.literal(search || '')
  const scope = {
    ...(req.path.endsWith('admins') ? { role: 'ADMIN' as const } : {}),
    ...(search ? { $or: [{ name: regex }, { email: regex }] } : {}),
  }
  const total = await User.countDocuments(scope)
  ok(
    res,
    await User.find(scope)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    200,
    { page, limit, total, totalPages: Math.ceil(total / limit) },
  )
})
import * as service from './services'
api.param('id', (_, res, next, value) => {
  res.locals.id = v.id.parse(value)
  next()
})
api.post('/tickets', async (req, res) =>
  ok(res, await service.create(res.locals.user, req.body), 201),
)
api.get('/tickets', async (req, res) => {
  const { data, pagination } = await service.list(res.locals.user, req.query)
  ok(res, data, 200, pagination)
})
api.get('/tickets/:id', async (_, res) =>
  ok(res, await service.details(res.locals.user, res.locals.id)),
)
for (const op of ['edit', 'assign', 'status', 'priority', 'delete', 'comments'] as const) {
  const method = op === 'delete' ? 'delete' : op === 'comments' ? 'post' : 'patch'
  api[method](
    '/tickets/:id' + (['edit', 'delete'].includes(op) ? '' : '/' + op),
    async (req, res) => {
      const result = await service.change(res.locals.user, res.locals.id, op, req.body)
      if (op === 'delete') res.status(204).end()
      else ok(res, result, op === 'comments' ? 201 : 200)
    },
  )
}
for (const part of ['comments', 'activities']) {
  api.get('/tickets/:id/' + part, async (req, res) => {
    const { data, pagination } = await service.history(
      res.locals.user,
      res.locals.id,
      part === 'comments',
      req.query,
    )
    ok(res, data, 200, pagination)
  })
}
api.get('/dashboard/stats', async (_, res) => ok(res, await service.stats(res.locals.user)))
api.get('/dashboard/trends', async (_, res) => ok(res, await service.trends(res.locals.user)))
import swagger from 'swagger-ui-express'
import { spec } from './openapi'
app.get('/openapi.json', (_, res) => res.json(spec))
app.use('/api-docs', swagger.serve, swagger.setup(spec))
app.use(() => {
  throw new Failure(404, 'Resource not found')
})
app.use(errors)

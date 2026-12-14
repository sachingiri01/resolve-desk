import { RequestHandler, ErrorRequestHandler, Response } from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { ZodError } from 'zod'
import { env } from './env'
import { User, Actor } from './models'
import { login, register } from './validation'
export class Failure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}
export function ok(res: Response, data: unknown, status = 200, pagination?: object) {
  res
    .status(status)
    .json({ success: true, message: 'Operation completed successfully', data, pagination })
}
export const cookie = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/api/v1',
}
export const key = 'rd_session'
export const authenticate: RequestHandler = async (req, res, next) => {
  const token = req.headers.cookie
    ?.split(/; */)
    .find((x) => x.startsWith(key + '='))
    ?.slice(key.length + 1)
  let sub
  try {
    sub = (jwt.verify(token || '', env.JWT_SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload).sub
  } catch {
    throw new Failure(401, 'Please sign in again')
  }
  const user = await User.findById(sub)
  if (!user) throw new Failure(401, 'Session unavailable')
  res.locals.user = user
  next()
}
export function admin(actor: Actor) {
  if (actor.role !== 'ADMIN') throw new Failure(403, 'Administrator access required')
}
export const authorize: RequestHandler = (_, res, next) => {
  admin(res.locals.user)
  next()
}
export function session(signup: boolean): RequestHandler {
  return async (req, res) => {
    let user
    if (signup) {
      const { name, email, password } = register.parse(req.body)
      user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) })
    } else {
      const { email, password } = login.parse(req.body)
      user = await User.findOne({ email }).select('+passwordHash')
      if (!user || !(await bcrypt.compare(password, user.passwordHash)))
        throw new Failure(401, 'Invalid email or password')
    }
    const token = jwt.sign({ sub: user.id }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    })
    res.cookie(key, token, {
      ...cookie,
      expires: new Date((jwt.decode(token) as jwt.JwtPayload).exp! * 1000),
    })
    const { _id, name, email, role, createdAt } = user
    ok(res, { _id, name, email, role, createdAt }, signup ? 201 : 200)
  }
}
export const errors: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err)
  const issue = err instanceof ZodError
  const failure =
    err instanceof Failure
      ? err
      : issue
        ? new Failure(400, 'Validation failed')
        : err.code === 11000
          ? new Failure(409, 'Record already exists')
          : err.status === 400 || err.status === 413
            ? new Failure(400, 'Invalid or oversized request')
            : new Failure(500, 'Internal server error')
  if (failure.status === 500) req.log.error({ type: err.name }, 'Request failed')
  res.status(failure.status).json({
    success: false,
    message: failure.message,
    code: issue ? 'VALIDATION_ERROR' : 'HTTP_' + failure.status,
    errors: issue ? err.issues : [],
  })
}

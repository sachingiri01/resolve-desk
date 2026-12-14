import './env'
import { register, literal, id } from '../src/validation'
import { admin } from '../src/security'
import { Types } from 'mongoose'
test('normalizes email and refuses roles', () => {
  const body = { name: 'Ada', email: 'Ada@example.org', password: 'mypassword' }
  expect(register.parse(body).email).toBe('ada@example.org')
  expect(register.safeParse({ ...body, role: 'ADMIN' }).success).toBe(false)
})
test('restricts IDs and escapes search', () => {
  expect(id.safeParse('bad').success).toBe(false)
  expect(literal('.*').test('foo')).toBe(false)
})
test('admin boundary', () =>
  expect(() => admin({ _id: new Types.ObjectId(), role: 'USER' })).toThrow())

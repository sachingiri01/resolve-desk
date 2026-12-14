import './env'
import mongoose from 'mongoose'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import request from 'supertest'
import { app } from '../src/app'
import { User, Activity, Comment, indexes } from '../src/models'
let db: MongoMemoryReplSet
const owner = request.agent(app),
  other = request.agent(app),
  admin = request.agent(app)
const base = '/api/v1',
  tickets = base + '/tickets',
  auth = base + '/auth/'
const headers = { Origin: process.env.CLIENT_URL!, 'X-ResolveDesk': '1' }
const account = { name: 'Alex', email: 'alex@example.org', password: 'validpass' }
const data = { title: 'Network timeout', description: 'Cannot connect', category: 'Account' }
let userId: string, adminId: string, item: string, second: string
beforeAll(async () => {
  db = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  await mongoose.connect(db.getUri())
  await indexes()
})
afterAll(async () => {
  await mongoose.disconnect()
  await db?.stop()
})
test('rejects anonymous, forged origins, invalid fields and public escalation', async () => {
  await owner.get(tickets).expect(401)
  await owner
    .post(auth + 'register')
    .send(account)
    .expect(403)
  await owner
    .post(auth + 'register')
    .set(headers)
    .send({})
    .expect(400)
  await owner
    .post(auth + 'register')
    .set(headers)
    .send({ ...account, role: 'ADMIN' })
    .expect(400)
})
test('register, normalized duplicate, logout, wrong and correct credentials', async () => {
  const r = await owner
    .post(auth + 'register')
    .set(headers)
    .send(account)
    .expect(201)
  expect(r.body.data.passwordHash).toBeUndefined()
  userId = r.body.data._id
  await owner
    .post(auth + 'register')
    .set(headers)
    .send({ ...account, email: 'ALEX@example.org' })
    .expect(409)
  await owner
    .post(auth + 'logout')
    .set(headers)
    .expect(204)
  await owner.get(auth + 'me').expect(401)
  await owner
    .post(auth + 'login')
    .set(headers)
    .send({ ...account, name: undefined, password: 'incorrect' })
    .expect(401)
  await owner
    .post(auth + 'login')
    .set(headers)
    .send({ email: account.email, password: account.password })
    .expect(200)
  await other
    .post(auth + 'register')
    .set(headers)
    .send({ ...account, email: 'second@example.org' })
    .expect(201)
  const email = 'agent@example.org'
  await admin
    .post(auth + 'register')
    .set(headers)
    .send({ ...account, email })
    .expect(201)
  adminId = (await User.findOneAndUpdate({ email }, { role: 'ADMIN' }))!.id
  await admin
    .post(auth + 'login')
    .set(headers)
    .send({ email, password: account.password })
    .expect(200)
  await owner.get(base + '/users').expect(403)
  expect((await admin.get(base + '/users/admins').expect(200)).body.data).toHaveLength(1)
  await owner
    .patch(base + '/users/me')
    .set(headers)
    .send({ role: 'ADMIN' })
    .expect(400)
})
test('create, read, comment and history; isolation and invalid identifiers', async () => {
  await owner.post(tickets).set(headers).send({}).expect(400)
  item =
    tickets + '/' + (await owner.post(tickets).set(headers).send(data).expect(201)).body.data._id
  second =
    tickets +
    '/' +
    (
      await other
        .post(tickets)
        .set(headers)
        .send({ ...data, title: 'Add user', priority: 'Low' })
        .expect(201)
    ).body.data._id
  await owner.get(tickets + '/bad').expect(400)
  await other.get(item).expect(404)
  await other.delete(item).set(headers).send({ confirm: true }).expect(404)
  await other
    .post(item + '/comments')
    .set(headers)
    .send({ content: 'Hello' })
    .expect(404)
  await owner
    .post(item + '/comments')
    .set(headers)
    .send({ content: '  ' })
    .expect(400)
  await owner
    .post(item + '/comments')
    .set(headers)
    .send({ content: 'Hello' })
    .expect(201)
  expect((await owner.get(item).expect(200)).body.data.status).toBe('Open')
  expect((await owner.get(item + '/activities').expect(200)).body.data).toHaveLength(2)
  await owner.patch(item).set(headers).send({ title: 'Network down' }).expect(200)
})
test('visibility, search, sort, paging, clear and scoped totals', async () => {
  expect((await owner.get(tickets)).body.data).toHaveLength(1)
  expect(
    (await admin.get(tickets + '?priority=Medium&search=network&status=Open')).body.data,
  ).toHaveLength(1)
  expect((await admin.get(tickets + '?search=.*')).body.data).toHaveLength(0)
  expect(
    (await admin.get(tickets + '?sortBy=title&sortOrder=asc&page=2&limit=1')).body.data[0].title,
  ).toBe('Network down')
  await admin.get(tickets + '?limit=1000').expect(400)
  expect((await admin.get(tickets)).body.pagination.total).toBe(2)
  for (const [agent, n] of [
    [owner, 1],
    [admin, 2],
  ] as const) {
    const stats = (await agent.get(base + '/dashboard/stats').expect(200)).body.data
    expect(stats.total).toBe(n)
    expect(stats.counts.Open).toBe(n)
    expect((await agent.get(base + '/dashboard/trends').expect(200)).body.data).toHaveLength(14)
  }
})
test('assignment, priority, resolution and reopening enforce workflow', async () => {
  const status = (status: string, resolutionSummary?: string) =>
    admin
      .patch(item + '/status')
      .set(headers)
      .send({ status, resolutionSummary })
  await owner
    .patch(item + '/priority')
    .set(headers)
    .send({ priority: 'High' })
    .expect(403)
  await admin
    .patch(item + '/assign')
    .set(headers)
    .send({ assignedTo: userId })
    .expect(400)
  await admin
    .patch(item + '/assign')
    .set(headers)
    .send({ assignedTo: adminId })
    .expect(200)
  await owner.delete(item).set(headers).send({ confirm: true }).expect(403)
  await admin
    .patch(item + '/priority')
    .set(headers)
    .send({ priority: 'Critical' })
    .expect(200)
  await status('Closed').expect(409)
  await status('In Progress').expect(200)
  await status('Resolved').expect(400)
  await status('Resolved', 'Fixed').expect(200)
  const resolved = (await owner.get(item)).body.data
  expect(resolved.resolutionSummary).toBe('Fixed')
  expect(resolved.resolvedAt).toBeTruthy()
  expect((await owner.get(item + '/activities')).body.data[0].action).toBe('TICKET_RESOLVED')
  expect((await status('In Progress').expect(200)).body.data.resolvedAt).toBeUndefined()
  await status('Resolved', 'Verified').expect(200)
  await status('Closed').expect(200)
  await owner
    .post(item + '/comments')
    .set(headers)
    .send({ content: 'again' })
    .expect(409)
})
test('confirmation and cascade for admin and owner', async () => {
  await admin.delete(item).set(headers).send({}).expect(400)
  await admin.delete(item).set(headers).send({ confirm: true }).expect(204)
  await other.delete(second).set(headers).send({ confirm: true }).expect(204)
  expect(await Comment.countDocuments()).toBe(0)
  expect(await Activity.countDocuments()).toBe(0)
})
test('OpenAPI and Swagger served', async () => {
  expect(
    (await request(app).get('/openapi.json').expect(200)).body.paths['/tickets'].post,
  ).toBeTruthy()
  await request(app).get('/api-docs/').expect(200)
})

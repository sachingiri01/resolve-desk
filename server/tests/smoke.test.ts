import './env'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import { app } from '../src/app'
import { indexes } from '../src/models'
import mongoose from 'mongoose'
import request from 'supertest'
test('transactional create and dashboard', async () => {
  const db = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  try {
    await mongoose.connect(db.getUri())
    await indexes()
    const agent = request.agent(app)
    const headers = { Origin: process.env.CLIENT_URL!, 'X-ResolveDesk': '1' }
    await agent
      .post('/api/v1/auth/register')
      .set(headers)
      .send({ name: 'Alex', email: 'a@example.com', password: 'validpass' })
      .expect(201)
    await agent
      .post('/api/v1/tickets')
      .set(headers)
      .send({ title: 'Issue', description: 'test issue', category: 'Account' })
      .expect(201)
    expect((await agent.get('/api/v1/dashboard/stats').expect(200)).body.data.total).toBe(1)
  } finally {
    await mongoose.disconnect()
    await db.stop()
  }
})

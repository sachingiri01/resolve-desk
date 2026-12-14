import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
async function demo() {
  const db = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  try {
    Object.assign(process.env, {
      JWT_SECRET: randomBytes(32).toString('hex'),
      JWT_EXPIRES_IN: '1d',
      NODE_ENV: 'development',
      CLIENT_URL: 'http://localhost:5173',
      MONGODB_URI: db.getUri('resolvedesk'),
    })
    const { app } = await import('./app')
    const { seed } = await import('./seed')
    await mongoose.connect(process.env.MONGODB_URI!)
    await seed()
    const server = app.listen(5000, '127.0.0.1', () =>
      console.log('Disposable demo ready at http://localhost:5173'),
    )
    const close = async () => {
      server.close()
      await mongoose.disconnect()
      await db.stop()
    }
    process.once('SIGINT', close)
    process.once('SIGTERM', close)
  } catch (error) {
    await mongoose.disconnect()
    await db.stop()
    throw error
  }
}
void demo()

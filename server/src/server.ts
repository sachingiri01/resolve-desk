import { app } from './app'
import { env } from './env'
import mongoose from 'mongoose'
import { indexes } from './models'
async function start() {
  await mongoose.connect(env.MONGODB_URI, { family: 4 })
  const hello = await mongoose.connection.db!.admin().command({ hello: 1 })
  if (!hello.setName && hello.msg !== 'isdbgrid') throw Error('Replica set required')
  await indexes()
  app.listen(env.PORT)
}
start().catch(() => {
  console.error('Startup failed. Check MongoDB replica set and indexes.')
  process.exit(1)
})

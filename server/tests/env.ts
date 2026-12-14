import cryptoModule from 'node:crypto'
process.env.JWT_SECRET = cryptoModule.randomBytes(32).toString('hex')
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.JWT_EXPIRES_IN = '1d'
process.env.MONGODB_URI = 'mongodb://localhost/unused'
process.env.NODE_ENV = 'test'

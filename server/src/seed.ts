import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { env } from './env'
import { Activity, Comment, Ticket, User, categories, indexes, priorities } from './models'
import { change, create } from './services'
const issues = [
  'VPN disconnects after sleep',
  'Reset my second factor',
  'Duplicate charge for May',
  'Export reports as CSV',
  'Meeting room booking help',
  'Build runner stuck in queue',
  'Change my workspace email',
  'Missing tax invoice',
  'Add keyboard shortcuts',
  'Update office access hours',
  'File upload returns timeout',
  'Restore access to design team',
  'Incorrect seat count',
  'Weekly digest preferences',
  'New hire equipment checklist',
  'Printer missing from network',
  'Sign-in link has expired',
  'Apply nonprofit discount',
  'Dark mode for reports',
  'Where is the travel policy?',
]
const fixes = [
  'Installed the current device driver and verified connectivity.',
  'Verified identity and restored account access.',
  'Reconciled the billing record and sent a corrected receipt.',
  'Enabled the requested workspace preference.',
  'Shared the relevant internal guide and confirmed access.',
]
export async function seed() {
  if (env.NODE_ENV !== 'development') throw Error('Development only')
  const local = /^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(env.MONGODB_URI)
  const password = local ? 'DeskDemo!2026' : process.env.DEMO_PASSWORD
  if (!password || (password.length < 14 && !local) || Buffer.byteLength(password) > 72)
    throw Error('Set a private demo password')
  await indexes()
  const accounts = []
  for (const [i, name] of [
    'Avery Chen',
    'Sam Patel',
    'Maya Singh',
    'Leo Garcia',
    'Nora Park',
  ].entries()) {
    const email = ['avery', 'sam', 'maya', 'leo', 'nora'][i] + '@example.test'
    const account =
      (await User.findOne({ email })) ||
      (await User.create({
        email,
        name,
        role: i < 2 ? 'ADMIN' : 'USER',
        passwordHash: await bcrypt.hash(local && i === 0 ? 'admin123' : password, 12),
      }))
    if (account.role !== (i < 2 ? 'ADMIN' : 'USER')) throw Error('Conflicting demo account')
    accounts.push(account)
  }
  for (const [i, title] of issues.entries()) {
    const owner = accounts[2 + (i % 3)],
      agent = accounts[i % 2],
      stage = i % 4
    if (await Ticket.exists({ title, createdBy: owner._id })) continue
    const t = await create(owner, {
      title,
      category: categories[i % 5],
      priority: priorities[(i + Math.floor(i / 4)) % 4],
      description:
        title +
        '. ' +
        [
          'This blocks my daily work on the shared laptop. It started after the last update.',
          'My account settings are unavailable. Can you help me verify my identity?',
          'Please check the latest statement for our team plan and confirm the amount.',
          'This would save our operations team time during the weekly review.',
          'Please share the current process with our onboarding group.',
        ][i % 5],
    })
    if (stage) {
      await change(agent, t.id, 'assign', { assignedTo: agent.id })
      await change(agent, t.id, 'status', { status: 'In Progress' })
      await change(agent, t.id, 'comments', {
        content:
          'I’m handling this request and checking the details with our ' +
          ['IT', 'identity', 'finance', 'product', 'operations'][i % 5] +
          ' team.',
      })
    }
    if (stage >= 2)
      await change(agent, t.id, 'status', { status: 'Resolved', resolutionSummary: fixes[i % 5] })
    if (stage === 3) await change(agent, t.id, 'status', { status: 'Closed' })
    const createdAt = new Date(
      Date.now() - (((i * i + 3 * i + 1) % 13) + (i % 2)) * 86400000 - 60000,
    )
    await Ticket.collection.updateOne({ _id: t._id }, { $set: { createdAt } })
    await Activity.collection.updateOne(
      { ticketId: t._id, action: 'TICKET_CREATED' },
      { $set: { createdAt } },
    )
  }
  console.log('Demo ready', await Comment.countDocuments(), 'comments')
}
if (require.main === module)
  mongoose
    .connect(env.MONGODB_URI, { family: 4 })
    .then(seed)
    .finally(() => mongoose.disconnect())

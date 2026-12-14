import mongoose, { Types } from 'mongoose'
import { randomBytes } from 'node:crypto'
import { Activity, Actor, Comment, Ticket, User, statuses } from './models'
import { Failure, admin } from './security'
import * as v from './validation'
export const number = () => 'RD-' + randomBytes(6).toString('hex').toUpperCase()
export const scope = (a: Actor) => (a.role === 'ADMIN' ? {} : { createdBy: a._id })
export const transitions: Record<string, readonly string[]> = {
  Open: ['In Progress'],
  'In Progress': ['Open', 'Resolved'],
  Resolved: ['Closed', 'In Progress'],
  Closed: [],
}
export function transition(from: string, to: string, summary?: string) {
  if (!transitions[from]?.includes(to))
    throw new Failure(409, 'This status transition is unavailable')
  if (to === 'Resolved' && !summary) throw new Failure(400, 'Resolution summary required')
  if (to !== 'Resolved' && summary) throw new Failure(400, 'Summary only allowed when resolving')
  return to === 'Resolved'
    ? 'TICKET_RESOLVED'
    : from === 'Resolved' && to === 'In Progress'
      ? 'TICKET_REOPENED'
      : 'STATUS_CHANGED'
}
const people = 'createdBy assignedTo'
export async function details(a: Actor, id: string) {
  const ticket = await Ticket.findOne({ ...scope(a), _id: id }).populate(people, 'name email')
  if (!ticket) throw new Failure(404, 'Ticket not found')
  return ticket
}
export async function create(a: Actor, body: unknown) {
  const data = v.create.parse(body)
  return mongoose.connection.transaction(async (session) => {
    const t = await new Ticket({ ...data, ticketNumber: number(), createdBy: a._id }).save({
      session,
    })
    await new Activity({
      ticketId: t._id,
      performedBy: a._id,
      action: 'TICKET_CREATED',
      newValue: t.title,
    }).save({ session })
    return t
  })
}
export async function change(a: Actor, id: string, op: keyof typeof v.actions, body: unknown) {
  if (['assign', 'status', 'priority'].includes(op)) admin(a)
  return mongoose.connection.transaction(async (session) => {
    const t = await Ticket.findOne({ _id: id, ...scope(a) }).session(session)
    if (!t) throw new Failure(404, 'Ticket not found')
    if (op === 'delete') {
      v.actions.delete.parse(body)
      if (a.role !== 'ADMIN' && (t.status !== 'Open' || t.assignedTo))
        throw new Failure(403, 'Only open, unassigned tickets may be deleted')
      await t.deleteOne({ session })
      await Comment.deleteMany({ ticketId: id }, { session })
      await Activity.deleteMany({ ticketId: id }, { session })
      return
    }
    if (t.status === 'Closed') throw new Failure(409, 'Closed tickets are read-only')
    const record = (action: string, previousValue?: string, newValue?: string) =>
      new Activity({ ticketId: id, performedBy: a._id, action, previousValue, newValue }).save({
        session,
      })
    let result
    switch (op) {
      case 'edit': {
        if (t.status !== 'Open' || !t.createdBy.equals(a._id))
          throw new Failure(403, 'Only the creator can edit an open ticket')
        const data = v.actions.edit.parse(body)
        const keys = Object.keys(data) as (keyof typeof data)[]
        const changed = keys.filter((k) => t[k] !== data[k])
        if (!changed.length) throw new Failure(409, 'No changes')
        await record(
          'TICKET_UPDATED',
          changed.map((k) => k + ' = ' + t[k]).join(', '),
          changed.map((k) => k + ' = ' + data[k]).join(', '),
        )
        t.set(data)
        break
      }
      case 'status': {
        const { status, resolutionSummary } = v.actions.status.parse(body)
        const action = transition(t.status, status, resolutionSummary)
        await record(action, t.status, status)
        if (status === 'Resolved') {
          t.resolvedAt = new Date()
          t.resolutionSummary = resolutionSummary
        }
        if (action === 'TICKET_REOPENED') {
          t.resolvedAt = undefined
          t.resolutionSummary = undefined
        }
        t.status = status
        break
      }
      case 'assign': {
        const { assignedTo } = v.actions.assign.parse(body)
        if ((t.assignedTo?.toString() ?? null) === assignedTo)
          throw new Failure(409, 'Assignment unchanged')
        const next = assignedTo
          ? await User.findOne({ _id: assignedTo, role: 'ADMIN' }).session(session)
          : null
        if (assignedTo && !next) throw new Failure(400, 'Select a valid administrator')
        const prev = t.assignedTo ? await User.findById(t.assignedTo).session(session) : null
        await record('ASSIGNED', prev?.name || 'Unassigned', next?.name || 'Unassigned')
        t.assignedTo = next ? next._id : null
        break
      }
      case 'priority': {
        const { priority } = v.actions.priority.parse(body)
        if (t.priority === priority) throw new Failure(409, 'Priority unchanged')
        await record('PRIORITY_CHANGED', t.priority, priority)
        t.priority = priority
        break
      }
      case 'comments': {
        const { content } = v.actions.comments.parse(body)
        result = await new Comment({ ticketId: id, authorId: a._id, content }).save({ session })
        await record('COMMENT_ADDED')
        // Force a write conflict with concurrent closure or deletion.
        t.increment()
        t.updatedAt = new Date()
        break
      }
    }
    await t.save({ session })
    return result || t
  })
}
export const paginate = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
})
export async function list(a: Actor, query: unknown) {
  const { page, limit, sortBy, sortOrder, search, assignedTo, ...filters } = v.filters.parse(query)
  const regex = v.literal(search || '')
  const where = {
    ...scope(a),
    ...filters,
    ...(assignedTo ? { assignedTo: assignedTo === 'unassigned' ? null : assignedTo } : {}),
    ...(search ? { $or: [{ ticketNumber: regex }, { title: regex }, { description: regex }] } : {}),
  }
  const dir = sortOrder === 'asc' ? 1 : -1
  const [data, count] = await Promise.all([
    Ticket.find(where)
      .select('-description -resolutionSummary')
      .populate(people, 'name')
      .sort({ [sortBy]: dir, _id: dir })
      .skip((page - 1) * limit)
      .limit(limit),
    Ticket.countDocuments(where),
  ])
  return { data, pagination: paginate(page, limit, count) }
}
export async function history(a: Actor, id: string, comments: boolean, query: unknown) {
  await details(a, id)
  const { page, limit } = v.paging.parse(query)
  const where = { ticketId: id },
    sort = { createdAt: -1, _id: -1 } as const,
    offset = (page - 1) * limit
  const [data, total] = comments
    ? await Promise.all([
        Comment.find(where).sort(sort).skip(offset).limit(limit).populate('authorId', 'name'),
        Comment.countDocuments(where),
      ])
    : await Promise.all([
        Activity.find(where).sort(sort).skip(offset).limit(limit).populate('performedBy', 'name'),
        Activity.countDocuments(where),
      ])
  return { data, pagination: paginate(page, limit, total) }
}
export async function stats(a: Actor) {
  const rows = await Ticket.aggregate([
    { $match: scope(a) },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        critical: { $sum: { $cond: [{ $eq: ['$priority', 'Critical'] }, 1, 0] } },
      },
    },
  ])
  const counts = Object.fromEntries(
    statuses.map((s) => [s, rows.find((r) => r._id === s)?.count || 0]),
  )
  const recent = await Activity.aggregate([
    ...(a.role === 'ADMIN'
      ? [{ $sort: { createdAt: -1 as const, _id: -1 as const } }, { $limit: 5 }]
      : [{ $sort: { createdAt: -1 as const, _id: -1 as const } }]),
    { $lookup: { from: 'tickets', localField: 'ticketId', foreignField: '_id', as: 'ticket' } },
    { $unwind: '$ticket' },
    ...(a.role === 'ADMIN' ? [] : [{ $match: { 'ticket.createdBy': new Types.ObjectId(a._id) } }]),
    { $limit: 5 },
    { $project: { action: 1, ticketId: 1, title: '$ticket.title', createdAt: 1 } },
  ])
  return {
    counts,
    total: rows.reduce((n, r) => n + r.count, 0),
    critical: rows.reduce((n, r) => n + r.critical, 0),
    recent,
  }
}
export async function trends(a: Actor) {
  const start = new Date()
  start.setUTCHours(0, 0, 0, 0)
  start.setUTCDate(start.getUTCDate() - 13)
  const rows = await Ticket.aggregate([
    { $match: { ...scope(a), createdAt: { $gte: start } } },
    {
      $group: {
        _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d' } },
        count: { $sum: 1 },
      },
    },
  ])
  return Array.from({ length: 14 }, (_, i) => {
    const date = new Date(+start + i * 86400000).toISOString().slice(0, 10)
    return { date, count: rows.find((r) => r._id === date)?.count || 0 }
  })
}

import { model, Schema, Types } from 'mongoose'
export const categories = ['Technical', 'Account', 'Billing', 'Feature Request', 'General'] as const
export const priorities = ['Low', 'Medium', 'High', 'Critical'] as const
export const statuses = ['Open', 'In Progress', 'Resolved', 'Closed'] as const
const required = { type: String, required: true } as const
const actor = { type: Schema.Types.ObjectId, ref: 'User', required: true } as const
const ticketId = { type: Schema.Types.ObjectId, ref: 'Ticket', required: true } as const
const user = new Schema(
  {
    name: required,
    email: { ...required, trim: true, lowercase: true, unique: true },
    passwordHash: { ...required, select: false },
    role: { ...required, enum: ['USER', 'ADMIN'], default: 'USER' },
  },
  { timestamps: true },
)
user.index({ createdAt: -1, _id: -1 })
export const User = model('User', user)
export type Actor = { _id: Types.ObjectId; role: string }
const ticket = new Schema(
  {
    ticketNumber: { ...required, unique: true },
    title: required,
    description: required,
    category: { ...required, enum: categories },
    priority: { ...required, enum: priorities, default: 'Medium', index: true },
    status: { ...required, enum: statuses, default: 'Open' },
    createdBy: actor,
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    resolutionSummary: String,
    resolvedAt: Date,
  },
  { timestamps: true },
)
ticket.index({ createdAt: -1, _id: -1 })
ticket.index({ status: 1, createdAt: -1, _id: -1 })
ticket.index({ createdBy: 1, createdAt: -1, _id: -1 })
ticket.index({ createdBy: 1, status: 1, createdAt: -1, _id: -1 })
export const Ticket = model('Ticket', ticket)
const comment = new Schema({ ticketId, authorId: actor, content: required }, { timestamps: true })
comment.index({ ticketId: 1, createdAt: -1, _id: -1 })
export const Comment = model('Comment', comment)
const activity = new Schema(
  { ticketId, performedBy: actor, action: required, previousValue: String, newValue: String },
  { timestamps: { updatedAt: false } },
)
activity.index({ ticketId: 1, createdAt: -1, _id: -1 })
activity.index({ createdAt: -1, _id: -1 })
export const Activity = model('Activity', activity)
export async function indexes() {
  await Promise.all([User.init(), Ticket.init(), Comment.init(), Activity.init()])
}

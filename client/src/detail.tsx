import { useState } from 'react'
import { useLocation, useParams, useNavigate, Link } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import {
  api,
  cache,
  priorities,
  statuses,
  useData,
  useWrite,
  date,
  type Status,
  type Ticket,
  type User,
} from './api'
import {
  Button,
  ConfirmDialog,
  ErrorText,
  Modal,
  PageHeader,
  Pagination,
  PriorityBadge,
  Remote,
  Select,
  StatusBadge,
  Textarea,
  Field,
} from './ui'
import { TicketForm } from './forms'
const moves: Record<Status, string[]> = {
  Open: ['In Progress'],
  'In Progress': ['Open', 'Resolved'],
  Resolved: ['In Progress', 'Closed'],
  Closed: [],
}
export function StatusControls({ ticket: t }: { ticket: Ticket }) {
  const [summary, set] = useState('')
  const save = useWrite('/tickets/' + t._id + '/status', 'PATCH')
  return (
    <div className="grid gap-2">
      {moves[t.status].map((status) =>
        status === 'Resolved' ? (
          <Modal
            key={status}
            title="Resolve ticket"
            trigger={<Button className="primary">Resolve</Button>}
          >
            {(close) => (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  save.mutate({ status, resolutionSummary: summary }, { onSuccess: () => close() })
                }}
              >
                <Field label="Resolution summary">
                  <Textarea
                    required
                    maxLength={2000}
                    value={summary}
                    onChange={(e) => set(e.target.value)}
                  />
                </Field>
                <ErrorText error={save.error} />
                <Button disabled={!summary.trim() || save.isPending} className="primary">
                  Mark resolved
                </Button>
              </form>
            )}
          </Modal>
        ) : (
          <Button key={status} disabled={save.isPending} onClick={() => save.mutate({ status })}>
            {t.status === 'Resolved' && status === 'In Progress' ? 'Reopen' : 'Move to ' + status}
          </Button>
        ),
      )}
      <ErrorText error={save.error} />
    </div>
  )
}
function Column({ status, admin }: { status: Status; admin: boolean }) {
  const [page, set] = useState(1)
  const q = useData<Ticket[]>('/tickets?status=' + encodeURIComponent(status) + '&page=' + page)
  if (q.data && !q.data.data.length && page > 1) set(page - 1)
  return (
    <section className="column">
      <div className="between mb-4">
        <StatusBadge value={status} />
        {q.data?.pagination.total}
      </div>
      <Remote q={q} empty="No tickets">
        {(items, p) => (
          <>
            {items.map((t) => (
              <article className="panel card" key={t._id}>
                <Link className="ticket" to={'/tickets/' + t._id}>
                  <span>{t.ticketNumber}</span>
                  {t.title}
                </Link>
                <PriorityBadge value={t.priority} />
                <p>{t.assignedTo?.name || 'Unassigned'}</p>
                {admin && status !== 'Closed' && <StatusControls ticket={t} />}
              </article>
            ))}
            <Pagination info={p} set={set} />
          </>
        )}
      </Remote>
    </section>
  )
}
export function Board({ admin }: { admin: boolean }) {
  return (
    <>
      <PageHeader title="Kanban board" create />
      <div className="board">
        {statuses.map((s) => (
          <Column key={s} status={s} admin={admin} />
        ))}
      </div>
    </>
  )
}
interface Event {
  _id: string
  createdAt: string
  authorId?: User
  performedBy?: User
  action?: string
  content?: string
  previousValue?: string
  newValue?: string
}
function History({ ticket: t, comments = false }: { ticket: Ticket; comments?: boolean }) {
  const [page, set] = useState(1)
  const path = '/tickets/' + t._id + (comments ? '/comments' : '/activities')
  const q = useData<Event[]>(path + '?page=' + page)
  const [text, update] = useState('')
  const post = useWrite(path, 'POST', () => {
    update('')
    set(1)
  })
  return (
    <section className="panel">
      <h2>{comments ? 'Comments' : 'Activity history'}</h2>
      {comments && t.status !== 'Closed' && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            post.mutate({ content: text })
          }}
        >
          <Textarea
            aria-label="Comment"
            rows={3}
            placeholder="Add a comment…"
            value={text}
            maxLength={2000}
            onChange={(e) => update(e.target.value)}
          />
          <ErrorText error={post.error} />
          <Button className="primary justify-self-start" disabled={!text.trim() || post.isPending}>
            Post comment
          </Button>
        </form>
      )}
      <Remote q={q}>
        {(rows, p) => (
          <>
            {rows.map((r) => (
              <div className="event" key={r._id}>
                <strong>{(r.authorId || r.performedBy)?.name}</strong> · {date(r.createdAt, true)}
                <div className="whitespace-pre-wrap">
                  {r.content ||
                    [
                      r.action?.replaceAll('_', ' ').toLowerCase(),
                      [r.previousValue, r.newValue].filter(Boolean).join(' → '),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                </div>
              </div>
            ))}
            <Pagination info={p} set={set} />
          </>
        )}
      </Remote>
    </section>
  )
}
function Manage({ ticket: t }: { ticket: Ticket }) {
  const admins = useData<User[]>('/users/admins?limit=50')
  const assign = useWrite('/tickets/' + t._id + '/assign', 'PATCH')
  const priority = useWrite('/tickets/' + t._id + '/priority', 'PATCH')
  return (
    <div className="grid gap-3">
      <h2>Manage ticket</h2>
      <Remote q={admins}>
        {(rows) => (
          <Field label="Assign to">
            <select
              disabled={assign.isPending}
              value={t.assignedTo?._id || ''}
              onChange={(e) => assign.mutate({ assignedTo: e.target.value || null })}
            >
              <option value="">Unassigned</option>
              {rows.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </select>
          </Field>
        )}
      </Remote>
      <ErrorText error={assign.error} />
      <Field label="Priority">
        <Select
          options={priorities}
          disabled={priority.isPending}
          value={t.priority}
          onChange={(e) => priority.mutate({ priority: e.target.value })}
        />
      </Field>
      <ErrorText error={priority.error} />
      <StatusControls ticket={t} />
    </div>
  )
}
export function Details({ user }: { user: User }) {
  const { id } = useParams()
  const path = '/tickets/' + id
  const q = useData<Ticket>(path)
  const nav = useNavigate()
  const location = useLocation()
  const remove = useMutation({
    mutationFn: () => api(path, 'DELETE', { confirm: true }),
    onSuccess: () => {
      nav('/tickets', { replace: true })
      cache.invalidateQueries({ queryKey: ['data'], refetchType: 'none' })
    },
  })
  const admin = user.role === 'ADMIN'
  return (
    <Remote q={q}>
      {(t) => {
        const editable = t.createdBy._id === user._id && t.status === 'Open'
        return (
          <>
            {location.state?.created && (
              <p role="status" className="mb-3 text-emerald-700">
                Ticket created successfully
              </p>
            )}
            <p>{t.ticketNumber}</p>
            <PageHeader title={t.title} />
            <div className="details">
              <div className="grid gap-5 min-w-0">
                <section className="panel">
                  <div className="row">
                    <StatusBadge value={t.status} />
                    <PriorityBadge value={t.priority} />
                    {t.category}
                  </div>
                  <div className="my-5 whitespace-pre-wrap">{t.description}</div>
                  {t.resolutionSummary && (
                    <div className="bg-emerald-50 p-4 rounded-lg">
                      <h2>Resolution</h2>
                      {t.resolutionSummary}
                      <p>{date(t.resolvedAt!, true)}</p>
                    </div>
                  )}
                </section>
                <History ticket={t} comments />
                <History ticket={t} />
              </div>
              <aside className="panel grid gap-4">
                <h2>Ticket details</h2>
                {[
                  ['Created by', t.createdBy.name],
                  ['Assigned to', t.assignedTo?.name || 'Unassigned'],
                  ['Created', date(t.createdAt, true)],
                  ['Updated', date(t.updatedAt, true)],
                ].map(([k, v]) => (
                  <div key={k}>
                    <p>{k}</p>
                    {v}
                  </div>
                ))}
                {admin && t.status !== 'Closed' && <Manage ticket={t} />}
                {editable && (
                  <Modal title="Edit ticket" trigger={<Button>Edit ticket</Button>}>
                    {(close) => <TicketForm ticket={t} close={close} />}
                  </Modal>
                )}
                {(admin || (editable && !t.assignedTo)) && (
                  <ConfirmDialog
                    pending={remove.isPending}
                    confirm={() => remove.mutate()}
                    error={remove.error}
                  />
                )}
              </aside>
            </div>
          </>
        )
      }}
    </Remote>
  )
}

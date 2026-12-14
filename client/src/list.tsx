import { useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, RotateCcw } from 'lucide-react'
import { categories, statuses, priorities, useData, date, type Ticket, type User } from './api'
import {
  Button,
  DataTable,
  PageHeader,
  Pagination,
  PriorityBadge,
  Remote,
  SearchInput,
  Select,
  StatusBadge,
} from './ui'
export function TicketTable({
  tickets,
  compact = false,
}: {
  tickets: Ticket[]
  compact?: boolean
}) {
  return (
    <DataTable
      headers={[
        'Ticket',
        'Status',
        'Priority',
        ...(compact ? [] : ['Category', 'Assigned to']),
        'Created',
        'View',
      ]}
    >
      {tickets.map((t) => (
        <tr key={t._id}>
          <td>
            <Link className="ticket" to={'/tickets/' + t._id}>
              <span>{t.ticketNumber}</span>
              {t.title}
            </Link>
          </td>
          <td>
            <StatusBadge value={t.status} />
          </td>
          <td>
            <PriorityBadge value={t.priority} />
          </td>
          {!compact && (
            <>
              <td>{t.category}</td>
              <td>{t.assignedTo?.name || 'Unassigned'}</td>
            </>
          )}
          <td>{date(t.createdAt)}</td>
          <td>
            <Link aria-label={'View ' + t.ticketNumber} to={'/tickets/' + t._id}>
              <ArrowUpRight size={17} />
            </Link>
          </td>
        </tr>
      ))}
    </DataTable>
  )
}
function useSearch() {
  const [page, set] = useState(1)
  const [search, update] = useState('')
  const change = useCallback((s: string) => {
    update(s)
    set(1)
  }, [])
  return { page, set, search, change }
}
export function Users() {
  const { page, set, search, change } = useSearch()
  const q = useData<User[]>('/users?page=' + page + '&search=' + encodeURIComponent(search))
  return (
    <>
      <PageHeader title="Users" subtitle="People in your workspace" />
      <section className="panel flush">
        <div className="tools">
          <SearchInput change={change} />
        </div>
        <Remote q={q} empty="No matching users">
          {(rows, p) => (
            <>
              <DataTable headers={['Name', 'Email', 'Role', 'Registered']}>
                {rows.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td>{date(u.createdAt)}</td>
                  </tr>
                ))}
              </DataTable>
              <Pagination info={p} set={set} />
            </>
          )}
        </Remote>
      </section>
    </>
  )
}
export function Tickets({ admin }: { admin: boolean }) {
  const { page, set, search, change } = useSearch()
  const [filters, update] = useState<Record<string, string>>({})
  const [reset, bump] = useState(0)
  const params = new URLSearchParams({ page: String(page), search, ...filters })
  const q = useData<Ticket[]>('/tickets?' + params)
  const controls = {
    status: ['All statuses', ...statuses],
    priority: ['All priorities', ...priorities],
    category: ['All categories', ...categories],
    sortBy: ['createdAt', 'updatedAt', 'title', 'priority', 'status'],
    sortOrder: ['desc', 'asc'],
  }
  return (
    <>
      <PageHeader
        create
        title={admin ? 'All tickets' : 'My tickets'}
        subtitle="Search requests and follow their progress."
      />
      <section className="panel flush">
        <div className="tools">
          <SearchInput key={reset} change={change} />
          {Object.entries(controls).map(([key, values]) => (
            <Select
              key={key}
              aria-label={key}
              value={filters[key] || values[0]}
              options={values}
              onChange={(e) => {
                const next = { ...filters, [key]: e.target.value }
                if (!e.target.selectedIndex) delete next[key]
                update(next)
                set(1)
              }}
            />
          ))}
          <Button
            onClick={() => {
              update({})
              change('')
              bump(reset + 1)
            }}
          >
            <RotateCcw size={14} />
            Clear
          </Button>
        </div>
        <Remote q={q} empty="No matching tickets">
          {(tickets, p) => (
            <>
              <TicketTable tickets={tickets} />
              <Pagination info={p} set={set} />
            </>
          )}
        </Remote>
      </section>
    </>
  )
}

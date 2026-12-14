import { Link } from 'react-router-dom'
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import {
  Ticket as TicketIcon,
  CircleDashed,
  LoaderCircle,
  CircleCheck,
  AlertTriangle,
  type LucideIcon,
  ArrowRight,
} from 'lucide-react'
import { statuses, useData, type Status, type Ticket } from './api'
import { PageHeader, Remote, EmptyState } from './ui'
import { TicketTable } from './list'
interface Stats {
  total: number
  critical: number
  counts: Record<Status, number>
  recent: { _id: string; action: string; title: string; ticketId: string }[]
}
const colors = ['#4778ed', '#e89928', '#14a780', '#94a3b8']
function StatCard({
  label,
  count,
  icon: Icon,
  color,
}: {
  label: string
  count: number
  icon: LucideIcon
  color: string
}) {
  return (
    <section className="panel stat">
      <div className="row">
        <i style={{ color, background: color + '13' }}>
          <Icon size={17} />
        </i>
        {label}
      </div>
      <strong>{count}</strong>
    </section>
  )
}
export default function Dashboard({ admin }: { admin: boolean }) {
  const stats = useData<Stats>('/dashboard/stats')
  const trends = useData<{ date: string; count: number }[]>('/dashboard/trends')
  const latest = useData<Ticket[]>('/tickets?limit=5')
  return (
    <>
      <PageHeader
        create
        title="Overview"
        subtitle={
          admin
            ? 'A snapshot of your team’s support queue.'
            : 'Track your requests and recent updates.'
        }
      />
      <Remote q={stats}>
        {(s) => (
          <>
            <div className="stats">
              {['Total tickets', ...statuses.slice(0, 3), 'Critical'].map((label, i) => (
                <StatCard
                  key={label}
                  label={label}
                  count={
                    [
                      s.total,
                      s.counts.Open,
                      s.counts['In Progress'],
                      s.counts.Resolved,
                      s.critical,
                    ][i]
                  }
                  icon={[TicketIcon, CircleDashed, LoaderCircle, CircleCheck, AlertTriangle][i]}
                  color={['#5855df', ...colors.slice(0, 3), '#de495c'][i]}
                />
              ))}
            </div>
            <div className="charts">
              <section className="panel">
                <div className="between">
                  <h2>Ticket volume</h2>
                  <p>Last 14 days · UTC</p>
                </div>
                <Remote q={trends}>
                  {(data) => (
                    <ResponsiveContainer width="100%" height={220}>
                      <AreaChart data={data} margin={{ top: 22, right: 16, bottom: 0, left: -30 }}>
                        <defs>
                          <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#6366f1" stopOpacity=".22" />
                            <stop offset="100%" stopColor="#6366f1" stopOpacity=".01" />
                          </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} strokeDasharray="3 4" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(x) => x.slice(5)}
                          tickLine={false}
                          axisLine={false}
                          fontSize={11}
                        />
                        <YAxis
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                          fontSize={11}
                        />
                        <Tooltip />
                        <Area
                          dataKey="count"
                          name="Created"
                          type="monotone"
                          strokeWidth={2.5}
                          stroke="#5954e8"
                          fill="url(#fill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </Remote>
              </section>
              <section className="panel">
                <h2>Status distribution</h2>
                <div className="donut">
                  <div className="relative">
                    <PieChart width={154} height={166}>
                      <Pie
                        data={statuses.map((name) => ({ name, value: s.counts[name] }))}
                        dataKey="value"
                        innerRadius={54}
                        outerRadius={73}
                        paddingAngle={2}
                      >
                        {colors.map((c) => (
                          <Cell key={c} fill={c} />
                        ))}
                      </Pie>
                    </PieChart>
                    <strong>{s.total}</strong>
                  </div>
                  <div className="grow">
                    {statuses.map((k, i) => (
                      <div className="between my-3" key={k}>
                        <span>
                          <b style={{ background: colors[i] }} />
                          {k}
                        </span>
                        <strong>{s.counts[k]}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
            <section className="panel flush">
              <div className="between p-5">
                <h2>Recent tickets</h2>
                <Link className="row" to="/tickets">
                  View all <ArrowRight size={15} />
                </Link>
              </div>
              <Remote q={latest}>{(rows) => <TicketTable compact tickets={rows} />}</Remote>
            </section>
            <section className="panel mt-5">
              <h2>Recent activity</h2>
              {!s.recent.length && <EmptyState />}
              {s.recent.map((r) => (
                <div className="event" key={r._id}>
                  <Link to={'/tickets/' + r.ticketId}>{r.title}</Link> ·{' '}
                  {r.action.replaceAll('_', ' ').toLowerCase()}
                </div>
              ))}
            </section>
          </>
        )}
      </Remote>
    </>
  )
}

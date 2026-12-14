import { Component, lazy, Suspense, useState, type ReactNode } from 'react'
import { Link, Routes, Route, Navigate, NavLink, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  LayoutDashboard,
  Ticket,
  Columns3,
  PlusCircle,
  UsersRound,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react'
import { api, ApiError, cache, useWrite, type User } from './api'
import { Avatar, Button, ErrorState, ErrorText, LoadingSkeleton, Logo, PageHeader } from './ui'
import { Auth, Profile, TicketForm } from './forms'
import { Tickets, Users } from './list'
const Board = lazy(() => import('./detail').then((m) => ({ default: m.Board })))
const Details = lazy(() => import('./detail').then((m) => ({ default: m.Details })))
const Dashboard = lazy(() => import('./dashboard'))
export function RoleGuard({ admin, children }: { admin: boolean; children: ReactNode }) {
  return admin ? (
    children
  ) : (
    <>
      <PageHeader title="403 · Access denied" subtitle="Only administrators can open this page." />
      <Link to="/">Back to overview</Link>
    </>
  )
}
export function ProtectedRoute({ user, children }: { user?: User | null; children: ReactNode }) {
  return user ? children : <Navigate replace to="/login" />
}
export class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <main className="auth">
        <section>
          <h1>Something went wrong</h1>
          <a href="/">Reload workspace</a>
        </section>
      </main>
    ) : (
      this.props.children
    )
  }
}
function Workspace({ user }: { user: User }) {
  const [open, set] = useState(false)
  const admin = user.role === 'ADMIN'
  const logout = useWrite('/auth/logout', 'POST', () => {
    cache.removeQueries({ queryKey: ['data'] })
    cache.setQueryData(['me'], null)
  })
  const location = useLocation()
  const nav = [
    ['/', 'Overview', LayoutDashboard],
    ['/tickets', admin ? 'All tickets' : 'My tickets', Ticket],
    ['/board', 'Kanban board', Columns3],
    ['/new', 'Create ticket', PlusCircle],
    ['/users', 'Users', UsersRound],
    ['/settings', 'Settings', Settings],
  ] as const
  return (
    <div
      className="shell"
      onKeyDown={(e) => {
        if (e.key === 'Escape') set(false)
      }}
    >
      {open && <button className="overlay" aria-label="Close menu" onClick={() => set(false)} />}
      <nav className={open ? 'shown' : ''}>
        <Logo />
        <button className="mobile close" aria-label="Dismiss" onClick={() => set(false)}>
          <X />
        </button>
        <small>WORKSPACE</small>
        {nav.map(([to, name, Icon]) =>
          to === '/users' && !admin ? null : (
            <NavLink key={to} to={to} onClick={() => set(false)}>
              <Icon size={18} />
              {name}
            </NavLink>
          ),
        )}
        <div className="account">
          <Link to="/settings" onClick={() => set(false)} className="row">
            <Avatar user={user} />
            <div>
              {user.name}
              <p>{admin ? 'Administrator' : 'Member'}</p>
            </div>
          </Link>
          <Button
            aria-label="Log out"
            title="Log out"
            disabled={logout.isPending}
            onClick={() => logout.mutate({})}
          >
            <LogOut size={16} />
          </Button>
        </div>
        <ErrorText error={logout.error} />
      </nav>
      <div className="workspace">
        <div className="top">
          <button className="mobile" aria-label="Menu" onClick={() => set(true)}>
            <Menu />
          </button>
          <Link to="/">Workspace</Link>
          <ChevronRight size={14} />
          {nav.find(([p]) => p === location.pathname)?.[1] || 'Ticket details'}
          <Link className="ml-auto" to="/settings">
            <Avatar user={user} />
          </Link>
        </div>
        <main className="content">
          <Suspense fallback={<LoadingSkeleton />}>
            <Routes>
              <Route path="/" element={<Dashboard admin={admin} />} />
              <Route path="/tickets" element={<Tickets admin={admin} />} />
              <Route
                path="/tickets/:id"
                element={<Details key={location.pathname} user={user} />}
              />
              <Route path="/board" element={<Board admin={admin} />} />
              <Route
                path="/users"
                element={
                  <RoleGuard admin={admin}>
                    <Users />
                  </RoleGuard>
                }
              />
              <Route path="/settings" element={<Profile user={user} />} />
              <Route
                path="/new"
                element={
                  <>
                    <PageHeader
                      title="Create ticket"
                      subtitle="Tell the support team what you need."
                    />
                    <section className="panel max-w-3xl">
                      <TicketForm />
                    </section>
                  </>
                }
              />
              <Route
                path="*"
                element={
                  <>
                    <PageHeader title="404 · Page not found" />
                    <Link to="/">Back to overview</Link>
                  </>
                }
              />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  )
}
export function App() {
  const me = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return (await api<User>('/auth/me')).data
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null
        throw e
      }
    },
    staleTime: 60000,
  })
  if (me.isPending) return <LoadingSkeleton />
  if (me.isError) return <ErrorState error={me.error} retry={me.refetch} />
  return (
    <Routes>
      <Route path="/login" element={me.data ? <Navigate to="/" replace /> : <Auth key="login" />} />
      <Route
        path="/register"
        element={me.data ? <Navigate to="/" replace /> : <Auth key="signup" signup />}
      />
      <Route
        path="*"
        element={
          <ProtectedRoute user={me.data}>{me.data && <Workspace user={me.data} />}</ProtectedRoute>
        }
      />
    </Routes>
  )
}

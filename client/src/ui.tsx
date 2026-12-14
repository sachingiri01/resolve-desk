import { useEffect, useState, type ComponentProps, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowLeft, ArrowRight, Inbox, Plus, Search, X, Layers3 } from 'lucide-react'
import type { Pagination as Pages, Result } from './api'
import type { UseQueryResult } from '@tanstack/react-query'
export function Logo() {
  return (
    <strong className="logo">
      <i>
        <Layers3 size={21} />
      </i>
      ResolveDesk
    </strong>
  )
}
export function Button({ className = '', ...p }: ComponentProps<'button'>) {
  return <button className={'btn ' + className} {...p} />
}
export function Input(p: ComponentProps<'input'>) {
  return <input {...p} />
}
export function Textarea(p: ComponentProps<'textarea'>) {
  return <textarea rows={4} {...p} />
}
export function Select({
  options,
  ...p
}: ComponentProps<'select'> & { options: readonly string[] }) {
  return (
    <select {...p}>
      {options.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  )
}
export function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <label>
      {label}
      {children}
      {error && <small role="alert">{error}</small>}
    </label>
  )
}
export function Modal({
  title,
  trigger,
  children,
}: {
  title: string
  trigger: ReactNode
  children: (close: () => void) => ReactNode
}) {
  const [open, set] = useState(false)
  return (
    <Dialog.Root open={open} onOpenChange={set}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content aria-describedby={undefined} className="modal panel">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Close className="close" aria-label="Close">
            <X size={18} />
          </Dialog.Close>
          {children(() => set(false))}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
export function ConfirmDialog({
  pending,
  confirm,
  error,
}: {
  pending: boolean
  confirm: () => void
  error: Error | null
}) {
  return (
    <Modal title="Delete ticket?" trigger={<Button className="danger">Delete</Button>}>
      {(close) => (
        <>
          <p>This permanently removes the ticket, comments and history.</p>
          <ErrorText error={error} />
          <div className="row">
            <Button onClick={close}>Cancel</Button>
            <Button className="danger" disabled={pending} onClick={confirm}>
              Confirm deletion
            </Button>
          </div>
        </>
      )}
    </Modal>
  )
}
function Badge({ value }: { value: string }) {
  return (
    <span className={'badge ' + value.replace(' ', '')}>
      <b />
      {value}
    </span>
  )
}
export const StatusBadge = Badge
export const PriorityBadge = Badge
export function DataTable({ headers, children }: { headers: string[]; children: ReactNode }) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
export function Pagination({ info, set }: { info: Pages; set: (page: number) => void }) {
  return info.totalPages > 1 ? (
    <div className="row pager">
      <span>
        {info.total} results · {info.page} of {info.totalPages}
      </span>
      <Button aria-label="Previous" disabled={info.page === 1} onClick={() => set(info.page - 1)}>
        <ArrowLeft size={15} />
      </Button>
      <Button
        aria-label="Next"
        disabled={info.page >= info.totalPages}
        onClick={() => set(info.page + 1)}
      >
        <ArrowRight size={15} />
      </Button>
    </div>
  ) : null
}
export function SearchInput({ change }: { change: (s: string) => void }) {
  const [value, set] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => change(value.trim()), 350)
    return () => clearTimeout(timer)
  }, [change, value])
  return (
    <div className="search">
      <Search size={16} />
      <Input
        aria-label="Search"
        placeholder="Search…"
        value={value}
        maxLength={80}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  )
}
export const EmptyState = ({ text = 'Nothing here yet' }: { text?: string }) => (
  <div className="empty">
    <Inbox />
    {text}
  </div>
)
export const ErrorText = ({ error }: { error?: Error | null }) =>
  error ? <p role="alert">{error.message}</p> : null
export function ErrorState({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div className="empty">
      <ErrorText error={error} />
      <Button onClick={() => retry()}>Retry</Button>
    </div>
  )
}
export const LoadingSkeleton = () => (
  <div role="status" aria-label="Loading" className="animate-pulse p-5 grid gap-3">
    {[1, 2, 3].map((i) => (
      <div key={i} className="bg-slate-100 rounded h-8" />
    ))}
  </div>
)
export function Remote<T>({
  q,
  children,
  empty,
}: {
  q: UseQueryResult<Result<T>>
  children: (data: T, p: Pages) => ReactNode
  empty?: string
}) {
  if (q.isPending) return <LoadingSkeleton />
  if (q.isError) return <ErrorState error={q.error} retry={q.refetch} />
  return Array.isArray(q.data.data) && !q.data.data.length ? (
    <EmptyState text={empty} />
  ) : (
    children(q.data.data, q.data.pagination)
  )
}
export function PageHeader({
  title,
  subtitle,
  create = false,
}: {
  title: string
  subtitle?: string
  create?: boolean
}) {
  return (
    <header>
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {create && (
        <Link to="/new" className="btn primary">
          <Plus size={17} />
          Create ticket
        </Link>
      )}
    </header>
  )
}
export function Avatar({ user }: { user: { name: string } }) {
  return (
    <span className="avatar">
      {user.name
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()}
    </span>
  )
}

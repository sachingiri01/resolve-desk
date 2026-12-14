import { useMutation, useQuery, QueryClient } from '@tanstack/react-query'
export interface User {
  _id: string
  name: string
  email: string
  role: 'ADMIN' | 'USER'
  createdAt: string
}
export const statuses = ['Open', 'In Progress', 'Resolved', 'Closed'] as const
export type Status = (typeof statuses)[number]
export const priorities = ['Low', 'Medium', 'High', 'Critical'] as const
export const categories = ['Technical', 'Account', 'Billing', 'Feature Request', 'General'] as const
export interface Ticket {
  _id: string
  ticketNumber: string
  title: string
  description: string
  status: Status
  category: (typeof categories)[number]
  priority: (typeof priorities)[number]
  createdBy: User
  assignedTo: User | null
  createdAt: string
  updatedAt: string
  resolutionSummary?: string
  resolvedAt?: string
}
export interface Pagination {
  page: number
  totalPages: number
  total: number
  limit: number
}
export interface Result<T> {
  data: T
  pagination: Pagination
}
export const cache = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 15000 } },
})
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<Result<T>> {
  const response = await fetch(
    (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1') + path,
    {
      method,
      credentials: 'include',
      headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-ResolveDesk': '1' },
      body: JSON.stringify(body),
    },
  )
  if (response.status === 204) return { data: null } as unknown as Result<T>
  const json = await response.json().catch(() => null)
  if (!response.ok || !json?.success) {
    if (response.status === 401 && !path.startsWith('/auth/')) {
      cache.removeQueries({ queryKey: ['data'] })
      cache.setQueryData(['me'], null)
    }
    const first = json?.errors?.[0]
    throw new ApiError(
      first ? first.path.join('.') + ' ' + first.message : json?.message || 'Service unavailable',
      response.status,
    )
  }
  return json
}
export function useData<T>(path: string, enabled = true) {
  return useQuery({ queryKey: ['data', path], queryFn: () => api<T>(path), enabled })
}
export function useWrite<T = unknown>(path: string, method: string, done?: (data: T) => void) {
  return useMutation({
    mutationFn: (body: unknown) => api<T>(path, method, body),
    onSuccess: async (r) => {
      await cache.invalidateQueries({ queryKey: ['data'] })
      done?.(r.data)
    },
  })
}
export const date = (s: string, time = false) =>
  new Date(s).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...(time ? { hour: 'numeric', minute: '2-digit' } : {}),
  })

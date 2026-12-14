// @vitest-environment jsdom
import { afterEach, test, expect } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { cache, type Ticket } from './api'
import { Auth, TicketForm } from './forms'
import { ProtectedRoute, RoleGuard } from './App'
import { TicketTable } from './list'
import { StatusBadge, PriorityBadge, LoadingSkeleton, ErrorState } from './ui'
const view = (ui: ReactNode) =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={cache}>{ui}</QueryClientProvider>
    </MemoryRouter>,
  )
afterEach(cleanup)
test('login validation', async () => {
  view(<Auth />)
  fireEvent.click(screen.getByText('Sign in'))
  expect(await screen.findAllByRole('alert')).toHaveLength(2)
})
test('creation validation', async () => {
  view(<TicketForm />)
  fireEvent.click(screen.getByText('Create ticket'))
  expect(await screen.findAllByRole('alert')).toHaveLength(2)
})
test('ticket rows', () => {
  view(
    <TicketTable
      tickets={[
        {
          _id: '1',
          title: 'Connection lost',
          createdAt: new Date().toISOString(),
          priority: 'Low',
          status: 'Open',
        } as Ticket,
      ]}
    />,
  )
  expect(screen.getByText('Connection lost')).toBeTruthy()
})
test('loading and error', () => {
  view(
    <>
      <LoadingSkeleton />
      <ErrorState error={Error('Offline')} retry={() => {}} />
    </>,
  )
  expect(screen.getByRole('status')).toBeTruthy()
  expect(screen.getByText('Offline')).toBeTruthy()
})
test('role guard hides actions', () => {
  view(
    <RoleGuard admin={false}>
      <button>Assign</button>
    </RoleGuard>,
  )
  expect(screen.queryByText('Assign')).toBeNull()
})
test('protected route', () => {
  view(
    <Routes>
      <Route path="/" element={<ProtectedRoute>Secret</ProtectedRoute>} />
      <Route path="/login" element="Sign in" />
    </Routes>,
  )
  expect(screen.getByText('Sign in')).toBeTruthy()
})
test('badges include text', () => {
  view(
    <>
      <StatusBadge value="Resolved" />
      <PriorityBadge value="Critical" />
    </>,
  )
  expect(screen.getByText('Resolved')).toBeTruthy()
  expect(screen.getByText('Critical')).toBeTruthy()
})

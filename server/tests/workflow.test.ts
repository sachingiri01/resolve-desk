import './env'
import { number, transition } from '../src/services'
test('human ids', () => {
  expect(number()).toMatch(/^RD-[A-F0-9]{12}$/)
  expect(new Set(Array.from({ length: 500 }, number)).size).toBe(500)
})
test('workflow edges', () => {
  expect(transition('Open', 'In Progress')).toBe('STATUS_CHANGED')
  expect(transition('In Progress', 'Open')).toBe('STATUS_CHANGED')
  expect(transition('Resolved', 'In Progress')).toBe('TICKET_REOPENED')
  expect(() => transition('Closed', 'Open')).toThrow()
  expect(() => transition('In Progress', 'Resolved')).toThrow()
})

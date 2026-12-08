import { ApiError, errorText } from '@/api/client'
import { describedBy } from '@/lib/described-by'
import { stepState } from '@/lib/step-state'

describe('stepState', () => {
  it('places a step before, at or after the current one', () => {
    expect([0, 1, 2].map((step) => stepState(step, 1))).toEqual(['past', 'now', 'next'])
  })
})

describe('describedBy', () => {
  it('lists the hint and error ids that exist', () => {
    expect(describedBy('f', {})).toBeUndefined()
    expect(describedBy('f', { hint: 'Hint' })).toBe('f-hint')
    expect(describedBy('f', { hint: 'Hint', error: 'Wrong' })).toBe('f-hint f-error')
  })
})

describe('errorText', () => {
  it('maps known statuses and falls back to the server message', () => {
    const conflict = new ApiError(409, 'conflict')
    expect(errorText(null)).toBeNull()
    expect(errorText(conflict, { 409: 'Taken.' })).toBe('Taken.')
    expect(errorText(conflict, { 404: 'Missing.' })).toBe('conflict')
    expect(errorText(new TypeError('Failed to fetch'))).toBe('Failed to fetch')
  })
})

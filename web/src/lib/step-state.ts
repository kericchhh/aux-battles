type StepState = 'past' | 'now' | 'next'

export function stepState(index: number, current: number): StepState {
  if (index < current) return 'past'
  return index === current ? 'now' : 'next'
}

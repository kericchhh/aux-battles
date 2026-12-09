import { screen } from '@testing-library/react'

import type { Battle } from '@/api/battles'
import { routes as appRoutes } from '@/router'
import { BattlePage } from '@/routes/battle'
import { json, mockApi, renderRoute, renderRoutes } from './render'

export const renderBattlePage = () =>
  renderRoute(<BattlePage />, '/battles/b1', '/battles/:battleId')

export function renderBattle(view: Battle, routes = {}) {
  const fetch = mockApi({ 'GET /battles/b1': () => json(view), ...routes })
  return { fetch, ...renderBattlePage() }
}

export function renderBattleInApp(view: Battle, extra = {}) {
  const fetch = mockApi({
    'GET /users/me': () =>
      json({ id: 'u1', username: 'ana', email: 'ana@example.com', role: 'USER' }),
    'GET /battles/b1': () => json(view),
    ...extra,
  })
  return { fetch, ...renderRoutes(appRoutes, '/battles/b1') }
}

export function requestBody(fetch: ReturnType<typeof mockApi>, method: string, path: string) {
  const call = fetch.mock.calls.find(
    ([url, init]) => init?.method === method && String(url).endsWith(path),
  )
  return call && JSON.parse(String(call[1]?.body))
}

export const announced = (text: string) =>
  screen.getAllByRole('status').filter((region) => region.textContent?.includes(text))

export function preferReducedMotion() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

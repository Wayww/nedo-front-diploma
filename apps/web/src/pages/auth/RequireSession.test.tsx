import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../shared/api/http'
import { getSession } from '../../features/auth/auth.api'
import { RequireSession } from './RequireSession'

vi.mock('../../features/auth/auth.api', () => ({ getSession: vi.fn() }))
afterEach(cleanup)

function Destination() {
  const location = useLocation()
  return <p>{String(location.state?.returnTo)}</p>
}

function visitProtectedPage() {
  const client = new QueryClient()
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/market/VOO?tab=price#chart']}><Routes>
    <Route path="/auth" element={<Destination/>}/>
    <Route element={<RequireSession/>}><Route path="/market/:ticker" element={<h1>Карточка актива</h1>}/></Route>
  </Routes></MemoryRouter></QueryClientProvider>)
}

describe('защищённый маршрут', () => {
  it('сохраняет весь адрес для возврата после 401', async () => {
    vi.mocked(getSession).mockRejectedValueOnce(new ApiError('Требуется вход', 401))
    visitProtectedPage()
    expect(await screen.findByText('/market/VOO?tab=price#chart')).toBeTruthy()
    expect(screen.queryByText('Карточка актива')).toBeNull()
  })

  it('показывает восстановление при сбое сервиса', async () => {
    vi.mocked(getSession).mockRejectedValueOnce(new ApiError('Ошибка сервиса', 503))
    visitProtectedPage()
    expect(await screen.findByRole('button', { name: 'Повторить' })).toBeTruthy()
    expect(screen.queryByText('/market/VOO?tab=price#chart')).toBeNull()
  })
})

import { useQuery } from '@tanstack/react-query'
import { Navigate, Outlet, useLocation } from 'react-router'
import { getSession } from '../../features/auth/auth.api'
import { ApiError } from '../../shared/api/http'
import '../first-flow/first-flow.css'

export function RequireSession() {
  const location = useLocation()
  const session = useQuery({
    queryKey: ['session'],
    queryFn: ({ signal }) => getSession(signal),
    staleTime: 30_000,
    retry: false,
  })

  if (session.error instanceof ApiError && session.error.status === 401) {
    const returnTo = location.pathname + location.search + location.hash
    return <Navigate to="/auth" replace state={{ returnTo }} />
  }
  if (session.data) {
    if (!session.data.hasProfile && location.pathname !== '/profile/setup') {
      return <Navigate to="/profile/setup" replace />
    }
    return <Outlet />
  }
  if (session.isError) {
    return <main className="flow"><section className="flow-card" role="alert">
      <h1>Не удалось проверить сессию</h1>
      <p>Проверьте соединение и повторите попытку.</p>
      <button type="button" onClick={() => void session.refetch()}>Повторить</button>
    </section></main>
  }
  return <main className="launch" role="status"><span className="launch-spinner" />Проверяем сессию…</main>
}

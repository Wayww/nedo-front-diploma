import { Icon } from '../../shared/ui/Icon'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router'
import { getSession, signOut } from '../../features/auth/auth.api'
import { getCurrentProfile } from '../../features/risk-profile/profile.api'
import { getServiceInfo } from '../../features/evidence/evidence.api'
import { Button } from '../../shared/ui/actions'
import { PrivacyControls } from './PrivacyControls'
import '../first-flow/first-flow.css'
import '../market/market.css'
import './profile.css'

export function ProfilePage() {
  const navigate = useNavigate()
  const client = useQueryClient()
  const session = useQuery({ queryKey: ['session'], queryFn: ({ signal }) => getSession(signal), retry: false })
  const profile = useQuery({ queryKey: ['profile', 'current'], queryFn: ({ signal }) => getCurrentProfile(signal), retry: false })
  const logout = useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      client.clear()
      try {
        localStorage.removeItem('investment-dss:brief-day')
        sessionStorage.removeItem('investment-dss:brief-day')
      } catch { /* storage is optional */ }
      void navigate('/auth', { replace: true })
    },
  })

  return (
    <main className="flow profile-page">
      <header className="flow-head">
        <Link className="profile-back" to="/home" aria-label="Назад"><Icon name="arrow-left" /></Link>
        <strong>Профиль</strong>
      </header>
      <h1>Профиль</h1>
      <section className="flow-card">
        <strong>{session.data?.user.email ?? 'Аккаунт'}</strong>
        <span className="flow-muted">{session.isError ? 'Не удалось загрузить аккаунт' : session.isPending ? 'Загрузка…' : 'Вы вошли в аккаунт'}</span>
        {profile.data && <span>Риск-профиль сохранён</span>}
      </section>
      <nav className="profile-settings" aria-label="Настройки профиля">
        <Link to="/profile/parameters">Мои параметры <Icon name="caret-right" size="sm" /></Link>
        <Link to="/profile/notifications">Уведомления <Icon name="caret-right" size="sm" /></Link>
        <Link to="/profile/language">Язык <Icon name="caret-right" size="sm" /></Link>
        <Link to="/profile/data">Данные и методика <Icon name="caret-right" size="sm" /></Link>
        <Link to="/profile/privacy">Конфиденциальность <Icon name="caret-right" size="sm" /></Link>
        <Link to="/profile/limits">Ограничения сервиса <Icon name="caret-right" size="sm" /></Link>
      </nav>
      <div className="profile-session-actions">
        {logout.isError && <p role="alert" className="flow-error">Не удалось завершить сессию.</p>}
        <Button variant="secondary" fullWidth disabled={logout.isPending} loading={logout.isPending}
          loadingLabel="Выходим…" onClick={() => logout.mutate()}>
          Выйти
        </Button>
      </div>
    </main>
  )
}
export function ParametersPage(){const profile=useQuery({queryKey:['profile','current'],queryFn:({signal})=>getCurrentProfile(signal),retry:false});return <main className="flow"><header className="flow-head"><Link to="/profile" aria-label="Назад"><Icon name="arrow-left" /></Link><strong>Мои параметры</strong></header>{profile.isPending ? <p>Загрузка…</p> : profile.isError ? <section className="flow-card"><p role="alert">Параметры недоступны.</p><button onClick={()=>void profile.refetch()}>Повторить</button></section> : <><h1>Инвестиционные параметры</h1><section className="flow-card"><div className="detail-row"><span>Указанная сумма</span><strong>{profile.data.input.amountKzt.toLocaleString('ru-RU')} ₸</strong></div><div className="detail-row"><span>Резерв в сумме</span><strong>{profile.data.input.includesReserve ? `${profile.data.input.reserveKzt.toLocaleString('ru-RU')} ₸`:'Не включён'}</strong></div><div className="detail-row"><span>Для анализа</span><strong>{(profile.data.input.amountKzt-(profile.data.input.includesReserve?profile.data.input.reserveKzt:0)).toLocaleString('ru-RU')} ₸</strong></div><div className="detail-row"><span>Горизонт</span><strong>{profile.data.input.horizonMonths} мес.</strong></div><div className="detail-row"><span>Лимит потерь</span><strong>{profile.data.input.maxLossPercent}%</strong></div></section><Link className="flow-primary dashboard-action" to="/profile/setup?edit=1">Изменить параметры</Link><Link className="analysis-edit" to="/analysis/new">Провести анализ</Link></>}</main>}
export function ProfileInfoPage({section}:{section?:'terms'|'privacy'} = {}){const params=useParams();const view=section ?? params.view ?? '';const session=useQuery({queryKey:['session'],queryFn:({signal})=>getSession(signal),enabled:view==='privacy',retry:false});const titles:Record<string,string>={data:'Данные и методика',privacy:'Конфиденциальность',limits:'Ограничения сервиса',terms:'Условия использования'};const query=useQuery({queryKey:['service-info',view],queryFn:({signal})=>getServiceInfo(view,signal),enabled:view==='data'||view==='privacy'||view==='terms',retry:false});return <main className="flow"><header className="flow-head"><Link to={section && !session.data ? "/auth" : "/profile"} aria-label="Назад"><Icon name="arrow-left" /></Link><strong>{titles[view] ?? 'Информация'}</strong></header><h1>{titles[view] ?? 'Страница не найдена'}</h1>{!titles[view] ? <p>Страница не найдена.</p> : view==='limits' ? <section className="flow-card"><p>Сервис предоставляет исследовательскую аналитику и виртуальные сценарии. Реальные сделки не совершаются. Доходность и сохранность капитала не гарантируются.</p></section> : query.isPending ? <p>Загрузка…</p> : query.isError ? <section className="flow-card"><p>Данные раздела пока недоступны.</p><button onClick={()=>void query.refetch()}>Повторить</button></section> : <>{query.data?.sections.map(section=><section className="flow-card" key={section.title}><h2>{section.title}</h2><p>{section.text}</p>{section.rows?.map(row=><p key={row.label}>{row.label}: {row.value}</p>)}</section>)}{view==='privacy' && session.isSuccess && <PrivacyControls/>}{view==='data' && <nav className="profile-links"><Link to="/methodology/data">Качество источников <Icon name="arrow-right" size="sm" /></Link><Link to="/methodology/model">Как работает модель <Icon name="arrow-right" size="sm" /></Link><Link to="/methodology/proof">Качество стратегии <Icon name="arrow-right" size="sm" /></Link></nav>}</>}</main>}

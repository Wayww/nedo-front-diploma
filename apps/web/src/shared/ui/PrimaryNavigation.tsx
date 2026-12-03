import { NavLink } from 'react-router'
import { Icon, type IconName } from './Icon'
import './primary-navigation.css'

const items: { to: string; label: string; icon: IconName; activeIcon?: IconName }[] = [
  { to: '/home', label: 'Главная', icon: 'house' },
  { to: '/market', label: 'Рынок', icon: 'chart-line-up' },
  { to: '/portfolios', label: 'Портфели', icon: 'chart-pie-slice', activeIcon: 'chart-pie-slice-fill' },
  { to: '/history', label: 'История', icon: 'clock' },
  { to: '/events', label: 'События', icon: 'bell' },
]

export function PrimaryNavigation() {
  return <nav className="bottom-nav" aria-label="Основная навигация">
    {items.map(({ to, label, icon, activeIcon }) => <NavLink key={to} to={to}>
      {({ isActive }) => <>
        <Icon className="bottom-nav__icon" name={isActive && activeIcon ? activeIcon : icon} size="lg" />
        <span>{label}</span>
      </>}
    </NavLink>)}
  </nav>
}

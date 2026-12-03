import arrowLeft from '../../../../../design/system/icons/arrow-left.svg?inline'
import arrowRight from '../../../../../design/system/icons/arrow-right.svg?inline'
import arrowsCounterClockwise from '../../../../../design/system/icons/arrows-counter-clockwise.svg?inline'
import arrowsLeftRight from '../../../../../design/system/icons/arrows-left-right.svg?inline'
import bell from '../../../../../design/system/icons/bell.svg?inline'
import caretDown from '../../../../../design/system/icons/caret-down.svg?inline'
import caretLeft from '../../../../../design/system/icons/caret-left.svg?inline'
import caretRight from '../../../../../design/system/icons/caret-right.svg?inline'
import chartBar from '../../../../../design/system/icons/chart-bar.svg?inline'
import chartLineUp from '../../../../../design/system/icons/chart-line-up.svg?inline'
import chartPieSlice from '../../../../../design/system/icons/chart-pie-slice.svg?inline'
import chartPieSliceFill from '../../../../../design/system/icons/chart-pie-slice-fill.svg?inline'
import check from '../../../../../design/system/icons/check.svg?inline'
import clock from '../../../../../design/system/icons/clock.svg?inline'
import database from '../../../../../design/system/icons/database.svg?inline'
import house from '../../../../../design/system/icons/house.svg?inline'
import info from '../../../../../design/system/icons/info.svg?inline'
import listBullets from '../../../../../design/system/icons/list-bullets.svg?inline'
import magnifyingGlass from '../../../../../design/system/icons/magnifying-glass.svg?inline'
import minus from '../../../../../design/system/icons/minus.svg?inline'
import plus from '../../../../../design/system/icons/plus.svg?inline'
import shieldCheck from '../../../../../design/system/icons/shield-check.svg?inline'
import slidersHorizontal from '../../../../../design/system/icons/sliders-horizontal.svg?inline'
import sparkle from '../../../../../design/system/icons/sparkle.svg?inline'
import star from '../../../../../design/system/icons/star.svg?inline'
import starFill from '../../../../../design/system/icons/star-fill.svg?inline'
import userCircle from '../../../../../design/system/icons/user-circle.svg?inline'
import warningCircle from '../../../../../design/system/icons/warning-circle.svg?inline'
import x from '../../../../../design/system/icons/x.svg?inline'

const sources = {
  'arrow-left': arrowLeft,
  'arrow-right': arrowRight,
  'arrows-counter-clockwise': arrowsCounterClockwise,
  'arrows-left-right': arrowsLeftRight,
  'bell': bell,
  'caret-down': caretDown,
  'caret-left': caretLeft,
  'caret-right': caretRight,
  'chart-bar': chartBar,
  'chart-line-up': chartLineUp,
  'chart-pie-slice': chartPieSlice,
  'chart-pie-slice-fill': chartPieSliceFill,
  'check': check,
  'clock': clock,
  'database': database,
  'house': house,
  'info': info,
  'list-bullets': listBullets,
  'magnifying-glass': magnifyingGlass,
  'minus': minus,
  'plus': plus,
  'shield-check': shieldCheck,
  'sliders-horizontal': slidersHorizontal,
  'sparkle': sparkle,
  'star': star,
  'star-fill': starFill,
  'user-circle': userCircle,
  'warning-circle': warningCircle,
  'x': x,
}

export type IconName = keyof typeof sources
export const iconNames = Object.keys(sources) as IconName[]

export function Icon({ name, size = 'md', className = '' }: {
  name: IconName
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  return <span aria-hidden="true" className={`ui-icon ui-icon--${size} ${className}`}
    style={{ maskImage: `url("${sources[name]}")` }} />
}

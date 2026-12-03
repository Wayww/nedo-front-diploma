import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'ghost' | 'destructive' | 'accent'
type ActionStyle = { variant?: ButtonVariant; size?: 'sm' | 'md' | 'lg'; fullWidth?: boolean }
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ActionStyle & {
  loading?: boolean
  loadingLabel?: string
  leading?: ReactNode
  trailing?: ReactNode
}

function actionClass({ variant = 'primary', size = 'md', fullWidth }: ActionStyle, extra: string) {
  return `ui-button ui-button--${variant} ui-button--${size} ${fullWidth ? 'ui-button--full' : ''} ${extra}`
}

export function Button({
  variant, size, fullWidth, className = '', loading, loadingLabel = 'Выполняется…',
  leading, trailing, disabled, children, type = 'button', onClick, ...props
}: ButtonProps) {
  return (
    <button {...props} type={type} className={actionClass({ variant, size, fullWidth }, className)}
      disabled={disabled} aria-busy={loading || undefined}
      aria-disabled={loading || props['aria-disabled']} onClick={(event) => {
        if (loading || props['aria-disabled'] === true || props['aria-disabled'] === 'true') {
          event.preventDefault()
          event.stopPropagation()
          return
        }
        onClick?.(event)
      }}>
      <span className="ui-button__content">
        {leading && <span aria-hidden="true">{leading}</span>}{children}
        {trailing && <span aria-hidden="true">{trailing}</span>}
      </span>
      {loading && <span className="ui-button__busy"><Spinner />{loadingLabel}</span>}
    </button>
  )
}

export function ActionLink({ variant = 'tertiary', size, fullWidth, className = '', ...props }:
  AnchorHTMLAttributes<HTMLAnchorElement> & ActionStyle & { href: string }) {
  return <a {...props} className={actionClass({ variant, size, fullWidth }, className)} />
}

export function IconButton({ label, icon, className = '', ...props }:
  Omit<ButtonProps, 'children' | 'aria-label' | 'leading' | 'trailing' | 'loading'> & { label: string; icon: ReactNode }) {
  return <Button variant="ghost" size="sm" {...props} aria-label={label} className={`ui-icon-button ${className}`}>
    <span aria-hidden="true">{icon}</span>
  </Button>
}

export function ToggleButton({ pressed, onPressedChange, ...props }:
  Omit<ButtonProps, 'onClick' | 'aria-pressed'> & { pressed: boolean; onPressedChange: (value: boolean) => void }) {
  return <Button variant="secondary" {...props} aria-pressed={pressed} onClick={() => onPressedChange(!pressed)} />
}

export function Spinner() {
  return <span className="ui-spinner" aria-hidden="true" />
}

export function StickyActions({ children }: { children: ReactNode }) {
  return <div className="ui-sticky-actions">{children}</div>
}

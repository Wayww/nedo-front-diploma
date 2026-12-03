import { useLayoutEffect, useRef, type ReactNode } from 'react'

/** Modal sheet uses the browser's focus trap and restores focus on close. */
export function Sheet({ labelId, onClose, children, className = '' }: { labelId:string; onClose:()=>void; children:ReactNode; className?:string }) {
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const trigger = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])
  return <dialog ref={ref} className={`app-sheet ${className}`} aria-labelledby={labelId} onCancel={event=>{event.preventDefault();onClose()}} onClick={event=>{if(event.target===event.currentTarget) onClose()}}><div className="app-sheet__content">{children}</div></dialog>
}

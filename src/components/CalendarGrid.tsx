import { useLayoutEffect, useRef, type ReactNode } from 'react'

/** 每月一个 Tab 停靠点。上下移动遵从当前实际列数，兼容窄屏或大字号。 */
export function CalendarGrid({ label, className = '', children }: {
  label: string
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const grid = ref.current!
    const cells = [...grid.querySelectorAll<HTMLButtonElement>('.day-cell')]
    const target = cells.find(el => el === document.activeElement)
      ?? cells.find(el => el.hasAttribute('aria-current'))
      ?? cells[0]
    for (const cell of cells) cell.tabIndex = cell === target ? 0 : -1
  }, [label])

  return (
    <div ref={ref} className={'days-grid ' + className} role="group" aria-label={label}
      onFocus={event => {
        if (!(event.target instanceof HTMLButtonElement)) return
        const old = event.currentTarget.querySelector<HTMLButtonElement>('[tabindex="0"]')
        if (old && old !== event.target) old.tabIndex = -1
        event.target.tabIndex = 0
      }}
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        const cells = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('.day-cell')]
        const i = cells.findIndex(el => el === event.target)
        if (i < 0) return
        const columns = getComputedStyle(event.currentTarget).gridTemplateColumns.split(' ').length
        const targets: Record<string, number> = {
          ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - columns, ArrowDown: i + columns,
          Home: 0, End: cells.length - 1,
        }
        if (!Object.prototype.hasOwnProperty.call(targets, event.key)) return
        event.preventDefault()
        cells[targets[event.key]]?.focus()
      }}>
      {children}
    </div>
  )
}

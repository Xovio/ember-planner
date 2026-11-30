import { useEffect, useState } from 'react'

/** Phone layout below this width: one column, navigation at the bottom (styles in app.css, "Phone layout"). */
export const NARROW_QUERY = '(max-width: 760px)'

export const isNarrow = (): boolean => typeof matchMedia !== 'undefined' && matchMedia(NARROW_QUERY).matches

/** true while the window is phone-sized; follows rotation and resizing */
export function useIsNarrow(): boolean {
  const [narrow, setNarrow] = useState(isNarrow)
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return
    const mq = matchMedia(NARROW_QUERY)
    const on = (): void => setNarrow(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return narrow
}

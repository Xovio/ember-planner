import { useEffect, type RefObject } from 'react'

/** how long a finger has to rest before it grabs (creates or moves) instead of scrolling */
export const LONG_PRESS_MS = 380
/** movement that still counts as resting */
export const TOUCH_SLOP_PX = 8

const SWIPE_MIN_PX = 60
const SWIPE_MAX_MS = 700

/**
 * A quick horizontal finger stroke: 1 = towards the next range (finger moved left), -1 = back, 0 = no swipe.
 * It has to be clearly sideways, so scrolling up and down never flips the page.
 */
export function swipeDirection(dx: number, dy: number, ms: number): -1 | 0 | 1 {
  if (ms > SWIPE_MAX_MS || Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 2) return 0
  return dx < 0 ? 1 : -1
}

/** set when a long press grabbed something (an event, a new slot) during the current touch; that touch is no swipe */
export const touchGrab = { active: false }

/** short haptic tick where the device has one (Android WebView); silently nothing elsewhere */
export function haptic(ms = 12): void {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* not allowed here */
  }
}

/**
 * Calls `onSwipe` for a horizontal swipe with one finger on `ref`. Touch only; mouse and pen are left alone.
 * A gesture a long press took over (see `touchGrab`) is not a swipe.
 */
export function useSwipe(ref: RefObject<HTMLElement | null>, onSwipe: (dir: -1 | 1) => void): void {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let start: { x: number; y: number; t: number } | null = null
    const down = (e: TouchEvent): void => {
      touchGrab.active = false // pointerdown runs before this, a grab only comes later
      start = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null
    }
    const up = (e: TouchEvent): void => {
      const s = start
      start = null
      if (!s || touchGrab.active) return
      const t = e.changedTouches[0]
      const dir = swipeDirection(t.clientX - s.x, t.clientY - s.y, Date.now() - s.t)
      if (dir) onSwipe(dir)
    }
    const cancel = (): void => {
      start = null
    }
    el.addEventListener('touchstart', down, { passive: true })
    el.addEventListener('touchend', up, { passive: true })
    el.addEventListener('touchcancel', cancel, { passive: true })
    return () => {
      el.removeEventListener('touchstart', down)
      el.removeEventListener('touchend', up)
      el.removeEventListener('touchcancel', cancel)
    }
  }, [ref, onSwipe])
}

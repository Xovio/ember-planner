import { useEffect, useMemo, useRef, useState } from 'react'
import { addDays, addMinutes, isSameDay, isToday } from 'date-fns'
import { Repeat, Bell, SquareCheck, Target } from 'lucide-react'
import { expandAll, type Occurrence } from '@shared/recurrence'
import { isPlaceholderId, placeholderTemplateId, useCalendarEvents, useCalendarMap, useHolidays, useStore, type Anchor } from '../../store'
import { calVar } from '../../lib/theme'
import { fmt, minutesSinceMidnight, snap, toLocalTime } from '../../lib/dates'
import { isMultiDay, layoutDay, layoutSpans, type Segment } from './layout'
import { SpanLanes } from './SpanLanes'
import { DiscordBadge, discordClass, placeholderClass } from '../discord/DiscordBadge'
import { localDate } from '@shared/todo'
import { GOAL_MIME, TODO_MIME, goalDrag, todoDrag } from '../../lib/dnd'
import { DEADLINE_MIME, DeadlineChip } from '../todos/TodoItem'
import { eventMenu } from '../../lib/menus'
import { LONG_PRESS_MS, TOUCH_SLOP_PX, haptic, touchGrab } from '../../lib/touch'
import type { Todo } from '@shared/types'

const HOUR_H = 52
const SNAP = 15
const HOURS = Array.from({ length: 24 }, (_, i) => i)
/** while a finger drags near the top or bottom edge, the grid scrolls along */
const EDGE_PX = 48
const EDGE_STEP = 8

/** a finger that is down but has not grabbed anything yet: moving scrolls, resting grabs, lifting taps */
interface Press {
  pointerId: number
  x: number
  y: number
  timer: ReturnType<typeof setTimeout>
  tap(): void
}

type Drag =
  | { kind: 'create'; dayIdx: number; startMin: number; curMin: number }
  | { kind: 'move'; occ: Occurrence; el: HTMLElement; originDay: number; originMin: number; dayDelta: number; minDelta: number }
  | { kind: 'resize'; occ: Occurrence; el: HTMLElement; originMin: number; minDelta: number }
  | { kind: 'click'; occ: Occurrence; el: HTMLElement }

/** single click -> preview, double click -> details */
let lastClick: { key: string; at: number } | null = null
export function clickOccurrence(eventId: string, occurrenceStart: string, el: HTMLElement): void {
  const st = useStore.getState()
  if (isPlaceholderId(eventId)) {
    const r = el.getBoundingClientRect()
    st.openPlaceholder(placeholderTemplateId(eventId), { x: r.left, y: r.top, w: r.width, h: r.height })
    return
  }
  const key = `${eventId}::${occurrenceStart}`
  const now = Date.now()
  if (lastClick && lastClick.key === key && now - lastClick.at < 380) {
    lastClick = null
    st.selectEvent(eventId, occurrenceStart)
    return
  }
  lastClick = { key, at: now }
  const r = el.getBoundingClientRect()
  st.setPreview({ eventId, occurrenceStart, anchor: { x: r.left, y: r.top, w: r.width, h: r.height } })
}

/** dropping a ToDo or deadline marker onto a whole day */
export function dropOnDay(e: React.DragEvent, day: Date): boolean {
  const st = useStore.getState()
  const k = localDate(day)
  const dl = e.dataTransfer.getData(DEADLINE_MIME)
  if (dl) {
    const [id, kind] = dl.split('|')
    st.updateTodos([id], kind === 'hard' ? { hardDeadline: k } : { softDeadline: k }, `${kind === 'hard' ? 'Deadline' : 'Wunschtag'} verschoben`)
    return true
  }
  const id = e.dataTransfer.getData(TODO_MIME)
  if (id) {
    const ids = st.picked.includes(id) ? st.picked : [id]
    st.updateTodos(ids, { softDeadline: k }, `Wunschtag ${fmt(day, 'EEE d. MMM')}`)
    return true
  }
  return false
}

export const acceptsDayDrop = (e: React.DragEvent): boolean =>
  e.dataTransfer.types.includes(TODO_MIME) || e.dataTransfer.types.includes(DEADLINE_MIME)

export function TimeGrid({ days }: { days: Date[] }): React.JSX.Element {
  const events = useCalendarEvents()
  const calendars = useCalendarMap()
  const holiday = useHolidays()
  const settings = useStore((s) => s.data!.settings)
  const setQuickCreate = useStore((s) => s.setQuickCreate)
  const quickCreate = useStore((s) => s.quickCreate)
  const selection = useStore((s) => s.selection)
  const selectEvent = useStore((s) => s.selectEvent)
  const openMenu = useStore((s) => s.openMenu)
  const moveEvent = useStore((s) => s.moveEvent)
  const moveOccurrence = useStore((s) => s.moveOccurrence)
  const scheduleTodo = useStore((s) => s.scheduleTodo)
  const planGoalBlock = useStore((s) => s.planGoalBlock)
  const goals = useStore((s) => s.data!.goals)
  const todos = useStore((s) => s.data!.todos)
  const setCursor = useStore((s) => s.setCursor)
  const setView = useStore((s) => s.setView)

  const scrollRef = useRef<HTMLDivElement>(null)
  const colsRef = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [drop, setDrop] = useState<{ dayIdx: number; startMin: number; dur: number; title: string } | null>(null)
  const [dayDrop, setDayDrop] = useState<number | null>(null)
  const now = useNow()
  const press = useRef<Press | null>(null)
  /** a finger holds something after a long press: the page must not scroll under it */
  const [touchDrag, setTouchDrag] = useState(false)
  const lastPoint = useRef<{ x: number; y: number } | null>(null)

  const rangeStart = days[0]
  const rangeEnd = addDays(days[days.length - 1], 1)
  const occs = useMemo(
    () => expandAll(events, rangeStart, rangeEnd),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events, rangeStart.getTime(), rangeEnd.getTime()]
  )
  const allDayAll = occs.filter((o) => o.event.allDay)
  // multi-day all-day events run as one bar across the days
  const spans = useMemo(
    () => layoutSpans(days, allDayAll.filter(isMultiDay)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [occs, days.length, rangeStart.getTime()]
  )
  const allDay = allDayAll.filter((o) => !isMultiDay(o))
  const timed = occs.filter((o) => !o.event.allDay)

  // apply the live drag preview to the dragged occurrence
  const effective = useMemo(() => {
    if (!drag || (drag.kind !== 'move' && drag.kind !== 'resize')) return timed
    return timed.map((o) => {
      if (o.key !== drag.occ.key) return o
      if (drag.kind === 'move') {
        const start = addMinutes(addDays(o.start, drag.dayDelta), drag.minDelta)
        return { ...o, start, end: new Date(start.getTime() + (o.end.getTime() - o.start.getTime())) }
      }
      const end = addMinutes(o.end, drag.minDelta)
      return { ...o, end: end.getTime() - o.start.getTime() < SNAP * 60000 ? addMinutes(o.start, SNAP) : end }
    })
  }, [timed, drag])

  const perDay = useMemo(() => days.map((d) => layoutDay(d, effective)), [days, effective])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = Math.max(0, settings.dayStartHour * HOUR_H - 8)
    // only on mount / when the number of columns changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days.length])

  const pointToCell = (clientX: number, clientY: number): { dayIdx: number; min: number } => {
    const rect = colsRef.current!.getBoundingClientRect()
    const colW = rect.width / days.length
    const dayIdx = Math.min(days.length - 1, Math.max(0, Math.floor((clientX - rect.left) / colW)))
    const min = Math.min(1440, Math.max(0, ((clientY - rect.top) / HOUR_H) * 60))
    return { dayIdx, min }
  }

  const cancelPress = (): void => {
    if (press.current) clearTimeout(press.current.timer)
    press.current = null
  }

  /**
   * Starts `grab` right away for mouse and pen. A finger first has to rest a moment, so that
   * dragging it scrolls the grid; lifting it before that is a tap.
   */
  const begin = (e: React.PointerEvent, grab: () => void, tap: () => void): void => {
    cancelPress()
    const pointerId = e.pointerId
    if (e.pointerType !== 'touch') {
      colsRef.current!.setPointerCapture(pointerId)
      return grab()
    }
    press.current = {
      pointerId,
      x: e.clientX,
      y: e.clientY,
      tap,
      timer: setTimeout(() => {
        press.current = null
        try {
          colsRef.current?.setPointerCapture(pointerId)
        } catch {
          /* the finger is already gone */
        }
        touchGrab.active = true
        setTouchDrag(true)
        haptic()
        grab()
      }, LONG_PRESS_MS)
    }
  }

  const onGridDown = (e: React.PointerEvent): void => {
    if (e.button !== 0) return
    const { dayIdx, min } = pointToCell(e.clientX, e.clientY)
    const startMin = Math.floor(min / SNAP) * SNAP
    const create: Drag = { kind: 'create', dayIdx, startMin, curMin: startMin + SNAP }
    begin(e, () => setDrag(create), () => finish(create))
  }

  const onEventDown = (e: React.PointerEvent, seg: Segment, resize = false): void => {
    if (e.button !== 0) return
    e.stopPropagation()
    const { dayIdx, min } = pointToCell(e.clientX, e.clientY)
    // the original (un-previewed) occurrence
    const occ = timed.find((o) => o.key === seg.occ.key) ?? seg.occ
    const el = (e.currentTarget as HTMLElement).closest('.event-block') as HTMLElement
    const click: Drag = { kind: 'click', occ, el }
    // a placeholder can't be moved – a click makes it a real session
    const grabbed: Drag = isPlaceholderId(occ.event.id)
      ? click
      : resize
        ? { kind: 'resize', occ, el, originMin: min, minDelta: 0 }
        : { kind: 'move', occ, el, originDay: dayIdx, originMin: min, dayDelta: 0, minDelta: 0 }
    begin(e, () => setDrag(grabbed), () => finish(click))
  }

  const dragTo = (x: number, y: number): void => {
    const { dayIdx, min } = pointToCell(x, y)
    setDrag((drag) => {
      if (!drag || drag.kind === 'click') return drag
      if (drag.kind === 'create') {
        const cur = Math.ceil(min / SNAP) * SNAP
        return { ...drag, curMin: cur <= drag.startMin ? Math.floor(min / SNAP) * SNAP : cur }
      }
      if (drag.kind === 'move') return { ...drag, dayDelta: dayIdx - drag.originDay, minDelta: snap(min - drag.originMin, SNAP) }
      return { ...drag, minDelta: snap(min - drag.originMin, SNAP) }
    })
  }

  const onMove = (e: React.PointerEvent): void => {
    const p = press.current
    if (p && p.pointerId === e.pointerId) {
      // moving before the long press is up: the finger wants to scroll or swipe
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > TOUCH_SLOP_PX) cancelPress()
      return
    }
    if (!drag || drag.kind === 'click') return
    lastPoint.current = { x: e.clientX, y: e.clientY }
    dragTo(e.clientX, e.clientY)
  }

  const endTouchDrag = (): void => {
    setTouchDrag(false)
    lastPoint.current = null
  }

  const onUp = (e: React.PointerEvent): void => {
    const p = press.current
    if (p && p.pointerId === e.pointerId) {
      cancelPress()
      return p.tap()
    }
    endTouchDrag()
    const d = drag
    setDrag(null)
    if (d) finish(d)
  }

  const onCancel = (): void => {
    cancelPress()
    endTouchDrag()
    setDrag(null)
  }

  // a finger holding something: block scrolling, and scroll along at the edges
  useEffect(() => {
    if (!touchDrag) return
    const cols = colsRef.current
    const block = (e: TouchEvent): void => {
      if (e.cancelable) e.preventDefault()
    }
    cols?.addEventListener('touchmove', block, { passive: false })
    const tick = setInterval(() => {
      const sc = scrollRef.current
      const pt = lastPoint.current
      if (!sc || !pt) return
      const r = sc.getBoundingClientRect()
      const dir = pt.y < r.top + EDGE_PX ? -1 : pt.y > r.bottom - EDGE_PX ? 1 : 0
      if (!dir) return
      const before = sc.scrollTop
      sc.scrollTop += dir * EDGE_STEP
      if (sc.scrollTop !== before) dragTo(pt.x, pt.y)
    }, 16)
    return () => {
      cols?.removeEventListener('touchmove', block)
      clearInterval(tick)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dragTo only reads refs and the latest layout
  }, [touchDrag])

  useEffect(() => cancelPress, [])

  const finish = (d: Drag): void => {
    if (d.kind === 'create') {
      const day = days[d.dayIdx]
      let s = Math.min(d.startMin, d.curMin)
      let en = Math.max(d.startMin, d.curMin)
      if (en - s <= SNAP) {
        s = d.startMin
        en = Math.min(1440, s + settings.defaultDurationMin)
      }
      const rect = colsRef.current!.getBoundingClientRect()
      const colW = rect.width / days.length
      const anchor: Anchor = { x: rect.left + colW * d.dayIdx, y: rect.top + (s / 60) * HOUR_H, w: colW, h: ((en - s) / 60) * HOUR_H }
      setQuickCreate({ start: addMinutes(day, s).toISOString(), end: addMinutes(day, en).toISOString(), allDay: false, anchor })
      return
    }
    const click = (): void => clickOccurrence(d.occ.event.id, d.occ.start.toISOString(), d.el)
    if (d.kind === 'click') return click()
    // dragging one occurrence of a series changes only this one
    const move = (start: Date, end: Date): void =>
      d.occ.event.recurrence
        ? moveOccurrence(d.occ.event.id, d.occ.start.toISOString(), start, end)
        : moveEvent(d.occ.event.id, start, end)
    if (d.kind === 'move') {
      if (d.dayDelta === 0 && d.minDelta === 0) return click()
      const start = addMinutes(addDays(d.occ.start, d.dayDelta), d.minDelta)
      move(start, new Date(start.getTime() + (d.occ.end.getTime() - d.occ.start.getTime())))
      return
    }
    if (d.minDelta === 0) return click()
    const end = addMinutes(d.occ.end, d.minDelta)
    move(d.occ.start, end > d.occ.start ? end : addMinutes(d.occ.start, SNAP))
  }

  const todoById = useMemo(() => new Map(todos.map((t) => [t.id, t])), [todos])
  const deadlinesOn = (d: Date): { todo: Todo; kind: 'hard' | 'soft' }[] => {
    const k = localDate(d)
    const out: { todo: Todo; kind: 'hard' | 'soft' }[] = []
    for (const t of todos) {
      if (t.done) continue
      if (t.hardDeadline === k) out.push({ todo: t, kind: 'hard' })
      else if (t.softDeadline === k) out.push({ todo: t, kind: 'soft' })
    }
    return out
  }

  const onDragOver = (e: React.DragEvent): void => {
    if (e.dataTransfer.types.includes(DEADLINE_MIME)) {
      e.preventDefault()
      setDayDrop(pointToCell(e.clientX, e.clientY).dayIdx)
      return
    }
    const isGoal = e.dataTransfer.types.includes(GOAL_MIME)
    if (!isGoal && !e.dataTransfer.types.includes(TODO_MIME)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    const t = !isGoal && todoDrag.id ? todoById.get(todoDrag.id) : undefined
    const g = isGoal && goalDrag.id ? goals.find((x) => x.id === goalDrag.id) : undefined
    const dur = g?.durationMin ?? t?.estimateMin ?? settings.defaultDurationMin
    const { dayIdx, min } = pointToCell(e.clientX, e.clientY)
    const startMin = Math.min(1440 - SNAP, Math.floor(min / SNAP) * SNAP)
    if (!drop || drop.dayIdx !== dayIdx || drop.startMin !== startMin) {
      setDrop({ dayIdx, startMin, dur, title: g?.title ?? t?.title ?? 'ToDo' })
    }
  }

  const onDrop = (e: React.DragEvent): void => {
    setDayDrop(null)
    if (e.dataTransfer.types.includes(DEADLINE_MIME)) {
      e.preventDefault()
      dropOnDay(e, days[pointToCell(e.clientX, e.clientY).dayIdx])
      return
    }
    const goalId = e.dataTransfer.getData(GOAL_MIME)
    const id = e.dataTransfer.getData(TODO_MIME)
    const target = drop
    setDrop(null)
    if ((!id && !goalId) || !target) return
    e.preventDefault()
    const start = addMinutes(days[target.dayIdx], target.startMin)
    if (goalId) return planGoalBlock(goalId, start, Math.min(target.dur, 1440 - target.startMin))
    scheduleTodo(id, start, addMinutes(start, Math.min(target.dur, 1440 - target.startMin)))
  }

  // the placeholder itself marks the slot while it is being made a session
  const qcStart = quickCreate && !quickCreate.allDay && !quickCreate.placeholderOf ? new Date(quickCreate.start) : null
  const qcEnd = quickCreate ? new Date(quickCreate.end) : null
  const cols = `56px repeat(${days.length}, minmax(0, 1fr))`
  const nowMin = minutesSinceMidnight(now)

  return (
    <div className={`timegrid ${drag && drag.kind !== 'click' ? 'is-dragging' : ''}`}>
      <div className="tg-head" style={{ gridTemplateColumns: cols }}>
        <div className="tg-gutter-head">{fmt(days[0], "'KW' I")}</div>
        {days.map((d) => (
          <button
            key={d.toISOString()}
            className={`tg-dayhead ${isToday(d) ? 'today' : ''} ${holiday(d) ? 'holiday' : ''}`}
            onClick={() => {
              setCursor(d)
              setView('day')
            }}
            title={holiday(d) ? `Feiertag: ${holiday(d)} – Tagesansicht öffnen` : 'Tagesansicht öffnen'}
          >
            <span className="tg-dow">{fmt(d, 'EEE')}</span>
            <span className="tg-dnum">{fmt(d, 'd')}</span>
            {holiday(d) && <span className="tg-holiday">{holiday(d)}</span>}
          </button>
        ))}
      </div>

      <div className="tg-allday" style={{ gridTemplateColumns: cols }}>
        <div className="tg-gutter-label">ganztägig</div>
        {days.map((d) => {
          const list = allDay.filter((o) => o.start < addDays(d, 1) && o.end > d)
          return (
            <div
              key={d.toISOString()}
              className={`tg-allday-cell ${dayDrop === -1 - days.indexOf(d) ? 'drop' : ''}`}
              onDoubleClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect()
                setQuickCreate({
                  allDay: true,
                  start: d.toISOString(),
                  end: addDays(d, 1).toISOString(),
                  anchor: { x: r.left, y: r.top, w: r.width, h: r.height }
                })
              }}
              onDragOver={(e) => {
                if (!acceptsDayDrop(e)) return
                e.preventDefault()
                setDayDrop(-1 - days.indexOf(d))
              }}
              onDragLeave={() => setDayDrop(null)}
              onDrop={(e) => {
                setDayDrop(null)
                if (dropOnDay(e, d)) e.preventDefault()
              }}
              title="Doppelklick: ganztägiger Termin · ToDo hierher ziehen: Wunschtag"
            >
              <SpanLanes pieces={spans[days.indexOf(d)]} calendars={calendars} />
              {deadlinesOn(d).map(({ todo, kind }) => (
                <DeadlineChip key={todo.id + kind} todo={todo} kind={kind} />
              ))}
              {list.map((o) => {
                const cal = calendars.get(o.event.calendarId)
                return (
                  <button
                    key={o.key}
                    className={`chip chip-allday ${selection?.kind === 'event' && selection.id === o.event.id ? 'selected' : ''} ${discordClass(o.event)} ${placeholderClass(o.event)}`}
                    style={{ '--c': calVar(cal?.color ?? 'red') } as React.CSSProperties}
                    onClick={(e) => clickOccurrence(o.event.id, o.start.toISOString(), e.currentTarget)}
                    onDoubleClick={(e) => {
                      e.stopPropagation()
                      selectEvent(o.event.id, o.start.toISOString())
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault()
                      openMenu(e.clientX, e.clientY, eventMenu(o.event.id, o.start.toISOString()))
                    }}
                  >
                    {o.event.title || '(Ohne Titel)'}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>

      <div className="tg-scroll" ref={scrollRef}>
        <div className="tg-body" style={{ gridTemplateColumns: '56px minmax(0, 1fr)', height: HOUR_H * 24 }}>
          <div className="tg-gutter">
            {HOURS.map((h) => (
              <div key={h} className="tg-hour-label" style={{ top: h * HOUR_H }}>
                {h === 0 ? '' : `${String(h).padStart(2, '0')}:00`}
              </div>
            ))}
          </div>

          <div
            className="tg-cols"
            ref={colsRef}
            style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
            onPointerDown={onGridDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onCancel}
            onContextMenuCapture={(e) => {
              // Android opens the context menu on a long press – here a long press grabs instead
              if (touchDrag || press.current || (e.nativeEvent as PointerEvent).pointerType === 'touch') {
                e.preventDefault()
                e.stopPropagation()
              }
            }}
            onDragOver={onDragOver}
            onDragLeave={(e) => {
              if (!colsRef.current?.contains(e.relatedTarget as Node)) {
                setDrop(null)
                setDayDrop(null)
              }
            }}
            onDrop={onDrop}
          >
            {days.map((d, i) => (
              <div key={d.toISOString()} className={`tg-col ${isToday(d) ? 'today' : ''} ${dayDrop === i ? 'drop' : ''}`}>
                {HOURS.map((h) => (
                  <div key={h} className="tg-slot" style={{ top: h * HOUR_H, height: HOUR_H }} />
                ))}

                {perDay[i].map((seg) => (
                  <EventBlock
                    key={seg.occ.key + i}
                    seg={seg}
                    color={calVar(calendars.get(seg.occ.event.calendarId)?.color ?? 'red')}
                    todoDone={seg.occ.event.todoId ? todoById.get(seg.occ.event.todoId)?.done : undefined}
                    dragging={
                      !!drag &&
                      (drag.kind === 'move' || drag.kind === 'resize') &&
                      drag.occ.key === seg.occ.key
                    }
                    selected={selection?.kind === 'event' && selection.id === seg.occ.event.id}
                    onDown={(e, resize) => onEventDown(e, seg, resize)}
                    onMenu={(e) => {
                      e.preventDefault()
                      openMenu(e.clientX, e.clientY, eventMenu(seg.occ.event.id, seg.occ.start.toISOString()))
                    }}
                  />
                ))}

                {drag?.kind === 'create' && drag.dayIdx === i && (
                  <CreatePreview day={d} a={drag.startMin} b={drag.curMin} />
                )}

                {qcStart && qcEnd && isSameDay(qcStart, d) && (
                  <CreatePreview
                    day={d}
                    a={minutesSinceMidnight(qcStart)}
                    b={Math.min(1440, minutesSinceMidnight(qcStart) + (qcEnd.getTime() - qcStart.getTime()) / 60000)}
                  />
                )}

                {drop && drop.dayIdx === i && (
                  <CreatePreview
                    day={d}
                    a={drop.startMin}
                    b={Math.min(1440, drop.startMin + drop.dur)}
                    label={drop.title}
                  />
                )}

                {isSameDay(d, now) && (
                  <div className="tg-now" style={{ top: (nowMin / 60) * HOUR_H }}>
                    <span className="tg-now-dot" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function EventBlock({
  seg,
  color,
  todoDone,
  dragging,
  selected,
  onDown,
  onMenu
}: {
  seg: Segment
  color: string
  /** undefined = not a ToDo time block */
  todoDone?: boolean
  dragging: boolean
  selected: boolean
  onDown: (e: React.PointerEvent, resize?: boolean) => void
  onMenu: (e: React.MouseEvent) => void
}): React.JSX.Element {
  const { occ } = seg
  const top = (seg.startMin / 60) * HOUR_H
  const height = Math.max(18, ((seg.endMin - seg.startMin) / 60) * HOUR_H - 2)
  const widthPct = 100 / seg.cols
  const compact = height < 38
  const ev = occ.event
  const timeLabel = `${toLocalTime(occ.start)} – ${toLocalTime(occ.end)}`
  return (
    <div
      className={`event-block ${compact ? 'compact' : ''} ${dragging ? 'dragging' : ''} ${ev.recurrence ? 'recurring' : ''} ${
        todoDone !== undefined ? 'todo-block' : ''
      } ${todoDone ? 'todo-done' : ''} ${ev.goal ? 'goal-block' : ''} ${ev.goal?.done ? 'goal-done' : ''} ${selected ? 'selected' : ''} ${discordClass(ev)} ${placeholderClass(ev)}`}
      style={
        {
          top,
          height,
          left: `calc(${seg.col * widthPct}% + 2px)`,
          width: `calc(${widthPct}% - 4px)`,
          '--c': color
        } as React.CSSProperties
      }
      onPointerDown={(e) => onDown(e)}
      onContextMenu={onMenu}
      title={`${ev.title || '(Ohne Titel)'}\n${timeLabel}${ev.location ? `\n${ev.location}` : ''}`}
    >
      <div className="eb-title">
        {todoDone !== undefined && <SquareCheck size={12} className="eb-todo-icon" />}
        {ev.goal && <Target size={12} className="eb-todo-icon" />}
        <span className="eb-title-text">{ev.title || '(Ohne Titel)'}</span>
        {compact && <span className="eb-time-inline">{toLocalTime(occ.start)}</span>}
        <DiscordBadge ev={ev} />
      </div>
      {!compact && (
        <div className="eb-meta">
          {timeLabel}
          {ev.recurrence && <Repeat size={11} />}
          {ev.reminders.length > 0 && <Bell size={11} />}
        </div>
      )}
      {!compact && ev.location && height > 64 && <div className="eb-loc">{ev.location}</div>}
      {!seg.clippedEnd && !isPlaceholderId(ev.id) && (
        <div className="eb-resize" onPointerDown={(e) => onDown(e, true)} />
      )}
    </div>
  )
}

function CreatePreview({ day, a, b, label }: { day: Date; a: number; b: number; label?: string }): React.JSX.Element {
  const s = Math.min(a, b)
  const e = Math.max(a, b)
  return (
    <div className="create-preview" style={{ top: (s / 60) * HOUR_H, height: ((e - s) / 60) * HOUR_H }}>
      {label && <div className="create-preview-label">{label}</div>}
      {toLocalTime(addMinutes(day, s))} – {toLocalTime(addMinutes(day, e))}
    </div>
  )
}

export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

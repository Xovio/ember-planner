import { useMemo } from 'react'
import { addDays, isSameDay, isSameMonth, isToday, isTomorrow } from 'date-fns'
import { Bell, CalendarDays, MapPin, Repeat } from 'lucide-react'
import { expandAll, type Occurrence } from '@shared/recurrence'
import type { Todo } from '@shared/types'
import { useCalendarEvents, useCalendarMap, useHolidays, useStore } from '../../store'
import { calVar } from '../../lib/theme'
import { WEEKDAY_SHORT, fmt, monthGridRange, toLocalDate, toLocalTime } from '../../lib/dates'
import { DeadlineChip } from '../todos/TodoItem'
import { DiscordBadge, placeholderClass } from '../discord/DiscordBadge'
import { clickOccurrence } from './TimeGrid'

/** dots per day; more shows a small plus */
const MAX_DOTS = 4

/**
 * The month on a phone: a compact grid with one coloured dot per event, and the events
 * of the picked day listed below. Tapping a day picks it; the list is where things are read.
 */
export function MonthPhone(): React.JSX.Element {
  const cursor = useStore((s) => s.cursor)
  const setCursor = useStore((s) => s.setCursor)
  const setView = useStore((s) => s.setView)
  const selectEvent = useStore((s) => s.selectEvent)
  const events = useCalendarEvents()
  const calendars = useCalendarMap()
  const holiday = useHolidays()
  const todos = useStore((s) => s.data!.todos)

  const { days, start, end } = useMemo(() => monthGridRange(cursor), [cursor])
  const occs = useMemo(() => expandAll(events, start, end), [events, start, end])

  const perDay = useMemo(() => {
    const map = new Map<string, Occurrence[]>()
    for (const d of days) {
      const next = addDays(d, 1)
      map.set(
        toLocalDate(d),
        occs
          .filter((o) => o.start < next && o.end > d)
          .sort((a, b) => Number(b.event.allDay) - Number(a.event.allDay) || a.start.getTime() - b.start.getTime())
      )
    }
    return map
  }, [days, occs])

  const deadlines = useMemo(() => {
    const map = new Map<string, { todo: Todo; kind: 'hard' | 'soft' }[]>()
    const add = (k: string, v: { todo: Todo; kind: 'hard' | 'soft' }): void => {
      if (!map.has(k)) map.set(k, [])
      map.get(k)!.push(v)
    }
    for (const t of todos) {
      if (t.done) continue
      if (t.hardDeadline) add(t.hardDeadline, { todo: t, kind: 'hard' })
      if (t.softDeadline && t.softDeadline !== t.hardDeadline) add(t.softDeadline, { todo: t, kind: 'soft' })
    }
    return map
  }, [todos])

  const key = toLocalDate(cursor)
  const dayList = perDay.get(key) ?? []
  const dayDls = deadlines.get(key) ?? []

  return (
    <div className="mphone">
      <div className="mphone-head">
        {WEEKDAY_SHORT.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>
      <div className="mphone-grid" role="grid" aria-label={fmt(cursor, 'MMMM yyyy')}>
        {days.map((d) => {
          const k = toLocalDate(d)
          const list = perDay.get(k) ?? []
          const dls = deadlines.get(k) ?? []
          const dots = list.slice(0, MAX_DOTS)
          const more = list.length - dots.length
          const picked = isSameDay(d, cursor)
          return (
            <button
              key={k}
              role="gridcell"
              aria-selected={picked}
              className={`mphone-cell ${isSameMonth(d, cursor) ? '' : 'outside'} ${isToday(d) ? 'today' : ''} ${picked ? 'picked' : ''} ${
                holiday(d) ? 'holiday' : ''
              }`}
              onClick={() => setCursor(d)}
              aria-label={`${fmt(d, 'EEEE, d. MMMM')}${list.length ? `, ${list.length} Termin${list.length === 1 ? '' : 'e'}` : ''}`}
            >
              <span className="mphone-num">{d.getDate()}</span>
              <span className="mphone-dots">
                {dls.length > 0 && <span className={`mphone-dot dl ${dls.some((x) => x.kind === 'hard') ? 'hard' : ''}`} />}
                {dots.map((o) => (
                  <span
                    key={o.key}
                    className="mphone-dot"
                    style={{ '--c': calVar(calendars.get(o.event.calendarId)?.color ?? 'red') } as React.CSSProperties}
                  />
                ))}
                {more > 0 && <span className="mphone-more">+</span>}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mphone-day">
        <div className="mphone-day-head">
          <div>
            <strong>{isToday(cursor) ? 'Heute' : isTomorrow(cursor) ? 'Morgen' : fmt(cursor, 'EEEE')}</strong>
            <span>{fmt(cursor, 'd. MMMM')}</span>
            {holiday(cursor) && <span className="holiday-label">{holiday(cursor)}</span>}
          </div>
          <button className="btn btn-ghost sm" onClick={() => setView('day')}>
            <CalendarDays size={14} /> Tag öffnen
          </button>
        </div>
        {dayDls.length > 0 && (
          <div className="mphone-deadlines">
            {dayDls.map(({ todo, kind }) => (
              <DeadlineChip key={todo.id + kind} todo={todo} kind={kind} />
            ))}
          </div>
        )}
        {dayList.length === 0 && dayDls.length === 0 && <p className="mphone-empty">Nichts geplant. Mit + legst du etwas an.</p>}
        <div className="agenda-items">
          {dayList.map((o) => {
            const cal = calendars.get(o.event.calendarId)
            return (
              <button
                key={o.key}
                className={`agenda-item ${placeholderClass(o.event)}`}
                style={{ '--c': calVar(cal?.color ?? 'red') } as React.CSSProperties}
                onClick={(e) => clickOccurrence(o.event.id, o.start.toISOString(), e.currentTarget)}
                onDoubleClick={() => selectEvent(o.event.id, o.start.toISOString())}
              >
                <span className="agenda-time">
                  {o.event.allDay ? 'ganztägig' : `${toLocalTime(o.start)} – ${toLocalTime(o.end)}`}
                </span>
                <span className="agenda-bar" />
                <span className="agenda-main">
                  <span className="agenda-title">
                    {o.event.title || '(Ohne Titel)'} <DiscordBadge ev={o.event} />
                  </span>
                  <span className="agenda-sub">
                    {cal?.name}
                    {o.event.location && (
                      <>
                        <MapPin size={12} /> {o.event.location}
                      </>
                    )}
                  </span>
                </span>
                <span className="agenda-icons">
                  {o.event.recurrence && <Repeat size={14} />}
                  {o.event.reminders.length > 0 && <Bell size={14} />}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

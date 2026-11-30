import { createHash } from 'crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RemoteChange } from '@shared/patch'
import type { Todo } from '@shared/types'

// the native plugins do nothing in tests; the sign-in is tested through its pieces
vi.mock('@capacitor/app', () => ({
  App: { addListener: vi.fn(async () => ({ remove: vi.fn() })), minimizeApp: vi.fn() }
}))
vi.mock('@capacitor/browser', () => ({ Browser: { open: vi.fn(async () => undefined), close: vi.fn(async () => undefined) } }))

const { createPhoneHost, KEYS } = await import('./host')
const { ANDROID_REDIRECT, challengeFor, createVerifier, parseRedirect } = await import('./auth')

/** app storage of the WebView */
class MemoryStorage {
  private map = new Map<string, string>()
  getItem = (k: string): string | null => this.map.get(k) ?? null
  setItem = (k: string, v: string): void => void this.map.set(k, v)
  removeItem = (k: string): void => void this.map.delete(k)
}

const todo = (id: string, title: string): Todo => ({
  id,
  title,
  listId: 'inbox',
  priority: 0,
  subtasks: [],
  done: false,
  createdAt: '2026-11-30T10:00:00.000Z',
  updatedAt: '2026-11-30T10:00:00.000Z'
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('localStorage', new MemoryStorage())
})
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('phone host', () => {
  it('keeps the data in app storage across restarts', async () => {
    const a = createPhoneHost()
    const { data, seq } = await a.load()
    await a.save({ ...data, todos: [todo('t1', 'Milch kaufen')] }, seq)
    vi.advanceTimersByTime(400)
    const b = createPhoneHost()
    expect((await b.load()).data.todos.map((t) => t.title)).toEqual(['Milch kaufen'])
  })

  it('stamps saves for device sync and keeps its device id', async () => {
    const a = createPhoneHost()
    const { data, seq } = await a.load()
    await a.save({ ...data, todos: [todo('t1', 'x')] }, seq)
    vi.advanceTimersByTime(1500)
    const stamps = JSON.parse(localStorage.getItem(KEYS.stamps)!)
    expect(stamps.stamps['todos/t1'].t).toBeGreaterThan(1)
    const id = (await a.deviceSync.status()).deviceId
    expect((await createPhoneHost().deviceSync.status()).deviceId).toBe(id)
  })

  it('sends changes from the syncs to the UI as numbered patches', async () => {
    const host = createPhoneHost()
    const got: RemoteChange[] = []
    host.onRemoteChange((c) => got.push(c))
    const r = await host.google.setEnabled(
      { id: 'me@gmail.com', name: 'Ich', hex: '#4285f4', accessRole: 'owner', primary: true, defaultReminders: [], enabled: false },
      true
    )
    expect(r.ok).toBe(true)
    await Promise.resolve()
    expect(got[0]?.seq).toBe(1)
    expect((await host.load()).data.calendars.some((c) => c.id === 'g:me@gmail.com')).toBe(true)
  })

  it('takes a built-in client id and stays unconnected until sign-in', async () => {
    const host = createPhoneHost({ defaultClientId: '123-abc.apps.googleusercontent.com' })
    const s = await host.google.status()
    expect(s.state).toBe('disconnected')
    expect(s.clientId).toBe('123-abc.apps.googleusercontent.com')
    const ds = await host.deviceSync.status()
    expect(ds.googleConnected).toBe(false)
  })
})

describe('Android sign-in pieces', () => {
  it('makes PKCE values like the desktop', async () => {
    const v = createVerifier()
    expect(v).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(await challengeFor(v)).toBe(createHash('sha256').update(v).digest('base64url'))
  })

  it('reads the redirect back into the app', () => {
    expect(parseRedirect('https://example.com/?code=x', 's')).toBeNull()
    expect(parseRedirect(`${ANDROID_REDIRECT}?state=s&code=4/abc`, 's')).toEqual({ code: '4/abc' })
    expect(parseRedirect(`${ANDROID_REDIRECT}?state=other&code=4/abc`, 's')).toHaveProperty('error')
    expect(parseRedirect(`${ANDROID_REDIRECT}?state=s&error=access_denied`, 's')).toEqual({
      error: 'Zugriff wurde nicht erlaubt.'
    })
  })
})

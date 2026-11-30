import { App as NativeApp } from '@capacitor/app'
import { DataCore } from '@shared/dataCore'
import type { DeviceSyncApi, DeviceSyncStatus } from '@shared/devicesync'
import { DRIVE_SCOPE, type GoogleApi, type GoogleStatus } from '@shared/google'
import { dropGoogleCalendars, listCalendars, setCalendarEnabled, wrap } from '@shared/gsync/actions'
import { GoogleClient, type GoogleCredentials } from '@shared/gsync/client'
import { GoogleAuthError } from '@shared/gsync/errors'
import { GoogleSync, type GoogleSyncFile } from '@shared/gsync/sync'
import type { RemoteChange } from '@shared/patch'
import { newSyncState, trackLocal, type SyncState } from '@shared/sync'
import { DeviceSync, type DeviceSyncConfig } from '@shared/syncEngine'
import { normalizeData, type AppData, type LoadResult } from '@shared/types'
import { signInAndroid } from './auth'

/**
 * The Android app's counterpart to the desktop main process: keeps the data, the change stamps,
 * the Google calendar sync and the device sync – all in the page, saved to app storage.
 * The logic itself is the shared code the desktop uses (docs/SYNC.md, step 4e).
 */

/** app storage keys; the data key is the one the plain browser build uses too */
export const KEYS = {
  data: 'ember-planner-data',
  stamps: 'ember-sync-stamps',
  googleAuth: 'ember-google-auth',
  googleSync: 'ember-google-sync',
  deviceConfig: 'ember-device-sync-config',
  deviceKey: 'ember-device-sync-key'
} as const

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  if (value === null || value === undefined) localStorage.removeItem(key)
  else localStorage.setItem(key, JSON.stringify(value))
}

/** debounced saving, flushed when the app goes to the background */
class Saver {
  private timer: ReturnType<typeof setTimeout> | null = null
  constructor(
    private readonly save: () => void,
    private readonly delay: number
  ) {}
  schedule(): void {
    if (this.timer) clearTimeout(this.timer)
    this.timer = setTimeout(() => this.flush(), this.delay)
  }
  flush(): void {
    if (!this.timer) return
    clearTimeout(this.timer)
    this.timer = null
    this.save()
  }
}

export class PhoneStore extends DataCore {
  private readonly saver = new Saver(() => write(KEYS.data, this.data), 300)
  constructor() {
    super(normalizeData(read<AppData>(KEYS.data)))
  }
  protected override changed(): void {
    this.saver.schedule()
  }
  flush(): void {
    this.saver.flush()
  }
}

/** change stamps for device sync, like SyncTracker on the desktop */
export class PhoneTracker {
  readonly state: SyncState
  private readonly saver = new Saver(() => write(KEYS.stamps, this.state), 1000)
  constructor(data: AppData) {
    const saved = read<SyncState>(KEYS.stamps)
    this.state = saved?.deviceId ? saved : newSyncState(crypto.randomUUID())
    if (trackLocal(this.state, null, data) || !saved) write(KEYS.stamps, this.state)
  }
  observe(prev: AppData, next: AppData): void {
    if (trackLocal(this.state, prev, next)) this.saver.schedule()
  }
  touch(): void {
    this.saver.schedule()
  }
  flush(): void {
    this.saver.flush()
  }
}

/** the shared Google client plus sign-in through a Custom Tab */
export class PhoneGoogle extends GoogleClient {
  private connecting: AbortController | null = null

  constructor(onStatus: (s: GoogleStatus) => void) {
    // app storage is private to the app on Android; there is no OS key store reachable from the page
    super(
      {
        load: () => read<GoogleCredentials>(KEYS.googleAuth),
        save: (c) => write(KEYS.googleAuth, c)
      },
      onStatus
    )
  }

  override status(): GoogleStatus {
    const s = super.status()
    return this.connecting ? { ...s, state: 'connecting' } : s
  }

  async connect(opts: { drive?: boolean } = {}): Promise<GoogleStatus> {
    const drive = opts.drive ?? this.hasDrive
    const c = this.creds
    if (!c) throw new GoogleAuthError('Bitte zuerst Client-ID eintragen.')
    this.connecting?.abort()
    const ctrl = new AbortController()
    this.connecting = ctrl
    this.error = undefined
    this.emit()
    try {
      const tokens = await signInAndroid({
        clientId: c.clientId,
        extraScopes: drive ? [DRIVE_SCOPE] : [],
        signal: ctrl.signal
      })
      this.signedIn(tokens)
      this.creds!.account = await this.fetchAccount().catch(() => undefined)
      this.write()
    } catch (err) {
      if (this.connecting === ctrl) this.error = (err as Error).message
    } finally {
      if (this.connecting === ctrl) this.connecting = null
    }
    return this.emit()
  }

  cancelConnect(): GoogleStatus {
    this.connecting?.abort()
    return this.status()
  }
}

export interface PhoneHost {
  load(): Promise<LoadResult>
  save(data: AppData, baseSeq: number): Promise<boolean>
  onRemoteChange(cb: (c: RemoteChange) => void): () => void
  google: GoogleApi
  deviceSync: DeviceSyncApi
}

export function createPhoneHost(opts: { defaultClientId?: string; deviceName?: string } = {}): PhoneHost {
  const store = new PhoneStore()
  const tracker = new PhoneTracker(store.get())
  const googleListeners = new Set<(s: GoogleStatus) => void>()
  const noticeListeners = new Set<(t: string) => void>()
  const deviceListeners = new Set<(s: DeviceSyncStatus) => void>()

  const google = new PhoneGoogle(() => {
    emitGoogle()
    emitDevice()
  })
  const googleSync = new GoogleSync({
    store,
    account: google,
    storage: {
      load: () => read<GoogleSyncFile>(KEYS.googleSync),
      save: (f) => write(KEYS.googleSync, f)
    },
    onState: () => emitGoogle(),
    onNotice: (text) => noticeListeners.forEach((l) => l(text))
  })
  const deviceSync = new DeviceSync({
    store,
    tracker,
    account: google,
    storage: {
      loadConfig: () => read<DeviceSyncConfig>(KEYS.deviceConfig),
      saveConfig: (c) => write(KEYS.deviceConfig, c),
      loadKey: () => read<string>(KEYS.deviceKey),
      saveKey: (k) => write(KEYS.deviceKey, k)
    },
    defaultName: opts.deviceName ?? 'Android-Handy',
    onStatus: (s) => deviceListeners.forEach((l) => l(s))
  })

  const googleStatus = (): GoogleStatus => ({
    ...google.status(),
    sync: googleSync.state
  })
  function emitGoogle(): void {
    const s = googleStatus()
    googleListeners.forEach((l) => l(s))
  }
  function emitDevice(): void {
    const s = deviceSync.status()
    deviceListeners.forEach((l) => l(s))
  }

  // a client id built into the app (friends don't have to type it)
  if (opts.defaultClientId && google.status().state === 'unconfigured') {
    try {
      google.configure(opts.defaultClientId)
    } catch (err) {
      console.error('[google] built-in client id', err)
    }
  }

  store.subscribe({
    onSave(prev, next) {
      tracker.observe(prev, next)
      deviceSync.localChanged()
    },
    onLocalChange(diff, data) {
      googleSync.recordLocal(diff, data)
    }
  })

  googleSync.start()
  deviceSync.start()
  void NativeApp.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      googleSync.poke()
      deviceSync.poke()
    } else {
      // Android may end the app in the background at any time
      store.flush()
      tracker.flush()
    }
  })

  return {
    async load() {
      return { data: store.get(), seq: store.seq }
    },
    async save(data, baseSeq) {
      store.set(data, baseSeq)
      return true
    },
    onRemoteChange(cb) {
      // later, never inside the renderer's own save
      return store.subscribe({
        onRemoteChange: (c) => queueMicrotask(() => cb(c))
      })
    },
    google: {
      status: async () => googleStatus(),
      configure: (clientId, clientSecret) =>
        wrap(() => {
          google.configure(clientId, clientSecret)
          return googleStatus()
        }),
      connect: () =>
        wrap(async () => {
          await google.connect()
          if (google.isConnected) void googleSync.syncNow()
          return googleStatus()
        }),
      cancel: () =>
        wrap(() => {
          google.cancelConnect()
          return googleStatus()
        }),
      disconnect: () =>
        wrap(async () => {
          await google.disconnect()
          dropGoogleCalendars(store, googleSync)
          return googleStatus()
        }),
      reset: () =>
        wrap(async () => {
          await google.reset()
          dropGoogleCalendars(store, googleSync)
          return googleStatus()
        }),
      calendars: () => wrap(() => listCalendars(store, google)),
      setEnabled: (entry, enabled) => wrap(() => setCalendarEnabled(store, googleSync, entry, enabled)),
      syncNow: () =>
        wrap(async () => {
          await googleSync.syncNow()
          return googleStatus()
        }),
      onStatus(cb) {
        googleListeners.add(cb)
        return () => googleListeners.delete(cb)
      },
      onNotice(cb) {
        noticeListeners.add(cb)
        return () => noticeListeners.delete(cb)
      }
    },
    deviceSync: {
      status: async () => deviceSync.status(),
      setEnabled: (on) => wrap(() => deviceSync.setEnabled(on)),
      grant: () => wrap(() => deviceSync.grant()),
      syncNow: () => wrap(() => deviceSync.syncNow()),
      setName: (name) => wrap(() => deviceSync.setName(name)),
      removeDevice: (id) => wrap(() => deviceSync.removeDevice(id)),
      setPassphrase: (p) => wrap(() => deviceSync.setPassphrase(p)),
      unlock: (p) => wrap(() => deviceSync.unlock(p)),
      wipe: () => wrap(() => deviceSync.wipe()),
      onStatus(cb) {
        deviceListeners.add(cb)
        return () => deviceListeners.delete(cb)
      }
    }
  }
}

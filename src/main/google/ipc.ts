import { ipcMain } from 'electron'
import type { GoogleCalendarEntry, GoogleStatus } from '@shared/google'
import { dropGoogleCalendars, listCalendars, setCalendarEnabled, wrap } from '@shared/gsync/actions'
import type { GoogleSync } from '@shared/gsync/sync'
import type { DataStore } from '../store'
import type { GoogleAccount } from './account'

export { refreshCalendarsPatch, removeCalendarsPatch } from '@shared/gsync/actions'

export function registerGoogleIpc(
  store: DataStore,
  account: GoogleAccount,
  sync: GoogleSync,
  statusOf: () => GoogleStatus
): void {
  ipcMain.handle('google:status', (): GoogleStatus => statusOf())

  ipcMain.handle('google:configure', (_e, clientId: string, clientSecret?: string) =>
    wrap(() => account.configure(clientId, clientSecret))
  )

  ipcMain.handle('google:connect', () =>
    wrap(async () => {
      await account.connect()
      if (account.isConnected) void sync.syncNow()
      return statusOf()
    })
  )
  ipcMain.handle('google:cancel', () =>
    wrap(() => {
      account.cancelConnect()
      return statusOf()
    })
  )
  ipcMain.handle('google:syncNow', () =>
    wrap(async () => {
      await sync.syncNow()
      return statusOf()
    })
  )

  ipcMain.handle('google:disconnect', () =>
    wrap(async () => {
      await account.disconnect()
      dropGoogleCalendars(store, sync)
      return statusOf()
    })
  )

  ipcMain.handle('google:reset', () =>
    wrap(async () => {
      await account.reset()
      dropGoogleCalendars(store, sync)
      return statusOf()
    })
  )

  ipcMain.handle('google:calendars', () => wrap(() => listCalendars(store, account)))

  ipcMain.handle('google:setEnabled', (_e, entry: GoogleCalendarEntry, enabled: boolean) =>
    wrap(() => setCalendarEnabled(store, sync, entry, enabled))
  )
}

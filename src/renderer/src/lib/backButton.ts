import { useEffect } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as NativeApp } from '@capacitor/app'
import { useStore } from '../store'
import { isNarrow } from './narrow'

/**
 * Android back button: closes what is open, innermost first, then returns to the calendar,
 * and only leaves the app from there. Does nothing outside the Android app.
 */
export function useBackButton(): void {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const handle = NativeApp.addListener('backButton', () => {
      const st = useStore.getState()
      if (st.confirm) return st.askConfirm(null)
      if (st.navMore) return st.setNavMore(false)
      if (st.contextMenu) return st.closeMenu()
      if (st.overlay) return st.closeOverlay()
      if (st.preview) return st.setPreview(null)
      if (st.quickCreate) return st.setQuickCreate(null)
      if (st.selection) return st.clearSelection()
      if (isNarrow() && st.page === 'plan' && st.data?.settings.showTodoPanel) return st.togglePanel(false)
      if (isNarrow() && st.page === 'ideas' && st.boardId) return st.openBoard(null)
      if (st.page !== 'plan') return st.setPage('plan')
      void NativeApp.minimizeApp()
    })
    return () => void handle.then((h) => h.remove())
  }, [])
}

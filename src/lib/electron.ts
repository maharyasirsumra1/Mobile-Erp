'use client'

import { useEffect } from 'react'
import { useAppStore } from '@/lib/store'

// Detects if running in Electron and hooks up desktop menu actions
// to the React app (e.g., File > New Sale navigates to POS)
export function useElectronIntegration() {
  const { setView, setSearchOpen } = useAppStore()

  useEffect(() => {
    // Only runs in Electron - browser window has no electronAPI
    const w = window as any
    if (!w.electronAPI) return

    w.electronAPI.onMenuAction((action: string) => {
      switch (action) {
        case 'dashboard': setView({ module: 'dashboard' }); break
        case 'pos': setView({ module: 'pos' }); break
        case 'mobiles': setView({ module: 'mobiles' }); break
        case 'customers': setView({ module: 'customers' }); break
        case 'installments': setView({ module: 'installments' }); break
        case 'reports': setView({ module: 'reports' }); break
        case 'new-sale': setView({ module: 'pos' }); break
        case 'backup': setView({ module: 'backup' }); break
        case 'search': setSearchOpen(true); break
      }
    })
  }, [setView, setSearchOpen])
}

// Helper to detect Electron environment
export function isElectron(): boolean {
  return typeof window !== 'undefined' && !!(window as any).electronAPI
}

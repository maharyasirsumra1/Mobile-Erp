'use client'

import { useEffect } from 'react'
import { useAppStore } from '@/lib/store'

// Global keyboard shortcuts:
// Ctrl/Cmd + K → Open global search
// Ctrl/Cmd + 1-9 → Switch modules (Dashboard=1, POS=2, Mobiles=3, etc.)
// Esc → Close dialogs/search
// Ctrl/Cmd + B → Toggle sidebar
export function useKeyboardShortcuts(modules: string[], isCashier: boolean) {
  const { setView, setSearchOpen, searchOpen, toggleSidebar } = useAppStore()

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isMod = e.ctrlKey || e.metaKey
      const target = e.target as HTMLElement
      const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable

      // Esc — close search (works even while typing)
      if (e.key === 'Escape') {
        if (searchOpen) {
          setSearchOpen(false)
          e.preventDefault()
          return
        }
        // Blur active input
        if (isTyping && target instanceof HTMLElement) {
          target.blur()
        }
        return
      }

      // Don't trigger other shortcuts while typing
      if (isTyping) return

      // Ctrl/Cmd + K → Search (cashier doesn't have search)
      if (isMod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!isCashier) setSearchOpen(true)
        return
      }

      // Ctrl/Cmd + B → Toggle sidebar
      if (isMod && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        toggleSidebar()
        return
      }

      // Ctrl/Cmd + 1-9 → Switch modules
      if (isMod && /^[1-9]$/.test(e.key)) {
        e.preventDefault()
        const idx = parseInt(e.key, 10) - 1
        if (idx < modules.length) {
          setView({ module: modules[idx] })
        }
        return
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [modules, isCashier, searchOpen, setView, setSearchOpen, toggleSidebar])
}

// Module shortcut map for display
export const MODULE_SHORTCUTS: Record<string, string> = {
  dashboard: '1',
  pos: '2',
  mobiles: '3',
  products: '4',
  purchases: '5',
  suppliers: '6',
  customers: '7',
  installments: '8',
  'cash-bank': '9',
}

'use client'

import { useEffect, useState, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, ShoppingCart, Smartphone, Package, Truck, Users, UserCircle,
  CreditCard, Wallet, Receipt, UserCog, FileBarChart, Bell, Database, Settings,
  Search, Menu, LogOut, ChevronRight, Store, AlertCircle, CheckCircle2,
  Clock, Shield, PanelLeftClose, PanelLeft, Keyboard as KeyboardIcon, BookOpen,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { formatCurrency, formatDate, setCurrencySymbol, SHOP } from '@/lib/helpers'
import { installApiCache, prefetchApi } from '@/lib/api-cache'
import { getAccessibleModules, getDefaultModule, ROLE_CONFIG, UserRole } from '@/lib/permissions'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'

import dynamic from 'next/dynamic'

const ModuleLoader = () => (
  <div className="flex items-center justify-center py-20">
    <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
  </div>
)

const Dashboard = dynamic(() => import('./modules/Dashboard'), { loading: ModuleLoader })
const POS = dynamic(() => import('./modules/POS'), { loading: ModuleLoader })
const MobileInventory = dynamic(() => import('./modules/MobileInventory'), { loading: ModuleLoader })
const Products = dynamic(() => import('./modules/Products'), { loading: ModuleLoader })
const Purchases = dynamic(() => import('./modules/Purchases'), { loading: ModuleLoader })
const Suppliers = dynamic(() => import('./modules/Suppliers'), { loading: ModuleLoader })
const Customers = dynamic(() => import('./modules/Customers'), { loading: ModuleLoader })
const Installments = dynamic(() => import('./modules/Installments'), { loading: ModuleLoader })
const Expenses = dynamic(() => import('./modules/Expenses'), { loading: ModuleLoader })
const Employees = dynamic(() => import('./modules/Employees'), { loading: ModuleLoader })
const Reports = dynamic(() => import('./modules/Reports'), { loading: ModuleLoader })
const CashBank = dynamic(() => import('./modules/CashBank'), { loading: ModuleLoader })
const Notifications = dynamic(() => import('./modules/Notifications'), { loading: ModuleLoader })
const BackupRestore = dynamic(() => import('./modules/BackupRestore'), { loading: ModuleLoader })
const SettingsModule = dynamic(() => import('./modules/SettingsModule'), { loading: ModuleLoader })
const AuditLogs = dynamic(() => import('./modules/AuditLogs'), { loading: ModuleLoader })
const History = dynamic(() => import('./modules/History'), { loading: ModuleLoader })
import GlobalSearch from './GlobalSearch'
import { useElectronIntegration } from '@/lib/electron'
import { useKeyboardShortcuts, MODULE_SHORTCUTS } from '@/lib/keyboard'

interface NavItem {
  module: string
  label: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  group: string
}

const NAV_ITEMS: NavItem[] = [
  { module: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Main' },
  { module: 'pos', label: 'POS / Sales', icon: ShoppingCart, group: 'Main' },
  { module: 'mobiles', label: 'Mobile Stock', icon: Smartphone, group: 'Inventory' },
  { module: 'products', label: 'Products', icon: Package, group: 'Inventory' },
  { module: 'purchases', label: 'Purchases', icon: Truck, group: 'Inventory' },
  { module: 'suppliers', label: 'Suppliers', icon: Users, group: 'People' },
  { module: 'customers', label: 'Customers', icon: UserCircle, group: 'People' },
  { module: 'installments', label: 'Installments', icon: CreditCard, group: 'Finance' },
  { module: 'cash-bank', label: 'Cash & Bank', icon: Wallet, group: 'Finance' },
  { module: 'expenses', label: 'Expenses', icon: Receipt, group: 'Finance' },
  { module: 'reports', label: 'Reports', icon: FileBarChart, group: 'Reports' },
  { module: 'history', label: 'History', icon: BookOpen, group: 'Reports' },
  { module: 'notifications', label: 'Notifications', icon: Bell, group: 'Reports' },
  { module: 'audit-logs', label: 'Audit Logs', icon: AlertCircle, group: 'Reports' },
  { module: 'employees', label: 'Employees', icon: UserCog, group: 'System' },
  { module: 'backup', label: 'Backup & Restore', icon: Database, group: 'System' },
  { module: 'settings', label: 'Settings', icon: Settings, group: 'System' },
]

const GROUPS = ['Main', 'Inventory', 'People', 'Finance', 'Reports', 'System']

export default function AppShell({ user }: { user: { id: string; email: string; name: string; role: string } }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id) }, [])

  const { view, setView, sidebarCollapsed, toggleSidebar, searchOpen, setSearchOpen } = useAppStore()
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [profile, setProfile] = useState<any>(null)
  const [mobileSidebar, setMobileSidebar] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const seenNotificationIds = useRef<Set<string> | null>(null)

  const accessibleModules = useMemo(() => getAccessibleModules(user.role), [user.role])
  const visibleNavItems = useMemo(() => NAV_ITEMS.filter((n) => accessibleModules.includes(n.module)), [accessibleModules])
  const isCashierOnly = user.role === 'CASHIER'

  useEffect(() => {
    installApiCache()
    // Warm every module's data in the background right after login, so
    // the first open of each screen is instant (no loading wait).
    const t = setTimeout(() => prefetchApi([
      '/api/dashboard?period=today', '/api/products?search=&type=', '/api/mobiles?search=&status=',
      '/api/customers?search=', '/api/suppliers?search=', '/api/purchases', '/api/installments',
      '/api/expenses', '/api/expense-categories', '/api/cash-accounts',
      '/api/employees', '/api/sales?limit=20', '/api/settings', '/api/users',
      '/api/audit-logs', '/api/backup',
    ]), 600)
    return () => clearTimeout(t)
  }, [])
  useElectronIntegration()
  useKeyboardShortcuts(accessibleModules, isCashierOnly)

  useEffect(() => {
    const defaultMod = getDefaultModule(user.role)
    if (view.module !== defaultMod && !accessibleModules.includes(view.module)) {
      setView({ module: defaultMod })
    }
  }, [user.role])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const [profileRes, notifRes] = await Promise.all([
          fetch('/api/settings'),
          fetch('/api/notifications'),
        ])
        if (cancelled) return
        const profileData = await profileRes.json()
        const notifData = await notifRes.json()
        if (cancelled) return
        setProfile(profileData.profile); setCurrencySymbol(profileData.profile?.currencySymbol)
        const nextNotifications = notifData.notifications || []
        // Polling keeps the bell current and gives a short toast for genuinely
        // new notifications without replaying old notifications on first load.
        if (seenNotificationIds.current) {
          nextNotifications
            .filter((n: any) => !seenNotificationIds.current!.has(n.id) && !n.isRead)
            .slice(0, 3)
            .forEach((n: any) => {
              const options = { description: n.message, duration: 5000 }
              if (n.priority === 'CRITICAL') toast.error(n.title, options)
              else if (n.priority === 'WARNING') toast.warning(n.title, options)
              else toast.info(n.title, options)
            })
        }
        seenNotificationIds.current = new Set(nextNotifications.map((n: any) => n.id))
        setNotifications(nextNotifications)
        setUnreadCount(notifData.unreadCount || 0)
      } catch {}
    }
    run()
    const interval = setInterval(run, 15000)
    return () => { cancelled = true; clearInterval(interval) }
  }, [])

  const markAllRead = async () => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAllRead: true }),
    })
    run()
  }

  const run = async () => {
    try {
      const [profileRes, notifRes] = await Promise.all([
        fetch('/api/settings'),
        fetch('/api/notifications'),
      ])
      const profileData = await profileRes.json()
      const notifData = await notifRes.json()
      setProfile(profileData.profile); setCurrencySymbol(profileData.profile?.currencySymbol)
      setNotifications(notifData.notifications || [])
      setUnreadCount(notifData.unreadCount || 0)
    } catch {}
  }

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' })
    window.location.reload()
  }

  const [visited, setVisited] = useState<string[]>([view.module])
  useEffect(() => { setVisited((v) => (v.includes(view.module) ? v : [...v, view.module])) }, [view.module])
  // Prefetch other module chunks in idle time so first open is instant too
  useEffect(() => {
    const t = setTimeout(() => {
      ;['Dashboard','POS','MobileInventory','Products','Purchases','Suppliers','Customers','Installments','Expenses','Employees','Reports','CashBank','Notifications','BackupRestore','SettingsModule','AuditLogs','History']
        .forEach((m) => { import(`./modules/${m}`).catch(() => {}) })
    }, 1500)
    return () => clearTimeout(t)
  }, [])
  const renderOne = (mod: string) => {
    switch (mod) {
      case 'dashboard': return <Dashboard />
      case 'pos': return <POS userRole={user.role} />
      case 'mobiles': return <MobileInventory />
      case 'products': return <Products />
      case 'purchases': return <Purchases />
      case 'suppliers': return <Suppliers />
      case 'customers': return <Customers />
      case 'installments': return <Installments />
      case 'expenses': return <Expenses />
      case 'employees': return <Employees />
      case 'reports': return <Reports />
      case 'cash-bank': return <CashBank />
      case 'notifications': return <Notifications onMarkAllRead={markAllRead} />
      case 'audit-logs': return <AuditLogs />
      case 'history': return <History />
      case 'backup': return <BackupRestore />
      case 'settings': return <SettingsModule onSaved={run} user={user} />
      default: return <Dashboard />
    }
  }
  const renderModule = () => {
    if (!accessibleModules.includes(view.module)) {
      const def = getDefaultModule(user.role)
      setView({ module: def })
      return null
    }
    // Visited screens stay mounted (hidden) so reopening is instant,
    // with no loading spinner and no refetch.
    return visited.filter((m) => accessibleModules.includes(m)).map((m) => (
      <div key={m} style={{ display: m === view.module ? 'block' : 'none' }}>{renderOne(m)}</div>
    ))
  }

  const currentNav = NAV_ITEMS.find((n) => n.module === view.module)
  const roleConfig = ROLE_CONFIG[user.role as UserRole]

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <AnimatePresence>
        {mobileSidebar && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-30 lg:hidden"
            onClick={() => setMobileSidebar(false)}
          />
        )}
      </AnimatePresence>

      {/* Compact Sidebar */}
      <aside className={`fixed lg:relative z-40 h-full bg-slate-900 text-slate-300 flex flex-col transition-all duration-200 ${
        sidebarCollapsed ? 'w-16' : 'w-56'
      } ${mobileSidebar ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        {/* Brand */}
        <div className="h-12 flex items-center px-3 border-b border-slate-800 shrink-0 bg-gradient-to-r from-slate-900 to-slate-800">
          <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 shadow-md shadow-emerald-500/20 border border-slate-800">
            <img src={profile?.logo || '/logo.png'} alt="Mobile Shop ERP" className="w-full h-full object-cover" />
          </div>
          {!sidebarCollapsed && (
            <div className="ml-2.5 overflow-hidden">
              <p className="text-white font-bold text-xs leading-tight">{profile?.shopName && !['My Mobile Shop','Mobile World'].includes(profile.shopName) ? profile.shopName : SHOP.name}</p>
              <p className="text-emerald-400 text-[9px] tracking-wider uppercase font-medium">ERP System</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <div className="sidebar-nav sidebar-scroll py-1.5">
          <nav className="px-1.5 space-y-0.5 pb-2">
            {GROUPS.map((group) => {
              const items = visibleNavItems.filter((n) => n.group === group)
              if (items.length === 0) return null
              return (
                <div key={group} className="mb-1.5">
                  {!sidebarCollapsed && (
                    <p className="px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-600">{group}</p>
                  )}
                  {sidebarCollapsed && <div className="mx-2 my-1 border-t border-slate-800" />}
                  {items.map((item) => {
                    const Icon = item.icon
                    const active = view.module === item.module
                    return (
                      <button
                        key={item.module}
                        onClick={() => { setView({ module: item.module }); setMobileSidebar(false) }}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs transition-all relative group ${
                          active
                            ? 'bg-gradient-to-r from-emerald-600/20 to-transparent text-white font-medium'
                            : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                        }`}
                      >
                        {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-to-b from-emerald-400 to-teal-500 rounded-r-full" />}
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                          active
                            ? 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-sm'
                            : 'bg-slate-800/50 group-hover:bg-slate-800'
                        }`}>
                          <Icon className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`} strokeWidth={2.2} />
                        </div>
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </nav>
        </div>

        {/* User */}
        <div className="p-2 border-t border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold text-[10px] shrink-0 shadow-sm">
              {user.name.charAt(0).toUpperCase()}
            </div>
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-white text-xs font-medium truncate">{user.name}</p>
                <p className="text-slate-500 text-[9px] truncate flex items-center gap-0.5">
                  <Shield className="w-2 h-2" />{roleConfig?.label || user.role}
                </p>
              </div>
            )}
            {!sidebarCollapsed && (
              <button onClick={handleLogout} className="text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 p-1 rounded transition" title="Logout">
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Compact Header - h-12 */}
        <header className="h-12 bg-white border-b border-slate-200 flex items-center px-3 gap-2 shrink-0">
          <button onClick={() => setMobileSidebar(!mobileSidebar)} className="lg:hidden p-1.5 hover:bg-slate-100 rounded-lg">
            <Menu className="w-4 h-4" />
          </button>
          <button onClick={toggleSidebar} className="hidden lg:flex p-1.5 hover:bg-slate-100 rounded-lg text-slate-600">
            {sidebarCollapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-900">{currentNav?.label || 'Dashboard'}</span>
            {isCashierOnly && (
              <Badge className="bg-violet-100 text-violet-700 hover:bg-violet-100 text-[9px] px-1 py-0">POS Mode</Badge>
            )}
          </div>

          {!isCashierOnly && (
            <div className="flex-1 max-w-xs ml-auto">
              <button onClick={() => setSearchOpen(true)} className="w-full flex items-center gap-2 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200/80 rounded-lg text-xs text-slate-500 transition">
                <Search className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Search...</span>
                <kbd className="ml-auto hidden md:inline px-1 py-0.5 bg-white border border-slate-200 rounded text-[9px] font-mono">⌘K</kbd>
              </button>
            </div>
          )}

          <button onClick={() => setShowShortcuts(true)} className="hidden md:flex p-1.5 hover:bg-slate-100 rounded-lg text-slate-600" title="Shortcuts (?)">
            <KeyboardIcon className="w-4 h-4" />
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="relative p-1.5 hover:bg-slate-100 rounded-lg" title="Notifications">
                <Bell className="w-4 h-4 text-slate-600" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] px-0.5 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72 p-0">
              <div className="flex items-center justify-between p-2.5 border-b">
                <p className="font-semibold text-xs">Notifications</p>
                {unreadCount > 0 && <button onClick={markAllRead} className="text-[10px] text-emerald-600 hover:underline">Mark all read</button>}
              </div>
              <ScrollArea className="h-64">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">All caught up!</div>
                ) : (
                  notifications.map((n: any) => (
                    <div key={n.id} className={`p-2.5 border-b hover:bg-slate-50 ${!n.isRead ? 'bg-emerald-50/30' : ''}`}>
                      <div className="flex items-start gap-1.5">
                        <div className={`mt-0.5 ${n.priority === 'CRITICAL' ? 'text-rose-500' : n.priority === 'WARNING' ? 'text-amber-500' : 'text-emerald-500'}`}>
                          {n.priority === 'CRITICAL' ? <AlertCircle className="w-3.5 h-3.5" /> : n.priority === 'WARNING' ? <Clock className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{n.title}</p>
                          <p className="text-[10px] text-slate-500 line-clamp-2">{n.message}</p>
                          <p className="text-[9px] text-slate-400 mt-0.5">{formatDate(n.createdAt)}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </ScrollArea>
              {!isCashierOnly && (
                <button onClick={() => setView({ module: 'notifications' })} className="w-full p-2 text-center text-[10px] text-emerald-600 hover:bg-slate-50 border-t">View all</button>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="hidden lg:block text-right pl-2 border-l border-slate-200">
            <p className="text-[10px] text-slate-500">{now.toLocaleDateString('en-PK', { weekday: 'short', day: '2-digit', month: 'short', timeZone: 'Asia/Karachi' })}</p>
            <p className="text-[10px] font-medium text-slate-700">{now.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Karachi' })}</p>
          </div>
        </header>

        {/* Content - independent scroll */}
        <main className="flex-1 overflow-auto sidebar-scroll">
          <div className="p-3 lg:p-4 max-w-[1600px] mx-auto">
            {renderModule()}
          </div>
        </main>
      </div>

      {!isCashierOnly && <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />}
      {showShortcuts && <ShortcutsDialog onClose={() => setShowShortcuts(false)} />}
    </div>
  )
}

function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const shortcuts = [
    { keys: ['Ctrl', 'K'], desc: 'Open global search' },
    { keys: ['Ctrl', '1-9'], desc: 'Switch between modules' },
    { keys: ['Ctrl', 'B'], desc: 'Toggle sidebar' },
    { keys: ['Esc'], desc: 'Close dialogs' },
  ]
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-xl shadow-2xl max-w-sm w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="p-4 border-b flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
            <KeyboardIcon className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">Keyboard Shortcuts</h3>
            <p className="text-[10px] text-slate-500">Speed up your workflow</p>
          </div>
        </div>
        <div className="p-4 space-y-2.5">
          {shortcuts.map((s, i) => (
            <div key={i} className="flex items-center justify-between">
              <span className="text-xs text-slate-700">{s.desc}</span>
              <div className="flex items-center gap-1">
                {s.keys.map((k, j) => (
                  <kbd key={j} className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px] font-mono font-semibold text-slate-700">{k}</kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="p-3 bg-slate-50 border-t text-center">
          <button onClick={onClose} className="text-xs text-slate-600 hover:text-slate-900 font-medium">Got it</button>
        </div>
      </motion.div>
    </div>
  )
}

function SmartphoneIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="2" width="14" height="20" rx="2.5" ry="2.5" />
      <line x1="12" y1="18" x2="12" y2="18" />
    </svg>
  )
}

'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Search, ShoppingCart, Trash2, Plus, Minus, X, CreditCard, Banknote, User,
  Smartphone, Package, Tag, Percent, Receipt, CheckCircle2, ArrowLeft, ChevronRight,
  ScanLine, Keyboard, Hash, Calendar, Eye, BadgeCheck, Download, Printer,
} from 'lucide-react'
import { useAppStore, CartItem } from '@/lib/store'
import { formatCurrency, getCurrencySymbol, dateInputValue } from '@/lib/helpers'
import { getRolePermissions } from '@/lib/permissions'
import { toast } from 'sonner'
import { validateFields, isValidImei, IMEI_ERROR, digitsOnly } from '@/lib/validation'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import ReceiptPrint from '../ReceiptPrint'

interface MobileItem {
  id: string
  imei1: string
  brand: string
  model: string
  variant?: string
  color?: string
  status: string
  sellingPrice: number
  landedCost: number
  ptaStatus: string
}

interface ProductItem {
  id: string
  name: string
  sku?: string
  brand?: string
  model?: string
  retailPrice: number
  purchasePrice: number
  quantity: number
  productType: string
}

interface Customer {
  id: string
  name: string
  phone?: string
  cnic?: string
  address?: string
}

export default function POS({ userRole = 'SUPER_ADMIN' }: { userRole?: string }) {
  const {
    cart, addToCart, removeFromCart, updateCartItem, clearCart,
    cartCustomerName, cartCustomerPhone, cartCustomerCnic, cartCustomerAddress,
    cartCustomerId, setCartCustomer,
    cartDiscount, cartTax, cartServiceCharges, cartDeliveryCharges, cartOtherCharges,
    cartSaleType, cartPaymentMethod, cartAccountType, setCartTotals,
    view,
  } = useAppStore()

  // Role-based permissions
  const perms = getRolePermissions(userRole)

  const [searchQuery, setSearchQuery] = useState('')
  const [mobiles, setMobiles] = useState<MobileItem[]>([])
  const [products, setProducts] = useState<ProductItem[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [employees, setEmployees] = useState<any[]>([])
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('')
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false)
  const [customerSearch, setCustomerSearch] = useState('')
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [checkoutStep, setCheckoutStep] = useState<'customer' | 'imei' | 'payment'>('customer')
  const [processing, setProcessing] = useState(false)
  const [completedSale, setCompletedSale] = useState<any>(null)
  const [showHistory, setShowHistory] = useState(view.sub === 'history')
  const [recentSales, setRecentSales] = useState<any[]>([])
  const [brandFilter, setBrandFilter] = useState<string>('ALL')
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL')
  const [productViewFilter, setProductViewFilter] = useState<string>('all')
  const [mobileTab, setMobileTab] = useState<'products' | 'cart'>('products')
  const [showShortcuts, setShowShortcuts] = useState(false)
  // Quick add customer from POS
  const [quickCustomer, setQuickCustomer] = useState({ name: '', phone: '', cnic: '', address: '' })

  // Installment form
  const [installmentForm, setInstallmentForm] = useState({
    advancePayment: 0,
    installmentAmount: 0,
    frequency: 'MONTHLY',
    numberOfInstallments: 1,
    startDate: dateInputValue(),
    dueDay: 10,
    processingFee: 0,
    documentationFee: 0,
    deliveryFee: 0,
    otherCharges: 0,
    lateFeeType: 'FIXED',
    lateFeeValue: 500,
    autoCalculate: true,
  })
  const [settings, setSettings] = useState<any>(null)
  const [manualImei, setManualImei] = useState('')
  const [editingImeiIdx, setEditingImeiIdx] = useState<number | null>(null)
  const [imeiInput, setImeiInput] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadInventory()
    loadRecentSales()
    loadSettings()
  }, [])

  // ===== Keyboard shortcuts =====
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName?.toLowerCase()
    const isInput = tag === 'input' || tag === 'textarea'
    if (e.key === 'F1') { e.preventDefault(); setShowShortcuts((s) => !s); return }
    if (e.key === 'F9' || (e.ctrlKey && e.key === 'Enter')) {
      e.preventDefault()
      if (!checkoutOpen && !customerSearchOpen && !processing && cart.length > 0) {
        setCheckoutStep("customer"); setCheckoutOpen(true)
      }
      return
    }
    if ((e.key === 'F2' || (e.ctrlKey && e.key.toLowerCase() === 'k')) && !isInput) {
      e.preventDefault()
      searchInputRef.current?.focus()
      return
    }
  }, [checkoutOpen, customerSearchOpen, processing, cart.length])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  const loadSettings = async () => {
    try {
      const res = await fetch('/api/settings')
      const data = await res.json()
      setSettings(data.profile)
    } catch {}
  }

  // ===== Old auto-calc effect REMOVED — was conflicting with new effect below =====
  // (old effect derived numberOfInstallments from installmentAmount — wrong direction)

  const loadInventory = async () => {
    try {
      const [prodRes, empRes] = await Promise.all([
        fetch('/api/products?'),
        fetch('/api/employees'),
      ])
      const prodData = await prodRes.json()
      const empData = await empRes.json()
      // Show all products (mobiles + accessories) with stock > 0
      const allProducts = prodData.products || []
      setProducts(allProducts.filter((p: any) => p.quantity > 0 || p.productType === 'ACCESSORY'))
      setEmployees(empData.employees || [])
    } catch {}
  }

  const loadRecentSales = async () => {
    try {
      const res = await fetch('/api/sales?limit=20')
      const data = await res.json()
      setRecentSales(data.sales || [])
    } catch {}
  }

  // Quick add customer — fields adapt to sale type
  const handleQuickAddCustomer = async () => {
    if (!quickCustomer.name?.trim()) { toast.error('Name is required'); return }
    if (cartSaleType === 'INSTALLMENT') {
      if (!quickCustomer.phone?.trim()) { toast.error('Phone is required for installment customers'); return }
      if (!quickCustomer.cnic?.trim()) { toast.error('CNIC is required for installment customers'); return }
      if (!quickCustomer.address?.trim()) { toast.error('Address is required for installment customers'); return }
    }
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: quickCustomer.name.trim(),
          phone: quickCustomer.phone?.trim() || null,
          cnic: quickCustomer.cnic?.trim() || null,
          address: quickCustomer.address?.trim() || null,
          customerType: cartSaleType === 'INSTALLMENT' ? 'INSTALLMENT' : 'REGULAR',
        }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed to create customer'); return }
      if (!data.customer?.id) { toast.error('Customer creation failed — no ID returned'); return }
      toast.success(`Customer "${data.customer.name}" saved successfully!`)
      setCartCustomer(data.customer.id, data.customer.name, data.customer.phone || '', data.customer.cnic || '', data.customer.address || '')
      setCustomers(prev => [data.customer, ...prev])
      setQuickCustomer({ name: '', phone: '', cnic: '', address: '' })
      setCustomerSearchOpen(false)
    } catch (e) {
      console.error('Quick add customer error:', e)
      toast.error('Network error — please try again')
    }
  }

  const loadCustomers = async (q: string) => {
    try {
      const res = await fetch(`/api/customers?search=${encodeURIComponent(q)}`)
      const data = await res.json()
      setCustomers(data.customers || [])
    } catch {}
  }

  const filteredMobiles = mobiles.filter((m) => {
    const q = searchQuery.toLowerCase()
    const matchesSearch =
      m.imei1.toLowerCase().includes(q) ||
      m.brand.toLowerCase().includes(q) ||
      m.model.toLowerCase().includes(q) ||
      (m.variant || '').toLowerCase().includes(q)
    const matchesBrand = brandFilter === 'ALL' || m.brand === brandFilter
    return matchesSearch && matchesBrand
  })

  // Group mobiles by brand for category display
  const mobileBrands = Array.from(new Set(mobiles.map((m) => m.brand))).sort()
  const productCategories = Array.from(new Set(products.map((p) => p.brand || 'Other').filter(Boolean))).sort()

  const filteredProducts = products.filter((p) => {
    // Type filter: all / mobiles / accessories
    if (productViewFilter === 'mobiles' && p.productType !== 'MOBILE') return false
    if (productViewFilter === 'accessories' && p.productType !== 'ACCESSORY') return false
    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      return p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q)
    }
    return true
  })

  const addMobileToCart = (m: MobileItem) => {
    addToCart({
      mobileId: m.id,
      imei: m.imei1,
      name: `${m.brand} ${m.model} ${m.variant || ''}`.trim(),
      brand: m.brand,
      model: m.model,
      quantity: 1,
      unitPrice: m.sellingPrice,
      discount: 0,
      costPrice: m.landedCost,
      isImeiTracked: true,
    })
    toast.success(`${m.brand} ${m.model} added to cart`)
  }

  const addProductToCart = (p: ProductItem) => {
    if (p.quantity <= 0) {
      toast.error('Out of stock')
      return
    }
    const existing = cart.find((c) => c.productId === p.id)
    if (existing && existing.quantity >= p.quantity) {
      toast.error('Insufficient stock')
      return
    }
    // For mobiles: mark as IMEI-tracked, limit to 1 per cart line (each needs its own IMEI at sale)
    const isMobile = p.productType === 'MOBILE'
    if (isMobile && existing) {
      toast.error('Mobile already in cart — each mobile needs its own IMEI')
      return
    }
    addToCart({
      productId: p.id,
      name: p.name,
      brand: p.brand,
      model: p.model,
      quantity: 1,
      unitPrice: p.retailPrice,
      discount: 0,
      costPrice: p.purchasePrice || 0,
      isImeiTracked: isMobile, // Mobiles need IMEI at sale time; accessories don't
      imei: '', // Empty — will be entered at checkout
    })
    toast.success(`${p.name} added to cart${isMobile ? ' — enter IMEI at checkout' : ''}`)
  }

  // Save IMEI to a cart item (inline editing)
  const saveImeiToCartItem = (idx: number, imei: string) => {
    if (!imei.trim()) { toast.error('IMEI is required'); return }
    if (!isValidImei(imei)) { toast.error(IMEI_ERROR); return }
    // Check for duplicate IMEI in cart
    const dup = cart.find((c, i) => i !== idx && c.imei === imei.trim())
    if (dup) { toast.error('Duplicate IMEI — already in cart'); return }
    updateCartItem(idx, { imei: digitsOnly(imei) })
    setEditingImeiIdx(null)
    setImeiInput('')
    toast.success('IMEI saved')
  }

  // Cart mobiles that still need IMEI
  const cartMobilesWithoutImei = cart.filter((it) => it.isImeiTracked && !it.imei)

  const subtotal = cart.reduce((s, it) => s + it.unitPrice * it.quantity, 0)
  const itemsDiscount = cart.reduce((s, it) => s + (it.discount || 0), 0)
  const totalDiscount = (cartDiscount || 0) + itemsDiscount
  const chargesTotal = (cartTax || 0) + (cartServiceCharges || 0) + (cartDeliveryCharges || 0) + (cartOtherCharges || 0)
  const total = Math.max(0, subtotal - totalDiscount + chargesTotal)

  function computeTotal() {
    return Math.max(0, subtotal - totalDiscount + chargesTotal)
  }

  // ===== Installment markup calculation =====
  // Auto-pick markup based on numberOfInstallments + frequency
  const installmentMarkup = (() => {
    if (cartSaleType !== 'INSTALLMENT' || !settings) return 0
    const num = installmentForm.numberOfInstallments || 0
    let monthsEquivalent = num
    if (installmentForm.frequency === 'WEEKLY') monthsEquivalent = num / 4
    else if (installmentForm.frequency === 'BIWEEKLY') monthsEquivalent = num / 2
    else if (installmentForm.frequency === 'DAILY') monthsEquivalent = num / 30
    const presetMap: Record<number, number> = {
      3: settings.markup3Months || 0,
      6: settings.markup6Months || 0,
      9: settings.markup9Months || 0,
      12: settings.markup12Months || 0,
      18: settings.markup18Months || 0,
      24: settings.markup24Months || 0,
    }
    if (presetMap[num] !== undefined && presetMap[num] > 0) return presetMap[num]
    const tiers = [3, 6, 9, 12, 18, 24]
    for (const t of tiers) {
      if (monthsEquivalent <= t && presetMap[t] > 0) return presetMap[t]
    }
    if (monthsEquivalent > 24 && presetMap[24] > 0) return presetMap[24]
    return settings.installmentMarkup || 0
  })()
  const installmentMarkupTier = (() => {
    const num = installmentForm.numberOfInstallments || 0
    let monthsEquivalent = num
    if (installmentForm.frequency === 'WEEKLY') monthsEquivalent = num / 4
    else if (installmentForm.frequency === 'BIWEEKLY') monthsEquivalent = num / 2
    else if (installmentForm.frequency === 'DAILY') monthsEquivalent = num / 30
    if (num === 3 || monthsEquivalent <= 3) return '3M'
    if (num === 6 || monthsEquivalent <= 6) return '6M'
    if (num === 9 || monthsEquivalent <= 9) return '9M'
    if (num === 12 || monthsEquivalent <= 12) return '12M'
    if (num === 18 || monthsEquivalent <= 18) return '18M'
    if (num === 24 || monthsEquivalent > 24) return '24M'
    return 'Default'
  })()
  const installmentSubtotal = cartSaleType === 'INSTALLMENT' && installmentMarkup > 0
    ? Math.round(subtotal * (1 + installmentMarkup / 100))
    : subtotal
  const installmentMarkupAmount = installmentSubtotal - subtotal
  const installmentTotal = Math.max(0, installmentSubtotal - totalDiscount + chargesTotal)

  // ===== Auto-calculate per-installment amount when in auto mode =====
  // Formula: (Total - Advance) / Number of installments
  useEffect(() => {
    if (cartSaleType !== 'INSTALLMENT' || !installmentForm.autoCalculate) return
    const num = Math.max(1, installmentForm.numberOfInstallments || 1)
    const remaining = Math.max(0, installmentTotal - installmentForm.advancePayment)
    const perInstallment = Math.ceil(remaining / num)
    if (perInstallment !== installmentForm.installmentAmount) {
      setInstallmentForm((f) => ({ ...f, installmentAmount: perInstallment }))
    }
  }, [cartSaleType, installmentForm.autoCalculate, installmentForm.numberOfInstallments, installmentForm.advancePayment, installmentTotal, installmentForm.installmentAmount])

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty')
      return
    }
    // Validate IMEI for all tracked mobile items
    if (cartMobilesWithoutImei.length > 0) {
      toast.error(`${cartMobilesWithoutImei.length} mobile(s) need IMEI — enter IMEI before checkout`)
      // Auto-focus first IMEI input
      const idx = cart.findIndex((it) => it.isImeiTracked && !it.imei)
      if (idx >= 0) { setEditingImeiIdx(idx); setImeiInput('') }
      return
    }
    if (cartSaleType === 'INSTALLMENT' && !cartCustomerId) {
      toast.error('Please select or add a customer for installment sale')
      return
    }
    if (cartSaleType === 'INSTALLMENT') {
      // Validate installment customer has full info
      if (!cartCustomerPhone) { toast.error('Customer phone is required for installment'); return }
      if (!cartCustomerCnic) { toast.error('Customer CNIC is required for installment'); return }
      if (!cartCustomerAddress) { toast.error('Customer address is required for installment'); return }
      if (installmentForm.advancePayment <= 0) { toast.error('Advance payment is required'); return }
    } else {
      // Cash sale — at least need customer name
      if (!cartCustomerId && (!cartCustomerName || cartCustomerName === 'Walk-in Customer')) {
        toast.error('Please select or add a customer before checkout')
        return
      }
    }

    // Use cart customer (selected via customer picker)
    const finalCustomerName = cartCustomerName
    const finalCustomerPhone = cartCustomerPhone || ''

    // Apply installment markup to item prices if installment sale
    const effectiveItems = cartSaleType === 'INSTALLMENT' && installmentMarkup > 0
      ? cart.map((it) => ({ ...it, unitPrice: Math.round(it.unitPrice * (1 + installmentMarkup / 100)) }))
      : cart

    setProcessing(true)
    try {
      const payload: any = {
        customerId: cartCustomerId || undefined,
        customerName: finalCustomerName,
        customerPhone: finalCustomerPhone || undefined,
        customerCnic: cartCustomerCnic || undefined,
        customerAddress: cartCustomerAddress || undefined,
        employeeId: selectedEmployeeId || undefined,
        items: effectiveItems.map((it) => ({
          mobileId: it.mobileId,
          productId: it.productId,
          itemName: it.name,
          imei: it.imei,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          discount: it.discount,
          tax: 0,
          costPrice: it.costPrice,
          isImeiTracked: it.isImeiTracked,
        })),
        discount: cartDiscount,
        tax: cartTax,
        serviceCharges: cartServiceCharges,
        deliveryCharges: cartDeliveryCharges,
        otherCharges: cartOtherCharges,
        saleType: cartSaleType,
        paymentMethod: cartPaymentMethod,
        accountType: cartAccountType,
        paidAmount: cartSaleType === 'CASH' ? total : installmentForm.advancePayment,
      }

      if (cartSaleType === 'INSTALLMENT') {
        payload.installmentData = installmentForm
      }

      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to complete sale')
        return
      }
      const finalTotal = cartSaleType === 'INSTALLMENT' ? installmentTotal : total
      setCompletedSale({ ...data.sale, invoiceNumber: data.invoiceNumber, items: effectiveItems, customerName: finalCustomerName, customerPhone: finalCustomerPhone, customerCnic: cartCustomerCnic, customerAddress: cartCustomerAddress, totalAmount: finalTotal, saleType: cartSaleType, paymentMethod: cartPaymentMethod, discount: totalDiscount, tax: cartTax, serviceCharges: cartServiceCharges, deliveryCharges: cartDeliveryCharges, otherCharges: cartOtherCharges, subtotal: cartSaleType === 'INSTALLMENT' ? installmentSubtotal : subtotal, installmentData: cartSaleType === 'INSTALLMENT' ? installmentForm : null })
      setCheckoutOpen(false)
      setSelectedEmployeeId('')
      setManualImei('')
      clearCart()
      loadInventory()
      loadRecentSales()
      toast.success(`Sale ${data.invoiceNumber} completed!`)
      window.dispatchEvent(new Event('erp:data-changed'))
    } catch (e) {
      toast.error('Network error')
    } finally {
      setProcessing(false)
    }
  }

  const newSale = () => {
    setCompletedSale(null)
    setShowHistory(false)
  }

  if (completedSale) {
    return <ReceiptPrint sale={completedSale} onNewSale={newSale} onShowHistory={() => { setShowHistory(true); setCompletedSale(null) }} />
  }

  if (showHistory) {
    return <SalesHistory sales={recentSales} onBack={() => setShowHistory(false)} onView={(s) => setCompletedSale(s)} />
  }

  return (
    <div className="pos-workspace space-y-3 pb-20 lg:pb-0">
      {/* Header with premium gradient */}
      <div className="pos-terminal-header flex items-center justify-between flex-wrap gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/20 shrink-0">
            <ShoppingCart className="w-5 h-5 text-white" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">Point of Sale</h1>
            <p className="text-[11px] text-slate-400 hidden sm:flex items-center gap-2">
              <kbd className="px-1 py-0.5 bg-slate-100 rounded text-[9px] font-mono border border-slate-200">F9</kbd> checkout
              <kbd className="px-1 py-0.5 bg-slate-100 rounded text-[9px] font-mono border border-slate-200">F2</kbd> search
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowShortcuts(true)} className="rounded-xl h-8 w-8 p-0 hover:bg-violet-50 hover:border-violet-200 transition-colors" title="Keyboard shortcuts (F1)">
            <Keyboard className="w-3.5 h-3.5" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowHistory(true)} className="rounded-xl h-8 hover:bg-violet-50 hover:border-violet-200 transition-colors">
            <Receipt className="w-3.5 h-3.5 sm:mr-1" /> <span className="hidden sm:inline">History</span>
          </Button>
        </div>
      </div>

      {/* Mobile tab toggle - only on small screens */}
      <div className="pos-mobile-nav lg:hidden grid grid-cols-2 gap-1 sticky top-0 z-10 bg-white/95 backdrop-blur p-1 rounded-2xl border border-slate-200 shadow-sm">
        <button
          className={`py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${mobileTab === 'products' ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-600'}`}
          onClick={() => setMobileTab('products')}
        >
          <Package className="w-3.5 h-3.5" /> Products
        </button>
        <button
          className={`py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 relative ${mobileTab === 'cart' ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-600'}`}
          onClick={() => setMobileTab('cart')}
        >
          <ShoppingCart className="w-3.5 h-3.5" /> Cart
          {cart.length > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] flex items-center justify-center font-bold">
              {cart.length}
            </span>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
        {/* Product Search & List */}
        <div className={`${mobileTab === 'cart' ? 'hidden' : 'flex'} pos-panel pos-product-panel lg:flex lg:col-span-3 bg-white rounded-2xl border border-slate-200 overflow-hidden flex-col lg:h-[calc(100dvh-140px)]`}>
          <div className="pos-catalog-toolbar p-2.5 sm:p-3 border-b bg-slate-50/70 shrink-0 space-y-2">
            <div className="relative group">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-violet-600 transition-colors" />
              <Input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products by name, brand, SKU..."
                className="pl-10 h-10 border-slate-200 focus-visible:ring-violet-500/30 text-sm"
              />
              <kbd className="hidden sm:inline-flex absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[9px] font-mono text-slate-400 bg-slate-100 rounded border border-slate-200">F2</kbd>
            </div>
            {/* Quick filter chips: All / Mobiles / Accessories */}
            <div className="flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5">
              <FilterChip active={productViewFilter === 'all'} onClick={() => setProductViewFilter('all')} label="All" count={products.length} />
              <FilterChip active={productViewFilter === 'mobiles'} onClick={() => setProductViewFilter('mobiles')} label="Mobiles" icon={Smartphone} count={products.filter(p => p.productType === 'MOBILE').length} />
              <FilterChip active={productViewFilter === 'accessories'} onClick={() => setProductViewFilter('accessories')} label="Accessories" icon={Package} count={products.filter(p => p.productType === 'ACCESSORY').length} />
            </div>
          </div>

          {/* Unified product list — Mobiles + Accessories together */}
          <div className="flex-1 overflow-y-auto min-h-0 sidebar-scroll">
            <div className="pos-product-grid grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2.5 p-3">
              {filteredProducts.length === 0 && (
                <div className="col-span-full text-center py-16">
                  <Package className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-sm text-slate-500 font-medium">{searchQuery ? 'No products found' : 'No products in stock'}</p>
                  <p className="text-xs text-slate-400 mt-1">{searchQuery ? 'Try a different search' : 'Buy stock via Purchases module'}</p>
                </div>
              )}
              {filteredProducts.map((p, idx) => (
                <motion.button
                  key={p.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.02, 0.3) }}
                  onClick={() => addProductToCart(p)}
                  disabled={p.quantity <= 0}
                  className={`pos-product-card group text-left p-3 rounded-xl border transition-all bg-white relative overflow-hidden ${
                    p.quantity <= 0
                      ? 'border-slate-200 opacity-60 cursor-not-allowed'
                      : 'border-slate-200 hover:shadow-md hover:border-violet-400'
                  }`}
                >
                  {p.quantity > 0 && <div className="absolute inset-0 bg-gradient-to-br from-violet-50/0 to-purple-50/0 group-hover:from-violet-50/40 group-hover:to-purple-50/20 transition-all" />}
                  <div className="relative flex items-start gap-2.5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${p.productType === 'MOBILE' ? 'bg-gradient-to-br from-violet-500 to-purple-600' : 'bg-gradient-to-br from-cyan-500 to-blue-600'}`}>
                      {p.productType === 'MOBILE' ? <Smartphone className="w-4.5 h-4.5 text-white" strokeWidth={2.2} /> : <Package className="w-4.5 h-4.5 text-white" strokeWidth={2.2} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-slate-900 truncate">{p.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {p.productType === 'MOBILE'
                          ? <span className="text-violet-600 font-medium">Mobile</span>
                          : <span className="text-cyan-600 font-medium">Accessory</span>}
                        {p.brand && ` • ${p.brand}`}
                      </p>
                    </div>
                  </div>
                  <div className="relative flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                    {p.quantity <= 0 ? (
                      <Badge variant="destructive" className="text-[9px] font-medium bg-rose-100 text-rose-700 hover:bg-rose-100">Out of Stock</Badge>
                    ) : (
                      <Badge variant={p.quantity <= 5 ? 'destructive' : 'secondary'} className={`text-[9px] font-medium ${p.quantity > 5 ? 'bg-slate-100 text-slate-600 hover:bg-slate-100' : 'bg-amber-100 text-amber-700 hover:bg-amber-100'}`}>
                        Stock: {p.quantity}
                      </Badge>
                    )}
                    <p className={`font-bold text-sm ${p.quantity <= 0 ? 'text-slate-400' : 'text-slate-900'}`}>{formatCurrency(p.retailPrice)}</p>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </div>

        {/* Cart - fixed height, checkout always visible */}
        <div className={`${mobileTab === 'products' ? 'hidden' : 'flex'} pos-panel pos-cart-panel lg:flex lg:col-span-2 bg-white rounded-2xl border border-slate-200 flex flex-col overflow-hidden lg:h-[calc(100dvh-140px)]`}>
          {/* Customer */}
          <div className="p-3 border-b bg-gradient-to-r from-slate-50 to-slate-100/50 shrink-0">
            <button
              onClick={() => { setCustomerSearchOpen(true); setCustomerSearch(''); loadCustomers('') }}
              className="pos-customer-select w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-white transition text-left group"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <User className="w-4 h-4 text-white" strokeWidth={2.2} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate text-slate-900">{cartCustomerName}</p>
                <p className="text-xs text-slate-500 truncate">{cartCustomerPhone || 'No phone'}</p>
              </div>
              <Plus className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition" />
            </button>
          </div>

          {/* Cart items - scrollable */}
          <div className="pos-cart-items flex-1 overflow-y-auto min-h-0 sidebar-scroll">
            <div className="p-2.5 sm:p-3 space-y-2">
              {cart.length === 0 && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center mb-3">
                    <ShoppingCart className="w-7 h-7 text-slate-300" />
                  </div>
                  <p className="text-sm font-medium text-slate-500">Cart is empty</p>
                  <p className="text-xs text-slate-400 mt-1">Click an item to add it</p>
                </div>
              )}
              {cart.map((item, i) => {
                const needsImei = item.isImeiTracked && !item.imei
                return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className={`pos-cart-item p-3 rounded-xl border bg-gradient-to-br from-white to-slate-50/50 hover:shadow-sm transition group ${
                    needsImei ? 'border-amber-300 bg-amber-50/30 ring-1 ring-amber-200' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      item.isImeiTracked
                        ? 'bg-gradient-to-br from-violet-500 to-purple-600'
                        : 'bg-gradient-to-br from-cyan-500 to-blue-600'
                    }`}>
                      {item.isImeiTracked ? <Smartphone className="w-4 h-4 text-white" /> : <Package className="w-4 h-4 text-white" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate text-slate-900">{item.name}</p>
                      {item.imei ? (
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5 break-all">IMEI: {item.imei}</p>
                      ) : needsImei ? (
                        editingImeiIdx === i ? (
                          <div className="mt-1 space-y-1.5">
                            <Input
                              value={imeiInput}
                              onChange={(e) => setImeiInput(e.target.value)}
                              placeholder="15-digit IMEI" inputMode="numeric" maxLength={15}
                              className="h-8 text-xs font-mono"
                              autoFocus
                              onKeyDown={(e) => { if (e.key === 'Enter' && imeiInput.trim()) saveImeiToCartItem(i, imeiInput) }}
                            />
                            <div className="flex gap-1">
                              <Button size="sm" className="h-7 px-2 text-[10px] bg-emerald-600 hover:bg-emerald-700 flex-1" onClick={() => saveImeiToCartItem(i, imeiInput)}>
                                Save IMEI
                              </Button>
                              <Button size="sm" variant="outline" className="h-7 px-2 text-[10px]" onClick={() => { setEditingImeiIdx(null); setImeiInput('') }}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => { setEditingImeiIdx(i); setImeiInput('') }}
                            className="text-[10px] text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full mt-0.5 hover:bg-amber-200 font-semibold flex items-center gap-1"
                          >
                            <ScanLine className="w-3 h-3" /> Enter IMEI
                          </button>
                        )
                      ) : null}
                    </div>
                    <button onClick={() => removeFromCart(i)} className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg transition" aria-label={`Remove ${item.name} from cart`}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between mt-2.5 gap-2">
                    {!item.isImeiTracked && (
                      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5">
                        <button
                          onClick={() => updateCartItem(i, { quantity: Math.max(1, item.quantity - 1) })}
                          className="w-6 h-6 rounded-md hover:bg-slate-100 flex items-center justify-center transition"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-sm font-semibold w-6 text-center text-slate-900">{item.quantity}</span>
                        <button
                          onClick={() => updateCartItem(i, { quantity: item.quantity + 1 })}
                          className="w-6 h-6 rounded-md hover:bg-slate-100 flex items-center justify-center transition"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    {item.isImeiTracked && (
                      <span className={`text-[10px] uppercase tracking-wider font-medium ${needsImei ? 'text-amber-700' : 'text-emerald-600'}`}>
                        {needsImei ? 'IMEI needed' : 'IMEI set'}
                      </span>
                    )}
                    <div className="flex items-center gap-1 ml-auto">
                      <span className="text-xs text-slate-500">{getCurrencySymbol()}</span>
                      {perms.canEditPrice ? (
                        <Input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => updateCartItem(i, { unitPrice: Number(e.target.value) })}
                          className="w-24 h-7 text-xs font-medium"
                        />
                      ) : (
                        <span className="text-sm font-bold text-slate-900 px-2 py-1 bg-slate-100 rounded-md">
                          {item.unitPrice.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-1.5 text-xs">
                    <span className="text-slate-500">Line Total</span>
                    <span className="font-bold text-slate-900 tabular-nums">{formatCurrency(item.unitPrice * item.quantity - (item.discount || 0))}</span>
                  </div>
                </motion.div>
                )
              })}
            </div>
          </div>

          {/* Sticky totals + checkout - always visible */}
          <div className="pos-cart-summary border-t bg-gradient-to-t from-slate-50/80 to-white shrink-0">
            {/* Compact summary */}
            <div className="px-3 pt-3 pb-2 space-y-1 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-xs">Subtotal ({cart.length} items)</span>
                <span className="font-medium tabular-nums">{formatCurrency(subtotal)}</span>
              </div>
              {totalDiscount > 0 && (
                <div className="flex items-center justify-between text-rose-600">
                  <span className="text-xs">Discount</span>
                  <span className="font-medium tabular-nums">-{formatCurrency(totalDiscount)}</span>
                </div>
              )}
              {(cartTax || 0) > 0 && (
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs">Tax</span>
                  <span className="font-medium tabular-nums">+{formatCurrency(cartTax)}</span>
                </div>
              )}
              {chargesTotal - (cartTax || 0) > 0 && (
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs">Charges</span>
                  <span className="font-medium tabular-nums">+{formatCurrency(chargesTotal - (cartTax || 0))}</span>
                </div>
              )}
            </div>

            {/* Discount input — always visible for easy access */}
            <div className="px-3 pb-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <Label className="text-[10px] font-semibold text-slate-600 mb-0.5 block">Discount ({getCurrencySymbol()})</Label>
                  <Input
                    type="number"
                    value={cartDiscount || ''}
                    onChange={(e) => setCartTotals({ cartDiscount: Number(e.target.value) || 0 })}
                    className="h-8 text-xs font-medium"
                    placeholder="0"
                  />
                </div>
                {(perms.canApplyTax || perms.canAddExtraCharges) && (
                  <details className="group">
                    <summary className="text-[10px] text-slate-500 cursor-pointer hover:text-slate-700 flex items-center gap-1 select-none h-8 leading-8">
                      <ChevronRight className="w-3 h-3 group-open:rotate-90 transition" />
                      Tax / Charges
                    </summary>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                      {perms.canApplyTax && (
                        <div>
                          <Label className="text-[10px] text-slate-500">Tax</Label>
                          <Input type="number" value={cartTax || ''} onChange={(e) => setCartTotals({ cartTax: Number(e.target.value) || 0 })} className="h-7 text-xs" placeholder="0" />
                        </div>
                      )}
                      {perms.canAddExtraCharges && (
                        <div>
                          <Label className="text-[10px] text-slate-500">Service</Label>
                          <Input type="number" value={cartServiceCharges || ''} onChange={(e) => setCartTotals({ cartServiceCharges: Number(e.target.value) || 0 })} className="h-7 text-xs" placeholder="0" />
                        </div>
                      )}
                    </div>
                  </details>
                )}
              </div>
            </div>

            {/* Total + buttons - sticky at bottom */}
            <div className="px-3 pb-3 pt-2 bg-gradient-to-r from-slate-50 to-white border-t border-slate-100">
              <div className="flex items-center justify-between text-base font-bold mb-3">
                <span className="text-slate-700">Total</span>
                <span className="text-emerald-700 text-xl tabular-nums">{formatCurrency(cartSaleType === 'INSTALLMENT' ? installmentTotal : total)}</span>
              </div>
              <div className={`grid gap-2 ${perms.canCreateInstallment ? 'grid-cols-2' : 'grid-cols-1'} mb-2`}>
                <button
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    cartSaleType === 'CASH'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                  onClick={() => setCartTotals({ cartSaleType: 'CASH' })}
                >
                  <Banknote className="w-4 h-4" /> Cash Sale
                </button>
                {perms.canCreateInstallment && (
                  <button
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      cartSaleType === 'INSTALLMENT'
                        ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-md shadow-violet-500/25'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                    onClick={() => setCartTotals({ cartSaleType: 'INSTALLMENT' })}
                  >
                    <CreditCard className="w-4 h-4" /> Installment
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 rounded-xl"
                  onClick={clearCart}
                  disabled={cart.length === 0}
                >
                  Clear
                </Button>
                <Button
                  size="sm"
                  className="flex-[2] rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/25"
                  onClick={() => { setCheckoutStep("customer"); setCheckoutOpen(true) }}
                  disabled={cart.length === 0}
                  title="Press F9 to checkout"
                >
                  <CheckCircle2 className="w-4 h-4 mr-1" /> Checkout
                  <kbd className="hidden sm:inline ml-2 px-1 py-0.5 text-[9px] font-mono bg-white/20 rounded">F9</kbd>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Search Dialog - with quick add */}
      <Dialog open={customerSearchOpen} onOpenChange={setCustomerSearchOpen}>
        <DialogContent className="pos-customer-dialog max-w-md max-h-[calc(100dvh-1rem)] overflow-y-auto sidebar-scroll">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" /> Select Customer
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={customerSearch}
                onChange={(e) => { setCustomerSearch(e.target.value); loadCustomers(e.target.value) }}
                placeholder="Search by name, phone, CNIC..."
                className="pl-9"
                autoFocus
              />
            </div>

            {/* Quick add new customer */}
            <div className="bg-blue-50/50 rounded-xl p-3 border border-blue-100 space-y-2">
              <p className="text-xs font-bold text-blue-700 uppercase tracking-wider">Quick Add New Customer</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  value={quickCustomer.name}
                  onChange={(e) => setQuickCustomer({ ...quickCustomer, name: e.target.value })}
                  placeholder="Name *"
                  className="h-9 text-sm"
                />
                <Input
                  value={quickCustomer.phone}
                  onChange={(e) => setQuickCustomer({ ...quickCustomer, phone: e.target.value })}
                  placeholder="Phone"
                  className="h-9 text-sm"
                />
                <Input
                  value={quickCustomer.cnic}
                  onChange={(e) => setQuickCustomer({ ...quickCustomer, cnic: e.target.value })}
                  placeholder="CNIC"
                  className="h-9 text-sm"
                />
                <Input
                  value={quickCustomer.address}
                  onChange={(e) => setQuickCustomer({ ...quickCustomer, address: e.target.value })}
                  placeholder="Address"
                  className="h-9 text-sm"
                />
              </div>
              <Button
                size="sm"
                className="w-full bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
                onClick={handleQuickAddCustomer}
                disabled={!quickCustomer.name}
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Add & Select Customer
              </Button>
            </div>

            <div className="max-h-52 overflow-y-auto space-y-1 pr-1 sidebar-scroll">
              <button
                onClick={() => {
                  setCartCustomer('', 'Walk-in Customer', '', '', '')
                  setCustomerSearchOpen(false)
                }}
                className="w-full p-2.5 text-left rounded-xl hover:bg-slate-100 text-sm flex items-center gap-2"
              >
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                  <User className="w-4 h-4 text-slate-500" />
                </div>
                <div>
                  <p className="font-medium">Walk-in Customer</p>
                  <p className="text-xs text-slate-500">No customer record</p>
                </div>
              </button>
              {customers.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setCartCustomer(c.id, c.name, c.phone || '', c.cnic || '', c.address || '')
                    setCustomerSearchOpen(false)
                  }}
                  className="w-full p-2.5 text-left rounded-xl hover:bg-slate-100 text-sm flex items-center gap-2"
                >
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-white font-bold text-xs">
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{c.name}</p>
                    <p className="text-xs text-slate-500 truncate">{c.phone}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ===== Multi-step Checkout Dialog ===== */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="checkout-dialog max-w-[calc(100%-1rem)] w-full sm:max-w-lg max-h-[calc(100dvh-1rem)] overflow-y-auto sidebar-scroll rounded-2xl p-0 gap-0">
          {/* Step indicator header */}
          <div className="bg-gradient-to-r from-violet-500 to-purple-600 px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
            <DialogTitle className="text-white flex min-w-0 items-center gap-2 text-sm sm:text-base">
              <CheckCircle2 className="w-5 h-5" />
              Checkout — Step {checkoutStep === 'customer' ? '1' : checkoutStep === 'imei' ? '2' : '3'} of 3
            </DialogTitle>
            <div className="flex items-center gap-1">
              <div className={`w-2 h-2 rounded-full ${checkoutStep === 'customer' ? 'bg-white' : 'bg-white/40'}`} />
              <div className={`w-2 h-2 rounded-full ${checkoutStep === 'imei' ? 'bg-white' : 'bg-white/40'}`} />
              <div className={`w-2 h-2 rounded-full ${checkoutStep === 'payment' ? 'bg-white' : 'bg-white/40'}`} />
            </div>
          </div>

          <div className="p-3 sm:p-4 space-y-3">
            {/* ===== STEP 1: Customer Info ===== */}
            {checkoutStep === 'customer' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">Customer Information</h3>
                </div>

                {/* If customer already selected, show summary */}
                {cartCustomerId ? (
                  <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-200">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0">
                        <BadgeCheck className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate text-slate-900">{cartCustomerName}</p>
                        {cartCustomerPhone && <p className="text-xs text-slate-500 truncate">{cartCustomerPhone}</p>}
                        {cartSaleType === 'INSTALLMENT' && cartCustomerCnic && (
                          <p className="text-[10px] text-amber-600 font-mono">CNIC: {cartCustomerCnic}</p>
                        )}
                      </div>
                      <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => { setCustomerSearchOpen(true); setCustomerSearch(''); loadCustomers('') }}>
                        Change
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* No customer — show quick add form */
                  <div className="space-y-2">
                    <div className="bg-blue-50/50 rounded-xl p-3 border border-blue-100 space-y-2">
                      <p className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                        {cartSaleType === 'INSTALLMENT' ? 'Installment Customer (full info required)' : 'Cash Customer (name + phone)'}
                      </p>
                      <Input
                        value={quickCustomer.name}
                        onChange={(e) => setQuickCustomer({ ...quickCustomer, name: e.target.value })}
                        placeholder="Full Name *"
                        className="h-9"
                        autoFocus
                      />
                      <Input
                        value={quickCustomer.phone}
                        onChange={(e) => setQuickCustomer({ ...quickCustomer, phone: e.target.value })}
                        placeholder={`Phone ${cartSaleType === 'INSTALLMENT' ? '*' : '(optional)'}`}
                        className="h-9"
                      />
                      {cartSaleType === 'INSTALLMENT' && (
                        <>
                          <Input
                            value={quickCustomer.cnic}
                            onChange={(e) => setQuickCustomer({ ...quickCustomer, cnic: e.target.value })}
                            placeholder="CNIC * (XXXXX-XXXXXXX-X)"
                            className="h-9 font-mono"
                          />
                          <Input
                            value={quickCustomer.address}
                            onChange={(e) => setQuickCustomer({ ...quickCustomer, address: e.target.value })}
                            placeholder="Address *"
                            className="h-9"
                          />
                        </>
                      )}
                      <Button
                        size="sm"
                        className={`w-full ${cartSaleType === 'INSTALLMENT' ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700' : 'bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700'}`}
                        onClick={handleQuickAddCustomer}
                        disabled={!quickCustomer.name?.trim() || (cartSaleType === 'INSTALLMENT' && (!quickCustomer.phone?.trim() || !quickCustomer.cnic?.trim() || !quickCustomer.address?.trim()))}
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" /> Save & Select Customer
                      </Button>
                    </div>
                    <button
                      onClick={() => { setCustomerSearchOpen(true); setCustomerSearch(''); loadCustomers('') }}
                      className="w-full text-xs text-blue-600 hover:underline font-medium py-2"
                    >
                      Or search existing customers →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ===== STEP 2: IMEI Entry ===== */}
            {checkoutStep === 'imei' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                    <ScanLine className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">IMEI Numbers</h3>
                </div>

                {cartMobilesWithoutImei.length === 0 ? (
                  <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200 text-center">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                    <p className="text-sm font-medium text-emerald-700">All mobiles have IMEI assigned</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {cart.map((item, i) => {
                      if (!item.isImeiTracked || item.imei) return null
                      return (
                        <div key={i} className={`rounded-xl border-2 p-3 ${editingImeiIdx === i ? 'border-amber-400 bg-amber-50/30' : 'border-amber-300 bg-amber-50/30'}`}>
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shrink-0">
                              <Smartphone className="w-4 h-4 text-white" />
                            </div>
                            <p className="text-sm font-semibold truncate flex-1">{item.name}</p>
                            <Badge className="text-[9px] bg-amber-100 text-amber-700">Pending</Badge>
                          </div>
                          {editingImeiIdx === i ? (
                            <div className="space-y-1.5">
                              <Input
                                value={imeiInput}
                                onChange={(e) => setImeiInput(e.target.value)}
                                placeholder="15-digit IMEI" inputMode="numeric" maxLength={15}
                                className="h-9 text-sm font-mono"
                                autoFocus
                                onKeyDown={(e) => { if (e.key === 'Enter' && imeiInput.trim()) saveImeiToCartItem(i, imeiInput) }}
                              />
                              <div className="flex items-center justify-between text-[10px] text-slate-500">
                                <span>Tip: dial <span className="font-mono font-bold text-slate-700">*#06#</span> on phone</span>
                                <span className="font-mono">{imeiInput.length}/15</span>
                              </div>
                              <div className="flex gap-1">
                                <Button size="sm" className="h-7 px-2 text-[10px] bg-emerald-600 hover:bg-emerald-700 flex-1" onClick={() => saveImeiToCartItem(i, imeiInput)}>
                                  Save IMEI
                                </Button>
                                <Button size="sm" variant="outline" className="h-7 px-2 text-[10px]" onClick={() => { setEditingImeiIdx(null); setImeiInput('') }}>
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => { setEditingImeiIdx(i); setImeiInput('') }}
                              className="w-full px-3 py-2 bg-white rounded-lg border-2 border-dashed border-amber-400 hover:border-amber-500 hover:bg-amber-50 transition flex items-center justify-center gap-2 text-amber-800 font-semibold text-xs"
                            >
                              <ScanLine className="w-4 h-4" /> Enter IMEI Number
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Show already-entered IMEIs */}
                {cart.filter(it => it.isImeiTracked && it.imei).length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-emerald-700 uppercase">IMEI Entered:</p>
                    {cart.filter(it => it.isImeiTracked && it.imei).map((it, i) => (
                      <div key={i} className="flex items-center gap-2 p-2 rounded-lg border border-emerald-200 bg-emerald-50/50">
                        <Smartphone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <p className="text-[11px] truncate flex-1">{it.name}</p>
                        <p className="text-[10px] font-mono text-emerald-700">{it.imei}</p>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ===== STEP 3: Payment & Summary ===== */}
            {checkoutStep === 'payment' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                    <CreditCard className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">Payment & Summary</h3>
                </div>

                {/* Order Summary */}
                <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 text-sm">
                  <div className="flex justify-between"><span className="text-slate-600">Items</span><span className="font-medium">{cart.length}</span></div>
                  <div className="flex justify-between"><span className="text-slate-600">Subtotal</span><span className="font-medium">{formatCurrency(cartSaleType === 'INSTALLMENT' && installmentMarkup > 0 ? installmentSubtotal : subtotal)}</span></div>
                  {cartSaleType === 'INSTALLMENT' && installmentMarkup > 0 && (
                    <div className="flex justify-between"><span className="text-purple-600">Markup ({installmentMarkup}%)</span><span className="font-medium text-purple-600">+{formatCurrency(installmentMarkupAmount)}</span></div>
                  )}
                  {totalDiscount > 0 && (<div className="flex justify-between"><span className="text-slate-600">Discount</span><span className="font-medium text-rose-600">-{formatCurrency(totalDiscount)}</span></div>)}
                  <div className="flex justify-between text-base font-bold pt-1.5 border-t border-slate-200"><span>Total</span><span className="text-emerald-700">{formatCurrency(cartSaleType === 'INSTALLMENT' ? installmentTotal : total)}</span></div>
                </div>

                {/* Salesperson + Payment Method */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs font-semibold mb-1.5 block">Salesperson</Label>
                    <Select value={selectedEmployeeId || 'none'} onValueChange={(v) => setSelectedEmployeeId(v === 'none' ? '' : v)}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="Select..." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {employees.filter((e: any) => e.status === 'ACTIVE').map((e: any) => (
                          <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs font-semibold mb-1.5 block">Payment Method</Label>
                    <Select value={cartPaymentMethod} onValueChange={(v) => setCartTotals({ cartPaymentMethod: v, cartAccountType: v === 'CASH' ? 'CASH' : v === 'BANK' ? 'BANK' : v })}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CASH">Cash</SelectItem>
                        <SelectItem value="BANK">Bank Transfer</SelectItem>
                        <SelectItem value="CARD">Card</SelectItem>
                        <SelectItem value="JAZZCASH">JazzCash</SelectItem>
                        <SelectItem value="EASYPAISA">Easypaisa</SelectItem>
                        <SelectItem value="ONLINE">Online Transfer</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Installment fields */}
                {cartSaleType === 'INSTALLMENT' && (
                  <div className="rounded-xl border-2 border-purple-200 overflow-hidden">
                    <div className="bg-gradient-to-r from-violet-500 to-purple-600 px-3 py-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-white uppercase tracking-wider">Installment Plan</span>
                      {installmentMarkup > 0 && (
                        <span className="text-[10px] text-white/90 flex items-center gap-1">
                          <Badge className="text-[9px] bg-white/20 text-white hover:bg-white/20 px-1 py-0">{installmentMarkupTier}</Badge>
                          <span className="font-semibold">+{installmentMarkup}%</span>
                        </span>
                      )}
                    </div>
                    <div className="p-3 space-y-2">
                      <div className="bg-slate-50 rounded-lg p-2 text-[11px] space-y-0.5">
                        <div className="flex justify-between"><span className="text-slate-600">Base Price:</span><span className="font-medium">{formatCurrency(subtotal)}</span></div>
                        {installmentMarkup > 0 && (<div className="flex justify-between text-purple-600"><span>Markup ({installmentMarkup}%):</span><span className="font-medium">+{formatCurrency(installmentMarkupAmount)}</span></div>)}
                        <div className="flex justify-between font-bold text-sm pt-0.5 border-t border-slate-200"><span className="text-purple-900">Total Contract:</span><span className="text-purple-900">{formatCurrency(installmentTotal)}</span></div>
                      </div>
                      <div>
                        <Label className="text-[11px] font-semibold text-slate-700 mb-1.5 block">Select Term</Label>
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                          {[3, 6, 9, 12, 18, 24].map((n) => {
                            const isActive = installmentForm.numberOfInstallments === n
                            const tierMarkup = n === 3 ? settings?.markup3Months : n === 6 ? settings?.markup6Months : n === 9 ? settings?.markup9Months : n === 12 ? settings?.markup12Months : n === 18 ? settings?.markup18Months : n === 24 ? settings?.markup24Months : 0
                            const perMonth = Math.ceil(Math.max(0, installmentTotal - installmentForm.advancePayment) / n)
                            return (
                              <button key={n} onClick={() => setInstallmentForm({ ...installmentForm, numberOfInstallments: n })}
                                className={`p-2 rounded-lg border-2 transition-all text-center ${isActive ? 'border-violet-500 bg-white shadow-md shadow-violet-500/20' : 'border-transparent bg-white/60 hover:bg-white hover:border-violet-300'}`}>
                                <p className={`text-sm font-bold ${isActive ? 'text-violet-700' : 'text-slate-700'}`}>{n}</p>
                                <p className="text-[9px] text-slate-500 uppercase">Months</p>
                                {tierMarkup > 0 ? <p className="text-[9px] text-violet-600 font-semibold mt-0.5">+{tierMarkup}%</p> : <p className="text-[9px] text-slate-400 mt-0.5">—</p>}
                                <p className="text-[9px] text-slate-600 font-medium mt-0.5">{formatCurrency(perMonth)}/mo</p>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="bg-emerald-50 rounded-lg p-2 border border-emerald-200">
                          <Label className="text-[10px] font-semibold text-emerald-800 mb-1 block">Advance Payment</Label>
                          <Input type="number" value={installmentForm.advancePayment || ''} onChange={(e) => setInstallmentForm({ ...installmentForm, advancePayment: Number(e.target.value) || 0 })} className="h-8 text-sm font-bold border-emerald-300" placeholder="0" />
                          <p className="text-[9px] text-emerald-700 mt-0.5">{installmentForm.advancePayment > 0 ? `${((installmentForm.advancePayment / installmentTotal) * 100).toFixed(0)}% of total` : 'Enter advance'}</p>
                        </div>
                        <div className="bg-violet-50 rounded-lg p-2 border border-violet-200">
                          <Label className="text-[10px] font-semibold text-violet-800 mb-1 block">Per Installment (auto)</Label>
                          <div className="h-8 px-3 flex items-center bg-white rounded-lg border border-violet-200">
                            <span className="text-sm font-bold text-violet-700">{formatCurrency(installmentForm.installmentAmount)}</span>
                            <span className="text-[9px] text-slate-400 ml-auto">auto</span>
                          </div>
                          <p className="text-[9px] text-violet-700 mt-0.5">= (Total − Advance) ÷ {installmentForm.numberOfInstallments}</p>
                        </div>
                      </div>
                      <Select value={installmentForm.frequency} onValueChange={(v) => setInstallmentForm({ ...installmentForm, frequency: v })}>
                        <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="DAILY">Daily</SelectItem>
                          <SelectItem value="WEEKLY">Weekly</SelectItem>
                          <SelectItem value="BIWEEKLY">Bi-Weekly</SelectItem>
                          <SelectItem value="MONTHLY">Monthly (recommended)</SelectItem>
                        </SelectContent>
                      </Select>
                      <div className="bg-gradient-to-br from-violet-500 to-purple-700 rounded-lg p-2.5 text-white space-y-1">
                <div className="grid grid-cols-2 gap-1.5 sm:gap-2 text-[11px]">
                          <div className="bg-white/10 rounded-lg p-1.5"><p className="opacity-80">Total Contract</p><p className="text-sm font-bold">{formatCurrency(installmentTotal)}</p></div>
                          <div className="bg-white/10 rounded-lg p-1.5"><p className="opacity-80">Advance</p><p className="text-sm font-bold text-emerald-200">{formatCurrency(installmentForm.advancePayment)}</p></div>
                          <div className="bg-white/10 rounded-lg p-1.5"><p className="opacity-80">Remaining</p><p className="text-sm font-bold text-amber-200">{formatCurrency(Math.max(0, installmentTotal - installmentForm.advancePayment))}</p></div>
                          <div className="bg-white/20 rounded-lg p-1.5 ring-1 ring-white/30"><p className="opacity-90">Per Installment</p><p className="text-sm font-bold">{formatCurrency(installmentForm.installmentAmount)}</p></div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Step navigation footer */}
          <div className="border-t border-slate-200 bg-white px-3 sm:px-4 py-3 flex items-center justify-between gap-2 shrink-0 sticky bottom-0">
            <Button variant="outline" className="min-w-20" onClick={() => {
              if (checkoutStep === 'payment') setCheckoutStep('imei')
              else if (checkoutStep === 'imei') setCheckoutStep('customer')
              else setCheckoutOpen(false)
            }}>
              {checkoutStep === 'customer' ? 'Cancel' : '← Back'}
            </Button>
            {checkoutStep === 'customer' && (
              <Button
                onClick={() => setCheckoutStep(cartMobilesWithoutImei.length > 0 ? 'imei' : 'payment')}
                disabled={!cartCustomerId}
                className="flex-1 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
              >
                {cartMobilesWithoutImei.length > 0 ? `Next: IMEI (${cartMobilesWithoutImei.length})` : 'Next: Payment →'}
              </Button>
            )}
            {checkoutStep === 'imei' && (
              <Button
                onClick={() => setCheckoutStep('payment')}
                disabled={cartMobilesWithoutImei.length > 0}
                className="flex-1 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
              >
                {cartMobilesWithoutImei.length > 0 ? `${cartMobilesWithoutImei.length} IMEI needed` : 'Next: Payment →'}
              </Button>
            )}
            {checkoutStep === 'payment' && (
              <Button
                onClick={handleCheckout}
                disabled={processing}
                className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/25"
              >
                {processing ? 'Processing...' : `Complete Sale (${formatCurrency(cartSaleType === 'INSTALLMENT' ? installmentTotal : total)})`}
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Mobile sticky bottom checkout bar */}
      {mobileTab === 'products' && cart.length > 0 && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-lg">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-slate-500 uppercase">Total ({cart.length})</p>
              <p className="font-bold text-emerald-700">{formatCurrency(cartSaleType === 'INSTALLMENT' ? installmentTotal : total)}</p>
            </div>
            <Button size="sm" className="bg-gradient-to-r from-violet-600 to-purple-700 rounded-xl" onClick={() => setMobileTab('cart')}>
              View Cart
            </Button>
            <Button size="sm" className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl" onClick={() => { setCheckoutStep("customer"); setCheckoutOpen(true) }}>
              <CheckCircle2 className="w-4 h-4 mr-1" /> Pay
            </Button>
          </div>
        </div>
      )}

      {/* Keyboard shortcuts help dialog */}
      <Dialog open={showShortcuts} onOpenChange={setShowShortcuts}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Keyboard className="w-5 h-5 text-violet-600" /> Keyboard Shortcuts
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <ShortcutRow keys="F9" description="Open checkout dialog" />
            <ShortcutRow keys="Ctrl + Enter" description="Open checkout (alt)" />
            <ShortcutRow keys="F2" description="Focus search bar" />
            <ShortcutRow keys="Ctrl + K" description="Focus search (alt)" />
            <ShortcutRow keys="F1" description="Show this help" />
            <ShortcutRow keys="Esc" description="Close dialogs" />
            <ShortcutRow keys="Enter" description="Save IMEI (when editing IMEI)" />
          </div>
          <DialogFooter>
            <Button onClick={() => setShowShortcuts(false)}>Got it</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ShortcutRow({ keys, description }: { keys: string; description: string }) {
  return (
    <div className="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-lg">
      <span className="text-sm text-slate-700">{description}</span>
      <kbd className="px-2 py-1 text-xs font-mono font-semibold bg-white border border-slate-200 rounded shadow-sm">{keys}</kbd>
    </div>
  )
}

function SalesHistory({ sales, onBack, onView }: { sales: any[]; onBack: () => void; onView: (s: any) => void }) {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'CASH' | 'INSTALLMENT'>('ALL')

  const filtered = sales.filter((s) => {
    if (typeFilter !== 'ALL' && s.saleType !== typeFilter) return false
    if (search) {
      const q = search.toLowerCase()
      return s.invoiceNumber?.toLowerCase().includes(q) ||
        s.customerName?.toLowerCase().includes(q) ||
        s.customerPhone?.toLowerCase().includes(q)
    }
    return true
  })

  return (
    <div className="pos-history space-y-3">
      <div className="flex items-center gap-3 flex-wrap">
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to POS
        </Button>
        <h1 className="text-lg font-bold text-slate-900">Sales History</h1>
        <span className="text-xs text-slate-500 sm:ml-auto">{filtered.length} sales</span>
      </div>

      {/* Filter row */}
      <div className="section-card p-2.5 sm:p-3 flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by invoice, customer, phone..." className="pl-9 h-9" />
        </div>
        <div className="flex max-w-full items-center gap-1.5 overflow-x-auto">
          {(['ALL', 'CASH', 'INSTALLMENT'] as const).map((t) => (
            <button key={t} onClick={() => setTypeFilter(t)}
              className={`shrink-0 px-2.5 py-1.5 rounded-full text-xs font-semibold transition ${
                typeFilter === t ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}>
              {t === 'ALL' ? 'All' : t === 'CASH' ? 'Cash' : 'Installment'}
            </button>
          ))}
        </div>
      </div>

      {/* Sales list — rich card view */}
      <div className="space-y-2">
        {filtered.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <Receipt className="w-12 h-12 text-slate-200 mx-auto mb-2" />
            <p className="text-sm text-slate-500">No sales found</p>
            <p className="text-[11px] text-slate-400 mt-1">Try a different search or filter</p>
          </div>
        )}
        {filtered.map((s: any) => {
          const isInstallment = s.saleType === 'INSTALLMENT'
          const items = s.items || []
          return (
            <motion.button
              key={s.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => onView(s)}
              className="w-full bg-white rounded-2xl border border-slate-200 hover:shadow-md hover:border-violet-300 transition text-left overflow-hidden"
            >
              <div className={`h-1 ${isInstallment ? 'bg-gradient-to-r from-violet-500 to-purple-600' : 'bg-gradient-to-r from-emerald-500 to-teal-600'}`} />
              <div className="p-3">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 shadow-sm ${
                      isInstallment ? 'bg-gradient-to-br from-violet-500 to-purple-600' : 'bg-gradient-to-br from-emerald-500 to-teal-600'
                    }`}>
                      <Receipt className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 truncate">{s.invoiceNumber}</p>
                      <p className="text-xs text-slate-500">{new Date(s.date).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                    </div>
                  </div>
                  <Badge className={`text-[9px] shrink-0 ${isInstallment ? 'bg-violet-100 text-violet-700 hover:bg-violet-100' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100'}`}>
                    {s.saleType}
                  </Badge>
                </div>

                {/* Customer info */}
                <div className="bg-slate-50 rounded-lg p-2 space-y-1 mb-2">
                  <div className="flex items-center gap-2 text-xs">
                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-medium text-slate-900 truncate">{s.customerName}</span>
                    {s.customerPhone && <span className="text-slate-500 truncate">• {s.customerPhone}</span>}
                  </div>
                  {s.customerCnic && (
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <BadgeCheck className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="font-mono">{s.customerCnic}</span>
                    </div>
                  )}
                </div>

                {/* Items preview with IMEI */}
                {items.length > 0 && (
                  <div className="space-y-1 mb-2">
                    {items.slice(0, 3).map((it: any, i: number) => (
                      <div key={i} className="flex items-center gap-2 text-[11px]">
                        {it.imei ? <Smartphone className="w-3 h-3 text-violet-600 shrink-0" /> : <Package className="w-3 h-3 text-cyan-600 shrink-0" />}
                        <span className="text-slate-700 truncate flex-1">{it.itemName}</span>
                        {it.imei && <span className="font-mono text-[9px] text-slate-400">IMEI: …{it.imei.slice(-6)}</span>}
                        <span className="font-medium text-slate-900">{formatCurrency((it.unitPrice || 0) * (it.quantity || 1))}</span>
                      </div>
                    ))}
                    {items.length > 3 && <p className="text-[10px] text-slate-400">+{items.length - 3} more items</p>}
                  </div>
                )}

                {/* Footer totals */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="text-slate-500">Total: <span className="font-bold text-slate-900">{formatCurrency(s.totalAmount)}</span></span>
                    <span className="text-emerald-600">Paid: {formatCurrency(s.paidAmount)}</span>
                    {s.remainingAmount > 0 && <span className="text-rose-600">Bal: {formatCurrency(s.remainingAmount)}</span>}
                  </div>
                  <Button variant="outline" size="sm" className="h-7 text-xs">
                    <Eye className="w-3 h-3 mr-1" /> View Details
                  </Button>
                </div>
              </div>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

function FilterChip({ active, onClick, label, icon: Icon, count }: { active: boolean; onClick: () => void; label: string; icon?: any; count: number }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium transition-all ${
        active
          ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-sm'
          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
      }`}
    >
      {Icon && <Icon className="w-3 h-3" />}
      {label}
      <span className={`text-[10px] px-1 rounded-full ${active ? 'bg-white/20' : 'bg-slate-100'}`}>{count}</span>
    </button>
  )
}

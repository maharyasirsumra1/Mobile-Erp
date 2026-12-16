import { create } from 'zustand'

export interface CartItem {
  mobileId?: string
  productId?: string
  imei?: string
  name: string
  brand?: string
  model?: string
  quantity: number
  unitPrice: number
  discount: number
  costPrice: number
  isImeiTracked: boolean
}

export interface AppView {
  module: string
  sub?: string
  params?: Record<string, unknown>
}

interface AppState {
  // Navigation (client-side, single-page)
  view: AppView
  setView: (v: AppView) => void

  // POS Cart
  cart: CartItem[]
  cartCustomerId?: string
  cartCustomerName: string
  cartCustomerPhone: string
  cartCustomerCnic: string
  cartCustomerAddress: string
  cartDiscount: number
  cartTax: number
  cartServiceCharges: number
  cartDeliveryCharges: number
  cartOtherCharges: number
  cartSaleType: 'CASH' | 'INSTALLMENT'
  cartPaymentMethod: string
  cartAccountType: string

  addToCart: (item: CartItem) => void
  removeFromCart: (index: number) => void
  updateCartItem: (index: number, updates: Partial<CartItem>) => void
  clearCart: () => void
  setCartCustomer: (id: string, name: string, phone: string, cnic?: string, address?: string) => void
  setCartTotals: (updates: Partial<Pick<AppState, 'cartDiscount' | 'cartTax' | 'cartServiceCharges' | 'cartDeliveryCharges' | 'cartOtherCharges' | 'cartSaleType' | 'cartPaymentMethod' | 'cartAccountType'>>) => void

  // Global search
  searchOpen: boolean
  setSearchOpen: (v: boolean) => void

  // Sidebar collapse
  sidebarCollapsed: boolean
  toggleSidebar: () => void
}

export const useAppStore = create<AppState>((set) => ({
  view: { module: 'pos' },
  setView: (v) => set({ view: v }),

  cart: [],
  cartCustomerName: 'Walk-in Customer',
  cartCustomerPhone: '',
  cartCustomerCnic: '',
  cartCustomerAddress: '',
  cartDiscount: 0,
  cartTax: 0,
  cartServiceCharges: 0,
  cartDeliveryCharges: 0,
  cartOtherCharges: 0,
  cartSaleType: 'CASH',
  cartPaymentMethod: 'CASH',
  cartAccountType: 'CASH',

  addToCart: (item) =>
    set((state) => {
      if (item.isImeiTracked) {
        // Avoid duplicate IMEI in cart
        const exists = state.cart.some((c) => c.imei === item.imei)
        if (exists) return state
        return { cart: [...state.cart, item] }
      }
      // Accessory - aggregate quantity if exists
      const idx = state.cart.findIndex((c) => c.productId === item.productId)
      if (idx >= 0) {
        const next = [...state.cart]
        next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity }
        return { cart: next }
      }
      return { cart: [...state.cart, item] }
    }),
  removeFromCart: (index) =>
    set((state) => ({ cart: state.cart.filter((_, i) => i !== index) })),
  updateCartItem: (index, updates) =>
    set((state) => {
      const next = [...state.cart]
      next[index] = { ...next[index], ...updates }
      return { cart: next }
    }),
  clearCart: () =>
    set({
      cart: [],
      cartCustomerId: undefined,
      cartCustomerName: 'Walk-in Customer',
      cartCustomerPhone: '',
      cartCustomerCnic: '',
      cartCustomerAddress: '',
      cartDiscount: 0,
      cartTax: 0,
      cartServiceCharges: 0,
      cartDeliveryCharges: 0,
      cartOtherCharges: 0,
      cartSaleType: 'CASH',
      cartPaymentMethod: 'CASH',
      cartAccountType: 'CASH',
    }),
  setCartCustomer: (id, name, phone, cnic = '', address = '') =>
    set({ cartCustomerId: id, cartCustomerName: name, cartCustomerPhone: phone, cartCustomerCnic: cnic, cartCustomerAddress: address }),
  setCartTotals: (updates) => set(updates),

  searchOpen: false,
  setSearchOpen: (v) => set({ searchOpen: v }),

  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
}))

// Mobile Shop ERP - Role-based access control
// Defines which modules each role can access

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'SALESPERSON' | 'ACCOUNTANT' | 'CASHIER'

export interface RoleConfig {
  label: string
  description: string
  modules: string[] // allowed module IDs
  canGiveDiscount: boolean
  canEditPrice: boolean // can change unit price in POS cart
  canDeleteRecords: boolean
  canEditSettings: boolean
  canManageUsers: boolean
  canBackup: boolean
  canApplyTax: boolean
  canAddExtraCharges: boolean // service charges, delivery, other
  canCreateInstallment: boolean
  canViewCost: boolean // can see cost price / profit
}

export const ROLE_CONFIG: Record<UserRole, RoleConfig> = {
  SUPER_ADMIN: {
    label: 'Super Admin',
    description: 'Full system access',
    modules: ['dashboard', 'pos', 'mobiles', 'products', 'purchases', 'suppliers', 'customers', 'installments', 'cash-bank', 'expenses', 'reports', 'history', 'notifications', 'audit-logs', 'employees', 'backup', 'settings'],
    canGiveDiscount: true,
    canEditPrice: true,
    canDeleteRecords: true,
    canEditSettings: true,
    canManageUsers: true,
    canBackup: true,
    canApplyTax: true,
    canAddExtraCharges: true,
    canCreateInstallment: true,
    canViewCost: true,
  },
  ADMIN: {
    label: 'Admin',
    description: 'Almost everything except critical settings',
    modules: ['dashboard', 'pos', 'mobiles', 'products', 'purchases', 'suppliers', 'customers', 'installments', 'cash-bank', 'expenses', 'reports', 'history', 'notifications', 'audit-logs', 'employees', 'backup', 'settings'],
    canGiveDiscount: true,
    canEditPrice: true,
    canDeleteRecords: true,
    canEditSettings: true,
    canManageUsers: true,
    canBackup: true,
    canApplyTax: true,
    canAddExtraCharges: true,
    canCreateInstallment: true,
    canViewCost: true,
  },
  MANAGER: {
    label: 'Manager',
    description: 'Sales, stock, customers, reports',
    modules: ['dashboard', 'pos', 'mobiles', 'products', 'suppliers', 'customers', 'installments', 'cash-bank', 'expenses', 'reports', 'history', 'notifications'],
    canGiveDiscount: true,
    canEditPrice: true,
    canDeleteRecords: false,
    canEditSettings: false,
    canManageUsers: false,
    canBackup: false,
    canApplyTax: true,
    canAddExtraCharges: true,
    canCreateInstallment: true,
    canViewCost: true,
  },
  SALESPERSON: {
    label: 'Salesperson',
    description: 'POS and customers',
    modules: ['dashboard', 'pos', 'customers', 'mobiles'],
    canGiveDiscount: false,
    canEditPrice: false,
    canDeleteRecords: false,
    canEditSettings: false,
    canManageUsers: false,
    canBackup: false,
    canApplyTax: false,
    canAddExtraCharges: false,
    canCreateInstallment: false,
    canViewCost: false,
  },
  ACCOUNTANT: {
    label: 'Accountant',
    description: 'Payments, expenses, reports',
    modules: ['dashboard', 'installments', 'cash-bank', 'expenses', 'reports', 'history', 'customers', 'suppliers'],
    canGiveDiscount: false,
    canEditPrice: false,
    canDeleteRecords: false,
    canEditSettings: false,
    canManageUsers: false,
    canBackup: true,
    canApplyTax: false,
    canAddExtraCharges: false,
    canCreateInstallment: false,
    canViewCost: true,
  },
  CASHIER: {
    label: 'Cashier',
    description: 'POS and payment collection only',
    modules: ['pos'],
    canGiveDiscount: false,
    canEditPrice: false,
    canDeleteRecords: false,
    canEditSettings: false,
    canManageUsers: false,
    canBackup: false,
    canApplyTax: false,
    canAddExtraCharges: false,
    canCreateInstallment: false,
    canViewCost: false,
  },
}

export function getAccessibleModules(role: string): string[] {
  return ROLE_CONFIG[role as UserRole]?.modules || ['pos']
}

export function canAccessModule(role: string, module: string): boolean {
  return getAccessibleModules(role).includes(module)
}

export function getDefaultModule(role: string): string {
  const modules = getAccessibleModules(role)
  // Everyone starts at POS (main sales screen)
  return modules.includes('pos') ? 'pos' : modules[0]
}

export function getRolePermissions(role: string): RoleConfig {
  return ROLE_CONFIG[role as UserRole] || ROLE_CONFIG.CASHIER
}

export function hasPermission(role: string, permission: keyof RoleConfig): boolean {
  const config = ROLE_CONFIG[role as UserRole]
  if (!config) return false
  return Boolean(config[permission])
}

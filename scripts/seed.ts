import { db } from '../src/lib/db'
import bcrypt from 'bcryptjs'

async function main() {
  console.log('Initializing Mobile Shop ERP...')

  // Admin
  const adminHash = await bcrypt.hash('admin123', 10)
  await db.user.upsert({
    where: { email: 'admin@shop.com' },
    update: { password: adminHash, active: true },
    create: {
      email: 'admin@shop.com',
      password: adminHash,
      name: 'Admin',
      role: 'SUPER_ADMIN',
      active: true,
    },
  })

  // Cashier
  const cashierHash = await bcrypt.hash('cashier123', 10)
  await db.user.upsert({
    where: { email: 'cashier@shop.com' },
    update: { password: cashierHash, active: true },
    create: {
      email: 'cashier@shop.com',
      password: cashierHash,
      name: 'Cashier',
      role: 'CASHIER',
      active: true,
    },
  })

  // Business profile
  await db.businessProfile.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      shopName: 'My Shop',
      ownerName: '',
      address: '',
      phone: '',
      whatsapp: '',
      email: '',
      currency: 'PKR',
      currencySymbol: 'Rs.',
      taxRate: 0,
      lateFeeType: 'NONE',
      lateFeeValue: 0,
      lateFeeGraceDays: 0,
      lowStockLimit: 5,
      defaultPaymentMethod: 'CASH',
      receiptFooter: '',
    },
  })

  // Cash account
  await db.cashAccount.upsert({
    where: { name: 'Cash' },
    update: {},
    create: {
      name: 'Cash',
      accountType: 'CASH',
      openingBalance: 0,
      currentBalance: 0,
    },
  })

  console.log('')
  console.log('✅ Setup complete.')
  console.log('')
  console.log('   Admin:   admin@shop.com   / admin123')
  console.log('   Cashier: cashier@shop.com / cashier123')
  console.log('')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())

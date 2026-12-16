import { db } from '../src/lib/db'
import bcrypt from 'bcryptjs'

async function main() {
  console.log('Seeding clean data...')

  // Business profile
  await db.businessProfile.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      shopName: 'Mobile World',
      ownerName: 'Shop Owner',
      address: 'Main Bazaar, Karachi, Pakistan',
      phone: '0300-1234567',
      whatsapp: '0300-1234567',
      email: 'info@mobileworld.com',
      currency: 'PKR',
      currencySymbol: 'Rs.',
      lateFeeType: 'FIXED',
      lateFeeValue: 500,
      lateFeeGraceDays: 3,
      lowStockLimit: 5,
      defaultPaymentMethod: 'CASH',
      receiptFooter: 'Thank you for shopping with us!',
    },
  })

  // Admin user
  const hashedPassword = await bcrypt.hash('admin123', 10)
  await db.user.upsert({
    where: { email: 'admin@mobileshop.com' },
    update: {},
    create: {
      email: 'admin@mobileshop.com',
      password: hashedPassword,
      name: 'Administrator',
      role: 'SUPER_ADMIN',
    },
  })

  // Cashier user
  const cashierPassword = await bcrypt.hash('cashier123', 10)
  await db.user.upsert({
    where: { email: 'cashier@mobileshop.com' },
    update: {},
    create: {
      email: 'cashier@mobileshop.com',
      password: cashierPassword,
      name: 'Faisal Cashier',
      role: 'CASHIER',
    },
  })

  // Cash accounts
  const cash = await db.cashAccount.create({
    data: { name: 'Cash', accountType: 'CASH', openingBalance: 50000, currentBalance: 50000 },
  })
  await db.cashAccount.create({
    data: { name: 'Bank - HBL', accountType: 'BANK', openingBalance: 200000, currentBalance: 200000 },
  })

  // Categories
  const smartphoneCat = await db.category.create({ data: { name: 'Smartphones' } })
  const accessoryCat = await db.category.create({ data: { name: 'Accessories' } })
  await db.category.create({ data: { name: 'Smart Watches' } })
  await db.category.create({ data: { name: 'Audio' } })
  await db.category.create({ data: { name: 'Chargers' } })

  // Expense categories
  const expCats = ['Rent', 'Electricity', 'Internet', 'Salary', 'Delivery', 'Marketing', 'Miscellaneous']
  for (const name of expCats) {
    await db.expenseCategory.create({ data: { name } })
  }

  // Suppliers
  const supplier1 = await db.supplier.create({
    data: { name: 'Ahmed Traders', companyName: 'Ahmed Mobile Traders', phone: '021-111222333', address: 'Gulshan, Karachi' },
  })
  const supplier2 = await db.supplier.create({
    data: { name: 'Tech Importers', companyName: 'Tech Importers LLC', phone: '021-444555666', address: 'Saddar, Karachi' },
  })

  // Customers
  await db.customer.create({
    data: { name: 'Ali Khan', phone: '0300-9876543', address: 'Gulshan, Karachi', customerType: 'INSTALLMENT' },
  })
  await db.customer.create({
    data: { name: 'Bilal Ahmed', phone: '0311-1112223', address: 'Nazimabad, Karachi', customerType: 'REGULAR' },
  })

  // Employees
  await db.employee.create({
    data: { name: 'Imran Saleem', phone: '0345-1234567', jobRole: 'Salesman', salary: 35000, commissionRate: 1.5, status: 'ACTIVE' },
  })
  await db.employee.create({
    data: { name: 'Faisal Raza', phone: '0345-7654321', jobRole: 'Cashier', salary: 30000, commissionRate: 0.5, status: 'ACTIVE' },
  })

  // Product catalog (NO stock - stock comes from purchases)
  const phones = [
    { name: 'Samsung Galaxy A15', brand: 'Samsung', model: 'Galaxy A15', variant: '4GB/128GB', ram: '4GB', storage: '128GB' },
    { name: 'Samsung Galaxy S24', brand: 'Samsung', model: 'Galaxy S24', variant: '8GB/256GB', ram: '8GB', storage: '256GB' },
    { name: 'Apple iPhone 13', brand: 'Apple', model: 'iPhone 13', variant: '4GB/128GB', ram: '4GB', storage: '128GB' },
    { name: 'Vivo Y28', brand: 'Vivo', model: 'Y28', variant: '6GB/128GB', ram: '6GB', storage: '128GB' },
    { name: 'Oppo A17', brand: 'Oppo', model: 'A17', variant: '4GB/64GB', ram: '4GB', storage: '64GB' },
    { name: 'Infinix Hot 30', brand: 'Infinix', model: 'Hot 30', variant: '8GB/128GB', ram: '8GB', storage: '128GB' },
    { name: 'Tecno Spark 10', brand: 'Tecno', model: 'Spark 10', variant: '4GB/64GB', ram: '4GB', storage: '64GB' },
    { name: 'Itel Vision 5', brand: 'Itel', model: 'Vision 5', variant: '2GB/32GB', ram: '2GB', storage: '32GB' },
  ]

  for (const p of phones) {
    await db.product.create({
      data: {
        ...p,
        productType: 'MOBILE',
        categoryId: smartphoneCat.id,
        purchasePrice: 0,
        retailPrice: 0,
        quantity: 0, // No stock - comes from purchases
        minStock: 2,
      },
    })
  }

  const accessories = [
    { name: 'USB Type-C Cable', brand: 'Anker', retailPrice: 800, purchasePrice: 500 },
    { name: 'Fast Charger 33W', brand: 'Samsung', retailPrice: 2500, purchasePrice: 1800 },
    { name: 'Wireless Earbuds', brand: 'Audionic', retailPrice: 3500, purchasePrice: 2200 },
    { name: 'Power Bank 10000mAh', brand: 'Xiaomi', retailPrice: 3200, purchasePrice: 2200 },
    { name: 'Phone Cover Universal', brand: 'Generic', retailPrice: 400, purchasePrice: 150 },
    { name: 'Screen Protector', brand: 'Generic', retailPrice: 300, purchasePrice: 100 },
    { name: 'Memory Card 32GB', brand: 'SanDisk', retailPrice: 900, purchasePrice: 600 },
  ]

  for (const a of accessories) {
    await db.product.create({
      data: {
        ...a,
        productType: 'ACCESSORY',
        categoryId: accessoryCat.id,
        quantity: 0, // No stock
        minStock: 5,
        landedCost: a.purchasePrice,
      },
    })
  }

  console.log('Clean seed completed!')
  console.log('Login: admin@mobileshop.com / admin123')
  console.log('Cashier: cashier@mobileshop.com / cashier123')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await db.$disconnect() })

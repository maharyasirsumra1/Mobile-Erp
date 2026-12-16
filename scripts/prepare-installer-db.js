/**
 * Creates the database template that is bundled with the desktop installer.
 *
 * The template deliberately has no business records.  It retains only the
 * minimal configuration required to let a new owner sign in and set up their
 * shop.  The installed application copies this file to the user's data folder
 * on its first run, so existing installations are never modified.
 */
const bcrypt = require('bcryptjs')
const path = require('path')
const { PrismaClient } = require('@prisma/client')

// Prisma resolves SQLite URLs relative to the generated client. Use a
// normalized absolute URL so the script behaves the same from npm, CI, and a
// Windows command prompt.
const TEMPLATE_DATABASE_URL = `file:${path.resolve(__dirname, '..', 'prisma', 'db', 'custom.db').replace(/\\/g, '/')}`
const db = new PrismaClient({
  datasources: { db: { url: TEMPLATE_DATABASE_URL } },
})

async function prepareInstallerDatabase() {
  // Delete dependent records before the records they reference. Keeping this
  // explicit makes the intended "empty installation" data set easy to audit.
  await db.$transaction([
    db.imeiHistory.deleteMany(),
    db.warranty.deleteMany(),
    db.returnItem.deleteMany(),
    db.return.deleteMany(),
    db.installmentPayment.deleteMany(),
    db.installmentSchedule.deleteMany(),
    db.customerPayment.deleteMany(),
    db.installmentContract.deleteMany(),
    db.saleItem.deleteMany(),
    db.sale.deleteMany(),
    db.purchaseItem.deleteMany(),
    db.supplierPayment.deleteMany(),
    db.purchase.deleteMany(),
    db.customerTransaction.deleteMany(),
    db.supplierTransaction.deleteMany(),
    db.cashTransaction.deleteMany(),
    db.stockMovement.deleteMany(),
    db.mobileInventory.deleteMany(),
    db.expense.deleteMany(),
    db.employeeAttendance.deleteMany(),
    db.notification.deleteMany(),
    db.auditLog.deleteMany(),
    db.backup.deleteMany(),
    db.product.deleteMany(),
    db.category.deleteMany(),
    db.expenseCategory.deleteMany(),
    db.supplier.deleteMany(),
    db.customer.deleteMany(),
    db.employee.deleteMany(),
    db.cashAccount.deleteMany(),
    db.tax.deleteMany(),
    db.additionalCharge.deleteMany(),
    db.setting.deleteMany(),
    db.user.deleteMany(),
    db.businessProfile.deleteMany(),
  ])

  const password = await bcrypt.hash('admin123', 10)

  await db.$transaction([
    db.businessProfile.create({
      data: {
        id: 'default',
        shopName: 'My Mobile Shop',
        currency: 'PKR',
        currencySymbol: 'Rs.',
        lowStockLimit: 5,
        defaultPaymentMethod: 'CASH',
        invoicePrefixSale: 'SALE-',
        invoicePrefixPurchase: 'PUR-',
        invoicePrefixInstallment: 'INS-',
        invoicePrefixReceipt: 'REC-',
        invoicePrefixReturn: 'RET-',
      },
    }),
    db.user.create({
      data: {
        email: 'admin@mobileshop.com',
        password,
        name: 'Administrator',
        role: 'SUPER_ADMIN',
      },
    }),
  ])

  console.log('Installer database prepared: 1 administrator, 0 business records.')
}

prepareInstallerDatabase()
  .catch((error) => {
    console.error('Unable to prepare installer database:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await db.$disconnect()
  })

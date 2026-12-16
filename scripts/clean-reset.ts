/**
 * Clean Reset Script — removes ALL transactional data from the database.
 *
 * KEEPS (system data):
 *   - User accounts (User)
 *   - Business profile (BusinessProfile)
 *   - Settings (Setting)
 *   - Categories (Category)
 *   - Expense categories (ExpenseCategory)
 *   - Suppliers (Supplier) — base suppliers
 *   - Employees (Employee) — base employees
 *   - Cash accounts (CashAccount) — but RESETS their balances to opening balance
 *   - Taxes (Tax) — tax configurations
 *   - Additional charges (AdditionalCharge) — charge configurations
 *
 * DELETES (transactional data):
 *   - All products (Product)
 *   - All mobiles (MobileInventory)
 *   - All IMEI history
 *   - All sales (Sale, SaleItem)
 *   - All purchases (Purchase, PurchaseItem)
 *   - All installments (InstallmentContract, InstallmentSchedule, InstallmentPayment)
 *   - All expenses (Expense)
 *   - All returns (Return, ReturnItem)
 *   - All stock movements
 *   - All customers (Customer)
 *   - All customer transactions / payments
 *   - All supplier transactions / payments
 *   - All cash transactions (CashTransaction)
 *   - All notifications
 *   - All audit logs
 *   - All warranties
 *   - All employee attendance
 */

import { db } from '../src/lib/db'

async function cleanReset() {
  console.log('='.repeat(60))
  console.log('MOBILE SHOP ERP — Clean Reset')
  console.log('='.repeat(60))
  console.log()
  console.log('This will DELETE all transactional data but KEEP:')
  console.log('  • User accounts')
  console.log('  • Business profile & settings')
  console.log('  • Categories (product & expense)')
  console.log('  • Suppliers')
  console.log('  • Employees')
  console.log('  • Cash accounts (balances reset to opening)')
  console.log('  • Tax & charge configurations')
  console.log()

  const counts: Record<string, number> = {}

  // Delete in dependency order (child first, parent last)
  // Using individual deleteMany calls so we can capture counts

  counts.imeiHistory = (await db.imeiHistory.deleteMany({})).count
  counts.saleItem = (await db.saleItem.deleteMany({})).count
  counts.installmentSchedule = (await db.installmentSchedule.deleteMany({})).count
  counts.installmentPayment = (await db.installmentPayment.deleteMany({})).count
  counts.installmentContract = (await db.installmentContract.deleteMany({})).count
  counts.customerPayment = (await db.customerPayment.deleteMany({})).count
  counts.customerTransaction = (await db.customerTransaction.deleteMany({})).count
  counts.sale = (await db.sale.deleteMany({})).count
  counts.purchaseItem = (await db.purchaseItem.deleteMany({})).count
  counts.supplierPayment = (await db.supplierPayment.deleteMany({})).count
  counts.supplierTransaction = (await db.supplierTransaction.deleteMany({})).count
  counts.purchase = (await db.purchase.deleteMany({})).count
  counts.expense = (await db.expense.deleteMany({})).count
  counts.returnItem = (await db.returnItem.deleteMany({})).count
  counts['return'] = (await db.return.deleteMany({})).count
  counts.stockMovement = (await db.stockMovement.deleteMany({})).count
  counts.cashTransaction = (await db.cashTransaction.deleteMany({})).count
  counts.mobileInventory = (await db.mobileInventory.deleteMany({})).count
  counts.product = (await db.product.deleteMany({})).count
  counts.warranty = (await db.warranty.deleteMany({})).count
  counts.customer = (await db.customer.deleteMany({})).count
  counts.notification = (await db.notification.deleteMany({})).count
  counts.auditLog = (await db.auditLog.deleteMany({})).count
  counts.employeeAttendance = (await db.employeeAttendance.deleteMany({})).count

  // Reset cash account balances to their opening balance (after transactional deletes)
  const cashAccounts = await db.cashAccount.findMany()
  for (const acc of cashAccounts) {
    await db.cashAccount.update({
      where: { id: acc.id },
      data: { currentBalance: acc.openingBalance },
    })
  }

  // Print summary
  console.log('Reset complete! Records deleted:')
  console.log()
  let totalDeleted = 0
  for (const [key, count] of Object.entries(counts)) {
    if (count > 0) {
      console.log(`  ${key.padEnd(25)} ${count} deleted`)
      totalDeleted += count
    }
  }
  console.log()
  console.log(`Total records deleted: ${totalDeleted}`)
  console.log(`Cash accounts reset: ${cashAccounts.length} (balances restored to opening)`)
  console.log()
  console.log('System data preserved:')
  console.log('  • Users')
  console.log('  • Business profile & settings')
  console.log('  • Categories')
  console.log('  • Suppliers')
  console.log('  • Employees')
  console.log('  • Cash accounts (with original opening balances)')
  console.log('  • Tax & charge configurations')
  console.log()
  console.log('Database is now clean and ready for fresh testing.')
  console.log('='.repeat(60))
}

cleanReset()
  .catch((error) => {
    console.error('Reset failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })

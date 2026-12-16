/**
 * Reset Admin & Cashier passwords
 * Run: npx tsx scripts/reset-passwords.ts
 */
import { db } from '../src/lib/db'
import bcrypt from 'bcryptjs'

async function main() {
  const adminHash = await bcrypt.hash('admin123', 10)
  const cashierHash = await bcrypt.hash('cashier123', 10)

  // Upsert admin — works for both admin@shop.com and admin@mobileshop.com
  const adminEmail = 'admin@shop.com'
  const existing = await db.user.findUnique({ where: { email: adminEmail } })

  if (existing) {
    await db.user.update({
      where: { email: adminEmail },
      data: { password: adminHash, active: true },
    })
    console.log(`✅ Admin password reset: ${adminEmail} / admin123`)
  } else {
    await db.user.create({
      data: {
        email: adminEmail,
        password: adminHash,
        name: 'Admin',
        role: 'SUPER_ADMIN',
        active: true,
      },
    })
    console.log(`✅ Admin created: ${adminEmail} / admin123`)
  }

  // Upsert cashier
  const cashierEmail = 'cashier@shop.com'
  const existingCashier = await db.user.findUnique({ where: { email: cashierEmail } })

  if (existingCashier) {
    await db.user.update({
      where: { email: cashierEmail },
      data: { password: cashierHash, active: true },
    })
    console.log(`✅ Cashier password reset: ${cashierEmail} / cashier123`)
  } else {
    await db.user.create({
      data: {
        email: cashierEmail,
        password: cashierHash,
        name: 'Cashier',
        role: 'CASHIER',
        active: true,
      },
    })
    console.log(`✅ Cashier created: ${cashierEmail} / cashier123`)
  }

  // Print all users
  const users = await db.user.findMany({ select: { email: true, name: true, role: true, active: true } })
  console.log('\n📋 All users in database:')
  users.forEach(u => console.log(`   ${u.email} | ${u.role} | active: ${u.active}`))
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())

import { db } from '../src/lib/db'
import bcrypt from 'bcryptjs'

async function main() {
  const cashierPassword = await bcrypt.hash('cashier123', 10)
  const cashier = await db.user.upsert({
    where: { email: 'cashier@mobileshop.com' },
    update: { password: cashierPassword, name: 'Faisal Cashier', role: 'CASHIER' },
    create: {
      email: 'cashier@mobileshop.com',
      password: cashierPassword,
      name: 'Faisal Cashier',
      role: 'CASHIER',
    },
  })
  console.log('Cashier user ready:', cashier.email, '/', 'cashier123')
}

main().catch(console.error).finally(() => db.$disconnect())

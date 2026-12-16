import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateFields, validateImeiList } from '@/lib/validation'
import { startOfMonthPKT } from '@/lib/datetime'

export async function GET() {
  const employees = await db.employee.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      attendance: { orderBy: { date: 'desc' }, take: 30 },
      sales: {
        where: { status: { in: ['COMPLETED', 'PARTIAL_RETURN'] } },
        select: {
          id: true,
          totalAmount: true,
          date: true,
          invoiceNumber: true,
          saleType: true,
          customerName: true,
        },
        orderBy: { date: 'desc' },
        take: 10,
      },
    },
  })

  const monthStart = startOfMonthPKT()
  const allSales = await db.sale.findMany({
    where: { status: { in: ['COMPLETED', 'PARTIAL_RETURN'] } },
    select: { employeeId: true, totalAmount: true, date: true },
  })
  const employeesWithStats = employees.map((e) => {
    const mine = allSales.filter((x: any) => x.employeeId === e.id)
    const totalSalesAmount = mine.reduce((a: number, x: any) => a + x.totalAmount, 0)
    const month = mine.filter((x: any) => new Date(x.date) >= monthStart)
    return {
      ...e,
      totalSalesAmount,
      totalSalesCount: mine.length,
      commissionEarned: totalSalesAmount * (e.commissionRate / 100),
      monthSalesAmount: month.reduce((a: number, x: any) => a + x.totalAmount, 0),
      monthSalesCount: month.length,
    }
  })

  return NextResponse.json({ employees: employeesWithStats })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const invalid = validateFields(body, { phone: ['phone'], cnic: ['cnic'] })
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 })
  const employee = await db.employee.create({
    data: {
      name: body.name,
      phone: body.phone,
      cnic: body.cnic,
      address: body.address,
      jobRole: body.jobRole,
      joiningDate: body.joiningDate ? new Date(body.joiningDate) : new Date(),
      salary: Number(body.salary) || 0,
      commissionRate: Number(body.commissionRate) || 0,
    },
  })
  return NextResponse.json({ employee })
}

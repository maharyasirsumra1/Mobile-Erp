import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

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

  // Compute sales stats per employee
  const employeesWithStats = await Promise.all(
    employees.map(async (e) => {
      const salesAgg = await db.sale.aggregate({
        where: { employeeId: e.id, status: { in: ['COMPLETED', 'PARTIAL_RETURN'] } },
        _sum: { totalAmount: true },
        _count: true,
      })
      const totalSalesAmount = salesAgg._sum.totalAmount || 0
      const totalSalesCount = salesAgg._count
      const commission = totalSalesAmount * (e.commissionRate / 100)

      // This month's sales
      const monthStart = new Date()
      monthStart.setDate(1)
      monthStart.setHours(0, 0, 0, 0)
      const monthAgg = await db.sale.aggregate({
        where: { employeeId: e.id, status: { in: ['COMPLETED', 'PARTIAL_RETURN'] }, date: { gte: monthStart } },
        _sum: { totalAmount: true },
        _count: true,
      })

      return {
        ...e,
        totalSalesAmount,
        totalSalesCount,
        commissionEarned: commission,
        monthSalesAmount: monthAgg._sum.totalAmount || 0,
        monthSalesCount: monthAgg._count,
      }
    })
  )

  return NextResponse.json({ employees: employeesWithStats })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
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

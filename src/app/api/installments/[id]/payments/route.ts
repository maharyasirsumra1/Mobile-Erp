import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateInvoiceNumber } from '@/lib/helpers'

// POST /api/installments/[id]/payments
// Body: { amount, lateFee, scheduleId, paymentMethod, accountType, notes, collectedById }
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const { amount, lateFee = 0, scheduleId, paymentMethod = 'CASH', accountType = 'CASH', notes, collectedById } = body

  const contract = await db.installmentContract.findUnique({
    where: { id },
    include: { customer: true, schedule: { orderBy: { installmentNumber: 'asc' } } },
  })
  if (!contract) return NextResponse.json({ error: 'Contract not found' }, { status: 404 })

  const payAmount = Number(amount)
  const payLateFee = Number(lateFee)
  const totalPaid = payAmount + payLateFee

  if (payAmount <= 0) {
    return NextResponse.json({ error: 'Amount must be greater than 0' }, { status: 400 })
  }

  const lastReceipt = await db.installmentPayment.findFirst({ orderBy: { receiptNumber: 'desc' } })
  const profile = await db.businessProfile.findUnique({ where: { id: 'default' } })
  const receiptNumber = generateInvoiceNumber(profile?.invoicePrefixReceipt || 'REC-', lastReceipt?.receiptNumber || null)

  const result = await db.$transaction(async (tx) => {
    // Allocate payment to schedules (oldest unpaid first)
    let remainingAmount = payAmount
    const updatedSchedules: { scheduleId: string; paidNow: number; status: string }[] = []

    // If scheduleId provided, try to pay that one first
    if (scheduleId) {
      const sched = await tx.installmentSchedule.findUnique({ where: { id: scheduleId } })
      if (sched && sched.contractId === id && sched.status !== 'PAID' && sched.status !== 'CANCELLED') {
        const due = sched.amount - sched.paidAmount
        const applied = Math.min(remainingAmount, due)
        const newPaid = sched.paidAmount + applied
        const newStatus = newPaid >= sched.amount ? 'PAID' : 'PARTIALLY_PAID'
        await tx.installmentSchedule.update({
          where: { id: scheduleId },
          data: { paidAmount: newPaid, status: newStatus, paidDate: newStatus === 'PAID' ? new Date() : sched.paidDate },
        })
        updatedSchedules.push({ scheduleId, paidNow: applied, status: newStatus })
        remainingAmount -= applied
      }
    }

    // Apply remaining amount to oldest unpaid schedules
    if (remainingAmount > 0) {
      const unpaidSchedules = await tx.installmentSchedule.findMany({
        where: { contractId: id, status: { in: ['UPCOMING', 'DUE_TODAY', 'DUE_SOON', 'OVERDUE', 'PARTIALLY_PAID'] } },
        orderBy: { dueDate: 'asc' },
      })
      for (const sched of unpaidSchedules) {
        if (remainingAmount <= 0) break
        const due = sched.amount - sched.paidAmount
        if (due <= 0) continue
        const applied = Math.min(remainingAmount, due)
        const newPaid = sched.paidAmount + applied
        const newStatus = newPaid >= sched.amount ? 'PAID' : 'PARTIALLY_PAID'
        await tx.installmentSchedule.update({
          where: { id: sched.id },
          data: { paidAmount: newPaid, status: newStatus, paidDate: newStatus === 'PAID' ? new Date() : sched.paidDate },
        })
        updatedSchedules.push({ scheduleId: sched.id, paidNow: applied, status: newStatus })
        remainingAmount -= applied
      }
    }

    // Create payment record
    const payment = await tx.installmentPayment.create({
      data: {
        receiptNumber,
        contractId: id,
        scheduleId: scheduleId || null,
        customerId: contract.customerId,
        amount: payAmount,
        lateFee: payLateFee,
        totalPaid,
        paymentMethod,
        accountType,
        collectedById: collectedById || null,
        notes,
        date: new Date(),
      },
    })

    // Recalculate contract remaining from actual schedule paid amounts (prevents rounding drift)
    const allSchedules = await tx.installmentSchedule.findMany({
      where: { contractId: id },
      select: { paidAmount: true },
    })
    const totalPaidFromSchedules = allSchedules.reduce((sum, s) => sum + s.paidAmount, 0)
    const newRemaining = Math.max(0, contract.totalAmount - contract.advancePayment - totalPaidFromSchedules)
    const isCompleted = newRemaining <= 0.01
    await tx.installmentContract.update({
      where: { id },
      data: {
        remainingAmount: newRemaining,
        status: isCompleted ? 'COMPLETED' : 'ACTIVE',
        completionDate: isCompleted ? new Date() : null,
      },
    })

    // Update mobile status if contract completed
    if (isCompleted && contract.mobileId) {
      const mobile = await tx.mobileInventory.findUnique({ where: { id: contract.mobileId } })
      if (mobile && mobile.status === 'INSTALLMENT') {
        await tx.mobileInventory.update({
          where: { id: contract.mobileId },
          data: { status: 'SOLD' },
        })
        await tx.imeiHistory.create({
          data: {
            mobileId: contract.mobileId,
            eventType: 'COMPLETED',
            description: `Installment contract ${contract.contractNumber} completed`,
            reference: receiptNumber,
          },
        })
      }
    }

    // Customer transaction — compute actual running balance
    const customerRecord = await tx.customer.findUnique({ where: { id: contract.customerId }, select: { openingBalance: true } })
    const priorCustTxns = await tx.customerTransaction.aggregate({
      where: { customerId: contract.customerId },
      _sum: { amount: true },
    })
    const existingCustBalance = (customerRecord?.openingBalance || 0) + (priorCustTxns._sum.amount || 0)

    await tx.customerTransaction.create({
      data: {
        customerId: contract.customerId,
        type: 'PAYMENT',
        amount: -totalPaid,
        balanceAfter: existingCustBalance - totalPaid,
        reference: receiptNumber,
        description: `Installment payment - ${contract.contractNumber}`,
      },
    })

    // Customer payment record
    await tx.customerPayment.create({
      data: {
        customerId: contract.customerId,
        installmentContractId: id,
        amount: totalPaid,
        paymentMethod,
        accountType,
        reference: receiptNumber,
        date: new Date(),
      },
    })

    // Update cash account
    const cashAccount = await tx.cashAccount.findFirst({ where: { accountType } })
    if (cashAccount) {
      const newBalance = cashAccount.currentBalance + totalPaid
      await tx.cashAccount.update({
        where: { id: cashAccount.id },
        data: { currentBalance: newBalance },
      })
      await tx.cashTransaction.create({
        data: {
          accountId: cashAccount.id,
          type: 'CREDIT',
          amount: totalPaid,
          category: 'INSTALLMENT',
          reference: receiptNumber,
          description: `Installment payment - ${contract.customer.name} - ${contract.contractNumber}`,
          balanceAfter: newBalance,
        },
      })
    }

    // IMEI history
    if (contract.mobileId) {
      await tx.imeiHistory.create({
        data: {
          mobileId: contract.mobileId,
          eventType: 'PAYMENT_RECEIVED',
          description: `Installment payment received - Receipt ${receiptNumber}`,
          amount: totalPaid,
          reference: receiptNumber,
        },
      })
    }

    await tx.notification.create({
      data: {
        type: 'PAYMENT_RECEIVED',
        title: 'Installment payment received',
        message: `Payment ${receiptNumber} of ${totalPaid.toFixed(2)} received for ${contract.contractNumber}.`,
        priority: 'INFO',
        referenceId: id,
        referenceType: 'INSTALLMENT',
      },
    })

    return { payment, updatedSchedules, isCompleted, newRemaining }
  })

  return NextResponse.json(result)
}

import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateFields, validateImeiList, digitsOnly } from '@/lib/validation'
import { generateInvoiceNumber } from '@/lib/helpers'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const saleType = searchParams.get('saleType')
  const status = searchParams.get('status')
  const limit = Number(searchParams.get('limit')) || 50

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { invoiceNumber: { contains: search } },
      { customerName: { contains: search } },
      { customerPhone: { contains: search } },
    ]
  }
  if (saleType) where.saleType = saleType
  if (status) where.status = status

  const sales = await db.sale.findMany({
    where,
    orderBy: { date: 'desc' },
    take: limit,
    include: {
      customer: true,
      items: { include: { mobiles: true } },
      installments: true,
      cashier: true,
      employee: true,
    },
  })

  return NextResponse.json({ sales })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const invalidCustomer = validateFields(body, { phone: ['customerPhone'], cnic: ['customerCnic'] },
    body.saleType === 'INSTALLMENT' ? ['customerPhone', 'customerCnic'] : [])
  if (invalidCustomer) return NextResponse.json({ error: invalidCustomer }, { status: 400 })
  const invalidImei = validateImeiList((body.items || []).filter((it: any) => it.isImeiTracked).map((it: any) => it.imei))
  if (invalidImei) return NextResponse.json({ error: invalidImei }, { status: 400 })
  for (const it of body.items || []) if (it.imei) it.imei = digitsOnly(it.imei)
  const {
    customerId,
    customerName,
    customerPhone,
    customerCnic,
    customerAddress,
    employeeId,
    items, // [{mobileId, productId, itemName, imei, quantity, unitPrice, discount, tax, costPrice, isImeiTracked}]
    discount = 0,
    tax = 0,
    serviceCharges = 0,
    deliveryCharges = 0,
    otherCharges = 0,
    saleType, // CASH or INSTALLMENT
    paymentMethod = 'CASH',
    accountType = 'CASH',
    paidAmount = 0,
    notes,
    cashierId,
    // Installment fields
    installmentData, // {advancePayment, installmentAmount, frequency, numberOfInstallments, startDate, processingFee, documentationFee, deliveryFee, otherCharges, lateFeeType, lateFeeValue}
  } = body

  // Validate items
  if (!items || items.length === 0) {
    return NextResponse.json({ error: 'No items in cart' }, { status: 400 })
  }

  // Check IMEI mobiles are available
  for (const it of items) {
    if (it.isImeiTracked && it.mobileId) {
      const m = await db.mobileInventory.findUnique({ where: { id: it.mobileId } })
      if (!m || m.status !== 'AVAILABLE') {
        return NextResponse.json({ error: `Mobile ${it.imei} is not available (status: ${m?.status || 'not found'})` }, { status: 400 })
      }
    }
  }

  // Calculate totals
  const subtotal = items.reduce((sum: number, it: any) => sum + it.unitPrice * it.quantity, 0)
  const itemsDiscount = items.reduce((sum: number, it: any) => sum + (it.discount || 0), 0)
  const itemsTax = items.reduce((sum: number, it: any) => sum + (it.tax || 0), 0)
  const totalAmount = subtotal - discount - itemsDiscount + tax + itemsTax + serviceCharges + deliveryCharges + otherCharges

  // Generate invoice number
  const lastSale = await db.sale.findFirst({ orderBy: { invoiceNumber: 'desc' } })
  const profile = await db.businessProfile.findUnique({ where: { id: 'default' } })
  const invoiceNumber = generateInvoiceNumber(profile?.invoicePrefixSale || 'SALE-', lastSale?.invoiceNumber || null)

  // Determine actual paid amount and remaining
  let actualPaid = Number(paidAmount)
  let remaining = 0

  if (saleType === 'INSTALLMENT' && installmentData) {
    actualPaid = Number(installmentData.advancePayment) || 0
    remaining = totalAmount - actualPaid
  } else {
    // Cash sale - default paid = total
    if (actualPaid === 0) actualPaid = totalAmount
    remaining = totalAmount - actualPaid
  }

  // Create the sale with items in a transaction
  const sale = await db.$transaction(async (tx) => {
    const newSale = await tx.sale.create({
      data: {
        invoiceNumber,
        customerId: customerId || null,
        customerName: customerName || 'Walk-in Customer',
        customerPhone: customerPhone || null,
        customerCnic: customerCnic || null,
        customerAddress: customerAddress || null,
        date: new Date(),
        saleType,
        subtotal,
        discount: Number(discount) + itemsDiscount,
        tax: tax + itemsTax,
        serviceCharges: Number(serviceCharges),
        deliveryCharges: Number(deliveryCharges),
        otherCharges: Number(otherCharges),
        totalAmount,
        paidAmount: actualPaid,
        remainingAmount: remaining,
        paymentMethod,
        accountType,
        cashierId: cashierId || null,
        employeeId: employeeId || null,
        notes,
        status: 'COMPLETED',
      },
    })

    // Create sale items + update mobile status
    for (const it of items) {
      const lineTotal = it.unitPrice * it.quantity - (it.discount || 0) + (it.tax || 0)
      const saleItem = await tx.saleItem.create({
        data: {
          saleId: newSale.id,
          productId: it.productId || null,
          itemName: it.itemName,
          imei: it.imei,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          discount: it.discount || 0,
          tax: it.tax || 0,
          total: lineTotal,
          costPrice: it.costPrice || 0,
          isImeiTracked: it.isImeiTracked || false,
        },
      })

      // A mobile selected from IMEI inventory already has a record. For a
      // catalog mobile sold with a newly-entered IMEI, create that record now
      // so its complete purchase/sale/installment history is retained.
      const existingImeiMobile = it.isImeiTracked && it.imei
        ? await tx.mobileInventory.findUnique({ where: { imei1: it.imei } })
        : null

      // Update mobile status
      if (it.isImeiTracked && (it.mobileId || existingImeiMobile)) {
        const status = saleType === 'INSTALLMENT' ? 'INSTALLMENT' : 'SOLD'
        await tx.mobileInventory.update({
          where: { id: it.mobileId || existingImeiMobile!.id },
          data: {
            status,
            saleId: newSale.id,
            saleItemId: saleItem.id,
            customerId: customerId || null,
            saleDate: new Date(),
            sellingPrice: it.unitPrice,
          },
        })
        await tx.imeiHistory.create({
          data: {
            mobileId: it.mobileId || existingImeiMobile!.id,
            eventType: saleType === 'INSTALLMENT' ? 'INSTALLMENT_CREATED' : 'SOLD',
            description: `Sold to ${customerName || 'customer'} - Invoice ${invoiceNumber}`,
            amount: it.unitPrice,
            reference: invoiceNumber,
          },
        })
      } else if (it.isImeiTracked && it.imei) {
        const product = it.productId
          ? await tx.product.findUnique({ where: { id: it.productId } })
          : null
        const mobile = await tx.mobileInventory.create({
          data: {
            productId: it.productId || null,
            brand: it.brand || product?.brand || product?.name || 'Mobile',
            model: it.model || product?.model || product?.name || 'Device',
            variant: it.variant || product?.variant || null,
            ram: it.ram || product?.ram || null,
            storage: it.storage || product?.storage || null,
            color: it.color || product?.color || null,
            imei1: it.imei,
            purchasePrice: Number(it.costPrice) || product?.purchasePrice || 0,
            landedCost: Number(it.costPrice) || product?.landedCost || product?.purchasePrice || 0,
            sellingPrice: Number(it.unitPrice) || product?.retailPrice || 0,
            minSellingPrice: product?.minPrice || 0,
            status: saleType === 'INSTALLMENT' ? 'INSTALLMENT' : 'SOLD',
            saleId: newSale.id,
            saleItemId: saleItem.id,
            customerId: customerId || null,
            saleDate: new Date(),
          },
        })
        // Keep the newly-created inventory id available to the installment
        // contract created below in the same transaction.
        it.mobileId = mobile.id
        await tx.imeiHistory.create({
          data: {
            mobileId: mobile.id,
            eventType: saleType === 'INSTALLMENT' ? 'INSTALLMENT_CREATED' : 'SOLD',
            description: `Sold to ${customerName || 'customer'} - Invoice ${invoiceNumber}`,
            amount: it.unitPrice,
            reference: invoiceNumber,
          },
        })
        if (it.productId) {
          await tx.product.update({
            where: { id: it.productId },
            data: { quantity: { decrement: it.quantity } },
          })
          await tx.stockMovement.create({
            data: {
              productId: it.productId,
              movementType: 'SALE',
              quantity: -it.quantity,
              reference: invoiceNumber,
            },
          })
        }
      } else if (it.productId) {
        // Decrement accessory stock
        await tx.product.update({
          where: { id: it.productId },
          data: { quantity: { decrement: it.quantity } },
        })
        await tx.stockMovement.create({
          data: {
            productId: it.productId,
            movementType: 'SALE',
            quantity: -it.quantity,
            reference: invoiceNumber,
          },
        })
      }
    }

    // Create customer transaction — compute actual running balance
    if (customerId) {
      // Get the customer's current balance (opening + all prior transactions)
      const customer = await tx.customer.findUnique({ where: { id: customerId }, select: { openingBalance: true } })
      const priorTxns = await tx.customerTransaction.aggregate({
        where: { customerId },
        _sum: { amount: true },
      })
      const existingBalance = (customer?.openingBalance || 0) + (priorTxns._sum.amount || 0)
      const balanceAfterSale = existingBalance + totalAmount

      await tx.customerTransaction.create({
        data: {
          customerId,
          type: 'SALE',
          amount: totalAmount,
          balanceAfter: balanceAfterSale,
          reference: invoiceNumber,
          description: `Sale ${invoiceNumber}`,
        },
      })
      // If payment received
      if (actualPaid > 0) {
        await tx.customerPayment.create({
          data: {
            customerId,
            saleId: newSale.id,
            amount: actualPaid,
            paymentMethod,
            accountType,
            reference: invoiceNumber,
            date: new Date(),
          },
        })
        const balanceAfterPayment = balanceAfterSale - actualPaid
        await tx.customerTransaction.create({
          data: {
            customerId,
            type: 'PAYMENT',
            amount: -actualPaid,
            balanceAfter: balanceAfterPayment,
            reference: invoiceNumber,
            description: `Payment received for ${invoiceNumber}`,
          },
        })
      }
    }

    // Update cash account
    if (actualPaid > 0) {
      const cashAccount = await tx.cashAccount.findFirst({ where: { accountType } })
      if (cashAccount) {
        const newBalance = cashAccount.currentBalance + actualPaid
        await tx.cashAccount.update({
          where: { id: cashAccount.id },
          data: { currentBalance: newBalance },
        })
        await tx.cashTransaction.create({
          data: {
            accountId: cashAccount.id,
            type: 'CREDIT',
            amount: actualPaid,
            category: 'SALE',
            reference: invoiceNumber,
            description: `Sale payment - ${customerName}`,
            balanceAfter: newBalance,
          },
        })
      }
    }

    // Create installment contract if needed
    if (saleType === 'INSTALLMENT' && installmentData) {
      const lastContract = await tx.installmentContract.findFirst({ orderBy: { contractNumber: 'desc' } })
      const contractNumber = generateInvoiceNumber(profile?.invoicePrefixInstallment || 'INS-', lastContract?.contractNumber || null)

      const totalContractAmount = totalAmount + (Number(installmentData.processingFee) || 0) + (Number(installmentData.documentationFee) || 0) + (Number(installmentData.deliveryFee) || 0) + (Number(installmentData.otherCharges) || 0)
      const remainingAmount = totalContractAmount - actualPaid

      const startDate = new Date(installmentData.startDate)
      const numberOfInstallments = Number(installmentData.numberOfInstallments)
      const frequency = installmentData.frequency || 'MONTHLY'

      const endDate = new Date(startDate)
      if (frequency === 'DAILY') endDate.setDate(endDate.getDate() + numberOfInstallments)
      else if (frequency === 'WEEKLY') endDate.setDate(endDate.getDate() + numberOfInstallments * 7)
      else if (frequency === 'BIWEEKLY') endDate.setDate(endDate.getDate() + numberOfInstallments * 14)
      else if (frequency === 'MONTHLY') endDate.setMonth(endDate.getMonth() + numberOfInstallments)
      else if (frequency === 'CUSTOM') endDate.setDate(endDate.getDate() + numberOfInstallments * (Number(installmentData.customDays) || 30))

      const firstMobileItem = items.find((it: any) => it.isImeiTracked)

      const contract = await tx.installmentContract.create({
        data: {
          contractNumber,
          customerId,
          saleId: newSale.id,
          mobileId: firstMobileItem?.mobileId,
          imei: firstMobileItem?.imei,
          mobileName: firstMobileItem?.itemName || items[0].itemName,
          totalAmount: totalContractAmount,
          advancePayment: actualPaid,
          remainingAmount,
          installmentAmount: Number(installmentData.installmentAmount),
          frequency,
          customDays: Number(installmentData.customDays) || null,
          numberOfInstallments,
          startDate,
          dueDay: installmentData.dueDay ? Number(installmentData.dueDay) : null,
          endDate,
          status: 'ACTIVE',
          lateFeeType: installmentData.lateFeeType || 'FIXED',
          lateFeeValue: Number(installmentData.lateFeeValue) || 0,
          processingFee: Number(installmentData.processingFee) || 0,
          documentationFee: Number(installmentData.documentationFee) || 0,
          deliveryFee: Number(installmentData.deliveryFee) || 0,
          otherCharges: Number(installmentData.otherCharges) || 0,
          notes: installmentData.notes,
        },
      })

      // Generate schedule — round amounts to 2 decimal places to prevent float drift
      const scheduleData: any[] = []
      const scheduleAmount = Math.round((remainingAmount / numberOfInstallments) * 100) / 100
      // Adjust last installment to absorb rounding difference so total matches exactly
      const lastInstallmentAdjustment = Math.round((remainingAmount - (scheduleAmount * numberOfInstallments)) * 100) / 100
      for (let i = 1; i <= numberOfInstallments; i++) {
        const dueDate = new Date(startDate)
        if (frequency === 'DAILY') dueDate.setDate(dueDate.getDate() + i)
        else if (frequency === 'WEEKLY') dueDate.setDate(dueDate.getDate() + i * 7)
        else if (frequency === 'BIWEEKLY') dueDate.setDate(dueDate.getDate() + i * 14)
        else if (frequency === 'MONTHLY') dueDate.setMonth(dueDate.getMonth() + i)
        else if (frequency === 'CUSTOM') dueDate.setDate(dueDate.getDate() + i * (Number(installmentData.customDays) || 30))

        const isLast = i === numberOfInstallments
        const amount = isLast ? Math.round((scheduleAmount + lastInstallmentAdjustment) * 100) / 100 : scheduleAmount

        scheduleData.push({
          contractId: contract.id,
          installmentNumber: i,
          dueDate,
          amount,
          paidAmount: 0,
          lateFee: 0,
          totalDue: amount,
          status: 'UPCOMING',
        })
      }
      await tx.installmentSchedule.createMany({ data: scheduleData })

      // Update mobile to point to contract
      if (firstMobileItem?.mobileId) {
        await tx.imeiHistory.create({
          data: {
            mobileId: firstMobileItem.mobileId,
            eventType: 'INSTALLMENT_CREATED',
            description: `Installment contract ${contractNumber} - ${numberOfInstallments} ${frequency.toLowerCase()} installments of ${scheduleAmount.toFixed(2)}`,
            amount: remainingAmount,
            reference: contractNumber,
          },
        })
      }
    }

    await tx.notification.create({
      data: {
        type: 'SALE_CREATED',
        title: 'Sale completed',
        message: `Sale ${invoiceNumber} completed for ${Number(totalAmount).toFixed(2)}.`,
        priority: 'INFO',
        referenceId: newSale.id,
        referenceType: 'SALE',
      },
    })

    return newSale
  })

  return NextResponse.json({ sale, invoiceNumber })
}

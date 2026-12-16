import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

const DEFAULT_CATEGORIES = [
  { name: 'Rent', icon: '🏠' },
  { name: 'Electricity', icon: '⚡' },
  { name: 'Internet', icon: '🌐' },
  { name: 'Salary', icon: '👥' },
  { name: 'Delivery', icon: '🚚' },
  { name: 'Marketing', icon: '📢' },
  { name: 'Repair', icon: '🔧' },
  { name: 'Transport', icon: '🚗' },
  { name: 'Food', icon: '🍽️' },
  { name: 'Miscellaneous', icon: '📦' },
  { name: 'Utilities', icon: '💡' },
  { name: 'Tax', icon: '📋' },
  { name: 'Supplies', icon: '🛒' },
]

export async function GET() {
  // Always ensure categories exist
  let categories = await db.expenseCategory.findMany({ orderBy: { name: 'asc' } })

  if (categories.length === 0) {
    // Create them one by one to avoid any batch issue
    for (const cat of DEFAULT_CATEGORIES) {
      try {
        await db.expenseCategory.create({ data: { name: cat.name } })
      } catch {
        // Already exists — skip
      }
    }
    categories = await db.expenseCategory.findMany({ orderBy: { name: 'asc' } })
  }

  return NextResponse.json({ categories })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  if (!body.name?.trim()) {
    return NextResponse.json({ error: 'Name required' }, { status: 400 })
  }
  try {
    const category = await db.expenseCategory.create({ data: { name: body.name.trim() } })
    return NextResponse.json({ category })
  } catch {
    return NextResponse.json({ error: 'Category already exists' }, { status: 400 })
  }
}

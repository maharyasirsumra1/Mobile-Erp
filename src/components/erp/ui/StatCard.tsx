'use client'

import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react'
import { motion } from 'framer-motion'
import { formatCurrency } from '@/lib/helpers'

interface StatCardProps {
  title: string
  value: number | string
  subtitle?: string
  icon: LucideIcon
  color?: 'emerald' | 'blue' | 'amber' | 'rose' | 'purple' | 'cyan' | 'slate' | 'violet' | 'orange' | 'green' | 'red' | 'indigo' | 'yellow'
  trend?: number
  isCurrency?: boolean
  symbol?: string
  onClick?: () => void
}

const colorMap: Record<string, { gradient: string; soft: string; text: string; bar: string; glow: string }> = {
  emerald: { gradient: 'from-emerald-500 to-teal-600', soft: 'bg-emerald-50', text: 'text-emerald-700', bar: 'bg-emerald-500', glow: 'shadow-emerald-500/15' },
  blue: { gradient: 'from-blue-500 to-cyan-600', soft: 'bg-blue-50', text: 'text-blue-700', bar: 'bg-blue-500', glow: 'shadow-blue-500/15' },
  amber: { gradient: 'from-amber-500 to-orange-600', soft: 'bg-amber-50', text: 'text-amber-700', bar: 'bg-amber-500', glow: 'shadow-amber-500/15' },
  rose: { gradient: 'from-rose-500 to-pink-600', soft: 'bg-rose-50', text: 'text-rose-700', bar: 'bg-rose-500', glow: 'shadow-rose-500/15' },
  purple: { gradient: 'from-purple-500 to-fuchsia-600', soft: 'bg-purple-50', text: 'text-purple-700', bar: 'bg-purple-500', glow: 'shadow-purple-500/15' },
  cyan: { gradient: 'from-cyan-500 to-blue-600', soft: 'bg-cyan-50', text: 'text-cyan-700', bar: 'bg-cyan-500', glow: 'shadow-cyan-500/15' },
  slate: { gradient: 'from-slate-500 to-slate-700', soft: 'bg-slate-100', text: 'text-slate-700', bar: 'bg-slate-500', glow: 'shadow-slate-500/15' },
  violet: { gradient: 'from-violet-500 to-purple-600', soft: 'bg-violet-50', text: 'text-violet-700', bar: 'bg-violet-500', glow: 'shadow-violet-500/15' },
  orange: { gradient: 'from-orange-500 to-amber-600', soft: 'bg-orange-50', text: 'text-orange-700', bar: 'bg-orange-500', glow: 'shadow-orange-500/15' },
  green: { gradient: 'from-green-500 to-emerald-600', soft: 'bg-green-50', text: 'text-green-700', bar: 'bg-green-500', glow: 'shadow-green-500/15' },
  red: { gradient: 'from-red-500 to-rose-600', soft: 'bg-red-50', text: 'text-red-700', bar: 'bg-red-500', glow: 'shadow-red-500/15' },
  indigo: { gradient: 'from-indigo-500 to-violet-600', soft: 'bg-indigo-50', text: 'text-indigo-700', bar: 'bg-indigo-500', glow: 'shadow-indigo-500/15' },
  yellow: { gradient: 'from-yellow-500 to-amber-600', soft: 'bg-yellow-50', text: 'text-yellow-700', bar: 'bg-yellow-500', glow: 'shadow-yellow-500/15' },
}

export default function StatCard({ title, value, subtitle, icon: Icon, color = 'emerald', trend, isCurrency, symbol = 'Rs.', onClick }: StatCardProps) {
  const c = colorMap[color] || colorMap.emerald
  const displayValue = isCurrency ? formatCurrency(typeof value === 'number' ? value : 0, symbol) : value

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={onClick ? { y: -2, scale: 1.01 } : { y: -1 }}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      className={`relative bg-white rounded-xl border border-slate-200 p-3.5 transition-all overflow-hidden group ${onClick ? 'cursor-pointer' : ''} hover:border-slate-300 hover:shadow-lg hover:shadow-slate-200/60`}
    >
      {/* Gradient accent bar at top */}
      <div className={`absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r ${c.gradient} opacity-80`} />

      {/* Subtle hover background glow */}
      <div className={`absolute -top-4 -right-4 w-20 h-20 rounded-full bg-gradient-to-br ${c.gradient} opacity-0 group-hover:opacity-5 blur-xl transition-opacity duration-300`} />

      <div className="relative flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.06em] truncate">{title}</p>
          <p className="text-lg font-bold text-slate-900 mt-1.5 truncate leading-tight tabular-nums">
            {displayValue}
          </p>
          {subtitle && <p className="text-[10px] text-slate-400 mt-0.5 truncate">{subtitle}</p>}
          {trend !== undefined && (
            <div className={`flex items-center gap-0.5 mt-1.5 text-[10px] font-semibold ${trend >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              <span>{Math.abs(trend).toFixed(0)}%</span>
            </div>
          )}
        </div>
        <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${c.gradient} flex items-center justify-center shrink-0 shadow-md ${c.glow} group-hover:shadow-lg transition-shadow duration-200`}>
          <Icon className="w-4 h-4 text-white" strokeWidth={2.2} />
        </div>
      </div>
    </motion.div>
  )
}

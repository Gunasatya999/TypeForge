import React from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import type { WpmTrendPoint } from '../../types/stats'

export interface WpmHistoryChartProps {
  data: WpmTrendPoint[]
}

interface TooltipPayloadItem {
  value: number
  dataKey: string
  payload: WpmTrendPoint
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string | number
}

const CustomWpmTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const point = payload[0].payload
    return (
      <div className="bg-[#111622] border border-[#232f46] p-3 rounded-lg shadow-2xl text-xs font-mono space-y-1">
        <p className="text-slate-400 border-b border-[#1c273a] pb-1">
          Test #{label} ({point.date})
        </p>
        <div className="flex items-center justify-between gap-4">
          <span className="text-amber-400 font-semibold">Net WPM:</span>
          <span className="text-white font-bold">{point.wpm}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sky-400">Raw WPM:</span>
          <span className="text-white">{point.rawWpm}</span>
        </div>
      </div>
    )
  }
  return null
}

export const WpmHistoryChart: React.FC<WpmHistoryChartProps> = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-slate-500 font-mono">
        No WPM history records available yet
      </div>
    )
  }

  return (
    <div className="w-full h-56 sm:h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="statsWpmGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="statsRawGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="#1c2538" vertical={false} />

          <XAxis
            dataKey="testNumber"
            stroke="#64748b"
            tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'monospace' }}
            tickFormatter={(val) => `#${val}`}
            axisLine={{ stroke: '#222d42' }}
            tickLine={false}
          />

          <YAxis
            stroke="#64748b"
            tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'monospace' }}
            axisLine={{ stroke: '#222d42' }}
            tickLine={false}
            allowDecimals={false}
          />

          <Tooltip content={<CustomWpmTooltip />} />

          {/* Raw WPM Curve */}
          <Area
            type="monotone"
            dataKey="rawWpm"
            stroke="#38bdf8"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#statsRawGradient)"
            name="Raw WPM"
          />

          {/* Net WPM Curve */}
          <Area
            type="monotone"
            dataKey="wpm"
            stroke="#f59e0b"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#statsWpmGradient)"
            name="Net WPM"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

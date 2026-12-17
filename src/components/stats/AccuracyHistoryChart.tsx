import React from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts'
import type { AccuracyTrendPoint } from '../../types/stats'

export interface AccuracyHistoryChartProps {
  data: AccuracyTrendPoint[]
}

interface TooltipPayloadItem {
  value: number
  payload: AccuracyTrendPoint
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string | number
}

const CustomAccuracyTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const point = payload[0].payload
    return (
      <div className="bg-[#111622] border border-[#232f46] p-3 rounded-lg shadow-2xl text-xs font-mono space-y-1">
        <p className="text-slate-400 border-b border-[#1c273a] pb-1">
          Test #{label} ({point.date})
        </p>
        <div className="flex items-center justify-between gap-4">
          <span className="text-emerald-400 font-semibold">Accuracy:</span>
          <span className="text-white font-bold">{point.accuracy}%</span>
        </div>
      </div>
    )
  }
  return null
}

export const AccuracyHistoryChart: React.FC<AccuracyHistoryChartProps> = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-slate-500 font-mono">
        No accuracy records available yet
      </div>
    )
  }

  // Calculate minimum accuracy to calibrate Y-axis nicely
  const minAcc = Math.min(...data.map((d) => d.accuracy))
  const yDomainMin = Math.max(0, Math.floor(minAcc - 5))

  return (
    <div className="w-full h-56 sm:h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="accuracyGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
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
            domain={[yDomainMin, 100]}
            stroke="#64748b"
            tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'monospace' }}
            unit="%"
            axisLine={{ stroke: '#222d42' }}
            tickLine={false}
          />

          <Tooltip content={<CustomAccuracyTooltip />} />

          <ReferenceLine y={100} stroke="#1e293b" strokeDasharray="3 3" />

          <Area
            type="monotone"
            dataKey="accuracy"
            stroke="#10b981"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#accuracyGradient)"
            name="Accuracy"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

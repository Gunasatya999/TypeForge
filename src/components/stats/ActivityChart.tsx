import React from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import type { DailyActivityPoint } from '../../types/stats'
import { formatTime } from '../../utils'

export interface ActivityChartProps {
  data: DailyActivityPoint[]
}

interface TooltipPayloadItem {
  value: number
  payload: DailyActivityPoint
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string | number
}

const CustomActivityTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const point = payload[0].payload
    return (
      <div className="bg-[#111622] border border-[#232f46] p-3 rounded-lg shadow-2xl text-xs font-mono space-y-1">
        <p className="text-slate-400 border-b border-[#1c273a] pb-1">
          {point.dayLabel} ({point.date})
        </p>
        <div className="flex items-center justify-between gap-4">
          <span className="text-amber-400 font-semibold">Tests Completed:</span>
          <span className="text-white font-bold">{point.testCount}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sky-400">Practice Time:</span>
          <span className="text-white">{formatTime(point.durationSeconds)}</span>
        </div>
      </div>
    )
  }
  return null
}

export const ActivityChart: React.FC<ActivityChartProps> = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-slate-500 font-mono">
        No practice activity logged yet
      </div>
    )
  }

  return (
    <div className="w-full h-56 sm:h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1c2538" vertical={false} />

          <XAxis
            dataKey="dayLabel"
            stroke="#64748b"
            tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'monospace' }}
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

          <Tooltip content={<CustomActivityTooltip />} />

          <Bar
            dataKey="testCount"
            fill="#f59e0b"
            radius={[4, 4, 0, 0]}
            name="Tests"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

'use client'

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

export interface SeriesSpec {
  key: string
  label: string
  color: string
  dashed?: boolean
}

export type ChartDatum = Record<string, number | undefined> & { step: number }

interface LiveLineChartProps {
  title: string
  data: ChartDatum[]
  series: SeriesSpec[]
  variant?: 'line' | 'area'
  yDomain?: [number | 'auto', number | 'auto']
  yFormat?: (val: number) => string
  height?: number
}

function defaultFormat(v: number): string {
  if (!Number.isFinite(v)) return '—'
  if (Math.abs(v) < 1e-6) return '0'
  if (Math.abs(v) >= 10) return v.toFixed(1)
  return v.toFixed(2)
}

export default function LiveLineChart({
  title,
  data,
  series,
  variant = 'line',
  yDomain = ['auto', 'auto'],
  yFormat = defaultFormat,
  height = 220,
}: LiveLineChartProps) {
  const hasPoints = data.length > 0

  return (
    <div className="flex flex-col bg-white">
      <div className="mb-1.5 text-center text-[13px] font-medium text-neutral-800">
        {title}
      </div>

      <div style={{ height }} className="w-full relative">
        {!hasPoints ? (
          <div className="h-full w-full border-l border-b border-[#CCCCCC] flex items-center justify-center text-[12px] text-[#888888]">
            Click Train to run
          </div>
        ) : variant === 'area' ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 8, left: -12, bottom: 2 }}>
              <CartesianGrid stroke="#EEEEEE" strokeDasharray="2 2" />
              <XAxis
                dataKey="step"
                tick={{ fontSize: 10.5, fill: '#666666', fontFamily: 'var(--font-ibm-plex-mono), monospace' }}
                tickLine={{ stroke: '#CCCCCC' }}
                axisLine={{ stroke: '#999999' }}
                minTickGap={24}
              />
              <YAxis
                domain={yDomain}
                tickFormatter={yFormat}
                tick={{ fontSize: 10.5, fill: '#666666', fontFamily: 'var(--font-ibm-plex-mono), monospace' }}
                tickLine={{ stroke: '#CCCCCC' }}
                axisLine={{ stroke: '#999999' }}
                width={50}
              />
              <Tooltip
                contentStyle={{
                  background: '#FFFFFF',
                  border: '1px solid #D4D4D4',
                  borderRadius: '4px',
                  fontSize: '11.5px',
                  padding: '6px 8px',
                }}
                labelFormatter={(step) => `Step ${step}`}
                formatter={(val: number, name: string) => [yFormat(Number(val)), name]}
              />
              {series.map((s) => (
                <Area
                  key={s.key}
                  type="linear"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  fill={s.color}
                  fillOpacity={0.14}
                  strokeWidth={1.6}
                  strokeDasharray={s.dashed ? '4 3' : undefined}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 6, right: 8, left: -12, bottom: 2 }}>
              <CartesianGrid stroke="#EEEEEE" strokeDasharray="2 2" />
              <XAxis
                dataKey="step"
                tick={{ fontSize: 10.5, fill: '#666666', fontFamily: 'var(--font-ibm-plex-mono), monospace' }}
                tickLine={{ stroke: '#CCCCCC' }}
                axisLine={{ stroke: '#999999' }}
                minTickGap={24}
              />
              <YAxis
                domain={yDomain}
                tickFormatter={yFormat}
                tick={{ fontSize: 10.5, fill: '#666666', fontFamily: 'var(--font-ibm-plex-mono), monospace' }}
                tickLine={{ stroke: '#CCCCCC' }}
                axisLine={{ stroke: '#999999' }}
                width={50}
              />
              <Tooltip
                contentStyle={{
                  background: '#FFFFFF',
                  border: '1px solid #D4D4D4',
                  borderRadius: '4px',
                  fontSize: '11.5px',
                  padding: '6px 8px',
                }}
                labelFormatter={(step) => `Step ${step}`}
                formatter={(val: number, name: string) => [yFormat(Number(val)), name]}
              />
              {series.map((s) => (
                <Line
                  key={s.key}
                  type="linear"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={1.7}
                  strokeDasharray={s.dashed ? '4 3' : undefined}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Classic C3-style centered bottom legend */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1">
        {series.map((s) => (
          <div key={s.key} className="inline-flex items-center gap-1.5 text-[11px] text-[#555555]">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0"
              style={{ backgroundColor: s.color }}
              aria-hidden="true"
            />
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

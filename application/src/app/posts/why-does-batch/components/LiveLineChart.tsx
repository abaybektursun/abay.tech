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
  subtitle?: string
  data: ChartDatum[]
  series: SeriesSpec[]
  variant?: 'line' | 'area'
  yDomain?: [number | 'auto', number | 'auto']
  yFormat?: (val: number) => string
  emptyLabel?: string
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
  subtitle,
  data,
  series,
  variant = 'line',
  yDomain = ['auto', 'auto'],
  yFormat = defaultFormat,
  emptyLabel = 'Click Train to stream live measurements',
  height = 230,
}: LiveLineChartProps) {
  const hasPoints = data.length > 0

  return (
    <div className="rounded-xl bg-white p-4 ring-1 ring-black/[0.06] flex flex-col">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <div className="text-[13.5px] font-medium tracking-[-0.012em] text-[#0A0A09]">
          {title}
        </div>
        {subtitle && (
          <div className="font-mono text-[10.5px] uppercase tracking-[0.11em] text-[#7A7974]">
            {subtitle}
          </div>
        )}
      </div>

      <div style={{ height }} className="w-full relative">
        {!hasPoints ? (
          <div className="h-full w-full rounded-lg bg-[#FAFAF8] flex flex-col items-center justify-center gap-1.5 text-center px-4">
            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#8C8B85]">
              awaiting run
            </div>
            <div className="text-[12.5px] text-[#666560]">{emptyLabel}</div>
          </div>
        ) : variant === 'area' ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 10, left: -12, bottom: 2 }}>
              <CartesianGrid stroke="#EFEFEB" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="step"
                tick={{ fontSize: 10.5, fill: '#7A7974', fontFamily: 'var(--font-ibm-plex-mono), monospace' }}
                tickLine={false}
                axisLine={{ stroke: '#E5E5E0' }}
                minTickGap={24}
              />
              <YAxis
                domain={yDomain}
                tickFormatter={yFormat}
                tick={{ fontSize: 10.5, fill: '#7A7974', fontFamily: 'var(--font-ibm-plex-mono), monospace' }}
                tickLine={false}
                axisLine={false}
                width={52}
              />
              <Tooltip
                contentStyle={{
                  background: '#FFFFFF',
                  border: '1px solid rgba(10,10,9,0.08)',
                  borderRadius: '10px',
                  boxShadow: '0 8px 24px -8px rgba(10,10,9,0.12)',
                  fontSize: '12px',
                  padding: '8px 10px',
                }}
                labelFormatter={(step) => `Step ${step}`}
                formatter={(val: number, name: string) => [yFormat(Number(val)), name]}
              />
              {series.map((s) => (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  fill={s.color}
                  fillOpacity={0.1}
                  strokeWidth={1.9}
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
            <LineChart data={data} margin={{ top: 8, right: 10, left: -12, bottom: 2 }}>
              <CartesianGrid stroke="#EFEFEB" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="step"
                tick={{ fontSize: 10.5, fill: '#7A7974', fontFamily: 'var(--font-ibm-plex-mono), monospace' }}
                tickLine={false}
                axisLine={{ stroke: '#E5E5E0' }}
                minTickGap={24}
              />
              <YAxis
                domain={yDomain}
                tickFormatter={yFormat}
                tick={{ fontSize: 10.5, fill: '#7A7974', fontFamily: 'var(--font-ibm-plex-mono), monospace' }}
                tickLine={false}
                axisLine={false}
                width={52}
              />
              <Tooltip
                contentStyle={{
                  background: '#FFFFFF',
                  border: '1px solid rgba(10,10,9,0.08)',
                  borderRadius: '10px',
                  boxShadow: '0 8px 24px -8px rgba(10,10,9,0.12)',
                  fontSize: '12px',
                  padding: '8px 10px',
                }}
                labelFormatter={(step) => `Step ${step}`}
                formatter={(val: number, name: string) => [yFormat(Number(val)), name]}
              />
              {series.map((s) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2}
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

      {/* Compact editorial legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        {series.map((s) => (
          <div key={s.key} className="inline-flex items-center gap-1.5 text-[11.5px] text-[#575652]">
            <span
              className="inline-block h-[2.5px] w-3.5 rounded-full"
              style={{
                backgroundColor: s.dashed ? 'transparent' : s.color,
                borderTop: s.dashed ? `2px dashed ${s.color}` : undefined,
              }}
              aria-hidden="true"
            />
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

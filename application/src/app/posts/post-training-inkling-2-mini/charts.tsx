'use client'

import { useState, type PointerEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import lora from './data/ortho-lora.json'
import spot from './data/spot-prices.json'
import { Tab } from './tab'

const BLUE = '#1D4ED8'
const RUST = '#9A3412'
const RED = '#B91C1C'
const LIGHT_RED = '#D07C7C'
const GRAY = '#8E8D87'
const LIGHT_GRAY = '#D4D4D0'
const INK = '#0A0A09'
const MUTED = '#666560'
const GRID = '#E9E8E4'
const WASH = '#F7F7F5'

const pct = (share: number) => `${(share * 100).toFixed(2)}%`
const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))

function BarRow({
  label,
  share,
  value,
  color,
}: {
  label: string
  share: number
  value: string
  color: string
}) {
  const highlight = color === BLUE || color === RUST
  return (
    <div className="grid grid-cols-[8.5rem_1fr_3.75rem] items-center gap-x-3 text-[13px] leading-[1.75] sm:grid-cols-[10rem_1fr_4rem]">
      <span className={highlight ? 'text-neutral-950' : 'text-[#666560]'}>{label}</span>
      <div className="h-2.5 rounded-r-[2px]" style={{ backgroundColor: WASH }}>
        <div className="h-full rounded-r-[2px]" style={{ width: pct(share), backgroundColor: color }} />
      </div>
      <span className="text-right tabular-nums text-neutral-950">{value}</span>
    </div>
  )
}

function Swatch({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: color }} />
      {children}
    </span>
  )
}

/** The right side doubles as the readout for whatever is under the pointer. */
function ChartHeader({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-x-6 text-[13px] text-[#666560] md:flex-row">
      <span className="text-neutral-950">{title}</span>
      <span>{children}</span>
    </div>
  )
}

interface PlotPoint {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Positions inside the plot are percentages and text is in CSS pixels, so labels stay readable on
 * a phone. `onPoint` gets the pointer position in pixels. A tapped point stays until the next tap;
 * a finger that scrolls the page instead cancels it.
 */
function Plot({
  height,
  axisWidth,
  label,
  onPoint,
  children,
}: {
  height: number
  axisWidth: number
  label: string
  onPoint: (point: PlotPoint | null) => void
  children: ReactNode
}) {
  const point = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect()
    onPoint({ x: event.clientX - box.left, y: event.clientY - box.top, width: box.width, height: box.height })
  }
  return (
    <div className="pb-7" style={{ paddingLeft: axisWidth }}>
      <svg
        width="100%"
        height={height}
        role="img"
        aria-label={label}
        fill={MUTED}
        className="block touch-pan-y select-none overflow-visible text-[12px]"
        onPointerDown={point}
        onPointerMove={point}
        onPointerLeave={(event) => event.pointerType === 'mouse' && onPoint(null)}
        onPointerCancel={() => onPoint(null)}
      >
        {children}
      </svg>
    </div>
  )
}

function GridLine({ y, children }: { y: string; children: ReactNode }) {
  return (
    <>
      <line x1="0" x2="100%" y1={y} y2={y} stroke={GRID} />
      <text x={-10} y={y} dy="0.33em" textAnchor="end" className="tabular-nums">
        {children}
      </text>
    </>
  )
}

/** Shades L6 to L17, the middle half of the 24 layers. */
function LoopedCore() {
  return (
    <>
      <rect x="25%" width="50%" height="100%" fill={WASH} />
      <text x="50%" y={18} textAnchor="middle">
        3-pass <tspan className="max-sm:hidden">looped </tspan>core, L6–L17
      </text>
    </>
  )
}

function LayerTicks({ layers }: { layers: number[] }) {
  return layers.map((layer) => (
    <text key={layer} x={pct((layer + 0.5) / 24)} y="100%" dy="20" textAnchor="middle">
      L{layer}
    </text>
  ))
}

// ─── Three unseen operators, RTX PRO 6000 Blackwell ──────────────────

const UNSEEN_OPS = [
  {
    op: 'GLM-5 sparse-attention indexer (DSA)',
    pass: 'forward',
    leader: 'Neon',
    compileMs: 1.018,
    leaderMs: 0.182,
    tunedMs: 0.119,
    speedup: '1.53×',
    promoted: true,
  },
  {
    op: 'Multi-token draft acceptance (MTP)',
    pass: 'forward',
    leader: 'Fable 5.2',
    compileMs: 0.773,
    leaderMs: 0.765,
    tunedMs: 0.649,
    speedup: '1.18×',
    promoted: true,
  },
  {
    op: 'Zaya QK + value shift',
    pass: 'forward and backward',
    leader: 'Neon',
    compileMs: 0.129,
    leaderMs: 0.181,
    tunedMs: 0.148,
    speedup: '1.23×',
    promoted: false,
  },
]

export function UnseenOperators() {
  return (
    <div className="space-y-6">
      {UNSEEN_OPS.map(({ op, pass, leader, compileMs, leaderMs, tunedMs, speedup, promoted }) => {
        const slowest = Math.max(compileMs, leaderMs, tunedMs)
        const color = promoted ? BLUE : RUST
        const bars = [
          { label: 'torch.compile', ms: compileMs, color: LIGHT_GRAY },
          { label: `${leader}, turn 1`, ms: leaderMs, color: GRAY },
          { label: '+ fine-tuned Inkling', ms: tunedMs, color },
        ]
        return (
          <div key={op}>
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-4 text-[13px] text-[#666560]">
              <span>
                <span className="text-[14px] font-medium text-neutral-950">{op}</span>, {pass}
              </span>
              <span>
                {speedup} vs {leader} ·{' '}
                <span style={{ color }}>{promoted ? 'Promoted' : 'Held, slower than torch.compile'}</span>
              </span>
            </div>
            {bars.map(({ label, ms, color }) => (
              <BarRow key={label} label={label} share={ms / slowest} value={`${ms.toFixed(3)} ms`} color={color} />
            ))}
          </div>
        )
      })}
    </div>
  )
}

// ─── Matched tandem, H200 ────────────────────────────────────────────

const TANDEM = [
  [
    { setup: 'Fable 5.2 alone', speedup: 1.14, calls: 12 },
    { setup: '+ base Inkling', speedup: 1.16, calls: 9 },
    { setup: '+ fine-tuned Inkling', speedup: 1.19, calls: 8, tuned: true },
  ],
  [
    { setup: 'Neon alone', speedup: 1.78, calls: 11 },
    { setup: '+ base Inkling', speedup: 1.65, calls: 7 },
    { setup: '+ fine-tuned Inkling †', speedup: 1.66, calls: 5, tuned: true },
  ],
]

const TANDEM_ROW = 'grid grid-cols-2 items-center gap-x-6 gap-y-0.5 sm:grid-cols-[10rem_1fr_1fr]'

export function MatchedTandem() {
  return (
    <div className="space-y-6 text-[13px] text-[#666560] sm:space-y-4">
      <div className={cn(TANDEM_ROW, '-mb-3 items-end sm:-mb-2')}>
        <span className="hidden sm:block" />
        <span>Speedup vs torch.compile</span>
        <span>Frontier API calls</span>
      </div>
      {TANDEM.map((group) => (
        <div key={group[0].setup} className="space-y-2.5 sm:space-y-1">
          {group.map((row) => {
            const color = row.tuned ? BLUE : GRAY
            return (
              <div key={row.setup} className={TANDEM_ROW}>
                <span className={cn('col-span-2 sm:col-span-1', row.tuned && 'text-neutral-950')}>
                  {row.setup}
                </span>
                <span className="flex items-center gap-2.5">
                  <span
                    className="h-2.5 rounded-r-[2px]"
                    style={{ width: pct((row.speedup / 1.78) * 0.72), backgroundColor: color }}
                  />
                  <span className="tabular-nums text-neutral-950">{row.speedup.toFixed(2)}×</span>
                </span>
                <span className="flex items-center gap-2.5">
                  <span className="flex gap-[2px]">
                    {Array.from({ length: row.calls }, (_, call) => (
                      <span key={call} className="h-2.5 w-2" style={{ backgroundColor: color }} />
                    ))}
                  </span>
                  <span className="tabular-nums text-neutral-950">{row.calls}</span>
                </span>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

// ─── End-to-end speedups and the kernels behind them ─────────────────

const END_TO_END = [
  {
    name: 'Official H200 SFT (12-config geomean)',
    speedup: 2.19,
    note: '2,451 → 5,364 tok/s · −17.2 GiB @ 4k×5 · torch.compile off both sides',
  },
  {
    name: 'Self-speculative decode (batch 1, Blackwell)',
    speedup: 2.03,
    note: '27.7 → 56.3 tok/s · bit-identical (max_abs = 0.0) · torch.compile on',
  },
  {
    name: 'Batched decode (batch 16, Blackwell)',
    speedup: 1.92,
    note: '205.8 → 394.2 tok/s · 0 graph breaks · torch.compile on both sides',
  },
  {
    name: 'LoRA self-distilled RL (seq 2048, Blackwell)',
    speedup: 1.87,
    note: '2,163 tok/s · −3.22 GiB · SDPO training',
  },
  {
    name: 'Batched decode (batch 32, Blackwell)',
    speedup: 1.69,
    note: '280.3 → 474.8 tok/s · 0 graph breaks · torch.compile on both sides',
  },
  {
    name: 'Uncheckpointed training OOM rescue (seq 1024)',
    speedup: 1.31,
    note: '128.3 → 88.2 GiB (−40.2 GiB) · keeps 96 GB Blackwell out of OOM',
  },
  {
    name: 'Batched decode (batch 16, Hopper H200)',
    speedup: 1.08,
    note: '359.4 → 389.1 tok/s · −1.45 GiB · torch.compile on both sides',
  },
]

const KERNELS = [
  { name: 'Inkling-2 MoE fused SwiGLU', blackwell: 6.47, h200: 38.03 },
  { name: 'GRPO score centering', blackwell: 14.18, h200: 2.48 },
  { name: 'Sliding-window attention decode (1\u00a0token)', blackwell: 12.37, h200: 8.85 },
  { name: 'Fused RoPE + QK\u2011RMSNorm', blackwell: 12.34, h200: 2.53 },
  { name: 'Document ShortConv (k=4)', blackwell: 10.53, h200: 3.5 },
  { name: 'Softcapped SiLU-GLU', blackwell: 5.55, h200: 1.96 },
  { name: 'Sliding-window attention verify (5\u00a0tokens)', blackwell: 5.11, h200: 2.22 },
  { name: 'L2Clip / loop RMSNorm', blackwell: 5.05, h200: 1.33 },
]

function EndToEnd() {
  return (
    <div className="space-y-4">
      {END_TO_END.map(({ name, speedup, note }) => (
        <div
          key={name}
          className="grid items-center gap-x-6 gap-y-1.5 text-pretty text-[13px] leading-[1.5] sm:grid-cols-[1fr_12rem]"
        >
          <div className="text-[#666560]">
            <div className="text-[14px] text-neutral-950">{name}</div>
            {note}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-[2px]">
              <div className="h-2.5" style={{ width: pct(1 / 2.19), backgroundColor: LIGHT_GRAY }} />
              <div
                className="h-2.5 rounded-r-[2px]"
                style={{ width: pct((speedup - 1) / 2.19), backgroundColor: BLUE }}
              />
            </div>
            <span className="w-10 text-right tabular-nums text-neutral-950">{speedup.toFixed(2)}×</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function IndividualKernels() {
  return (
    <div className="space-y-3 text-[13px] leading-[1.5] text-[#666560]">
      <div className="flex gap-x-5">
        <Swatch color={BLUE}>Blackwell RTX PRO 6000</Swatch>
        <Swatch color={GRAY}>Hopper H200</Swatch>
      </div>
      {KERNELS.map(({ name, blackwell, h200 }) => (
        <div key={name} className="grid items-center gap-x-6 gap-y-1 sm:grid-cols-[17.5rem_1fr]">
          <span className="text-[14px] text-neutral-950">{name}</span>
          <div>
            {[
              { speedup: blackwell, color: BLUE },
              { speedup: h200, color: GRAY },
            ].map(({ speedup, color }) => (
              <div key={color} className="flex items-center gap-2 leading-[1.35]">
                <div
                  className="h-2 rounded-r-[2px]"
                  style={{ width: pct((speedup / 38.03) * 0.86), backgroundColor: color }}
                />
                <span className="text-[12px] tabular-nums">{speedup.toFixed(2)}×</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function Speedups() {
  const [kernels, setKernels] = useState(false)
  return (
    <>
      <div role="tablist" aria-label="Speedups" className="mb-5 flex gap-x-7">
        <Tab selected={!kernels} onSelect={() => setKernels(false)}>
          End-to-end Inkling
        </Tab>
        <Tab selected={kernels} onSelect={() => setKernels(true)}>
          Individual kernels
        </Tab>
      </div>
      {kernels ? <IndividualKernels /> : <EndToEnd />}
    </>
  )
}

// ─── LoRA update cosines, 288 matrices over 24 layers ────────────────

/** Positions are shares of the plot. Dots of one layer are spread sideways so they stay apart. */
const LORA_DOTS = (lora.dots as [number, number, string][]).map(([layer, cos, projection], i) => ({
  layer,
  cos,
  projection,
  x: (layer + 0.5 + ((i % 5) - 2) * 0.13) / 24,
  y: (0.08 - cos) / 0.2,
}))

const signed = (value: number, digits: number) =>
  `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(digits)}`

export function LoraCosines() {
  const [active, setActive] = useState<(typeof LORA_DOTS)[number] | null>(null)
  const x = (layer: number) => pct((layer + 0.5) / 24)
  const y = (cos: number) => pct((0.08 - cos) / 0.2)

  function showNearest(point: PlotPoint | null) {
    if (!point) return setActive(null)
    const distance = (dot: (typeof LORA_DOTS)[number]) =>
      Math.hypot(dot.x * point.width - point.x, dot.y * point.height - point.y)
    setActive(LORA_DOTS.reduce((nearest, dot) => (distance(dot) < distance(nearest) ? dot : nearest)))
  }

  return (
    <>
      <ChartHeader title="Cosine between the two runs’ updates, per LoRA matrix">
        {active
          ? `Layer ${active.layer} · ${active.projection} · cos = ${signed(active.cos, 4)}`
          : 'Hover or tap for layer and projection'}
      </ChartHeader>
      <Plot
        height={230}
        axisWidth={44}
        label="Cosines of 288 LoRA matrix pairs across 24 layers, all close to zero"
        onPoint={showNearest}
      >
        <LoopedCore />
        {[0.05, 0, -0.05, -0.1].map((tick) => (
          <GridLine key={tick} y={y(tick)}>
            {signed(tick, 2)}
          </GridLine>
        ))}
        <line x1="0" x2="100%" y1={y(0)} y2={y(0)} stroke={GRAY} strokeDasharray="3 3" />
        {LORA_DOTS.map((dot, i) => (
          <circle key={i} cx={pct(dot.x)} cy={pct(dot.y)} r="2.5" fill={dot.cos < 0 ? BLUE : GRAY} fillOpacity="0.5" />
        ))}
        {lora.layerCos.slice(1).map((mean, i) => (
          <line
            key={i}
            x1={x(i)}
            y1={y(lora.layerCos[i])}
            x2={x(i + 1)}
            y2={y(mean)}
            stroke={INK}
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        ))}
        {active && (
          <circle
            cx={pct(active.x)}
            cy={pct(active.y)}
            r="5"
            fill={active.cos < 0 ? BLUE : GRAY}
            stroke="#fff"
            strokeWidth="2"
          />
        )}
        <LayerTicks layers={[0, 3, 6, 10, 14, 17, 20, 23]} />
      </Plot>
      <div className="mb-1.5 mt-3 text-[13px] text-neutral-950">pass@1 on the 60-kernel core suite</div>
      {[lora.merge.a, lora.merge.b, lora.merge.merged].map((run) => (
        <BarRow
          key={run.label}
          label={run.label}
          share={run.v / 100}
          value={`${run.v.toFixed(1)}%`}
          color={run === lora.merge.merged ? BLUE : GRAY}
        />
      ))}
    </>
  )
}

// ─── Single-layer attention ablation ─────────────────────────────────

const FULL_ATTENTION = [5, 11, 17, 23]
const LAYER_KL = [
  0.0615, 0.0165, 0.017, 0.0215, 0.0188, 0.0156, 0.0501, 0.0225, 0.0168, 0.024, 0.0248, 0.1215,
  0.0648, 0.0295, 0.0331, 0.032, 0.0518, 0.0827, 0.0469, 0.0109, 0.0064, 0.0144, 0.0103, 0.5578,
]

export function AttentionAblation() {
  const [active, setActive] = useState<number | null>(null)
  const y = (kl: number) => pct(1 - kl / 0.6)
  const color = (layer: number) => (FULL_ATTENTION.includes(layer) ? BLUE : GRAY)

  return (
    <>
      <ChartHeader title="Output KL shift with one layer’s attention removed">
        <span className="flex gap-x-4">
          {active === null ? (
            <>
              <Swatch color={BLUE}>Full attention</Swatch>
              <Swatch color={GRAY}>Sliding window (SWA)</Swatch>
            </>
          ) : (
            <Swatch color={color(active)}>
              Layer {active}, {FULL_ATTENTION.includes(active) ? 'full attention' : 'SWA'}: {LAYER_KL[active].toFixed(4)}
            </Swatch>
          )}
        </span>
      </ChartHeader>
      <Plot
        height={210}
        axisWidth={29}
        label="Output KL shift per ablated layer; layer 23 dominates at 0.5578"
        onPoint={(point) => setActive(point && clamp(Math.floor((point.x / point.width) * 24), 23))}
      >
        <LoopedCore />
        {[0, 0.2, 0.4, 0.6].map((tick) => (
          <GridLine key={tick} y={y(tick)}>
            {tick}
          </GridLine>
        ))}
        {LAYER_KL.map((kl, layer) => (
          <rect
            key={layer}
            x={pct((layer + 0.12) / 24)}
            width={pct(0.76 / 24)}
            y={y(kl)}
            height={pct(kl / 0.6)}
            fill={color(layer)}
            opacity={active === null || active === layer ? 1 : 0.35}
          />
        ))}
        <line x1="0" x2="100%" y1={y(0.035)} y2={y(0.035)} stroke={MUTED} strokeDasharray="5 4" />
        <text x={pct(1.2 / 24)} y={y(0.035)} dy="-10">
          0.035 skip cutoff
        </text>
        {[11, 17].map((layer) => (
          <text key={layer} x={pct((layer + 0.5) / 24)} y={y(LAYER_KL[layer])} dy="-6" textAnchor="middle" fill={INK}>
            {LAYER_KL[layer]}
          </text>
        ))}
        <text x={pct(22.9 / 24)} y={y(LAYER_KL[23])} dy="12" textAnchor="end" fill={INK}>
          {LAYER_KL[23]}
        </text>
        <LayerTicks layers={[0, 2, 5, 8, 11, 14, 17, 20, 23]} />
      </Plot>
    </>
  )
}

// ─── Nebius spot prices, 242 hourly quotes ───────────────────────────

const LINE_COLORS: Record<string, string> = {
  alert: RED,
  ink: INK,
  accent: BLUE,
  ink2: LIGHT_RED,
  ink3: GRAY,
}

const POOLS = spot.series.map(({ name, color, focal, values }) => ({
  gpu: name.slice(0, name.lastIndexOf(' ')),
  region: name.slice(name.lastIndexOf(' ') + 1),
  color: LINE_COLORS[color],
  width: focal ? 1.75 : 1.25,
  prices: values,
  points: values.map((price, hour) => `${hour},${(spot.yMax - price).toFixed(2)}`).join(' '),
}))

export function SpotPrices() {
  const [active, setActive] = useState<number | null>(null)
  const last = spot.n - 1
  const hour = active ?? last
  const x = (hour: number) => pct(hour / last)
  const y = (price: number) => pct(1 - price / spot.yMax)

  return (
    <>
      <ChartHeader title="Hourly Nebius spot quotes, $/hr">
        {active === null
          ? 'Final quotes shown; hover or tap for any hour'
          : `Day ${Math.floor(active / 24) + 1}, hour ${(active % 24) + 1}`}
      </ChartHeader>
      <div className="-mt-2 mb-5 grid grid-cols-3 gap-x-3 gap-y-2 text-[13px] leading-[1.45] text-[#666560] sm:grid-cols-5">
        {POOLS.map(({ gpu, region, color, prices }) => (
          <div key={region}>
            <Swatch color={color}>
              <span className="text-neutral-950">{gpu}</span>
            </Swatch>
            <div className="whitespace-nowrap text-[12px]">
              <span className="tabular-nums text-neutral-950">${prices[hour].toFixed(2)}</span> {region}
            </div>
          </div>
        ))}
      </div>
      <Plot
        height={240}
        axisWidth={33}
        label="Hourly spot prices for five GPU pools; B300 peaks at $26.20 and RTX PRO 6000 at $19.38"
        onPoint={(point) => setActive(point && clamp(Math.round((point.x / point.width) * last), last))}
      >
        {[0, 5, 10, 15, 20, 25, 30].map((tick) => (
          <GridLine key={tick} y={y(tick)}>
            ${tick}
          </GridLine>
        ))}
        {[
          { price: spot.b300OdPrice, name: 'B300 on demand' },
          { price: spot.odPrice, name: 'H200 on demand' },
        ].map(({ price, name }) => (
          <g key={name}>
            <line x1="0" x2="100%" y1={y(price)} y2={y(price)} stroke={GRAY} strokeDasharray="5 4" />
            <text x="22%" y={y(price)} dy="15">
              {name}
              <tspan className="max-sm:hidden">, ${price.toFixed(2)}</tspan>
            </text>
          </g>
        ))}
        <line x1={x(spot.h100FitIdx)} x2={x(spot.h100FitIdx)} y1="0" y2="100%" stroke={GRAY} strokeDasharray="2 3" />
        <text x={x(spot.h100FitIdx)} dx="-8" y="13" textAnchor="end">
          Fit on one H100 (63.55 GiB)
        </text>
        <svg viewBox={`0 0 ${last} ${spot.yMax}`} preserveAspectRatio="none" width="100%" height="100%" className="overflow-visible">
          {[...POOLS].reverse().map(({ region, color, width, points }) => (
            <polyline
              key={region}
              points={points}
              fill="none"
              stroke={color}
              strokeWidth={width}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        <circle cx={x(spot.peakIdx)} cy={y(spot.peakVal)} r="4" fill={RED} stroke="#fff" strokeWidth="2" />
        <text x={x(spot.peakIdx)} dx="10" y={y(spot.peakVal)} dy="-6" fill={RED}>
          B300 $26.20
        </text>
        <circle cx={x(spot.rtxPeakIdx)} cy={y(spot.rtxPeakVal)} r="4" fill={INK} stroke="#fff" strokeWidth="2" />
        <text x={x(spot.rtxPeakIdx)} dx="-10" y={y(spot.rtxPeakVal)} dy="-2" textAnchor="end" fill={INK}>
          <tspan className="max-sm:hidden">RTX 6000 </tspan>$19.38
        </text>
        {active !== null && (
          <>
            <line x1={x(active)} x2={x(active)} y1="0" y2="100%" stroke={INK} strokeOpacity="0.3" />
            {POOLS.map(({ region, color, prices }) => (
              <circle key={region} cx={x(active)} cy={y(prices[active])} r="3" fill={color} stroke="#fff" />
            ))}
          </>
        )}
        {[0, 48, 96, 144, 192, 240].map((hour) => (
          <text key={hour} x={x(hour)} y="100%" dy="20" textAnchor="middle">
            {hour === 0 ? 'Day 1' : hour / 24 + 1}
          </text>
        ))}
      </Plot>
    </>
  )
}

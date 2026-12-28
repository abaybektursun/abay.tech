'use client'

import React, { useState } from 'react'
import orthoData from './data/ortho-lora.json'
import spotData from './data/spot-prices.json'

const INK = '#141413'
const INK_2 = '#575652'
const INK_3 = '#8E8D87'
const GRID = '#EFEFEA'
const BORDER = '#E5E7EB'
const ACCENT = '#1D4ED8'
const ALERT = '#B91C1C'

// ─── 1. Tandem & Unseen Operator Results ─────────────────────────────

const TANDEM_H200 = [
  {
    frontier: 'Fable 5.2',
    rows: [
      { label: 'Alone', calls: 12, sp: 1.14, isFt: false },
      { label: '+ Base Inkling', calls: 9, sp: 1.16, isFt: false },
      { label: '+ Fine-Tuned Inkling', calls: 8, sp: 1.19, isFt: true },
    ],
  },
  {
    frontier: 'Neon',
    rows: [
      { label: 'Alone', calls: 11, sp: 1.78, isFt: false },
      { label: '+ Base Inkling', calls: 7, sp: 1.65, isFt: false },
      { label: '+ Fine-Tuned Inkling†', calls: 5, sp: 1.66, isFt: true },
    ],
  },
]

const UNSEEN_SM120 = [
  {
    op: 'GLM-5 Sparse-Attn Indexer (DSA)',
    pass: 'Forward',
    leader: 'Neon',
    compileMs: 1.018,
    leaderMs: 0.182,
    ftMs: 0.119,
    vsLeader: '1.53×',
    status: 'PROMOTED',
  },
  {
    op: 'Multi-Token Draft Acceptance (MTP)',
    pass: 'Forward',
    leader: 'Fable 5.2',
    compileMs: 0.773,
    leaderMs: 0.765,
    ftMs: 0.649,
    vsLeader: '1.18×',
    status: 'PROMOTED',
  },
  {
    op: 'Zaya QK + Value Shift',
    pass: 'Fwd + Bwd',
    leader: 'Neon',
    compileMs: 0.129,
    leaderMs: 0.181,
    ftMs: 0.148,
    vsLeader: '1.23×',
    status: 'HELD (< compile)',
  },
]

export function TandemAndUnseenChart() {
  const [tab, setTab] = useState<'unseen' | 'tandem'>('unseen')

  return (
    <div className="border border-neutral-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-[#F7F7F5]">
        <div className="flex" role="tablist">
          {(
            [
              ['unseen', '3 Unseen Ops (Blackwell)'],
              ['tandem', 'Matched Tandem (H200)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`px-3.5 py-2.5 text-[12.5px] border-r border-neutral-200 transition-colors ${
                tab === id
                  ? 'bg-white text-neutral-950 font-medium -mb-px border-b border-b-white'
                  : 'text-[#575652] hover:text-neutral-950'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="px-3.5 py-2 font-mono text-[11px] text-[#666560]">
          {tab === 'unseen' ? 'Shorter bar = faster (ms)' : 'Geomean vs torch.compile'}
        </span>
      </div>

      <div className="p-5 sm:p-6">
        {tab === 'unseen' ? (
          <div className="space-y-6">
            {UNSEEN_SM120.map((row) => {
              const maxMs = Math.max(row.compileMs, row.leaderMs, row.ftMs)
              const bars = [
                { label: 'torch.compile', ms: row.compileMs, color: '#D4D4D0' },
                { label: `${row.leader} Turn 1`, ms: row.leaderMs, color: '#71717A' },
                {
                  label: '+ Fine-Tuned Inkling',
                  ms: row.ftMs,
                  color: row.status === 'PROMOTED' ? ACCENT : '#9A3412',
                },
              ]
              return (
                <div key={row.op}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-medium text-neutral-950">{row.op}</span>
                      <span className="font-mono text-[11px] text-[#666560]">{row.pass}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span className="text-[#575652]">
                        {row.vsLeader} vs {row.leader}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-medium ${
                          row.status === 'PROMOTED'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {bars.map((b) => (
                      <div
                        key={b.label}
                        className="grid grid-cols-[140px_1fr_64px] items-center gap-3 text-[12px]"
                      >
                        <span className="text-[#575652] truncate">{b.label}</span>
                        <div className="h-3 bg-[#F7F7F5] overflow-hidden">
                          <div
                            className="h-full transition-all"
                            style={{
                              width: `${Math.max((b.ms / maxMs) * 100, 3)}%`,
                              backgroundColor: b.color,
                            }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-right tabular-nums text-neutral-900">
                          {b.ms.toFixed(3)} ms
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 -m-5 sm:-m-6">
            {TANDEM_H200.map((group) => (
              <div key={group.frontier} className="p-5 sm:p-6">
                <div className="text-[13px] font-medium text-neutral-950 mb-4">
                  {group.frontier}
                </div>
                <div className="space-y-3.5">
                  {group.rows.map((r) => (
                    <div key={r.label}>
                      <div className="flex items-baseline justify-between text-[12px] mb-1">
                        <span
                          className={r.isFt ? 'font-medium text-neutral-950' : 'text-[#575652]'}
                        >
                          {r.label}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[#575652]">
                          {r.sp.toFixed(2)}× · {r.calls} calls
                        </span>
                      </div>
                      <div className="h-2.5 bg-[#F7F7F5] overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${(r.sp / 2.0) * 100}%`,
                            backgroundColor: r.isFt ? ACCENT : '#71717A',
                            opacity: r.isFt ? 1 : 0.45,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── 2. Speedups & Kernels Chart ─────────────────────────────────────

const E2E_WINS = [
  {
    name: 'Official H200 SFT (12-config geomean)',
    value: 2.19,
    note: '2,451 → 5,364 tok/s · −17.2 GiB @ 4k×5 · torch.compile off both sides',
  },
  {
    name: 'Self-speculative decode (batch 1, Blackwell)',
    value: 2.03,
    note: '27.7 → 56.3 tok/s · bit-identical (max_abs = 0.0) · torch.compile on',
  },
  {
    name: 'Batched decode (batch 16, Blackwell)',
    value: 1.92,
    note: '205.8 → 394.2 tok/s · 0 graph breaks · torch.compile on both sides',
  },
  {
    name: 'LoRA self-distilled RL (seq 2048, Blackwell)',
    value: 1.87,
    note: '2,163 tok/s · −3.22 GiB · SDPO training',
  },
  {
    name: 'Batched decode (batch 32, Blackwell)',
    value: 1.69,
    note: '280.3 → 474.8 tok/s · 0 graph breaks · torch.compile on both sides',
  },
  {
    name: 'Uncheckpointed training OOM rescue (seq 1024)',
    value: 1.31,
    note: '128.3 → 88.2 GiB (−40.2 GiB) · keeps 96 GB Blackwell out of OOM',
  },
  {
    name: 'Batched decode (batch 16, Hopper H200)',
    value: 1.08,
    note: '359.4 → 389.1 tok/s · −1.45 GiB · torch.compile on both sides',
  },
]

const TOP_KERNELS = [
  { name: 'Inkling-2 MoE Fused SwiGLU', sm90: 38.03, sm120: 6.47 },
  { name: 'GRPO Score Centering', sm90: 2.48, sm120: 14.18 },
  { name: 'Sliding-Window Attn Decode (1 tok)', sm90: 8.85, sm120: 12.37 },
  { name: 'Fused RoPE + QK-RMSNorm', sm90: 2.53, sm120: 12.34 },
  { name: 'Document ShortConv (k=4)', sm90: 3.50, sm120: 10.53 },
  { name: 'Softcapped SiLU-GLU', sm90: 1.96, sm120: 5.55 },
  { name: 'Sliding-Window Attn Verify (5 tok)', sm90: 2.22, sm120: 5.11 },
  { name: 'L2Clip / Loop RMSNorm', sm90: 1.33, sm120: 5.05 },
]

export function SpeedupsChart() {
  const [view, setView] = useState<'e2e' | 'kernels'>('e2e')

  return (
    <div className="border border-neutral-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-[#F7F7F5]">
        <div className="flex" role="tablist">
          {(
            [
              ['e2e', 'End-to-End Inkling'],
              ['kernels', 'Individual Kernels'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={view === id}
              onClick={() => setView(id)}
              className={`px-3.5 py-2.5 text-[12.5px] border-r border-neutral-200 transition-colors ${
                view === id
                  ? 'bg-white text-neutral-950 font-medium -mb-px border-b border-b-white'
                  : 'text-[#575652] hover:text-neutral-950'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="px-3.5 py-2 font-mono text-[11px] text-[#666560]">
          {view === 'e2e'
            ? 'Matched baseline per row (see note)'
            : 'Blackwell RTX PRO 6000 (blue) vs Hopper H200 (gray)'}
        </span>
      </div>

      <div className="p-5 sm:p-6">
        {view === 'e2e' ? (
          <div className="space-y-4">
            {E2E_WINS.map((item) => (
              <div key={item.name}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px] mb-1">
                  <span className="text-neutral-900 font-medium">{item.name}</span>
                  <span className="font-mono text-[12px] font-semibold text-blue-700 tabular-nums">
                    {item.value.toFixed(2)}×
                  </span>
                </div>
                <div className="h-2 bg-[#F7F7F5] overflow-hidden">
                  <div
                    className="h-full"
                    style={{ width: `${(item.value / 2.4) * 100}%`, backgroundColor: ACCENT }}
                  />
                </div>
                <div className="mt-1 font-mono text-[11px] text-[#666560]">{item.note}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {TOP_KERNELS.map((k) => {
              const cap = 40
              return (
                <div
                  key={k.name}
                  className="grid grid-cols-1 sm:grid-cols-[220px_1fr_92px] items-center gap-2 sm:gap-3 text-[12.5px]"
                >
                  <span className="text-neutral-900 truncate">{k.name}</span>
                  <div className="space-y-1">
                    <div className="h-2 bg-[#F7F7F5] overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.min((k.sm120 / cap) * 100, 100)}%`,
                          backgroundColor: ACCENT,
                        }}
                      />
                    </div>
                    <div className="h-2 bg-[#F7F7F5] overflow-hidden">
                      <div
                        className="h-full bg-zinc-400"
                        style={{ width: `${Math.min((k.sm90 / cap) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-right tabular-nums text-[#575652]">
                    {k.sm120.toFixed(1)}× / {k.sm90.toFixed(1)}×
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── 3. 90.21° Orthogonal LoRA Matrix Plot (288 matrices × 24 layers) ───

export function OrthoLoraChart() {
  const [hoveredDot, setHoveredDot] = useState<[number, number, string] | null>(null)
  const w = 640
  const h = 230
  const pad = { top: 26, right: 20, bottom: 32, left: 52 }
  const pw = w - pad.left - pad.right
  const ph = h - pad.top - pad.bottom
  const yLim = 0.085

  const xOf = (layer: number) => pad.left + ((layer + 0.5) / 24) * pw
  const yOf = (val: number) => pad.top + ph / 2 - (val / yLim) * (ph / 2)

  // Deterministic horizontal jitter per layer so dots don't overlap
  const layerCounts: Record<number, number> = {}
  const dots = (orthoData.dots as [number, number, string][]).map((d) => {
    const l = d[0]
    const idx = layerCounts[l] || 0
    layerCounts[l] = idx + 1
    const jitter = ((idx % 4) - 1.5) * 2.2
    return { l, val: d[1], proj: d[2], cx: xOf(l) + jitter, cy: yOf(d[1]) }
  })

  const meanPath = orthoData.layerCos
    .map((v: number, l: number) => `${l === 0 ? 'M' : 'L'}${xOf(l).toFixed(1)} ${yOf(v).toFixed(1)}`)
    .join(' ')

  const mergeBars = [
    { label: orthoData.merge.a.label, v: orthoData.merge.a.v, accent: false },
    { label: orthoData.merge.b.label, v: orthoData.merge.b.v, accent: false },
    { label: orthoData.merge.merged.label, v: orthoData.merge.merged.v, accent: true },
  ]

  return (
    <div className="border border-neutral-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-neutral-200 bg-[#F7F7F5] font-mono text-[11px]">
        <span className="text-neutral-900 font-medium">
          288 LoRA pairs · global angle <span className="text-blue-700">90.21°</span> (cos = −0.0037)
        </span>
        <span className="text-[#575652] tabular-nums">
          {hoveredDot
            ? `L${hoveredDot[0]} · ${hoveredDot[2]} · cos = ${hoveredDot[1] >= 0 ? '+' : ''}${hoveredDot[1].toFixed(4)}`
            : 'Hover any dot for layer & projection'}
        </span>
      </div>

      <div className="p-4 sm:p-5">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto overflow-visible">
          {/* 3-pass looped core shading (L6–L17) */}
          <rect
            x={pad.left + (6 / 24) * pw}
            y={pad.top}
            width={(12 / 24) * pw}
            height={ph}
            fill="#F7F7F5"
          />
          <text
            x={pad.left + (12 / 24) * pw}
            y={pad.top + 12}
            textAnchor="middle"
            fontSize="9.5"
            fill={INK_3}
            fontFamily="var(--font-mono), monospace"
          >
            3-pass looped core (L6–L17, leans negative, p = 2.4×10⁻⁴)
          </text>

          {/* Horizontal grid & Y labels */}
          {[-0.08, -0.04, 0, 0.04, 0.08].map((v) => {
            const y = yOf(v)
            return (
              <g key={v}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={w - pad.right}
                  y2={y}
                  stroke={v === 0 ? '#A8A7A1' : GRID}
                  strokeDasharray={v === 0 ? '3,3' : undefined}
                />
                <text
                  x={pad.left - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9.5"
                  fill={v === 0 ? INK : INK_3}
                  fontFamily="var(--font-mono), monospace"
                >
                  {v > 0 ? `+${v.toFixed(2)}` : v.toFixed(2)}
                </text>
              </g>
            )
          })}

          <text
            x={pad.left - 8}
            y={12}
            textAnchor="end"
            fontSize="9.5"
            fill={INK_3}
            fontFamily="var(--font-mono), monospace"
          >
            cos
          </text>

          {/* 288 matrix dots */}
          {dots.map((d, i) => (
            <circle
              key={i}
              cx={d.cx}
              cy={d.cy}
              r={2.5}
              fill={d.val >= 0 ? '#71717A' : ACCENT}
              fillOpacity={0.45}
              className="cursor-pointer hover:fill-opacity-100"
              onMouseEnter={() => setHoveredDot([d.l, d.val, d.proj])}
              onMouseLeave={() => setHoveredDot(null)}
            />
          ))}

          {/* Layer mean polyline */}
          <path d={meanPath} fill="none" stroke={INK} strokeWidth={1.75} />

          {/* X-axis layer labels */}
          {[0, 3, 6, 9, 12, 15, 18, 21, 23].map((l) => (
            <text
              key={l}
              x={xOf(l)}
              y={pad.top + ph + 18}
              textAnchor="middle"
              fontSize="9.5"
              fill={INK_2}
              fontFamily="var(--font-mono), monospace"
            >
              L{l}
            </text>
          ))}
        </svg>
      </div>

      {/* Zero-FLOP merge lift strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 border-t border-neutral-200 bg-[#FCFCFB]">
        {mergeBars.map((b) => (
          <div key={b.label} className="px-4 py-3">
            <div className="flex items-baseline justify-between text-[12px] mb-1.5">
              <span className={b.accent ? 'font-medium text-neutral-950' : 'text-[#575652]'}>
                {b.label}
              </span>
              <span
                className={`font-mono text-[12px] tabular-nums ${
                  b.accent ? 'font-semibold text-blue-700' : 'text-neutral-900'
                }`}
              >
                {b.v.toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 bg-[#EFEFEA] overflow-hidden">
              <div
                className="h-full"
                style={{
                  width: `${b.v}%`,
                  backgroundColor: b.accent ? ACCENT : '#71717A',
                  opacity: b.accent ? 1 : 0.5,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── 4. Single-Layer Attention Ablation (Kernel Probes) ──────────────

const ATTN_LAYERS = [
  { l: 0, type: 'SWA', kl: 0.0615 },
  { l: 1, type: 'SWA', kl: 0.0165 },
  { l: 2, type: 'SWA', kl: 0.0170 },
  { l: 3, type: 'SWA', kl: 0.0215 },
  { l: 4, type: 'SWA', kl: 0.0188 },
  { l: 5, type: 'FULL', kl: 0.0156 },
  { l: 6, type: 'SWA', kl: 0.0501 },
  { l: 7, type: 'SWA', kl: 0.0225 },
  { l: 8, type: 'SWA', kl: 0.0168 },
  { l: 9, type: 'SWA', kl: 0.0240 },
  { l: 10, type: 'SWA', kl: 0.0248 },
  { l: 11, type: 'FULL', kl: 0.1215 },
  { l: 12, type: 'SWA', kl: 0.0648 },
  { l: 13, type: 'SWA', kl: 0.0295 },
  { l: 14, type: 'SWA', kl: 0.0331 },
  { l: 15, type: 'SWA', kl: 0.0320 },
  { l: 16, type: 'SWA', kl: 0.0518 },
  { l: 17, type: 'FULL', kl: 0.0827 },
  { l: 18, type: 'SWA', kl: 0.0469 },
  { l: 19, type: 'SWA', kl: 0.0109 },
  { l: 20, type: 'SWA', kl: 0.0064 },
  { l: 21, type: 'SWA', kl: 0.0144 },
  { l: 22, type: 'SWA', kl: 0.0103 },
  { l: 23, type: 'FULL', kl: 0.5578 },
]

export function AttentionAblationChart() {
  const [hovered, setHovered] = useState<number | null>(null)
  const w = 600
  const h = 220
  const pad = { top: 24, right: 16, bottom: 30, left: 46 }
  const pw = w - pad.left - pad.right
  const ph = h - pad.top - pad.bottom
  const maxKl = 0.6
  const barW = pw / ATTN_LAYERS.length - 4

  const active = hovered !== null ? ATTN_LAYERS[hovered] : null
  const cutoffY = pad.top + ph - (0.035 / maxKl) * ph

  return (
    <div className="border border-neutral-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-neutral-200 bg-[#F7F7F5] text-[11px] font-mono">
        <div className="flex items-center gap-4 text-[#575652]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5" style={{ backgroundColor: ACCENT }} />
            Full attention (L5, L11, L17, L23)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 bg-zinc-400" />
            Sliding-window (SWA)
          </span>
        </div>
        <span className="text-neutral-900 tabular-nums">
          {active
            ? `Layer ${active.l} (${active.type}): KL shift = ${active.kl.toFixed(4)}`
            : 'Kernel probes · hover a bar'}
        </span>
      </div>

      <div className="p-4 sm:p-5">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto overflow-visible">
          <text
            x={pad.left - 6}
            y={12}
            textAnchor="end"
            fontSize="9.5"
            fill={INK_3}
            fontFamily="var(--font-mono), monospace"
          >
            KL shift
          </text>

          <rect
            x={pad.left + (6 / 24) * pw - 2}
            y={pad.top}
            width={(12 / 24) * pw + 2}
            height={ph}
            fill="#F7F7F5"
          />
          <text
            x={pad.left + (12 / 24) * pw}
            y={pad.top + 12}
            textAnchor="middle"
            fontSize="9.5"
            fill={INK_3}
            fontFamily="var(--font-mono), monospace"
          >
            3-pass looped core (L6–L17)
          </text>

          {[0, 0.2, 0.4, 0.6].map((v) => {
            const y = pad.top + ph - (v / maxKl) * ph
            return (
              <g key={v}>
                <line x1={pad.left} y1={y} x2={w - pad.right} y2={y} stroke={GRID} />
                <text
                  x={pad.left - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9.5"
                  fill={INK_3}
                  fontFamily="var(--font-mono), monospace"
                >
                  {v.toFixed(1)}
                </text>
              </g>
            )
          })}

          <line
            x1={pad.left}
            y1={cutoffY}
            x2={w - pad.right}
            y2={cutoffY}
            stroke={INK_3}
            strokeDasharray="3,3"
            strokeWidth={1}
          />
          <text
            x={w - pad.right}
            y={cutoffY - 4}
            textAnchor="end"
            fontSize="9"
            fill={INK_3}
            fontFamily="var(--font-mono), monospace"
          >
            0.035 skip cutoff
          </text>

          {ATTN_LAYERS.map((d, i) => {
            const x = pad.left + (i / 24) * pw + 2
            const bh = Math.max((d.kl / maxKl) * ph, 2)
            const y = pad.top + ph - bh
            const isFull = d.type === 'FULL'
            return (
              <g
                key={d.l}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={bh}
                  fill={isFull ? ACCENT : '#9CA3AF'}
                  opacity={hovered === null || hovered === i ? 1 : 0.35}
                />
                {i % 2 === 0 && (
                  <text
                    x={x + barW / 2}
                    y={pad.top + ph + 16}
                    textAnchor="middle"
                    fontSize="9"
                    fill={INK_2}
                    fontFamily="var(--font-mono), monospace"
                  >
                    {d.l}
                  </text>
                )}
              </g>
            )
          })}

          <line
            x1={pad.left}
            y1={pad.top + ph}
            x2={w - pad.right}
            y2={pad.top + ph}
            stroke={BORDER}
          />
        </svg>
      </div>
    </div>
  )
}

// ─── 5. Nebius Spot GPU Price Spike Chart (242 hourly quotes) ────────

const SPOT_COLORS: Record<string, string> = {
  alert: ALERT,
  ink: INK,
  accent: ACCENT,
  ink2: '#71717A',
  ink3: '#A8A7A1',
}

export function SpotPricesChart() {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const w = 640
  const h = 250
  const pad = { top: 28, right: 118, bottom: 32, left: 46 }
  const pw = w - pad.left - pad.right
  const ph = h - pad.top - pad.bottom
  const n = spotData.n
  const yMax = spotData.yMax

  const xOf = (i: number) => pad.left + (i / (n - 1)) * pw
  const yOf = (val: number) => pad.top + ph - (val / yMax) * ph

  const series = spotData.series as {
    name: string
    endLabel: string
    color: string
    width: number
    focal: boolean
    values: number[]
  }[]

  const h100X = xOf(spotData.h100FitIdx)

  return (
    <div className="border border-neutral-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-neutral-200 bg-[#F7F7F5] font-mono text-[11px]">
        <span className="text-neutral-900 font-medium">Hourly Nebius spot quotes ($/hr)</span>
        <span className="text-[#575652] tabular-nums">
          {hoverIdx !== null
            ? `Hour ${hoverIdx + 1} · B300 $${series[0].values[hoverIdx].toFixed(2)} · RTX 6000 $${series[1].values[hoverIdx].toFixed(2)}`
            : 'Move cursor across chart for hourly quotes'}
        </span>
      </div>

      <div className="p-4 sm:p-5">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full h-auto overflow-visible"
          onMouseLeave={() => setHoverIdx(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            const relX = ((e.clientX - rect.left) / rect.width) * w
            const i = Math.round(((relX - pad.left) / pw) * (n - 1))
            if (i >= 0 && i < n) setHoverIdx(i)
            else setHoverIdx(null)
          }}
        >
          {/* Horizontal grid */}
          {[0, 5, 10, 15, 20, 25, 30].map((v) => {
            const y = yOf(v)
            return (
              <g key={v}>
                <line x1={pad.left} y1={y} x2={w - pad.right} y2={y} stroke={GRID} />
                <text
                  x={pad.left - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9.5"
                  fill={INK_3}
                  fontFamily="var(--font-mono), monospace"
                >
                  ${v}
                </text>
              </g>
            )
          })}

          {/* On-demand reference lines */}
          {[
            { price: spotData.b300OdPrice, label: 'B300 OD $9.50' },
            { price: spotData.odPrice, label: 'H200 OD $5.40' },
          ].map((ref) => {
            const y = yOf(ref.price)
            return (
              <g key={ref.label}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={w - pad.right}
                  y2={y}
                  stroke="#A8A7A1"
                  strokeDasharray="3,3"
                  strokeWidth={1}
                />
                <text
                  x={pad.left + 4}
                  y={y - 3}
                  fontSize="8.5"
                  fill={INK_3}
                  fontFamily="var(--font-mono), monospace"
                >
                  {ref.label}
                </text>
              </g>
            )
          })}

          {/* H100 fit vertical marker */}
          <line
            x1={h100X}
            y1={pad.top}
            x2={h100X}
            y2={pad.top + ph}
            stroke={ACCENT}
            strokeOpacity={0.35}
            strokeDasharray="2,3"
          />
          <text
            x={h100X - 4}
            y={pad.top + 10}
            textAnchor="end"
            fontSize="8.5"
            fill={ACCENT}
            fontFamily="var(--font-mono), monospace"
          >
            H100 fit (63.55 GiB)
          </text>

          {/* Series lines */}
          {series.map((s) => {
            const col = SPOT_COLORS[s.color] || '#9CA3AF'
            const path = s.values
              .map((v, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)} ${yOf(v).toFixed(1)}`)
              .join(' ')
            const lastY = yOf(s.values[s.values.length - 1])
            return (
              <g key={s.name}>
                <path
                  d={path}
                  fill="none"
                  stroke={col}
                  strokeWidth={s.focal ? 1.8 : 1.1}
                  strokeOpacity={s.focal ? 1 : 0.55}
                />
                {s.focal && (
                  <text
                    x={w - pad.right + 6}
                    y={lastY + 3}
                    fontSize="9"
                    fill={col}
                    fontFamily="var(--font-mono), monospace"
                  >
                    {s.endLabel}
                  </text>
                )}
              </g>
            )
          })}

          {/* Peak callout dots */}
          <circle
            cx={xOf(spotData.peakIdx)}
            cy={yOf(spotData.peakVal)}
            r={3.5}
            fill={ALERT}
          />
          <text
            x={xOf(spotData.peakIdx) + 6}
            y={yOf(spotData.peakVal) + 3}
            fontSize="9"
            fill={ALERT}
            fontFamily="var(--font-mono), monospace"
            fontWeight={600}
          >
            B300 $26.20
          </text>

          <circle
            cx={xOf(spotData.rtxPeakIdx)}
            cy={yOf(spotData.rtxPeakVal)}
            r={3.5}
            fill={INK}
          />
          <text
            x={xOf(spotData.rtxPeakIdx) - 6}
            y={yOf(spotData.rtxPeakVal) - 5}
            textAnchor="end"
            fontSize="9"
            fill={INK}
            fontFamily="var(--font-mono), monospace"
            fontWeight={600}
          >
            RTX 6000 $19.38
          </text>

          {/* Hover crosshair */}
          {hoverIdx !== null && (
            <line
              x1={xOf(hoverIdx)}
              y1={pad.top}
              x2={xOf(hoverIdx)}
              y2={pad.top + ph}
              stroke={INK}
              strokeOpacity={0.25}
              strokeWidth={1}
            />
          )}

          {/* X-axis day ticks */}
          {[0, 48, 96, 144, 192, 240].map((hr) => (
            <text
              key={hr}
              x={xOf(Math.min(hr, n - 1))}
              y={pad.top + ph + 18}
              textAnchor="middle"
              fontSize="9.5"
              fill={INK_2}
              fontFamily="var(--font-mono), monospace"
            >
              Day {Math.floor(hr / 24) + 1}
            </text>
          ))}

          <line
            x1={pad.left}
            y1={pad.top + ph}
            x2={w - pad.right}
            y2={pad.top + ph}
            stroke={BORDER}
          />
        </svg>
      </div>
    </div>
  )
}

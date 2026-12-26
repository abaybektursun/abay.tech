'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { RotateCcw, Shuffle } from 'lucide-react'
import { EditorialFrame } from '@/components/editorial'
import { M } from './Math'
import {
  applyAffine,
  centerPoints,
  computeStats,
  generateClusterPoints,
  normalizePoints,
  type Point2D,
} from '../lib/math-utils'

type Stage = 'raw' | 'centered' | 'normalized'

const STAGE_LABEL: Record<Stage, string> = {
  raw: 'Raw mini-batch activations',
  centered: 'Step 1 · Centered around zero',
  normalized: 'Step 2 · Unit-variance normalized',
}

const INITIAL_POINTS = generateClusterPoints(40, 4219)

function niceBound(minVal: number, maxVal: number, padRatio = 0.2): [number, number] {
  const span = Math.max(maxVal - minVal, 1)
  const pad = span * padRatio
  const lo = Math.min(minVal - pad, 0)
  const hi = Math.max(maxVal + pad, 0)
  return [lo, hi]
}

function formatTick(v: number): string {
  if (Math.abs(v) < 1e-6) return '0'
  if (Math.abs(v) >= 10) return Math.round(v).toString()
  return v.toFixed(1)
}

export default function BatchNormMechanicsDemo() {
  const [rawPoints, setRawPoints] = useState<Point2D[]>(INITIAL_POINTS)
  const [stage, setStage] = useState<Stage>('raw')
  const [gamma, setGamma] = useState(1)
  const [beta, setBeta] = useState(0)

  const displayPoints = useMemo(() => {
    if (stage === 'raw') return rawPoints
    if (stage === 'centered') return centerPoints(rawPoints)
    const normed = normalizePoints(rawPoints)
    return applyAffine(normed, gamma, beta)
  }, [rawPoints, stage, gamma, beta])

  const stats = useMemo(() => computeStats(displayPoints), [displayPoints])

  // Compute dynamic bounding box that always keeps origin (0, 0) visible so the reader sees
  // both the cloud movement AND the axis rescale clearly.
  const { xMin, xMax, yMin, yMax } = useMemo(() => {
    const xs = displayPoints.map((p) => p.x)
    const ys = displayPoints.map((p) => p.y)
    if (stage === 'normalized') {
      const lim = Math.max(
        3.2,
        Math.ceil(Math.max(...xs.map(Math.abs), ...ys.map(Math.abs)) + 0.8),
      )
      return { xMin: -lim, xMax: lim, yMin: -lim, yMax: lim }
    }
    const [bxMin, bxMax] = niceBound(Math.min(...xs), Math.max(...xs), 0.18)
    const [byMin, byMax] = niceBound(Math.min(...ys), Math.max(...ys), 0.25)
    return { xMin: bxMin, xMax: bxMax, yMin: byMin, yMax: byMax }
  }, [displayPoints, stage])

  const W = 620
  const H = 310
  const PAD_L = 52
  const PAD_R = 24
  const PAD_T = 22
  const PAD_B = 38
  const plotW = W - PAD_L - PAD_R
  const plotH = H - PAD_T - PAD_B

  const mapX = (x: number) => PAD_L + ((x - xMin) / (xMax - xMin)) * plotW
  const mapY = (y: number) => PAD_T + (1 - (y - yMin) / (yMax - yMin)) * plotH

  const originX = mapX(0)
  const originY = mapY(0)
  const meanPx = mapX(stats.meanX)
  const meanPy = mapY(stats.meanY)

  const xTicks = useMemo(() => {
    const count = 5
    return Array.from({ length: count }, (_, i) => xMin + (i / (count - 1)) * (xMax - xMin))
  }, [xMin, xMax])

  const yTicks = useMemo(() => {
    const count = 5
    return Array.from({ length: count }, (_, i) => yMin + (i / (count - 1)) * (yMax - yMin))
  }, [yMin, yMax])

  const handleRandomize = () => {
    setRawPoints(generateClusterPoints(40, Math.floor(Math.random() * 200000) + 17))
    setStage('raw')
    setGamma(1)
    setBeta(0)
  }

  const handleCenter = () => {
    setStage('centered')
    setGamma(1)
    setBeta(0)
  }

  const handleNormalize = () => {
    setStage('normalized')
  }

  return (
    <EditorialFrame className="bg-[#FAFAF8] p-4 sm:p-6">
      {/* Top status bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono text-[10.5px] uppercase tracking-[0.13em] text-[#666560]">
            interactive · 2d activation slice (m = 40)
          </div>
          <div className="mt-0.5 text-[15px] font-medium tracking-[-0.012em] text-[#0A0A09]">
            {STAGE_LABEL[stage]}
          </div>
        </div>

        <button
          type="button"
          onClick={handleRandomize}
          data-testid="bn-randomize"
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#0A0A09] ring-1 ring-black/[0.1] hover:bg-[#F2F2EE] transition-colors cursor-pointer"
        >
          <Shuffle className="h-3.5 w-3.5 text-[#575652]" aria-hidden="true" />
          <span>Randomize points</span>
        </button>
      </div>

      {/* Scatter plot surface */}
      <div className="rounded-xl bg-white p-2 sm:p-3 ring-1 ring-black/[0.06]">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label={STAGE_LABEL[stage]}
        >
          {/* Subtle gridlines */}
          {xTicks.map((t, i) => {
            const px = mapX(t)
            return (
              <g key={`xt-${i}`}>
                <line
                  x1={px}
                  y1={PAD_T}
                  x2={px}
                  y2={H - PAD_B}
                  stroke="#F1F1ED"
                  strokeWidth="1"
                />
                <text
                  x={px}
                  y={H - PAD_B + 17}
                  textAnchor="middle"
                  fill="#7A7974"
                  fontSize="10.5"
                  fontFamily="var(--font-ibm-plex-mono), ui-monospace, monospace"
                >
                  {formatTick(t)}
                </text>
              </g>
            )
          })}

          {yTicks.map((t, i) => {
            const py = mapY(t)
            return (
              <g key={`yt-${i}`}>
                <line
                  x1={PAD_L}
                  y1={py}
                  x2={W - PAD_R}
                  y2={py}
                  stroke="#F1F1ED"
                  strokeWidth="1"
                />
                <text
                  x={PAD_L - 8}
                  y={py + 3.5}
                  textAnchor="end"
                  fill="#7A7974"
                  fontSize="10.5"
                  fontFamily="var(--font-ibm-plex-mono), ui-monospace, monospace"
                >
                  {formatTick(t)}
                </text>
              </g>
            )
          })}

          {/* Coordinate axes at x = 0 and y = 0 */}
          <line
            x1={originX}
            y1={PAD_T}
            x2={originX}
            y2={H - PAD_B}
            stroke="#C7C6C0"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />
          <line
            x1={PAD_L}
            y1={originY}
            x2={W - PAD_R}
            y2={originY}
            stroke="#C7C6C0"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />

          {/* 1-sigma ellipse centered at the batch mean */}
          <motion.ellipse
            animate={{
              cx: meanPx,
              cy: meanPy,
              rx: Math.max(2, (stats.stdX / (xMax - xMin)) * plotW),
              ry: Math.max(2, (stats.stdY / (yMax - yMin)) * plotH),
            }}
            transition={{ type: 'spring', stiffness: 170, damping: 24 }}
            fill={stage === 'normalized' ? 'rgba(15, 118, 110, 0.08)' : 'rgba(29, 78, 216, 0.06)'}
            stroke={stage === 'normalized' ? '#0F766E' : '#1D4ED8'}
            strokeOpacity="0.45"
            strokeWidth="1.25"
            strokeDasharray="4 3"
          />

          {/* Data points */}
          {displayPoints.map((pt) => (
            <motion.circle
              key={pt.id}
              animate={{ cx: mapX(pt.x), cy: mapY(pt.y) }}
              transition={{ type: 'spring', stiffness: 190, damping: 24 }}
              r={4.2}
              fill={stage === 'normalized' ? '#0F766E' : '#1D4ED8'}
              fillOpacity={0.78}
              stroke="#FFFFFF"
              strokeWidth={1.1}
            />
          ))}

          {/* Batch mean crosshair */}
          <motion.g
            animate={{ x: meanPx, y: meanPy }}
            transition={{ type: 'spring', stiffness: 190, damping: 24 }}
          >
            <circle r={5.5} fill="#FFFFFF" stroke="#0A0A09" strokeWidth={1.75} />
            <circle r={2} fill="#0A0A09" />
          </motion.g>

          {/* Axis captions */}
          <text
            x={PAD_L + plotW / 2}
            y={H - 4}
            textAnchor="middle"
            fill="#666560"
            fontSize="10.5"
            fontFamily="var(--font-ibm-plex-mono), ui-monospace, monospace"
          >
            dimension x₁
          </text>
          <text
            x={14}
            y={PAD_T + plotH / 2}
            textAnchor="middle"
            fill="#666560"
            fontSize="10.5"
            fontFamily="var(--font-ibm-plex-mono), ui-monospace, monospace"
            transform={`rotate(-90 14 ${PAD_T + plotH / 2})`}
          >
            dimension x₂
          </text>
        </svg>

        {/* Live moment telemetry strip */}
        <div
          className="mt-2 rounded-lg bg-[#F7F7F5] px-3.5 py-2.5 grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-[11.5px] tabular-nums"
          data-testid="bn-stats"
        >
          <div>
            <span className="text-[#7A7974]">μ₁ </span>
            <span className="font-medium text-[#0A0A09]" data-testid="bn-mean-x">
              {stats.meanX.toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-[#7A7974]">μ₂ </span>
            <span className="font-medium text-[#0A0A09]" data-testid="bn-mean-y">
              {stats.meanY.toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-[#7A7974]">σ₁ </span>
            <span className="font-medium text-[#0A0A09]" data-testid="bn-std-x">
              {stats.stdX.toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-[#7A7974]">σ₂ </span>
            <span className="font-medium text-[#0A0A09]" data-testid="bn-std-y">
              {stats.stdY.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Step 1 & Step 2 cards */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="rounded-xl bg-white p-4 sm:p-5 ring-1 ring-black/[0.06] flex flex-col justify-between">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.13em] text-[#666560]">
              step 01
            </div>
            <h3 className="mt-1 text-[15.5px] font-medium tracking-[-0.014em] text-[#0A0A09]">
              Subtract the mean
            </h3>
            <div className="mt-2.5 space-y-1.5 text-[13.5px] leading-[1.6] text-[#575652]">
              <div>
                Batch mean:{' '}
                <M expr="\mu_B \leftarrow \frac{1}{m}\sum_{i=1}^{m} x_i" />
              </div>
              <div>
                Center:{' '}
                <M expr="\hat{x}_i \leftarrow x_i - \mu_B" />
              </div>
              <p className="pt-1 text-[13px] text-[#575652]">
                Subtracting the batch mean shifts the cloud directly onto the origin{' '}
                <span className="font-mono text-[12px] text-[#0A0A09]">(0, 0)</span>.
                Watch the axes and crosshair move.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCenter}
            disabled={stage !== 'raw'}
            data-testid="bn-center"
            className="mt-4 w-full rounded-xl px-4 py-2.5 text-[13px] font-medium transition-colors cursor-pointer disabled:cursor-not-allowed bg-[#0A0A09] text-white hover:bg-[#262624] disabled:bg-[#EBEBE6] disabled:text-[#8C8B85]"
          >
            {stage === 'raw' ? 'Center around zero' : 'Centered ✓'}
          </button>
        </div>

        <div className="rounded-xl bg-white p-4 sm:p-5 ring-1 ring-black/[0.06] flex flex-col justify-between">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.13em] text-[#666560]">
              step 02
            </div>
            <h3 className="mt-1 text-[15.5px] font-medium tracking-[-0.014em] text-[#0A0A09]">
              Normalize the variance
            </h3>
            <div className="mt-2.5 space-y-1.5 text-[13.5px] leading-[1.6] text-[#575652]">
              <div>
                Variance:{' '}
                <M expr="\sigma_B^2 \leftarrow \frac{1}{m}\sum_{i=1}^{m}(x_i - \mu_B)^2" />
              </div>
              <div>
                Scale:{' '}
                <M expr="\hat{x}_i \leftarrow \frac{x_i - \mu_B}{\sqrt{\sigma_B^2 + \epsilon}}" />
              </div>
              <p className="pt-1 text-[13px] text-[#575652]">
                Dividing by the standard deviation rescales every axis to unit variance
                (<M expr="\epsilon" /> prevents division by zero).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNormalize}
            disabled={stage !== 'centered'}
            data-testid="bn-normalize"
            className="mt-4 w-full rounded-xl px-4 py-2.5 text-[13px] font-medium transition-colors cursor-pointer disabled:cursor-not-allowed bg-[#0F766E] text-white hover:bg-[#0D635D] disabled:bg-[#EBEBE6] disabled:text-[#8C8B85]"
          >
            {stage === 'normalized'
              ? 'Normalized (σ = 1) ✓'
              : stage === 'centered'
                ? 'Normalize variance'
                : 'Complete Step 1 first'}
          </button>
        </div>
      </div>

      {/* Optional Step 3 learnable affine sliders once normalized */}
      {stage === 'normalized' && (
        <div className="mt-3.5 rounded-xl bg-white p-4 ring-1 ring-black/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="text-[13px] font-medium text-[#0A0A09]">
              Optional: try the learnable affine step{' '}
              <M expr="y_i = \gamma \hat{x}_i + \beta" />
            </div>
            {(gamma !== 1 || beta !== 0) && (
              <button
                type="button"
                onClick={() => {
                  setGamma(1)
                  setBeta(0)
                }}
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[#666560] hover:text-[#0A0A09] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                reset γ, β
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 text-[12px] text-[#575652]">
              <span className="flex justify-between font-mono tabular-nums">
                <span>scale γ</span>
                <span className="text-[#0A0A09] font-medium">{gamma.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={0.3}
                max={2.0}
                step={0.05}
                value={gamma}
                onChange={(e) => setGamma(parseFloat(e.target.value))}
                className="accent-[#0F766E] cursor-pointer"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[12px] text-[#575652]">
              <span className="flex justify-between font-mono tabular-nums">
                <span>shift β</span>
                <span className="text-[#0A0A09] font-medium">{beta.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={-1.5}
                max={1.5}
                step={0.05}
                value={beta}
                onChange={(e) => setBeta(parseFloat(e.target.value))}
                className="accent-[#0F766E] cursor-pointer"
              />
            </label>
          </div>
        </div>
      )}
    </EditorialFrame>
  )
}

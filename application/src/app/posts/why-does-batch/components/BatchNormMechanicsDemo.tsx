'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { M } from '@/components/Math'
import {
  centerPoints,
  generateClusterPoints,
  normalizePoints,
  type Point2D,
} from '../lib/math-utils'

type Stage = 'raw' | 'centered' | 'normalized'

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

  const displayPoints = useMemo(() => {
    if (stage === 'raw') return rawPoints
    if (stage === 'centered') return centerPoints(rawPoints)
    return normalizePoints(rawPoints)
  }, [rawPoints, stage])

  const { xMin, xMax, yMin, yMax } = useMemo(() => {
    const xs = displayPoints.map((p) => p.x)
    const ys = displayPoints.map((p) => p.y)
    if (stage === 'normalized') {
      const lim = Math.max(
        3,
        Math.ceil(Math.max(...xs.map(Math.abs), ...ys.map(Math.abs)) + 0.6),
      )
      return { xMin: -lim, xMax: lim, yMin: -lim, yMax: lim }
    }
    const [bxMin, bxMax] = niceBound(Math.min(...xs), Math.max(...xs), 0.18)
    const [byMin, byMax] = niceBound(Math.min(...ys), Math.max(...ys), 0.25)
    return { xMin: bxMin, xMax: bxMax, yMin: byMin, yMax: byMax }
  }, [displayPoints, stage])

  const W = 620
  const H = 300
  const PAD_L = 48
  const PAD_R = 20
  const PAD_T = 18
  const PAD_B = 34
  const plotW = W - PAD_L - PAD_R
  const plotH = H - PAD_T - PAD_B

  const mapX = (x: number) => PAD_L + ((x - xMin) / (xMax - xMin)) * plotW
  const mapY = (y: number) => PAD_T + (1 - (y - yMin) / (yMax - yMin)) * plotH

  const originX = mapX(0)
  const originY = mapY(0)

  const xTicks = useMemo(
    () => Array.from({ length: 5 }, (_, i) => xMin + (i / 4) * (xMax - xMin)),
    [xMin, xMax],
  )
  const yTicks = useMemo(
    () => Array.from({ length: 5 }, (_, i) => yMin + (i / 4) * (yMax - yMin)),
    [yMin, yMax],
  )

  const handleRandomize = () => {
    setRawPoints(generateClusterPoints(40, Math.floor(Math.random() * 200000) + 17))
    setStage('raw')
  }

  return (
    <div className="w-full">
      {/* Clean scatter plot directly on white */}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block select-none bg-white"
        role="img"
        aria-label="2D scatter plot of mini-batch activations"
      >
        {/* Gridlines & ticks */}
        {xTicks.map((t, i) => {
          const px = mapX(t)
          return (
            <g key={`xt-${i}`}>
              <line
                x1={px}
                y1={PAD_T}
                x2={px}
                y2={H - PAD_B}
                stroke="#EAEAEA"
                strokeWidth="1"
              />
              <text
                x={px}
                y={H - PAD_B + 17}
                textAnchor="middle"
                fill="#666666"
                fontSize="11"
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
                stroke="#EAEAEA"
                strokeWidth="1"
              />
              <text
                x={PAD_L - 8}
                y={py + 4}
                textAnchor="end"
                fill="#666666"
                fontSize="11"
                fontFamily="var(--font-ibm-plex-mono), ui-monospace, monospace"
              >
                {formatTick(t)}
              </text>
            </g>
          )
        })}

        {/* Plot border */}
        <rect
          x={PAD_L}
          y={PAD_T}
          width={plotW}
          height={plotH}
          fill="none"
          stroke="#CCCCCC"
          strokeWidth="1"
        />

        {/* Zero axes */}
        <line
          x1={originX}
          y1={PAD_T}
          x2={originX}
          y2={H - PAD_B}
          stroke="#888888"
          strokeWidth="1"
        />
        <line
          x1={PAD_L}
          y1={originY}
          x2={W - PAD_R}
          y2={originY}
          stroke="#888888"
          strokeWidth="1"
        />

        {/* Points */}
        {displayPoints.map((pt) => (
          <motion.circle
            key={pt.id}
            animate={{ cx: mapX(pt.x), cy: mapY(pt.y) }}
            transition={{ type: 'spring', stiffness: 180, damping: 24 }}
            r={4}
            fill="#1f77b4"
            fillOpacity={0.8}
          />
        ))}
      </svg>

      {/* Full-width Randomize button — matching 2019 layout */}
      <div className="mt-3">
        <button
          type="button"
          onClick={handleRandomize}
          data-testid="bn-randomize"
          className="w-full rounded-md border border-black/[0.15] bg-[#F7F7F5] px-4 py-2 text-[14px] font-medium text-neutral-900 hover:bg-[#EFEFEA] transition-colors cursor-pointer"
        >
          Randomize the Data Points
        </button>
      </div>

      {/* Step 1 & Step 2 flat bordered cards — matching 2019 structure & copy */}
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-md border border-black/[0.1] bg-white p-4 flex flex-col justify-between">
          <div>
            <h4 className="text-[15px] font-semibold text-neutral-950">
              Step 1: Subtract the mean
            </h4>
            <div className="mt-2.5 space-y-2 text-[13.5px] leading-[1.55] text-[#282828]">
              <p>
                Calculate batch mean:{' '}
                <M expr="\mu_B \leftarrow \frac{1}{m}\sum x_i" />
              </p>
              <p>
                Subtract the mean: <M expr="\hat{x}_i \leftarrow x_i - \mu_B" />
              </p>
              <p className="text-[#555555]">
                Subtracting the mean will center the data around zero. Click the
                button to demonstrate the effect.
              </p>
              <p className="text-[#555555]">
                Make sure to randomize the data if you want to subtract the mean
                again. Pay attention to the axes.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStage('centered')}
            disabled={stage !== 'raw'}
            data-testid="bn-center"
            className="mt-4 w-full rounded-md border border-black/[0.15] bg-white px-4 py-1.5 text-[13.5px] font-medium text-neutral-900 hover:bg-[#F3F3F2] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            Center
          </button>
        </div>

        <div className="rounded-md border border-black/[0.1] bg-white p-4 flex flex-col justify-between">
          <div>
            <h4 className="text-[15px] font-semibold text-neutral-950">
              Step 2: Normalize the Variance
            </h4>
            <div className="mt-2.5 space-y-2 text-[13.5px] leading-[1.55] text-[#282828]">
              <p>
                Calculate Variance:{' '}
                <M expr="\sigma_B^2 \leftarrow \frac{1}{m}\sum (x_i - \mu_B)^2" />
              </p>
              <p>
                Subtract the mean, divide by standard deviation:{' '}
                <M expr="\hat{x}_i \leftarrow \frac{x_i - \mu_B}{\sqrt{\sigma_B^2 + \epsilon}}" />
              </p>
              <p className="text-[#555555]">
                Subtracting the mean and dividing by the square root of
                variance, which is basically standard deviation, will normalize
                the data variance. Here, <M expr="\epsilon" /> is a negligibly
                small number added to avoid division by zero. Click the button,
                pay attention to the axes.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStage('normalized')}
            disabled={stage !== 'centered'}
            data-testid="bn-normalize"
            className="mt-4 w-full rounded-md border border-black/[0.15] bg-white px-4 py-1.5 text-[13.5px] font-medium text-neutral-900 hover:bg-[#F3F3F2] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            Normalize
          </button>
        </div>
      </div>
    </div>
  )
}

'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'

const PASSES = [
  {
    title: 'Pass 1 · Starting from stock baseline',
    body: 'Built a fast live GPU kernel verifier (~6× faster grading) and shipped the first 6 custom GPU kernels.',
    color: '#757570',
  },
  {
    title: 'Pass 2 · 2× single-token decode',
    body: 'Trained only 96 of 3,072 experts (~99.9% frozen), reached 13 kernels, and added lossless self-speculative decoding.',
    color: '#4A4945',
  },
  {
    title: 'Pass 3 · 40 GiB less memory',
    body: '20 kernels plus activation recomputation cut peak VRAM from 128 to 88 GiB (rescuing 96 GB GPUs) and sped up batched decode 1.92×.',
    color: '#141413',
  },
  {
    title: 'Pass 4 · 2.19× faster training',
    body: 'Scaled to 192 trained experts and landed 26 default-on GPU kernels, pushing H200 training from 1.79× to 2.19×.',
    color: '#1D4ED8',
  },
]

const BLUE = '#1D4ED8'
const GRAY = '#8E8D87'

// Geometry in CSS pixels. `t` counts turns: pass k (from 0) starts on the left at t = k, passes in
// front, reaches its numbered stop on the right at t = k + 0.5, then runs behind to the next pass.
const WIDTH = 376
const HEIGHT = 528
const CENTER = 188
const RADIUS = 172
const TILT = 0.35
const PITCH = 108
const TOP_STOP = 66
const FLOOR = TOP_STOP + 3.3 * PITCH
const TEXT_LEFT = 446

type Point = [number, number]

/**
 * Width is training time per token. The two constants make the third turn 1.79× narrower than the
 * first and the fourth 2.19× narrower, as measured; only the second turn is interpolated.
 */
const radius = (t: number) => RADIUS * Math.exp(-0.3643 * t + 0.0297 * t * t)

/** Eases off the floor, then rises one PITCH per turn. */
const climb = (t: number) => PITCH * (t < 0.4 ? 1.25 * t * t : t - 0.2)

const floorPoint = (t: number): Point => [
  CENTER - radius(t) * Math.cos(2 * Math.PI * t),
  FLOOR + TILT * radius(t) * Math.sin(2 * Math.PI * t),
]

const coilPoint = (t: number): Point => {
  const [x, y] = floorPoint(t)
  return [x, y - climb(t)]
}

/**
 * A coil point to attach other marks to. Rounded, because the last digits of sin and exp differ
 * between the server and some browsers, and React reports that as a hydration error.
 */
const anchor = (t: number): Point => {
  const [x, y] = coilPoint(t)
  return [+x.toFixed(2), +y.toFixed(2)]
}

/** Pixels moved per turn, in x and y. */
const velocity = (t: number): Point => {
  const [x0, y0] = coilPoint(t - 0.001)
  const [x1, y1] = coilPoint(t + 0.001)
  return [(x1 - x0) / 0.002, (y1 - y0) / 0.002]
}

/** The point `ahead` px along the coil's direction at t and `side` px off to its right. */
const beside = (t: number, ahead: number, side: number): Point => {
  const [x, y] = coilPoint(t)
  const [vx, vy] = velocity(t)
  const speed = Math.hypot(vx, vy)
  return [x + (vx * ahead - vy * side) / speed, y + (vy * ahead + vx * side) / speed]
}

/** Advances t by `px` along the coil. */
const forward = (t: number, px: number) => t + px / Math.hypot(...velocity(t))

const sample = (from: number, to: number, steps: number, at: (t: number) => Point) =>
  Array.from({ length: steps + 1 }, (_, i) => at(from + ((to - from) * i) / steps))

const path = (points: Point[]) =>
  'M' + points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')

/** Line weight grows a little every turn. */
const weight = (t: number) => 2.2 * 2.1 ** ((t - 0.25) / 3)

/** A stretch of coil as one filled shape, thicker in front and thinner behind. */
const ribbon = (from: number, to: number, margin = 0) => {
  const half = (t: number) =>
    (weight(t) * Math.max(0.4, 0.95 + 0.7 * Math.sin(2 * Math.PI * t))) / 2 + margin
  return (
    path([
      ...sample(from, to, 48, (t) => beside(t, 0, half(t))),
      ...sample(to, from, 48, (t) => beside(t, 0, -half(t))),
    ]) + 'Z'
  )
}

/** Where the arrowhead sits in each turn: early enough that none of them touch another line. */
const ARROW = 0.14

const TURNS = PASSES.map((_, k) => {
  const arrow = k + ARROW
  const length = 6.5 + 1.3 * weight(arrow)
  const barb = 2.7 + 0.8 * weight(arrow)
  return {
    stop: anchor(k + 0.5),
    // The ribbon pauses for a few pixels after the arrowhead, so its tip stays sharp.
    front: [
      ribbon(k, forward(arrow, length * 0.3)),
      path([
        beside(arrow, length, 0),
        beside(arrow, 0, -barb),
        beside(arrow, length * 0.24, 0),
        beside(arrow, 0, barb),
      ]) + 'Z',
      ribbon(forward(arrow, length + 3.5), k + 0.5),
    ].join(''),
    back: ribbon(k + 0.5, k + 1),
    clearance: ribbon(k && k + 0.07, k + 0.5, 3.2),
    line: path(sample(k, Math.min(k + 1, 3.5), 64, coilPoint)),
  }
})

const FLOOR_EDGE = RADIUS * 1.05
const BOTTOM_BRACKET = FLOOR + FLOOR_EDGE * TILT + 18
const TOP_BRACKET = TOP_STOP - 36

function Bracket({ from, to, y, color }: { from: number; to: number; y: number; color: string }) {
  return (
    <path
      d={`M${from} ${y - 5}v10M${to} ${y - 5}v10M${from} ${y}H${to}`}
      stroke={color}
      shapeRendering="crispEdges"
    />
  )
}

export function SelfAccelerationSpiral() {
  const [active, setActive] = useState<number | null>(null)
  const fade = (k: number) =>
    cn('transition-opacity duration-200', active !== null && active !== k && 'opacity-20')
  const highlight = (k: number) => ({
    onMouseEnter: () => setActive(k),
    onMouseLeave: () => setActive(null),
  })

  const [startX, startY] = anchor(0)
  const [firstX, firstY] = anchor(0.5)
  const [topLeftX, topLeftY] = anchor(3)
  const [topRightX, topRightY] = anchor(3.5)

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        fill="none"
        role="img"
        aria-label="A spiral that climbs from the stock baseline through four numbered passes, narrowing as it goes. The third turn is 1.79 times narrower than the first and the fourth 2.19 times."
        className="block w-full select-none overflow-visible md:w-[376px]"
      >
        <defs>
          <radialGradient id="spiral-floor">
            <stop stopColor="#141413" stopOpacity="0.07" />
            <stop offset="0.7" stopColor="#141413" stopOpacity="0.025" />
            <stop offset="1" stopColor="#141413" stopOpacity="0" />
          </radialGradient>
          {PASSES.slice(0, 3).map(({ color }, k) => {
            const [left] = anchor(k + 1)
            const [right] = anchor(k + 0.5)
            return (
              <linearGradient key={k} id={`spiral-back-${k}`} gradientUnits="userSpaceOnUse" x1={left} x2={right}>
                {[1, 0.94, 0.88, 0.81, 0.75, 0.69, 0.62, 0.56, 0.5].map((turn) => (
                  <stop
                    key={turn}
                    offset={((coilPoint(k + turn)[0] - left) / (right - left)).toFixed(3)}
                    stopColor={color}
                    stopOpacity={(1 + 0.62 * Math.sin(2 * Math.PI * turn)).toFixed(3)}
                  />
                ))}
              </linearGradient>
            )
          })}
          <mask id="spiral-behind" maskUnits="userSpaceOnUse" x="0" y="0" width={WIDTH} height={HEIGHT}>
            <rect width={WIDTH} height={HEIGHT} fill="#fff" />
            {TURNS.map((turn, k) => (
              <path key={k} d={turn.clearance} fill="#000" />
            ))}
          </mask>
        </defs>

        <ellipse
          cx={CENTER}
          cy={FLOOR}
          rx={FLOOR_EDGE}
          ry={FLOOR_EDGE * TILT}
          fill="url(#spiral-floor)"
          stroke="#EDEDE9"
        />
        <circle cx={CENTER} cy={FLOOR} r="2" fill={GRAY} />

        {/* Everything the front of the coil passes over, cut away around it */}
        <g mask="url(#spiral-behind)">
          <path d={path(sample(0, 3, 300, floorPoint))} stroke={GRAY} strokeOpacity="0.45" />
          <path d={path(sample(3, 3.5, 64, floorPoint))} stroke={BLUE} strokeOpacity="0.85" strokeWidth="1.5" />
          <path d={`M${CENTER} ${FLOOR}V${TOP_STOP - 24}`} stroke={GRAY} strokeOpacity="0.45" />
          <path
            d={`M${topLeftX} ${FLOOR}V${topLeftY}M${topRightX} ${FLOOR}V${topRightY}`}
            stroke={BLUE}
            strokeOpacity="0.45"
            strokeDasharray="2 3"
          />
          {TURNS.slice(0, 3).map((turn, k) => (
            <path key={k} d={turn.back} fill={`url(#spiral-back-${k})`} className={fade(k)} />
          ))}
        </g>

        <path
          d={`M${startX} ${startY}V${BOTTOM_BRACKET}M${firstX} ${firstY}V${BOTTOM_BRACKET}`}
          stroke={GRAY}
          strokeOpacity="0.75"
          strokeDasharray="2 3"
        />
        <Bracket from={startX} to={firstX} y={BOTTOM_BRACKET} color="#575652" />
        <text
          x={(startX + firstX) / 2}
          y={BOTTOM_BRACKET + 20}
          textAnchor="middle"
          fill="#575652"
          className="font-mono text-[12.5px] md:text-[11.5px]"
        >
          1.0× starting speed
        </text>
        <Bracket from={topLeftX} to={topRightX} y={TOP_BRACKET} color={BLUE} />
        <text
          x={(topLeftX + topRightX) / 2}
          y={TOP_BRACKET - 11}
          textAnchor="middle"
          fill={BLUE}
          className="font-mono text-[12.5px] font-medium md:text-[11.5px]"
        >
          2.19× faster training
        </text>

        {TURNS.map(({ stop: [x, y], front }, k) => (
          <g key={k}>
            <g className={fade(k)}>
              <path
                d={`M${x + 15} ${y}H${TEXT_LEFT - 14}`}
                stroke={k === 3 ? BLUE : '#C9C8C3'}
                strokeOpacity={k === 3 ? 0.5 : 1}
                className="max-md:hidden"
              />
              <path d={front} fill={PASSES[k].color} />
            </g>
            <circle cx={x} cy={y} r="11.5" fill="#fff" />
            <g className={fade(k)}>
              <circle cx={x} cy={y} r="9" fill={PASSES[k].color} />
              <text x={x} y={y} dy="0.36em" textAnchor="middle" fill="#fff" className="text-[11px] font-semibold">
                {k + 1}
              </text>
            </g>
          </g>
        ))}
        <circle cx={startX} cy={startY} r="3.6" fill="#fff" stroke={PASSES[0].color} strokeWidth="1.6" />

        {TURNS.map((turn, k) => (
          <path key={k} d={turn.line} stroke="transparent" strokeWidth="24" pointerEvents="stroke" {...highlight(k)} />
        ))}
      </svg>

      <ol
        className="mt-6 space-y-4 md:absolute md:inset-y-0 md:right-0 md:mt-0 md:space-y-0"
        style={{ left: TEXT_LEFT }}
      >
        {PASSES.map(({ title, body }, k) => (
          <li key={title} className="md:absolute md:inset-x-0" style={{ top: TURNS[k].stop[1] - 11 }}>
            <button
              type="button"
              className={cn(
                'block w-full cursor-default rounded-sm text-left transition-opacity duration-200',
                active !== null && active !== k && 'opacity-40'
              )}
              onFocus={() => setActive(k)}
              onBlur={() => setActive(null)}
              {...highlight(k)}
            >
              <span
                className={cn(
                  'block text-[14.5px] font-medium leading-[22px] tracking-[-0.01em]',
                  k === 3 ? 'text-[#1D4ED8]' : 'text-neutral-950'
                )}
              >
                {title}
              </span>
              <span className="mt-1 block text-pretty text-[13px] leading-5 text-[#575652]">{body}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

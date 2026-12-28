'use client'

import React, { useEffect, useRef, useState } from 'react'

const PASSES = [
  {
    k: 3,
    title: 'Pass 4 · 2.19× faster training',
    desc: 'Scaled to 192 trained experts and landed 26 default-on GPU kernels, pushing H200 training from 1.79× to 2.19×.',
    accent: true,
  },
  {
    k: 2,
    title: 'Pass 3 · 40 GiB less memory',
    desc: '20 kernels plus activation recomputation cut peak VRAM from 128 to 88 GiB (rescuing 96 GB GPUs) and sped up batched decode 1.92×.',
    accent: false,
  },
  {
    k: 1,
    title: 'Pass 2 · 2× single-token decode',
    desc: 'Trained only 96 of 3,072 experts (~99.9% frozen), reached 13 kernels, and added lossless self-speculative decoding.',
    accent: false,
  },
  {
    k: 0,
    title: 'Pass 1 · Starting from stock baseline',
    desc: 'Built a fast live GPU kernel verifier (~6× faster grading) and shipped the first 6 custom GPU kernels.',
    accent: false,
  },
] as const

const LOOK = [
  { c: '#8E8D87', w: 2.2 },
  { c: '#575652', w: 2.8 },
  { c: '#141413', w: 3.6 },
  { c: '#1D4ED8', w: 4.6 },
] as const

const PAPER = '#FFFFFF'
const INK = '#141413'
const INK_2 = '#575652'
const INK_3 = '#8E8D87'
const HAIR = '#E5E7EB'
const HAIR_2 = '#F1F1EE'
const ACCENT = '#1D4ED8'

const SVG_HEIGHT = 560

export function SelfAccelerationSpiral() {
  const gridRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const titleRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null])
  const [hovered, setHovered] = useState<number>(-1)
  const hoveredRef = useRef(-1)
  hoveredRef.current = hovered

  useEffect(() => {
    const svg = svgRef.current
    const grid = gridRef.current
    if (!svg || !grid) return

    const NS = 'http://www.w3.org/2000/svg'
    const TAU = 2 * Math.PI
    const f = (v: number) => v.toFixed(1)

    function el(
      tag: string,
      attrs: Record<string, string | number>,
      parent: Element,
      style?: Record<string, string | number>,
      txt?: string
    ) {
      const e = document.createElementNS(NS, tag)
      for (const k in attrs) e.setAttribute(k, String(attrs[k]))
      if (style) {
        for (const s in style) {
          ;(e as SVGElement).style.setProperty(
            s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()),
            String(style[s])
          )
        }
      }
      if (txt) e.textContent = txt
      parent.appendChild(e)
      return e
    }

    let coilGroups: [Element, Element][] = []
    let lastWidth = -1

    function applyHover(k: number) {
      coilGroups.forEach(([gb, gf], i) => {
        const dim = k >= 0 && i !== k
        ;(gb as SVGElement).style.opacity = dim ? '0.18' : '1'
        ;(gf as SVGElement).style.opacity = dim ? '0.18' : '1'
      })
    }

    function draw() {
      if (!svg) return
      const W = Math.round(svg.getBoundingClientRect().width)
      const H = SVG_HEIGHT
      if (!W || W === lastWidth) return
      lastWidth = W
      const top = svg.getBoundingClientRect().top

      const fallback = [335, 246, 157, 68]
      const isStacked = window.innerWidth < 768
      const lv: number[] = [0, 1, 2, 3].map((k) => {
        if (isStacked) return fallback[k]
        const node = titleRefs.current[k]
        if (!node) return fallback[k]
        const r = node.getBoundingClientRect()
        const y = r.top + r.height / 2 - top
        return Math.max(62, Math.min(350, y))
      })

      svg.setAttribute('width', String(W))
      svg.setAttribute('height', String(H))
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
      while (svg.firstChild) svg.removeChild(svg.firstChild)

      const cx = W * 0.5
      const R0 = Math.min(W * 0.42, 180)
      const Q = 0.66
      const E = 0.34

      const rx = (t: number) => R0 * Math.pow(Q, t)
      const ry = (t: number) => rx(t) * E
      const Y = (t: number) => {
        const s = t - 0.5
        const i = Math.max(0, Math.min(2, Math.floor(s)))
        return lv[i] + (lv[i + 1] - lv[i]) * (s - i)
      }
      const ang = (t: number) => Math.PI - TAU * t
      const depth = (t: number) => Math.sin(ang(t))
      const pt = (t: number): [number, number] => {
        const a = ang(t)
        return [cx + rx(t) * Math.cos(a), Y(t) + ry(t) * Math.sin(a)]
      }
      const width = (L: (typeof LOOK)[number], t: number) =>
        L.w * Math.max(0.4, 0.95 + 0.7 * depth(t))

      function ribbon(
        t0: number,
        t1: number,
        L: (typeof LOOK)[number],
        g: Element,
        halo: boolean
      ) {
        const n = Math.max(8, Math.round((t1 - t0) * 90))
        for (let i = 0; i < n; i++) {
          const a = t0 + ((t1 - t0) * i) / n
          const b = t0 + ((t1 - t0) * (i + 1)) / n
          const m = (a + b) / 2
          const p = pt(a)
          const q = pt(b)
          const d = depth(m)
          const c =
            d >= 0
              ? L.c
              : `color-mix(in srgb, ${L.c} ${Math.round(100 - 62 * -d)}%, ${PAPER})`
          el(
            'line',
            { x1: f(p[0]), y1: f(p[1]), x2: f(q[0]), y2: f(q[1]) },
            g,
            {
              stroke: halo ? PAPER : c,
              strokeWidth: f(width(L, m) + (halo ? 7 : 0)),
              strokeLinecap: 'round',
            }
          )
        }
      }

      function hit(t0: number, t1: number, g: Element) {
        let d = ''
        for (let i = 0; i <= 40; i++) {
          const p = pt(t0 + ((t1 - t0) * i) / 40)
          d += (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1])
        }
        el(
          'path',
          { d, fill: 'none' },
          g,
          { stroke: 'transparent', strokeWidth: 20, pointerEvents: 'stroke', cursor: 'pointer' }
        )
      }

      function arrow(
        t: number,
        L: (typeof LOOK)[number],
        g: Element,
        s: number,
        c?: string
      ) {
        const p = pt(t)
        const q0 = pt(t - 0.003)
        const q1 = pt(t + 0.003)
        let ux = q1[0] - q0[0]
        let uy = q1[1] - q0[1]
        const m = Math.hypot(ux, uy) || 1
        ux /= m
        uy /= m
        const a = (5.5 + 1.5 * L.w) * s
        const b = (3 + 0.9 * L.w) * s
        const bx = p[0] - ux * a * 0.5
        const by = p[1] - uy * a * 0.5
        el(
          'path',
          {
            d: `M${f(p[0] + ux * a * 0.5)} ${f(p[1] + uy * a * 0.5)}L${f(bx - uy * b)} ${f(
              by + ux * b
            )}L${f(bx + uy * b)} ${f(by - ux * b)}Z`,
          },
          g,
          { fill: c || L.c }
        )
      }

      function caliper(x0: number, x1: number, y: number, c: string, g: Element) {
        el('line', { x1: f(x0), y1: f(y), x2: f(x1), y2: f(y) }, g, { stroke: c, strokeWidth: 1 })
        ;[x0, x1].forEach((x) =>
          el('line', { x1: f(x), y1: f(y - 5), x2: f(x), y2: f(y + 5) }, g, {
            stroke: c,
            strokeWidth: 1,
          })
        )
      }

      const apex = Y(3.5)
      const yF = Math.min(pt(0.25)[1] + ry(0) * 0.55 + 24, H - ry(0) - 96)
      const floor = el('g', {}, svg)
      const back = el('g', {}, svg)
      const mid = el('g', {}, svg)
      const front = el('g', {}, svg)

      const defs = el('defs', {}, svg)
      const gr = el('radialGradient', { id: 'sp-shadow-hero' }, defs)
      el('stop', { offset: '0' }, gr, { stopColor: INK, stopOpacity: 0.07 })
      el('stop', { offset: '0.7' }, gr, { stopColor: INK, stopOpacity: 0.025 })
      el('stop', { offset: '1' }, gr, { stopColor: INK, stopOpacity: 0 })

      el(
        'ellipse',
        { cx: f(cx), cy: f(yF), rx: f(rx(0) * 1.06), ry: f(ry(0) * 1.06), fill: 'url(#sp-shadow-hero)' },
        floor
      )
      el(
        'ellipse',
        { cx: f(cx), cy: f(yF), rx: f(rx(0) * 1.06), ry: f(ry(0) * 1.06), fill: 'none' },
        floor,
        { stroke: HAIR_2, strokeWidth: 1 }
      )

      function shadowPath(t0: number, t1: number) {
        let d = ''
        const n = Math.round((t1 - t0) * 240)
        for (let i = 0; i <= n; i++) {
          const t = t0 + ((t1 - t0) * i) / n
          const a = ang(t)
          d += (i ? 'L' : 'M') + f(cx + rx(t) * Math.cos(a)) + ' ' + f(yF + ry(t) * Math.sin(a))
        }
        return d
      }
      el('path', { d: shadowPath(0, 3), fill: 'none' }, floor, {
        stroke: INK_3,
        strokeOpacity: 0.48,
        strokeWidth: 1,
      })
      el('path', { d: shadowPath(3, 3.5), fill: 'none' }, floor, {
        stroke: ACCENT,
        strokeOpacity: 0.85,
        strokeWidth: 1.5,
      })
      el('circle', { cx: f(cx), cy: f(yF), r: 2.2 }, floor, { fill: INK_3 })

      const floorTop = yF - ry(0) * 1.06
      function vline(x: number, y0: number, y1: number, st: Record<string, string | number>) {
        const t = Math.min(y0, y1)
        const b = Math.min(Math.max(y0, y1), floorTop)
        if (b > t) {
          el('line', { x1: f(x), y1: f(t), x2: f(x), y2: f(b) }, mid, {
            stroke: PAPER,
            strokeWidth: 4,
          })
        }
        el('line', { x1: f(x), y1: f(y0), x2: f(x), y2: f(y1) }, mid, st)
      }

      vline(cx, yF - 3, apex - ry(3) - 4, { stroke: INK_3, strokeOpacity: 0.5, strokeWidth: 1 })
      const drop = { stroke: INK_3, strokeOpacity: 0.6, strokeWidth: 1, strokeDasharray: '2 3' }
      vline(cx - rx(0), pt(0)[1] + 5, yF, drop)
      vline(cx + rx(0.5), pt(0.5)[1] + 8, yF, drop)
      const dropA = { stroke: ACCENT, strokeOpacity: 0.3, strokeWidth: 1, strokeDasharray: '2 3' }
      vline(cx - rx(3), pt(3)[1] + 6, yF, dropA)
      vline(cx + rx(3.5), pt(3.5)[1] + 10, yF, dropA)

      coilGroups = LOOK.map((L, k) => {
        const gb = el('g', { 'data-k': k }, back, { transition: 'opacity 180ms ease' })
        const gf = el('g', { 'data-k': k }, front, { transition: 'opacity 180ms ease' })
        if (k < 3) {
          ribbon(k + 0.5, k + 1, L, gb, true)
          ribbon(k + 0.5, k + 1, L, gb, false)
          arrow(k + 0.64, L, gb, 0.75, `color-mix(in srgb, ${L.c} 45%, ${PAPER})`)
          hit(k + 0.5, k + 1, gb)
        }
        const n = pt(k + 0.5)
        if (!isStacked) {
          el('line', { x1: f(n[0] + 12), y1: f(n[1]), x2: f(W + 16), y2: f(n[1]) }, gf, {
            stroke: k === 3 ? ACCENT : HAIR,
            strokeOpacity: k === 3 ? 0.45 : 1,
            strokeWidth: 1,
          })
        }
        ribbon(k, k + 0.5, L, gf, true)
        ribbon(k, k + 0.5, L, gf, false)
        hit(k, k + 0.5, gf)
        arrow(k + 0.3, L, gf, 1)
        const r = 3.5 + L.w * 0.7
        el('circle', { cx: f(n[0]), cy: f(n[1]), r: f(r + 2.5) }, gf, { fill: PAPER })
        el('circle', { cx: f(n[0]), cy: f(n[1]), r: f(r) }, gf, {
          fill: k < 2 ? PAPER : L.c,
          stroke: L.c,
          strokeWidth: k < 2 ? 2 : 0,
        })
        return [gb, gf]
      })

      const s0 = pt(0)
      el('circle', { cx: f(s0[0]), cy: f(s0[1]), r: 3.5 }, front, {
        fill: PAPER,
        stroke: INK_3,
        strokeWidth: 1.5,
      })

      const yT = Math.max(apex - ry(3) - 18, 28)
      caliper(cx - rx(3), cx + rx(3.5), yT, ACCENT, svg)
      el(
        'text',
        { x: f(cx), y: f(yT - 10), 'text-anchor': 'middle' },
        svg,
        {
          fill: ACCENT,
          fontSize: '11.5px',
          fontFamily: 'var(--font-mono), ui-monospace, monospace',
          fontWeight: 500,
        },
        '2.19× faster training'
      )

      const yB = yF + ry(0) + 18
      vline(cx - rx(0), yF + 4, yB + 5, drop)
      vline(cx + rx(0.5), yF + 4, yB + 5, drop)
      caliper(cx - rx(0), cx + rx(0.5), yB, INK_2, svg)
      el(
        'text',
        { x: f(cx - rx(0) / 2 + rx(0.5) / 2), y: f(yB + 18), 'text-anchor': 'middle' },
        svg,
        {
          fill: INK_2,
          fontSize: '11px',
          fontFamily: 'var(--font-mono), ui-monospace, monospace',
        },
        '1.0× starting speed'
      )
      el(
        'text',
        { x: f(cx), y: f(yB + 42), 'text-anchor': 'middle' },
        svg,
        {
          fill: INK_3,
          fontSize: '11.5px',
          fontFamily: 'var(--font-sans), system-ui, sans-serif',
        },
        'Narrower coil = faster training & inference'
      )

      applyHover(hoveredRef.current)
    }

    const onMouseOver = (e: MouseEvent) => {
      const target = (e.target as Element | null)?.closest('[data-k]')
      const k = target ? Number(target.getAttribute('data-k')) : -1
      setHovered(k)
      applyHover(k)
    }
    const onMouseLeave = () => {
      setHovered(-1)
      applyHover(-1)
    }

    svg.addEventListener('mouseover', onMouseOver)
    svg.addEventListener('mouseleave', onMouseLeave)

    const ro = new ResizeObserver(draw)
    ro.observe(grid)
    draw()

    return () => {
      ro.disconnect()
      svg.removeEventListener('mouseover', onMouseOver)
      svg.removeEventListener('mouseleave', onMouseLeave)
    }
  }, [])

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    svg.querySelectorAll('[data-k]').forEach((el) => {
      const k = Number(el.getAttribute('data-k'))
      ;(el as SVGElement).style.opacity = hovered >= 0 && k !== hovered ? '0.18' : '1'
    })
  }, [hovered])

  return (
    <div
      ref={gridRef}
      className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr] items-start gap-6 md:gap-10"
    >
      <div className="h-[560px] w-full">
        <svg
          ref={svgRef}
          width={440}
          height={SVG_HEIGHT}
          className="block w-full h-[560px] select-none"
          role="img"
          aria-label="Tapering 3D spiral showing four self-acceleration passes from stock baseline to 2.19x faster training"
        />
      </div>

      <div className="flex flex-col justify-between md:h-[365px] md:mt-[44px] gap-6 md:gap-0">
        {PASSES.map((p) => {
          const isDim = hovered >= 0 && hovered !== p.k
          return (
            <div
              key={p.k}
              onMouseEnter={() => setHovered(p.k)}
              onMouseLeave={() => setHovered(-1)}
              className={`cursor-default transition-opacity duration-150 ${
                isDim ? 'opacity-30' : 'opacity-100'
              }`}
            >
              <div
                ref={(node) => {
                  titleRefs.current[p.k] = node
                }}
                className={`text-[14.5px] font-medium tracking-[-0.01em] ${
                  p.accent ? 'text-blue-700' : 'text-neutral-950'
                }`}
              >
                {p.title}
              </div>
              <p className="mt-1 text-[13px] leading-[1.55] text-[#575652]">
                {p.desc}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

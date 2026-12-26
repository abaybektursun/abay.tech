"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Play, Pause, RotateCcw } from "lucide-react";

interface ScaleRow {
  s: number;
  "6d": Record<string, { e: number; ci: number; p: number }>;
  linear1d: Partial<Record<string, { e: number; p: number }>>;
  random6d: Partial<Record<string, { e: number; p: number }>>;
}

interface Props {
  qwenScales: ScaleRow[];
}

const SAMPLE_PROSE =
  "In 1841, English palaeontologist Richard Owen referred to the genus as Labyrinthodon to describe its folded teeth, establishing the name across British geology.";

const PRUSSIAN = "#243B6B";
const TERRA = "#B8422A";
const PRESETS = [0.67, 1.0, 1.25, 1.5] as const;

function clamp(x: number, lo: number, hi: number) {
  return x < lo ? lo : x > hi ? hi : x;
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function easeQuart(t: number) {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2;
}
function interp(xs: number[], ys: number[], x: number) {
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  for (let i = 0; i < xs.length - 1; i++) {
    if (x >= xs[i] && x <= xs[i + 1]) {
      return lerp(ys[i], ys[i + 1], (x - xs[i]) / (xs[i + 1] - xs[i]));
    }
  }
  return ys[ys.length - 1];
}
function projectHelix(c: number, yaw: number, pitch: number) {
  const theta = (2 * Math.PI * c) / 92.0;
  const x = Math.cos(theta);
  const y = Math.sin(theta);
  const z = (c - 60.0) / 50.0;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const x1 = cy * x - sy * y;
  const y1 = sy * x + cy * y;
  return { u: x1, v: cp * z - sp * y1, depth: sp * z + cp * y1 };
}
function morphPoint(c: number, morph: number, yaw: number, pitch: number) {
  const m = easeQuart(morph);
  const h = projectHelix(c, yaw, pitch);
  return {
    u: lerp(((c - 60) / 60) * 1.52, h.u, m),
    v: lerp(0, h.v, m),
    depth: lerp(0.65, h.depth, m),
  };
}
function mixHex(h1: string, h2: string, t: number) {
  const u = clamp(t, 0, 1);
  const r1 = parseInt(h1.slice(1, 3), 16), g1 = parseInt(h1.slice(3, 5), 16), b1 = parseInt(h1.slice(5, 7), 16);
  const r2 = parseInt(h2.slice(1, 3), 16), g2 = parseInt(h2.slice(3, 5), 16), b2 = parseInt(h2.slice(5, 7), 16);
  return `rgb(${Math.round(lerp(r1, r2, u))},${Math.round(lerp(g1, g2, u))},${Math.round(lerp(b1, b2, u))})`;
}

function wrapTextAtWidth(text: string, maxCols: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxCols) {
      cur += " " + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
}

function drawDarkPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bg: string,
  border: string,
  color: string,
  canvasW: number,
  canvasH: number
) {
  ctx.save();
  ctx.font = '500 10.5px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  const tw = ctx.measureText(text).width;
  const pw = tw + 14;
  const ph = 22;
  const cx = clamp(x, pw / 2 + 10, canvasW - pw / 2 - 10);
  const cy = clamp(y, ph / 2 + 10, canvasH - ph / 2 - 10);
  const rx = cx - pw / 2;
  const ry = cy - ph / 2;

  ctx.beginPath();
  ctx.roundRect(rx, ry, pw, ph, 6);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

export default function HelixManifoldSandbox({ qwenScales }: Props) {
  const [mode, setMode] = useState<"steer" | "morph">("steer");
  const [morph, setMorph] = useState<number>(1.0);
  const [scaleS, setScaleS] = useState<number>(1.5);
  const [playing, setPlaying] = useState<boolean>(false);
  const [yaw, setYaw] = useState<number>(-0.48);
  const [pitch, setPitch] = useState<number>(0.32);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef({ active: false, x: 0, y: 0, yaw0: 0, pitch0: 0 });

  const tables = useMemo(() => {
    const sx = qwenScales.map((r) => r.s);
    const e6 = qwenScales.map((r) => r["6d"]["60"].e);
    const p6 = qwenScales.map((r) => r["6d"]["60"].p);
    const linRows = qwenScales.filter((r) => r.linear1d["60"] != null);
    const pairs = [
      { s: 0.67, p: 1.0 },
      ...linRows.map((r) => ({ s: r.s, p: r.linear1d["60"]!.p })),
      { s: 1.0, p: 0.988 },
    ].sort((a, b) => a.s - b.s);
    return { sx, e6, p6, sLin: pairs.map((d) => d.s), pLin: pairs.map((d) => d.p) };
  }, [qwenScales]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const dt = (now - t0) / 1000;
      if (mode === "morph") {
        setMorph(0.5 - 0.5 * Math.cos(dt * 1.05));
      } else {
        const u = 0.5 - 0.5 * Math.cos(dt * 0.85);
        setScaleS(Number((0.67 + (1.5 - 0.67) * u).toFixed(2)));
        setYaw((y) => y + 0.0038);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, mode]);

  const curE6 = interp(tables.sx, tables.e6, scaleS);
  const curP6 = clamp(interp(tables.sx, tables.p6, scaleS), 0, 1);
  const curP1 = clamp(interp(tables.sLin, tables.pLin, scaleS), 0, 1);
  const curPrnd = 0.988;

  // Dynamic wrapped lines scaled to preview width (~46 chars represents ~100 chars visually)
  const previewCols = Math.max(22, Math.round((curE6 / 105) * 48));
  const wrappedLines = useMemo(() => wrapTextAtWidth(SAMPLE_PROSE, previewCols), [previewCols]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(280, rect.width);
    const h = Math.max(320, rect.height);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Deep obsidian-mineral studio viewport
    const bg = ctx.createRadialGradient(w * 0.48, h * 0.46, 18, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    bg.addColorStop(0, "#1D212B");
    bg.addColorStop(1, "#12141A");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle precision dot grid
    ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
    for (let gx = 20; gx < w; gx += 24) {
      for (let gy = 20; gy < h; gy += 24) {
        ctx.fillRect(gx, gy, 1, 1);
      }
    }

    const cx = w * 0.5;
    const cy = h * 0.52;
    const sc = Math.min(w, h) * 0.305;
    const toPx = (u: number, v: number) => ({ x: cx + u * sc, y: cy - v * sc });

    const activeMorph = mode === "morph" ? morph : 1.0;
    const mEased = easeQuart(activeMorph);

    // Subtle vertical spine + horizontal equatorial ellipses for 3D depth cue
    if (mEased > 0.12) {
      const alpha = clamp((mEased - 0.12) / 0.5, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;

      // Subtle reference ring at c = 60 plane
      ctx.beginPath();
      for (let k = 0; k <= 64; k++) {
        const a = (k / 64) * Math.PI * 2;
        const x = Math.cos(a), y = Math.sin(a);
        const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
        const sp = Math.sin(pitch);
        const u = cyaw * x - syaw * y;
        const v = -sp * (syaw * x + cyaw * y);
        const pt = toPx(u, v);
        if (k === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = "rgba(147, 184, 245, 0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Vertical spine
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      const top = toPx(0, 1.24);
      const bot = toPx(0, -1.24);
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(bot.x, bot.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(216, 222, 233, 0.58)";
      ctx.font = '500 10px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = "center";
      ctx.fillText("count axis c", top.x, top.y - 10);
      ctx.restore();
    }

    // Painter-sorted 3D luminous helix ribbon
    const N = 240;
    const pts = Array.from({ length: N + 1 }, (_, i) => {
      const c = (i / N) * 120;
      return { c, ...morphPoint(c, activeMorph, yaw, pitch) };
    });
    const segs = Array.from({ length: N }, (_, i) => ({
      i,
      depth: 0.5 * (pts[i].depth + pts[i + 1].depth),
    })).sort((a, b) => a.depth - b.depth);

    const faintBase = mode === "steer";
    const farHex = faintBase ? "#2A3245" : "#354B75";
    const nearHex = faintBase ? "#6C89B8" : "#9BBDF7";

    for (const seg of segs) {
      const pA = pts[seg.i];
      const pB = pts[seg.i + 1];
      const dn = clamp((seg.depth + 1.25) / 2.5, 0, 1);
      const a = toPx(pA.u, pA.v);
      const b = toPx(pB.u, pB.v);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = mEased < 0.02 ? "#8FB4F2" : mixHex(farHex, nearHex, dn);
      ctx.lineWidth = faintBase ? 1.5 + 1.4 * dn : 1.9 + 2.8 * dn;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    if (mode === "morph") {
      for (const ct of [0, 30, 60, 90, 120]) {
        const pt = morphPoint(ct, activeMorph, yaw, pitch);
        const px = toPx(pt.u, pt.v);
        const is60 = ct === 60;
        if (is60) {
          ctx.beginPath();
          ctx.arc(px.x, px.y, 12, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(155, 189, 247, 0.22)";
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(px.x, px.y, is60 ? 5.5 : 3.8, 0, Math.PI * 2);
        ctx.fillStyle = is60 ? "#FFFFFF" : "#181C24";
        ctx.fill();
        ctx.lineWidth = is60 ? 2.2 : 1.8;
        ctx.strokeStyle = is60 ? "#9BBDF7" : "#8AAEEB";
        ctx.stroke();

        const dx = mEased < 0.45 ? 0 : pt.u >= 0 ? 18 : -18;
        const dy = (1 - mEased) * 18 + (ct === 120 ? -12 * mEased : ct === 0 ? 12 * mEased : 0);
        ctx.font = `${is60 ? "600 11px" : "500 10px"} "JetBrains Mono", ui-monospace, monospace`;
        ctx.textAlign = mEased < 0.45 ? "center" : pt.u >= 0 ? "left" : "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = is60 ? "#F5F3EE" : "rgba(216, 222, 233, 0.65)";
        ctx.fillText(is60 ? "c = 60" : `${ct}`, px.x + dx, px.y + dy);
      }
      return;
    }

    // Steer mode: luminous 6D on-manifold glide vs terracotta 1D off-manifold arrow
    const c0 = 60;
    const cEff = clamp(c0 / scaleS, 14, 114);
    const p0 = projectHelix(c0, yaw, pitch);
    const px0 = toPx(p0.u, p0.v);

    // Soft luminous halo under 6D on-manifold arc
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const pt = projectHelix(lerp(c0, cEff, i / 60), yaw, pitch);
      const px = toPx(pt.u, pt.v);
      if (i === 0) ctx.moveTo(px.x, px.y);
      else ctx.lineTo(px.x, px.y);
    }
    ctx.strokeStyle = "rgba(134, 179, 250, 0.25)";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.strokeStyle = "#8EB7F9";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    const p6 = projectHelix(cEff, yaw, pitch);
    const px6 = toPx(p6.u, p6.v);

    // 1D off-manifold vector pointing into open canvas area
    const disp = Math.hypot(p6.u - p0.u, p6.v - p0.v);
    if (disp > 0.05) {
      const cu = (p6.u - p0.u) / disp;
      const cv = (p6.v - p0.v) / disp;
      const candA = { u: cu * Math.cos(1.75) - cv * Math.sin(1.75), v: cu * Math.sin(1.75) + cv * Math.cos(1.75) };
      const candB = { u: cu * Math.cos(-1.75) - cv * Math.sin(-1.75), v: cu * Math.sin(-1.75) + cv * Math.cos(-1.75) };
      const distA = Math.hypot(p0.u + candA.u, p0.v + candA.v);
      const distB = Math.hypot(p0.u + candB.u, p0.v + candB.v);
      const chosen = distA < distB ? candA : candB;
      const len1 = clamp(disp * 1.15, 0.48, 1.1);
      const px1 = toPx(p0.u + chosen.u * len1, p0.v + chosen.v * len1);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px0.x, px0.y);
      ctx.lineTo(px1.x, px1.y);
      ctx.strokeStyle = "#EF6D56";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.restore();

      // Glow + crisp X mark
      ctx.save();
      ctx.beginPath();
      ctx.arc(px1.x, px1.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(239, 109, 86, 0.18)";
      ctx.fill();

      ctx.strokeStyle = "#EF6D56";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px1.x - 4.8, px1.y - 4.8);
      ctx.lineTo(px1.x + 4.8, px1.y + 4.8);
      ctx.moveTo(px1.x + 4.8, px1.y - 4.8);
      ctx.lineTo(px1.x - 4.8, px1.y + 4.8);
      ctx.stroke();
      ctx.restore();

      drawDarkPill(
        ctx,
        "1D off-manifold",
        px1.x,
        px1.y + 23,
        "rgba(54, 24, 21, 0.92)",
        "rgba(239, 109, 86, 0.55)",
        "#FCA596",
        w,
        h
      );
    }

    // 6D endpoint halo + dot + pill
    ctx.beginPath();
    ctx.arc(px6.x, px6.y, 12, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(142, 183, 249, 0.24)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px6.x, px6.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#8EB7F9";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#12141A";
    ctx.stroke();

    if (Math.abs(scaleS - 1.0) > 0.04) {
      drawDarkPill(
        ctx,
        `6D on-manifold (c → ${cEff.toFixed(0)})`,
        px6.x,
        px6.y + (px6.y > cy ? 23 : -23),
        "rgba(23, 36, 61, 0.92)",
        "rgba(142, 183, 249, 0.48)",
        "#C7DDFF",
        w,
        h
      );
    }

    // Origin dot c = 60
    ctx.beginPath();
    ctx.arc(px0.x, px0.y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#12141A";
    ctx.stroke();
    drawDarkPill(
      ctx,
      "c = 60",
      px0.x,
      px0.y - 22,
      "rgba(24, 27, 34, 0.92)",
      "rgba(255, 255, 255, 0.24)",
      "#F5F3EE",
      w,
      h
    );
  }, [mode, morph, scaleS, yaw, pitch]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { active: true, x: e.clientX, y: e.clientY, yaw0: yaw, pitch0: pitch };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    setYaw(dragRef.current.yaw0 + (e.clientX - dragRef.current.x) * 0.01);
    setPitch(clamp(dragRef.current.pitch0 + (e.clientY - dragRef.current.y) * 0.008, -0.85, 0.85));
  };
  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="hx-plate">
      {/* Integrated architectural top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-[14px] bg-[#FAF9F6] border-b border-[#ECE8DF]">
        <div className="inline-flex rounded-lg bg-[#ECE9E1] p-[3px]">
          {(
            [
              ["morph", "1 · Morph 1D → 6D"],
              ["steer", "2 · Steer 6D vs 1D"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => { setPlaying(false); setMode(id); }}
              className="relative px-3 py-[5px] text-xs font-medium rounded-[6px] transition-colors"
              style={{ color: mode === id ? "#141413" : "#75726B" }}
            >
              {mode === id && (
                <motion.span
                  layoutId="helix-mode-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  className="absolute inset-0 rounded-[6px] bg-white shadow-sm"
                />
              )}
              <span className="relative z-10">{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { setYaw(-0.48); setPitch(0.32); }}
            title="Reset 3D camera"
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2DED4] bg-white px-[10px] py-[6px] text-xs font-medium text-[#6E6B64] hover:text-[#141413] hover:border-[#C9C4B8] transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset view
          </button>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-[6px] rounded-lg bg-[#141413] text-white px-3 py-[6px] text-xs font-medium hover:bg-[#2A2926] transition-colors"
          >
            {playing ? <Pause className="w-[13px] h-[13px]" /> : <Play className="w-[13px] h-[13px]" />}
            {playing ? "Pause" : mode === "morph" ? "Animate morph" : "Sweep s"}
          </button>
        </div>
      </div>

      {/* Seamless architectural split (no nested cards!) */}
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
        {/* Left: Dark obsidian studio 3D viewport */}
        <div className="min-w-0 relative bg-[#12141A] md:border-r border-b md:border-b-0 border-[#ECE8DF]">
          <canvas
            ref={canvasRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            className="w-full h-[350px] sm:h-[400px] block cursor-grab active:cursor-grabbing touch-none"
          />
          <div className="absolute top-3 left-4 hx-mono text-[10px] uppercase tracking-[0.14em] text-[#94A3B8]/80 pointer-events-none select-none">
            3D projection · {mode === "morph" ? "PC 1–3 morph" : "6D subspace vs 1D line"}
          </div>
          <span className="absolute bottom-3 right-4 hx-mono text-[10px] text-[#94A3B8]/70 pointer-events-none select-none">
            drag to orbit 3D
          </span>
        </div>

        {/* Right: Clean white editorial inspector */}
        <div className="min-w-0 flex flex-col justify-between p-5 sm:p-6 bg-white">
          {mode === "morph" ? (
            <div className="space-y-6">
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-3">
                  <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#75726B]">
                    Geometry morph
                  </span>
                  <span className="hx-mono text-xs font-semibold text-[#243B6B]">
                    {morph < 0.15 ? "1D straight line" : morph > 0.85 ? "6D helix" : `${Math.round(morph * 100)}% coiled`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={morph}
                  onChange={(e) => { setPlaying(false); setMorph(Number(e.target.value)); }}
                  className="hx-range"
                />
                <div className="flex justify-between hx-mono text-[10.5px] text-[#8E8A82] mt-2">
                  <span>1D assumption</span>
                  <span>measured 6D curve</span>
                </div>
              </div>

              <div className="pt-5 border-t border-[#EFECE5] space-y-3 text-[13.5px] leading-[1.68] text-[#5A5751]">
                <p>
                  Linear steering assumes <span className="hx-math">M[c] = v<sub>0</sub> + c · v<sub>1</sub></span>: every step in character count marches along a single straight line.
                </p>
                <p>
                  Averaging activations across unrelated prompts at each integer <span className="hx-math">c = 1…120</span> instead reveals sine/cosine pairs coiling through a 6-dimensional subspace.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Scale factor slider + quick presets */}
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-2">
                  <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#75726B]">
                    Scale factor
                  </span>
                  <span className="hx-serif-num text-[24px] leading-none text-[#243B6B]">
                    s = {scaleS.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.67}
                  max={1.5}
                  step={0.01}
                  value={scaleS}
                  onChange={(e) => { setPlaying(false); setScaleS(Number(e.target.value)); }}
                  className="hx-range"
                />
                <div className="flex items-center justify-between gap-1 mt-3">
                  {PRESETS.map((pv) => {
                    const active = Math.abs(scaleS - pv) < 0.015;
                    return (
                      <button
                        key={pv}
                        type="button"
                        onClick={() => { setPlaying(false); setScaleS(pv); }}
                        className={`hx-mono text-[10.5px] px-2 py-[3px] rounded-md border transition-colors ${
                          active
                            ? "bg-[#EEF2F8] border-[#C6D3E6] text-[#243B6B] font-semibold"
                            : "bg-[#FAF9F6] border-[#E6E3DB] text-[#75726B] hover:text-[#141413] hover:border-[#CFCAC0]"
                        }`}
                      >
                        {pv.toFixed(2)}×
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Measured P(break) bars — guaranteed single-line header */}
              <div className="pt-4 border-t border-[#EFECE5] space-y-3">
                <div className="flex items-baseline justify-between gap-2 whitespace-nowrap">
                  <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#75726B]">
                    P(break) · W = 60
                  </span>
                  <span className="hx-mono text-xs font-semibold text-[#243B6B]">
                    E[break] = {curE6.toFixed(1)} ch
                  </span>
                </div>

                {[
                  { label: "6D Curved (84 params)", val: curP6, color: PRUSSIAN, textClass: "text-[#243B6B]", note: "" },
                  { label: "Random 6D (matched L2)", val: curPrnd, color: "#9E9A91", textClass: "text-[#75726B]", note: "flat" },
                  {
                    label: "1D Linear (matched L2)",
                    val: curP1,
                    color: TERRA,
                    textClass: "text-[#B8422A]",
                    note: curP1 < 0.15 ? "collapse" : "",
                  },
                ].map((bar) => (
                  <div key={bar.label}>
                    <div className="flex justify-between items-baseline text-xs mb-[5px] gap-2">
                      <span className="font-medium text-[#383633] truncate">{bar.label}</span>
                      <span className={`hx-mono font-semibold whitespace-nowrap ${bar.textClass}`}>
                        {(bar.val * 100).toFixed(1)}%{bar.note ? ` ${bar.note}` : ""}
                      </span>
                    </div>
                    <div className="h-[7px] w-full rounded-full bg-[#EFECE5] overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        initial={false}
                        animate={{ width: `${Math.max(1.5, bar.val * 100)}%` }}
                        transition={{ duration: 0.14 }}
                        style={{ background: bar.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live multi-line prose reflow preview */}
          <div className="mt-5 pt-4 border-t border-[#EFECE5]">
            <div className="flex items-baseline justify-between hx-mono text-[10.5px] mb-2">
              <span className="uppercase tracking-[0.1em] text-[#75726B]">Live 6D wrap preview</span>
              <span className="font-semibold text-[#243B6B]">{curE6.toFixed(1)} chars / line</span>
            </div>
            <div className="relative rounded-lg bg-[#FAF9F6] border border-[#E6E3DB] px-3 py-[10px] overflow-hidden">
              {/* Unsteered W = 60 margin reference */}
              <div
                className="absolute top-0 bottom-0 border-l border-dashed border-[#A39F96]/70 pointer-events-none"
                style={{ left: `${(60 / 105) * 100}%` }}
              />
              {/* Active steered wrap edge */}
              <motion.div
                className="absolute top-0 bottom-0 border-l-[1.5px] border-[#243B6B]/75 pointer-events-none"
                initial={false}
                animate={{ left: `${Math.min(97, (curE6 / 105) * 100)}%` }}
                transition={{ duration: 0.12 }}
              />
              <div className="relative hx-mono text-[10.5px] leading-[1.6] text-[#2C2A27] space-y-0.5">
                <div className="truncate">
                  {wrappedLines[0]}
                  <span className="text-[#243B6B] font-semibold ml-1">↵</span>
                </div>
                <div className="truncate text-[#8E8A82]">{wrappedLines[1] ?? ""}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

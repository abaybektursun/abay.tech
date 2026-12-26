"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ZoomIn, ZoomOut } from "lucide-react";

interface OodRow {
  s: number;
  w400: { e: number; ci: number; p: number };
  w500: { e: number; ci: number; p: number };
}

interface LoraRow {
  base_e: number;
  helix_e: number;
  helix_ci: number;
  helix_p: number;
  lora_e: number;
  lora_ci: number;
  lora_p: number;
}

interface WqNeg {
  qwen3_top4_qk: { base_w60: number; s067_w60: number; s150_w60: number; max_abs_dppl: number };
  llama3_top4_qk: { base_w60: number; s067_w60: number; s067_w80_delta: number; s150_w80_delta: number; max_abs_dppl: number };
}

interface Props {
  ood: OodRow[];
  lora: Record<string, LoraRow>;
  wqNeg: WqNeg;
}

const PRUSSIAN = "#243B6B";
const SPRUCE = "#285E52";
const OCHRE = "#9A6B22";
const TERRA = "#B8422A";

export default function OodZoomPlot({ ood, lora, wqNeg }: Props) {
  const [tab, setTab] = useState<"ood" | "lora" | "wq">("ood");
  const [zoomedOut, setZoomedOut] = useState<boolean>(true);
  const [yMaxAnim, setYMaxAnim] = useState<number>(630);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const yRef = useRef<number>(630);

  useEffect(() => {
    const target = zoomedOut ? 630 : 160;
    let raf = 0;
    const step = () => {
      const diff = target - yRef.current;
      if (Math.abs(diff) < 0.8) {
        yRef.current = target;
        setYMaxAnim(target);
        return;
      }
      yRef.current += diff * 0.14;
      setYMaxAnim(yRef.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [zoomedOut]);

  const W = 800;
  const H = 345;
  const padL = 54;
  const padR = 148;
  const padT = 24;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xScale = (s: number) => padL + ((s - 0.99) / (1.265 - 0.99)) * plotW;
  const yScale = (y: number) => padT + plotH - (y / yMaxAnim) * plotH;

  const ticksY = yMaxAnim < 250 ? [0, 40, 80, 120, 160] : [0, 120, 250, 400, 500, 600];
  const oodOpacity = Math.max(0, Math.min(1, (yMaxAnim - 320) / 220));

  const buildPath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const buildBand = (pts: { x: number; yLo: number; yHi: number }[]) => {
    const hi = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.yHi.toFixed(1)}`).join(" ");
    const lo = [...pts].reverse().map((p) => `L${p.x.toFixed(1)},${p.yLo.toFixed(1)}`).join(" ");
    return `${hi} ${lo} Z`;
  };

  const pts400 = ood.map((r) => ({
    x: xScale(r.s),
    y: yScale(r.w400.e),
    yLo: yScale(r.w400.e - r.w400.ci),
    yHi: yScale(r.w400.e + r.w400.ci),
    ...r.w400,
    s: r.s,
  }));
  const pts500 = ood.map((r) => ({
    x: xScale(r.s),
    y: yScale(r.w500.e),
    yLo: yScale(r.w500.e - r.w500.ci),
    yHi: yScale(r.w500.e + r.w500.ci),
    ...r.w500,
    s: r.s,
  }));

  return (
    <div className="hx-plate">
      {/* Integrated architectural toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-[14px] bg-[#FAF9F6] border-b border-[#ECE8DF]">
        <div className="inline-flex flex-wrap rounded-lg bg-[#ECE9E1] p-[3px]">
          {(
            [
              ["ood", "4× Out of Domain"],
              ["lora", "vs Rank-8 LoRA"],
              ["wq", "Negative: W_Q-Only"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="relative px-3 py-[5px] text-xs font-medium rounded-[6px] transition-colors"
              style={{
                color: tab === id ? (id === "wq" ? TERRA : "#141413") : "#75726B",
              }}
            >
              {tab === id && (
                <motion.span
                  layoutId="ood-tab-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  className="absolute inset-0 rounded-[6px] bg-white shadow-sm"
                />
              )}
              <span className="relative z-10">{label}</span>
            </button>
          ))}
        </div>

        {tab === "ood" && (
          <button
            type="button"
            onClick={() => setZoomedOut((z) => !z)}
            className="inline-flex items-center gap-[6px] rounded-lg border border-[#C6D3E6] bg-[#EEF2F8] text-[#243B6B] px-3 py-[5px] text-xs font-medium hover:bg-[#E2E9F4] transition-colors"
          >
            {zoomedOut ? <ZoomIn className="w-[14px] h-[14px]" /> : <ZoomOut className="w-[14px] h-[14px]" />}
            {zoomedOut ? "Zoom into c ≤ 120" : "Zoom out 4× to W = 500"}
          </button>
        )}
      </div>

      {/* TAB 1: Animated 4x OOD zoom */}
      {tab === "ood" && (
        <div>
          <div className="px-4 sm:px-6 pt-5 pb-3 bg-white">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block select-none">
              <defs>
                <clipPath id="ood-clip">
                  <rect x={padL} y={padT} width={plotW} height={plotH} />
                </clipPath>
                <pattern
                  id="hx-calib-hatch"
                  width="8"
                  height="8"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <line x1="0" y1="0" x2="0" y2="8" stroke="#243B6B" strokeOpacity="0.12" strokeWidth="1.5" />
                </pattern>
              </defs>

              {ticksY.map((tv) => {
                const py = yScale(tv);
                if (py < padT - 4 || py > padT + plotH + 4) return null;
                return (
                  <g key={tv}>
                    <line x1={padL} x2={padL + plotW} y1={py} y2={py} stroke="#F1EEE8" strokeWidth={1} />
                    <text
                      x={padL - 10}
                      y={py + 3.5}
                      textAnchor="end"
                      fontSize={10.5}
                      fill="#8E8A82"
                      fontFamily="var(--font-hx-mono), ui-monospace, monospace"
                    >
                      {tv}
                    </text>
                  </g>
                );
              })}

              {/* Hover vertical crosshair */}
              {hoverIdx !== null && (
                <line
                  x1={pts400[hoverIdx].x}
                  x2={pts400[hoverIdx].x}
                  y1={padT}
                  y2={padT + plotH}
                  stroke="#8E8A82"
                  strokeWidth={1}
                  strokeDasharray="2,3"
                />
              )}

              <g clipPath="url(#ood-clip)">
                {/* Calibration zone with subtle diagonal hatch */}
                <rect
                  x={padL}
                  y={yScale(120)}
                  width={plotW}
                  height={Math.max(0, yScale(0) - yScale(120))}
                  fill="#EEF2F8"
                />
                <rect
                  x={padL}
                  y={yScale(120)}
                  width={plotW}
                  height={Math.max(0, yScale(0) - yScale(120))}
                  fill="url(#hx-calib-hatch)"
                />
                <line
                  x1={padL}
                  x2={padL + plotW}
                  y1={yScale(120)}
                  y2={yScale(120)}
                  stroke={PRUSSIAN}
                  strokeWidth={1.3}
                  strokeDasharray="5,4"
                />
                <text
                  x={padL + 14}
                  y={yScale(60) + 3}
                  fontSize={11}
                  fontWeight={600}
                  fill={PRUSSIAN}
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  Calibration domain (c ≤ 120 chars)
                </text>

                {oodOpacity > 0.02 && (
                  <g opacity={oodOpacity}>
                    {/* Vertical dimension indicator */}
                    <line
                      x1={xScale(1.03)}
                      x2={xScale(1.03)}
                      y1={yScale(132)}
                      y2={yScale(492)}
                      stroke="#CFCAC0"
                      strokeWidth={1.1}
                      strokeDasharray="2,3"
                    />
                    <text
                      x={xScale(1.038)}
                      y={yScale(295)}
                      fontSize={10.5}
                      fontWeight={500}
                      fill="#6E6B64"
                      fontFamily="Inter, system-ui, sans-serif"
                    >
                      4× beyond calibration
                    </text>

                    <path d={buildBand(pts500)} fill={SPRUCE} fillOpacity={0.12} />
                    <path d={buildPath(pts500)} fill="none" stroke={SPRUCE} strokeWidth={2.7} strokeLinecap="round" />

                    <path d={buildBand(pts400)} fill={PRUSSIAN} fillOpacity={0.12} />
                    <path d={buildPath(pts400)} fill="none" stroke={PRUSSIAN} strokeWidth={2.7} strokeLinecap="round" />

                    {pts500.map((pt, i) => (
                      <circle
                        key={`500-${i}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={hoverIdx === i ? 6.5 : 4.5}
                        fill={SPRUCE}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoverIdx(i)}
                        onMouseLeave={() => setHoverIdx(null)}
                      />
                    ))}
                    {pts400.map((pt, i) => (
                      <circle
                        key={`400-${i}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={hoverIdx === i ? 6.5 : 4.5}
                        fill={PRUSSIAN}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoverIdx(i)}
                        onMouseLeave={() => setHoverIdx(null)}
                      />
                    ))}
                  </g>
                )}
              </g>

              {oodOpacity > 0.3 && (
                <g opacity={oodOpacity}>
                  <text x={padL + plotW + 14} y={pts500[3].y - 3} fontSize={12} fontWeight={600} fill={SPRUCE}>
                    W = 500
                  </text>
                  <text
                    x={padL + plotW + 14}
                    y={pts500[3].y + 13}
                    fontSize={10.5}
                    fill={SPRUCE}
                    fontFamily="var(--font-hx-mono), ui-monospace, monospace"
                  >
                    509 → 574 (7/8)
                  </text>

                  <text x={padL + plotW + 14} y={pts400[3].y - 3} fontSize={12} fontWeight={600} fill={PRUSSIAN}>
                    W = 400
                  </text>
                  <text
                    x={padL + plotW + 14}
                    y={pts400[3].y + 13}
                    fontSize={10.5}
                    fill={PRUSSIAN}
                    fontFamily="var(--font-hx-mono), ui-monospace, monospace"
                  >
                    397 → 453 (8/8)
                  </text>
                </g>
              )}

              <line x1={padL} x2={padL + plotW} y1={padT + plotH} y2={padT + plotH} stroke="#D4CFC3" strokeWidth={1} />
              {[1.0, 1.1, 1.15, 1.25].map((sv) => (
                <text
                  key={sv}
                  x={xScale(sv)}
                  y={padT + plotH + 18}
                  textAnchor="middle"
                  fontSize={10.5}
                  fill="#8E8A82"
                  fontFamily="var(--font-hx-mono), ui-monospace, monospace"
                >
                  {sv.toFixed(2)}
                </text>
              ))}
              <text
                x={padL + plotW / 2}
                y={H - 5}
                textAnchor="middle"
                fontSize={11}
                fill="#6E6B64"
                fontFamily="Inter, system-ui, sans-serif"
              >
                Scale factor s (frozen 84-param map fit strictly on c ≤ 120)
              </text>
            </svg>
          </div>

          <div className="px-5 sm:px-6 py-3 bg-[#FAF9F6] border-t border-[#ECE8DF] hx-mono text-[11px] text-[#8E8A82]">
            {hoverIdx !== null ? (
              <span className="text-[#141413]">
                <strong>s = {ood[hoverIdx].s.toFixed(2)}</strong> · W=400:{" "}
                <strong className="text-[#243B6B]">{ood[hoverIdx].w400.e.toFixed(1)} ± {ood[hoverIdx].w400.ci.toFixed(1)}</strong>{" "}
                (P={(ood[hoverIdx].w400.p * 100).toFixed(1)}%) · W=500:{" "}
                <strong className="text-[#285E52]">{ood[hoverIdx].w500.e.toFixed(1)} ± {ood[hoverIdx].w500.ci.toFixed(1)}</strong>{" "}
                (P={(ood[hoverIdx].w500.p * 100).toFixed(1)}%)
              </span>
            ) : (
              <span>Hover any marker for exact E[break] ± 95% CI and P(break) · toggle Zoom above</span>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Head-to-head vs Rank-8 LoRA */}
      {tab === "lora" && (
        <div>
          <div className="px-5 sm:px-6 py-6 bg-white space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#F0EDE6]">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6E6B64]">
                Break shift at s = 1.25 · Qwen3-4B
              </span>
              <span className="hx-mono text-[11px] text-[#8E8A82]">
                84 closed-form params (0.71s CPU) vs 3.83M LoRA (12.1s GPU)
              </span>
            </div>

            <div className="space-y-5">
              {(["60", "80", "120"] as const).map((w) => {
                const row = lora[w];
                const hShift = row.helix_e - row.base_e;
                const lShift = row.lora_e - row.base_e;
                const maxBar = 26;
                return (
                  <div key={w} className="space-y-2">
                    <div className="flex items-baseline justify-between hx-mono text-xs">
                      <strong className="text-[#141413]">
                        W = {w} {w === "120" ? "(OOD for LoRA)" : "(in-domain)"}
                      </strong>
                      <span className="text-[#243B6B] font-semibold">
                        paired Δ = +{(row.helix_e - row.lora_e).toFixed(1)} ch
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="w-20 hx-mono text-[11px] text-[#243B6B] font-medium">6D (84p)</span>
                      <div className="flex-1 h-[9px] rounded-full bg-[#EFECE5] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, (hShift / maxBar) * 100)}%` }}
                          transition={{ duration: 0.45, ease: "easeOut" }}
                          className="h-full rounded-full"
                          style={{ background: PRUSSIAN }}
                        />
                      </div>
                      <span className="w-36 text-right hx-mono text-[11px] text-[#243B6B]">
                        <strong>+{hShift.toFixed(1)} ch</strong> · P {(row.helix_p * 100).toFixed(0)}%
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="w-20 hx-mono text-[11px] text-[#9A6B22] font-medium">LoRA-r8</span>
                      <div className="flex-1 h-[9px] rounded-full bg-[#EFECE5] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, (lShift / maxBar) * 100)}%` }}
                          transition={{ duration: 0.45, ease: "easeOut" }}
                          className="h-full rounded-full"
                          style={{ background: OCHRE }}
                        />
                      </div>
                      <span className="w-36 text-right hx-mono text-[11px] text-[#9A6B22]">
                        +{lShift.toFixed(1)} ch · P {(row.lora_p * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="px-5 sm:px-6 py-3 bg-[#FAF9F6] border-t border-[#ECE8DF] text-xs text-[#6E6B64] leading-relaxed">
            Fairness caveat: LoRA retained higher break probability P(break) at W = 80 and W = 120 (91.6% / 85.9% vs 85.2% / 69.1%), and W = 120 was OOD for LoRA while inside our c ≤ 120 calibration range.
          </div>
        </div>
      )}

      {/* TAB 3: W_Q-only negative result — clean hairline-divided spec table */}
      {tab === "wq" && (
        <div>
          <div className="px-5 sm:px-6 py-4 bg-white border-b border-[#ECE8DF]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B8422A]">
              Fisher-subspace reduced-rank W_Q-only compilation (zero hooks)
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#ECE8DF] bg-white">
            <div className="p-5 sm:p-6 space-y-3">
              <div className="text-[14px] font-semibold text-[#141413]">Qwen3-4B (top-4 QK heads)</div>
              <div className="hx-mono text-xs text-[#5A5751] space-y-2">
                <div className="flex justify-between gap-3">
                  <span className="text-[#75726B]">WikiText-2 |ΔPPL|</span>
                  <strong className="text-[#285E52]">≤ {wqNeg.qwen3_top4_qk.max_abs_dppl} (intact)</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#75726B]">Base W = 60</span>
                  <strong className="text-[#141413]">{wqNeg.qwen3_top4_qk.base_w60} ch</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#75726B]">s = 0.67 (want shorter)</span>
                  <strong className="text-[#B8422A]">{wqNeg.qwen3_top4_qk.s067_w60} ch (wrong sign)</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#75726B]">s = 1.50 (want wider)</span>
                  <strong className="text-[#6E6B64]">{wqNeg.qwen3_top4_qk.s150_w60} ch (+1.2 ch)</strong>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-3">
              <div className="text-[14px] font-semibold text-[#141413]">Llama-3.2-3B (top-4 QK heads)</div>
              <div className="hx-mono text-xs text-[#5A5751] space-y-2">
                <div className="flex justify-between gap-3">
                  <span className="text-[#75726B]">WikiText-2 |ΔPPL|</span>
                  <strong className="text-[#285E52]">≤ {wqNeg.llama3_top4_qk.max_abs_dppl} (intact)</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#75726B]">W = 60 at s = 0.67</span>
                  <strong className="text-[#141413]">{wqNeg.llama3_top4_qk.s067_w60} ch (−0.6 ch)</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#75726B]">W = 80 at s = 0.67</span>
                  <strong className="text-[#B8422A]">+{wqNeg.llama3_top4_qk.s067_w80_delta} ch (inverted)</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#75726B]">W = 80 at s = 1.50</span>
                  <strong className="text-[#B8422A]">{wqNeg.llama3_top4_qk.s150_w80_delta} ch (inverted)</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 sm:px-6 py-4 bg-[#FAF9F6] border-t border-[#ECE8DF] text-[13px] text-[#5A5751] leading-relaxed">
            <strong className="text-[#141413]">Why it failed:</strong> Updating only query weights W_Q on the 4 upstream boundary heads leaves the residual stream unshifted for the 16 downstream DLA heads carrying 97–98% of the newline logit. Imperfect query remapping behaves like soft ablation rather than two-sided scaling.
          </div>
        </div>
      )}
    </div>
  );
}

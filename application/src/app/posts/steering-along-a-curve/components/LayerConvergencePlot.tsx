"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";

interface LayerRow {
  layer: number;
  depth: number;
  r2_char: number;
  partial_r2: number;
  fourier_6d: number;
  pca_var_1d: number;
}

interface Props {
  qwen3: LayerRow[];
  llama3: LayerRow[];
}

const PRUSSIAN = "#243B6B";
const SPRUCE = "#285E52";

export default function LayerConvergencePlot({ qwen3, llama3 }: Props) {
  const [metric, setMetric] = useState<"partial_r2" | "pca_var_1d">("partial_r2");
  const [hoverDepth, setHoverDepth] = useState<number | null>(null);

  const W = 820;
  const H = 330;
  const padL = 52;
  const padR = 26;
  const padT = 26;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xScale = (d: number) => padL + d * plotW;
  const yScale = (v: number) => padT + plotH - Math.max(0, Math.min(1, v)) * plotH;

  const buildPaths = (rows: LayerRow[]) => {
    const line = rows
      .map((r, i) => `${i === 0 ? "M" : "L"}${xScale(r.depth).toFixed(1)},${yScale(r[metric]).toFixed(1)}`)
      .join(" ");
    const area = `${line} L${xScale(rows[rows.length - 1].depth).toFixed(1)},${(padT + plotH).toFixed(1)} L${xScale(rows[0].depth).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
    return { line, area };
  };

  const qPaths = useMemo(() => buildPaths(qwen3), [qwen3, metric]);
  const lPaths = useMemo(() => buildPaths(llama3), [llama3, metric]);

  const nearest = useMemo(() => {
    if (hoverDepth === null) return null;
    const find = (arr: LayerRow[]) =>
      arr.reduce((best, r) => (Math.abs(r.depth - hoverDepth) < Math.abs(best.depth - hoverDepth) ? r : best), arr[0]);
    return { q: find(qwen3), l: find(llama3) };
  }, [hoverDepth, qwen3, llama3]);

  const onMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xSvg = ((e.clientX - rect.left) / rect.width) * W;
    const d = (xSvg - padL) / plotW;
    if (d >= -0.02 && d <= 1.02) {
      setHoverDepth(Math.max(0, Math.min(1, d)));
    } else {
      setHoverDepth(null);
    }
  };

  const qL5 = qwen3[5];
  const lL5 = llama3[5];
  const lL7 = llama3[7];
  const qL15 = qwen3[15];
  const qL16 = qwen3[16];

  return (
    <div className="hx-plate">
      {/* Integrated architectural top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-[14px] bg-[#FAF9F6] border-b border-[#ECE8DF]">
        <div className="inline-flex rounded-lg bg-[#ECE9E1] p-[3px]">
          {(
            [
              ["partial_r2", "Partial R² (Layer-5 peak)"],
              ["pca_var_1d", "1D PCA Var (Qwen3 L16 jump)"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMetric(id)}
              className="relative px-3 py-[5px] text-xs font-medium rounded-[6px] transition-colors"
              style={{ color: metric === id ? "#141413" : "#75726B" }}
            >
              {metric === id && (
                <motion.span
                  layoutId="layer-metric-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  className="absolute inset-0 rounded-[6px] bg-white shadow-sm"
                />
              )}
              <span className="relative z-10">{label}</span>
            </button>
          ))}
        </div>

        {/* Fixed readout strip */}
        <div className="hx-mono text-[11.5px] flex flex-wrap items-center gap-x-4 gap-y-1 min-h-[20px]">
          {nearest ? (
            <>
              <span className="text-[#243B6B]">
                Qwen3 L{nearest.q.layer}: <strong>{nearest.q[metric].toFixed(3)}</strong>
              </span>
              <span className="text-[#285E52]">
                Llama-3.2 L{nearest.l.layer}: <strong>{nearest.l[metric].toFixed(3)}</strong>
              </span>
            </>
          ) : (
            <span className="text-[#8E8A82]">Scrub cursor across depth to inspect layers</span>
          )}
        </div>
      </div>

      {/* Main spacious SVG canvas */}
      <div className="px-4 sm:px-6 pt-5 pb-3 bg-white">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block select-none cursor-crosshair"
          onMouseMove={onMouseMove}
          onMouseLeave={() => setHoverDepth(null)}
        >
          <defs>
            <linearGradient id="hx-qwen-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={PRUSSIAN} stopOpacity="0.14" />
              <stop offset="100%" stopColor={PRUSSIAN} stopOpacity="0.00" />
            </linearGradient>
            <linearGradient id="hx-llama-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={SPRUCE} stopOpacity="0.12" />
              <stop offset="100%" stopColor={SPRUCE} stopOpacity="0.00" />
            </linearGradient>
          </defs>

          {/* Horizontal hairlines & y ticks */}
          {[0, 0.25, 0.5, 0.75, 1.0].map((v) => (
            <g key={v}>
              <line x1={padL} x2={padL + plotW} y1={yScale(v)} y2={yScale(v)} stroke="#F1EEE8" strokeWidth={1} />
              <text
                x={padL - 10}
                y={yScale(v) + 3.5}
                textAnchor="end"
                fontSize={10.5}
                fill="#8E8A82"
                fontFamily="var(--font-hx-mono), ui-monospace, monospace"
              >
                {v.toFixed(2)}
              </text>
            </g>
          ))}

          {/* Shaded structural highlight band */}
          {metric === "partial_r2" ? (
            <g>
              <rect
                x={xScale(qL5.depth) - 10}
                y={padT}
                width={xScale(lL7.depth) - xScale(qL5.depth) + 20}
                height={plotH}
                fill="#EEF2F8"
                fillOpacity={0.55}
              />
              <line
                x1={xScale(0.164)}
                x2={xScale(0.164)}
                y1={padT}
                y2={padT + plotH}
                stroke="#C6D3E6"
                strokeWidth={1.2}
                strokeDasharray="3,4"
              />
              <text
                x={xScale(0.285)}
                y={yScale(0.91)}
                fontSize={11.5}
                fontWeight={600}
                fill="#141413"
                fontFamily="Inter, system-ui, sans-serif"
              >
                Shared Layer-5 harmonic peak
              </text>
              <text
                x={xScale(0.285)}
                y={yScale(0.91) + 15}
                fontSize={10.5}
                fill="#6E6B64"
                fontFamily="var(--font-hx-mono), ui-monospace, monospace"
              >
                Qwen3 L5: 0.732 · Llama-3.2 L5: 0.735 (L7: 0.776)
              </text>
              <line
                x1={xScale(lL5.depth) + 6}
                x2={xScale(0.278)}
                y1={yScale(0.76)}
                y2={yScale(0.89)}
                stroke="#CFCAC0"
                strokeWidth={1}
              />
            </g>
          ) : (
            <g>
              <rect
                x={xScale(qL15.depth)}
                y={padT}
                width={Math.max(12, xScale(qL16.depth) - xScale(qL15.depth))}
                height={plotH}
                fill="#EEF2F8"
                fillOpacity={0.75}
              />
              <line
                x1={xScale(qL16.depth)}
                x2={xScale(qL16.depth)}
                y1={padT}
                y2={padT + plotH}
                stroke="#243B6B"
                strokeOpacity={0.35}
                strokeWidth={1.2}
                strokeDasharray="3,4"
              />
              <text
                x={xScale(qL16.depth) + 12}
                y={yScale(0.92)}
                fontSize={11.5}
                fontWeight={600}
                fill={PRUSSIAN}
                fontFamily="Inter, system-ui, sans-serif"
              >
                Qwen3 L15 → L16 1D phase jump
              </text>
              <text
                x={xScale(qL16.depth) + 12}
                y={yScale(0.92) + 15}
                fontSize={10.5}
                fill="#6E6B64"
                fontFamily="var(--font-hx-mono), ui-monospace, monospace"
              >
                0.170 → 0.938 right before L17 QK heads
              </text>
            </g>
          )}

          {/* Subtle gradient area washes */}
          <path d={lPaths.area} fill="url(#hx-llama-area)" />
          <path d={qPaths.area} fill="url(#hx-qwen-area)" />

          {/* Smooth primary curves */}
          <motion.path
            key={`l-${metric}`}
            d={lPaths.line}
            fill="none"
            stroke={SPRUCE}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0.15, opacity: 0.35 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          />
          <motion.path
            key={`q-${metric}`}
            d={qPaths.line}
            fill="none"
            stroke={PRUSSIAN}
            strokeWidth={2.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0.15, opacity: 0.35 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          />

          {/* Key highlight landmarks */}
          {metric === "partial_r2" ? (
            <>
              <circle cx={xScale(qL5.depth)} cy={yScale(qL5.partial_r2)} r={5} fill={PRUSSIAN} stroke="#FFFFFF" strokeWidth={2} />
              <circle cx={xScale(lL5.depth)} cy={yScale(lL5.partial_r2)} r={5} fill={SPRUCE} stroke="#FFFFFF" strokeWidth={2} />
              <circle cx={xScale(lL7.depth)} cy={yScale(lL7.partial_r2)} r={4.2} fill={SPRUCE} stroke="#FFFFFF" strokeWidth={1.8} />
            </>
          ) : (
            <circle cx={xScale(qL16.depth)} cy={yScale(qL16.pca_var_1d)} r={5.5} fill={PRUSSIAN} stroke="#FFFFFF" strokeWidth={2} />
          )}

          {/* Interactive synchronized vertical crosshair */}
          {nearest && hoverDepth !== null && (
            <g className="pointer-events-none">
              <line
                x1={xScale(hoverDepth)}
                x2={xScale(hoverDepth)}
                y1={padT}
                y2={padT + plotH}
                stroke="#8E8A82"
                strokeWidth={1}
                strokeDasharray="2,3"
              />
              <circle cx={xScale(nearest.q.depth)} cy={yScale(nearest.q[metric])} r={5.5} fill={PRUSSIAN} stroke="#FFFFFF" strokeWidth={2} />
              <circle cx={xScale(nearest.l.depth)} cy={yScale(nearest.l[metric])} r={5.5} fill={SPRUCE} stroke="#FFFFFF" strokeWidth={2} />
            </g>
          )}

          {/* Bottom axis */}
          <line x1={padL} x2={padL + plotW} y1={padT + plotH} y2={padT + plotH} stroke="#D4CFC3" strokeWidth={1} />
          {[0, 0.25, 0.5, 0.75, 1.0].map((d) => (
            <text
              key={d}
              x={xScale(d)}
              y={padT + plotH + 18}
              textAnchor="middle"
              fontSize={10.5}
              fill="#8E8A82"
              fontFamily="var(--font-hx-mono), ui-monospace, monospace"
            >
              {Math.round(d * 100)}%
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
            Normalized layer depth l / (L − 1)
          </text>
        </svg>
      </div>

      {/* Integrated bottom legend strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6 py-3 bg-[#FAF9F6] border-t border-[#ECE8DF] text-xs">
        <div className="flex items-center gap-5">
          <span className="inline-flex items-center gap-2 font-medium text-[#243B6B]">
            <span className="w-[14px] h-[2.5px] rounded-full bg-[#243B6B] inline-block" />
            Qwen3-4B (36 layers)
          </span>
          <span className="inline-flex items-center gap-2 font-medium text-[#285E52]">
            <span className="w-[14px] h-[2.5px] rounded-full bg-[#285E52] inline-block" />
            Llama-3.2-3B (28 layers)
          </span>
        </div>
        <span className="hx-mono text-[11px] text-[#8E8A82]">
          {metric === "partial_r2" ? "partial R² beyond token position" : "1D PCA variance share of M[c]"}
        </span>
      </div>
    </div>
  );
}

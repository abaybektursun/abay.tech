"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";

interface HeadRef {
  layer: number;
  head: number;
  score?: number;
}

interface CondStat {
  e: number;
  p: number;
  max_p: number;
}

interface ModelAblation {
  n_layers: number;
  n_heads: number;
  total_heads: number;
  qk4: HeadRef[];
  dla16: HeadRef[];
  rnd20: HeadRef[];
  conditions: Record<"base" | "random20" | "qk4" | "dla16" | "union", CondStat>;
}

interface Props {
  qwen3: ModelAblation;
  llama3: ModelAblation;
}

type CondKey = "base" | "random20" | "qk4" | "dla16" | "union";

const COND_META: { key: CondKey; label: string; danger?: boolean; note: string }[] = [
  { key: "base", label: "Baseline", note: "All 1,824 heads active across both architectures." },
  { key: "random20", label: "Random 20", note: "Matched random-head control: 0% effect (99.8% / 98.3%)." },
  { key: "qk4", label: "Top-4 QK", note: "Boundary-comparison heads ablated: Qwen3 delays +27.8 chars, maxP drops 93% → 55%." },
  { key: "dla16", label: "Top-16 DLA", danger: true, note: "Late newline-writing heads ablated: P(break) drops to 7.4% (Qwen3) and 1.6% (Llama-3.2)." },
  { key: "union", label: "20-Head Circuit", danger: true, note: "Zeroing 1.7% of Qwen3 and 2.4–3.0% of Llama-3.2 eliminates 97–98% of linebreaking." },
];

const PRUSSIAN = "#243B6B";
const SPRUCE = "#285E52";
const TERRA = "#B8422A";
const OCHRE = "#9A6B22";
const SLATE = "#75726B";

function ModelHeadGrid({
  title,
  subtitle,
  model,
  cond,
  baseColor,
}: {
  title: string;
  subtitle: string;
  model: ModelAblation;
  cond: CondKey;
  baseColor: string;
}) {
  const [hovered, setHovered] = useState<{ layer: number; head: number; role: string; score?: number } | null>(null);

  const lookup = useMemo(() => {
    const qk = new Map<string, HeadRef>();
    const dla = new Map<string, HeadRef>();
    const rnd = new Set<string>();
    for (const h of model.qk4) qk.set(`${h.layer}:${h.head}`, h);
    for (const h of model.dla16) dla.set(`${h.layer}:${h.head}`, h);
    for (const h of model.rnd20) rnd.add(`${h.layer}:${h.head}`);
    return { qk, dla, rnd };
  }, [model]);

  const stat = model.conditions[cond];
  const isCollapsed = stat.p < 0.25;

  const cell = 8.4;
  const gap = 2.2;
  const padL = 22;
  const padB = 20;
  const svgW = padL + model.n_layers * (cell + gap) + 6;
  const svgH = model.n_heads * (cell + gap) + padB + 6;

  return (
    <div className="p-5 sm:p-6 bg-white flex flex-col justify-between">
      <div>
        <div className="flex items-baseline justify-between gap-2 mb-1">
          <h4 className="text-[15px] font-semibold text-[#141413] tracking-[-0.01em]">{title}</h4>
          <span className="hx-mono text-[11px] text-[#8E8A82]">{subtitle}</span>
        </div>

        <div className="h-5 mb-3 hx-mono text-[11px] flex items-center text-[#8E8A82]">
          {hovered ? (
            <span className="text-[#141413]">
              <strong>L{hovered.layer}H{hovered.head}</strong> · {hovered.role}
              {hovered.score != null ? ` (${hovered.score})` : ""}
            </span>
          ) : (
            <span>Hover highlighted heads for exact index</span>
          )}
        </div>

        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto block select-none">
          {Array.from({ length: model.n_layers }, (_, l) =>
            Array.from({ length: model.n_heads }, (_, h) => {
              const key = `${l}:${h}`;
              const qkHit = lookup.qk.get(key);
              const dlaHit = lookup.dla.get(key);
              const rndHit = lookup.rnd.has(key);

              let fill = "#EFECE5";
              let role: string | null = null;
              let score: number | undefined;
              let highlight = false;

              if (cond === "random20" && rndHit) {
                fill = SLATE;
                role = "random control (ablated)";
                highlight = true;
              } else if ((cond === "qk4" || cond === "union") && qkHit) {
                fill = OCHRE;
                role = "QK boundary head (ablated)";
                score = qkHit.score;
                highlight = true;
              } else if ((cond === "dla16" || cond === "union") && dlaHit) {
                fill = TERRA;
                role = "DLA newline writer (ablated)";
                score = dlaHit.score;
                highlight = true;
              } else if (cond === "base" && qkHit) {
                fill = "#DEC08A";
                role = "QK boundary head";
                score = qkHit.score;
              } else if (cond === "base" && dlaHit) {
                fill = "#E5A398";
                role = "DLA newline writer";
                score = dlaHit.score;
              }

              const x = padL + l * (cell + gap);
              const y = (model.n_heads - 1 - h) * (cell + gap) + 4;

              return (
                <g key={key}>
                  {highlight && (
                    <rect
                      x={x - 1.6}
                      y={y - 1.6}
                      width={cell + 3.2}
                      height={cell + 3.2}
                      rx={2.8}
                      fill={fill}
                      fillOpacity={0.22}
                    />
                  )}
                  <rect
                    x={x}
                    y={y}
                    width={cell}
                    height={cell}
                    rx={1.8}
                    fill={fill}
                    className={role ? "cursor-pointer transition-opacity hover:opacity-75" : ""}
                    onMouseEnter={() => role && setHovered({ layer: l, head: h, role, score })}
                    onMouseLeave={() => setHovered(null)}
                  />
                </g>
              );
            })
          )}

          {[0, Math.floor(model.n_layers / 2), model.n_layers - 1].map((lt) => (
            <text
              key={lt}
              x={padL + lt * (cell + gap) + cell / 2}
              y={svgH - 4}
              textAnchor="middle"
              fontSize={9.5}
              fill="#8E8A82"
              fontFamily="var(--font-hx-mono), ui-monospace, monospace"
            >
              L{lt}
            </text>
          ))}
          {[0, model.n_heads - 1].map((ht) => (
            <text
              key={ht}
              x={padL - 5}
              y={(model.n_heads - 1 - ht) * (cell + gap) + 11}
              textAnchor="end"
              fontSize={9}
              fill="#8E8A82"
              fontFamily="var(--font-hx-mono), ui-monospace, monospace"
            >
              {ht}
            </text>
          ))}
        </svg>
      </div>

      {/* Editorial survival readout with Newsreader display number */}
      <div className="mt-5 pt-4 border-t border-[#F0EDE6]">
        <div className="flex items-baseline justify-between mb-2">
          <div>
            <div className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#75726B]">
              P(break) at W = 60
            </div>
            <div className="hx-mono text-[10.5px] text-[#8E8A82] mt-0.5">
              E[break] = {stat.e.toFixed(1)} ch · maxP {(stat.max_p * 100).toFixed(1)}%
            </div>
          </div>
          <span
            className={`hx-serif-num text-[30px] leading-none font-normal ${
              isCollapsed ? "text-[#B8422A]" : "text-[#141413]"
            }`}
          >
            {(stat.p * 100).toFixed(1)}%
          </span>
        </div>
        <div className="h-[7px] w-full rounded-full bg-[#EFECE5] overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            initial={false}
            animate={{ width: `${Math.max(1.5, stat.p * 100)}%` }}
            transition={{ type: "spring", stiffness: 220, damping: 26 }}
            style={{ background: isCollapsed ? TERRA : baseColor }}
          />
        </div>
      </div>
    </div>
  );
}

export default function HeadAblationMatrix({ qwen3, llama3 }: Props) {
  const [cond, setCond] = useState<CondKey>("union");
  const activeMeta = COND_META.find((c) => c.key === cond)!;

  return (
    <div className="hx-plate">
      {/* Integrated architectural top bar */}
      <div className="px-5 sm:px-6 py-[14px] bg-[#FAF9F6] border-b border-[#ECE8DF]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-[2px] rounded-lg bg-[#ECE9E1] p-[3px]">
            {COND_META.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setCond(item.key)}
                className="relative px-3 py-[5px] text-xs font-medium rounded-[6px] transition-colors"
                style={{
                  color: cond === item.key ? (item.danger ? TERRA : "#141413") : "#75726B",
                }}
              >
                {cond === item.key && (
                  <motion.span
                    layoutId="ablation-cond-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-[6px] bg-white shadow-sm"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            ))}
          </div>
          <span className="hx-mono text-[10.5px] text-[#8E8A82]">1,824 total heads</span>
        </div>

        <p className={`text-[13px] font-medium mt-3 ${activeMeta.danger ? "text-[#B8422A]" : "text-[#5A5751]"}`}>
          {activeMeta.note}
        </p>
      </div>

      {/* Seamless hairline-divided dual head matrices */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#ECE8DF]">
        <ModelHeadGrid title="Qwen3-4B" subtitle="36 × 32 = 1,152 heads" model={qwen3} cond={cond} baseColor={PRUSSIAN} />
        <ModelHeadGrid title="Llama-3.2-3B" subtitle="28 × 24 = 672 heads" model={llama3} cond={cond} baseColor={SPRUCE} />
      </div>

      {/* Integrated legend footer */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 sm:px-6 py-3 bg-[#FAF9F6] border-t border-[#ECE8DF] hx-mono text-[11px] text-[#6E6B64]">
        <span className="inline-flex items-center gap-2">
          <span className="w-[10px] h-[10px] rounded-[2px] inline-block" style={{ background: OCHRE }} />
          Top-4 QK boundary heads
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-[10px] h-[10px] rounded-[2px] inline-block" style={{ background: TERRA }} />
          Top-16 DLA newline writers
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-[10px] h-[10px] rounded-[2px] inline-block" style={{ background: SLATE }} />
          Random-20 control
        </span>
      </div>
    </div>
  );
}

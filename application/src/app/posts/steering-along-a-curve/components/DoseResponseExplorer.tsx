"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";

interface ScaleRow {
  key: string;
  s: number;
  "6d": Record<string, { e: number; ci: number; p: number }>;
  linear1d: Partial<Record<string, { e: number; p: number }>>;
  random6d: Partial<Record<string, { e: number; p: number }>>;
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

interface Props {
  qwen3: ScaleRow[];
  llama3: ScaleRow[];
  lora: Record<string, LoraRow>;
}

const PRUSSIAN = "#243B6B";
const SPRUCE = "#285E52";
const OCHRE = "#9A6B22";
const TERRA = "#B8422A";

export default function DoseResponseExplorer({ qwen3, llama3, lora }: Props) {
  const [widthKey, setWidthKey] = useState<"60" | "80" | "120">("60");
  const [modelView, setModelView] = useState<"both" | "qwen3" | "llama3">("both");
  const [showLora, setShowLora] = useState<boolean>(true);
  const [hoverS, setHoverS] = useState<number | null>(null);

  const wNum = Number(widthKey);
  const yDomain: [number, number] =
    widthKey === "60" ? [38, 112] : widthKey === "80" ? [52, 134] : [80, 162];

  const W = 820;
  const H = 340;
  const padL = 52;
  const padR = 28;
  const padT = 24;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xScale = (s: number) => padL + ((s - 0.64) / (1.53 - 0.64)) * plotW;
  const yScale = (y: number) =>
    padT + plotH - ((y - yDomain[0]) / (yDomain[1] - yDomain[0])) * plotH;

  const buildPath = (rows: ScaleRow[]) =>
    rows
      .map((r, i) => `${i === 0 ? "M" : "L"}${xScale(r.s).toFixed(1)},${yScale(r["6d"][widthKey].e).toFixed(1)}`)
      .join(" ");

  const buildBand = (rows: ScaleRow[]) => {
    const hi = rows
      .map((r, i) => `${i === 0 ? "M" : "L"}${xScale(r.s).toFixed(1)},${yScale(r["6d"][widthKey].e + r["6d"][widthKey].ci).toFixed(1)}`)
      .join(" ");
    const lo = [...rows]
      .reverse()
      .map((r) => `L${xScale(r.s).toFixed(1)},${yScale(r["6d"][widthKey].e - r["6d"][widthKey].ci).toFixed(1)}`)
      .join(" ");
    return `${hi} ${lo} Z`;
  };

  const rndLevel = useMemo(() => {
    const src = modelView === "llama3" ? llama3 : qwen3;
    const row = src.find((r) => r.random6d[widthKey] != null);
    return row && row.random6d[widthKey] ? row.random6d[widthKey]!.e : wNum;
  }, [qwen3, llama3, widthKey, modelView, wNum]);

  const yTicks =
    widthKey === "60"
      ? [40, 60, 80, 100]
      : widthKey === "80"
        ? [60, 80, 100, 120]
        : [90, 110, 130, 150];

  const nearest = useMemo(() => {
    if (hoverS === null) return null;
    const find = (arr: ScaleRow[]) =>
      arr.reduce((b, r) => (Math.abs(r.s - hoverS) < Math.abs(b.s - hoverS) ? r : b), arr[0]);
    return { q: find(qwen3), l: find(llama3) };
  }, [hoverS, qwen3, llama3]);

  const onMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xSvg = ((e.clientX - rect.left) / rect.width) * W;
    const s = 0.64 + ((xSvg - padL) / plotW) * (1.53 - 0.64);
    if (s >= 0.64 && s <= 1.53) setHoverS(s);
    else setHoverS(null);
  };

  const activeRows = modelView === "llama3" ? llama3 : qwen3;
  const s125 = activeRows.find((r) => Math.abs(r.s - 1.25) < 0.01);
  const s150 = activeRows.find((r) => Math.abs(r.s - 1.5) < 0.01);

  return (
    <div className="hx-plate">
      {/* Integrated architectural top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-[14px] bg-[#FAF9F6] border-b border-[#ECE8DF]">
        <div className="inline-flex rounded-lg bg-[#ECE9E1] p-[3px]">
          {(["60", "80", "120"] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWidthKey(w)}
              className="relative px-3 py-[5px] text-xs font-medium rounded-[6px] hx-mono transition-colors"
              style={{ color: widthKey === w ? "#141413" : "#75726B" }}
            >
              {widthKey === w && (
                <motion.span
                  layoutId="dose-width-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  className="absolute inset-0 rounded-[6px] bg-white shadow-sm"
                />
              )}
              <span className="relative z-10">W = {w}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg bg-[#ECE9E1] p-[3px]">
            {(
              [
                ["both", "Both"],
                ["qwen3", "Qwen3-4B"],
                ["llama3", "Llama-3.2"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setModelView(id)}
                className="relative px-[10px] py-[5px] text-xs font-medium rounded-[6px] transition-colors"
                style={{ color: modelView === id ? "#141413" : "#75726B" }}
              >
                {modelView === id && (
                  <motion.span
                    layoutId="dose-model-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-[6px] bg-white shadow-sm"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            ))}
          </div>

          {modelView !== "llama3" && (
            <button
              type="button"
              onClick={() => setShowLora((v) => !v)}
              className={`hx-mono text-[11px] px-[10px] py-[5px] rounded-lg border transition-colors ${
                showLora
                  ? "bg-[#FAF4E8] border-[#DFCA9F] text-[#9A6B22] font-medium"
                  : "bg-white border-[#E5E1D8] text-[#8E8A82] hover:text-[#5F5C56]"
              }`}
            >
              ◆ LoRA-r8
            </button>
          )}
        </div>
      </div>

      {/* Live readout sub-bar */}
      <div className="px-5 sm:px-6 py-[9px] border-b border-[#F2EFE9] bg-white min-h-[36px] flex flex-wrap items-center justify-between gap-2 hx-mono text-[11.5px]">
        {nearest ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            {(modelView === "both" || modelView === "qwen3") && (
              <span className="text-[#243B6B]">
                Qwen3 (s={nearest.q.s.toFixed(2)}):{" "}
                <strong>{nearest.q["6d"][widthKey].e.toFixed(1)} ± {nearest.q["6d"][widthKey].ci.toFixed(1)} ch</strong>{" "}
                · P={(nearest.q["6d"][widthKey].p * 100).toFixed(1)}%
              </span>
            )}
            {(modelView === "both" || modelView === "llama3") && (
              <span className="text-[#285E52]">
                Llama-3.2 (s={nearest.l.s.toFixed(2)}):{" "}
                <strong>{nearest.l["6d"][widthKey].e.toFixed(1)} ± {nearest.l["6d"][widthKey].ci.toFixed(1)} ch</strong>{" "}
                · P={(nearest.l["6d"][widthKey].p * 100).toFixed(1)}%
              </span>
            )}
          </div>
        ) : (
          <span className="text-[#8E8A82]">
            Hover any scale point s for measured E[break] ± 95% CI and P(break)
          </span>
        )}
        <span className="hidden sm:inline text-[#A39F96]">shaded bands: 95% CI</span>
      </div>

      {/* Main spacious SVG canvas */}
      <div className="px-4 sm:px-6 pt-4 pb-3 bg-white">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block select-none cursor-crosshair"
          onMouseMove={onMouseMove}
          onMouseLeave={() => setHoverS(null)}
        >
          <defs>
            <clipPath id="dose-clip">
              <rect x={padL} y={padT} width={plotW} height={plotH} />
            </clipPath>
          </defs>

          {/* Horizontal gridlines */}
          {yTicks.map((tv) => (
            <g key={tv}>
              <line x1={padL} x2={padL + plotW} y1={yScale(tv)} y2={yScale(tv)} stroke="#F1EEE8" strokeWidth={1} />
              <text
                x={padL - 10}
                y={yScale(tv) + 3.5}
                textAnchor="end"
                fontSize={10.5}
                fill="#8E8A82"
                fontFamily="var(--font-hx-mono), ui-monospace, monospace"
              >
                {tv}
              </text>
            </g>
          ))}

          {/* Baseline s = 1.00 vertical hairline */}
          <line x1={xScale(1.0)} x2={xScale(1.0)} y1={padT} y2={padT + plotH} stroke="#E5E1D8" strokeWidth={1} />

          {/* Hover vertical guide */}
          {nearest && (
            <line
              x1={xScale(nearest.q.s)}
              x2={xScale(nearest.q.s)}
              y1={padT}
              y2={padT + plotH}
              stroke="#8E8A82"
              strokeWidth={1}
              strokeDasharray="2,3"
            />
          )}

          <g clipPath="url(#dose-clip)">
            {/* Ideal E = W * s */}
            <line
              x1={xScale(0.67)}
              y1={yScale(wNum * 0.67)}
              x2={xScale(1.5)}
              y2={yScale(wNum * 1.5)}
              stroke="#9E9A91"
              strokeWidth={1.3}
              strokeDasharray="3,4"
            />

            {/* Random 6D flat line */}
            <line
              x1={padL}
              x2={padL + plotW}
              y1={yScale(rndLevel)}
              y2={yScale(rndLevel)}
              stroke="#D4CFC3"
              strokeWidth={1.3}
              strokeDasharray="6,4"
            />
            <text
              x={padL + 10}
              y={yScale(rndLevel) - 8}
              fontSize={10}
              fill="#8E8A82"
              stroke="#FFFFFF"
              strokeWidth={3}
              paintOrder="stroke"
              fontFamily="var(--font-hx-mono), ui-monospace, monospace"
            >
              Random 6D ({rndLevel.toFixed(1)}, flat)
            </text>

            {/* Llama-3.2 band + curve */}
            {(modelView === "both" || modelView === "llama3") && (
              <g>
                <path d={buildBand(llama3)} fill={SPRUCE} fillOpacity={0.11} />
                <path d={buildPath(llama3)} fill="none" stroke={SPRUCE} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
                {llama3.map((r) => (
                  <circle
                    key={`l-${r.s}`}
                    cx={xScale(r.s)}
                    cy={yScale(r["6d"][widthKey].e)}
                    r={nearest?.l.s === r.s ? 6 : 4}
                    fill={SPRUCE}
                    stroke="#FFFFFF"
                    strokeWidth={1.8}
                  />
                ))}
              </g>
            )}

            {/* Qwen3-4B band + curve */}
            {(modelView === "both" || modelView === "qwen3") && (
              <g>
                <path d={buildBand(qwen3)} fill={PRUSSIAN} fillOpacity={0.12} />
                <path d={buildPath(qwen3)} fill="none" stroke={PRUSSIAN} strokeWidth={2.7} strokeLinecap="round" strokeLinejoin="round" />
                {qwen3.map((r) => (
                  <circle
                    key={`q-${r.s}`}
                    cx={xScale(r.s)}
                    cy={yScale(r["6d"][widthKey].e)}
                    r={nearest?.q.s === r.s ? 6 : 4.2}
                    fill={PRUSSIAN}
                    stroke="#FFFFFF"
                    strokeWidth={1.8}
                  />
                ))}
              </g>
            )}

            {/* Rank-8 LoRA diamond at s = 1.25 */}
            {showLora && modelView !== "llama3" && (
              <g>
                <polygon
                  points={`${xScale(1.25)},${yScale(lora[widthKey].lora_e) - 7} ${xScale(1.25) + 7},${yScale(lora[widthKey].lora_e)} ${xScale(1.25)},${yScale(lora[widthKey].lora_e) + 7} ${xScale(1.25) - 7},${yScale(lora[widthKey].lora_e)}`}
                  fill={OCHRE}
                  stroke="#FFFFFF"
                  strokeWidth={1.8}
                />
                <text
                  x={xScale(1.25) + 12}
                  y={yScale(lora[widthKey].lora_e) + 18}
                  fontSize={10.5}
                  fontWeight={600}
                  fill={OCHRE}
                  stroke="#FFFFFF"
                  strokeWidth={4}
                  paintOrder="stroke"
                  fontFamily="var(--font-hx-mono), ui-monospace, monospace"
                >
                  LoRA-r8 ({lora[widthKey].lora_e.toFixed(1)})
                </text>
              </g>
            )}
          </g>

          {/* Bottom axis */}
          <line x1={padL} x2={padL + plotW} y1={padT + plotH} y2={padT + plotH} stroke="#D4CFC3" strokeWidth={1} />
          {[0.67, 0.8, 1.0, 1.25, 1.5].map((sv) => (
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
            Scale factor s (expected linebreak character vs ideal W · s)
          </text>
        </svg>
      </div>

      {/* Integrated bottom legend + hairline-divided P(break) survival telemetry */}
      <div className="bg-[#FAF9F6] border-t border-[#ECE8DF]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6 py-3 text-xs border-b border-[#ECE8DF]">
          <div className="flex flex-wrap items-center gap-5">
            {(modelView === "both" || modelView === "qwen3") && (
              <span className="inline-flex items-center gap-2 font-medium text-[#243B6B]">
                <span className="w-[14px] h-[2.5px] rounded-full bg-[#243B6B] inline-block" />
                Qwen3-4B (n=16)
              </span>
            )}
            {(modelView === "both" || modelView === "llama3") && (
              <span className="inline-flex items-center gap-2 font-medium text-[#285E52]">
                <span className="w-[14px] h-[2.5px] rounded-full bg-[#285E52] inline-block" />
                Llama-3.2-3B (n=12)
              </span>
            )}
            <span className="text-[#8E8A82]">dotted: ideal {wNum}·s</span>
          </div>
          <span className="hx-mono text-[10.5px] uppercase tracking-[0.1em] text-[#8E8A82]">
            P(break) survival · {modelView === "llama3" ? "Llama-3.2" : "Qwen3-4B"}
          </span>
        </div>

        {s125 && s150 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#ECE8DF]">
            {[
              { label: "s = 1.25", row: s125 },
              { label: "s = 1.50", row: s150 },
            ].map(({ label, row }) => {
              const p6 = row["6d"][widthKey]?.p ?? 0;
              const p1 = row.linear1d[widthKey]?.p;
              const pr = row.random6d[widthKey]?.p;
              return (
                <div key={label} className="px-5 sm:px-6 py-3 flex items-center justify-between gap-3">
                  <span className="hx-mono text-xs font-semibold text-[#141413]">{label}</span>
                  <div className="flex flex-wrap items-center gap-3 hx-mono text-[11.5px]">
                    <span style={{ color: PRUSSIAN }}>
                      6D <strong>{(p6 * 100).toFixed(1)}%</strong>
                    </span>
                    {p1 != null && (
                      <span
                        className="rounded px-[6px] py-[2px] bg-[#FAF0ED] border border-[#EED3CA]"
                        style={{ color: TERRA }}
                      >
                        1D <strong>{(p1 * 100).toFixed(1)}%</strong>
                      </span>
                    )}
                    {pr != null && (
                      <span className="text-[#8E8A82]">Rnd {(pr * 100).toFixed(0)}%</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

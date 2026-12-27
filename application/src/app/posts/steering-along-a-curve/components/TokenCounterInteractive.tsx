"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Play, Pause, RotateCcw } from "lucide-react";

const TOKENS = [
  "In", " 1841", ",", " English", " palae", "ont", "ologist",
  " Richard", " Owen", " referred", " to",
];
const LINE2 = "the genus as Labyrinthodon to describe its folded teeth.";
const TRACK_MAX = 64;
const PRUSSIAN = "#243B6B";

function probAtStep(endChar: number, isFinal: boolean): number {
  if (endChar === 0) return 0.0;
  if (endChar < 44) return 0.002 + 0.008 * (endChar / 44);
  if (!isFinal) {
    const u = (endChar - 44) / 14;
    return 0.01 + 0.32 * Math.pow(u, 2.2);
  }
  return 0.988;
}

export default function TokenCounterInteractive() {
  const [step, setStep] = useState<number>(TOKENS.length);
  const [playing, setPlaying] = useState<boolean>(false);

  const tokenMeta = useMemo(() => {
    let start = 0;
    return TOKENS.map((tk, i) => {
      const len = tk.length;
      const end = start + len;
      const p = probAtStep(end, i === TOKENS.length - 1);
      const row = { i, tk, len, start, end, p };
      start = end;
      return row;
    });
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((prev) => {
        if (prev >= TOKENS.length) {
          setPlaying(false);
          return TOKENS.length;
        }
        return prev + 1;
      });
    }, 340);
    return () => window.clearInterval(id);
  }, [playing]);

  const curC = step > 0 ? tokenMeta[step - 1].end : 0;
  const wrapped = step >= TOKENS.length;
  const pNl = step > 0 ? tokenMeta[step - 1].p : 0;

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
    } else {
      if (step >= TOKENS.length) setStep(0);
      setPlaying(true);
    }
  };

  // Sparkline geometry for P(\n) cliff
  const sparkW = 190;
  const sparkH = 34;
  const sparkPts = tokenMeta.map((t, idx) => ({
    x: 6 + (idx / (tokenMeta.length - 1)) * (sparkW - 12),
    y: sparkH - 5 - t.p * (sparkH - 10),
    active: idx < step,
    latest: idx === step - 1,
  }));
  const sparkPathAll = sparkPts
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");
  const sparkPathActive = sparkPts
    .slice(0, Math.max(0, step))
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");

  return (
    <div className="hx-plate">
      {/* Integrated architectural toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-[14px] bg-[#FAF9F6] border-b border-[#ECE8DF]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-[6px] rounded-lg bg-[#141413] text-white px-3 py-[6px] text-xs font-medium hover:bg-[#2A2926] transition-colors"
          >
            {playing ? <Pause className="w-[13px] h-[13px]" /> : <Play className="w-[13px] h-[13px]" />}
            {playing ? "Pause" : step >= TOKENS.length ? "Replay tokens" : "Play"}
          </button>
          <button
            type="button"
            onClick={() => { setPlaying(false); setStep(0); }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2DED4] bg-white px-3 py-[6px] text-xs font-medium text-[#5F5C56] hover:text-[#141413] hover:border-[#C9C4B8] transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>

        <div className="flex items-center gap-4 hx-mono text-xs">
          <span className="text-[#75726B]">
            token <strong className="text-[#141413]">{step}</strong>/{TOKENS.length}
          </span>
          <span className="inline-flex items-center gap-[6px] rounded-md bg-[#EEF2F8] border border-[#D4DFEE] text-[#243B6B] px-[10px] py-[3px] font-medium">
            c = {curC} / 60 chars
          </span>
        </div>
      </div>

      {/* Main drafting ruler & exact character-proportional token track */}
      <div className="px-5 sm:px-7 py-6 overflow-x-auto bg-white">
        <div className="min-w-[600px]">
          {/* Ruler ticks every 10 chars */}
          <div className="relative h-6 mb-2 border-b border-[#EFECE5] hx-mono text-[10px]">
            {[0, 10, 20, 30, 40, 50, 60].map((mark) => (
              <div
                key={mark}
                className="absolute bottom-0 flex flex-col items-center -translate-x-1/2"
                style={{ left: `${(mark / TRACK_MAX) * 100}%` }}
              >
                <span className={mark === 60 ? "font-semibold text-[#243B6B] mb-1" : "text-[#A39F96] mb-1"}>
                  {mark === 60 ? "W = 60" : mark}
                </span>
                <span
                  className="block w-px"
                  style={{
                    height: mark % 20 === 0 ? 6 : 4,
                    background: mark === 60 ? PRUSSIAN : "#D8D4CA",
                  }}
                />
              </div>
            ))}

            {/* Animated cumulative progress indicator on ruler */}
            <motion.div
              className="absolute bottom-[-1px] left-0 h-[2px] bg-[#243B6B]"
              initial={false}
              animate={{ width: `${(curC / TRACK_MAX) * 100}%` }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
            />
          </div>

          {/* Token chips */}
          <div className="relative pt-2 pb-3">
            {/* W = 60 margin hairline */}
            <div
              className="absolute top-0 bottom-0 border-l-[1.5px] border-dashed border-[#243B6B]/45 pointer-events-none z-10"
              style={{ left: `${(60 / TRACK_MAX) * 100}%` }}
            />

            <div className="relative h-[58px]">
              {tokenMeta.map(({ i, tk, len, start, end }) => {
                const active = i < step;
                const isLatest = i === step - 1;
                const leftPct = (start / TRACK_MAX) * 100;
                const widthPct = (len / TRACK_MAX) * 100;

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => { setPlaying(false); setStep(i + 1); }}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className="absolute top-0 flex flex-col items-center px-[1.5px] group focus:outline-none"
                    title={`Token ${i + 1}: "${tk}" (+${len} chars → c = ${end})`}
                  >
                    <span
                      className={`w-full h-9 rounded-[6px] border flex items-center justify-center hx-mono text-[11.5px] whitespace-pre overflow-hidden transition-all duration-150 ${
                        isLatest
                          ? "bg-[#243B6B] border-[#243B6B] text-white font-semibold shadow-sm"
                          : active
                            ? "bg-[#FAF9F6] border-[#DDD9CE] text-[#141413] group-hover:border-[#243B6B]/60"
                            : "bg-transparent border-dashed border-[#E6E3DB] text-[#D0CCC2] group-hover:border-[#BFB9AC]"
                      }`}
                    >
                      {tk}
                    </span>
                    <span
                      className={`hx-mono text-[10px] mt-[5px] transition-colors ${
                        isLatest
                          ? "text-[#243B6B] font-semibold"
                          : active
                            ? "text-[#75726B]"
                            : "text-[#D4D0C7]"
                      }`}
                    >
                      +{len}
                    </span>
                  </button>
                );
              })}

              {wrapped && (
                <motion.span
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  style={{ left: `${(57.4 / TRACK_MAX) * 100}%` }}
                  className="absolute top-[7px] hx-mono text-sm font-semibold text-[#243B6B] pointer-events-none"
                >
                  ↵
                </motion.span>
              )}
            </div>

            {/* Wrapped second line */}
            <div className="mt-2 pt-3 border-t border-[#F1EEE7]">
              <motion.div
                initial={false}
                animate={{ opacity: wrapped ? 1 : 0.2, y: wrapped ? 0 : 2 }}
                transition={{ duration: 0.25 }}
                className="hx-mono text-[12px] text-[#75726B] tracking-tight"
              >
                {LINE2}
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Integrated bottom telemetry strip with P(\n) cliff sparkline */}
      <div className="px-5 sm:px-6 py-4 bg-[#FAF9F6] border-t border-[#ECE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-3 mb-2">
            <span className="text-xs font-medium text-[#5F5C56]">
              Next-token linebreak probability{" "}
              <span className="hx-mono text-[#141413]">
                P(<code className="rounded bg-white px-1 py-[1px] ring-1 ring-black/[0.08]">\n</code>)
              </span>
            </span>
            <span
              className="hx-serif-num text-[20px] leading-none font-normal"
              style={{ color: pNl > 0.5 ? PRUSSIAN : "#75726B" }}
            >
              {(pNl * 100).toFixed(1)}%
            </span>
          </div>
          <div className="h-[6px] w-full rounded-full bg-[#E6E3DB] overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              initial={false}
              animate={{ width: `${Math.max(1, pNl * 100)}%` }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
              style={{ background: pNl > 0.5 ? PRUSSIAN : "#A39F96" }}
            />
          </div>
          <div className="mt-[6px] text-[11px] text-[#8E8A82]">
            Click any token chip above to inspect its cumulative character position.
          </div>
        </div>

        {/* Mini P(\n) trajectory sparkline */}
        <div className="hidden sm:flex flex-col items-end shrink-0 pl-5 border-l border-[#E6E3DB]">
          <span className="hx-mono text-[9.5px] uppercase tracking-[0.12em] text-[#8E8A82] mb-1">
            P(\n) cliff across tokens
          </span>
          <svg width={sparkW} height={sparkH} className="block overflow-visible">
            <line x1={6} x2={sparkW - 6} y1={sparkH - 5} y2={sparkH - 5} stroke="#E6E3DB" strokeWidth={1} />
            <path d={sparkPathAll} fill="none" stroke="#DDD9CE" strokeWidth={1.5} strokeLinejoin="round" />
            {step > 1 && (
              <path d={sparkPathActive} fill="none" stroke={PRUSSIAN} strokeWidth={2} strokeLinejoin="round" />
            )}
            {step > 0 && (
              <circle
                cx={sparkPts[step - 1].x}
                cy={sparkPts[step - 1].y}
                r={3.5}
                fill={PRUSSIAN}
                stroke="#FAF9F6"
                strokeWidth={1.5}
              />
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}

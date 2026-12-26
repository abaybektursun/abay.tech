"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";
import { COPY } from "./copy";
import data from "./data/helixscale.json";

import { ReadingProgressBar, FloatingSectionRail, type TocItem } from "./components/ArticleChrome";
import TokenCounterInteractive from "./components/TokenCounterInteractive";
import HelixManifoldSandbox from "./components/HelixManifoldSandbox";
import LayerConvergencePlot from "./components/LayerConvergencePlot";
import DoseResponseExplorer from "./components/DoseResponseExplorer";
import HeadAblationMatrix from "./components/HeadAblationMatrix";
import OodZoomPlot from "./components/OodZoomPlot";

import Comments from "@/components/comments";
import { PostEyebrowWithProvenance } from "@/components/ui/ai-provenance";

import "./tokens.css";

const TOC_ITEMS: readonly TocItem[] = [
  { id: "sec-task", number: "01", label: "The Task" },
  { id: "sec-geometry", number: "02", label: "Geometry" },
  { id: "sec-universality", number: "03", label: "Universality" },
  { id: "sec-control", number: "04", label: "Curved Rescaling" },
  { id: "sec-circuit", number: "05", label: "Causal Circuit" },
  { id: "sec-ood", number: "06", label: "Extrapolation" },
  { id: "sec-implications", number: "07", label: "Implications" },
];

const STAT_ACCENTS = ["#B8422A", "#243B6B", "#285E52", "#9A6B22"] as const;

export default function SteeringAlongACurvePage() {
  const c = COPY;

  return (
    <div className="hx-article bg-white relative w-full overflow-x-clip">
      <ReadingProgressBar />
      <FloatingSectionRail items={TOC_ITEMS} />

      <article className="max-w-[660px] mx-auto px-5 sm:px-6 pt-4 pb-24">
        {/* Editorial Hero Header */}
        <motion.header
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="mb-14"
        >
          <PostEyebrowWithProvenance
            ai="steering-along-a-curve"
            className="mb-0 pb-4 border-b border-[#ECE8DF] text-[11px] font-medium uppercase tracking-[0.14em] text-[#75726B]"
          >
            {c.hero.eyebrow}
          </PostEyebrowWithProvenance>

          <h1 className="hx-serif hx-balance text-[42px] sm:text-[60px] font-normal tracking-[-0.03em] leading-[1.03] text-[#141413] mt-7">
            {c.hero.title}
          </h1>

          <p className="mt-6 text-[18px] sm:text-[19.5px] leading-[1.62] text-[#524F49] font-normal">
            {c.hero.deck}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 hx-mono text-[11px] text-[#8E8A82]">
            <span>Qwen3-4B (36L) &amp; Llama-3.2-3B (28L)</span>
            <span className="text-[#D4CFC3]">·</span>
            <span>6 interactive figures</span>
            <span className="text-[#D4CFC3]">·</span>
            <span>9 min read</span>
          </div>
        </motion.header>

        {/* Open Hairline-Ruled Architectural Key Findings Grid */}
        <section className="my-14 md:-mx-16 lg:-mx-28">
          <div className="border-t border-b border-[#141413]/15">
            <div className="grid grid-cols-1 sm:grid-cols-2">
              {c.results.items.map((it, i) => {
                const accent = STAT_ACCENTS[i] ?? "#243B6B";
                const borderClass = [
                  i >= 2 ? "sm:border-t border-[#E6E3DB]" : "",
                  i > 0 ? "border-t sm:border-t-0 border-[#E6E3DB]" : "",
                  i % 2 === 1 ? "sm:border-l border-[#E6E3DB]" : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.05 * i }}
                    className={`py-7 sm:py-8 px-1 sm:px-8 ${i % 2 === 0 ? "sm:pl-2" : "sm:pr-2"} ${borderClass}`}
                  >
                    <div
                      className="w-6 h-[2px] rounded-full mb-4"
                      style={{ background: accent }}
                    />
                    <div
                      className="hx-serif-num text-[34px] sm:text-[40px] font-normal tracking-[-0.025em] leading-[1.05]"
                      style={{ color: accent }}
                    >
                      {it.stat}
                    </div>
                    <h3 className="mt-3 text-[15px] font-semibold leading-[1.38] text-[#141413]">
                      {it.headline}
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-[1.66] text-[#5A5751]">
                      {it.body}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 px-1 sm:px-2 flex flex-wrap items-baseline justify-between gap-2 text-[13px] leading-[1.6] text-[#75726B]">
            <p>{c.results.closing}</p>
          </div>
        </section>

        {/* § 01 — The Task */}
        <Section id="sec-task" number="01" eyebrow="The Task" title={c.puzzle.title}>
          <Body items={c.puzzle.body} />
          <Figure number="Fig. 1" caption={c.figures.tokens}>
            <TokenCounterInteractive />
          </Figure>
        </Section>

        {/* § 02 — Geometry & 1D Collapse */}
        <Section id="sec-geometry" number="02" eyebrow="Geometry" title={c.geometry.title}>
          <Body items={c.geometry.body} />
          <Figure number="Fig. 2" caption={c.figures.helix}>
            <HelixManifoldSandbox qwenScales={data.dose.qwen3} />
          </Figure>

          {/* Editorial pull-quote */}
          <blockquote className="my-12 md:-mx-8 py-7 px-6 sm:px-8 border-t border-b border-[#E5E1D8]">
            <p className="hx-serif italic text-[21px] sm:text-[24px] leading-[1.48] text-[#141413] tracking-[-0.012em]">
              “{c.geometry.closing}”
            </p>
          </blockquote>
        </Section>

        {/* § 03 — Cross-Family Convergence */}
        <Section id="sec-universality" number="03" eyebrow="Universality" title={c.convergence.title}>
          <Body items={c.convergence.body} />
          <Figure number="Fig. 3" caption={c.figures.layers}>
            <LayerConvergencePlot qwen3={data.layers.qwen3} llama3={data.layers.llama3} />
          </Figure>
        </Section>

        {/* § 04 — 84-Parameter Closed-Form Control */}
        <Section id="sec-control" number="04" eyebrow="Curved Rescaling" title={c.control.title}>
          <div className="mt-5 space-y-5 text-[16.5px] leading-[1.78] text-[#383633]">
            <p>
              Let <span className="hx-math">U<sub>6</sub></span> be the top six right singular vectors of the centered mean matrix{" "}
              <span className="hx-math">M</span> (shape <span className="hx-mono text-[14px] text-[#141413]">d<sub>model</sub> × 6</span>, fit strictly on{" "}
              <span className="hx-math">c</span> ≤ 120). Projecting a token vector <span className="hx-math">h</span> into that 6D basis gives{" "}
              <span className="hx-math">z = U<sub>6</sub><sup>T</sup>(h − μ)</span> in six coordinates. For any desired scale{" "}
              <span className="hx-math">s</span>, a single closed-form ridge regression inside those 6 dimensions solves for the{" "}
              <span className="hx-mono text-[14px] text-[#141413]">6×6</span> matrix <span className="hx-math">A<sub>s</sub></span> and 6-vector{" "}
              <span className="hx-math">b<sub>s</sub></span> that map <span className="hx-math">z(c)</span> onto{" "}
              <span className="hx-math">z(c / s)</span>.
            </p>
            <p>
              During inference, on current-line tokens across two adjacent layers (L14–L15 in Qwen3-4B, L4–L5 in Llama-3.2-3B), we replace only those 6 coordinates while leaving the other{" "}
              <span className="hx-math">d<sub>model</sub> − 6</span> dimensions untouched. Across two layers, the operator has{" "}
              <strong className="font-semibold text-[#141413]">84 affine parameters</strong> (<span className="hx-mono text-[14px]">2 × (36 + 6)</span>) and fits in 0.71 seconds on a CPU with zero gradients.
            </p>
          </div>

          {/* Typeset 3-step mathematical operator plate */}
          <div className="my-9 hx-plate">
            <div className="px-5 py-3 bg-[#FAF9F6] border-b border-[#ECE8DF] flex items-center justify-between gap-3">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#6E6B64]">
                Closed-Form 6D Curved Rescaling Operator
              </span>
              <span className="hx-mono text-[10.5px] font-medium text-[#243B6B]">
                84 params · 0.71s CPU SVD
              </span>
            </div>

            <div className="divide-y divide-[#F0EDE6] bg-white">
              {[
                {
                  step: "01",
                  name: "Project",
                  eq: (
                    <>
                      z = U<sub>6</sub><sup>T</sup>(h − μ)
                    </>
                  ),
                  note: "project into 6D helical basis",
                  badge: "ℝᵈ → ℝ⁶",
                  accent: false,
                },
                {
                  step: "02",
                  name: "Rescale",
                  eq: (
                    <>
                      z′ = A<sub>s</sub> z + b<sub>s</sub>
                    </>
                  ),
                  note: "ridge fit mapping c → c / s",
                  badge: "42 / layer",
                  accent: false,
                },
                {
                  step: "03",
                  name: "Inject",
                  eq: (
                    <>
                      h′ = h + U<sub>6</sub>(z′ − z)
                    </>
                  ),
                  note: "replace 6 coords, freeze d − 6",
                  badge: "2 layers · 84p",
                  accent: true,
                },
              ].map((row) => (
                <div
                  key={row.step}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4"
                >
                  <div className="flex items-baseline gap-4 min-w-0">
                    <span className="hx-mono text-[10.5px] font-semibold text-[#9E9A91] w-5 shrink-0">
                      {row.step}
                    </span>
                    <span className="hx-math text-[19px] sm:text-[21px] text-[#141413]">
                      {row.eq}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 pl-9 sm:pl-0 shrink-0">
                    <span className="text-[12.5px] text-[#75726B]">{row.note}</span>
                    <span
                      className={`hx-mono text-[10.5px] px-2 py-[2px] rounded border ${
                        row.accent
                          ? "bg-[#EEF2F8] border-[#C6D3E6] text-[#243B6B] font-semibold"
                          : "bg-[#FAF9F6] border-[#E6E3DB] text-[#6E6B64]"
                      }`}
                    >
                      {row.badge}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[16.5px] leading-[1.78] text-[#383633]">{c.control.body[2]}</p>

          <Figure number="Fig. 4" caption={c.figures.dose}>
            <DoseResponseExplorer
              qwen3={data.dose.qwen3}
              llama3={data.dose.llama3}
              lora={data.lora_s125}
            />
          </Figure>

          <p className="text-[14px] leading-[1.68] text-[#75726B] mt-4">
            {c.control.caveat}
          </p>
        </Section>

        {/* § 05 — Sparse Head Circuit */}
        <Section id="sec-circuit" number="05" eyebrow="Causal Dissection" title={c.circuit.title}>
          <Body items={c.circuit.body} />
          <Figure number="Fig. 5" caption={c.figures.ablation}>
            <HeadAblationMatrix qwen3={data.ablation.qwen3} llama3={data.ablation.llama3} />
          </Figure>
        </Section>

        {/* § 06 — 4× Out of Domain, LoRA, & Negative Results */}
        <Section id="sec-ood" number="06" eyebrow="Extrapolation & Limits" title={c.ood.title}>
          <Body items={c.ood.body} />
          <Figure number="Fig. 6" caption={c.figures.ood}>
            <OodZoomPlot
              ood={data.ood}
              lora={data.lora_s125}
              wqNeg={data.wq_negative}
            />
          </Figure>

          {/* Editorial negative-result notes */}
          <div className="mt-10 space-y-4">
            {c.ood.negatives.map((neg, idx) => (
              <div
                key={neg.label}
                className="rounded-xl border border-[#E5E1D8] border-l-[3px] border-l-[#B8422A] bg-[#FAF9F6] px-5 sm:px-6 py-5"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="hx-mono text-[10px] font-semibold px-[6px] py-[1px] rounded bg-[#FAF0ED] border border-[#EED3CA] text-[#B8422A]">
                    0{idx + 1}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B8422A]">
                    {neg.label}
                  </span>
                </div>
                <p className="text-[14.5px] leading-[1.7] text-[#383633]">
                  {neg.body}
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* § 07 — Implications */}
        <Section id="sec-implications" number="07" eyebrow="Implications" title={c.implications.title}>
          <Body items={c.implications.body} />

          {/* Publication Colophon & References */}
          <div className="mt-12 pt-8 border-t border-[#141413]/15 space-y-6">
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#75726B] mb-2">
                Scope & Limitations
              </div>
              <p className="text-[14px] leading-[1.68] text-[#5A5751]">
                {c.implications.limits}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-[#ECE8DF]">
              <div>
                <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8E8A82] mb-1">
                  Models & Compute
                </div>
                <div className="hx-mono text-[12px] text-[#383633] leading-relaxed">
                  Qwen3-4B (36L, 1,152 heads) · Llama-3.2-3B (28L, 672 heads) · $0.11 retained Colab GPU ($0.36 gross)
                </div>
              </div>
              <div>
                <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8E8A82] mb-1">
                  References
                </div>
                <div className="flex flex-col gap-1 text-[13px] font-medium">
                  <a
                    href="https://x.com/Abaybektursun/status/2125321690574151782"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#141413] underline decoration-[#243B6B]/45 hover:decoration-[#243B6B] underline-offset-4 transition-colors"
                  >
                    Original X thread & video →
                  </a>
                  <a
                    href="https://arxiv.org/abs/2601.04480"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#5F5C56] underline decoration-[#D4CFC3] hover:decoration-[#5F5C56] hover:text-[#141413] underline-offset-4 transition-colors"
                  >
                    Anthropic: When Models Manipulate Manifolds (arXiv:2601.04480) →
                  </a>
                </div>
              </div>
            </div>
          </div>
        </Section>

        {/* Comments */}
        <div className="h-px bg-[#E5E1D8] mt-20" />
        <Comments />
      </article>
    </div>
  );
}

function Section({
  id,
  number,
  eyebrow,
  title,
  children,
}: {
  id: string;
  number: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="mt-20 pt-2 scroll-mt-10"
    >
      <div className="flex items-center gap-2 mb-3 text-[11px] font-medium uppercase tracking-[0.14em]">
        <span className="hx-mono text-[#243B6B] font-semibold">{number}</span>
        <span className="text-[#D4CFC3]">/</span>
        <span className="text-[#75726B]">{eyebrow}</span>
      </div>
      <h2 className="hx-serif hx-balance text-[30px] sm:text-[36px] font-normal tracking-[-0.022em] leading-[1.15] text-[#141413]">
        {title}
      </h2>
      {children}
    </motion.section>
  );
}

function Body({ items }: { items: readonly string[] }) {
  return (
    <div className="mt-5 space-y-5">
      {items.map((p, i) => (
        <p key={i} className="text-[16.5px] leading-[1.78] text-[#383633]">
          {p}
        </p>
      ))}
    </div>
  );
}

function Figure({
  number,
  caption,
  children,
}: {
  number: string;
  caption: string;
  children: ReactNode;
}) {
  return (
    <figure className="my-12 md:-mx-16 lg:-mx-28">
      {children}
      <figcaption className="mt-3 px-1 md:px-16 lg:px-28 text-[13.5px] leading-[1.62] text-[#6E6B64]">
        <span className="font-semibold text-[#141413] mr-2">{number}.</span>
        {caption}
      </figcaption>
    </figure>
  );
}

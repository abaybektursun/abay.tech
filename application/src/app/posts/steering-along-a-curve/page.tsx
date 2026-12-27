"use client";

import { ReactNode } from "react";
import { COPY } from "./copy";
import data from "./data/helixscale.json";

import TokenCounterInteractive from "./components/TokenCounterInteractive";
import HelixManifoldSandbox from "./components/HelixManifoldSandbox";
import LayerConvergencePlot from "./components/LayerConvergencePlot";
import DoseResponseExplorer from "./components/DoseResponseExplorer";
import HeadAblationMatrix from "./components/HeadAblationMatrix";
import OodZoomPlot from "./components/OodZoomPlot";

import Comments from "@/components/comments";
import { PostEyebrowWithProvenance } from "@/components/ui/ai-provenance";

import "./tokens.css";

export default function SteeringAlongACurvePage() {
  const c = COPY;

  return (
    <div className="hx-article bg-white relative w-full overflow-x-clip">
      <article className="max-w-[660px] mx-auto px-5 sm:px-6 pt-4 pb-24">
        {/* Header */}
        <header className="mb-14">
          <PostEyebrowWithProvenance
            ai="steering-along-a-curve"
            className="mb-0 pb-4 font-mono text-[12px] text-[#666560]"
          >
            {c.hero.eyebrow}
          </PostEyebrowWithProvenance>

          <h1 className="hx-balance text-[34px] sm:text-[44px] font-medium tracking-[-0.03em] leading-[1.08] text-neutral-950 mt-2">
            {c.hero.title}
          </h1>

          <p className="mt-5 text-[17px] sm:text-[18px] leading-[1.65] text-[#575652]">
            {c.hero.deck}
          </p>
        </header>

        {/* Section 1 */}
        <Section id="sec-task" title={c.puzzle.title}>
          <Body items={c.puzzle.body} />
          <Figure number="Fig. 1" caption={c.figures.tokens}>
            <TokenCounterInteractive />
          </Figure>
        </Section>

        {/* Section 2 */}
        <Section id="sec-geometry" title={c.geometry.title}>
          <Body items={c.geometry.body} />
          <Figure number="Fig. 2" caption={c.figures.helix}>
            <HelixManifoldSandbox qwenScales={data.dose.qwen3} />
          </Figure>
          <p className="text-[16px] leading-[1.76] text-[#2E2E2B]">
            {c.geometry.closing}
          </p>
        </Section>

        {/* Section 3 */}
        <Section id="sec-universality" title={c.convergence.title}>
          <Body items={c.convergence.body} />
          <Figure number="Fig. 3" caption={c.figures.layers}>
            <LayerConvergencePlot qwen3={data.layers.qwen3} llama3={data.layers.llama3} />
          </Figure>
        </Section>

        {/* Section 4 */}
        <Section id="sec-control" title={c.control.title}>
          <div className="mt-5 space-y-5 text-[16px] leading-[1.76] text-[#2E2E2B]">
            <p>
              Let <span className="hx-math">U<sub>6</sub></span> be the top six right singular vectors of the centered mean matrix{" "}
              <span className="hx-math">M</span> (shape <span className="font-mono text-[13.5px] text-neutral-950">d<sub>model</sub> × 6</span>, fit strictly on{" "}
              <span className="hx-math">c</span> ≤ 120). Projecting a token vector <span className="hx-math">h</span> into that 6D basis gives{" "}
              <span className="hx-math">z = U<sub>6</sub><sup>T</sup>(h − μ)</span> in six coordinates. For any desired scale{" "}
              <span className="hx-math">s</span>, a single closed-form ridge regression inside those 6 dimensions solves for the{" "}
              <span className="font-mono text-[13.5px] text-neutral-950">6×6</span> matrix <span className="hx-math">A<sub>s</sub></span> and 6-vector{" "}
              <span className="hx-math">b<sub>s</sub></span> that map <span className="hx-math">z(c)</span> onto{" "}
              <span className="hx-math">z(c / s)</span>.
            </p>
            <p>
              During inference, on current-line tokens across two adjacent layers (L14–L15 in Qwen3-4B, L4–L5 in Llama-3.2-3B), we replace only those 6 coordinates while leaving the other{" "}
              <span className="hx-math">d<sub>model</sub> − 6</span> dimensions untouched. Across two layers, the operator has{" "}
              <strong className="font-medium text-neutral-950">84 affine parameters</strong> (<span className="font-mono text-[13.5px]">2 × (36 + 6)</span>) and fits in 0.71 seconds on a CPU with zero gradients.
            </p>
          </div>

          {/* Quiet display math block */}
          <div className="my-8 rounded-xl bg-[#F7F7F5] px-6 py-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="hx-math text-[18px] sm:text-[19px]">
                z = U<sub>6</sub><sup>T</sup>(h − μ)
              </span>
              <span className="font-mono text-[12px] text-[#666560]">project into 6D helical basis</span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="hx-math text-[18px] sm:text-[19px]">
                z′ = A<sub>s</sub> z + b<sub>s</sub>
              </span>
              <span className="font-mono text-[12px] text-[#666560]">ridge fit mapping c → c / s</span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="hx-math text-[18px] sm:text-[19px]">
                h′ = h + U<sub>6</sub>(z′ − z)
              </span>
              <span className="font-mono text-[12px] text-[#666560]">replace 6 coords across 2 layers (84 params)</span>
            </div>
          </div>

          <p className="text-[16px] leading-[1.76] text-[#2E2E2B]">{c.control.body[2]}</p>

          <Figure number="Fig. 4" caption={c.figures.dose}>
            <DoseResponseExplorer
              qwen3={data.dose.qwen3}
              llama3={data.dose.llama3}
              lora={data.lora_s125}
            />
          </Figure>

          <p className="text-[14px] leading-[1.68] text-[#666560] mt-4">
            {c.control.caveat}
          </p>
        </Section>

        {/* Section 5 */}
        <Section id="sec-circuit" title={c.circuit.title}>
          <Body items={c.circuit.body} />
          <Figure number="Fig. 5" caption={c.figures.ablation}>
            <HeadAblationMatrix qwen3={data.ablation.qwen3} llama3={data.ablation.llama3} />
          </Figure>
        </Section>

        {/* Section 6 */}
        <Section id="sec-ood" title={c.ood.title}>
          <Body items={c.ood.body} />
          <Figure number="Fig. 6" caption={c.figures.ood}>
            <OodZoomPlot
              ood={data.ood}
              lora={data.lora_s125}
              wqNeg={data.wq_negative}
            />
          </Figure>

          {/* Negative results as clean sub-sections */}
          <div className="mt-10 space-y-6">
            {c.ood.negatives.map((neg) => (
              <div key={neg.label} className="space-y-2">
                <h3 className="text-[16px] font-medium tracking-[-0.015em] text-neutral-950">
                  {neg.label}
                </h3>
                <p className="text-[15.5px] leading-[1.72] text-[#575652]">
                  {neg.body}
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* Section 7 */}
        <Section id="sec-implications" title={c.implications.title}>
          <Body items={c.implications.body} />

          {/* Colophon & References */}
          <div className="mt-12 pt-8 border-t border-black/[0.08] space-y-6">
            <div>
              <h3 className="text-[13px] font-medium text-neutral-950 mb-1.5">
                Scope &amp; limitations
              </h3>
              <p className="text-[14px] leading-[1.68] text-[#575652]">
                {c.implications.limits}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div>
                <div className="text-[13px] font-medium text-neutral-950 mb-1">
                  Models &amp; compute
                </div>
                <div className="font-mono text-[12px] text-[#575652] leading-relaxed">
                  Qwen3-4B (36L, 1,152 heads) · Llama-3.2-3B (28L, 672 heads) · $0.11 retained Colab GPU ($0.36 gross)
                </div>
              </div>
              <div>
                <div className="text-[13px] font-medium text-neutral-950 mb-1">
                  References
                </div>
                <div className="flex flex-col gap-1.5 text-[13.5px]">
                  <a
                    href="https://x.com/Abaybektursun/status/2125321690574151782"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-neutral-900 underline decoration-black/20 hover:decoration-neutral-950 underline-offset-4 transition-colors"
                  >
                    Original X thread &amp; video ↗
                  </a>
                  <a
                    href="https://arxiv.org/abs/2601.04480"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#575652] underline decoration-black/15 hover:decoration-neutral-900 hover:text-neutral-950 underline-offset-4 transition-colors"
                  >
                    Anthropic: When Models Manipulate Manifolds (arXiv:2601.04480) ↗
                  </a>
                </div>
              </div>
            </div>
          </div>
        </Section>

        <div className="h-px bg-black/[0.08] mt-16" />
        <Comments />
      </article>
    </div>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="mt-16 scroll-mt-24">
      <h2 className="hx-balance text-[24px] sm:text-[28px] font-medium tracking-[-0.025em] leading-[1.2] text-neutral-950">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Body({ items }: { items: readonly string[] }) {
  return (
    <div className="mt-4 space-y-5">
      {items.map((p, i) => (
        <p key={i} className="text-[16px] leading-[1.76] text-[#2E2E2B]">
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
    <figure className="my-10 md:-mx-16 lg:-mx-28">
      {children}
      <figcaption className="mt-3 px-1 md:px-16 lg:px-28 text-[13.5px] leading-[1.62] text-[#666560]">
        <span className="font-medium text-neutral-950 mr-1.5">{number}.</span>
        {caption}
      </figcaption>
    </figure>
  );
}

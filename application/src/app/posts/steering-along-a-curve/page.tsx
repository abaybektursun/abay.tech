"use client";

import { Fragment, ReactNode } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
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

function Latex({ expr, block = false }: { expr: string; block?: boolean }) {
  const html = katex.renderToString(expr, {
    displayMode: block,
    throwOnError: false,
    output: "html",
  });
  return block ? (
    <div
      className="overflow-x-auto text-neutral-950"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  ) : (
    <span
      className="text-neutral-950"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** Parses inline $latex$ and `code/token` spans cleanly with zero runtime overhead. */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(\$[^$]+\$|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
          return <Latex key={i} expr={part.slice(1, -1)} />;
        }
        if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
          return (
            <code
              key={i}
              className="mx-[1px] inline-block rounded bg-[#F7F7F5] px-1.5 py-[1px] font-mono text-[0.86em] leading-snug text-neutral-950 ring-1 ring-black/[0.08] whitespace-pre"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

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
            <RichText text={c.hero.deck} />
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
            <RichText text={c.geometry.closing} />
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
          <Body items={c.control.body.slice(0, 2)} />

          {/* KaTeX display math block */}
          <div className="my-8 rounded-xl bg-[#F7F7F5] px-5 sm:px-6 py-5 overflow-x-auto">
            <Latex
              block
              expr={String.raw`\begin{aligned}
z &= U_6^\top (h - \mu) && \text{\small project into 6D helical basis} \\[4pt]
z' &= A_s z + b_s && \text{\small ridge fit mapping } c \to c / s \\[4pt]
h' &= h + U_6 (z' - z) && \text{\small replace 6 coords across 2 layers (84 params)}
\end{aligned}`}
            />
          </div>

          <p className="text-[16px] leading-[1.76] text-[#2E2E2B]">
            <RichText text={c.control.body[2]} />
          </p>

          <Figure number="Fig. 4" caption={c.figures.dose}>
            <DoseResponseExplorer
              qwen3={data.dose.qwen3}
              llama3={data.dose.llama3}
              lora={data.lora_s125}
            />
          </Figure>

          <p className="text-[14px] leading-[1.68] text-[#666560] mt-4">
            <RichText text={c.control.caveat} />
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
                  <RichText text={neg.label} />
                </h3>
                <p className="text-[15.5px] leading-[1.72] text-[#575652]">
                  <RichText text={neg.body} />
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
                <RichText text={c.implications.limits} />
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
          <RichText text={p} />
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
        <RichText text={caption} />
      </figcaption>
    </figure>
  );
}

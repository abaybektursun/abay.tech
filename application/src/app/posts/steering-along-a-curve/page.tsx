"use client";

import {
  EditorialArticle,
  EditorialFigure,
  EditorialHeader,
  EditorialSection,
} from "@/components/editorial";
import { M, RichText } from "@/components/Math";
import { PostEyebrowWithProvenance } from "@/components/ui/ai-provenance";

import { COPY } from "./copy";
import data from "./data/helixscale.json";

import HelixManifoldSandbox from "./components/HelixManifoldSandbox";
import LayerConvergencePlot from "./components/LayerConvergencePlot";
import DoseResponseExplorer from "./components/DoseResponseExplorer";
import HeadAblationMatrix from "./components/HeadAblationMatrix";
import OodZoomPlot from "./components/OodZoomPlot";

import "./tokens.css";

const RESULTS_ROWS = [
  {
    method: "1D Linear (matched $L_2$)",
    params: "$d$ / OLS",
    w60: "$P(\\texttt{\\textbackslash n}): 98.8\\% \\to 2.6\\%$",
    w80: "—",
    ood: "—",
    highlight: false,
  },
  {
    method: "Random 6D (matched $L_2$)",
    params: "84 / rand",
    w60: "$+0.6$ / $0.0$ ch",
    w80: "—",
    ood: "—",
    highlight: false,
  },
  {
    method: "6D Affine (ours)",
    params: "84 / 0.71s CPU",
    w60: "$R^2 = 0.93$ (both)",
    w80: "$+13.7$ / $+11.4$ ch",
    ood: "$397\\!\\to\\!453$ (8/8), $509\\!\\to\\!574$ (7/8)",
    highlight: true,
  },
  {
    method: "Rank-8 LoRA ($W\\!\\in\\!\\{40,60,80\\}$)",
    params: "3.83M / 12.1s GPU",
    w60: "—",
    w80: "Smaller shift; $P = 92/86\\%$",
    ood: "Retrain per $s$",
    highlight: false,
  },
] as const;

export default function SteeringAlongACurvePage() {
  const c = COPY;

  return (
    <EditorialArticle
      className="hx-article"
      showComments
      citation={{
        slug: "steering-along-a-curve",
        title: "Steering Along a Curve",
        date: "2026-04-01",
        bibtexKey: "bektursun2026steering",
      }}
    >
      <EditorialHeader
        eyebrow={
          <PostEyebrowWithProvenance ai="steering-along-a-curve">
            {c.hero.date}
          </PostEyebrowWithProvenance>
        }
        title={c.hero.title}
        deck={<RichText text={c.hero.thesis} />}
      />

      <EditorialFigure
        bleed
        number="Fig. 1"
        caption={<RichText text={c.captions.helix} />}
      >
        <HelixManifoldSandbox qwenScales={data.dose.qwen3} />
      </EditorialFigure>

      <p>
        <RichText text={c.intro} />
      </p>

      {/* Beat 1 — 84-parameter closed-form control & 4× OOD */}
      <EditorialSection id="sec-control" title={c.control.title}>
        <p>
          <RichText text={c.control.body} />
        </p>

        <div className="my-7 overflow-x-auto py-1">
          <M
            block
            expr={String.raw`z = U_6^\top (h - \mu), \qquad z' = A_s z + b_s, \qquad h' = h + U_6(z' - z)`}
          />
        </div>

        <p>
          <RichText text={c.control.note} />
        </p>

        {/* Compact comparison table */}
        <div className="my-[1.8rem] md:-mx-12 lg:-mx-20 overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px] leading-[1.5]">
            <thead>
              <tr className="border-b border-black/[0.12] text-[#676767] font-mono text-[11px]">
                <th className="py-2 pr-3 font-medium">Method</th>
                <th className="py-2 px-3 font-medium">Params / Fit</th>
                <th className="py-2 px-3 font-medium">
                  <M expr="W=60" />
                </th>
                <th className="py-2 px-3 font-medium">
                  <M expr="W=80/120" />
                </th>
                <th className="py-2 pl-3 font-medium">
                  <M expr="4\times\text{ OOD}" />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {RESULTS_ROWS.map((row) => (
                <tr
                  key={row.method}
                  className={
                    row.highlight
                      ? "bg-[#F3F3F2]/80 text-neutral-950 font-medium"
                      : "text-[#3B3A37]"
                  }
                >
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    <RichText text={row.method} />
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[12px] whitespace-nowrap">
                    <RichText text={row.params} />
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <RichText text={row.w60} />
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <RichText text={row.w80} />
                  </td>
                  <td className="py-2.5 pl-3 whitespace-nowrap">
                    <RichText text={row.ood} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <EditorialFigure
          bleed
          number="Fig. 2"
          caption={<RichText text={c.captions.dose} />}
        >
          <DoseResponseExplorer
            qwen3={data.dose.qwen3}
            llama3={data.dose.llama3}
            lora={data.lora_s125}
          />
        </EditorialFigure>
      </EditorialSection>

      {/* Beat 2 — Sparse circuit & two negative results */}
      <EditorialSection id="sec-circuit" title={c.circuit.title}>
        <p>
          <RichText text={c.circuit.body} />
        </p>

        <EditorialFigure
          bleed
          number="Fig. 3"
          caption={<RichText text={c.captions.ablation} />}
        >
          <HeadAblationMatrix
            qwen3={data.ablation.qwen3}
            llama3={data.ablation.llama3}
          />
        </EditorialFigure>

        <ul className="mt-6 space-y-3 text-[16px] leading-[1.64] text-[#282828]">
          {c.circuit.negatives.map((neg) => (
            <li key={neg.label}>
              <strong className="font-semibold text-neutral-950">
                <RichText text={neg.label} />
              </strong>{" "}
              <RichText text={neg.body} />
            </li>
          ))}
        </ul>
      </EditorialSection>

      {/* Supporting evidence (expand on demand) */}
      <section className="mt-[3.1rem] pt-6 border-t border-black/[0.08] space-y-3">
        <details className="group">
          <summary className="cursor-pointer list-none flex items-center justify-between py-2 text-[15px] font-medium text-neutral-900 hover:text-neutral-950">
            <span>
              Cross-family layer geometry (Layer-5 convergence &amp; Qwen3 L16
              jump)
            </span>
            <span className="font-mono text-[12px] text-[#676767] group-open:rotate-45 transition-transform">
              +
            </span>
          </summary>
          <div className="pt-2 pb-2">
            <EditorialFigure
              bleed
              number="Fig. S1"
              caption={<RichText text={c.captions.layers} />}
              className="my-3"
            >
              <LayerConvergencePlot
                qwen3={data.layers.qwen3}
                llama3={data.layers.llama3}
              />
            </EditorialFigure>
          </div>
        </details>

        <details className="group">
          <summary className="cursor-pointer list-none flex items-center justify-between py-2 text-[15px] font-medium text-neutral-900 hover:text-neutral-950">
            <span>
              4× OOD zoom, Rank-8 LoRA comparison &amp; <M expr="W_Q" />{" "}
              negative details
            </span>
            <span className="font-mono text-[12px] text-[#676767] group-open:rotate-45 transition-transform">
              +
            </span>
          </summary>
          <div className="pt-2 pb-2">
            <EditorialFigure
              bleed
              number="Fig. S2"
              caption={<RichText text={c.captions.ood} />}
              className="my-3"
            >
              <OodZoomPlot
                ood={data.ood}
                lora={data.lora_s125}
                wqNeg={data.wq_negative}
              />
            </EditorialFigure>
          </div>
        </details>
      </section>

      {/* Limitations + 1-line colophon */}
      <footer className="mt-8 pt-6 border-t border-black/[0.08] space-y-3 text-[14px] leading-[1.6] text-[#676767]">
        <p>
          <RichText text={c.limits} />
        </p>
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[12px] text-[#676767]">
          <span>Qwen3-4B · Llama-3.2-3B · $0.11 Colab GPU</span>
          <span>·</span>
          <a
            href="https://x.com/Abaybektursun/status/2125321690574151782"
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-950 underline decoration-black/20 hover:decoration-neutral-950 underline-offset-4"
          >
            X thread ↗
          </a>
          <span>·</span>
          <a
            href="https://arxiv.org/abs/2601.04480"
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-950 underline decoration-black/20 hover:decoration-neutral-950 underline-offset-4"
          >
            arXiv:2601.04480 ↗
          </a>
        </p>
      </footer>
    </EditorialArticle>
  );
}

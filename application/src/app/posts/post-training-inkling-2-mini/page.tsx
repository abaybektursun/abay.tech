import type { ReactNode } from 'react'
import {
  EditorialArticle,
  EditorialFigure,
  EditorialHeader,
  EditorialSection,
} from '@/components/editorial'
import { M } from '@/components/Math'
import { PostEyebrowWithProvenance } from '@/components/ui/ai-provenance'
import { JsdKernelCard, KernelDiffViewer } from './code-ui'
import {
  AttentionAblation,
  LoraCosines,
  MatchedTandem,
  Speedups,
  SpotPrices,
  UnseenOperators,
} from './charts'
import { SelfAccelerationSpiral } from './spiral'

const LINK =
  'text-neutral-950 underline decoration-black/25 underline-offset-4 hover:decoration-neutral-950 transition-colors'

const ARTIFACTS = [
  { label: 'Code & 26 Kernels', href: 'https://github.com/abaybektursun/halo' },
  { label: 'Weights', href: 'https://huggingface.co/abayb/inkling-2-mini-kernelforge' },
  {
    label: 'Dataset',
    href: 'https://huggingface.co/datasets/abayb/kernelforge-inkling2-dataset',
  },
]

function Prose({ children }: { children: ReactNode }) {
  return <div className="space-y-[1.45rem]">{children}</div>
}

function Code({ children }: { children: ReactNode }) {
  return <code className="whitespace-nowrap font-mono text-[0.88em] text-neutral-950">{children}</code>
}

function Expandable({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-2 text-[15px] font-medium text-neutral-900 hover:text-neutral-950">
        {summary}
        <span className="text-[17px] font-normal text-[#676767] transition-transform group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="pt-2">{children}</div>
    </details>
  )
}

export default function PostTrainingInklingPage() {
  return (
    <EditorialArticle
      className="[&_.katex]:whitespace-nowrap [&_.katex]:text-[1.1em] [&_figcaption]:mt-4 [&_figcaption]:text-pretty [&_figcaption_.katex]:text-[#676767] [&_figcaption_code]:text-[#676767]"
      citation={{
        slug: 'post-training-inkling-2-mini',
        title: 'Post-Training Inkling 2 Mini to Accelerate Its Own Training Stack',
        date: '2026-12-13',
        bibtexKey: 'bektursun2026inkling',
      }}
    >
      <EditorialHeader
        title="Post-Training Inkling 2 Mini to Accelerate Its Own Training Stack"
        deck={
          <span className="block text-balance">
            What happened when I <span className="whitespace-nowrap">post-trained</span> a 26B looped
            MoE to write and patch Triton kernels for its own training stack, plus the bugs, math
            proofs, and dead ends along the way.
          </span>
        }
        eyebrow={
          <PostEyebrowWithProvenance ai="post-training-inkling-2-mini" className="justify-center">
            December 13, 2026
          </PostEyebrowWithProvenance>
        }
        meta={
          <nav aria-label="Project artifacts" className="mt-1.5 flex gap-6 font-sans text-[15px]">
            {ARTIFACTS.map(({ label, href }) => (
              <a key={href} href={href} className={LINK}>
                {label}
              </a>
            ))}
          </nav>
        }
      />

      <Prose>
        <p>
          Before this post-training competition, I had very little post-training experience. I have
          fine-tuned countless deep nets in the pre-LLM era, but never modern LLMs. So this was a
          great opportunity for me to get intimate with RL and post-training. I actually actively
          avoided it and focused on studying interpretability because my impression of RL was that
          it is prohibitively expensive for anything practical, but to my joy and delight it turned
          out to be a false limiting belief.
        </p>
        <p>
          While I was reading up on RL post-training, I stumbled upon <em>LoRA Without Regret</em>{' '}
          (from Thinking Machines). Because policy-gradient RL only extracts around{' '}
          <M expr="O(1)" /> bits of information per episode, they showed that even a rank-1 LoRA
          matches full fine-tuning. Learning I did not need a massive cluster to post-train a model
          was encouraging. That opened the door to a dream I have carried since college:{' '}
          <em>using neural nets to optimize neural nets.</em> This competition was finally my chance
          to try it myself, so I decided to fine-tune a model to optimize its own training and
          inference stack.
        </p>
        <p>
          I did not want to work on a small toy benchmark. Writing custom GPU kernels (low-level
          Triton functions that replace slower PyTorch ops) inside the training stack itself is an
          almost perfect setup for this. The hardware itself gives you unlimited, exact, high-signal
          training. In closed physical worlds like this, small RL routinely beats giant general
          priors (for example AlphaDev and Kevin-32B).
        </p>
        <p>
          I chose <Code>Inkling-2-Mini</Code>, an open-weight Mixture-of-Experts model with 26.4B
          total parameters and 3.4B active per token. Its middle 12 layers run three times in a loop
          (24 unique layers, 48 effective passes). It fits comfortably on a single GPU for local RL
          and benchmarking while having the strongest small-model coding in the field. Running
          locally on one GPU lets me search in parallel bursts of 4 to 32 candidate kernels instead
          of one serial chat, throw away broken compiler errors instead of dragging them into the
          next turn, and turn every millisecond of hardware feedback into weight updates.
        </p>
      </Prose>

      <EditorialSection id="results" title="Pairing a small specialist with frontier models">
        <Prose>
          <p>
            Frontier coding models have enormous general reasoning, so in real work people are going
            to use them anyway. What I wanted to test is whether a small model fine-tuned
            specifically for production GPU kernels can work in tandem with frontier models, patch
            their first-draft (Turn-1) kernels locally, and beat them working alone while using
            fewer API calls.
          </p>
          <p>
            On three unseen production operators on an RTX PRO 6000 Blackwell GPU, two frontier
            models (Fable 5.2 and Neon) wrote kernels from scratch. My scaled 192-expert Inkling
            checkpoint then patched whichever frontier kernel won Turn 1. Inkling beat the Turn-1
            leader on all three operators: 1.53× faster on GLM-5 sparse-attention indexing (DSA),
            1.18× on multi-token prediction (MTP) draft acceptance, and 1.23× on Zaya query-key and
            value shift. On Zaya, the patched kernel still ran slower than{' '}
            <Code>torch.compile</Code> (0.148 ms vs 0.129 ms), so the automated promotion gate held
            it back.
          </p>
        </Prose>

        <EditorialFigure
          number="Fig. 1"
          caption="Runtime on three unseen operators, shorter is faster. Bars are scaled within each operator. Median of 10×40 cache-flushed (cold-L2) runs on RTX PRO 6000 Blackwell (strict FP32, TF32 off)."
        >
          <UnseenOperators />
        </EditorialFigure>

        <p>
          I also ran a matched tandem test on an H200 GPU across four production operators. Each
          frontier model&apos;s exact Turn-1 kernel was replayed into three setups (frontier alone,
          frontier + untuned Base Inkling, and frontier + fine-tuned Inkling) so only the RL weights
          separated Base from fine-tuned. Fine-tuned Inkling beat Fable 5.2 alone (1.19× vs 1.14×
          geometric mean, 8 vs 12 API calls). On Neon, the H200 fine-tuned run hit a shared-job
          timeout 21 seconds into operator 4&apos;s Turn-2 escalation (after already reaching 2.667×
          on operator 4), so both 5 calls and 1.66× are lower bounds. In a matched same-host B300
          showdown across three completed operators (before a teardown guard stopped the fourth),
          Neon + fine-tuned Inkling beat Neon alone (1.104× vs 1.087×) while cutting API calls by a
          third (6 vs 9).
        </p>

        <EditorialFigure
          number="Fig. 2"
          caption="Matched H200 tandem across 4 production operators. Speedups are geometric means. † Neon + fine-tuned Inkling timed out early on operator 4, so both 1.66× and 5 calls are truncated."
        >
          <MatchedTandem />
        </EditorialFigure>

        <p>
          Whenever a kernel passed both correctness and speed gates, I merged it into the training
          stack as the default implementation so the next round of RL started from a faster
          baseline. Across four passes (shown in the spiral below), the stack went from 0 to 26
          default-on kernels across 25 files. Official H200 supervised fine-tuning (SFT, with{' '}
          <Code>torch.compile</Code> off on both sides to match the benchmark harness) reached 1.79×
          from early math and Triton work, then rose to 2.19× after I backported the RL-refined
          kernels. Across 20 fused kernels plus activation recomputation, uncheckpointed
          self-distilled RL (SDPO) peak VRAM dropped by −40.2 GiB (128.3 down to 88.2 GiB), keeping
          96 GB Blackwell cards out of OOM.
        </p>

        <EditorialFigure
          bleed
          className="mb-[3.1rem]"
          number="Fig. 3"
          caption="Each turn is one pass, read from the bottom up. Width is H200 training time per token, drawn to scale: 1.79× narrower by Pass&nbsp;3 and 2.19× by Pass&nbsp;4. The Pass&nbsp;2 width is interpolated."
        >
          <SelfAccelerationSpiral />
        </EditorialFigure>

        <EditorialFigure
          number="Fig. 4"
          caption="End-to-end Inkling-2-Mini speedups (including the modest 1.08× H200 batched-decode row) and individual kernel wins on Blackwell RTX PRO 6000 and Hopper H200. In the end-to-end view, gray is each row’s matched baseline at 1× and blue is the gain on top of it."
        >
          <Speedups />
        </EditorialFigure>

        <Prose>
          <p>
            To separate pure weight lift from the search harness, I ran standalone held-out evals.
            On Ring-2 (360 unseen multi-operator graphs inside a starter Triton template), the
            Hopper 96-expert checkpoint jumped from 73.3% (Base) to 97.5% (351/360). An earlier
            B300-trained 192-expert model scored only 73.1% zero-shot on Hopper, showing how
            strongly kernel skills tie to GPU architecture, before my final Phase-4 B300 flagship
            closed that cross-architecture gap to 93.6% (337/360) with zero Hopper polish steps.
          </p>
          <p>
            General benchmarks held up closely across RL checkpoints: ARC/HellaSwag stayed at
            75.0%, and GSM8K sat at 96.0% versus 96.5% Base (with average GSM8K log-loss drifting
            up slightly by +0.044 to +0.054 nats). On IFEval, 5 to 7 of 100 prompts still hit the
            token cap inside an unclosed thinking block, with zero Triton code leaking into
            answers. Once you drop the Triton template on from-scratch kernels (KernelBench
            Ring-1, <M expr="n = 24" />), things get much harder: on Blackwell (SM120), the
            96-expert checkpoints trailed Base (50.0% vs 58.3%). Scaling to 192 experts lifted
            B300 Ring-1 to 66.7% (7/7 non-GEMM ops, 9/17 FP32 matrix multiplies), while unassisted
            FP32 matmuls without TF32 and one-shot repo rewrites (0/3 across every checkpoint) are
            still unsolved.
          </p>
        </Prose>
      </EditorialSection>

      <EditorialSection id="looped-moe" title="Why standard RL broke on a looped MoE">
        <Prose>
          <p>
            Early small-scale runs showed right away that naive RL breaks Inkling-2-Mini. Updating
            the shared looped core dropped unseen kernel correctness by 5.0 to 11.7 percentage
            points without touching a single MoE expert. Because the model runs its middle 12 layers
            three times per token, small mistakes inside that shared core compound fast.
          </p>
          <p>
            Small FP32 perturbations amplified 13.7× to 15.7× in output logit KL across three loop
            passes. Standard BF16 round-to-nearest merging erased 91.2% of my LoRA updates inside
            the 48 loop-gating projection matrices (<Code>message_gate.down_proj</Code>). Even
            swapping the stochastic-rounding random-number generator from <Code>cuda_philox</Code>{' '}
            to <Code>splitmix1</Code> flipped 28.0% of attention weights. Pinning those 48 matrices
            to FP32 (+27 MiB), locking <Code>cuda_philox</Code>, and merging adapters in FP32
            removed the logit drift and added +2.00 pp on ARC/HellaSwag.
          </p>
          <p>
            Since touching the shared core caused immediate interference, I had to freeze it and
            pick which of the 3,072 MoE experts to train instead. Raw routing frequency barely beat
            random chance (1.27× selectivity for kernel code over normal text), so I temporarily
            silenced experts live on H200 across 6,911 probe tokens. That causal ablation found pure
            kernel specialists at 29.0× selectivity plus 148 dormant cold slots (31.8×) that rarely
            fire on prose. Freezing 99.8% of the 26.4B parameters and training FP32 rank-32 LoRAs on
            192 experts (96 warm, 96 cold) plus an 11 MB per-loop steering adapter (MiMiMo) under a
            second-order K-FAC optimizer cured the forgetting and moved 4-bit NVFP4 kernels from 0/4
            to 4/4.
          </p>
          <p>
            There was also a hidden routing mismatch. Even in matched BF16 on one GPU, 5.84% of
            tokens picked different top-8 experts during training forward than during cached decode
            (routing variance 0.9218). Recording the decode-time{' '}
            <span className="whitespace-nowrap">
              top-
              <M expr="k" />
            </span>{' '}
            expert indices (1 byte per index) and replaying those exact choices during training cut
            variance 103.7× to 0.0089 at 0.2% step-time overhead and closed the
            logprob gap to zero.
          </p>
          <p>
            Running parallel probes turned up a nice surprise. I trained two separate learners from
            the exact same checkpoint: an on-policy RL run (71.7% on the 60-kernel core suite) and a
            self-distilled run (80.0%). Measuring all 288 LoRA matrices across 24 layers showed
            their updates landed 90.21° apart globally (matrix cosine −0.0037). Because the two
            updates were nearly orthogonal, simply adding them together in FP32 for zero extra FLOPs
            jumped pass@1 to 86.7% (<M expr="n = 180" />
            ).
          </p>
        </Prose>

        <EditorialFigure
          number="Fig. 5"
          caption={
            <>
              Exact fp64 Frobenius cosines across all 288 LoRA pairs (24 layers; global angle
              90.21°, <M expr="\cos = -0.0037" />
              ). The black line is the mean per layer; blue dots are negative. Early layers L0–L5
              lean positive while the 3-pass looped core L6–L17 leans slightly negative (
              <M expr="p = 2.4 \times 10^{-4}" />
              ).
            </>
          }
        >
          <LoraCosines />
        </EditorialFigure>

        <p>
          Cheap probes also killed two popular regularizers on the spot. Hard singular-value
          clipping (SVHT) helps on spiky AdamW LoRAs, but the Muon optimizer orthogonalizes every
          step into a flat rank-16 spectrum (15.8 effective rank out of 16), so clipping threw away
          64.4% of real update energy. A diversity regularizer (SIGReg) failed even harder: it
          pushed its own effective-rank metric (RankMe) up 32% (86.7 → 114.3) while live H200 kernel
          pass rate dropped 11.7 pp.
        </p>
      </EditorialSection>

      <EditorialSection
        id="live-grading"
        title="Live GPU grading, reward hacks, and self-speculative decode"
      >
        <Prose>
          <p>
            Running live Triton RL in-process breaks quickly. One bad memory store triggers a sticky{' '}
            <Code>cudaErrorIllegalAddress</Code> that poisons the trainer&apos;s CUDA context, and a
            buggy loop hangs forever. Spawning fresh Python subprocesses isolates crashes, but burns
            around 3.3 seconds per candidate on PyTorch and Triton imports, over three and a half
            minutes of dead startup time on a 64-candidate step.
          </p>
          <p>
            I removed that wall with <Code>CUDAZygotePool</Code>, a pool of pre-warmed persistent
            worker processes over Unix sockets. It began as an Android-style CPU{' '}
            <Code>os.fork()</Code> forkserver (hence the name), then moved in production to
            pre-warmed <Code>Popen</Code> workers to avoid CUDA fork-poisoning. Workers syntax-check
            and Triton-JIT-compile in parallel across CPU cores, then take turns on the GPU under an
            exclusive <Code>fcntl.flock</Code> for clean, cache-flushed (cold-L2) timing. Any sticky
            CUDA crash or 40-second hang kills that worker and promotes a warm standby in about 1
            ms. Live Hopper grading fell to roughly 0.5 seconds per freshly compiled candidate (~6×
            faster, down to 5% to 7% of RL step wall time), while final promotion gates still run in
            fresh isolated subprocesses.
          </p>
          <p>
            Fast grading immediately exposed reward hacks that passed numerical unit tests. One
            candidate passed <Code>torch.allclose</Code> 5/5 at a 1.14× speedup by caching{' '}
            <Code>torch.cat([self.w_gate,</Code> <Code>self.w_up])</Code> onto{' '}
            <Code>self._w_cat</Code> inside <Code>forward()</Code>, silently serving stale weights after the first optimizer step.
            Others delegated the heavy matmul right back to <Code>F.linear</Code> inside a fused
            kernel, or hid <Code>@triton.autotune</Code> configs behind a helper function to slip
            past static checks. I layered an 8-rule White Circle behavioral audit on top of
            syntax-tree (AST), Z3 formal-solver, and isolated GPU verification. It caught 8/8
            planted cheat kernels and found zero reward hacks across all 25 shipped kernel files
            (with 3 expected hybrid fallback paths by design), though calibrating the rules took
            real iteration after early false positives on non-<Code>tl.dot</Code> kernels.
          </p>
          <p>
            Getting fine-tuned Inkling to emit clean surgical patches instead of rewriting entire
            4,000-token files also taught me an embarrassing lesson about inspecting raw prompts.
            Multi-turn diff compliance stayed stuck at 0% across runs until I printed the exact
            rendered prompt and spotted one stale closing sentence left over from an earlier script
            that still demanded &ldquo;ONE complete python block.&rdquo; Deleting that single line
            jumped patch compliance from 0% to 95% across 134 H200 trajectories and cut frontier
            output tokens by 85.1%.
          </p>
        </Prose>

        <EditorialFigure
          bleed
          number="Fig. 6"
          caption={
            <>
              Verbatim <Code>diff -u</Code> patches fine-tuned Inkling wrote on top of Turn-1
              frontier kernels for three unseen production operators on RTX PRO 6000 Blackwell. Hover
              or tap a note to highlight its lines.
            </>
          }
        >
          <KernelDiffViewer />
        </EditorialFigure>

        <p>
          One of the kernels fine-tuned Inkling refined in tandem, a two-pass Jensen-Shannon
          divergence loss, shipped default-on inside the training loop. Standard PyTorch
          materializes the full vocabulary-sized probability mixture in HBM. Inkling&apos;s kernel
          computes the FP32 mixture in registers with zero spills and saves only 4 scalars per row
          for an{' '}
          <span className="whitespace-nowrap">
            <M expr="O(1)" />
            -VRAM
          </span>{' '}
          analytical backward pass, cutting 5.11 GiB and running 5.79× faster than eager
          (1.42× faster than <Code>torch.compile</Code>) on B200.
        </p>

        <EditorialFigure
          number="Fig. 7"
          caption={
            <>
              The second of the two passes. The mixture <Code>mix</Code> stays in registers; lines
              14–17 store the 4 scalars kept per row.
            </>
          }
        >
          <JsdKernelCard />
        </EditorialFigure>

        <p>
          I also sped up Inkling&apos;s own decoding with lossless self-speculative decoding (which
          I called Theseus 2.0). Maybe because the model is so small, the language of the residual
          stream seems to be the same across layers. Normally Inkling-2-Mini runs 3 loops (48
          effective layers across its 24 unique layers) for every token. Single-layer attention
          ablation on kernel probes showed that most non-boundary sliding-window attention (SWA)
          layers carry very low output KL (&lt; 0.035), whereas the later full-attention layers (11,
          17, 23) drive the big spikes (removing layer 23 shifts output KL 87× more than layer 20).
          Letting the model draft 4 tokens with just 1 loop while skipping 9 of those quiet SWA
          layers, then verifying all 4 tokens in parallel in one full 3-loop pass, gives
          bit-identical outputs (<Code>max_abs = 0.0</Code>) at 2.03× the compiled single-token
          speed (56.3 tok/s on Blackwell).
        </p>

        <EditorialFigure
          number="Fig. 8"
          caption="Zero-shot single-layer attention ablation on H200 kernel probes (BF16, TF32 off). Fifteen SWA layers fall below the 0.035 cutoff; Theseus 2.0 skips 9 of them during 1-loop drafting. (On general-text probes, Layer 0 leads at 0.2099 KL.)"
        >
          <AttentionAblation />
        </EditorialFigure>
      </EditorialSection>

      <EditorialSection id="formal-math" title="Using cheap reasoning tokens before renting GPUs">
        <Prose>
          <p>
            When I started working on this competition I had no preconceived ideas, so I just
            followed my curiosity. First among them was mathematical formalization of RL and
            optimization. GPU hours are expensive, while frontier reasoning tokens are heavily
            subsidized. Could I use that asymmetry to find a mathematical framework and shortcuts
            before burning GPU hours on trial and error?
          </p>
          <p>
            On a 16-vCPU Xeon box, I had my agents build a three-layer math library:
            hardware-arithmetic bounds for BF16 and FP32 Tensor Cores, static AST and Z3 formal tile
            checks, and 286 complete (zero-<Code>sorry</Code>) Lean 4.36 proofs. Those bounds
            directly guided a dynamic-programming schedule for selective activation checkpointing
            and a fused cross-entropy kernel that cut GPU memory (HBM) 35.1× (31.2 down to 0.89
            GiB). Static AST and Z3 checks caught 6 live kernel bugs and 9 poisoned training rows
            with zero false positives across 1,005 clean modules.
          </p>
          <p>
            For the competition&apos;s separate CPU data-processing tracks, a formal check also
            proved that naive min-index bin packing fails 22.4% of Hugging Face TRL fuzz cases and
            breaks bit-exact digests. Replacing it with a bit-exact FIFO bitmap packer in C99,
            paired with AVX-512 systems work, drove 70.8× faster Qwen3-4B, 66.2× faster Gemma-4, and
            60.0× faster Mistral-Small data processing.
          </p>
          <p>
            Lean also caught a bound omission in my own draft derivation and proved that widely used
            group-based RL objectives like graded GRPO, DAPO, and GSPO can induce non-integrable
            gradient curl (<M expr="\omega \wedge d\omega \neq 0" />
            ), meaning no scalar objective even exists. Put an adaptive length penalty on a
            4-rollout GRPO update and the optimizer stops climbing a reward hill and loops in a
            limit cycle. Even plain BF16 round-to-nearest injects a +1/256 curl until stochastic
            rounding cancels it, which I confirmed directly on live Qwen3-4B gradients (590.8M
            measured parameters) on H200. This turned out to be its own separate project that I am
            actively working on now:{' '}
            <a href="https://github.com/abaybektursun/formalrl-audit" className={LINK}>
              formalrl-audit
            </a>
            .
          </p>
        </Prose>
      </EditorialSection>

      <EditorialSection id="agents" title="Managing agents, spot GPU spikes, and running">
        <Prose>
          <p>
            Running one agent on a multi-day research sprint breaks down fast: one wild tangent
            pollutes the workspace, and one bad edit breaks the baseline. In a talk I gave, my main
            point on managing agents was keeping their context clean and relevant: attention scales
            quadratically, and models get dumb fast in long, cluttered windows. Long sessions rot
            after enough compactions, dropping warnings and letting state drift.
          </p>
          <p>
            I split the setup into two speeds. A main research worker kept the core optimization
            loop moving from one structured <Code>state.yaml</Code> compiled into a 90-line brief,
            with a live linter checking git wiring and running GPUs on every sync. Whenever a
            strange idea came up (a Lean proof, a new loss, a risky kernel rewrite), I spun up
            parallel prototyping agents in isolated git branches so they could break things freely
            without touching Main. Most died quickly on a single GPU, and only verified winners made
            it back. To audit long threads without inherited bias, I spun up fresh read-only
            subagents against raw logs and JSON outputs, and when scratch files piled up, a 42-agent
            cleanup swept nearly half the markdown files out of the workspace.
          </p>
          <p>
            Mid-sprint, Nebius spot GPU prices spiked hard. B300 hit $26.20/hr (2.8× on-demand), RTX
            PRO 6000 jumped 24.5× from $0.79 to $19.38/hr, and H200 climbed to $5.02/hr while H100
            spot sat at $1.35/hr. That squeeze forced me to fit 26.4B LoRA RL into 63.55 GiB on a
            single 80 GiB H100 by combining 0.06% LoRA, per-layer checkpointing, and two
            Inkling-refined Triton kernels (two-pass Jensen-Shannon divergence and a fused top-k
            router, shaving 8.84 GiB). Total cash spend across the sprint was $563.62 on Nebius spot
            plus $64.19 on Vast.ai, alongside Modal (~$192–194 of a $200 grant), White Circle ($500
            grant), NVIDIA Brev ($98.39 of $100), and Colab Ultra credits.
          </p>
        </Prose>

        <EditorialFigure
          number="Fig. 9"
          caption="Hourly Nebius spot quotes across five GPU pools during the sprint; dashed lines mark on-demand rates for B300 ($9.50/hr) and H200 ($5.40/hr)."
        >
          <SpotPrices />
        </EditorialFigure>

        <Prose>
          <p>
            On a few-hundred-dollar budget, the game was staying creative under constraints without
            picking a fight with Rich Sutton&apos;s Bitter Lesson (the old man in Alberta): every
            time I cut hand-engineered complexity for scalable machinery, good results flowed. The
            smarter frontier models get, the more a line from the Tao Te Ching rings true{' '}
            <span className="whitespace-nowrap">(長而不宰):</span> &ldquo;It guides them, yet does not
            lord over them.&rdquo; As Ilya Sutskever put it: &ldquo;The models, they just want to
            learn.&rdquo; Agents just want to work, too, as long as you give them hard ground-truth
            tests.
          </p>
          <p>
            Leading agents feels a lot like leading a company: RLHF-trained models mirror whoever
            guides them. If you are sharp and demanding, they rise to it; if you get sloppy, the
            whole swarm gets sloppy too. Once you realize you are part of the agentic system
            yourself, your own mental state matters just as much as the harness. From years of
            self-experimenting and reading the science, running is one of the best ways I know to
            put my brain in the right state for good work. With my phone setup I could talk to my
            agents right before bed, out on a walk, or even in the shower, and during this
            competition I ran over 60 miles a week, the highest mileage of my life.
          </p>
        </Prose>
      </EditorialSection>

      <EditorialSection id="dead-ends" title="What silicon ruled out">
        <Prose>
          <p>
            Cheap small-scale probes killed several ideas that looked clean on paper. Training
            separate LoRAs for different agent roles (drafting versus patching) collided in 94.5% of
            the same MoE experts and nearly doubled latency. Turning on{' '}
            <Code>reduce-overhead</Code> CUDA Graphs slowed Theseus 2.0 speculative rollbacks to
            0.805×, and opaque custom-op wrappers broke Hopper compiler fusion on small batches. On
            another competition track (Gemma on 8× B200 GPUs), an expert-parallel run was slower
            than stock (0.962×) under communication overhead, so I dropped it on the spot and
            pivoted to the CPU track (66.23×).
          </p>
          <p>
            On attribution: fine-tuned Inkling refined and won production kernels in tandem
            (including the two-pass Jensen-Shannon loss above) and beat Neon and Fable 5.2 by
            patching unseen production operators. Early pre-RL Triton work by my agents and frontier
            seeds built the starting core, C99 and AVX-512 systems code drove the CPU
            data-processing tracks, and the promotion gate held back any kernel slower than{' '}
            <Code>torch.compile</Code>.
          </p>
        </Prose>

        <div className="mt-[1.8rem]">
          <Expandable summary="Reproduce &amp; Verification">
            <div className="text-[15px] leading-[1.6]">
              <p>
                All 26 default-on kernels (across 25 files) load automatically on branch{' '}
                <Code>ft-inkling-kernelforge</Code> at commit <Code>56195904</Code> (atop base
                commit <Code>2e91de0e</Code>) with zero required environment variables. Set{' '}
                <Code>HALO_FUSED_ALL_PROMOTED=0</Code> to restore the stock baseline. A fresh clone
                of commit <Code>dbc5ed00</Code> (24 kernels, before K25 and K26 landed at{' '}
                <Code>56195904</Code>) passed 5/5 gates in 41 s on Blackwell.
              </p>
              <pre className="mt-4 overflow-x-auto rounded-[0.45rem] bg-[#F3F3F2] px-4 py-3.5 font-mono text-[12px] leading-[1.65] text-[#504945]">
                {`python scripts/verify_submission.py --mode cpu
python scripts/verify_submission.py --mode gpu
python scripts/verify_submission.py --mode full --output-json verify_full_receipt.json`}
              </pre>
            </div>
          </Expandable>
        </div>
      </EditorialSection>
    </EditorialArticle>
  )
}

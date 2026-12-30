'use client'

import { useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { EditorialFrame } from '@/components/editorial'
import { cn } from '@/lib/utils'
import { Tab } from './tab'

// ─── Python and Triton syntax colours ────────────────────────────────

/** Capture groups, in order: comment, string, number, keyword, function call. */
const TOKEN =
  /(#.*)|("[^"]*"|'[^']*')|\b(\d+(?:\.\d+)?(?:e-?\d+)?)\b|\b(and|as|def|elif|else|False|for|from|if|import|in|None|not|or|return|True|while|with)\b|([A-Za-z_]\w*)(?=\()/

const TOKEN_COLORS = [
  'italic text-[#5F5E59]',
  'text-[#166534]',
  'text-[#9A3412]',
  'font-medium text-[#1D4ED8]',
  'text-[#0E4F6E]',
]

/** `split` keeps every character: plain text sits at each sixth index, with the five capture groups between. */
export function highlightPython(source: string) {
  return source.split(TOKEN).map((part, i) =>
    part && i % 6 ? (
      <span key={i} className={TOKEN_COLORS[(i % 6) - 1]}>
        {part}
      </span>
    ) : (
      part
    )
  )
}

/**
 * One line of code. The gutter stays in place while the code scrolls sideways, and the code fades
 * out at both edges instead of being cut mid-word. Both edges take the background of the line.
 */
function CodeLine({ gutter, className, children, ...props }: ComponentProps<'div'> & { gutter: ReactNode }) {
  return (
    <div className={cn('flex bg-white', className)} {...props}>
      <span className="sticky left-0 z-10 flex shrink-0 select-none items-center bg-inherit text-right text-[11px] tabular-nums text-[#5F5E59] [mask-image:linear-gradient(to_left,transparent,#000_10px)]">
        {gutter}
      </span>
      <span className="whitespace-pre">{children}</span>
      <span className="sticky right-0 ml-auto w-10 shrink-0 bg-inherit [mask-image:linear-gradient(to_left,#000,transparent)]" />
    </div>
  )
}

const CODE_HEADER = 'border-b border-black/[0.08] bg-[#F7F7F5] px-4 py-2.5 font-mono leading-[1.6]'
const CODE_SCROLLER = 'overflow-auto overscroll-x-contain focus-visible:outline-offset-[-2px]'
const CODE_LINES = 'w-max min-w-full font-mono text-[12px] leading-[1.65] text-neutral-900'

// ─── Two-pass Jensen-Shannon divergence kernel ───────────────────────

const JSD_LINES = [
  'ls = xs - lse_s',
  'lt = xt - lse_t',
  'a = lt + log_b',
  'b = ls + log_1mb',
  'mix = tl.maximum(a, b) + tl.log(1.0 + tl.exp(-tl.abs(a - b)))',
  'pt = tl.exp(lt)',
  'ps = tl.exp(ls)',
  't_term = tl.where(mask & (pt > 0.0), pt * (lt - mix), 0.0)',
  's_term = tl.where(mask & (ps > 0.0), ps * (ls - mix), 0.0)',
  'acc_t += tl.sum(t_term, axis=0)',
  'acc_s += tl.sum(s_term, axis=0)',
  '',
  'res = (beta * acc_t + (1.0 - beta) * acc_s) * T2',
  'tl.store(out_ptr + row, tl.sum(res, axis=0))',
  'tl.store(lse_s_ptr + row, tl.sum(lse_s, axis=0))',
  'tl.store(lse_t_ptr + row, tl.sum(lse_t, axis=0))',
  'tl.store(k_s_ptr + row, tl.sum(acc_s, axis=0))',
]

export function JsdKernelCard() {
  return (
    <EditorialFrame>
      <div className={cn(CODE_HEADER, 'text-[11.5px] text-[#575652]')}>
        <div className="font-medium text-neutral-950">distillation_divergences.py</div>
        _jsd_fwd_kernel · Pass 2 · 0&nbsp;B spill&nbsp;· 5.79×&nbsp;vs&nbsp;eager&nbsp;· 1.42×&nbsp;vs&nbsp;compile
      </div>
      <div tabIndex={0} role="region" aria-label="Kernel source" className={cn(CODE_SCROLLER, 'py-3')}>
        <div className={CODE_LINES}>
          {JSD_LINES.map((line, i) => (
            <CodeLine
              key={i}
              gutter={<span className="w-10 pr-3">{i + 1}</span>}
              className="hover:bg-[#F7F7F5]"
            >
              {highlightPython(line)}
            </CodeLine>
          ))}
        </div>
      </div>
    </EditorialFrame>
  )
}

// ─── Verbatim diffs with numbered notes ──────────────────────────────

interface KernelDiff {
  id: string
  tab: string
  verdict: 'Promoted' | 'Held'
  verdictText: string
  shape: string
  oldFile: string
  newFile: string
  /** `at` is the diff line that carries the note's number; `lines` are the ranges it highlights. */
  notes: { at: number; lines: [number, number][]; title: string; body: string; extra?: string }[]
  diff: string[]
}

const KERNEL_DIFFS: KernelDiff[] = [
  {
    id: 'glm5',
    tab: 'GLM-5 DSA Indexer',
    verdict: 'Promoted',
    verdictText: '1.53× vs Neon · 8.57× vs torch.compile',
    shape: 'Q=2048, P=1024, H=32, D=128\u00a0· BF16 in, FP32 out\u00a0· Forward',
    oldFile: 'op5_glm5_dsa_indexer_scores_neon.py',
    newFile: 'op5_glm5_dsa_indexer_scores_winner.py',
    notes: [
      {
        at: 4,
        lines: [[4, 17]],
        title: 'Exit early on fully masked tiles',
        body: 'Loads the visibility mask before the matmul and returns early if no position in the tile is visible.',
        extra: '43.75% of 128-wide tiles are fully masked.',
      },
      {
        at: 24,
        lines: [[24, 41]],
        title: 'One pass over the head dimension',
        body: 'Drops the inner d0 loop: one 128-wide tile covers D\u00a0=\u00a0128, with evict_first L2 hints on pool_keys.',
        extra: 'Shipped version adds a D\u00a0<=\u00a0128 guard.',
      },
      {
        at: 60,
        lines: [[60, 64]],
        title: 'Wider tiles',
        body: 'BLOCK_P and BLOCK_D double from 64 to 128.',
        extra: 'Hopper ptxas registers drop from 211 to 146 with 0\u00a0B spill.',
      },
    ],
    diff: [
      '@@ -43,34 +43,42 @@',
      '     q_base = query_ptr + pid_q * stride_qq',
      '     w_base = weights_ptr + pid_q * stride_wq',
      ' ',
      '+    vis = tl.load(',
      '+        visible_ptr + pid_q * stride_vq + p_offs * stride_vp,',
      '+        mask=p_mask,',
      '+        other=0,',
      '+    )',
      '+    if tl.max(vis, axis=0) == 0:',
      '+        fmin = tl.full((BLOCK_P,), fmin_val, dtype=tl.float32)',
      '+        tl.store(',
      '+            out_ptr + pid_q * stride_oq + p_offs * stride_op,',
      '+            fmin,',
      '+            mask=p_mask,',
      '+        )',
      '+        return',
      '+',
      '     for h0 in range(0, H, BLOCK_H):',
      '         h_offs = h0 + tl.arange(0, BLOCK_H).to(tl.int64)',
      '         h_mask = h_offs < H',
      ' ',
      '         acc = tl.zeros((BLOCK_P, BLOCK_H), dtype=tl.float32)',
      ' ',
      '-        for d0 in range(0, D, BLOCK_D):',
      '-            d_offs = d0 + tl.arange(0, BLOCK_D).to(tl.int64)',
      '-            d_mask = d_offs < D',
      '+        d_offs = tl.arange(0, BLOCK_D).to(tl.int64)',
      '+        d_mask = d_offs < D',
      ' ',
      '-            k_ptrs = pool_keys_ptr + p_offs[:, None] * stride_kp + d_offs[None, :] * stride_kd',
      '-            k_tile = tl.load(k_ptrs, mask=p_mask[:, None] & d_mask[None, :], other=0.0)',
      '+        k_ptrs = pool_keys_ptr + p_offs[:, None] * stride_kp + d_offs[None, :] * stride_kd',
      '+        k_tile = tl.load(k_ptrs, mask=p_mask[:, None] & d_mask[None, :], other=0.0, eviction_policy="evict_first")',
      ' ',
      '-            q_ptrs = q_base + h_offs[:, None] * stride_qh + d_offs[None, :] * stride_qd',
      '-            q_tile = tl.load(q_ptrs, mask=h_mask[:, None] & d_mask[None, :], other=0.0)',
      '+        q_ptrs = q_base + h_offs[:, None] * stride_qh + d_offs[None, :] * stride_qd',
      '+        q_tile = tl.load(q_ptrs, mask=h_mask[:, None] & d_mask[None, :], other=0.0)',
      ' ',
      '-            acc += tl.dot(k_tile, tl.trans(q_tile), input_precision="ieee", out_dtype=tl.float32)',
      '+        acc += tl.dot(k_tile, tl.trans(q_tile), input_precision="ieee", out_dtype=tl.float32)',
      ' ',
      '         acc = tl.maximum(acc * scale, 0.0).to(tl.float32)',
      ' ',
      '         w_h = tl.load(w_base + h_offs * stride_wh, mask=h_mask, other=0.0).to(tl.float32)',
      '         out_p += tl.sum(acc * w_h[None, :], axis=1)',
      ' ',
      '-    vis = tl.load(',
      '-        visible_ptr + pid_q * stride_vq + p_offs * stride_vp,',
      '-        mask=p_mask,',
      '-        other=0,',
      '-    )',
      '     fmin = tl.full((BLOCK_P,), fmin_val, dtype=tl.float32)',
      '     out_p = tl.where(vis != 0, out_p, fmin)',
      ' ',
      '@@ -109,9 +117,9 @@',
      '         vis_u8 = visible.bool().view(torch.uint8)',
      '         fmin_val = float(torch.finfo(torch.float32).min)',
      ' ',
      '-        BLOCK_P = 64',
      '+        BLOCK_P = 128',
      '         BLOCK_H = 32',
      '-        BLOCK_D = 64',
      '+        BLOCK_D = 128',
      '         grid = (Q, triton.cdiv(P, BLOCK_P))',
    ],
  },
  {
    id: 'mtp',
    tab: 'MTP Draft Acceptance',
    verdict: 'Promoted',
    verdictText: '1.18× vs Fable 5.2 · 1.19× vs torch.compile',
    shape: 'M=1024, V=131072\u00a0· BF16 logits\u00a0· two-pass online softmax\u00a0· Forward',
    oldFile: 'op6_mtp_draft_acceptance_fable.py',
    newFile: 'op6_mtp_draft_acceptance_winner.py',
    notes: [
      {
        at: 4,
        lines: [
          [4, 7],
          [37, 38],
          [41, 42],
        ],
        title: 'L2 cache hints on both passes',
        body: 'Pass 1 loads use evict_last, pass 2 loads use evict_first across the same logits rows.',
      },
      {
        at: 21,
        lines: [
          [21, 29],
          [11, 12],
          [17, 18],
          [39, 40],
          [43, 44],
        ],
        title: 'Argmax only on a new block max',
        body: 'tl.argmax runs only if a block beats the running best; redundant tl.where masks are dropped since exp(-inf)\u00a0=\u00a00.',
      },
      {
        at: 52,
        lines: [
          [52, 53],
          [61, 62],
        ],
        title: '4× wider vocabulary tile',
        body: 'BLOCK_V widens from 1024 to 4096 and num_stages increases from 2\u00a0to\u00a03.',
      },
    ],
    diff: [
      '@@ -26,24 +26,23 @@',
      '         v_offs = v0 + tl.arange(0, BLOCK_V)',
      '         v_mask = v_offs < V',
      '         v_i64 = v_offs.to(tl.int64)',
      '-        a = tl.load(lt_ptr + row_t + v_i64 * stride_tv, mask=v_mask, other=-float("inf")).to(tl.float32)',
      '-        b = tl.load(ld_ptr + row_d + v_i64 * stride_dv, mask=v_mask, other=-float("inf")).to(tl.float32)',
      "+        a = tl.load(lt_ptr + row_t + v_i64 * stride_tv, mask=v_mask, other=-float(\"inf\"), eviction_policy='evict_last').to(tl.float32)",
      "+        b = tl.load(ld_ptr + row_d + v_i64 * stride_dv, mask=v_mask, other=-float(\"inf\"), eviction_policy='evict_last').to(tl.float32)",
      ' ',
      '         a_max = tl.max(a, axis=0)',
      '         new_mp = tl.maximum(m_p, a_max)',
      '-        l_p = l_p * tl.exp(m_p - new_mp) + tl.sum(tl.where(v_mask, tl.exp(a - new_mp), 0.0), axis=0)',
      '+        l_p = l_p * tl.exp(m_p - new_mp) + tl.sum(tl.exp(a - new_mp), axis=0)',
      '         m_p = new_mp',
      ' ',
      '         b_max = tl.max(b, axis=0)',
      '         new_mq = tl.maximum(m_q, b_max)',
      '-        l_q = l_q * tl.exp(m_q - new_mq) + tl.sum(tl.where(v_mask, tl.exp(b - new_mq), 0.0), axis=0)',
      '+        l_q = l_q * tl.exp(m_q - new_mq) + tl.sum(tl.exp(b - new_mq), axis=0)',
      '         m_q = new_mq',
      ' ',
      '-        b_argmax_local = tl.argmax(b, axis=0)',
      '-        cand_idx = (v0 + b_argmax_local).to(tl.int32)',
      '-        is_better = b_max > best_q_val',
      '-        best_q_idx = tl.where(is_better, cand_idx, best_q_idx)',
      '-        best_q_val = tl.where(is_better, b_max, best_q_val)',
      '+        if b_max > best_q_val:',
      '+            b_argmax_local = tl.argmax(b, axis=0)',
      '+            best_q_idx = (v0 + b_argmax_local).to(tl.int32)',
      '+            best_q_val = b_max',
      ' ',
      '     lse_p = m_p + tl.log(l_p)',
      '     lse_q = m_q + tl.log(l_q)',
      '@@ -53,10 +52,10 @@',
      '         v_offs = v0 + tl.arange(0, BLOCK_V)',
      '         v_mask = v_offs < V',
      '         v_i64 = v_offs.to(tl.int64)',
      '-        a = tl.load(lt_ptr + row_t + v_i64 * stride_tv, mask=v_mask, other=-float("inf")).to(tl.float32)',
      '-        b = tl.load(ld_ptr + row_d + v_i64 * stride_dv, mask=v_mask, other=-float("inf")).to(tl.float32)',
      '-        p = tl.where(v_mask, tl.exp(a - lse_p), 0.0)',
      '-        q = tl.where(v_mask, tl.exp(b - lse_q), 0.0)',
      "+        a = tl.load(lt_ptr + row_t + v_i64 * stride_tv, mask=v_mask, other=-float(\"inf\"), eviction_policy='evict_first').to(tl.float32)",
      "+        b = tl.load(ld_ptr + row_d + v_i64 * stride_dv, mask=v_mask, other=-float(\"inf\"), eviction_policy='evict_first').to(tl.float32)",
      '+        p = tl.exp(a - lse_p)',
      '+        q = tl.exp(b - lse_q)',
      '         overlap += tl.sum(tl.minimum(p, q), axis=0)',
      ' ',
      '     best_idx_i64 = best_q_idx.to(tl.int64)',
      '@@ -86,7 +85,7 @@',
      '         top1_target_prob = torch.empty(M, device=logits_target.device, dtype=torch.float32)',
      '         top1_exact = torch.empty(M, device=logits_target.device, dtype=torch.bool)',
      ' ',
      '-        BLOCK_V = 1024',
      '+        BLOCK_V = 4096',
      ' ',
      '         _mtp_acceptance_kernel[(M,)](',
      '             logits_target, logits_draft, target_ids,',
      '@@ -95,6 +94,6 @@',
      '             logits_target.stride(0), logits_target.stride(1),',
      '             logits_draft.stride(0), logits_draft.stride(1),',
      '             target_ids.stride(0),',
      '-            num_warps=8, num_stages=2,',
      '+            num_warps=8, num_stages=3,',
      '         )',
      '         return accepted_prob, top1_target_prob, top1_exact',
    ],
  },
  {
    id: 'zaya',
    tab: 'Zaya QK + Value Shift',
    verdict: 'Held',
    verdictText: '1.23× vs Neon · 0.87× vs torch.compile (held)',
    shape: 'B=2, S=2048, Hq=16, Hkv=4, D=128\u00a0· BF16\u00a0· Forward + Backward',
    oldFile: 'op7_zaya_qk_cross_residual_vshift_neon.py',
    newFile: 'op7_zaya_qk_cross_residual_vshift_winner.py',
    notes: [
      {
        at: 4,
        lines: [
          [4, 5],
          [13, 14],
        ],
        title: 'Channel tile 128 → 256',
        body: 'BLOCK_C\u00a0=\u00a0256 covers all VHALF\u00a0=\u00a0256 channels in one tile for both forward and backward.',
      },
      {
        at: 22,
        lines: [[22, 23]],
        title: 'More sequence splits in backward',
        body: 'n_splits cap increases from 32 to 128, doubling the kernel grid from 128 to 256 programs.',
      },
      {
        at: 25,
        lines: [
          [4, 5],
          [13, 14],
          [22, 23],
        ],
        title: 'Three changed lines',
        body: 'Only host-side launch constants changed; no kernel body edited. Slower than torch.compile (0.148 ms vs 0.129 ms), so the promotion gate held it.',
      },
    ],
    diff: [
      '@@ -277,7 +277,7 @@',
      ' ',
      '         if B > 0 and S > 0:',
      '             BLOCK_D = 128',
      '-            BLOCK_C = 128',
      '+            BLOCK_C = 256',
      '             _zaya_qk_fwd_kernel[(B * S, Hkv, triton.cdiv(D, BLOCK_D))](',
      '                 pq,',
      '                 pk,',
      '@@ -364,7 +364,7 @@',
      ' ',
      '         if B > 0:',
      '             BLOCK_D = 128',
      '-            BLOCK_C = 128',
      '+            BLOCK_C = 256',
      '             if S > 0:',
      '                 _zaya_qk_bwd_kernel[(B * S, Hkv, triton.cdiv(D, BLOCK_D))](',
      '                     dq,',
      '@@ -383,7 +383,7 @@',
      '                     num_stages=2,',
      '                 )',
      ' ',
      '-            n_splits = max(1, min(32, S))',
      '+            n_splits = max(1, min(128, S))',
      '             dstart_part = torch.empty((B, n_splits, VHALF), device=device, dtype=torch.float32)',
      '             _zaya_vshift_bwd_kernel[(B, n_splits, triton.cdiv(VHALF, BLOCK_C))](',
      '                 dv,',
    ],
  },
]

/** Splits off each line's sign and counts old and new line numbers from the hunk headers. */
function parseDiff(diff: string[]) {
  let oldLine = 0
  let newLine = 0
  return diff.map((line) => {
    const sign = line[0]
    if (sign === '@') {
      ;[oldLine, newLine] = line.match(/\d+(?=,)/g)!.map(Number)
      return { sign, code: line }
    }
    return {
      sign,
      code: line.slice(1),
      oldLine: sign === '+' ? undefined : oldLine++,
      newLine: sign === '-' ? undefined : newLine++,
    }
  })
}

/** Background per line sign, at rest and while its note is active. */
const LINE_COLORS: Record<string, [string, string]> = {
  '+': ['bg-[#EAF6EE]', 'bg-[#CBE9D4]'],
  '-': ['bg-[#FDEFEF]', 'bg-[#F9D6D6]'],
  ' ': ['bg-white', 'bg-[#EDF2FE]'],
  '@': ['bg-[#F7F7F5] text-[#575652]', ''],
}

function NoteNumber({ active, children }: { active: boolean; children: number }) {
  return (
    <span
      className={cn(
        'flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-sans text-[10px] font-medium text-white transition-colors',
        active ? 'bg-[#1D4ED8]' : 'bg-neutral-950'
      )}
    >
      {children}
    </span>
  )
}

export function KernelDiffViewer() {
  const [index, setIndex] = useState(0)
  const [active, setActive] = useState<number | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const { id, verdictText, shape, oldFile, newFile, notes, diff } = KERNEL_DIFFS[index]
  const isActive = (line: number) =>
    active !== null && notes[active].lines.some(([from, to]) => line >= from && line <= to)
  const count = (sign: string) => diff.filter((line) => line[0] === sign).length

  function showNote(note: number) {
    setActive(note)
    const line = scroller.current!.querySelector<HTMLElement>(`[data-line="${notes[note].lines[0][0]}"]`)!
    scroller.current!.scrollTo({ top: line.offsetTop - 40 })
    scroller.current!.scrollIntoView({ block: 'nearest' })
  }

  return (
    <>
      <div role="tablist" aria-label="Kernel" className="grid grid-cols-3 gap-x-4 md:flex md:gap-x-7">
        {KERNEL_DIFFS.map(({ id, tab, verdict }, i) => (
          <Tab
            key={id}
            selected={i === index}
            onSelect={() => {
              setIndex(i)
              setActive(null)
            }}
          >
            {tab}
            <span
              className={cn(
                'text-[12px] font-normal',
                verdict === 'Promoted' ? 'text-[#1D4ED8]' : 'text-[#9A3412]'
              )}
            >
              {verdict}
            </span>
          </Tab>
        ))}
      </div>
      <div className="my-3 flex flex-wrap justify-between gap-x-6 text-[13px] leading-[1.5] text-[#666560]">
        <span className="text-neutral-950">{verdictText}</span>
        <span className="text-balance">{shape}</span>
      </div>

      <EditorialFrame>
        <div className={cn(CODE_HEADER, 'flex flex-wrap items-center justify-between gap-x-4 text-[11px] md:text-[11.5px]')}>
          <div>
            <div className="text-[#9F1239]">--- {oldFile}</div>
            <div className="text-[#166534]">+++ {newFile}</div>
          </div>
          <div className="font-medium">
            <span className="text-[#166534]">+{count('+')}</span>{' '}
            <span className="text-[#9F1239]">−{count('-')}</span>
          </div>
        </div>

        <div
          key={id}
          ref={scroller}
          tabIndex={0}
          role="region"
          aria-label={`Diff of ${newFile}`}
          className={cn(CODE_SCROLLER, 'relative max-h-[26rem] scroll-mt-24 motion-safe:scroll-smooth')}
        >
          <div className={CODE_LINES}>
            {parseDiff(diff).map(({ sign, code, oldLine, newLine }, i) => {
              const note = notes.findIndex(({ at }) => at === i)
              return (
                <CodeLine
                  key={i}
                  data-line={i}
                  className={cn('transition-colors', LINE_COLORS[sign][isActive(i) ? 1 : 0])}
                  gutter={
                    <>
                      <span className="flex w-7 justify-center">
                        {note >= 0 && (
                          <button
                            type="button"
                            aria-label={`Highlight the lines of note ${note + 1}`}
                            aria-pressed={active === note}
                            onClick={() => setActive(active === note ? null : note)}
                          >
                            <NoteNumber active={active === note}>{note + 1}</NoteNumber>
                          </button>
                        )}
                      </span>
                      <span className="w-7 pr-2 max-md:hidden">{oldLine}</span>
                      <span className="w-7 pr-2 max-md:hidden">{newLine}</span>
                      <span className="w-7 pr-2 md:hidden">{newLine ?? oldLine}</span>
                      <span
                        className={cn(
                          'w-6 text-left text-[12px] font-medium',
                          sign === '+' ? 'text-[#166534]' : 'text-[#9F1239]'
                        )}
                      >
                        {sign === '@' ? '' : sign.replace('-', '−')}
                      </span>
                    </>
                  }
                >
                  {sign === '@' ? code : highlightPython(code)}
                </CodeLine>
              )
            })}
            <div className="pointer-events-none sticky bottom-0 z-20 h-10 bg-gradient-to-t from-white" />
          </div>
        </div>

        <div className="grid divide-black/[0.08] border-t border-black/[0.08] text-[13px] leading-[1.55] text-[#575652] max-md:divide-y md:grid-cols-3 md:divide-x">
          {notes.map(({ title, body, extra }, i) => (
            <button
              key={title}
              type="button"
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => showNote(i)}
              className={cn(
                'flex flex-col items-start p-4 text-left transition-colors focus-visible:outline-offset-[-2px]',
                active === i && 'bg-[#F5F8FF]'
              )}
            >
              <span className="flex gap-2 text-[14px] font-medium leading-5 tracking-[-0.01em] text-neutral-950">
                <span className="flex h-5 items-center">
                  <NoteNumber active={active === i}>{i + 1}</NoteNumber>
                </span>
                <span className="text-balance">{title}</span>
              </span>
              <span className="mt-1 block text-pretty">{body}</span>
              {extra && (
                <span className="mt-1.5 block text-pretty font-mono text-[11.5px] text-[#666560]">{extra}</span>
              )}
            </button>
          ))}
        </div>
      </EditorialFrame>
    </>
  )
}

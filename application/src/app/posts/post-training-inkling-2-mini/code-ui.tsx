'use client'

import React, { useMemo, useState } from 'react'

// ─── Python / Triton Syntax Tokenizer (pure JSX, zero dangerouslySetInnerHTML) ───

const PY_KEYWORDS = new Set([
  'for',
  'in',
  'if',
  'else',
  'elif',
  'return',
  'def',
  'and',
  'or',
  'not',
  'None',
  'True',
  'False',
  'import',
  'from',
  'while',
  'with',
  'as',
])

const TOKEN_RE =
  /(#.*$)|("[^"]*"|'[^']*')|(\b\d+(?:\.\d+)?(?:e-?\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)(\s*\()?|([^#"'\sA-Za-z_0-9]+|\s+)/g

export function highlightPython(src: string): React.ReactNode[] {
  const out: React.ReactNode[] = []
  TOKEN_RE.lastIndex = 0
  let m: RegExpExecArray | null
  let key = 0

  while ((m = TOKEN_RE.exec(src)) !== null) {
    if (m[1]) {
      out.push(
        <span key={key++} className="text-[#8E8D87] italic">
          {m[1]}
        </span>
      )
    } else if (m[2]) {
      out.push(
        <span key={key++} className="text-[#166534]">
          {m[2]}
        </span>
      )
    } else if (m[3]) {
      out.push(
        <span key={key++} className="text-[#9A3412]">
          {m[3]}
        </span>
      )
    } else if (m[4]) {
      const ident = m[4]
      const paren = m[5] ?? ''
      if (PY_KEYWORDS.has(ident)) {
        out.push(
          <span key={key++} className="text-[#1D4ED8] font-medium">
            {ident}
          </span>
        )
        if (paren) out.push(<React.Fragment key={key++}>{paren}</React.Fragment>)
      } else if (paren) {
        out.push(
          <span key={key++} className="text-[#0E4F6E]">
            {ident}
          </span>
        )
        out.push(<React.Fragment key={key++}>{paren}</React.Fragment>)
      } else {
        out.push(<React.Fragment key={key++}>{ident}</React.Fragment>)
      }
    } else if (m[6]) {
      out.push(<React.Fragment key={key++}>{m[6]}</React.Fragment>)
    }
  }
  return out
}

// ─── Verbatim Two-Pass Jensen-Shannon Divergence Kernel Card ─────────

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
    <div className="my-8 border border-neutral-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#F7F7F5] border-b border-neutral-200 font-mono text-[11.5px]">
        <span className="text-neutral-900 font-medium">distillation_divergences.py</span>
        <span className="text-[#575652]">
          _jsd_fwd_kernel · Pass 2 · 0 B spill · 5.79× vs eager · 1.42× vs compile
        </span>
      </div>
      <div className="overflow-x-auto bg-white py-3">
        <pre className="font-mono text-[12px] leading-[1.65] text-neutral-900">
          {JSD_LINES.map((line, i) => (
            <div key={i} className="flex px-4 hover:bg-[#FAF9F6]">
              <span className="w-7 shrink-0 select-none text-right pr-3 text-[#A8A7A1] tabular-nums">
                {i + 1}
              </span>
              <span className="whitespace-pre">{line ? highlightPython(line) : ' '}</span>
            </div>
          ))}
        </pre>
      </div>
    </div>
  )
}

// ─── Upgraded Editorial Verbatim Diff Viewer ─────────────────────────

interface DiffNote {
  at: number
  lines: [number, number][] | null
  title: string
  body: string
  extra?: string
}

interface DiffOp {
  id: string
  tab: string
  verdict: 'PROMOTE' | 'HOLD'
  verdictText: string
  shape: string
  oldFile: string
  newFile: string
  notes: DiffNote[]
  diff: string[]
}

const KERNEL_DIFFS: DiffOp[] = [
  {
    id: 'glm5',
    tab: 'GLM-5 DSA Indexer',
    verdict: 'PROMOTE',
    verdictText: '1.53× vs Neon · 8.57× vs torch.compile',
    shape: 'Q=2048, P=1024, H=32, D=128 · BF16 in, FP32 out · Forward',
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
        body: 'Drops the inner d0 loop: one 128-wide tile covers D = 128, with evict_first L2 hints on pool_keys.',
        extra: 'Shipped version adds a D <= 128 guard.',
      },
      {
        at: 60,
        lines: [[60, 64]],
        title: 'Wider tiles',
        body: 'BLOCK_P and BLOCK_D double from 64 to 128.',
        extra: 'Hopper ptxas registers drop from 211 to 146 with 0 B spill.',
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
    verdict: 'PROMOTE',
    verdictText: '1.18× vs Fable 5.2 · 1.19× vs torch.compile',
    shape: 'M=1024, V=131072 · BF16 logits · two-pass online softmax · Forward',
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
        body: 'tl.argmax runs only if a block beats the running best; redundant tl.where masks are dropped since exp(-inf) = 0.',
      },
      {
        at: 52,
        lines: [
          [52, 53],
          [61, 62],
        ],
        title: '4× wider vocabulary tile',
        body: 'BLOCK_V widens from 1024 to 4096 and num_stages increases from 2 to 3.',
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
    verdict: 'HOLD',
    verdictText: '1.23× vs Neon · 0.87× vs torch.compile (held)',
    shape: 'B=2, S=2048, Hq=16, Hkv=4, D=128 · BF16 · Forward + Backward',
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
        body: 'BLOCK_C = 256 covers all VHALF = 256 channels in one tile for both forward and backward.',
      },
      {
        at: 22,
        lines: [[22, 23]],
        title: 'More sequence splits in backward',
        body: 'n_splits cap increases from 32 to 128, doubling the kernel grid from 128 to 256 programs.',
      },
      {
        at: 25,
        lines: null,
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

interface ParsedLine {
  kind: 'hunk' | 'add' | 'del' | 'ctx'
  oldNum: string
  newNum: string
  sign: string
  text: string
  badge?: number
}

export function KernelDiffViewer() {
  const [idx, setIdx] = useState(0)
  const [activeNote, setActiveNote] = useState<number | null>(null)
  const op = KERNEL_DIFFS[idx]

  const { parsed, adds, dels, badgeMap } = useMemo(() => {
    let o = 0
    let n = 0
    let a = 0
    let d = 0
    const bMap = new Map<number, number>()
    op.notes.forEach((nt, k) => {
      if (nt.lines && nt.lines.length > 0) {
        bMap.set(nt.lines[0][0], k + 1)
      }
    })

    const rows: ParsedLine[] = op.diff.map((raw, lineIdx) => {
      const ch = raw.charAt(0)
      if (ch === '@') {
        const m = /@@ -(\d+),?\d* \+(\d+)/.exec(raw)
        if (m) {
          o = Number(m[1])
          n = Number(m[2])
        }
        return { kind: 'hunk', oldNum: '', newNum: '', sign: '', text: raw }
      }
      if (ch === '+') {
        a++
        return {
          kind: 'add',
          oldNum: '',
          newNum: String(n++),
          sign: '+',
          text: raw.slice(1),
          badge: bMap.get(lineIdx),
        }
      }
      if (ch === '-') {
        d++
        return {
          kind: 'del',
          oldNum: String(o++),
          newNum: '',
          sign: '−',
          text: raw.slice(1),
          badge: bMap.get(lineIdx),
        }
      }
      return {
        kind: 'ctx',
        oldNum: String(o++),
        newNum: String(n++),
        sign: ' ',
        text: raw.slice(1),
        badge: bMap.get(lineIdx),
      }
    })
    return { parsed: rows, adds: a, dels: d, badgeMap: bMap }
  }, [op])

  function isLineHighlighted(lineIdx: number): boolean {
    if (activeNote === null) return false
    const ranges = op.notes[activeNote]?.lines
    if (!ranges) return false
    return ranges.some(([start, end]) => lineIdx >= start && lineIdx <= end)
  }

  return (
    <div className="border border-neutral-200 bg-white">
      {/* Crisp hairline tab strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-[#F7F7F5]">
        <div className="flex flex-wrap" role="tablist">
          {KERNEL_DIFFS.map((d, i) => {
            const selected = i === idx
            return (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setIdx(i)
                  setActiveNote(null)
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-[12.5px] border-r border-neutral-200 transition-colors ${
                  selected
                    ? 'bg-white text-neutral-950 font-medium -mb-px border-b border-b-white'
                    : 'text-[#575652] hover:text-neutral-950'
                }`}
              >
                <span className="font-mono text-[10px] text-[#8E8D87]">{i + 1}</span>
                <span>{d.tab}</span>
                <span
                  className={`font-mono text-[9.5px] uppercase tracking-[0.06em] px-1 py-0.5 ${
                    d.verdict === 'PROMOTE'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {d.verdict}
                </span>
              </button>
            )
          })}
        </div>
        <span className="px-3.5 py-2 font-mono text-[11px] text-[#575652]">{op.verdictText}</span>
      </div>

      {/* File header + shape */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-neutral-200/80 bg-[#FCFCFB] font-mono text-[11px] text-[#666560]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <span className="text-[#9F1239]">--- {op.oldFile}</span>
          <span className="text-[#166534]">+++ {op.newFile}</span>
        </div>
        <div className="flex items-center gap-3 tabular-nums">
          <span>
            <span className="text-[#166534] font-medium">+{adds}</span>{' '}
            <span className="text-[#9F1239] font-medium">−{dels}</span>
          </span>
        </div>
      </div>

      {/* Syntax-highlighted diff with old/new line gutters & annotation badges */}
      <div className="max-h-[420px] overflow-auto bg-white py-2">
        <div className="font-mono text-[11.5px] leading-[1.6] min-w-[620px]">
          {parsed.map((row, lineIdx) => {
            const hl = isLineHighlighted(lineIdx)
            const rowBg =
              row.kind === 'hunk'
                ? 'bg-[#F7F7F5] text-[#666560] border-y border-neutral-200/70 my-1 py-0.5'
                : row.kind === 'add'
                  ? hl
                    ? 'bg-emerald-100/90'
                    : 'bg-emerald-50/70'
                  : row.kind === 'del'
                    ? hl
                      ? 'bg-rose-100/90'
                      : 'bg-rose-50/70'
                    : hl
                      ? 'bg-blue-50/40'
                      : ''
            return (
              <div key={lineIdx} className={`flex items-baseline ${rowBg}`}>
                {/* Annotation badge gutter */}
                <span className="w-7 shrink-0 flex justify-center select-none">
                  {row.badge ? (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveNote(activeNote === row.badge! - 1 ? null : row.badge! - 1)
                      }
                      className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[9.5px] font-medium transition-colors ${
                        activeNote === row.badge - 1
                          ? 'bg-blue-700 text-white'
                          : 'bg-neutral-900 text-white hover:bg-blue-700'
                      }`}
                      title={`Jump to note ${row.badge}`}
                    >
                      {row.badge}
                    </button>
                  ) : null}
                </span>
                {/* Old line number */}
                <span className="w-9 shrink-0 pr-2 text-right select-none text-[#A8A7A1] tabular-nums">
                  {row.oldNum}
                </span>
                {/* New line number */}
                <span className="w-9 shrink-0 pr-2 text-right select-none text-[#A8A7A1] tabular-nums border-r border-neutral-200/70">
                  {row.newNum}
                </span>
                {/* Diff sign */}
                <span
                  className={`w-5 shrink-0 text-center select-none ${
                    row.kind === 'add'
                      ? 'text-[#166534] font-medium'
                      : row.kind === 'del'
                        ? 'text-[#9F1239] font-medium'
                        : 'text-[#A8A7A1]'
                  }`}
                >
                  {row.sign}
                </span>
                {/* Code content */}
                <span className="pr-4 whitespace-pre text-neutral-900">
                  {row.kind === 'hunk' ? row.text : highlightPython(row.text)}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Interactive numbered annotations */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 border-t border-neutral-200 bg-[#FCFCFB]">
        {op.notes.map((nt, k) => {
          const isActive = activeNote === k
          return (
            <div
              key={k}
              onMouseEnter={() => setActiveNote(k)}
              onMouseLeave={() => setActiveNote(null)}
              className={`p-3.5 text-[12.5px] leading-[1.55] transition-colors cursor-default ${
                isActive ? 'bg-blue-50/50' : ''
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`inline-flex items-center justify-center w-4 h-4 rounded-full font-mono text-[10px] font-medium ${
                    isActive ? 'bg-blue-700 text-white' : 'bg-neutral-900 text-white'
                  }`}
                >
                  {k + 1}
                </span>
                <span className="font-medium text-neutral-950">{nt.title}</span>
              </div>
              <p className="text-[#575652]">{nt.body}</p>
              {nt.extra && (
                <p className="mt-1 font-mono text-[11px] text-[#666560]">{nt.extra}</p>
              )}
            </div>
          )
        })}
      </div>

      <div className="px-4 py-2 border-t border-neutral-200/80 bg-[#F7F7F5] font-mono text-[10.5px] text-[#666560]">
        {op.shape} · hover any note above to highlight its lines ({badgeMap.size > 0 ? 'numbered in gutter' : ''})
      </div>
    </div>
  )
}

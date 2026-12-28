// Concise, researcher-first prose for "Steering Along a Curve".
// Inline math uses $...$ (KaTeX); literal tokens/code use `...`.

export const COPY = {
  hero: {
    date: "November 24, 2026",
    title: "Steering Along a Curve",
    thesis:
      "LLMs count characters on a 6D helix. Pushing Qwen3-4B along a 1D linear probe knocks activations off-manifold ($98.8\\% \\to 2.6\\%$); an 84-parameter closed-form affine map slides along the coil and extrapolates $4\\times$ out of domain.",
  },

  intro:
    "On 60-character line wrapping—where transformers sum uneven BPE tokens into count $c$ and emit `\\n` at $98.8\\%$—averaging activations by count ($c \\le 120$) replicates Anthropic's curved 6D helix (arXiv:2601.04480) in both Qwen3-4B and Llama-3.2-3B. A straight 1D push shoves states off the coil into dead space.",

  control: {
    title: "84-parameter closed-form control",
    body:
      "Fit a ridge regression inside the top-6 PCA subspace mapping $c \\mapsto c / s$ across two adjacent layers (L14–15 Qwen3; L4–5 Llama): 84 parameters, 0.71s on CPU, zero gradients, hooked on current-line tokens only.",
    note:
      "Sweeping $s \\in [0.67, 1.50]$ tracks target width linearly in both families ($R^2 = 0.93$ at $W = 60$; Llama's slope is $0.45\\times$ due to early L4–5 placement) while matched-energy random 6D maps stay flat ($+0.6$ / $0.0$ chars). Frozen on $c \\le 120$, the same map still shifts Qwen3 $4\\times$ OOD at $W = 400$ ($397 \\to 453$, $8/8$) and $W = 500$ ($509 \\to 574$, $7/8$).",
  },

  circuit: {
    title: "Sparse circuit and two negative results",
    body:
      "Across 1,824 heads, zeroing 20 random heads changes nothing ($99.8\\%$ / $98.3\\%$), Qwen3's top-4 QK boundary heads delay breaks $+27.8$ chars ($94.9\\%$), and zeroing 16–20 DLA/union heads ($\\sim 2\\%$) kills wrapping ($3.0\\%$ / $1.6\\%$).",
    negatives: [
      {
        label: "All-token rescaling cancels out.",
        body:
          "Transforming prefix tokens shifts remembered width ($W \\mapsto W / s$) together with current count ($c \\mapsto c / s$), leaving $c / s = W / s$ unchanged. Hook current-line tokens only.",
      },
      {
        label: "Zero-hook $W_Q$-only compilation fails.",
        body:
          "Closed-form edits to the 4 boundary heads ($|\\Delta\\text{PPL}| \\le 0.0154$) fail two-sided control in both models because the 16 downstream DLA heads still read the unshifted residual stream directly.",
      },
    ],
  },

  captions: {
    helix:
      "Drag $s$ to compare on-manifold 6D affine steering against matched-$L_2$ 1D linear probe collapse (Qwen3-4B, $W = 60$).",
    dose:
      "Linear dose-response across Qwen3-4B and Llama-3.2-3B vs. matched-$L_2$ 1D, random 6D, and Rank-8 LoRA controls.",
    ablation:
      "Roughly $2\\%$ of attention heads carry $97\\text{–}98\\%$ of linebreaking across both families.",
    layers:
      "Both families peak harmonically at L5 (partial $R^2 \\approx 0.73$); Qwen3 jumps to 1D at L16 ($0.170 \\to 0.938$) while Llama stays curved ($\\le 0.257$).",
    ood:
      "Frozen on $c \\le 120$, evaluated $4\\times$ OOD ($W = 400, 500$), plus paired Rank-8 LoRA comparison ($W = 120$ is OOD for LoRA; OOD $P(\\texttt{\\textbackslash n})$ drops to $36\\% / 48\\%$).",
  },

  limits:
    "Limits: single narrow task; 1D baseline matches $L_2$ at L14 rather than sweeping $\\alpha$ or testing Qwen3's L16 1D jump; primary curves use teacher-forced survival probabilities.",
} as const;

import type * as TF from '@tensorflow/tfjs'
import { getMnistDataset, type MnistDataset } from './mnist'

export type TfModule = typeof TF

let cachedTf: TfModule | null = null

export async function loadTf(): Promise<{ tf: TfModule; backend: string }> {
  if (!cachedTf) {
    cachedTf = await import('@tensorflow/tfjs')
  }
  await cachedTf.ready()
  // Verify current backend actually works; fall back cleanly to cpu if webgl fails
  let backend = cachedTf.getBackend()
  if (!backend) {
    await cachedTf.setBackend('cpu')
    await cachedTf.ready()
    backend = cachedTf.getBackend()
  }
  return { tf: cachedTf, backend: backend || 'cpu' }
}

const IMAGE_SIZE = 28
const NUM_CLASSES = 10
const CONV1_DEPTH = 8
const CONV2_DEPTH = 16
const FC_IN = 7 * 7 * CONV2_DEPTH
const BN_EPSILON = 1e-3
const BN_INIT_SCALE = 0.35

interface ModelParams {
  conv1W: TF.Variable<TF.Rank.R4>
  conv2W: TF.Variable<TF.Rank.R4>
  fcW: TF.Variable<TF.Rank.R2>
  fcB: TF.Variable<TF.Rank.R1>
  scale1?: TF.Variable<TF.Rank.R1>
  offset1?: TF.Variable<TF.Rank.R1>
  scale2?: TF.Variable<TF.Rank.R1>
  offset2?: TF.Variable<TF.Rank.R1>
}

interface MomentSnapshot {
  mean: number
  variance: number
}

function createModelParams(tf: TfModule, useBatchNorm: boolean): ModelParams {
  const params: ModelParams = {
    conv1W: tf.variable(tf.randomNormal([5, 5, 1, CONV1_DEPTH], 0, 0.1) as TF.Tensor4D),
    conv2W: tf.variable(
      tf.randomNormal([5, 5, CONV1_DEPTH, CONV2_DEPTH], 0, 0.1) as TF.Tensor4D,
    ),
    fcW: tf.variable(
      tf.randomNormal([FC_IN, NUM_CLASSES], 0, 1 / Math.sqrt(FC_IN)) as TF.Tensor2D,
    ),
    fcB: tf.variable(tf.zeros([NUM_CLASSES]) as TF.Tensor1D),
  }

  if (useBatchNorm) {
    params.scale1 = tf.variable(tf.fill([CONV1_DEPTH], BN_INIT_SCALE) as TF.Tensor1D)
    params.offset1 = tf.variable(tf.zeros([CONV1_DEPTH]) as TF.Tensor1D)
    params.scale2 = tf.variable(tf.fill([CONV2_DEPTH], BN_INIT_SCALE) as TF.Tensor1D)
    params.offset2 = tf.variable(tf.zeros([CONV2_DEPTH]) as TF.Tensor1D)
  }

  return params
}

function disposeModelParams(params: ModelParams): void {
  params.conv1W.dispose()
  params.conv2W.dispose()
  params.fcW.dispose()
  params.fcB.dispose()
  params.scale1?.dispose()
  params.offset1?.dispose()
  params.scale2?.dispose()
  params.offset2?.dispose()
}

function forwardFromLayer1(
  tf: TfModule,
  h1: TF.Tensor4D,
  params: ModelParams,
  useBatchNorm: boolean,
  noise?: { mean2: number; std2: number },
): { logits: TF.Tensor2D; h2: TF.Tensor4D } {
  const conv2 = tf
    .conv2d(h1, params.conv2W, 1, 'same')
    .relu()
    .maxPool([2, 2], 2, 0) as TF.Tensor4D

  let h2: TF.Tensor4D = conv2
  if (useBatchNorm && params.scale2 && params.offset2) {
    const m2 = tf.moments(conv2, [0, 1, 2])
    h2 = tf.batchNorm(
      conv2,
      m2.mean as TF.Tensor1D,
      m2.variance as TF.Tensor1D,
      params.offset2,
      params.scale2,
      BN_EPSILON,
    ) as TF.Tensor4D
    if (noise) {
      h2 = h2.add(tf.randomNormal(h2.shape, noise.mean2, noise.std2)) as TF.Tensor4D
    }
  }

  const logits = h2.reshape([-1, FC_IN]).matMul(params.fcW).add(params.fcB) as TF.Tensor2D
  return { logits, h2 }
}

function forwardFull(
  tf: TfModule,
  xs: TF.Tensor4D,
  params: ModelParams,
  useBatchNorm: boolean,
  noise?: { mean1: number; std1: number; mean2: number; std2: number },
): { logits: TF.Tensor2D; h1: TF.Tensor4D; h2: TF.Tensor4D } {
  const conv1 = tf
    .conv2d(xs, params.conv1W, 1, 'same')
    .relu()
    .maxPool([2, 2], 2, 0) as TF.Tensor4D

  let h1: TF.Tensor4D = conv1
  if (useBatchNorm && params.scale1 && params.offset1) {
    const m1 = tf.moments(conv1, [0, 1, 2])
    h1 = tf.batchNorm(
      conv1,
      m1.mean as TF.Tensor1D,
      m1.variance as TF.Tensor1D,
      params.offset1,
      params.scale1,
      BN_EPSILON,
    ) as TF.Tensor4D
    if (noise) {
      h1 = h1.add(tf.randomNormal(h1.shape, noise.mean1, noise.std1)) as TF.Tensor4D
    }
  }

  const { logits, h2 } = forwardFromLayer1(tf, h1, params, useBatchNorm, noise)
  return { logits, h1, h2 }
}

function softmaxLoss(tf: TfModule, labels: TF.Tensor2D, logits: TF.Tensor2D): TF.Scalar {
  return tf.losses.softmaxCrossEntropy(labels, logits).mean() as TF.Scalar
}

function computeLayerMoments(tf: TfModule, activations: TF.Tensor4D): MomentSnapshot {
  const [meanVal, varVal] = tf.tidy(() => {
    const m = tf.moments(activations, [0, 1, 2])
    return [m.mean.mean().dataSync()[0], m.variance.mean().dataSync()[0]]
  })
  return { mean: meanVal, variance: varVal }
}

function computeEffectiveBetaSmoothness(
  tf: TfModule,
  h1: TF.Tensor4D,
  labels: TF.Tensor2D,
  params: ModelParams,
  useBatchNorm: boolean,
): number {
  const stepSizes = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35]
  return tf.tidy(() => {
    const lossFn = (x: TF.Tensor): TF.Scalar => {
      const { logits } = forwardFromLayer1(
        tf,
        x as TF.Tensor4D,
        params,
        useBatchNorm,
      )
      return softmaxLoss(tf, labels, logits)
    }

    const gradFn = tf.grad(lossFn)
    const g0 = gradFn(h1) as TF.Tensor4D

    let maxBeta = 0
    for (const a of stepSizes) {
      const stepVec = g0.mul(a)
      const h1Shifted = h1.sub(stepVec)
      const gShifted = gradFn(h1Shifted) as TF.Tensor4D
      const gradDiffNorm = tf.norm(g0.sub(gShifted))
      const stepNorm = tf.norm(stepVec).add(1e-7)
      const beta = gradDiffNorm.div(stepNorm).dataSync()[0]
      if (Number.isFinite(beta) && beta > maxBeta) {
        maxBeta = beta
      }
    }
    return maxBeta
  })
}

function clampMetric(v: number, maxVal = 12): number | undefined {
  if (!Number.isFinite(v)) return undefined
  return Math.min(Math.max(v, 0), maxVal)
}

function toTensors(
  tf: TfModule,
  raw: { images: Float32Array; labels: Float32Array; size: number },
): { xs: TF.Tensor4D; labels: TF.Tensor2D } {
  const xs = tf.tensor4d(raw.images, [raw.size, IMAGE_SIZE, IMAGE_SIZE, 1])
  const labels = tf.tensor2d(raw.labels, [raw.size, NUM_CLASSES])
  return { xs, labels }
}

export interface ProgressUpdate {
  phase: 'loading' | 'training'
  pct: number
  label: string
  backend: string
}

export interface ConvergencePoint {
  step: number
  seriesKey: string
  loss: number | undefined
  accuracy: number | undefined
}

export async function runConvergenceExperiment(opts: {
  signal: AbortSignal
  onProgress: (p: ProgressUpdate) => void
  onPoint: (pt: ConvergencePoint) => void
}): Promise<void> {
  const { tf, backend } = await loadTf()
  const ds = await getMnistDataset((pct, msg) =>
    opts.onProgress({ phase: 'loading', pct, label: msg, backend }),
  )
  ds.reshuffle()

  const runs = [
    { key: 'cnn_01', label: 'CNN (LR 0.1)', useBatchNorm: false, lr: 0.1 },
    { key: 'bn_01', label: 'CNN + BatchNorm (LR 0.1)', useBatchNorm: true, lr: 0.1 },
    { key: 'cnn_05', label: 'CNN (LR 0.5)', useBatchNorm: false, lr: 0.5 },
    { key: 'bn_05', label: 'CNN + BatchNorm (LR 0.5)', useBatchNorm: true, lr: 0.5 },
  ] as const

  const STEPS = 100
  const BATCH_SIZE = 20
  const TEST_BATCH_SIZE = 250
  const EVAL_EVERY = 2
  const totalSteps = runs.length * STEPS

  // Reuse a fixed test batch slice per evaluation for low-variance comparison across models
  const fixedTest = toTensors(tf, ds.nextTestBatch(TEST_BATCH_SIZE))

  try {
    for (let r = 0; r < runs.length; r++) {
      if (opts.signal.aborted) return
      const run = runs[r]
      const params = createModelParams(tf, run.useBatchNorm)
      const optimizer = tf.train.sgd(run.lr)

      try {
        for (let step = 0; step < STEPS; step++) {
          if (opts.signal.aborted) return

          const batch = toTensors(tf, ds.nextTrainBatch(BATCH_SIZE))
          try {
            const cost = optimizer.minimize(() => {
              const { logits } = forwardFull(tf, batch.xs, params, run.useBatchNorm)
              return softmaxLoss(tf, batch.labels, logits)
            }, true)
            cost?.dispose()
          } finally {
            batch.xs.dispose()
            batch.labels.dispose()
          }

          if (step % EVAL_EVERY === 0 || step === STEPS - 1) {
            const [lossVal, accVal] = tf.tidy(() => {
              const { logits } = forwardFull(tf, fixedTest.xs, params, run.useBatchNorm)
              const l = softmaxLoss(tf, fixedTest.labels, logits).dataSync()[0]
              const preds = logits.argMax(1)
              const truth = fixedTest.labels.argMax(1)
              const acc = preds.equal(truth).mean().dataSync()[0]
              return [l, acc]
            })

            opts.onPoint({
              step: step + 1,
              seriesKey: run.key,
              loss: clampMetric(lossVal, 8),
              accuracy: Number.isFinite(accVal) ? accVal : undefined,
            })
          }

          const done = r * STEPS + step + 1
          opts.onProgress({
            phase: 'training',
            pct: Math.round((done / totalSteps) * 100),
            label: `Run ${r + 1}/${runs.length} · ${run.label} · Step ${step + 1}/${STEPS}`,
            backend,
          })

          await tf.nextFrame()
        }
      } finally {
        optimizer.dispose()
        disposeModelParams(params)
      }
    }
  } finally {
    fixedTest.xs.dispose()
    fixedTest.labels.dispose()
  }
}

export interface IcsNoisePoint {
  step: number
  seriesKey: string
  loss: number | undefined
  accuracy: number | undefined
  meanChange: number | undefined
  varChange: number | undefined
}

export async function runIcsNoiseExperiment(opts: {
  signal: AbortSignal
  onProgress: (p: ProgressUpdate) => void
  onPoint: (pt: IcsNoisePoint) => void
}): Promise<void> {
  const { tf, backend } = await loadTf()
  const ds: MnistDataset = await getMnistDataset((pct, msg) =>
    opts.onProgress({ phase: 'loading', pct, label: msg, backend }),
  )
  ds.reshuffle()

  const runs = [
    { key: 'cnn', label: 'Regular CNN', useBatchNorm: false, injectNoise: false },
    { key: 'bn', label: 'CNN + BatchNorm', useBatchNorm: true, injectNoise: false },
    {
      key: 'bn_noise',
      label: 'CNN + BatchNorm + Noise',
      useBatchNorm: true,
      injectNoise: true,
    },
  ] as const

  const STEPS = 100
  const BATCH_SIZE = 20
  const LR = 0.15
  const totalSteps = runs.length * STEPS

  for (let r = 0; r < runs.length; r++) {
    if (opts.signal.aborted) return
    const run = runs[r]
    const params = createModelParams(tf, run.useBatchNorm)
    const optimizer = tf.train.sgd(LR)
    let prevMoments: MomentSnapshot | null = null

    try {
      for (let step = 0; step < STEPS; step++) {
        if (opts.signal.aborted) return

        // Non-zero mean and non-unit variance noise resampled per step (Santurkar et al. [1])
        const noiseCfg = run.injectNoise
          ? {
              mean1: (Math.random() - 0.5) * 0.5,
              std1: 0.1 + Math.random() * 0.14,
              mean2: (Math.random() - 0.5) * 0.36,
              std2: 0.08 + Math.random() * 0.12,
            }
          : undefined

        const batch = toTensors(tf, ds.nextTrainBatch(BATCH_SIZE))
        try {
          const cost = optimizer.minimize(() => {
            const { logits } = forwardFull(
              tf,
              batch.xs,
              params,
              run.useBatchNorm,
              noiseCfg,
            )
            return softmaxLoss(tf, batch.labels, logits)
          }, true)
          cost?.dispose()

          const [lossVal, accVal, meanVal, varVal] = tf.tidy(() => {
            const { logits, h2 } = forwardFull(
              tf,
              batch.xs,
              params,
              run.useBatchNorm,
              noiseCfg,
            )
            const l = softmaxLoss(tf, batch.labels, logits).dataSync()[0]
            const acc = logits.argMax(1).equal(batch.labels.argMax(1)).mean().dataSync()[0]
            const moments = computeLayerMoments(tf, h2)
            return [l, acc, moments.mean, moments.variance]
          })

          const meanChange = prevMoments ? Math.abs(meanVal - prevMoments.mean) : 0
          const varChange = prevMoments ? Math.abs(varVal - prevMoments.variance) : 0
          prevMoments = { mean: meanVal, variance: varVal }

          opts.onPoint({
            step: step + 1,
            seriesKey: run.key,
            loss: clampMetric(lossVal, 8),
            accuracy: Number.isFinite(accVal) ? accVal : undefined,
            meanChange: clampMetric(meanChange, 6),
            varChange: clampMetric(varChange, 8),
          })
        } finally {
          batch.xs.dispose()
          batch.labels.dispose()
        }

        const done = r * STEPS + step + 1
        opts.onProgress({
          phase: 'training',
          pct: Math.round((done / totalSteps) * 100),
          label: `Run ${r + 1}/${runs.length} · ${run.label} · Step ${step + 1}/${STEPS}`,
          backend,
        })

        await tf.nextFrame()
      }
    } finally {
      optimizer.dispose()
      disposeModelParams(params)
    }
  }
}

export interface SmoothnessPoint {
  step: number
  seriesKey: string
  lossChange: number | undefined
  betaSmoothness: number | undefined
}

export async function runSmoothnessExperiment(opts: {
  signal: AbortSignal
  onProgress: (p: ProgressUpdate) => void
  onPoint: (pt: SmoothnessPoint) => void
}): Promise<void> {
  const { tf, backend } = await loadTf()
  const ds = await getMnistDataset((pct, msg) =>
    opts.onProgress({ phase: 'loading', pct, label: msg, backend }),
  )
  ds.reshuffle()

  const runs = [
    { key: 'cnn', label: 'Regular CNN', useBatchNorm: false },
    { key: 'bn', label: 'CNN + BatchNorm', useBatchNorm: true },
  ] as const

  const STEPS = 70
  const BATCH_SIZE = 20
  const LR = 0.3
  const totalSteps = runs.length * STEPS

  for (let r = 0; r < runs.length; r++) {
    if (opts.signal.aborted) return
    const run = runs[r]
    const params = createModelParams(tf, run.useBatchNorm)
    const optimizer = tf.train.sgd(LR)
    let prevLoss: number | null = null

    try {
      for (let step = 0; step < STEPS; step++) {
        if (opts.signal.aborted) return

        const batch = toTensors(tf, ds.nextTrainBatch(BATCH_SIZE))
        try {
          // Compute local effective β-smoothness BEFORE the SGD update on the current batch
          const { lossVal, betaVal } = tf.tidy(() => {
            const { logits, h1 } = forwardFull(tf, batch.xs, params, run.useBatchNorm)
            const l = softmaxLoss(tf, batch.labels, logits).dataSync()[0]
            const beta = computeEffectiveBetaSmoothness(
              tf,
              h1,
              batch.labels,
              params,
              run.useBatchNorm,
            )
            return { lossVal: l, betaVal: beta }
          })

          const cost = optimizer.minimize(() => {
            const { logits } = forwardFull(tf, batch.xs, params, run.useBatchNorm)
            return softmaxLoss(tf, batch.labels, logits)
          }, true)
          cost?.dispose()

          const lossChange = prevLoss === null ? 0 : Math.abs(lossVal - prevLoss)
          prevLoss = lossVal

          opts.onPoint({
            step: step + 1,
            seriesKey: run.key,
            lossChange: clampMetric(lossChange, 6),
            betaSmoothness: clampMetric(betaVal, 25),
          })
        } finally {
          batch.xs.dispose()
          batch.labels.dispose()
        }

        const done = r * STEPS + step + 1
        opts.onProgress({
          phase: 'training',
          pct: Math.round((done / totalSteps) * 100),
          label: `Run ${r + 1}/${runs.length} · ${run.label} · Step ${step + 1}/${STEPS}`,
          backend,
        })

        await tf.nextFrame()
      }
    } finally {
      optimizer.dispose()
      disposeModelParams(params)
    }
  }
}

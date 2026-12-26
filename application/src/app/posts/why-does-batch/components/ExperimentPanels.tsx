'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Play, RotateCcw, Square } from 'lucide-react'
import { EditorialFrame } from '@/components/editorial'
import LiveLineChart, { type ChartDatum, type SeriesSpec } from './LiveLineChart'
import {
  runConvergenceExperiment,
  runIcsNoiseExperiment,
  runSmoothnessExperiment,
  type ProgressUpdate,
} from '../lib/tf-experiments'

type RunState = 'idle' | 'running' | 'done' | 'error'

function upsertPoint(
  prev: ChartDatum[],
  step: number,
  key: string,
  value: number | undefined,
): ChartDatum[] {
  const idx = prev.findIndex((row) => row.step === step)
  if (idx === -1) {
    const next = [...prev, { step, [key]: value }]
    next.sort((a, b) => a.step - b.step)
    return next
  }
  const updated = prev.slice()
  updated[idx] = { ...updated[idx], [key]: value }
  return updated
}

function ExperimentShell({
  eyebrow,
  title,
  description,
  state,
  progress,
  error,
  onStart,
  onStop,
  testId,
  children,
}: {
  eyebrow: string
  title: string
  description: string
  state: RunState
  progress: ProgressUpdate | null
  error: string | null
  onStart: () => void
  onStop: () => void
  testId: string
  children: React.ReactNode
}) {
  return (
    <EditorialFrame className="bg-[#FAFAF8] p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.13em] text-[#666560]">
            <span>{eyebrow}</span>
            {progress?.backend && (
              <>
                <span className="text-[#C7C6C0]" aria-hidden="true">
                  ·
                </span>
                <span>tf.js {progress.backend}</span>
              </>
            )}
          </div>
          <div className="mt-1 text-[16px] font-medium tracking-[-0.015em] text-[#0A0A09]">
            {title}
          </div>
          <p className="mt-1 text-[13px] leading-[1.55] text-[#575652] max-w-[54ch]">
            {description}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {state === 'running' ? (
            <button
              type="button"
              onClick={onStop}
              data-testid={`${testId}-stop`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C93B2B] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#B23224] transition-colors cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStart}
              data-testid={`${testId}-train`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A09] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#262624] transition-colors cursor-pointer"
            >
              {state === 'done' ? (
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              )}
              <span>{state === 'done' ? 'Train again' : 'Train in browser'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Live status + smooth progress bar */}
      {(state === 'running' || state === 'done') && progress && (
        <div className="mt-4 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-black/[0.06]">
          <div className="flex items-center justify-between gap-3 font-mono text-[11px] tabular-nums">
            <span className="text-[#2E2E2B] truncate" data-testid={`${testId}-status`}>
              {state === 'done' ? 'Training complete · random initialization' : progress.label}
            </span>
            <span className="text-[#666560] shrink-0">
              {state === 'done' ? '100%' : `${progress.pct}%`}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EFEFEB]">
            <div
              className="h-full rounded-full transition-[width] duration-150"
              style={{
                width: `${state === 'done' ? 100 : Math.max(progress.pct, 3)}%`,
                backgroundColor: state === 'done' ? '#0F766E' : '#0A0A09',
              }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-xl bg-[#FDF2F2] px-4 py-3 text-[13px] text-[#991B1B] ring-1 ring-[#C93B2B]/20">
          {error}
        </div>
      )}

      <div className="mt-4">{children}</div>
    </EditorialFrame>
  )
}

/* -------------------------------------------------------------------------- */
/* Experiment 1: Does BatchNorm Work? (LR 0.1 & LR 0.5)                       */
/* -------------------------------------------------------------------------- */

const EXP0_SERIES: SeriesSpec[] = [
  { key: 'cnn_01', label: 'CNN (LR 0.1)', color: '#7A7974', dashed: true },
  { key: 'bn_01', label: 'CNN + BN (LR 0.1)', color: '#1D4ED8' },
  { key: 'cnn_05', label: 'CNN (LR 0.5)', color: '#C93B2B', dashed: true },
  { key: 'bn_05', label: 'CNN + BN (LR 0.5)', color: '#0F766E' },
]

export function ConvergenceExperiment() {
  const [state, setState] = useState<RunState>('idle')
  const [progress, setProgress] = useState<ProgressUpdate | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [losses, setLosses] = useState<ChartDatum[]>([])
  const [accs, setAccs] = useState<ChartDatum[]>([])
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => () => abortRef.current?.abort(), [])

  const handleStop = useCallback(() => {
    abortRef.current?.abort()
    setState('idle')
  }, [])

  const handleStart = useCallback(async () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setError(null)
    setLosses([])
    setAccs([])
    setState('running')
    setProgress({ phase: 'loading', pct: 2, label: 'Initializing TensorFlow.js…', backend: '' })

    try {
      await runConvergenceExperiment({
        signal: controller.signal,
        onProgress: (p) => setProgress(p),
        onPoint: (pt) => {
          setLosses((prev) => upsertPoint(prev, pt.step, pt.seriesKey, pt.loss))
          setAccs((prev) => upsertPoint(prev, pt.step, pt.seriesKey, pt.accuracy))
        },
      })
      if (!controller.signal.aborted) {
        setState('done')
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : 'Training failed unexpectedly.')
        setState('error')
      }
    }
  }, [])

  return (
    <ExperimentShell
      eyebrow="experiment 01 · mnist live training"
      title="Regular CNN vs. CNN + BatchNorm across learning rates"
      description="Trains 4 fresh networks from scratch on MNIST (LR 0.1 and LR 0.5) and streams held-out test loss & accuracy every 2 steps."
      state={state}
      progress={progress}
      error={error}
      onStart={handleStart}
      onStop={handleStop}
      testId="exp0"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <LiveLineChart
          title="Test Set Loss"
          subtitle="lower is better"
          data={losses}
          series={EXP0_SERIES}
        />
        <LiveLineChart
          title="Test Set Accuracy"
          subtitle="higher is better"
          data={accs}
          series={EXP0_SERIES}
          yDomain={[0, 1]}
          yFormat={(v) => `${Math.round(v * 100)}%`}
        />
      </div>
    </ExperimentShell>
  )
}

/* -------------------------------------------------------------------------- */
/* Experiment 2: Internal Covariate Shift + Chaotic Noise                     */
/* -------------------------------------------------------------------------- */

const EXP1_SERIES: SeriesSpec[] = [
  { key: 'cnn', label: 'Regular CNN', color: '#7A7974', dashed: true },
  { key: 'bn', label: 'CNN + BatchNorm', color: '#0F766E' },
  { key: 'bn_noise', label: 'CNN + BN + Noise', color: '#C26B12' },
]

export function IcsNoiseExperiment() {
  const [state, setState] = useState<RunState>('idle')
  const [progress, setProgress] = useState<ProgressUpdate | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [losses, setLosses] = useState<ChartDatum[]>([])
  const [accs, setAccs] = useState<ChartDatum[]>([])
  const [meanShift, setMeanShift] = useState<ChartDatum[]>([])
  const [varShift, setVarShift] = useState<ChartDatum[]>([])
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => () => abortRef.current?.abort(), [])

  const handleStop = useCallback(() => {
    abortRef.current?.abort()
    setState('idle')
  }, [])

  const handleStart = useCallback(async () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setError(null)
    setLosses([])
    setAccs([])
    setMeanShift([])
    setVarShift([])
    setState('running')
    setProgress({ phase: 'loading', pct: 2, label: 'Initializing TensorFlow.js…', backend: '' })

    try {
      await runIcsNoiseExperiment({
        signal: controller.signal,
        onProgress: (p) => setProgress(p),
        onPoint: (pt) => {
          setLosses((prev) => upsertPoint(prev, pt.step, pt.seriesKey, pt.loss))
          setAccs((prev) => upsertPoint(prev, pt.step, pt.seriesKey, pt.accuracy))
          setMeanShift((prev) => upsertPoint(prev, pt.step, pt.seriesKey, pt.meanChange))
          setVarShift((prev) => upsertPoint(prev, pt.step, pt.seriesKey, pt.varChange))
        },
      })
      if (!controller.signal.aborted) {
        setState('done')
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : 'Training failed unexpectedly.')
        setState('error')
      }
    }
  }, [])

  return (
    <ExperimentShell
      eyebrow="experiment 02 · internal covariate shift test"
      title="Injecting chaotic non-zero-mean, non-unit-variance noise after BatchNorm"
      description="Trains Regular CNN, CNN + BatchNorm, and CNN + BatchNorm + Noise (LR 0.15), tracking train loss/accuracy alongside Layer 2 activation moment shifts."
      state={state}
      progress={progress}
      error={error}
      onStart={handleStart}
      onStop={handleStop}
      testId="exp1"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <LiveLineChart
          title="Train Set Loss"
          subtitle="lower is better"
          data={losses}
          series={EXP1_SERIES}
        />
        <LiveLineChart
          title="Train Set Accuracy"
          subtitle="higher is better"
          data={accs}
          series={EXP1_SERIES}
          yDomain={[0, 1]}
          yFormat={(v) => `${Math.round(v * 100)}%`}
        />
        <LiveLineChart
          title="Layer 2 Mean Shift |Δμ|"
          subtitle="step-to-step ics"
          data={meanShift}
          series={EXP1_SERIES}
        />
        <LiveLineChart
          title="Layer 2 Variance Shift |Δσ²|"
          subtitle="step-to-step ics"
          data={varShift}
          series={EXP1_SERIES}
        />
      </div>
    </ExperimentShell>
  )
}

/* -------------------------------------------------------------------------- */
/* Experiment 3: Loss Landscape & Local Effective β-Smoothness                */
/* -------------------------------------------------------------------------- */

const EXP2_SERIES: SeriesSpec[] = [
  { key: 'cnn', label: 'Regular CNN', color: '#C93B2B', dashed: true },
  { key: 'bn', label: 'CNN + BatchNorm', color: '#0F766E' },
]

export function SmoothnessExperiment() {
  const [state, setState] = useState<RunState>('idle')
  const [progress, setProgress] = useState<ProgressUpdate | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [lossChanges, setLossChanges] = useState<ChartDatum[]>([])
  const [betas, setBetas] = useState<ChartDatum[]>([])
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => () => abortRef.current?.abort(), [])

  const handleStop = useCallback(() => {
    abortRef.current?.abort()
    setState('idle')
  }, [])

  const handleStart = useCallback(async () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setError(null)
    setLossChanges([])
    setBetas([])
    setState('running')
    setProgress({ phase: 'loading', pct: 2, label: 'Initializing TensorFlow.js…', backend: '' })

    try {
      await runSmoothnessExperiment({
        signal: controller.signal,
        onProgress: (p) => setProgress(p),
        onPoint: (pt) => {
          setLossChanges((prev) => upsertPoint(prev, pt.step, pt.seriesKey, pt.lossChange))
          setBetas((prev) => upsertPoint(prev, pt.step, pt.seriesKey, pt.betaSmoothness))
        },
      })
      if (!controller.signal.aborted) {
        setState('done')
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : 'Training failed unexpectedly.')
        setState('error')
      }
    }
  }, [])

  return (
    <ExperimentShell
      eyebrow="experiment 03 · optimization landscape smoothness"
      title="Step-to-step loss variation & local effective β-smoothness"
      description="Measures how smoothly the loss and activation gradients evolve along the gradient direction across a ∈ [0.05, 0.35]. Lower and steadier curves indicate a smoother landscape."
      state={state}
      progress={progress}
      error={error}
      onStart={handleStart}
      onStop={handleStop}
      testId="exp2"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <LiveLineChart
          title="Loss Change |ΔL|"
          subtitle="step-to-step jitter"
          data={lossChanges}
          series={EXP2_SERIES}
          variant="area"
        />
        <LiveLineChart
          title="Local Effective β-Smoothness"
          subtitle="gradient predictiveness"
          data={betas}
          series={EXP2_SERIES}
        />
      </div>
    </ExperimentShell>
  )
}

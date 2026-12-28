'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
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
  state,
  progress,
  error,
  onStart,
  onStop,
  testId,
  children,
}: {
  state: RunState
  progress: ProgressUpdate | null
  error: string | null
  onStart: () => void
  onStop: () => void
  testId: string
  children: React.ReactNode
}) {
  return (
    <div className="w-full">
      <div className="mb-4 flex items-center gap-2">
        {state === 'running' ? (
          <button
            type="button"
            onClick={onStop}
            data-testid={`${testId}-stop`}
            className="w-full rounded-md border border-[#d62728]/40 bg-[#fdf2f2] px-4 py-2 text-[14px] font-medium text-[#b91c1c] hover:bg-[#fee2e2] transition-colors cursor-pointer"
          >
            Stop ({progress ? `${progress.pct}%` : '…'})
          </button>
        ) : (
          <button
            type="button"
            onClick={onStart}
            data-testid={`${testId}-train`}
            className="w-full rounded-md border border-black/[0.15] bg-[#F7F7F5] px-4 py-2 text-[14px] font-medium text-neutral-900 hover:bg-[#EFEFEA] transition-colors cursor-pointer"
          >
            {state === 'done' ? 'Train Again' : 'Train'}
          </button>
        )}
      </div>

      {state === 'running' && progress && (
        <div className="mb-4">
          <div className="flex items-center justify-between text-[11.5px] font-mono text-[#666666] mb-1">
            <span className="truncate" data-testid={`${testId}-status`}>
              {progress.label}
            </span>
            <span className="shrink-0 ml-2">{progress.pct}%</span>
          </div>
          <div className="h-1 w-full bg-[#EAEAEA] overflow-hidden">
            <div
              className="h-full bg-[#1f77b4] transition-[width] duration-150"
              style={{ width: `${Math.max(progress.pct, 3)}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-800">
          {error}
        </div>
      )}

      {children}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Experiment 1: Does BatchNorm Work? (LR 0.1 & LR 0.5)                       */
/* -------------------------------------------------------------------------- */

const EXP0_SERIES: SeriesSpec[] = [
  { key: 'cnn_01', label: 'CNN (LR 0.1)', color: '#1f77b4' },
  { key: 'bn_01', label: 'CNN + BN (LR 0.1)', color: '#ff7f0e' },
  { key: 'cnn_05', label: 'CNN (LR 0.5)', color: '#2ca02c' },
  { key: 'bn_05', label: 'CNN + BN (LR 0.5)', color: '#d62728' },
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
    setProgress({ phase: 'loading', pct: 2, label: 'Loading TensorFlow.js & MNIST…', backend: '' })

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
      state={state}
      progress={progress}
      error={error}
      onStart={handleStart}
      onStop={handleStop}
      testId="exp0"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <LiveLineChart title="Test Loss" data={losses} series={EXP0_SERIES} />
        <LiveLineChart
          title="Test Accuracy"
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
  { key: 'cnn', label: 'Regular CNN', color: '#1f77b4' },
  { key: 'bn', label: 'CNN + BatchNorm', color: '#2ca02c' },
  { key: 'bn_noise', label: 'CNN + BN + Noise', color: '#ff7f0e' },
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
    setProgress({ phase: 'loading', pct: 2, label: 'Loading TensorFlow.js & MNIST…', backend: '' })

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
      state={state}
      progress={progress}
      error={error}
      onStart={handleStart}
      onStop={handleStop}
      testId="exp1"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <LiveLineChart title="Train Loss" data={losses} series={EXP1_SERIES} />
        <LiveLineChart
          title="Train Accuracy"
          data={accs}
          series={EXP1_SERIES}
          yDomain={[0, 1]}
          yFormat={(v) => `${Math.round(v * 100)}%`}
        />
        <LiveLineChart title="Mean Change (L2)" data={meanShift} series={EXP1_SERIES} />
        <LiveLineChart title="Variance Change (L2)" data={varShift} series={EXP1_SERIES} />
      </div>
    </ExperimentShell>
  )
}

/* -------------------------------------------------------------------------- */
/* Experiment 3: Loss Landscape & Local Effective β-Smoothness                */
/* -------------------------------------------------------------------------- */

const EXP2_SERIES: SeriesSpec[] = [
  { key: 'cnn', label: 'Regular CNN', color: '#1f77b4' },
  { key: 'bn', label: 'CNN + BatchNorm', color: '#ff7f0e' },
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
    setProgress({ phase: 'loading', pct: 2, label: 'Loading TensorFlow.js & MNIST…', backend: '' })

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
      state={state}
      progress={progress}
      error={error}
      onStart={handleStart}
      onStop={handleStop}
      testId="exp2"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <LiveLineChart
          title="Loss Change Between Steps"
          data={lossChanges}
          series={EXP2_SERIES}
          variant="area"
        />
        <LiveLineChart
          title="Effective β-Smoothness"
          data={betas}
          series={EXP2_SERIES}
        />
      </div>
    </ExperimentShell>
  )
}

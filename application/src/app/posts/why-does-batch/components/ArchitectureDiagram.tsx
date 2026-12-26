'use client'

import { EditorialFrame } from '@/components/editorial'

interface LayerNode {
  label: string
  detail: string
  kind: 'input' | 'conv' | 'pool' | 'bn' | 'dense'
}

const REGULAR_CNN: LayerNode[] = [
  { label: 'Input', detail: '28 × 28 × 1', kind: 'input' },
  { label: 'Convolution 1 + ReLU', detail: '5 × 5 · 8 filters', kind: 'conv' },
  { label: 'Max Pool 1', detail: '2 × 2 · stride 2 → 14 × 14 × 8', kind: 'pool' },
  { label: 'Convolution 2 + ReLU', detail: '5 × 5 · 16 filters', kind: 'conv' },
  { label: 'Max Pool 2', detail: '2 × 2 · stride 2 → 7 × 7 × 16', kind: 'pool' },
  { label: 'Dense + Softmax', detail: '784 → 10 classes', kind: 'dense' },
]

const BATCHNORM_CNN: LayerNode[] = [
  { label: 'Input', detail: '28 × 28 × 1', kind: 'input' },
  { label: 'Convolution 1 + ReLU', detail: '5 × 5 · 8 filters', kind: 'conv' },
  { label: 'Max Pool 1', detail: '2 × 2 · stride 2 → 14 × 14 × 8', kind: 'pool' },
  { label: 'BatchNorm 1', detail: 'normalize 8 channels (γ, β)', kind: 'bn' },
  { label: 'Convolution 2 + ReLU', detail: '5 × 5 · 16 filters', kind: 'conv' },
  { label: 'Max Pool 2', detail: '2 × 2 · stride 2 → 7 × 7 × 16', kind: 'pool' },
  { label: 'BatchNorm 2', detail: 'normalize 16 channels (γ, β)', kind: 'bn' },
  { label: 'Dense + Softmax', detail: '784 → 10 classes', kind: 'dense' },
]

const KIND_STYLES: Record<LayerNode['kind'], string> = {
  input: 'bg-white ring-1 ring-black/[0.08] text-[#2E2E2B]',
  conv: 'bg-[#F3F0FA] ring-1 ring-[#6D28D9]/[0.14] text-[#2E2E2B]',
  pool: 'bg-[#FDF4E7] ring-1 ring-[#B45309]/[0.14] text-[#2E2E2B]',
  bn: 'bg-[#E9F6F0] ring-1 ring-[#0F766E]/[0.24] text-[#0A3D35]',
  dense: 'bg-[#F7F7F5] ring-1 ring-black/[0.08] text-[#0A0A09]',
}

const BADGE_STYLES: Record<LayerNode['kind'], string> = {
  input: 'text-[#666560]',
  conv: 'text-[#5B21B6]',
  pool: 'text-[#9A3412]',
  bn: 'text-[#0F766E] font-medium',
  dense: 'text-[#575652]',
}

function FlowColumn({
  title,
  subtitle,
  layers,
}: {
  title: string
  subtitle: string
  layers: LayerNode[]
}) {
  return (
    <div className="flex flex-col">
      <div className="mb-4">
        <div className="font-display text-[17px] font-medium tracking-[-0.018em] text-[#0A0A09]">
          {title}
        </div>
        <div className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#666560]">
          {subtitle}
        </div>
      </div>

      <div className="flex flex-col items-stretch">
        {layers.map((layer, idx) => (
          <div key={`${layer.label}-${idx}`} className="flex flex-col items-center">
            <div
              className={`w-full rounded-xl px-3.5 py-2.5 flex items-baseline justify-between gap-3 ${KIND_STYLES[layer.kind]}`}
            >
              <span
                className={`text-[13.5px] font-medium tracking-[-0.01em] ${
                  layer.kind === 'bn' ? 'text-[#0A3D35]' : 'text-[#0A0A09]'
                }`}
              >
                {layer.label}
              </span>
              <span
                className={`font-mono text-[11px] tabular-nums shrink-0 ${BADGE_STYLES[layer.kind]}`}
              >
                {layer.detail}
              </span>
            </div>
            {idx < layers.length - 1 && (
              <svg
                width="12"
                height="16"
                viewBox="0 0 12 16"
                className="my-0.5 text-[#B5B4AE]"
                aria-hidden="true"
              >
                <line
                  x1="6"
                  y1="0"
                  x2="6"
                  y2="11"
                  stroke="currentColor"
                  strokeWidth="1.25"
                />
                <path
                  d="M2.5 9.5L6 13.5L9.5 9.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ArchitectureDiagram() {
  return (
    <EditorialFrame className="bg-[#FAFAF8] p-5 sm:p-7">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
        <FlowColumn
          title="Regular CNN"
          subtitle="Baseline · 6 layers"
          layers={REGULAR_CNN}
        />
        <FlowColumn
          title="CNN + BatchNorm"
          subtitle="Normalized · 8 layers"
          layers={BATCHNORM_CNN}
        />
      </div>
    </EditorialFrame>
  )
}

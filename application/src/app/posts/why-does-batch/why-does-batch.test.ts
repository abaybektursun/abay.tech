import { describe, expect, it } from 'vitest'
import {
  applyAffine,
  centerPoints,
  computeStats,
  generateClusterPoints,
  normalizePoints,
} from './lib/math-utils'

describe('BatchNorm mechanics math utilities', () => {
  it('generates asymmetric off-center points within expected bounds', () => {
    const pts = generateClusterPoints(40, 1234)
    expect(pts).toHaveLength(40)
    for (const p of pts) {
      expect(p.x).toBeGreaterThanOrEqual(-200)
      expect(p.x).toBeLessThanOrEqual(-50)
      expect(p.y).toBeGreaterThanOrEqual(30)
      expect(p.y).toBeLessThanOrEqual(60)
    }
  })

  it('centers points to zero mean while preserving variance', () => {
    const raw = generateClusterPoints(40, 4219)
    const rawStats = computeStats(raw)
    const centered = centerPoints(raw)
    const centeredStats = computeStats(centered)

    expect(Math.abs(centeredStats.meanX)).toBeLessThan(1e-9)
    expect(Math.abs(centeredStats.meanY)).toBeLessThan(1e-9)
    expect(centeredStats.varX).toBeCloseTo(rawStats.varX, 6)
    expect(centeredStats.varY).toBeCloseTo(rawStats.varY, 6)
  })

  it('normalizes points to zero mean and unit standard deviation', () => {
    const raw = generateClusterPoints(40, 4219)
    const normalized = normalizePoints(raw)
    const stats = computeStats(normalized)

    expect(Math.abs(stats.meanX)).toBeLessThan(1e-9)
    expect(Math.abs(stats.meanY)).toBeLessThan(1e-9)
    expect(stats.stdX).toBeCloseTo(1, 5)
    expect(stats.stdY).toBeCloseTo(1, 5)
  })

  it('applies learnable affine transform y = gamma * x_hat + beta', () => {
    const normalized = normalizePoints(generateClusterPoints(40, 4219))
    const transformed = applyAffine(normalized, 1.5, -0.75)
    const stats = computeStats(transformed)

    expect(stats.meanX).toBeCloseTo(-0.75, 5)
    expect(stats.meanY).toBeCloseTo(-0.75, 5)
    expect(stats.stdX).toBeCloseTo(1.5, 4)
    expect(stats.stdY).toBeCloseTo(1.5, 4)
  })
})

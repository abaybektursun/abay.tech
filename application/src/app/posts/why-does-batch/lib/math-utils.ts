export interface Point2D {
  id: number
  x: number
  y: number
}

export interface DistributionStats {
  meanX: number
  meanY: number
  varX: number
  varY: number
  stdX: number
  stdY: number
}

const EPSILON = 1e-6

/**
 * Generates an asymmetric, off-center 2D activation cluster matching the original
 * BatchNorm demo (x in [-200, -50], y in [30, 60]) so centering and variance
 * scaling produce an unmistakable visual transformation.
 */
export function generateClusterPoints(count = 40, seed?: number): Point2D[] {
  let s = seed ?? Date.now() % 233280
  const rand = (min: number, max: number) => {
    s = (s * 9301 + 49297) % 233280
    return min + (s / 233280) * (max - min)
  }

  // Box-Muller-like slight clustering inside [-200, -50] x [30, 60] for a natural activation cloud
  const points: Point2D[] = []
  for (let i = 0; i < count; i++) {
    const u1 = (rand(0, 1) + rand(0, 1)) / 2
    const u2 = (rand(0, 1) + rand(0, 1)) / 2
    const x = -200 + u1 * 150
    const y = 30 + u2 * 30
    points.push({
      id: i,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
    })
  }
  return points
}

export function computeStats(points: readonly Point2D[]): DistributionStats {
  const n = points.length
  if (n === 0) {
    return { meanX: 0, meanY: 0, varX: 0, varY: 0, stdX: 0, stdY: 0 }
  }

  let sumX = 0
  let sumY = 0
  for (const p of points) {
    sumX += p.x
    sumY += p.y
  }
  const meanX = sumX / n
  const meanY = sumY / n

  let sqX = 0
  let sqY = 0
  for (const p of points) {
    sqX += (p.x - meanX) ** 2
    sqY += (p.y - meanY) ** 2
  }
  const varX = sqX / n
  const varY = sqY / n

  return {
    meanX,
    meanY,
    varX,
    varY,
    stdX: Math.sqrt(varX),
    stdY: Math.sqrt(varY),
  }
}

export function centerPoints(points: readonly Point2D[]): Point2D[] {
  const { meanX, meanY } = computeStats(points)
  return points.map((p) => ({
    id: p.id,
    x: p.x - meanX,
    y: p.y - meanY,
  }))
}

export function normalizePoints(
  points: readonly Point2D[],
  epsilon = EPSILON,
): Point2D[] {
  const { meanX, meanY, varX, varY } = computeStats(points)
  const denomX = Math.sqrt(varX + epsilon)
  const denomY = Math.sqrt(varY + epsilon)
  return points.map((p) => ({
    id: p.id,
    x: (p.x - meanX) / denomX,
    y: (p.y - meanY) / denomY,
  }))
}

export function applyAffine(
  points: readonly Point2D[],
  gamma: number,
  beta: number,
): Point2D[] {
  return points.map((p) => ({
    id: p.id,
    x: gamma * p.x + beta,
    y: gamma * p.y + beta,
  }))
}

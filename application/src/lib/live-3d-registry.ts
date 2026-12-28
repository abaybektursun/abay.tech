/**
 * Lightweight, zero-dependency registry of page and post slugs that have a real-time
 * Three.js studio plate. Safe to import from Server Components without pulling
 * any Three.js code into the server or initial client bundle.
 */

export type Live3DPlateId =
  | 'steering-along-a-curve'
  | 'post-training-inkling-2-mini'
  | 'hyrox'
  | 'growth-tools'
  | 'cardiovascular'
  | 'chart_comprehension'
  | 'copy_consulting';

const PLATE_SLUGS = new Set<string>([
  'steering-along-a-curve',
  'post-training-inkling-2-mini',
  'hyrox',
  'growth-tools',
  'cardiovascular',
  'chart_comprehension',
  'copy_consulting',
]);

export function getLive3DPlateId(slug: string): Live3DPlateId | null {
  return PLATE_SLUGS.has(slug) ? (slug as Live3DPlateId) : null;
}

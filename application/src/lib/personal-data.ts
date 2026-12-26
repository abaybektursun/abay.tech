import type { AiProvenance } from './ai-provenance'

// Projects outside my career. Each one is a route of the app at /<slug> (src/app/<slug>/page.tsx).
export interface PersonalProject {
  slug: string
  title: string
  subtitle: string
  date: string
  ai?: AiProvenance
}

export const PERSONAL_PROJECTS: PersonalProject[] = [
  {
    slug: 'hyrox',
    title: 'What your running time predicts about your HYROX finish',
    subtitle:
      'Enter a 5 km, 10 km, half marathon, or marathon time to see your HYROX finish range, target run pace, split gaps, PRO weight cost, and venue swing.',
    date: '2026-11-18',
    ai: {
      execution: 'orchestrated',
      prose: 'synthesized',
      summary:
        'Agents collected the public HYROX and running results, ran the analysis, built the charts and drafted the text; independent agents calculated the numbers again.',
      humanRole: 'Chose the questions, directed the analysis and the form of the article, and judged the result.',
    },
  },
]

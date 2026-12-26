# Repository Instructions

- We use `pnpm`, not `npm` (run commands inside `application/`).
- Follow [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) for all UI, typography, layout primitives, motion, and anti-sprawl rules. Do not introduce competing design tokens, page-local `tokens.css` files, dark mode styles, or duplicate layout components.

## Design & Link Preview (OpenGraph) Standard

- **Light mode only:** Keep the site minimal, luminous, modern, and refined (`#FFFFFF` / `#F8F8F6` ground, `#0A0A0A` ink, hairline borders).
- **Never use `src/app/icon.svg` as a site logo or inside link previews.**
- **Unified primitives:** Use `SITE` from `src/config/site.ts`, `Container` from `src/components/container.tsx`, and editorial building blocks from `src/components/editorial/index.tsx` for essays and case studies.
- **Every page, research essay, and portfolio case study MUST ship a bespoke 1200×630 static link preview:**
  1. Static routes & blog posts (`src/app/**/page.tsx` and `src/app/posts/<slug>/`): include a sibling `opengraph-image.jpg` (exact `1200×630`, optimized JPEG).
  2. Dynamic portfolio case studies (`src/_portfolio/<slug>.md`): include `public/og/portfolio/<slug>.jpg` (`1200×630`).
  3. **Zero slideshow chrome & zero flat wireframe SVGs:** Social platforms already display `<title>`, `<meta description>`, and `abay.tech` beneath the image. Never render text-slide cards (eyebrow + title + subtitle + footer) or sterile SVG line diagrams.
  4. **Art direction:**
     - **Pages with real photography or product logos** (`/`, `/apps`, `/bucket-list`, case studies): use the real photography or real app icons/mascots in clean studio framing.
     - **Research essays & conceptual pages:** generate a bespoke high-key sculptural studio art piece (frosted optical glass, alabaster, matte porcelain, satin silver, obsidian ceramic, real morning daylight shadows & caustics on a seamless pure luminous white surface — zero text, zero UI, zero dark background) that physically embodies the core idea of the essay.
  5. **Automated enforcement:** Verified by `application/src/lib/og.test.ts` (`pnpm test:run`), which checks presence and exact `1200×630` dimensions for every route, post, and portfolio item.

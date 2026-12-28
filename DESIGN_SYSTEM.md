# abay.tech Design System

Single source of truth for visual design, typography, layout, image loading, and link previews across `abay.tech`.

## 1. Visual Principles

- **Light mode only.** Never add dark themes, `.dark` blocks, `dark:` utility classes, or `next-themes`.
- **Clean, restrained minimalism.** Pure `#FFFFFF` ground, subtle `#F7F7F5` tonal surfaces, deep charcoal ink `#0A0A09` / `#2E2E2B`, generous negative space.
- **No decorative clutter.** Never use `application/src/app/icon.svg` as a site logo, header emblem, or link-preview badge.

## 2. Core Tokens (`application/src/styles/globals.css`)

| Role | Value | Usage |
| --- | --- | --- |
| Primary ground | `#FFFFFF` | `bg-white` |
| Tonal surface | `#F7F7F5` (hover `#EFEFEA`) | Cards, callout plates, hover washes |
| Primary ink | `#0A0A09` | `text-neutral-950` / `text-gray-900` |
| Body prose ink | `#2E2E2B` / `#3B3A37` | Long-form reading copy |
| Secondary / metadata ink | `#575652` / `#666560` | Subtitles, dates (`>= 5.7:1` contrast) |
| Hairline divider / frame | `#E5E7EB` / `rgba(0, 0, 0, 0.06)` | `border-gray-200` on article lists; `ring-1 ring-black/[0.06]` on photos & charts |

## 3. Typography (`application/src/app/layout.tsx`)

Two clean, timeless voices on pure white:

- **Primary Sans (`font-sans` & `font-display` → `Inter`, variable):** All headings, UI, navigation, cards, and body prose. Crisp, neutral, high-legibility proportions with tight negative tracking on large titles (`-0.025em` to `-0.03em`) and optical sizing enabled.
- **Mono (`font-mono` → `IBM Plex Mono`, weights `400`/`500`):** Code blocks, tabular dates/numerals, and technical labels.

## 4. Layout & Page Architecture (`application/src/components/container.tsx`)

- **Master Container:** `max-w-[960px] mx-auto px-5 sm:px-8` (`960px` outer, `896px` inner track on `>= 640px`).
- **Projects Information Architecture:**
  - `/projects` — simple 3-way gateway linking to **AI & ML Research** (`/posts`), **Apps** (`/apps`), and **Beyond Tech** (`/personal`).
  - `/posts` & `/personal` — centered `max-w-2xl` reading feed (`PostCard` + fanned stacked-paper `SeriesStackCard` with `border-b border-gray-200`).
  - `/apps` — `AppsShowcaseGrid` magnetic 3D showcase cards with live scaled `ClawddyAscii`.
- **Canonical modules:**
  - Site config: `application/src/config/site.ts` (`SITE`).
  - Editorial primitives: `application/src/components/editorial/index.tsx` (`EditorialArticle`, `EditorialHeader`, `EditorialSection`, `EditorialSubheading`, `EditorialFigure`, `EditorialCitation`).
  - Shared KaTeX math & token chips: `application/src/components/Math.tsx` (`M`, `RichText`).
  - Global CSS: `application/src/styles/globals.css` (imported once in `src/app/layout.tsx`).
- **Unified Article Composition (modeled on `thinkingmachines.ai/blog/`):**
  - Centered `660px` prose column (`max-w-[702px]` with `1.3rem` horizontal padding), centered header (`max-w-[710px]`, `text-balance`).
  - Vertical rhythm: `17px / 1.64` body (`#282828`), `1.45rem` paragraph spacing, `3.1rem / 1.2rem` H2 margins, `2.4rem / 0.95rem` H3 margins, `1.8rem` figure spacing (optional `bleed` for interactive visualizations).
  - Clean `#F3F3F2` Citation + BibTeX `<pre>` boxes with hover copy buttons at the end of every article (`EditorialCitation`).
  - Zero numbered `01 / EYEBROW` uppercase headers, zero decorative chrome.

## 5. Primary Organic Image Diffusion Loader (`application/src/components/DiffuseImage.tsx`)

All content images across the site use `DiffuseImage` for progressive blur-to-sharp loading, synchronous cache hits, and `prefers-reduced-motion` support.

## 6. Link Previews (OpenGraph)

Every route, post, and portfolio case study ships an exact `1200×630` static JPEG preview verified automatically by `application/src/lib/og.test.ts` (`pnpm test:run`).

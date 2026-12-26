# abay.tech Design System

Single source of truth for visual design, typography, master grid, organic progressive image loading, motion, and link previews across `abay.tech`.

## 1. Visual Philosophy

- **Pure light mode only.** Never add dark themes, `.dark` blocks, `dark:` utility classes, or `next-themes`.
- **Quiet-luxury architectural minimalism.** Pure `#FFFFFF` ground, warm stone `#F7F7F5` secondary tonal surfaces, deep charcoal ink `#0A0A09` / `#2E2E2B`, and generous negative space.
- **Zero thin horizontal divider lines.** Separate sections and list items through vertical spacing and tonal `#F7F7F5` surfaces — never `border-t`, `border-b`, or `divide-y` rules.
- **No decorative clutter.** Never use `application/src/app/icon.svg` as a site logo, header emblem, or link-preview badge.

## 2. Core Tokens (`application/src/styles/globals.css`)

| Role | Value | Usage |
| --- | --- | --- |
| Primary ground | `#FFFFFF` | `bg-white` |
| Tonal surface | `#F7F7F5` (hover `#EFEFEA`) | Cards, callout plates, hover washes |
| Primary ink | `#0A0A09` | `text-neutral-950` |
| Body prose ink | `#2E2E2B` / `#3B3A37` | Long-form reading copy |
| Secondary / metadata ink | `#575652` / `#666560` | Subtitles, eyebrows, dates (`>= 5.7:1` contrast) |
| Photographic / chart frame | `rgba(0, 0, 0, 0.06)` | `ring-1 ring-black/[0.06]` (only on photos & interactive charts) |

## 3. Typography (`application/src/app/layout.tsx`)

Three intentional contemporary voices on pure white (zero pointy old-style serifs):

- **Display & Titles (`font-display` → `Bricolage Grotesque`, variable + `opsz` axis `12..96`):** Hero lockup, page titles (`34–42px`, `font-medium`, `-0.03em`), essay H1 (`46px`), section headings (`24–28px`, `-0.025em`), index/card titles (`19–22px`, `-0.018em`), callouts, and lining tabular stat numerals (`font-display-numerals`).
- **UI & Body Sans (`font-sans` → `Host Grotesk`, variable, true normal + italic):** Navigation, buttons, body prose (`15.5–16px`, `leading-[1.68]`, `tracking-[-0.005em]`).
- **Metadata & Instrument Mono (`font-mono` → `IBM Plex Mono`, weights `400`/`500`):** Eyebrows (`11px uppercase tracking-[0.13em]`), dates (`12px tabular-nums`), figure labels, and code.

## 4. Master Architectural Grid (`application/src/components/container.tsx`)

- **Single Master Container:** `max-w-[960px] mx-auto px-5 sm:px-8` (`960px` outer, `896px` inner track on `>= 640px`).
- **Universal Left Spine:** Header, Homepage, Apps, Posts (`max-w-[660px]` flush-left), Essays (`max-w-[660px]` prose flush-left; `bleed` figures expand rightward to `896px`), Consulting, and Bucket List all align strictly to the same left edge. Testimonials is the one exception: a single centered `max-w-2xl` reading column.
- **Canonical modules:**
  - Site config: `application/src/config/site.ts` (`SITE`).
  - Editorial primitives: `application/src/components/editorial/index.tsx`.
  - Global CSS: `application/src/styles/globals.css` (imported once in `src/app/layout.tsx`).

## 5. Primary Organic Image Diffusion Loader (`application/src/components/DiffuseImage.tsx`)

All content images across the site MUST use `DiffuseImage` instead of raw `<img>` or un-diffused `<Image>`:

- **Stage 1 (Instant low-res preview):** Uses embedded `StaticImageData.blurDataURL` or a real `/_next/image?url=...&w=48&q=25` thumbnail softly blurred (`blur(20px) scale(1.06)`) over `#F7F7F5`.
- **Stage 2 (Real high-res fetch + `img.decode()`):** Fetches responsive `srcSet` via `next/image`'s `getImageProps`, waits for actual network load + `img.decode()`, then smoothly diffuses from soft blur into crisp clarity (`650ms cubic-bezier(0.22, 1, 0.36, 1)`) and unmounts Stage 1 on `settled` (zero lingering GPU cost).
- Handles cached hits synchronously in `useLayoutEffect`, respects `prefers-reduced-motion`, supports `fill` and intrinsic `width`/`height`, and preserves Tailwind `group-hover:scale-*` transforms on `imgClassName`.

## 6. Link Previews (OpenGraph)

Every route, post, and portfolio case study ships an exact `1200×630` static JPEG preview verified automatically by `application/src/lib/og.test.ts` (`pnpm test:run`).

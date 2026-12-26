# Hero Section Design — `sushil930.github.io`

**Date:** 2026-12-26
**Size:** Small change (single hero section)

## Intent & Why
Rebuild the entry view of `sushil930.github.io` as a calm, editorial hero section modeled on the user's reference image. It introduces Sushil Patel with personality (3D avatar pill + unhurried craftsmanship tagline) and offers a single clear action to view his resume.

## Goals
- Capture the reference's exact visual hierarchy: centered 3-line mixed upright/italic serif headline, 3 inline bordered oval image pills with soft shadows, centered 2-line muted sans tagline, dark pill CTA with `↗`, and softly textured off-white background with diagonal light bands.
- Load fast on GitHub Pages using optimized local WebP images (preserving the original `assets/avatar.png`).
- Scale cleanly from narrow mobile viewports to wide desktop screens with semantic HTML (`<h1>`, descriptive `alt` text, visible focus states, `prefers-reduced-motion` support).

## Non-Goals
- Additional portfolio sections (projects, experience, contact form) in this pass.
- Build tooling, bundlers, or JS frameworks.
- Extra chrome (navbar, theme switcher, status badges) that competes with the hero.

## Anti-Goals
- Shipping the raw ~5.7 MB `assets/avatar.png` directly to visitors.
- Relying on external hotlinked stock images that can break or clash aesthetically.
- Cluttered shadows, loud accents, or cramped spacing that lose the reference's quiet precision.

## Constraints
- Static files only, ready for direct GitHub Pages hosting.
- Keep `assets/avatar.png` unmodified.
- Do not disturb or commit the existing unstaged deletions in the working tree.

## Approaches Considered
1. **Static `index.html` + custom CSS + local WebP pill images (selected):** Zero build step, matches GitHub Pages, achieves the editorial contrast between stark serif type and rich image pills using self-contained local assets.
2. **Static `index.html` + SVG/CSS abstract pills:** Smaller asset footprint, but loses the photographic/editorial warmth of the reference.
3. **Vite + React + Tailwind:** Better suited for a large multi-route app; unnecessary build and dependency overhead for a single static hero.

## Decided Design
- **Copy:**
  - Headline line 1: `I'm` *(upright `#111`)* `Sushil` *(italic `#767672`)* `[avatar pill]` `,` *(upright `#111`)*
  - Headline line 2: `a Full-Stack` *(upright `#111`)* `[UI/code pill]` `Engineer` *(italic `#767672`)*
  - Headline line 3: `based in Bilaspur` *(upright `#111`)* `[scenic/botanical pill]`
  - Tagline (two centered lines, subtle sans-serif):
    - `A little obsessive about getting things right.`
    - `I'd rather take the time to get something right than rush through it just to get it done.`
  - CTA: Dark pill button `View Resume ↗` → `https://drive.google.com/file/d/19K8J_pLNz4qTX0U4OFgJPKqgiG50Hxhm/view?usp=sharing` (new tab, `rel="noopener noreferrer"`).
- **Assets (`assets/`):**
  - `assets/avatar-pill.webp` — cropped/resized full-color WebP derived from `assets/avatar.png` (`avatar.png` kept intact).
  - `assets/pill-craft.webp` — generated vibrant miniature UI/product-engineering visual for the second pill.
  - `assets/pill-bilaspur.webp` — generated airy daylight floral/scenic visual nodding to Bilaspur for the third pill.
- **Background & Surface:** Soft off-white/warm-gray gradient with subtle diagonal light-ray/shadow bands from the upper left and faint fine-grain SVG noise texture.
- **Interaction:** Subtle hover lift/scale on the pills and CTA button (arrow nudges diagonally), smooth entrance fade, all respecting `prefers-reduced-motion`.

## Calls Made (Builder Defaults)
- **Avatar color:** Kept in full color inside a dark-framed pill rather than desaturated to B&W, to preserve the charm of the 3D portrait.
- **Typography:** `Newsreader` (or `Instrument Serif`) via Google Fonts for editorial contrast with graceful serif fallbacks, paired with `Inter` for the tagline and CTA.
- **Pill geometry:** Inline oval capsules (`border-radius: 999px`, `~1.48:1` ratio), dark `~2.5px` rim, subtle layered drop shadow aligned to the diagonal light.
- **Asset generation:** Two bespoke supporting pill images created locally and saved as WebP.
- **Verification:** Open the rendered page in a real browser across desktop and mobile viewports to confirm typography balance, pill framing, lighting feel, and visual match to the reference.

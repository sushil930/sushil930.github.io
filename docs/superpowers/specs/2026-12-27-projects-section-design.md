# Projects Section Design — `sushil930.github.io`

**Date:** 2026-12-27
**Size:** Small–medium addition (single section + case-study modal appended beneath the hero in `index.html`)

## Intent & Why
Extend the calm, playful editorial hero of `sushil930.github.io` into a real showcase of Sushil Patel's engineering work. Visitors clicking the hero's `SCROLL` cue land on a curated gallery of 7 real projects with immediate visual previews, lightweight filtering, and deep-dive case-study details on demand.

## Goals
- Seamlessly inherit the hero's design language and `:root` tokens: `Fraunces` (upright `#111110` + soft italic `#60605c`) + `DM Sans`, warm textured studio paper background with diagonal light, crisp dark pill borders (`--rim`), and soft directional shadows.
- Showcase all **7 projects** from git history (`HEAD~1:index.html`) with their real descriptions, architectures, highlights, stacks, live links, and GitHub links.
- Restore and reuse the 7 lightweight `assets/plate-*` preview illustrations (`~63 KB` total, `16:9` aspect ratio).
- Keep zero build step (vanilla HTML/CSS/JS inside `index.html`, ready for GitHub Pages).
- Provide smooth, accessible modal interactions (`Esc`, `←`/`→`, backdrop click, focus return, `prefers-reduced-motion` support) and clean 1-column mobile responsiveness.

## Non-Goals
- Additional sections beyond `#projects` (About, Experience, Contact, footer social links) in this pass.
- Build tools, bundlers, or external JS libraries.
- Restoring the old manila-folder/3D-tilt retro theme — visuals match the new calm editorial hero.

## Constraints
- Static files only inside `index.html` + `assets/`.
- Do not modify the existing hero layout or untouched `assets/avatar.png`.
- All body text and muted labels meet WCAG AA contrast (`≥ 4.5:1`) over the studio paper gradient and shadow bands.
- Leave unrelated git history untouched.

## Approaches Considered
1. **Editorial Gallery Grid + Case-Study Modal (selected):** Centered `Selected *Work*` heading, quiet pill filters, balanced 2-column gallery of rounded bordered plate cards, direct `Live ↗` / `GitHub ↗` links, and a calm paper modal for deep-dive details. Preserves hero continuity and shows off all 7 plates.
2. **Minimal Index List + Hover Preview:** Ultra-compact hairline rows with floating hover image; loses visual punch on mobile.
3. **Vertical Alternating Showcase Rows:** Full-width alternating rows with inline details; makes 7 projects overly long without trimming.

## Decided Design
- **Hero integration:** Upgrade `.scroll-cue` from a passive `<div>` into `<a class="scroll-cue" href="#projects">` with `html { scroll-behavior: smooth; }` (disabled under `prefers-reduced-motion: reduce`).
- **Section header (`#projects`):**
  - Quiet uppercase micro-label (`SELECTED ARCHIVE · 07` or `01 — PROJECTS`)? Keep it minimal and warm: `Selected *Work*` in `Fraunces` matching hero weight/softness (`clamp(2rem, 4.2vw, 3.4rem)`), with a concise 1-line `DM Sans` subtitle (`A mix of full-stack web apps, applied AI pipelines, and native Linux tooling.`).
- **Category Filter Pills:**
  - Centered row: `All (7)`, `Full-Stack (2)`, `AI / ML (3)`, `Systems (2)` styled like miniature hero pills (active: solid `--ink` fill with `--cta-ink` text; inactive: subtle translucent paper with thin rim border). Keyboard accessible with `aria-pressed`.
- **2-Column Gallery Grid (1-column on mobile `≤ 780px`):**
  - Restored assets (`assets/`):
    - `plate-ai-career-forge.svg` (01 · AI Career Forge · Full-Stack · 2025 · Live)
    - `plate-vision-attend.webp` (02 · VisionAttend · AI/ML · 2026)
    - `plate-neural-net.svg` (03 · Neural Network Simulator · AI/ML · 2026 · Live)
    - `plate-susi.webp` (04 · susi · Systems · 2026)
    - `plate-docuguard.svg` (05 · DocuGuard AI · AI/ML · 2026 · Live)
    - `plate-resoursehub.svg` (06 · GGV PYQ Hub · Full-Stack · 2026 · Live)
    - `plate-habitflow.svg` (07 · Habit Flow · Systems · 2026)
  - Card anatomy (calm paper card echoing the hero's pill craftsmanship):
    - Rounded `16:9` preview frame with crisp dark border (`1.5px solid var(--rim)`), soft paper well (`#f4f2ea`), and gentle directional shadow; subtle scale-up on hover inside `@media (hover: hover) and (pointer: fine)`.
    - Meta row: project number (`01` in soft italic `Fraunces` or quiet tabular `DM Sans`) + category & year (`Full-Stack · 2025`).
    - Title (`Fraunces` upright, soft rounded) + 1-line subtitle (`DM Sans`, `--muted`).
    - Compact stack tags (max 3 shown on card, full stack in modal) + quiet bottom action row (`Read case study` button/trigger, `Live ↗` when available, `GitHub ↗`).
    - Odd 7th card behavior: either span gracefully centered or sit cleanly in the 2-column grid (call: on desktop `≥ 781px`, let the 7th item stay balanced left-aligned or subtly feature `01` full-width **featured lead card** across both columns + 6 balanced cards in a crisp **3 × 2 grid**! Making `01` full-width editorial lead? Yes — `1 featured + 3×2 grid` eliminates the orphan 7th slot completely and creates gorgeous editorial rhythm!).
- **Case-Study Modal (`role="dialog"`, `aria-modal="true"`):**
  - Warm paper surface matching the hero backdrop with subtle border, soft elevated shadow, translucent blurred scrim.
  - Displays: plate preview image, number + year + role + category, `Fraunces` title & subtitle, Summary, Architecture, Highlights list, full Tech Stack pills, `Live Demo ↗` (if present) + `View Source ↗` (GitHub), plus `← Previous` / `Next →` navigation respecting active filter.
  - Full accessibility: `Esc` closes, `ArrowLeft`/`ArrowRight` navigates, focus moves into modal on open and returns to triggering card on close, background scroll locked while open.
- **Scroll reveal:** Subtle fade-rise using `IntersectionObserver` (disabled under `prefers-reduced-motion: reduce`; cards stay visible if JS is disabled).

## Calls Made (Builder Defaults)
- **Featured lead card (`01` AI Career Forge):** When filter is `All`, project `01` spans 2 columns horizontally (`image left + details right`) so the remaining 6 projects form a perfectly symmetrical `3 × 2` grid with **no orphan 7th card**! When a category filter is active, all visible cards use the normal 2-column grid.
- **Inline `<a href="#projects">` on hero scroll cue:** Keeps navigation natural without altering hero aesthetics.
- **No social footer added yet:** User previously asked not to add social rows to the hero; keep the page focused on Hero + Projects.

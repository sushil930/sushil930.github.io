# Hero Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a standalone static editorial hero section in `index.html` for `sushil930.github.io` matching the approved reference-inspired design and using Sushil Patel's real identity, `assets/avatar.png` (as an optimized WebP pill copy), and custom tagline.

**Architecture:** Single self-contained `index.html` with embedded CSS (zero build step, ready for GitHub Pages) referencing three optimized local `600×405` WebP pill images under `assets/`. Google Fonts loads `Newsreader` (upright + italic) and `Inter`, backed by calibrated serif/sans system fallbacks. Background atmosphere combines layered CSS gradients, diagonal window-light shadow bands, and an inline SVG grain overlay.

**Tech Stack:** HTML5, CSS3, Google Fonts (`Newsreader`, `Inter`), Python 3 + Pillow (for WebP crop/resize), `image-generator` subagent (for supporting pill artwork), local HTTP server + Chrome browser verification.

**Spec:** `docs/superpowers/specs/2026-12-26-hero-section-design.md`

## Global Constraints
- Static files only, zero build step, ready for direct GitHub Pages hosting.
- Keep `assets/avatar.png` completely unmodified (`5948068` bytes, `2048×2048` RGBA).
- Do not disturb or commit the existing unstaged deletions in the working tree.
- No extra chrome (no navbar, theme switcher, status badge, or extra sections).
- Exact headline copy:
  - Line 1: `I'm` *(upright `#111111`)* `Sushil` *(italic `#767672`)* `[avatar pill]` `,` *(upright `#111111`)*
  - Line 2: `a Full-Stack` *(upright `#111111`)* `[UI/code pill]` `Engineer` *(italic `#767672`)*
  - Line 3: `based in Bilaspur` *(upright `#111111`)* `[scenic/botanical pill]`
- Exact tagline copy (two centered lines):
  - `A little obsessive about getting things right.`
  - `I'd rather take the time to get something right than rush through it just to get it done.`
- Exact CTA: `View Resume ↗` linking to `https://drive.google.com/file/d/19K8J_pLNz4qTX0U4OFgJPKqgiG50Hxhm/view?usp=sharing` with `target="_blank"` and `rel="noopener noreferrer"`.

## Review Focus
1. **Orphan comma after avatar pill on narrow screens:** Wrap the avatar pill and trailing comma in a `white-space: nowrap` container so `,` never drops alone onto the next line.
2. **Avatar framing inside `1.48:1` oval capsule:** Crop around the face/shoulders (hair top to collar) rather than dead-center square, and verify visually that top of hair and chin/smile aren't clipped.
3. **Font loading failure or offline viewing:** Pair `Newsreader` with `"Georgia", "Times New Roman", serif` and `Inter` with `system-ui, -apple-system, sans-serif` so hierarchy holds even without CDN access.
4. **Horizontal overflow on narrow mobile viewports (`390px`):** Use `clamp()` for typography and pill dimensions and verify `document.documentElement.scrollWidth <= window.innerWidth` at `390×844`.
5. **Motion accessibility & touch devices:** Gate pill/CTA hover lifts under `@media (hover: hover)` and disable transitions/entrance animations under `@media (prefers-reduced-motion: reduce)`.

## File Structure
- `assets/avatar-pill.webp` — full-color `600×405` WebP crop derived from `assets/avatar.png`.
- `assets/pill-craft.webp` — generated `600×405` WebP miniature UI/code colorful collage.
- `assets/pill-bilaspur.webp` — generated `600×405` WebP airy daylight pink/cream botanical-scenic image.
- `index.html` — complete static hero page (semantics, typography, CSS atmosphere, responsive layout, motion rules).

---

### Task 1: Create optimized local WebP pill assets

**Files:**
- Create: `assets/avatar-pill.webp`
- Create: `assets/pill-craft.webp`
- Create: `assets/pill-bilaspur.webp`
- Preserve: `assets/avatar.png` (read-only)

**Interfaces:**
- Produces: Three valid RGB/RGBA WebP images in `assets/`, each `600×405` px (`~1.48:1` ratio) and `< 150 KB`, referenced by relative paths `assets/avatar-pill.webp`, `assets/pill-craft.webp`, and `assets/pill-bilaspur.webp`.

- [ ] **Step 1: Generate supporting artwork for the second and third pills**
  Invoke `image-generator` in parallel for two images:
  1. Craft/UI pill: vibrant abstract miniature product-design / software-engineering dashboard collage with saturated cobalt indigo background, crisp rounded UI cards in amber orange, electric mint green, and warm coral; bold graphic contrast, clean edges, no legible text or watermarks, landscape `3:2` composition.
  2. Bilaspur/scenic pill: airy bright daylight fine-art photograph of soft pink-and-white bougainvillea/blossoms framing a sunlit pale blue sky and subtle minimalist stone arch silhouette evoking central India; soft pastel pink, cream, and sky-blue tones, dreamy editorial feel, no text or people, landscape `3:2` composition.

- [ ] **Step 2: Crop, resize, and convert all three images to `600×405` WebP via Python/Pillow**
  - From `assets/avatar.png` (`2048×2048`): crop tightly around the head/face/collar region (e.g., horizontal margins keeping full ears/hair, vertical box framing from just above hair peak to sweater collar at exact `600:405` aspect ratio), composite onto its own clean `#f4f3f1` off-white background (full color), resize with `Image.LANCZOS` to `600×405`, save `assets/avatar-pill.webp` (`quality=88, method=6`).
  - From each generated image: center-crop (`ImageOps.fit(..., (600, 405), Image.LANCZOS)`) and save to `assets/pill-craft.webp` and `assets/pill-bilaspur.webp` (`quality=86, method=6`).

- [ ] **Step 3: Verify assets and confirm `assets/avatar.png` is untouched**
  Run:
  ```bash
  python3 -c "
  import os
  from PIL import Image
  assert os.path.getsize('assets/avatar.png') == 5948068, 'avatar.png modified!'
  for p in ['assets/avatar-pill.webp', 'assets/pill-craft.webp', 'assets/pill-bilaspur.webp']:
      assert os.path.exists(p), f'missing {p}'
      kb = os.path.getsize(p) / 1024
      with Image.open(p) as im:
          assert im.format == 'WEBP', f'{p} not WEBP'
          assert im.size == (600, 405), f'{p} size {im.size}'
          assert kb < 150, f'{p} too large: {kb:.1f} KB'
          print(f'OK {p}: {im.size} {kb:.1f} KB')
  "
  ```
  Expected: All three `OK` lines printed and exit code `0`.

- [ ] **Step 4: Visually inspect the three cropped WebP images**
  Call `read_file` on `assets/avatar-pill.webp`, `assets/pill-craft.webp`, and `assets/pill-bilaspur.webp` to confirm framing (full hair + ears + smile + collar visible on avatar; bold vibrant contrast on craft pill; soft bright pink/sky atmosphere on Bilaspur pill). Re-crop if needed.

---

### Task 2: Build `index.html` hero section

**Files:**
- Create: `index.html`

**Interfaces:**
- Consumes: `assets/avatar-pill.webp`, `assets/pill-craft.webp`, `assets/pill-bilaspur.webp` from Task 1.
- Produces: Complete standalone static HTML page ready for GitHub Pages deployment.

- [ ] **Step 1: Write `index.html`**
  Include:
  - Document head: `lang="en"`, UTF-8, responsive viewport, title `Sushil Patel — Full-Stack Engineer`, meta description, preconnect + Google Fonts stylesheet for `Newsreader` (`ital,opsz,wght@0,6..72,400;1,6..72,400`) and `Inter` (`wght@400;500`).
  - Surface & lighting layers (pure CSS + inline SVG data URI, `pointer-events: none`):
    - Base warm off-white/stone studio backdrop (`linear-gradient(125deg, #f3f2ef 0%, #e6e5e2 48%, #d7d6d3 100%)`).
    - Diagonal window-light sunbeams/soft shadow bands sweeping from upper-left to lower-right (soft blurred linear gradients at ~`-28deg` to `-32deg`).
    - Ultra-subtle SVG `feTurbulence` fine paper grain overlay (`opacity: 0.045`, `mix-blend-mode: multiply`).
  - Centered `<main class="hero">` occupying `min-height: 100svh`, flex column centered with balanced vertical padding.
  - Semantic `<h1>` with three explicit `.hero-line` spans:
    - Line 1: `I'm` `<em class="muted-italic">Sushil</em>` `<span class="pill-tail"><span class="pill pill--avatar"><img src="assets/avatar-pill.webp" width="600" height="405" alt="Portrait of Sushil Patel" /></span><span class="punct">,</span></span>`
    - Line 2: `a Full-Stack` `<span class="pill pill--craft"><img src="assets/pill-craft.webp" width="600" height="405" alt="" aria-hidden="true" /></span>` `<em class="muted-italic">Engineer</em>`
    - Line 3: `based in Bilaspur` `<span class="pill pill--bilaspur"><img src="assets/pill-bilaspur.webp" width="600" height="405" alt="" aria-hidden="true" /></span>`
    - `.pill-tail` uses `white-space: nowrap` so the comma never orphans onto a new line.
    - Note on `alt` attributes: avatar image gets descriptive alt text; purely decorative companion pills use `alt=""` and `aria-hidden="true"` so screen readers read a clean natural sentence (`I'm Sushil, a Full-Stack Engineer based in Bilaspur`).
  - Typography:
    - `h1`: `"Newsreader", Georgia, "Times New Roman", serif`, `font-weight: 400`, `font-size: clamp(2.35rem, 6.2vw, 5.25rem)`, `line-height: 1.12`, `letter-spacing: -0.03em`, color `#111110`.
    - `.muted-italic`: `font-style: italic`, color `#767672`, slight optical padding so italic overhang never collides with neighbors.
  - Inline pill styling:
    - `display: inline-block; vertical-align: middle; transform: translateY(-0.06em);`
    - `width: clamp(3.3rem, 8.6vw, 7.15rem); aspect-ratio: 600 / 405;` (`~1.48:1`)
    - `border-radius: 999px; overflow: hidden;`
    - Outer dark bezel (`border: clamp(2px, 0.28vw, 3px) solid #131312;`), soft layered directional drop shadow angled down-right (`0 10px 22px rgba(17, 17, 16, 0.18), 4px 18px 34px rgba(17, 17, 16, 0.10)`), subtle inset rim highlight via `::after` pseudo-element.
    - Subtle `object-fit: cover` inside.
  - Tagline `<p class="tagline">`:
    - Exact two lines separated by `<br class="tagline-break" />`:
      `A little obsessive about getting things right.` / `I'd rather take the time to get something right than rush through it just to get it done.`
    - `"Inter", system-ui, -apple-system, sans-serif`, `font-size: clamp(0.84rem, 1.05vw, 0.96rem)`, `line-height: 1.55`, color `#676763`, `max-width: 58ch`, centered with balanced spacing (`margin-top: clamp(1.35rem, 2.5vw, 2.15rem)`).
  - CTA `<a class="cta">`:
    - Exact href `https://drive.google.com/file/d/19K8J_pLNz4qTX0U4OFgJPKqgiG50Hxhm/view?usp=sharing`, `target="_blank"`, `rel="noopener noreferrer"`.
    - Text `View Resume` + `<span class="cta-arrow" aria-hidden="true">↗</span>`.
    - Near-black pill (`#111110`, text `#f6f6f3`), soft shadow, comfortable hit target (`padding: 0.85rem 1.55rem`, `font-size: 0.9rem`, `font-weight: 500`), crisp `:focus-visible` outline (`2px solid #111110; outline-offset: 4px;`).
  - Subtle entrance animation (`heroRise` fade + slight upward translate) and `@media (hover: hover)` gentle pill/CTA lift & arrow nudge.
  - `@media (prefers-reduced-motion: reduce)` turns off all animations and transitions cleanly.
  - Mobile refinement (`@media (max-width: 540px)`): slightly tighter side padding, keep `.hero-line` readable without overflow or orphaned punctuation, hide forced `.tagline-break` so narrow screens wrap the tagline naturally.

- [ ] **Step 2: Run static HTML/link integrity check**
  Run:
  ```bash
  python3 -c "
  from pathlib import Path
  import re
  html = Path('index.html').read_text()
  for snippet in [
      'Sushil',
      'a Full-Stack',
      'Engineer',
      'based in Bilaspur',
      'A little obsessive about getting things right.',
      \"I'd rather take the time to get something right than rush through it just to get it done.\",
      'View Resume',
      'https://drive.google.com/file/d/19K8J_pLNz4qTX0U4OFgJPKqgiG50Hxhm/view?usp=sharing',
      'rel=\"noopener noreferrer\"',
      'prefers-reduced-motion',
      'assets/avatar-pill.webp',
      'assets/pill-craft.webp',
      'assets/pill-bilaspur.webp',
  ]:
      assert snippet in html, f'Missing: {snippet}'
  # No raw avatar.png shipped in HTML
  assert 'assets/avatar.png' not in html, 'Should use optimized WebP, not raw avatar.png'
  print('ALL STATIC CHECKS PASSED')
  "
  ```
  Expected: `ALL STATIC CHECKS PASSED`.

---

### Task 3: Visual & functional verification in real browser

**Files:**
- Read-only verification against `index.html` and `assets/*.webp`.

- [ ] **Step 1: Serve repo locally on a temporary port**
  Start `python3 -m http.server 4173 --bind 127.0.0.1` as a background daemon command (`IsDaemon: true`).

- [ ] **Step 2: Inspect desktop (`1440×900`) and mobile (`390×844`) via `browser` subagent**
  Delegate verification of `http://127.0.0.1:4173/` checking:
  - Zero console errors and zero failed local asset requests (`200` for all 3 WebP images).
  - Exact 3-line editorial lockup on desktop, visual fidelity to the reference (upright vs muted italic contrast, crisp bordered oval pills with soft directional shadows, diagonal window-light shadows + subtle grain background, centered 2-line tagline, black pill CTA).
  - Avatar face, hair, and smile framed cleanly inside the pill capsule.
  - Mobile (`390×844`): no horizontal overflow (`scrollWidth <= innerWidth`), no orphan comma, comfortable vertical balance and tap target.
  - Keyboard Tab focus ring visible on `View Resume ↗` CTA; href matches Google Drive link with `target="_blank"`.
  - Capture desktop and mobile screenshots and report any visual polish issues.

- [ ] **Step 3: Polish any visual issues flagged in Step 2 (if any)**
  Adjust typography scale, italic shade, pill alignment, or shadow softness if needed, then re-verify in browser.

- [ ] **Step 4: Stop the temporary HTTP server cleanly**
  Kill the background `http.server` task and verify `git status` shows only the intended new files (`docs/superpowers/...`, `assets/*.webp`, `index.html`) alongside the pre-existing untouched unstaged deletions.

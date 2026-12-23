# Quiet Manuals — Design System

> A two-colour, manual-style design system for a new app. Built from the "Quiet Manuals" field guide
> (little-known brand guidelines found on issuu) and the **Nordhordland Two-Colour** palette.
>
> **For agents:** read this whole file before writing any UI. Section 14 (Tokens) is the source of truth —
> copy it verbatim. If something isn't covered here, choose the quieter option.

Palette preview: https://www.realtimecolors.com/?colors=0e1c26-f1f4f6-1b4965-8fb3c9-d9643a
Field guide (rule numbers referenced below as `R##`): `~/webdev/brand-guidelines/index.html`

---

## 0. The ten non-negotiables

1. **Two colours carry everything** — fjord blue `#1B4965` and signal orange `#D9643A`. Everything else is a tint, ink or paper. (R20)
2. **Orange has a budget** — ≤ 20% of any screen, and in UI ≤ 1 orange call-to-action per view. (R18)
3. **Text is neutral, so colour means something** — colour = action, state or data, never decoration. (R22)
4. **One family, two weights** — Schibsted Grotesk 400 and 700. Hierarchy comes from size, not weight variety. (R24)
5. **Mono is for labels and data only** — IBM Plex Mono 500, uppercase micro labels, tables, code.
6. **8px grid, 12 columns** — every size, gap and line height is a multiple of 4, almost always of 8. (R01)
7. **Square corners, hairlines, no shadows** — elevation comes from borders and surfaces.
8. **Spacing is measured from inside** — logo clear space in x-heights, icon gaps in icon frames. (R08, R28)
9. **Patterns have one invariant** — the 60° hatch angle never changes; length, density and tint can. (R32)
10. **Calm voice** — Clear. Calm. Exact. No exclamation marks, no hype.

---

## 1. Principles

| Principle | Means in practice | From |
|---|---|---|
| **Budget, don't decorate** | Layouts are written as bands with fixed shares; accent use is measured. | R02, R18 |
| **Units live inside the system** | Clear space = x-height; icon gap = icon frame; tints step in 20%. | R08, R19, R28 |
| **One invariant per element** | Each graphic device has exactly one thing that never changes. | R32, R35 |
| **Quiet chrome, loud content** | UI furniture is ink and paper; content (data, images, user work) carries the colour. | R16, R21 |
| **Swap, don't shrink** | Below a minimum size, switch to a variant designed for small. | R12 |

---

## 2. Colour

### 2.1 Core palette (light — default)

| Role | Token | Hex | Use for | Never |
|---|---|---|---|---|
| Text | `--ink` | `#0E1C26` | Body text, headings, icons, hairline base | — |
| Background | `--paper` | `#F1F4F6` | Page background | Large text-free blocks of pure white beside it |
| Primary | `--primary` | `#1B4965` | Primary buttons, links, active nav, selected states, key data series | Body text over long passages |
| Secondary | `--secondary` | `#8FB3C9` | Fills, chart areas, progress tracks, hatch patterns, illustration | **Any text on paper** (2.0:1) |
| Accent | `--accent` | `#D9643A` | The one CTA, focus ring, live/alert indicators, highlight marks | Body text; more than 20% of the screen |

### 2.2 Supporting values (derived — not new colours)

| Token | Hex | Derivation | Use |
|---|---|---|---|
| `--ink-2` | `#52616C` | ink-grey | Secondary text, captions, metadata (5.8:1 on paper) |
| `--hair` | `#D1D6D9` | ink 14% on paper | 1px borders, dividers, table rules |
| `--surface` | `#F9FBFB` | white 60% on paper | Cards, inputs, popovers |
| `--wash` | `#E4EAED` | primary 6% on paper | Hover rows, subtle selected background |
| `--accent-ink` | `#A34B2C` | accent 75% + black | Orange **text** (links in alerts, error text) — 5.3:1 on paper |
| `--on-primary` | `#F1F4F6` | paper | Text on primary (8.7:1) |
| `--on-accent` | `#0E1C26` | ink | Text on accent (4.8:1) — **never white on orange** (3.6:1) |

### 2.3 Tint ladders (20% steps, R19)

| Step | Primary | Accent |
|---|---|---|
| 100 | `#1B4965` | `#D9643A` |
| 80 | `#496D84` | `#E18361` |
| 60 | `#7692A3` | `#E8A289` |
| 40 | `#A4B6C1` | `#F0C1B0` |
| 20 | `#D1DBE0` | `#F7E0D8` |
| 10 | `#E8EDF0` | `#FBF0EB` |

- Background graphics (patterns, supergraphics behind text) use the **40% tint** only.
- Don't invent in-between tints. If 40 is too strong, use 20.

### 2.4 Dark mode

| Role | Token | Hex | Contrast on bg |
|---|---|---|---|
| Text | `--ink` | `#F1F4F6` | 15.7:1 |
| Background | `--paper` | `#0E1C26` | — |
| Primary | `--primary` | `#8FB3C9` | 7.8:1 (roles of primary/secondary swap) |
| Secondary | `--secondary` | `#1B4965` | fills only |
| Accent | `--accent` | `#E8784F` | 6.0:1 (accent lifted for dark) |
| Text 2 | `--ink-2` | `#A8AFB3` | 7.8:1 |
| Hair | `--hair` | `#323F47` | — |
| Surface | `--surface` | `#1A2731` | — |
| On primary / on accent | `--on-primary`, `--on-accent` | `#0E1C26` | 7.8:1 / 6.0:1 |

### 2.5 Allowed text/background pairs (WCAG)

| Foreground → Background | Ratio | Allowed for |
|---|---|---|
| ink on paper | 15.7 | everything |
| primary on paper | 8.7 | everything |
| ink-2 on paper | 5.8 | everything |
| accent-ink on paper | 5.3 | everything |
| ink on accent | 4.8 | button labels, badges (AA normal text) |
| paper on primary | 8.7 | everything |
| ink on secondary | 7.8 | everything |
| primary on secondary | 4.3 | large text / icons only (≥ 18.66px bold or 24px) |
| accent on paper | 3.3 | non-text only: focus ring, dots, rules, icons ≥ 24px |
| secondary on paper | 2.0 | **decoration only** |
| paper on accent | 3.6 | **forbidden** |

### 2.6 States & semantics (still two colours)

Status is always **icon + label + colour**, never colour alone.

| State | Colour | Icon |
|---|---|---|
| Info / selected / success | primary | `info` / `check` |
| Warning / error / destructive | accent (fill) + accent-ink (text) | `alert-triangle` / `x-circle` |
| Disabled | ink at 40% opacity | — |
| Live / realtime | 8px accent dot, pulsing (see Motion) | — |

### 2.7 Data visualisation

Series order: `primary` → `secondary` → `primary-60` → `primary-20`, **accent reserved for the one series or point that matters** (the highlight, the anomaly, "you"). Gridlines = `hair`. Axis labels = mono micro, `ink-2`.

---

## 3. Typography

### 3.1 Families

| Role | Family | Weights | Why |
|---|---|---|---|
| Everything | **Schibsted Grotesk** (Google Fonts, Norwegian, variable) | **400, 700 only** | A Nordic news grotesk — fits the Nordhordland origin; sturdy at small sizes, characterful when huge. |
| Labels, data, code | **IBM Plex Mono** | **500 only** | Engineering-manual voice for micro labels, numbers and metadata. |

Fallbacks: `"Schibsted Grotesk", "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif` ·
`"IBM Plex Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace`.

### 3.2 Scale (size / line-height, all on the 4px grid)

| Token | Size / LH | Weight | Tracking | Use |
|---|---|---|---|---|
| `micro` | 11 / 16 | Mono 500, UPPERCASE | +0.08em | Labels, kickers, badges, table heads, metadata |
| `small` | 14 / 20 | 400 | 0 | Captions, helper text, dense UI |
| `body` | 16 / 24 | 400 | 0 | Default text |
| `lead` | 20 / 28 | 400 | -0.01em | Intros, card summaries |
| `h3` | 24 / 32 | 700 | -0.015em | Card and section sub-titles |
| `h2` | 32 / 40 | 700 | -0.02em | Section titles |
| `h1` | 48 / 52 | 700 | -0.03em | Page titles |
| `display` | clamp(56px, 10vw, 128px) / 0.92 | 700 | -0.045em | One per page max: hero, cover, empty states |
| `numeral` | 40 / 40 | 700 | -0.04em | Big section/rule numbers, KPIs |

### 3.3 Rules

- **Two weights only.** No 500/600 in the sans. Emphasis in running text = 700, never italic-plus-colour.
- **Hierarchy by size contrast** (R24): pair a `micro` kicker directly above an `h1`/`display` — tiny-mono over huge-bold is the signature move (R07).
- UPPERCASE is for `micro` only.
- Measure 60–72ch for body copy.
- `font-variant-numeric: tabular-nums` in tables, timers, prices.
- Numbers in headings use the `numeral` style in `primary` or `accent` (accent counts toward the 20% budget).

---

## 4. Space, grid & layout

### 4.1 Spacing scale (8px base, 4px half-step)

`4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128` (px)
Tailwind v4 default `--spacing: 0.25rem` → use **even steps only**: `1, 2, 3, 4, 6, 8, 12, 16, 24, 32`.

### 4.2 Grid

| Breakpoint | Columns | Gutter | Margin | Max width |
|---|---|---|---|---|
| < 640px | 4 | 16 | 20 | — |
| 640–1024px | 8 | 24 | 32 | — |
| ≥ 1024px | 12 | 24 | 48 | 1280px |

Default content split on desktop: **label 2 / body 5 / aside 5** (the "rule card" layout), or 3 / 9 for settings and forms.

### 4.3 Band budget for heroes & covers (R02)

Full-height intro sections are written as fixed bands (CSS `grid-template-rows`):

```
kicker / nav   4fr
hero content  26fr   ← image or display type
gap            2fr
info band      8fr   ← summary, CTA, meta
sign-off       2fr   ← micro footer line
```

Rotate the grid, not the content (R05): portrait screens use rows as above; landscape panels use the same fractions as columns.

### 4.4 Section heads

Every major section opens with: `numeral` in accent (`01`, `02`…) · `h2` · one-line `small` blurb in `ink-2`, right-aligned on desktop · then a **2px ink rule**. Between items inside a section: 1px `hair`.

---

## 5. Shape, lines & elevation

| Token | Value | Use |
|---|---|---|
| `--radius-0` | 0 | Default for everything: cards, buttons, inputs, images |
| `--radius-1` | 2px | Only for very small interactive bits (checkbox, tag) |
| `--radius-full` | 999px | Dots, avatars, status indicators only |
| `--rule-hair` | 1px `hair` | Dividers, card borders, table rows |
| `--rule-strong` | 2px `ink` | Section heads, active tab underline |
| Shadows | **none** | Popovers/menus use `surface` + 1px `ink` border instead |
| Focus | 2px `accent` outline, 2px offset | All interactive elements, keyboard only (`:focus-visible`) |

---

## 6. Wordmark & clear space

The new app's name is set as a **wordmark in Schibsted Grotesk 700, lowercase, tracking -0.03em**, in `ink` (or `paper` on primary).

- **Clear space:** `2X` on all sides, where **X = the wordmark's x-height** (R08). Tight placements: `1.5X`. Hero lock-ups: `4X`.
- **Minimum width:** 96px. Below that, **swap** to the square monogram — the first letter, 700, `paper` on `primary` square (R12).
- **Colour states:** ink on paper · paper on primary · ink on secondary. Never on accent, never outlined, never with effects (R48).
- **Over images:** ink on light areas, paper on dark areas — pick per image, never add a box behind it (R14).

---

## 7. Iconography

- Base set: **Lucide** (a clean public line set, per R29's "start from a standard"), stroke **1.5px**, square caps/joins where available, `currentColor`.
- **√2 size ladder (R27):** `16px` (frame / inline) → `23px` (recommended standalone, 16 × √2) → `32px` (maximum). No other sizes.
- **Gap = frame (R28):** a row of 16px icons has 16px gaps.
- Icons are `ink` or `ink-2`; `primary` when active; `accent` only for live/alert.
- Every icon-only button has an `aria-label` and a tooltip.

---

## 8. Pattern & graphic devices

### 8.1 The hatch (one invariant: 60°)

```css
.hatch {
  --hatch-angle: 60deg;            /* NEVER changes */
  --hatch-color: var(--primary-40);
  background: repeating-linear-gradient(
    var(--hatch-angle), var(--hatch-color) 0 1px, transparent 1px 8px);
}
```
Density (gap 6–16px), line weight (1–3px) and tint (20/40) may vary. Use on empty states, placeholders, loading skeletons, chart "no data" areas, and cover backgrounds.

### 8.2 Supergraphic

The monogram, scaled to 130% of its container and cropped. Fixed anchors per format (R31): page hero → top-right · empty state → bottom-left · auth screens → centre-left. Always `secondary` or `primary-20`, never accent.

### 8.3 Data as identity (optional, R38)

If the app has one meaningful live number (activity, temperature, progress), it may drive the hatch density or the monogram fill — one variable, documented in code next to the token.

---

## 9. Imagery

- **Angle:** straight-on or 90° overhead; full-bleed; negative space top-left for type (R41).
- **Grade:** cool and slightly desaturated; whites toward `paper`, shadows toward `ink`.
- **Duotone option:** `ink` → `secondary` map for user-uploaded or stock images that clash.
- **Named references (R42):** Nordic public signage, Swiss/Norwegian tourism brochures of the 1960s–80s, technical manuals, coastline aerials. No stock smiles, no 3-D blobs, no gradients-as-images.
- Illustrations: flat, built from primary/secondary + hatch, 1.5px ink line.

---

## 10. Motion

| Token | Value | Use |
|---|---|---|
| `--dur-1` | 120ms | Hover, press, colour changes |
| `--dur-2` | 200ms | Menus, popovers, tabs |
| `--dur-3` | 320ms | Page sections, drawers |
| `--ease` | `cubic-bezier(.2, 0, 0, 1)` | Everything |

- Move ≤ 8px; fade + translate only. No bounce, no scale-ups over 1.02, no parallax.
- Live dot: opacity 1 → 0.35, 1.6s, infinite.
- `prefers-reduced-motion: reduce` → all durations 0, live dot static.

---

## 11. Components

| Component | Spec |
|---|---|
| **Button — primary** | bg `primary`, text `on-primary`, body/700 at 14px, height 40px, padding 0 16px, radius 0. Hover: `primary` 80 shade (`#163A51`). |
| **Button — accent CTA** | bg `accent`, text `on-accent` (ink!). **Max one per view.** Hover: underline the label, no colour change (a darker orange would need white text, which fails contrast). |
| **Button — secondary** | transparent, 1px `ink` border, ink text. Hover: `wash` bg. |
| **Button — ghost / text** | ink text, underline on hover (1px, 3px offset). |
| **Link** | `primary`, underline 1px, offset 3px. Hover → `accent-ink`. Visited = same. |
| **Input** | bg `surface`, 1px `hair` border, height 40px, radius 0, `micro` label above, `small` helper below in `ink-2`. Focus: border `ink` + accent focus ring. Error: border `accent`, message `accent-ink` with icon. |
| **Card** | bg `surface`, 1px `hair`, padding 24px, no shadow, no radius. Header: `micro` kicker + `h3`. Clickable cards: whole-card hover `wash`, title underline. |
| **Badge / tag** | `micro` mono, 18px tall, padding 0 8px, 1px ink border. Variants: solid (ink bg, paper text) · outline · dashed (pending/unverified) · dot-prefixed (live = accent dot, idle = ink-2 dot). |
| **Table** | Head: `micro` mono, `ink-2`, 2px ink rule under. Rows: 48px, 1px `hair` between, hover `wash`, tabular nums, numbers right-aligned. |
| **Nav (top)** | 56px, paper bg (92% + blur when sticky), 1px `hair` bottom. Active item: 2px `accent` underline. Wordmark left, actions right. |
| **Tabs / filter chips** | Text-only, `small` 700; active = 2px accent underline; count as `micro` superscript in `ink-2`. |
| **Section head** | See §4.4. |
| **Callout** | Left 2px rule (`primary` info / `accent` warning), `wash` or `accent-10` bg, icon + `small` text. |
| **Code block** | bg `primary-10` (`#E8EDF0`), 1px `hair`, mono 12/18, header bar with `micro` filename + "Copy" text button. |
| **Empty state** | Hatch background, `display` or `h2` statement, one-line `ink-2` explanation, one secondary button. |
| **Toast** | `ink` bg, `paper` text, bottom-left, 4s, no close icon unless it contains an action. |
| **Modal** | `surface`, 1px ink border, max 560px, scrim `ink` at 40%. |
| **Loading** | Skeletons = hatch at `primary-20`; spinners avoided; progress bars 2px, `secondary` track + `primary` fill. |

---

## 12. Voice & tone

**Voice (fixed): Clear. Calm. Exact.** (R43)

| Context | Tone shift (R44) | Example |
|---|---|---|
| Onboarding | + warm | "Start with one project. You can add more later." |
| Buttons | + direct | "Save draft" not "Click here to save your draft" |
| Errors | + exact, no blame | "That email is already registered. Sign in instead?" |
| Empty states | + inviting | "Nothing here yet. Create the first entry." |
| Success | + brief | "Saved." |

- People should leave feeling **oriented · unhurried · certain** (R45 feeling ladder) — test copy against those three words.
- Sentence case everywhere except `micro` labels. No exclamation marks. No "Oops". Numbers as digits.
- Labels are nouns ("Projects"), actions are verbs ("Create project").

---

## 13. Accessibility

- All text pairs must come from §2.5. Run a contrast check if you create any new pair.
- Never convey state by colour alone (§2.6).
- Hit targets ≥ 40×40px (44 on touch-first screens).
- `:focus-visible` ring is mandatory; never `outline: none` without replacement.
- Respect `prefers-reduced-motion` and `prefers-color-scheme`.
- Minimum body size 16px; `micro` (11px) is for labels only, never sentences.

---

## 14. Tokens (source of truth)

### 14.1 Fonts (Next.js `app/layout.tsx`)

```tsx
import { Schibsted_Grotesk, IBM_Plex_Mono } from 'next/font/google';

const sans = Schibsted_Grotesk({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-qm-sans',
});

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['500'],
  variable: '--font-qm-mono',
});

// <html lang="en" className={`${sans.variable} ${mono.variable}`}>
```

Without Next.js: `https://fonts.google.com/specimen/Schibsted+Grotesk` (400, 700) and `https://fonts.google.com/specimen/IBM+Plex+Mono` (500).

### 14.2 CSS variables + Tailwind v4 (`app/globals.css`)

```css
@import 'tailwindcss';

:root {
  /* core — two colours + ink/paper */
  --ink: #0e1c26;
  --paper: #f1f4f6;
  --primary: #1b4965;
  --secondary: #8fb3c9;
  --accent: #d9643a;

  /* derived */
  --ink-2: #52616c;
  --hair: #d1d6d9;
  --surface: #f9fbfb;
  --wash: #e4eaed;
  --accent-ink: #a34b2c;
  --on-primary: #f1f4f6;
  --on-accent: #0e1c26;
  --primary-hover: #163a51;

  /* tint ladders (20% steps) */
  --primary-80: #496d84;
  --primary-60: #7692a3;
  --primary-40: #a4b6c1;
  --primary-20: #d1dbe0;
  --primary-10: #e8edf0;
  --accent-80: #e18361;
  --accent-60: #e8a289;
  --accent-40: #f0c1b0;
  --accent-20: #f7e0d8;
  --accent-10: #fbf0eb;

  /* system */
  --hatch-angle: 60deg;
  --accent-budget: 20%;
  --dur-1: 120ms;
  --dur-2: 200ms;
  --dur-3: 320ms;
  --ease: cubic-bezier(0.2, 0, 0, 1);
  --icon: 16px;
  --icon-rec: 23px; /* 16 × √2 */
  --icon-max: 32px;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    --ink: #f1f4f6;
    --paper: #0e1c26;
    --primary: #8fb3c9;
    --secondary: #1b4965;
    --accent: #e8784f;
    --ink-2: #a8afb3;
    --hair: #323f47;
    --surface: #1a2731;
    --wash: #1a2731;
    --accent-ink: #e8784f;
    --on-primary: #0e1c26;
    --on-accent: #0e1c26;
    --primary-hover: #a4c2d4;
  }
}
[data-theme='dark'] {
  /* same values as the media query above — keep in sync */
}

@theme inline {
  --color-ink: var(--ink);
  --color-ink-2: var(--ink-2);
  --color-paper: var(--paper);
  --color-surface: var(--surface);
  --color-wash: var(--wash);
  --color-hair: var(--hair);
  --color-primary: var(--primary);
  --color-primary-hover: var(--primary-hover);
  --color-secondary: var(--secondary);
  --color-accent: var(--accent);
  --color-accent-ink: var(--accent-ink);
  --color-on-primary: var(--on-primary);
  --color-on-accent: var(--on-accent);
  --color-primary-80: var(--primary-80);
  --color-primary-60: var(--primary-60);
  --color-primary-40: var(--primary-40);
  --color-primary-20: var(--primary-20);
  --color-primary-10: var(--primary-10);
  --color-accent-20: var(--accent-20);
  --color-accent-10: var(--accent-10);

  --font-sans: var(--font-qm-sans), 'Helvetica Neue', Helvetica, Arial, system-ui, sans-serif;
  --font-mono: var(--font-qm-mono), ui-monospace, 'SF Mono', Menlo, Consolas, monospace;

  --text-micro: 11px;
  --text-micro--line-height: 16px;
  --text-micro--letter-spacing: 0.08em;
  --text-small: 14px;
  --text-small--line-height: 20px;
  --text-body: 16px;
  --text-body--line-height: 24px;
  --text-lead: 20px;
  --text-lead--line-height: 28px;
  --text-h3: 24px;
  --text-h3--line-height: 32px;
  --text-h2: 32px;
  --text-h2--line-height: 40px;
  --text-h1: 48px;
  --text-h1--line-height: 52px;
  --text-display: clamp(56px, 10vw, 128px);
  --text-display--line-height: 0.92;

  --radius-none: 0;
  --radius-xs: 2px;

  --ease-qm: var(--ease);
}

html {
  background: var(--paper);
  color: var(--ink);
}
body {
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 24px;
  -webkit-font-smoothing: antialiased;
}
:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.micro {
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.hatch {
  background: repeating-linear-gradient(
    var(--hatch-angle),
    var(--primary-40) 0 1px,
    transparent 1px 8px
  );
}
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0s !important;
    transition-duration: 0s !important;
  }
}
```

### 14.3 Tailwind usage cheatsheet

| Need | Classes |
|---|---|
| Page | `bg-paper text-ink font-sans` |
| Primary button | `bg-primary text-on-primary hover:bg-primary-hover h-10 px-4 text-small font-bold` |
| Accent CTA (1 per view) | `bg-accent text-on-accent h-10 px-4 text-small font-bold hover:underline` |
| Card | `bg-surface border border-hair p-6` |
| Kicker | `micro text-ink-2` |
| Section rule | `border-b-2 border-ink pb-2` |
| Secondary text | `text-ink-2 text-small` |

---

## 15. Do / Don't

| Do | Don't |
|---|---|
| Use tints of the two colours for variety | Add a third hue (green, purple, yellow) |
| Put ink text on orange | Put white text on orange |
| Use secondary blue for fills and charts | Use secondary blue for text |
| One orange CTA per view | Orange headers, orange backgrounds, orange everywhere |
| Square corners, 1px hairlines | Rounded-2xl cards, drop shadows, glassmorphism |
| Size contrast (micro over display) | Five font weights, italics for hierarchy |
| Swap to the monogram when small | Shrink the wordmark below 96px |
| Hatch at 60° for empty/loading | Spinners, random gradients, blobs |

---

## 16. Pre-ship checklist (for agents)

- [ ] Only tokens from §14 used; no raw hex in components.
- [ ] Accent covers ≤ 20% of each screen; ≤ 1 accent CTA per view.
- [ ] Every text/background pair is in §2.5.
- [ ] Only Schibsted Grotesk 400/700 and IBM Plex Mono 500 are loaded.
- [ ] All spacing/sizes are multiples of 4 (prefer 8).
- [ ] No border-radius > 2px except dots/avatars; no box-shadows.
- [ ] Icons only at 16 / 23 / 32px, stroke 1.5.
- [ ] Focus ring visible on every interactive element; reduced-motion respected.
- [ ] Dark mode checked.
- [ ] Copy passes "Clear. Calm. Exact." — no exclamation marks.

---

## 17. Lineage

| This system | Field-guide rule | Source |
|---|---|---|
| Two-colour profile | R20 | Nordhordland — Stolt Medspelar profilhandbok (UNESCO biosphere region, NO) |
| Accent budget 20% | R18 | Outreach International brand book |
| Neutral text, colour = signal | R22 | GlobeAir guidelines (Sushi Design Studio) |
| One family, two weights, size contrast | R24 | Ferienregion Engadin CD manual (SÜSSKIND SGD) |
| Kicker over huge headline | R07 | Steiermark CD-Manual 2024 |
| Band budget layout | R02 | Ferienregion Engadin CD manual |
| Rotate the grid | R05 | Colorado Mesa University guidelines |
| Clear space in x-heights | R08 | Speakeasy brandbook |
| Swap below minimum | R12 | Bayeux 3 Musées charte graphique |
| Tint ladder 20% / 40% backgrounds | R19 | Forest Park brand guidelines |
| √2 icon ladder, gap = frame | R27, R28 | GlobeAir guidelines |
| Fixed-angle pattern | R32 | Chikinkira identity manual |
| Supergraphic anchors | R31 | Savoy Homann graphic standards (student) |
| Voice/tone split, feeling ladder | R43–R45 | Outreach · Forest Park · Gateway Canyons |

Hex values for the Nordhordland palette are a reconstruction of its *two-colour logic*, not the region's official colours.

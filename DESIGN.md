# Design System: Mind Care Coaching & Research Platform
**Project ID:** mind-care-morphic

## 1. Visual Theme & Atmosphere
Mind Care adopts a **Premium Natural Brutalism** design aesthetic. Rather than using standard floaty layouts and rounded, bubble-like card grids (bento grids), the interface is anchored around crisp geometric boundaries, sharp contrast lines, and dark-mode depth. 
The atmosphere is designed to feel highly professional, reassuring, and secure. It avoids bright, distracting color palettes, opting instead for a unified dark background with vivid emerald and deep red accents to guide focus. 

- **Density:** High information density, organized structured layouts, clean grid alignments, and absolute clarity.
- **Mood:** Supportive, grounding, and empowering—combining life-coaching warmth with high-fidelity tool interfaces.

---

## 2. Color Palette & Roles

Identify the key colors in the system. For each color, the functional role is defined:

| Color Name | Hex Code / Tailwind Class | Functional Role |
| :--- | :--- | :--- |
| **Deep Canvas Black** | `#0a0a0a` / `bg-neutral-950` | The primary background color. Provides maximum contrast and reduces eye strain. |
| **Emerald Accent** | `#10b981` / `text-emerald-500` / `bg-emerald-500` | Primary visual indicator. Used for active options, call-to-actions (CTAs), checkmarks, and focus states. |
| **Alert & Safety Red** | `#ef4444` / `text-red-500` / `fill-red-500/20` | Reserved for clinical safety indicators, emergency resources, and critical focal items (like the pulsing heart in onboarding). |
| **Muted Slate Gray** | `#a3a3a3` / `text-neutral-400` | Secondary copy, descriptions, step indicators, and inactive control text. |
| **Muted Dark Border** | `#171717` / `border-neutral-900` | Subtle, flat divider lines that structure visual components. |
| **Vivid Emerald Border** | `#10b98133` / `border-emerald-500/20` | Accent border used to frame premium container interfaces (e.g. modals, active dialogs). |

---

## 3. Typography Rules
Mind Care utilizes the **Inter** sans-serif font family to deliver a modern, clean, and highly legible cognitive experience:

- **Primary Body Font:** `Inter` (sans-serif). Matches native UI configurations.
- **Header Font Weights:** Bold (`font-bold`) and Semibold (`font-semibold`) used for dialog titles and headings to establish strong content hierarchy.
- **Body & Secondary Text:** Regular (`font-normal`) and Medium (`font-medium`) weights to maximize reading comfort.
- **Letter Spacing:** Standard spacing for body text, with slight compression on large headings for a compact, unified feel.

---

## 4. Component Stylings

### * **Buttons**
- **Shape & Style:** Flat, pill-like or subtly rounded corners (`rounded-lg`), physical border borders rather than heavy visual backgrounds.
- **Primary CTAs:** Background of Emerald-500 (`bg-emerald-500`) with text color of Neutral-950 (`text-neutral-950`) for maximum visual pop. Scaled dynamically on hover/active states (`scale-[1.02]` or `scale-[1.01]`).
- **Secondary & Inactive Buttons:** Dark gray borders (`border-neutral-800`), dark background (`bg-neutral-900/40`), and muted text (`text-neutral-400`). Triggers clear hover transitions (`hover:border-neutral-700 hover:bg-neutral-900/60`).

### * **Cards & Containers**
- **Border Treatment:** Sharp, thin 1px borders (`border border-neutral-900` or accent `border-emerald-500/20`) defining clear bounds.
- **Elevation:** Flat geometry. Avoids standard soft shadows, relying on raw high-contrast border definition and crisp container alignment.

### * **Inputs & Forms**
- **Border Style:** Clean 1px solid stroke (`border-neutral-800`).
- **Focus Behavior:** Active inputs shift border to `border-emerald-500` and utilize a subtle glow effect (`shadow-[0_0_12px_rgba(16,185,129,0.15)]`) to draw user focus.
- **Form Selects:** Minimalist dark selection boxes (`bg-neutral-900`, `border-neutral-800`), styled with standard layout sizing and clear contrast outline.

---

## 5. Layout Principles
- **Whitespace Strategy:** Moderate, structured margins and paddings. Avoids excessively large layout gaps to prevent interface fragmentation.
- **Grid Alignment:** Strict alignment of interactive elements, forms, and dialog options. Uses standard column layouts (e.g., 2-column focus grids, 3-column hobby selectors) to manage cognitive load.
- **Dividers:** Horizontal border rules (`border-b border-neutral-900`) cleanly segment content parts (e.g. separates dialog title from question forms).

# ARUNA FLOW — Design System & Visual Identity Specification

> **Project Status Disclaimer:** Independent innovation prototype proposed for evaluation by the relevant authorities. Not an official government service.

**Document Type:** Design System & Accessibility Contract  
**Aesthetic Concept:** *Annamalaiyar Stone & Sacred Maroon Public-Sector Telemetry* — disciplined South Indian temple stonework geometry paired with crisp, legible Tamil Nadu public-infrastructure control surfaces.

---

## 1. Visual Direction & Architectural Restraint

- **Core Principle:** Feel like a serious Tamil Nadu public-sector safety engineering platform inspired by the carved granite *prakarams* and *Rajagopuram* proportions of Arunachaleswarar Temple—never like a decorative festival poster, commercial ticketing site, or generic neon SaaS template.
- **Architectural Signature:**
  - Subtle tiered **Gopuram silhouette divider** and **prakaram concentric zone indicator** rendered in crisp, restrained vector SVG (`1px–1.5px` strokes, no cluttered ornamentation).
  - High-contrast **stone-and-ivory canvas** for readability under bright temple daylight or dimly lit control rooms.
  - **Simulated / Demo Watermarking:** Every operational metric, token, and simulation chart displays a crisp `SIMULATED` or `DEMO` badge with an accessible label.

---

## 2. Design Token System

### 2.1 Color Palette

| Token | Hex | Semantic Role | Contrast Notes |
|---|---|---|---|
| `--color-maroon-900` | `#351317` | Dark Burgundy — hero overlays, primary headers, high-emphasis dark surfaces | White `#FFFFFF` text passes AAA (`13.6:1`) |
| `--color-maroon-700` | `#5A1F25` | Deep Temple Maroon — primary brand action, active nav rail, authoritative seals | White `#FFFFFF` text passes AAA (`10.2:1`) |
| `--color-gold-600` | `#9A7432` | Accessible Antique Gold — borders, text accents on light backgrounds | Use `#9A7432` for text on ivory; `#B38B45` for icons/rules |
| `--color-gold-500` | `#B38B45` | Sacred Antique Gold — fine architectural dividers, focus accents (sparingly) | Accent only; never large flat fills with white text |
| `--color-ivory-50` | `#F7F4ED` | Warm Ivory — primary page canvas (reduces glare vs. pure white) | `#252525` text passes AAA (`12.8:1`) |
| `--color-stone-200` | `#EAE5D9` | Soft Stone — card surfaces, table headers, prakaram tier bands | `#252525` text passes AAA (`11.4:1`) |
| `--color-surface` | `#FFFFFF` | Pure Card Surface — elevated operational panels & forms | Crisp `1px solid #DCD5C7` border |
| `--color-ink-900` | `#252525` | Dark Charcoal — primary body and telemetry figures | Primary readable ink |
| `--color-ink-600` | `#57534E` | Muted Stone Grey — secondary captions (upgraded from `#737373` where needed for >=4.5:1 on `#EAE5D9`) | Passes WCAG AA (`>4.8:1`) |

### 2.2 Operational Status Tokens (Never Color-Only!)
Every status indicator MUST pair **color + icon + explicit text label**:

| State | Foreground | Background Tint | Border | Icon / Label Cue |
|---|---|---|---|---|
| **Normal / Continue / Healthy** | `#166534` | `#DCFCE7` | `#86EFAC` | CheckCircle + `NORMAL` / `CONTINUE` |
| **Slow / Reduce / Caution** | `#92400E` | `#FEF3C7` | `#FCD34D` | AlertTriangle + `SLOW` / `REDUCE` |
| **Stopped / Pause / Critical** | `#991B1B` | `#FEE2E2` | `#FCA5A5` | OctagonAlert + `STOPPED` / `PAUSE` |
| **Ritual Pause / Info** | `#1E40AF` | `#DBEAFE` | `#93C5FD` | Clock / Sparkles + `RITUAL PAUSE` |
| **Sensor Failure / Manual** | `#3F3F46` | `#F4F4F5` | `#A1A1AA` | WifiOff / Wrench + `SENSOR FAILURE` |

---

## 3. Typography & Bilingual Tamil Support

- **Font Pairing:**
  - English & Numerals: `'Inter', system-ui, -apple-system, sans-serif` with `font-variant-numeric: tabular-nums` on all KPI counters, timestamps, and queue tables so live updates never jitter horizontally.
  - Tamil Script: `'Noto Sans Tamil', 'Latha', sans-serif` loaded cleanly alongside Inter for `/devotee` and bilingual headings/announcements.
- **Type Scale:**
  - Display Hero: `2.5rem`–`3.25rem` (`40px`–`52px`), weight `700`, tight tracking `-0.02em`.
  - Page H1: `1.875rem`–`2.25rem` (`30px`–`36px`), weight `700`.
  - Section H2: `1.375rem`–`1.5rem` (`22px`–`24px`), weight `600`.
  - Card Title H3: `1.0625rem` (`17px`), weight `600`.
  - Body: `1rem` (`16px`), line-height `1.6` (devotee portal defaults to `1.0625rem` / `17px` for elderly legibility).
  - Telemetry KPI Value: `1.75rem`–`2.25rem`, `tabular-nums`, weight `700`.

---

## 4. Layout, Spacing & Component Discipline

- **Spacing Rhythm:** `4px` base unit (`4, 8, 12, 16, 24, 32, 48, 64`).
- **Radii:** Architectural restraint — `4px` (`rounded`) for badges/inputs, `6px`–`8px` (`rounded-md`/`rounded-lg`) for cards and buttons. No oversized pill bubbles or heavy drop-shadows.
- **Elevation:** Flat `1px` stone borders (`#DCD5C7`) plus subtle `0 1px 2px rgba(53, 19, 23, 0.06)` on interactive panels.
- **No Generic Slop:** Zero glassmorphism, zero rainbow gradients, zero decorative bouncing icons.

---

## 5. Accessibility & GIGW 3.0 Compliance Rules

1. **Keyboard Navigation:** Full Tab/Shift+Tab flow, `Escape` closes modals/drawers, arrow keys in tablists, "Skip to main content" link on every shell.
2. **Visible Focus Rings:** `2px solid #5A1F25` with `2px` `#F7F4ED` offset on light surfaces; `2px solid #FDE68A` on dark maroon surfaces (`:focus-visible`).
3. **Touch Targets:** Minimum `44x44px` on `/admin` & `/simulation`, and minimum `48x48px` (`min-h-12`) on `/devotee` mobile buttons and toggles.
4. **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` across all transitions and live pulse indicators.
5. **Print Stylesheet (`@media print`):** Dedicated clean print formatting for `/proposal` (hides top/side navigation, expands sections, preserves tables and disclaimers, formats page breaks cleanly for government PDF export).

---

## 6. Genuine Imagery & Non-Fabrication Policy

- Architectural graphics on `/` use **original clean vector illustrations** inspired by Arunachaleswarar Temple's tiered *Rajagopuram* and concentric *prakaram* geometry—never mislabeled photos of other temples and never fabricated Tamil Nadu Government emblems or HR&CE seals.

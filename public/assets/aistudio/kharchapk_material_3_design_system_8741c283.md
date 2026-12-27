---
name: "KharchaPK — Material 3 Design System"
description: "A calm, trustworthy Material Design 3 system tailored for Pakistani household finance, pairing Emerald Green, Crisp White, and Soft Gold with tabular PKR typography and full Urdu RTL support."
---

## Overview

KharchaPK is a personal and joint-family finance companion for middle to upper-middle-class Pakistani households. The visual language follows **Google Material Design 3** with a culturally resonant **Pakistan-inspired palette**: deep **Emerald Green** for trust and growth, **Crisp White** and mint-tinted tonal surfaces for calm financial clarity, **Soft Gold** accents for religious milestones (Zakat, Sadaqah, Eid) and Committee (BC) payouts, and high-contrast **Slate Charcoal** text for effortless legibility. Every layout is engineered to mirror cleanly between **English (LTR)** and **Urdu (RTL)**.

## Colors

The color system is derived from Pakistan Emerald Green (`#046A38`) and Soft Gold (`#C59B27`), following Material Design 3 tonal elevation and WCAG AA contrast pairs.

- **Primary (`#004F28` / `#046A38`):** Primary actions, active navigation states, Remaining Budget progress, and brand identity.
- **Secondary (`#46664D`):** Supporting filter chips, secondary controls, and neutral-green data series.
- **Tertiary / Soft Gold (`#574100` / `#C59B27`):** Zakat & Sadaqah highlights, Committee (BC) turn badges, and Hijri calendar event markers.
- **Surfaces:** Crisp white (`#FFFFFF`) elevated cards resting on subtle mint-tinted neutral surfaces (`#F6FBF3`, `#F1F5ED`) in light mode, and deep forest-slate (`#101510`, `#181D18`) in dark mode.

```yaml
colors:
  accent: "#C59B27"
  success: "#046A38"
  warning: "#B38B14"
  light:
    primary: "#004F28"
    on-primary: "#FFFFFF"
    primary-container: "#046A38"
    on-primary-container: "#90E7A8"
    secondary: "#46664D"
    on-secondary: "#FFFFFF"
    secondary-container: "#C5E9CA"
    on-secondary-container: "#4A6A51"
    tertiary: "#574100"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#745800"
    on-tertiary-container: "#FECF58"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F6FBF3"
    on-background: "#181D18"
    surface: "#F6FBF3"
    surface-dim: "#D7DBD4"
    surface-bright: "#F6FBF3"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F5ED"
    surface-container: "#EBEFE8"
    surface-container-high: "#E5E9E2"
    surface-container-highest: "#DFE4DC"
    on-surface: "#181D18"
    surface-variant: "#DAE5D9"
    on-surface-variant: "#3F4940"
    outline: "#6F7A6F"
    outline-variant: "#BEC9BE"
    inverse-surface: "#2D322D"
    inverse-on-surface: "#EEF2EB"
    inverse-primary: "#83D99B"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#83D99B"
    on-primary: "#00391B"
    primary-container: "#046A38"
    on-primary-container: "#90E7A8"
    secondary: "#ACCFB2"
    on-secondary: "#183622"
    secondary-container: "#315039"
    on-secondary-container: "#9EC1A4"
    tertiary: "#EEC14B"
    on-tertiary: "#3E2E00"
    tertiary-container: "#745800"
    on-tertiary-container: "#FECF58"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101510"
    on-background: "#DFE4DC"
    surface: "#101510"
    surface-dim: "#101510"
    surface-bright: "#353A35"
    surface-container-lowest: "#0B0F0B"
    surface-container-low: "#181D18"
    surface-container: "#1C211C"
    surface-container-high: "#262B27"
    surface-container-highest: "#313631"
    on-surface: "#DFE4DC"
    surface-variant: "#3F4940"
    on-surface-variant: "#BEC9BE"
    outline: "#899489"
    outline-variant: "#3F4940"
    inverse-surface: "#DFE4DC"
    inverse-on-surface: "#2D322D"
    inverse-primary: "#0A6D3A"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

KharchaPK pairs **Red Hat Display** for clear geometric financial figures and headings with **Commissioner** for highly legible body copy and **Reddit Mono** for bank SMS snippets and reference IDs. All PKR amounts and percentages must apply `tabular-nums` so columns and live counters never jitter.

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Display"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Red Hat Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Red Hat Display"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0.1px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.15px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-sm:
    fontFamily: "Reddit Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile screens use a **Fluid 4-column Grid** with `16px` horizontal page margins and `12px`–`16px` vertical card gaps on an `8px` base rhythm (`4px` half-step for tight icon/label pairing). Desktop/tablet views expand to a **12-column Fixed-Max-Width Grid** (`1200px` max). In Urdu (`dir="rtl"`), all horizontal paddings, flex rows, and directional icons mirror automatically while PKR figures remain left-to-right.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

KharchaPK uses **Material Design 3 Tonal Layering** rather than heavy drop shadows or frosted glassmorphism. Primary dashboard cards sit on `surface-container-lowest` (`#FFFFFF`) over a `surface` (`#F6FBF3`) canvas, separated by `1px` `outline-variant` (`#BEC9BE`) hairline borders only when extra grouping clarity is needed. No `backdrop-blur` is used anywhere in the UI.

## Shapes

Friendly, approachable Material Design 3 rounded geometry: `16px`–`24px` for hero cards and bottom sheets, `12px` for inner list tiles and chart containers, and `9999px` pill shapes for filter chips, family-mode toggles, and primary buttons.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, calm, and purposeful. State transitions (chip selection, EN/UR toggle, chart tab switches) complete in `120ms`, while bottom sheets and modal drawers enter with Material 3 emphasized deceleration (`250ms`). Only `transform`, `opacity`, and color are animated.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Warm, clear, and respectful—written like a trusted family financial advisor, never preachy or overly technical.
- **Capitalisation:** Sentence case for all headings, cards, and navigation labels; uppercase reserved only for currency codes (`PKR`) and short bank tags (`HBL`, `UBL`).
- **Domain Terminology:** Use familiar Pakistani household terms alongside English clarity: *Committee (BC)*, *Kiryana*, *Zakat*, *Sadaqah*, *Atta*, *Doodh*.
- **Numbers & Dates:** Format currency as `PKR 4,850` with `tabular-nums`. Always display Hijri and Gregorian dates together in headers and calendar strips (e.g., `13 Rajab 1448 AH · 22 Dec 2026`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`

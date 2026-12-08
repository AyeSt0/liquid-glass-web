<div align="center">

# liquid-glass-web

**Zero-dependency Apple Liquid Glass (iOS 26 / macOS Tahoe) Dual-Zone SVG Optical Refraction Engine for Web, Electron, and WebView2.**

[![CI](https://github.com/AyeSt0/liquid-glass-web/actions/workflows/ci.yml/badge.svg)](https://github.com/AyeSt0/liquid-glass-web/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-10b981.svg)](#quick-start)
[![Chromium Verified](https://img.shields.io/badge/Chromium%20%2F%20Skia-objectBoundingBox%20Verified-38bdf8.svg)](#why-liquid-glass-web)
[![Adapters](https://img.shields.io/badge/adapters-Vanilla%20%C2%B7%20React%20%C2%B7%20Vue%203-6366f1.svg)](#quick-start)

<p>
  <a href="./README.md">简体中文</a> &nbsp;|&nbsp;
  <strong>English</strong> &nbsp;|&nbsp;
  <a href="./docs/FULL-INTEGRATION-GUIDE.md">Full-App Integration Guide</a> &nbsp;|&nbsp;
  <a href="./docs/SPEC.md">Engineering Spec (SPEC)</a> &nbsp;|&nbsp;
  <a href="./demo/index.html">Interactive Demo</a>
</p>

<br />

<img src="./docs/assets/hero-showcase.png" alt="liquid-glass-web Dark Mode Dual-Zone Showcase rendered in headless Chromium" width="100%" />

<sub>Real headless Chromium render (zero Photoshop, zero WebGL): L3 Dual-Zone Modal (outer 5.5% curved glass rim refraction + inner 89% circular bokeh) &amp; L1 Floating Pill over L0 sharp content.</sub>

</div>

---

## Highlights

- **True Dual-Zone Optical Refraction (`objectBoundingBox`)** — Separates every large dialog or panel into an **outer 5.5% curved glass meniscus** (real Snell-law displacement + subtle R/G/B chromatic dispersion) and an **inner 89% isotropic frosted bokeh** so center text stays effortless to read with zero ghosting.
- **Zero WebGL, Zero External Runtime Dependencies** — Pure TypeScript + HTML5 Canvas displacement map generator + inline SVG `<filter>` + CSS custom properties. Starts in `< 3 ms` and runs at 60fps on the browser's GPU compositor.
- **Continuous `0% Clear ↔ 100% Tinted` Slider** — A single scalar `tint ∈ [0, 100]` smoothly interpolates refraction scale, center blur, saturation, adaptive light/dark radial fill alpha, and specular rim intensity in real time.
- **L0–L3 Material Hierarchy** — Enforces Apple WWDC25 HIG's golden rule: **Liquid Glass lives strictly on the navigation/floating control layer (L1–L3)** while **L0 primary content** (canvas, video players, timelines, 3D viewports) remains 100% pixel-sharp.
- **5-Way Graceful Degradation** — Automatically falls back to pure CSS `backdrop-filter: blur(...)` on Safari/Firefox, `solid` mode, `prefers-reduced-transparency: reduce`, `forced-colors: active`, or `prefers-reduced-motion: reduce`.
- **Framework Agnostic** — First-class ESM exports for **Vanilla JS/TS**, **React 18+ (`useLiquidGlass`)**, and **Vue 3 (`useLiquidGlass`)**.

---

## Why `liquid-glass-web`?

Most Web SVG Liquid Glass demos look great on tiny `40×40` icons or pills, **then catastrophically break on real `800×560` application dialogs in Chromium / Electron / WebView2**.

The root cause is subtle: by default, SVG `<filter>` primitives use `primitiveUnits="userSpaceOnUse"`. When the hidden host `<svg>` is `width="0" height="0"`, `<feImage width="100%" height="100%">` resolves against `0×0`, stretching edge pixels across the entire modal and smearing RGB chromatic aberration directly through readable UI copy.

`liquid-glass-web` fixes this at the optical pipeline level using `filterUnits="objectBoundingBox"` + `primitiveUnits="objectBoundingBox"` + `color-interpolation-filters="sRGB"` + a radial `feComposite` rim mask:

<div align="center">
  <img src="./docs/assets/bug-fix-comparison.png" alt="Before vs After: userSpaceOnUse RGB center smear vs objectBoundingBox Dual-Zone refraction" width="100%" />
  <sub>Left: default <code>userSpaceOnUse</code> smears RGB channels across center copy. Right: <code>liquid-glass-web</code> Dual-Zone confines curved meniscus bending to the outer 5.5% rim while keeping center text silky and crystal-clear.</sub>
</div>

---

## Visual Gallery

### Continuous `0% Clear ↔ 100% Tinted` Optical Interpolation

Drag one slider from crystal-clear refraction (`0%`) through balanced daily-driver glass (`32%` default) to high-contrast frosted glass (`100%`):

<div align="center">
  <img src="./docs/assets/clear-vs-tinted-compare.png" alt="Continuous 0% Clear, 32% Balanced, and 100% Tinted comparison" width="100%" />
</div>

### Adaptive Light & Dark Mode

Automatic radial center readability fill + dual-tone specular rim highlights keep WCAG contrast high on both bright daylight and deep dark canvases:

<div align="center">
  <img src="./docs/assets/light-mode-showcase.png" alt="liquid-glass-web Light Mode Showcase rendered in headless Chromium" width="100%" />
</div>

---

## Architecture & Dual-Zone Optical Pipeline

```mermaid
flowchart LR
    BG["SourceGraphic<br/>(Live Backdrop)"] --> Z1["Zone A · Inner 89%<br/>feGaussianBlur (Isotropic Bokeh)"]
    BG --> R["R Channel<br/>scale × 1.17"]
    BG --> G["G Channel<br/>scale × 1.00"]
    BG --> B["B Channel<br/>scale × 0.83"]
    MAP["Canvas Snell Map<br/>feImage (1×1 objectBoundingBox)"] --> R & G & B
    R & G & B --> CHROMA["Screen Blend<br/>Chromatic Refraction"]
    MASK["feImage Rim Mask<br/>Outer 5.5% Meniscus"] --> COMP["feComposite (in)"]
    CHROMA --> COMP
    Z1 --> MERGE["feMerge<br/>Dual-Zone Liquid Glass"]
    COMP --> MERGE
```

### Full-App L0–L3 UI Kit Surface Map (v1.1)

> **Don't stop at modals**: to reproduce the complete iOS 26 / macOS Tahoe look from the hero showcase above, apply the full UI Kit across your entire app chrome and expose the `Clear ↔ Tinted` slider. See [**Full-App Integration Guide & AI Adoption Prompt**](./docs/FULL-INTEGRATION-GUIDE.md).

| Layer | Target UI Surfaces | Glass Policy | Built-in CSS Classes |
| :--- | :--- | :--- | :--- |
| **L0 Backdrop & Viewport** | Root ambient glow / Video, canvas, 3D stage | Subtle ambient backdrop light; **strictly zero blur on media viewports only** | `.lg-ambient` (glow)<br>`.lg-canvas`, `[data-lg-layer="content"]` |
| **L1 App Chrome & Pills** | Topbar, sidebar, active nav item, floating command pill, dock | Specular chrome blur + `#lg-refract-pill` curved refraction on pills/docks | `.lg-topbar`, `.lg-sidebar`, `.lg-nav-item.is-active`, `.lg-pill`, `.lg-dock` |
| **L2 Cards, Popovers & Controls** | Dashboard/Bento cards, inspector panels, popovers, toasts, buttons, segmented controls, inputs | Concentric radii + specular rim + spring hover; `#lg-refract-window` on hero cards & popovers | `.lg-card`, `.lg-card--refract`, `.lg-popover`, `.lg-toast`, `.lg-btn`, `.lg-segmented`, `.lg-input`, `.lg-badge`, `.lg-slider` |
| **L3 Modals & Drawers** | Settings dialogs, confirmation sheets, side drawers | **Dual-Zone Window Refraction** (`#lg-refract-window`) + `.lg-scrim` | `.lg-scrim` + `.lg-modal` / `.lg-drawer` / `.lg-sheet` |

---

## Quick Start

### 0. One-Call Full-App Showcase Config (Recommended)

To reproduce the **exact full-app Apple Liquid Glass look** from the hero screenshot above (instead of only styling 2–3 modals), call `mountFullAppLiquidGlass` (or `useFullAppLiquidGlass` in React/Vue) once at your app root. It mounts the Dual-Zone SVG filters, injects an adaptive ambient backdrop, automatically upgrades your existing topbar/sidebar/pills/cards/popovers/modals/drawers via `MutationObserver`, and protects L0 video/canvas viewports from blur:

```ts
import "@ayest0/liquid-glass-web/styles.css";
import {
  mountFullAppLiquidGlass,
  createLiquidGlassPanel,
} from "@ayest0/liquid-glass-web";

const glass = mountFullAppLiquidGlass({
  preset: "showcase",       // "showcase"(0% hero look) | "crystal"(8%) | "balanced"(24%) | "frosted"(72%)
  theme: "auto",            // "dark" | "light" | "auto"
  accent: "#f59e0b",        // Brand accent for active pills, sliders & primary buttons
  ambientBackdrop: true,    // Adds subtle dual-theme ambient glow to <body> for real refraction depth
  persistKey: "app-lg-v1",  // Persists user slider & solid fallback in localStorage
  watchDom: true,           // Automatically upgrades dynamically opened modals, drawers & popovers
  selectors: {
    topbar: "header, .app-header, .topbar",
    sidebar: "aside, .app-sidebar, .sidebar",
    pill: ".search-pill, .glass-dock, .floating-pill",
    card: ".card, .bento-card, .panel",
    refractCard: ".hero-card, .featured-card",
    popover: ".popover, .dropdown-menu, [role='menu'], .toast",
    modal: "[role='dialog'], .modal-shell, .dialog-shell",
    drawer: ".drawer-shell, .sheet-shell",
    scrim: ".modal-backdrop, .glass-scrim, .dialog-overlay",
    canvas: "video, canvas, [data-lg-layer='content']", // L0 media zero-blur guard
  },
});

// Optional: mount the ready-made Apple Appearance control panel in 1 line
settingsContainer.appendChild(createLiquidGlassPanel(glass, { lang: "en" }));
```

React 18+ / Vue 3 equivalent:

```tsx
// React: import { useFullAppLiquidGlass } from "@ayest0/liquid-glass-web/react";
// Vue 3: import { useFullAppLiquidGlass } from "@ayest0/liquid-glass-web/vue";
const { tint, setTint, setPreset, setSolid, setTheme } = useFullAppLiquidGlass({
  preset: "showcase",
  ambientBackdrop: true,
  persistKey: "app-lg-v1",
  selectors: { topbar: ".topbar", sidebar: ".sidebar", card: ".card", modal: ".modal-shell" },
});
```

---

### 1. Manual Class-by-Class Setup (Vanilla JS / TS)

```ts
import "@ayest0/liquid-glass-web/styles.css";
import { mountLiquidGlass } from "@ayest0/liquid-glass-web";

// Mount SVG optical filters + apply CSS tokens to <html> (default tint = 32)
const glass = mountLiquidGlass({ tint: 32 });

// Drive continuously at 60fps from a transparency slider (0 = Clear, 100 = Tinted)
slider.addEventListener("input", (e) => {
  glass.setTint(Number((e.target as HTMLInputElement).value));
});

// Toggle Solid / Reduced Transparency mode at any time
glass.setSolid(true);

// Clean up when unmounting
// glass.destroy();
```

Apply the material classes to your markup:

```html
<!-- L0 Content: permanently protected from blur -->
<main class="lg-canvas">...</main>

<!-- L1 Floating Pill -->
<div class="lg-pill">Search commands… ⌘K</div>

<!-- L3 Dual-Zone Modal -->
<div class="lg-scrim">
  <section class="lg-modal">...</section>
</div>
```

### 2. React 18+ Adapter

```tsx
import "@ayest0/liquid-glass-web/styles.css";
import { useLiquidGlass } from "@ayest0/liquid-glass-web/react";

export function AppearancePanel() {
  const { tint, solid, setTint, setSolid } = useLiquidGlass({ initialTint: 32 });

  return (
    <div className="lg-modal p-6">
      <label>
        Clear ↔ Tinted ({tint}%)
        <input
          type="range"
          min={0}
          max={100}
          value={tint}
          onChange={(e) => setTint(Number(e.target.value))}
        />
      </label>
      <button type="button" onClick={() => setSolid(!solid)}>
        {solid ? "Disable Solid Fallback" : "Enable Solid Fallback"}
      </button>
    </div>
  );
}
```

### 3. Vue 3 Adapter

```vue
<script setup lang="ts">
import "@ayest0/liquid-glass-web/styles.css";
import { useLiquidGlass } from "@ayest0/liquid-glass-web/vue";

const { tint, setTint } = useLiquidGlass({ initialTint: 32 });
</script>

<template>
  <section class="lg-modal">
    <input
      type="range"
      min="0"
      max="100"
      :value="tint"
      @input="setTint(Number(($event.target as HTMLInputElement).value))"
    />
  </section>
</template>
```

### 4. Run Tests & Interactive Playground Locally

```bash
# Run unit tests (Node 22+ native TypeScript test runner, zero deps)
npm test

# Open the interactive playground in any Chromium browser
# Supports ?lang=en|zh, ?theme=dark|light, ?tint=0..100, and ?view=hero|compare|bugfix
start demo/index.html

# Re-render all 8 EN + ZH README verification screenshots via headless Edge/Chrome
npm run demo:screenshots
```

---

## Continuous Optical Interpolation (`t = tint / 100`)

All optical tokens are deterministic pure functions of `t ∈ [0, 1]` computed by `computeLiquidGlassTokens(tint, solid)`:

| Token | CSS Variable | `0%` Clear | `32%` Default | `100%` Tinted | Formula |
| :--- | :--- | :---: | :---: | :---: | :--- |
| Pill Blur | `--lg-pill-blur` | `4.4px` | `6.48px` | `10.9px` | `4.4 + 6.5t` |
| Modal Center Blur | `--lg-modal-blur` | `18.0px` | `22.48px` | `32.0px` | `18 + 14t` |
| Scrim Blur | `--lg-scrim-blur` | `3.0px` | `4.6px` | `8.0px` | `3 + 5t` |
| Backdrop Saturation | `--lg-sat` | `226%` | `208%` | `170%` | `226 - 56t` |
| Modal Alpha (Dark) | `--lg-modal-alpha-dark` | `0.42` | `0.561` | `0.86` | `0.42 + 0.44t` |
| Modal Alpha (Light) | `--lg-modal-alpha-light` | `0.48` | `0.628` | `0.94` | `0.48 + 0.46t` |
| Rim Highlight (Dark) | `--lg-rim-alpha-dark` | `0.42` | `0.356` | `0.22` | `0.42 - 0.20t` |
| Pill Refraction Scale | SVG `scale` | `0.0680` | `0.0566` | `0.0324` | `(px / 44) × 0.068` |
| Window Refraction Scale | SVG `scale` | `0.0480` | `0.0378` | `0.0166` | `(px / 52) × 0.048` |

---

## 7 Golden Engineering Rules (Chromium / Skia & Bundler Pitfalls)

1. **Always set `primitiveUnits="objectBoundingBox"` + `filterUnits="objectBoundingBox"`** on every SVG `<filter>`, and `x="0" y="0" width="1" height="1" preserveAspectRatio="none"` on every `<feImage>`.
2. **Always set `color-interpolation-filters="sRGB"`** so the neutral displacement channel `128 / 255` stays strictly zero-offset instead of shifting in linearRGB.
3. **Never place CSS `blur(...)` before `url(#lg-refract-window)`** in `backdrop-filter` — Chromium/Skia blurs the backdrop *before* displacement, destroying the sharp curved glass lip. Keep center bokeh inside the SVG filter's Zone A.
4. **Always write `-webkit-backdrop-filter` strictly BEFORE `backdrop-filter`** — Safari requires the prefixed rule as its clean fallback (since Safari does not support `url(#svg)` in `backdrop-filter`), and LightningCSS/Vite strips duplicate prefixed declarations if placed in reverse order.
5. **Compensate aspect ratio for circular bokeh** — In `objectBoundingBox` units, a 16:10 modal has wider X than Y; use `stdDeviation="(blur × 0.00083) (blur × 0.00133)"` so bokeh circles stay round instead of horizontally stretched.
6. **Never blur L0 primary content** — Canvas editors, video timelines, and 3D viewports must retain `.lg-canvas` (`backdrop-filter: none !important`).
7. **Always respect system accessibility** — Disable refraction automatically on `prefers-reduced-transparency: reduce`, `forced-colors: active`, `prefers-reduced-motion: reduce`, or explicit `solid` mode.

---

## Browser & Runtime Compatibility

| Engine / Runtime | Rendering Mode | Notes |
| :--- | :--- | :--- |
| **Chrome / Edge ≥ 118** | Full Dual-Zone SVG Optical Refraction | `data-lg-refract="ready"` auto-enabled |
| **Electron (Chromium)** | Full Dual-Zone SVG Optical Refraction | Verified on Windows & macOS desktop apps |
| **Tauri / WebView2 (Windows)** | Full Dual-Zone SVG Optical Refraction | Hardware-composited SVG `backdrop-filter` |
| **Safari / WebKit** | Graceful Frosted Glass Fallback | Pure `-webkit-backdrop-filter: blur() saturate()` |
| **Firefox** | Graceful Frosted Glass Fallback | Pure `backdrop-filter: blur() saturate()` |
| **Reduced Transparency / Solid** | High-Contrast Opaque Surface | Zero blur, maximum legibility |

---

## References & Credits

- **Apple Human Interface Guidelines — Materials / Liquid Glass** (iOS 26 / iPadOS 26 / macOS Tahoe 26)
- **WWDC25 Session 219** — *Meet Liquid Glass* (L0–L3 separation, Clear vs Tinted adaptability, specular rim lighting)
- **WWDC25 Session 323** — *Build a SwiftUI app with the new design* (concentric corner radii, floating navigation chrome)
- **Community Optical Pioneers** — Inspired by Snell-law SVG displacement map research from [kube.io — Liquid Glass in the Browser](https://kube.io/blog/liquid-glass-css-svg/), `archisvaze/liquid-glass`, `rdev/liquid-glass-react`, and `dash-liquid-glass`, extended here to solve Chromium's large-modal `objectBoundingBox` Dual-Zone compositing bug.

---

## License

[MIT](./LICENSE) © 2026 AyeSt0

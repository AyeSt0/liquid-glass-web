/**
 * Dual-Zone Apple Liquid Glass SVG <feDisplacementMap> Optical Refraction Engine.
 *
 * Zero external dependencies, zero WebGL contexts, <3ms startup map synthesis:
 * - Uses `filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" x="0" y="0" width="1" height="1"`
 *   so cached 128x128 / 256x256 PNG displacement maps align 1:1 to ANY element size in Chromium / Skia.
 * - `#lg-refract-pill`: inner 72% strictly neutral rgb(128,128,128) (zero text distortion),
 *   outer 14% convex curved lens bending + restrained RGB chromatic dispersion.
 * - `#lg-refract-window`: Dual-Zone architecture for large dialogs & settings sheets:
 *   - Inner ~89%: calm isotropic frosted bokeh (`stdDeviation="bx by"`) with zero geometric distortion;
 *   - Outer ~5.5%: crisp hemispherical curved bezel refraction + subtle RGB prism dispersion,
 *     composited via a smooth alpha bevel mask (`feComposite operator="in"` + `feMerge`).
 * - Declares `color-interpolation-filters="sRGB"` so neutral 128 is never gamma-shifted.
 * - Gracefully degrades on non-Chromium browsers, `solid` mode, `prefers-reduced-transparency`,
 *   `[data-software-rendering]`, and low-memory mode (`?lowmem=1`).
 */

import {
  applyLiquidGlassTokens,
  computeLiquidGlassTokens,
  DEFAULT_GLASS_TINT,
  GLASS_PRESETS,
  type GlassPresetName,
  type LiquidGlassTokens,
} from "./tokens.ts";

export const LG_SVG_HOST_ID = "lg-svg-defs";
export const LG_FILTER_PILL_ID = "lg-refract-pill";
export const LG_FILTER_WINDOW_ID = "lg-refract-window";
export const LG_WINDOW_BLUR_ID = "lg-window-center-blur";

const NEUTRAL = 128;
const MAX_DELTA = 124;
const PILL_MAP_SIZE = 128;
const WINDOW_MAP_SIZE = 256;
const PILL_INNER_FLAT = 0.72;
const WINDOW_INNER_FLAT = 0.89;

let cachedPillMapUrl: string | null | undefined;
let cachedWindowMapUrl: string | null | undefined;
let cachedWindowMaskUrl: string | null | undefined;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function roundedRectProgress(nx: number, ny: number, corner: number): { u: number; gx: number; gy: number } {
  const ax = Math.abs(nx);
  const ay = Math.abs(ny);
  const qx = Math.max(ax - (1 - corner), 0);
  const qy = Math.max(ay - (1 - corner), 0);
  const sdf = Math.hypot(qx, qy) + Math.min(Math.max(ax - (1 - corner), ay - (1 - corner)), 0) - corner;
  const u = Math.max(0, Math.min(1, 1 + sdf));

  let gx = 0;
  let gy = 0;
  if (qx > 0 || qy > 0) {
    const len = Math.hypot(qx, qy) || 1;
    gx = (qx / len) * Math.sign(nx || 1);
    gy = (qy / len) * Math.sign(ny || 1);
  } else if (ax >= ay) {
    gx = Math.sign(nx || 1);
  } else {
    gy = Math.sign(ny || 1);
  }
  return { u, gx, gy };
}

/**
 * Pure mathematical Snell convex-meniscus displacement pixel for normalized `(nx, ny) ∈ [-1, 1]²`.
 */
export function computeSnellDisplacementPixel(
  nx: number,
  ny: number,
  innerFlatLimit = PILL_INNER_FLAT,
  corner = 0.24,
  curvePower = 0.9,
): { r: number; g: number; b: number } {
  const { u, gx, gy } = roundedRectProgress(nx, ny, corner);
  if (u <= innerFlatLimit) {
    return { r: NEUTRAL, g: NEUTRAL, b: NEUTRAL };
  }
  const bevel = Math.max(0.01, 1 - innerFlatLimit);
  const edgeT = Math.max(0, Math.min(1, (u - innerFlatLimit) / bevel));
  const profile = Math.pow(smoothstep(0, 1, edgeT), curvePower);
  return {
    r: Math.max(0, Math.min(255, Math.round(NEUTRAL - gx * profile * MAX_DELTA))),
    g: Math.max(0, Math.min(255, Math.round(NEUTRAL - gy * profile * MAX_DELTA))),
    b: NEUTRAL,
  };
}

/** Converts px-domain pill scale (`0..40`) to `objectBoundingBox` fraction (`0..0.14`). */
export function toNormalizedPillScale(scalePx: number): number {
  if (!Number.isFinite(scalePx) || scalePx <= 0) return 0;
  return Number(Math.min(0.14, (scalePx / 32) * 0.088).toFixed(4));
}

/** Converts px-domain window scale (`0..64`) to `objectBoundingBox` fraction (`0..0.08`). */
export function toNormalizedWindowScale(scalePx: number): number {
  if (!Number.isFinite(scalePx) || scalePx <= 0) return 0;
  return Number(Math.min(0.08, (scalePx / 52) * 0.048).toFixed(4));
}

/** Converts modal center blur (`px`) into an isotropic `objectBoundingBox` `stdDeviation` (`"bx by"`). */
export function toNormalizedWindowBlur(blurPx: number): string {
  if (!Number.isFinite(blurPx) || blurPx <= 0) return "0 0";
  const bx = Math.min(0.032, blurPx * 0.00083);
  const by = Math.min(0.050, blurPx * 0.00133);
  return `${bx.toFixed(4)} ${by.toFixed(4)}`;
}

function renderCanvasDataUrl(
  size: number,
  fill: (nx: number, ny: number, data: Uint8ClampedArray, idx: number) => void,
): string | null {
  if (typeof document === "undefined") return null;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const denom = Math.max(1, size - 1);
    for (let y = 0; y < size; y += 1) {
      const ny = (y / denom) * 2 - 1;
      for (let x = 0; x < size; x += 1) {
        const nx = (x / denom) * 2 - 1;
        fill(nx, ny, data, (y * size + x) * 4);
      }
    }
    ctx.putImageData(img, 0, 0);
    const url = canvas.toDataURL("image/png");
    return url.startsWith("data:image/png;base64,") ? url : null;
  } catch {
    return null;
  }
}

export function buildPillMapDataUrl(size = PILL_MAP_SIZE): string | null {
  if (size === PILL_MAP_SIZE && cachedPillMapUrl !== undefined) return cachedPillMapUrl;
  const url = renderCanvasDataUrl(size, (nx, ny, data, idx) => {
    const { r, g, b } = computeSnellDisplacementPixel(nx, ny, PILL_INNER_FLAT, 0.24, 0.9);
    data[idx] = r;
    data[idx + 1] = g;
    data[idx + 2] = b;
    data[idx + 3] = 255;
  });
  if (size === PILL_MAP_SIZE) cachedPillMapUrl = url;
  return url;
}

export function buildWindowMapDataUrl(size = WINDOW_MAP_SIZE): string | null {
  if (size === WINDOW_MAP_SIZE && cachedWindowMapUrl !== undefined) return cachedWindowMapUrl;
  const url = renderCanvasDataUrl(size, (nx, ny, data, idx) => {
    const { r, g, b } = computeSnellDisplacementPixel(nx, ny, WINDOW_INNER_FLAT, 0.09, 1.15);
    data[idx] = r;
    data[idx + 1] = g;
    data[idx + 2] = b;
    data[idx + 3] = 255;
  });
  if (size === WINDOW_MAP_SIZE) cachedWindowMapUrl = url;
  return url;
}

export function buildWindowRimMaskDataUrl(size = WINDOW_MAP_SIZE): string | null {
  if (size === WINDOW_MAP_SIZE && cachedWindowMaskUrl !== undefined) return cachedWindowMaskUrl;
  const url = renderCanvasDataUrl(size, (nx, ny, data, idx) => {
    const { u } = roundedRectProgress(nx, ny, 0.09);
    const bevel = 1 - WINDOW_INNER_FLAT;
    const alpha = u <= WINDOW_INNER_FLAT - 0.02
      ? 0
      : Math.round(smoothstep(WINDOW_INNER_FLAT - 0.02, WINDOW_INNER_FLAT + bevel * 0.58, u) * 255);
    data[idx] = 255;
    data[idx + 1] = 255;
    data[idx + 2] = 255;
    data[idx + 3] = alpha;
  });
  if (size === WINDOW_MAP_SIZE) cachedWindowMaskUrl = url;
  return url;
}

export function isChromiumBackdropSvgSupported(userAgent?: string): boolean {
  const ua = userAgent ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  return /(?:Chrome|Chromium|Edg|Electron|CriOS)\//i.test(ua);
}

export function isLowMemoryQuery(search?: string): boolean {
  const query = search ?? (typeof window !== "undefined" ? window.location.search : "");
  if (!query) return false;
  try {
    return new URLSearchParams(query).get("lowmem") === "1";
  } catch {
    return /(?:^|[?&])lowmem=1(?:&|$)/.test(query);
  }
}

export function shouldEnableLiquidRefraction(
  win: Pick<Window, "matchMedia" | "location"> | undefined = typeof window !== "undefined" ? window : undefined,
  doc: Pick<Document, "documentElement"> | undefined = typeof document !== "undefined" ? document : undefined,
  userAgent?: string,
): boolean {
  if (!win || !doc?.documentElement) return false;
  if (!isChromiumBackdropSvgSupported(userAgent)) return false;
  if (isLowMemoryQuery(win.location?.search)) return false;
  const root = doc.documentElement;
  if (root.hasAttribute("data-software-rendering")) return false;
  if (root.getAttribute("data-lg-mode") === "solid") return false;
  try {
    if (win.matchMedia?.("(prefers-reduced-transparency: reduce)")?.matches) return false;
  } catch {
    // ignore unsupported media query
  }
  return true;
}

/**
 * Generates the hidden SVG `<defs>` markup with `primitiveUnits="objectBoundingBox"` and sRGB color space.
 */
export function buildLiquidGlassSvgMarkup(
  pillMapUrl: string,
  windowMapUrl = pillMapUrl,
  windowMaskUrl = pillMapUrl,
  tokens: LiquidGlassTokens = computeLiquidGlassTokens(DEFAULT_GLASS_TINT),
): string {
  const safePill = pillMapUrl.replace(/"/g, "&quot;");
  const safeWin = windowMapUrl.replace(/"/g, "&quot;");
  const safeMask = windowMaskUrl.replace(/"/g, "&quot;");

  const pG = toNormalizedPillScale(tokens.pillRefractScalePx);
  const pR = pG <= 0 ? 0 : Number((pG * 1.2).toFixed(4));
  const pB = pG <= 0 ? 0 : Number((pG * 0.8).toFixed(4));

  const wG = toNormalizedWindowScale(tokens.windowRefractScalePx);
  const wR = wG <= 0 ? 0 : Number((wG * 1.17).toFixed(4));
  const wB = wG <= 0 ? 0 : Number((wG * 0.83).toFixed(4));
  const wBlur = toNormalizedWindowBlur(tokens.modalBlurPx);

  return [
    `<svg id="${LG_SVG_HOST_ID}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="0" height="0" style="position:fixed;left:-9999px;top:-9999px;width:0;height:0;pointer-events:none;overflow:hidden">`,
    "  <defs>",
    `    <filter id="${LG_FILTER_PILL_ID}" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">`,
    '      <feGaussianBlur in="SourceGraphic" stdDeviation="0.004 0.022" edgeMode="duplicate" result="lgPillSoft" />',
    `      <feImage href="${safePill}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="lgPillMap" />`,
    `      <feDisplacementMap in="lgPillSoft" in2="lgPillMap" scale="${pR}" xChannelSelector="R" yChannelSelector="G" result="lgPR" />`,
    '      <feColorMatrix in="lgPR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="lgPOnlyR" />',
    `      <feDisplacementMap in="lgPillSoft" in2="lgPillMap" scale="${pG}" xChannelSelector="R" yChannelSelector="G" result="lgPG" />`,
    '      <feColorMatrix in="lgPG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="lgPOnlyG" />',
    `      <feDisplacementMap in="lgPillSoft" in2="lgPillMap" scale="${pB}" xChannelSelector="R" yChannelSelector="G" result="lgPB" />`,
    '      <feColorMatrix in="lgPB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="lgPOnlyB" />',
    '      <feBlend in="lgPOnlyR" in2="lgPOnlyG" mode="screen" result="lgPRG" />',
    '      <feBlend in="lgPRG" in2="lgPOnlyB" mode="screen" />',
    "    </filter>",
    `    <filter id="${LG_FILTER_WINDOW_ID}" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">`,
    `      <feGaussianBlur id="${LG_WINDOW_BLUR_ID}" in="SourceGraphic" stdDeviation="${wBlur}" edgeMode="duplicate" result="lgCenterBlur" />`,
    '      <feGaussianBlur in="SourceGraphic" stdDeviation="0.0022 0.0035" edgeMode="duplicate" result="lgRimSoft" />',
    `      <feImage href="${safeWin}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="lgWinMap" />`,
    `      <feDisplacementMap in="lgRimSoft" in2="lgWinMap" scale="${wR}" xChannelSelector="R" yChannelSelector="G" result="lgWR" />`,
    '      <feColorMatrix in="lgWR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="lgWOnlyR" />',
    `      <feDisplacementMap in="lgRimSoft" in2="lgWinMap" scale="${wG}" xChannelSelector="R" yChannelSelector="G" result="lgWG" />`,
    '      <feColorMatrix in="lgWG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="lgWOnlyG" />',
    `      <feDisplacementMap in="lgRimSoft" in2="lgWinMap" scale="${wB}" xChannelSelector="R" yChannelSelector="G" result="lgWB" />`,
    '      <feColorMatrix in="lgWB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="lgWOnlyB" />',
    '      <feBlend in="lgWOnlyR" in2="lgWOnlyG" mode="screen" result="lgWRG" />',
    '      <feBlend in="lgWRG" in2="lgWOnlyB" mode="screen" result="lgWRef" />',
    `      <feImage href="${safeMask}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="lgWinMask" />`,
    '      <feComposite in="lgWRef" in2="lgWinMask" operator="in" result="lgWRim" />',
    "      <feMerge>",
    '        <feMergeNode in="lgCenterBlur" />',
    '        <feMergeNode in="lgWRim" />',
    "      </feMerge>",
    "    </filter>",
    "  </defs>",
    "</svg>",
  ].join("\n");
}

/** Updates mounted SVG filter parameters at 60fps when dragging the tint slider. */
export function syncLiquidGlassSvgFilters(tokens: LiquidGlassTokens): void {
  if (typeof document === "undefined") return;
  const pG = toNormalizedPillScale(tokens.pillRefractScalePx);
  const pillFilter = document.getElementById(LG_FILTER_PILL_ID);
  if (pillFilter) {
    const maps = pillFilter.querySelectorAll("feDisplacementMap");
    if (maps.length >= 3) {
      maps[0]!.setAttribute("scale", String(pG <= 0 ? 0 : Number((pG * 1.2).toFixed(4))));
      maps[1]!.setAttribute("scale", String(pG));
      maps[2]!.setAttribute("scale", String(pG <= 0 ? 0 : Number((pG * 0.8).toFixed(4))));
    }
  }

  const wG = toNormalizedWindowScale(tokens.windowRefractScalePx);
  const winFilter = document.getElementById(LG_FILTER_WINDOW_ID);
  if (winFilter) {
    const blurEl = document.getElementById(LG_WINDOW_BLUR_ID);
    if (blurEl) blurEl.setAttribute("stdDeviation", toNormalizedWindowBlur(tokens.modalBlurPx));
    const maps = winFilter.querySelectorAll("feDisplacementMap");
    if (maps.length >= 3) {
      maps[0]!.setAttribute("scale", String(wG <= 0 ? 0 : Number((wG * 1.17).toFixed(4))));
      maps[1]!.setAttribute("scale", String(wG));
      maps[2]!.setAttribute("scale", String(wG <= 0 ? 0 : Number((wG * 0.83).toFixed(4))));
    }
  }
}

export interface MountLiquidGlassOptions {
  /** Initial `0..100` tint (`0` = Clear, `100` = Tinted). Overrides `preset` when provided. */
  tint?: number;
  /** Named optical preset: `"crystal"` (8%), `"balanced"` (24%, default), `"frosted"` (72%). */
  preset?: GlassPresetName;
  /** Force solid opaque accessibility fallback. */
  solid?: boolean;
  /** Optional `localStorage` key to automatically persist user tint & solid preferences. */
  persistKey?: string;
}

export interface LiquidGlassController {
  setTint(tint: number, solid?: boolean): LiquidGlassTokens;
  setPreset(preset: GlassPresetName): LiquidGlassTokens;
  setSolid(solid: boolean): LiquidGlassTokens;
  getTokens(): LiquidGlassTokens;
  destroy(): void;
}

function readPersistedGlass(key?: string): { tint?: number; solid?: boolean } | null {
  if (!key || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage?.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { tint?: unknown; solid?: unknown };
    return {
      tint: typeof parsed.tint === "number" ? parsed.tint : undefined,
      solid: typeof parsed.solid === "boolean" ? parsed.solid : undefined,
    };
  } catch {
    return null;
  }
}

function writePersistedGlass(key: string | undefined, tokens: LiquidGlassTokens): void {
  if (!key || typeof window === "undefined") return;
  try {
    window.localStorage?.setItem(key, JSON.stringify({ tint: tokens.tint, solid: tokens.solid }));
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

/**
 * One-call framework-agnostic runtime initializer:
 * applies CSS variables, mounts the hidden SVG filter host (on Chromium), watches reduced-transparency,
 * optionally persists user slider preferences to localStorage, and returns a 60fps controller.
 */
export function mountLiquidGlass(options: MountLiquidGlassOptions = {}): LiquidGlassController {
  const persisted = readPersistedGlass(options.persistKey);
  const resolvedTint =
    persisted?.tint ??
    options.tint ??
    (options.preset ? GLASS_PRESETS[options.preset] : DEFAULT_GLASS_TINT);
  const resolvedSolid = persisted?.solid ?? Boolean(options.solid);
  let current = computeLiquidGlassTokens(resolvedTint, resolvedSolid);

  const syncDom = () => {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const root = document.documentElement;
    applyLiquidGlassTokens(current, root);

    if (!shouldEnableLiquidRefraction(window, document)) {
      root.removeAttribute("data-lg-refract");
      syncLiquidGlassSvgFilters(computeLiquidGlassTokens(current.tint, true));
      return;
    }

    let host = document.getElementById(LG_SVG_HOST_ID);
    if (!host && document.body) {
      const pillUrl = buildPillMapDataUrl();
      const winUrl = buildWindowMapDataUrl();
      const maskUrl = buildWindowRimMaskDataUrl();
      if (pillUrl && winUrl && maskUrl) {
        const tmp = document.createElement("div");
        tmp.innerHTML = buildLiquidGlassSvgMarkup(pillUrl, winUrl, maskUrl, current);
        const svg = tmp.firstElementChild;
        if (svg) {
          document.body.appendChild(svg);
          host = svg as HTMLElement;
        }
      }
    }

    if (host) {
      root.setAttribute("data-lg-refract", "ready");
      syncLiquidGlassSvgFilters(current);
    } else {
      root.removeAttribute("data-lg-refract");
    }
  };

  syncDom();

  const mq = typeof window !== "undefined" ? window.matchMedia?.("(prefers-reduced-transparency: reduce)") : undefined;
  const onChange = () => syncDom();
  mq?.addEventListener?.("change", onChange);

  return {
    setTint(tint: number, solid = current.solid) {
      current = computeLiquidGlassTokens(tint, solid);
      writePersistedGlass(options.persistKey, current);
      syncDom();
      return current;
    },
    setPreset(preset: GlassPresetName) {
      current = computeLiquidGlassTokens(GLASS_PRESETS[preset], false);
      writePersistedGlass(options.persistKey, current);
      syncDom();
      return current;
    },
    setSolid(solid: boolean) {
      current = computeLiquidGlassTokens(current.tint, solid);
      writePersistedGlass(options.persistKey, current);
      syncDom();
      return current;
    },
    getTokens() {
      return current;
    },
    destroy() {
      mq?.removeEventListener?.("change", onChange);
      if (typeof document !== "undefined") {
        document.getElementById(LG_SVG_HOST_ID)?.remove();
        document.documentElement.removeAttribute("data-lg-refract");
      }
    },
  };
}

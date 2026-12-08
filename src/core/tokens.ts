/**
 * Continuous Apple Liquid Glass (iOS 26 / macOS Tahoe) optical token engine.
 *
 * Maps a single continuous `tint ∈ [0, 100]` slider (`0` = Clear / 透明, `100` = Tinted / 色调)
 * or `solid` accessibility fallback into synchronized CSS custom properties and SVG filter scales.
 */

export type GlassMode = "ultra" | "balanced" | "solid";

export interface LiquidGlassTokens {
  readonly solid: boolean;
  readonly tint: number;
  readonly mode: GlassMode;
  readonly pillBlurPx: number;
  readonly modalBlurPx: number;
  readonly scrimBlurPx: number;
  readonly saturatePct: number;
  readonly brightnessLight: number;
  readonly brightnessDark: number;
  readonly pillAlphaLight: number;
  readonly pillAlphaDark: number;
  readonly modalAlphaLight: number;
  readonly modalAlphaDark: number;
  readonly scrimAlphaLight: number;
  readonly scrimAlphaDark: number;
  readonly rimAlphaLight: number;
  readonly rimAlphaDark: number;
  readonly pillRefractScalePx: number;
  readonly windowRefractScalePx: number;
}

export const DEFAULT_GLASS_TINT = 24;
export const DEFAULT_GLASS_MODE: GlassMode = "ultra";

export const GLASS_PRESETS = {
  /** Exact README hero-showcase crystal refraction (`0% Clear`, maximum curved bevel bending). */
  showcase: 0,
  /** Vivid crystal translucency with subtle center readability boost (`8%`). */
  crystal: 8,
  /** Everyday full-app productivity sweet spot: unmistakable curved rim + calm legibility (`24%`). */
  balanced: 24,
  /** High-contrast tinted frosted glass for dense forms & bright sunlight (`72%`). */
  frosted: 72,
} as const;

export type GlassPresetName = keyof typeof GLASS_PRESETS;

export function normalizeGlassTint(value: unknown, fallback = DEFAULT_GLASS_TINT): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function deriveGlassMode(tint: number, solid = false): GlassMode {
  if (solid) return "solid";
  return normalizeGlassTint(tint) <= 30 ? "ultra" : "balanced";
}

/**
 * Computes continuous optical parameters for `tint ∈ [0, 100]` (`0` = Clear, `100` = Tinted)
 * or `solid` high-contrast mode.
 */
export function computeLiquidGlassTokens(
  tint: number = DEFAULT_GLASS_TINT,
  solid = false,
): LiquidGlassTokens {
  const clamped = normalizeGlassTint(tint);
  const mode = deriveGlassMode(clamped, solid);

  if (solid) {
    return {
      solid: true,
      tint: clamped,
      mode: "solid",
      pillBlurPx: 0,
      modalBlurPx: 0,
      scrimBlurPx: 0,
      saturatePct: 100,
      brightnessLight: 1,
      brightnessDark: 1,
      pillAlphaLight: 1,
      pillAlphaDark: 1,
      modalAlphaLight: 1,
      modalAlphaDark: 1,
      scrimAlphaLight: 0.42,
      scrimAlphaDark: 0.52,
      rimAlphaLight: 0.16,
      rimAlphaDark: 0.18,
      pillRefractScalePx: 0,
      windowRefractScalePx: 0,
    };
  }

  const t = clamped / 100;
  return {
    solid: false,
    tint: clamped,
    mode,
    pillBlurPx: Number((2 + 14 * t).toFixed(2)),
    modalBlurPx: Number((18 + 14 * t).toFixed(2)),
    scrimBlurPx: Number((3 + 5 * t).toFixed(2)),
    saturatePct: Math.round(228 - 64 * t),
    brightnessLight: Number((1.07 - 0.05 * t).toFixed(3)),
    brightnessDark: Number((1.12 - 0.08 * t).toFixed(3)),
    pillAlphaLight: Number((0.18 + 0.64 * t).toFixed(3)),
    pillAlphaDark: Number((0.12 + 0.60 * t).toFixed(3)),
    modalAlphaLight: Number((0.50 + 0.40 * t).toFixed(3)),
    modalAlphaDark: Number((0.42 + 0.44 * t).toFixed(3)),
    scrimAlphaLight: Number((0.12 + 0.22 * t).toFixed(3)),
    scrimAlphaDark: Number((0.18 + 0.30 * t).toFixed(3)),
    rimAlphaLight: Number((0.92 - 0.24 * t).toFixed(3)),
    rimAlphaDark: Number((0.42 - 0.20 * t).toFixed(3)),
    pillRefractScalePx: Math.round(32 - 22 * t),
    windowRefractScalePx: Math.round(52 - 34 * t),
  };
}

/**
 * Applies computed Liquid Glass CSS custom properties and data attributes to an element (default `document.documentElement`).
 */
export function applyLiquidGlassTokens(
  tokens: LiquidGlassTokens,
  root: HTMLElement | null = typeof document !== "undefined" ? document.documentElement : null,
): LiquidGlassTokens {
  if (!root) return tokens;
  root.setAttribute("data-lg-mode", tokens.mode);
  root.setAttribute("data-lg-tint", String(tokens.tint));

  const s = root.style;
  s.setProperty("--lg-tint", String(tokens.tint));
  s.setProperty("--lg-pill-blur", `${tokens.pillBlurPx}px`);
  s.setProperty("--lg-modal-blur", `${tokens.modalBlurPx}px`);
  s.setProperty("--lg-scrim-blur", `${tokens.scrimBlurPx}px`);
  s.setProperty("--lg-sat", `${tokens.saturatePct}%`);
  s.setProperty("--lg-bright-light", String(tokens.brightnessLight));
  s.setProperty("--lg-bright-dark", String(tokens.brightnessDark));
  s.setProperty("--lg-pill-alpha-light", String(tokens.pillAlphaLight));
  s.setProperty("--lg-pill-alpha-dark", String(tokens.pillAlphaDark));
  s.setProperty("--lg-modal-alpha-light", String(tokens.modalAlphaLight));
  s.setProperty("--lg-modal-alpha-dark", String(tokens.modalAlphaDark));
  s.setProperty("--lg-scrim-alpha-light", String(tokens.scrimAlphaLight));
  s.setProperty("--lg-scrim-alpha-dark", String(tokens.scrimAlphaDark));
  s.setProperty("--lg-rim-alpha-light", String(tokens.rimAlphaLight));
  s.setProperty("--lg-rim-alpha-dark", String(tokens.rimAlphaDark));
  return tokens;
}

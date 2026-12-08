import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  computeLiquidGlassTokens,
  DEFAULT_GLASS_TINT,
  deriveGlassMode,
  GLASS_PRESETS,
  normalizeGlassTint,
} from "../src/core/tokens.ts";

test("normalizeGlassTint clamps bounds cleanly and falls back to DEFAULT_GLASS_TINT", () => {
  assert.equal(DEFAULT_GLASS_TINT, 24);
  assert.deepEqual(GLASS_PRESETS, { showcase: 0, crystal: 8, balanced: 24, frosted: 72 });
  assert.equal(normalizeGlassTint(-20), 0);
  assert.equal(normalizeGlassTint(150), 100);
  assert.equal(normalizeGlassTint(49.6), 50);
  assert.equal(normalizeGlassTint("invalid"), 24);
});

test("deriveGlassMode maps 0..30 to ultra, 31..100 to balanced, and solid flag to solid", () => {
  assert.equal(deriveGlassMode(0, false), "ultra");
  assert.equal(deriveGlassMode(30, false), "ultra");
  assert.equal(deriveGlassMode(31, false), "balanced");
  assert.equal(deriveGlassMode(100, false), "balanced");
  assert.equal(deriveGlassMode(0, true), "solid");
});

test("computeLiquidGlassTokens linearly interpolates Clear (0%) -> Tinted (100%) and degrades cleanly on solid", () => {
  const clear = computeLiquidGlassTokens(0, false);
  assert.equal(clear.solid, false);
  assert.equal(clear.pillBlurPx, 2);
  assert.equal(clear.modalBlurPx, 18);
  assert.equal(clear.scrimBlurPx, 3);
  assert.equal(clear.saturatePct, 228);
  assert.equal(clear.modalAlphaDark, 0.42);
  assert.equal(clear.modalAlphaLight, 0.5);
  assert.equal(clear.pillRefractScalePx, 32);
  assert.equal(clear.windowRefractScalePx, 52);

  const mid = computeLiquidGlassTokens(50, false);
  assert.equal(mid.pillBlurPx, 9);
  assert.equal(mid.modalBlurPx, 25);
  assert.equal(mid.saturatePct, 196);

  const tinted = computeLiquidGlassTokens(100, false);
  assert.equal(tinted.pillBlurPx, 16);
  assert.equal(tinted.modalBlurPx, 32);
  assert.equal(tinted.scrimBlurPx, 8);
  assert.equal(tinted.saturatePct, 164);
  assert.equal(tinted.modalAlphaDark, 0.86);
  assert.equal(tinted.modalAlphaLight, 0.9);
  assert.equal(tinted.pillRefractScalePx, 10);
  assert.equal(tinted.windowRefractScalePx, 18);

  const solid = computeLiquidGlassTokens(32, true);
  assert.equal(solid.solid, true);
  assert.equal(solid.pillBlurPx, 0);
  assert.equal(solid.modalBlurPx, 0);
  assert.equal(solid.pillRefractScalePx, 0);
  assert.equal(solid.windowRefractScalePx, 0);
});

test("liquid-glass.css strictly places -webkit-backdrop-filter before backdrop-filter and protects L0 content", () => {
  const css = readFileSync(new URL("../src/styles/liquid-glass.css", import.meta.url), "utf8");
  assert.equal(
    /(?:^|\n)\s*backdrop-filter\s*:[^\n;]+;\s*\n\s*-webkit-backdrop-filter\s*:/m.test(css),
    false,
    "standard backdrop-filter must never precede -webkit-backdrop-filter",
  );
  assert.match(css, /\[data-lg-layer="content"\][\s\S]*backdrop-filter:\s*none\s*!important/);
  assert.match(css, /html\[data-lg-refract="ready"\]/);
  assert.match(css, /@media\s*\(prefers-reduced-transparency:\s*reduce\)/);
  // Full-App UI Kit surface coverage
  for (const cls of [
    ".lg-ambient",
    ".lg-topbar",
    ".lg-sidebar",
    ".lg-nav-item",
    ".lg-pill",
    ".lg-dock",
    ".lg-card",
    ".lg-card--refract",
    ".lg-popover",
    ".lg-toast",
    ".lg-scrim",
    ".lg-modal",
    ".lg-drawer",
    ".lg-btn",
    ".lg-segmented",
    ".lg-input",
    ".lg-badge",
    ".lg-slider",
  ]) {
    assert.ok(css.includes(cls), `liquid-glass.css must provide full-app surface class ${cls}`);
  }
});

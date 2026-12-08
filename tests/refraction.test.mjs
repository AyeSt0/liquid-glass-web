import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildLiquidGlassSvgMarkup,
  computeSnellDisplacementPixel,
  isChromiumBackdropSvgSupported,
  isLowMemoryQuery,
  LG_FILTER_PILL_ID,
  LG_FILTER_WINDOW_ID,
  shouldEnableLiquidRefraction,
  toNormalizedPillScale,
  toNormalizedWindowBlur,
  toNormalizedWindowScale,
} from "../src/core/refraction.ts";
import { computeLiquidGlassTokens } from "../src/core/tokens.ts";

test("computeSnellDisplacementPixel preserves exact neutral rgb(128,128,128) interior and bends outer bevel", () => {
  for (const [nx, ny] of [[0, 0], [0.4, -0.5], [-0.68, 0.68]]) {
    assert.deepEqual(computeSnellDisplacementPixel(nx, ny), { r: 128, g: 128, b: 128 });
  }
  const rightEdge = computeSnellDisplacementPixel(0.96, 0);
  assert.ok(rightEdge.r < 100);
  assert.equal(rightEdge.g, 128);

  const bottomEdge = computeSnellDisplacementPixel(0, 0.96);
  assert.equal(bottomEdge.r, 128);
  assert.ok(bottomEdge.g < 100);
});

test("buildLiquidGlassSvgMarkup enforces objectBoundingBox, sRGB, dual-zone feMerge, and normalized scales", () => {
  const clear = computeLiquidGlassTokens(0, false);
  const svg = buildLiquidGlassSvgMarkup("data:image/png;base64,AAAA", undefined, undefined, clear);
  assert.ok(svg.includes(`id="${LG_FILTER_PILL_ID}"`));
  assert.ok(svg.includes(`id="${LG_FILTER_WINDOW_ID}"`));
  assert.ok(svg.includes('filterUnits="objectBoundingBox"'));
  assert.ok(svg.includes('primitiveUnits="objectBoundingBox"'));
  assert.ok(svg.includes('x="0" y="0" width="1" height="1"'));
  assert.ok(svg.includes('color-interpolation-filters="sRGB"'));
  assert.ok(svg.includes('operator="in"'));
  assert.ok(svg.includes("<feMerge>"));
  assert.ok(svg.includes(`scale="${toNormalizedPillScale(32)}"`));
  assert.ok(svg.includes(`scale="${toNormalizedWindowScale(52)}"`));
  assert.ok(svg.includes(`stdDeviation="${toNormalizedWindowBlur(18)}"`));
});

test("engine detection and 5-way graceful degradation guards", () => {
  const chromeUa = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/134.0.0.0 Safari/537.36";
  const safariUa = "Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";
  const firefoxUa = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:135.0) Gecko/20100101 Firefox/135.0";

  assert.equal(isChromiumBackdropSvgSupported(chromeUa), true);
  assert.equal(isChromiumBackdropSvgSupported(safariUa), false);
  assert.equal(isChromiumBackdropSvgSupported(firefoxUa), false);
  assert.equal(isLowMemoryQuery("?lowmem=1"), true);
  assert.equal(isLowMemoryQuery("?foo=bar"), false);

  const mockDoc = (attrs) => ({
    documentElement: {
      hasAttribute: (k) => k in attrs,
      getAttribute: (k) => attrs[k] ?? null,
    },
  });
  const mockWin = (search = "", reduced = false) => ({
    location: { search },
    matchMedia: () => ({ matches: reduced }),
  });

  assert.equal(shouldEnableLiquidRefraction(mockWin(), mockDoc({ "data-lg-mode": "balanced" }), chromeUa), true);
  assert.equal(shouldEnableLiquidRefraction(mockWin(), mockDoc({ "data-lg-mode": "solid" }), chromeUa), false);
  assert.equal(shouldEnableLiquidRefraction(mockWin(), mockDoc({ "data-software-rendering": "true" }), chromeUa), false);
  assert.equal(shouldEnableLiquidRefraction(mockWin("?lowmem=1"), mockDoc({ "data-lg-mode": "balanced" }), chromeUa), false);
  assert.equal(shouldEnableLiquidRefraction(mockWin("", true), mockDoc({ "data-lg-mode": "ultra" }), chromeUa), false);
  assert.equal(shouldEnableLiquidRefraction(mockWin(), mockDoc({ "data-lg-mode": "balanced" }), safariUa), false);
});

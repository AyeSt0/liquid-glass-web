import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_FULL_APP_SELECTORS,
  mountFullAppLiquidGlass,
} from "../src/core/fullApp.ts";
import { GLASS_PRESETS } from "../src/core/tokens.ts";

test("DEFAULT_FULL_APP_SELECTORS covers all L0-L3 full-app surfaces", () => {
  for (const key of [
    "topbar",
    "sidebar",
    "pill",
    "card",
    "refractCard",
    "popover",
    "modal",
    "drawer",
    "scrim",
    "button",
    "input",
    "canvas",
  ]) {
    assert.equal(typeof DEFAULT_FULL_APP_SELECTORS[key], "string");
    assert.ok(DEFAULT_FULL_APP_SELECTORS[key].length > 0);
  }
});

test("mountFullAppLiquidGlass defaults to showcase (0% Clear) and transitions cleanly across presets", () => {
  const controller = mountFullAppLiquidGlass();
  assert.equal(controller.getTokens().tint, GLASS_PRESETS.showcase);
  assert.equal(controller.getTokens().tint, 0);
  assert.equal(controller.getTokens().solid, false);

  const balanced = controller.setPreset("balanced");
  assert.equal(balanced.tint, 24);
  assert.equal(balanced.solid, false);

  const solid = controller.setSolid(true);
  assert.equal(solid.solid, true);
  assert.equal(solid.windowRefractScalePx, 0);

  const crystal = controller.setPreset("crystal");
  assert.equal(crystal.tint, 8);
  assert.equal(crystal.solid, false);
  assert.equal(controller.refreshSurfaces(), 0);
  controller.destroy();
});

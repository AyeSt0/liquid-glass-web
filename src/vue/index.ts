/**
 * Lightweight Vue 3 composable adapter for `@ayest0/liquid-glass-web`.
 */
import { onMounted, onUnmounted, ref } from "vue";
import {
  computeLiquidGlassTokens,
  DEFAULT_GLASS_TINT,
  GLASS_PRESETS,
  mountFullAppLiquidGlass,
  mountLiquidGlass,
  type FullAppLiquidGlassConfig,
  type FullAppLiquidGlassController,
  type FullAppTheme,
  type GlassPresetName,
  type LiquidGlassController,
  type LiquidGlassTokens,
} from "../core/index.ts";

export interface UseLiquidGlassOptions {
  initialTint?: number;
  preset?: GlassPresetName;
  initialSolid?: boolean;
  /** Optional localStorage key (e.g. `"app-liquid-glass"`) to persist user slider state across reloads. */
  persistKey?: string;
}

export function useLiquidGlass(options: UseLiquidGlassOptions = {}) {
  const defaultTint = options.initialTint ?? (options.preset ? GLASS_PRESETS[options.preset] : DEFAULT_GLASS_TINT);
  const tint = ref(defaultTint);
  const solid = ref(Boolean(options.initialSolid));
  const tokens = ref<LiquidGlassTokens>(computeLiquidGlassTokens(tint.value, solid.value));
  let controller: LiquidGlassController | null = null;

  onMounted(() => {
    controller = mountLiquidGlass({
      tint: options.initialTint,
      preset: options.preset,
      solid: options.initialSolid,
      persistKey: options.persistKey,
    });
    const synced = controller.getTokens();
    tint.value = synced.tint;
    solid.value = synced.solid;
    tokens.value = synced;
  });

  onUnmounted(() => {
    controller?.destroy();
    controller = null;
  });

  const setTint = (nextTint: number) => {
    tint.value = nextTint;
    tokens.value = controller?.setTint(nextTint, solid.value) ?? computeLiquidGlassTokens(nextTint, solid.value);
  };

  const setPreset = (preset: GlassPresetName) => {
    const presetTint = GLASS_PRESETS[preset];
    tint.value = presetTint;
    solid.value = false;
    tokens.value = controller?.setPreset(preset) ?? computeLiquidGlassTokens(presetTint, false);
  };

  const setSolid = (nextSolid: boolean) => {
    solid.value = nextSolid;
    tokens.value = controller?.setSolid(nextSolid) ?? computeLiquidGlassTokens(tint.value, nextSolid);
  };

  return { tint, solid, tokens, setTint, setPreset, setSolid };
}

/**
 * One-call Vue 3 composable for Full-App Showcase Liquid Glass.
 */
export function useFullAppLiquidGlass(config: FullAppLiquidGlassConfig = {}) {
  const defaultTint = config.tint ?? GLASS_PRESETS[config.preset ?? "showcase"];
  const tint = ref(defaultTint);
  const solid = ref(Boolean(config.solid));
  const tokens = ref<LiquidGlassTokens>(computeLiquidGlassTokens(tint.value, solid.value));
  let controller: FullAppLiquidGlassController | null = null;

  onMounted(() => {
    controller = mountFullAppLiquidGlass(config);
    const synced = controller.getTokens();
    tint.value = synced.tint;
    solid.value = synced.solid;
    tokens.value = synced;
  });

  onUnmounted(() => {
    controller?.destroy();
    controller = null;
  });

  const setTint = (nextTint: number) => {
    tint.value = nextTint;
    tokens.value = controller?.setTint(nextTint, solid.value) ?? computeLiquidGlassTokens(nextTint, solid.value);
  };

  const setPreset = (preset: GlassPresetName) => {
    const presetTint = GLASS_PRESETS[preset];
    tint.value = presetTint;
    solid.value = false;
    tokens.value = controller?.setPreset(preset) ?? computeLiquidGlassTokens(presetTint, false);
  };

  const setSolid = (nextSolid: boolean) => {
    solid.value = nextSolid;
    tokens.value = controller?.setSolid(nextSolid) ?? computeLiquidGlassTokens(tint.value, nextSolid);
  };

  const setTheme = (theme: FullAppTheme) => controller?.setTheme(theme);
  const setAccent = (accent: string, accentForeground?: string) => controller?.setAccent(accent, accentForeground);

  return { tint, solid, tokens, setTint, setPreset, setSolid, setTheme, setAccent };
}

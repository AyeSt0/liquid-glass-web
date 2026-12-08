/**
 * Lightweight React adapter for `@ayest0/liquid-glass-web`.
 * Uses React 18+ hooks as an optional peerDependency with zero extra runtime overhead.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  computeLiquidGlassTokens,
  DEFAULT_GLASS_TINT,
  GLASS_PRESETS,
  mountLiquidGlass,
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
  const [tint, setTintState] = useState(defaultTint);
  const [solid, setSolidState] = useState(Boolean(options.initialSolid));
  const [tokens, setTokens] = useState<LiquidGlassTokens>(() =>
    computeLiquidGlassTokens(defaultTint, Boolean(options.initialSolid)),
  );
  const controllerRef = useRef<LiquidGlassController | null>(null);

  useEffect(() => {
    const controller = mountLiquidGlass({
      tint: options.initialTint,
      preset: options.preset,
      solid: options.initialSolid,
      persistKey: options.persistKey,
    });
    controllerRef.current = controller;
    const synced = controller.getTokens();
    setTintState(synced.tint);
    setSolidState(synced.solid);
    setTokens(synced);
    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
    // Mount once; subsequent slider changes flow through controllerRef at 60fps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setTint = useCallback(
    (nextTint: number) => {
      setTintState(nextTint);
      const next = controllerRef.current?.setTint(nextTint, solid) ?? computeLiquidGlassTokens(nextTint, solid);
      setTokens(next);
    },
    [solid],
  );

  const setPreset = useCallback((preset: GlassPresetName) => {
    const presetTint = GLASS_PRESETS[preset];
    setTintState(presetTint);
    setSolidState(false);
    const next = controllerRef.current?.setPreset(preset) ?? computeLiquidGlassTokens(presetTint, false);
    setTokens(next);
  }, []);

  const setSolid = useCallback(
    (nextSolid: boolean) => {
      setSolidState(nextSolid);
      const next = controllerRef.current?.setSolid(nextSolid) ?? computeLiquidGlassTokens(tint, nextSolid);
      setTokens(next);
    },
    [tint],
  );

  return { tint, solid, tokens, setTint, setPreset, setSolid };
}

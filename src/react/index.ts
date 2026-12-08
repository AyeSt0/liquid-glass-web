/**
 * Lightweight React adapter for `@ayest0/liquid-glass-web`.
 * Uses React 18+ hooks as an optional peerDependency with zero extra runtime overhead.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  computeLiquidGlassTokens,
  DEFAULT_GLASS_TINT,
  mountLiquidGlass,
  type LiquidGlassController,
  type LiquidGlassTokens,
} from "../core/index.ts";

export interface UseLiquidGlassOptions {
  initialTint?: number;
  initialSolid?: boolean;
}

export function useLiquidGlass(options: UseLiquidGlassOptions = {}) {
  const [tint, setTintState] = useState(options.initialTint ?? DEFAULT_GLASS_TINT);
  const [solid, setSolidState] = useState(Boolean(options.initialSolid));
  const [tokens, setTokens] = useState<LiquidGlassTokens>(() =>
    computeLiquidGlassTokens(options.initialTint ?? DEFAULT_GLASS_TINT, Boolean(options.initialSolid)),
  );
  const controllerRef = useRef<LiquidGlassController | null>(null);

  useEffect(() => {
    const controller = mountLiquidGlass({ tint, solid });
    controllerRef.current = controller;
    setTokens(controller.getTokens());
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

  const setSolid = useCallback(
    (nextSolid: boolean) => {
      setSolidState(nextSolid);
      const next = controllerRef.current?.setTint(tint, nextSolid) ?? computeLiquidGlassTokens(tint, nextSolid);
      setTokens(next);
    },
    [tint],
  );

  return { tint, solid, tokens, setTint, setSolid };
}

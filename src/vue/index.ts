/**
 * Lightweight Vue 3 composable adapter for `@ayest0/liquid-glass-web`.
 */
import { onMounted, onUnmounted, ref } from "vue";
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
  const tint = ref(options.initialTint ?? DEFAULT_GLASS_TINT);
  const solid = ref(Boolean(options.initialSolid));
  const tokens = ref<LiquidGlassTokens>(computeLiquidGlassTokens(tint.value, solid.value));
  let controller: LiquidGlassController | null = null;

  onMounted(() => {
    controller = mountLiquidGlass({ tint: tint.value, solid: solid.value });
    tokens.value = controller.getTokens();
  });

  onUnmounted(() => {
    controller?.destroy();
    controller = null;
  });

  const setTint = (nextTint: number) => {
    tint.value = nextTint;
    tokens.value = controller?.setTint(nextTint, solid.value) ?? computeLiquidGlassTokens(nextTint, solid.value);
  };

  const setSolid = (nextSolid: boolean) => {
    solid.value = nextSolid;
    tokens.value = controller?.setTint(tint.value, nextSolid) ?? computeLiquidGlassTokens(tint.value, nextSolid);
  };

  return { tint, solid, tokens, setTint, setSolid };
}

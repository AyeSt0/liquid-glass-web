/**
 * One-call Full-App Apple Liquid Glass Showcase Config & Drop-in Appearance Panel.
 *
 * Lets any existing Web / Electron / WebView2 / React / Vue application achieve
 * the complete README hero-showcase look across the entire UI shell (topbar,
 * sidebar, pills, cards, popovers, modals, drawers, controls, ambient backdrop,
 * and L0 media zero-blur guard) with a single configuration call.
 */

import {
  mountLiquidGlass,
  type LiquidGlassController,
  type MountLiquidGlassOptions,
} from "./refraction.ts";
import { GLASS_PRESETS, type GlassPresetName } from "./tokens.ts";

export interface FullAppSelectorMap {
  /** L1 top navigation bar / header */
  topbar?: string;
  /** L1 left/right sidebar rail */
  sidebar?: string;
  /** L1 floating search pill, command bar, or bottom dock */
  pill?: string;
  /** L2 standard dashboard / inspector cards */
  card?: string;
  /** L2 hero / featured cards with full Dual-Zone curved refraction */
  refractCard?: string;
  /** L2 popovers, dropdown menus, and toast notifications */
  popover?: string;
  /** L3 modal dialogs */
  modal?: string;
  /** L3 side drawers and bottom sheets */
  drawer?: string;
  /** L3 modal/drawer dim backdrop scrim */
  scrim?: string;
  /** Interactive glass buttons */
  button?: string;
  /** Interactive glass inputs / search boxes */
  input?: string;
  /** L0 primary media/canvas/3D viewports protected from blur */
  canvas?: string;
}

export const DEFAULT_FULL_APP_SELECTORS: Required<FullAppSelectorMap> = {
  topbar: "header[data-lg-auto], .app-header, .topbar",
  sidebar: "aside[data-lg-auto], .app-sidebar, .sidebar",
  pill: ".glass-dock, .floating-pill, .command-pill, .search-pill",
  card: ".glass-card, .bento-card, .inspector-card",
  refractCard: ".hero-card, .featured-card, [data-lg-refract-card]",
  popover: ".glass-popover, .dropdown-menu, [role='menu'], .toast-card",
  modal: "[role='dialog']:not(.lg-drawer), .modal-shell, .dialog-shell",
  drawer: ".drawer-shell, .sheet-shell",
  scrim: ".glass-scrim, .modal-backdrop, .dialog-overlay",
  button: ".glass-btn",
  input: ".glass-input",
  canvas: "video, canvas, [data-lg-layer='content']",
};

const SELECTOR_TO_CLASS: ReadonlyArray<readonly [keyof FullAppSelectorMap, string]> = [
  ["topbar", "lg-topbar"],
  ["sidebar", "lg-sidebar"],
  ["pill", "lg-pill"],
  ["card", "lg-card"],
  ["refractCard", "lg-card--refract"],
  ["popover", "lg-popover"],
  ["modal", "lg-modal"],
  ["drawer", "lg-drawer"],
  ["scrim", "lg-scrim"],
  ["button", "lg-btn"],
  ["input", "lg-input"],
  ["canvas", "lg-canvas"],
];

export type FullAppTheme = "dark" | "light" | "auto";

export interface FullAppLiquidGlassConfig extends MountLiquidGlassOptions {
  /**
   * Theme mode: `"dark"` adds `.dark` + `data-theme="dark"`, `"light"` removes `.dark` + sets `data-theme="light"`,
   * `"auto"` (default) preserves your app's existing theme attributes.
   */
  theme?: FullAppTheme;
  /** Brand accent color (CSS color string, e.g. `"#f59e0b"` or `"#3b82f6"`). */
  accent?: string;
  /** Foreground text color on accent buttons/segments (default `"#111827"`). */
  accentForeground?: string;
  /**
   * When `true` (default), adds `.lg-ambient` to `document.body` so glass surfaces
   * always have rich depth and luminance gradients behind them to refract.
   */
  ambientBackdrop?: boolean;
  /**
   * Selector map to automatically upgrade existing app surfaces to Liquid Glass classes.
   * Pass `false` to manage `.lg-*` classes manually in JSX/HTML.
   */
  selectors?: FullAppSelectorMap | false;
  /** Watch dynamic DOM changes (React/Vue portals, modals, drawers) with MutationObserver (default `true`). */
  watchDom?: boolean;
}

export interface FullAppLiquidGlassController extends LiquidGlassController {
  setTheme(theme: FullAppTheme): void;
  setAccent(accent: string, accentForeground?: string): void;
  refreshSurfaces(): number;
}

/**
 * Applies `.lg-*` classes to matching elements within `root`. Returns count of newly upgraded elements.
 */
export function applyFullAppSelectors(
  selectors: FullAppSelectorMap,
  root: ParentNode | null = typeof document !== "undefined" ? document : null,
): number {
  if (!root) return 0;
  let count = 0;
  for (const [key, className] of SELECTOR_TO_CLASS) {
    const query = selectors[key];
    if (!query) continue;
    try {
      const nodes = root.querySelectorAll(query);
      for (const node of nodes) {
        if (node instanceof Element && !node.classList.contains(className)) {
          node.classList.add(className);
          count += 1;
        }
      }
    } catch {
      // ignore invalid custom selector syntax safely
    }
  }
  return count;
}

function applyThemeToRoot(theme: FullAppTheme, doc: Document): void {
  const el = doc.documentElement;
  if (theme === "dark") {
    el.classList.add("dark");
    el.setAttribute("data-theme", "dark");
  } else if (theme === "light") {
    el.classList.remove("dark");
    el.setAttribute("data-theme", "light");
  }
}

/**
 * One-call Full-App Showcase initializer matching the README hero screenshots 1:1.
 * Defaults to `preset: "showcase"` (`tint: 0% Clear`) + `ambientBackdrop: true` + live DOM selector binding.
 */
export function mountFullAppLiquidGlass(
  config: FullAppLiquidGlassConfig = {},
): FullAppLiquidGlassController {
  const base = mountLiquidGlass({
    tint: config.tint,
    preset: config.tint === undefined ? (config.preset ?? "showcase") : undefined,
    solid: config.solid,
    persistKey: config.persistKey,
  });

  const mergedSelectors: FullAppSelectorMap | null =
    config.selectors === false
      ? null
      : { ...DEFAULT_FULL_APP_SELECTORS, ...(config.selectors ?? {}) };

  const addedAmbient = Boolean(config.ambientBackdrop ?? true);
  let observer: MutationObserver | null = null;
  let scheduled = false;

  const setTheme = (theme: FullAppTheme) => {
    if (typeof document === "undefined") return;
    applyThemeToRoot(theme, document);
  };

  const setAccent = (accent: string, accentForeground?: string) => {
    if (typeof document === "undefined") return;
    document.documentElement.style.setProperty("--lg-accent", accent);
    if (accentForeground) {
      document.documentElement.style.setProperty("--lg-accent-fg", accentForeground);
    }
  };

  const refreshSurfaces = () => {
    if (!mergedSelectors || typeof document === "undefined") return 0;
    return applyFullAppSelectors(mergedSelectors, document);
  };

  if (typeof document !== "undefined") {
    if (config.theme && config.theme !== "auto") {
      setTheme(config.theme);
    }
    if (config.accent) {
      setAccent(config.accent, config.accentForeground);
    }
    if (addedAmbient && document.body) {
      document.body.classList.add("lg-ambient");
    }
    refreshSurfaces();

    if (mergedSelectors && (config.watchDom ?? true) && typeof MutationObserver !== "undefined" && document.body) {
      observer = new MutationObserver(() => {
        if (scheduled) return;
        scheduled = true;
        queueMicrotask(() => {
          scheduled = false;
          refreshSurfaces();
        });
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  return {
    ...base,
    setTheme,
    setAccent,
    refreshSurfaces,
    destroy() {
      observer?.disconnect();
      observer = null;
      if (addedAmbient && typeof document !== "undefined" && document.body) {
        document.body.classList.remove("lg-ambient");
      }
      base.destroy();
    },
  };
}

export interface LiquidGlassPanelOptions {
  /** UI language for built-in labels (`"zh"` or `"en"`, default `"zh"`). */
  lang?: "zh" | "en";
  /** Include Light / Dark theme segmented switch (default `true`). */
  showThemeToggle?: boolean;
}

/**
 * Creates a ready-to-mount Apple-style Liquid Glass Appearance Settings Panel
 * (matching the README hero screenshot) with zero external UI library dependencies.
 */
export function createLiquidGlassPanel(
  controller: Pick<FullAppLiquidGlassController, "getTokens" | "setTint" | "setPreset" | "setSolid"> &
    Partial<Pick<FullAppLiquidGlassController, "setTheme">>,
  options: LiquidGlassPanelOptions = {},
): HTMLElement {
  const isZh = (options.lang ?? "zh") === "zh";
  const showTheme = options.showThemeToggle ?? true;
  const panel = document.createElement("section");
  panel.className = "lg-card";
  panel.style.padding = "18px 20px";
  panel.style.display = "flex";
  panel.style.flexDirection = "column";
  panel.style.gap = "14px";

  const labels = isZh
    ? {
        title: "液态玻璃材质",
        subtitle: "外圈 5.5% 曲面玻璃镜头折射 + 内核 89% 柔和散景",
        presets: [
          ["showcase", "配图 0%"],
          ["crystal", "晶透 8%"],
          ["balanced", "平衡 24%"],
          ["frosted", "磨砂 72%"],
        ] as ReadonlyArray<readonly [GlassPresetName, string]>,
        sliderTitle: "连续透明度（通透 Clear ↔ 磨砂 Tinted）",
        clear: "通透",
        tinted: "磨砂",
        theme: "外观主题",
        light: "浅色",
        dark: "深色",
        solid: "实心无障碍模式（降低透明度）",
      }
    : {
        title: "Liquid Glass Material",
        subtitle: "Outer 5.5% curved glass lens refraction + inner 89% frosted bokeh",
        presets: [
          ["showcase", "Showcase 0%"],
          ["crystal", "Crystal 8%"],
          ["balanced", "Balanced 24%"],
          ["frosted", "Frosted 72%"],
        ] as ReadonlyArray<readonly [GlassPresetName, string]>,
        sliderTitle: "Continuous Transparency (Clear ↔ Tinted)",
        clear: "Clear",
        tinted: "Tinted",
        theme: "Color Theme",
        light: "Light",
        dark: "Dark",
        solid: "Solid Accessibility Fallback",
      };

  const tk = controller.getTokens();
  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
      <div>
        <div style="font-size:15px;font-weight:700">${labels.title}</div>
        <div style="font-size:12px;opacity:0.74;margin-top:2px">${labels.subtitle}</div>
      </div>
      <span class="lg-badge" data-lg-readout>${tk.solid ? "Solid" : `${tk.tint}%`}</span>
    </div>
    <div class="lg-segmented" style="flex-wrap:wrap" data-lg-presets>
      ${labels.presets
        .map(
          ([key, text]) =>
            `<button type="button" data-preset="${key}" class="${!tk.solid && tk.tint === GLASS_PRESETS[key] ? "is-active" : ""}">${text}</button>`,
        )
        .join("")}
    </div>
    <div style="display:flex;flex-direction:column;gap:8px">
      <div style="font-size:12.5px;font-weight:600">${labels.sliderTitle}</div>
      <div style="display:flex;align-items:center;gap:10px">
        <span style="font-size:12px;opacity:0.78">${labels.clear}</span>
        <input class="lg-slider" data-lg-range type="range" min="0" max="100" value="${tk.tint}" style="flex:1" />
        <span style="font-size:12px;opacity:0.78">${labels.tinted}</span>
      </div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      ${
        showTheme && controller.setTheme
          ? `<div style="display:flex;align-items:center;gap:8px"><span style="font-size:12.5px;font-weight:600">${labels.theme}</span><div class="lg-segmented" data-lg-theme><button type="button" data-theme-val="light">${labels.light}</button><button type="button" data-theme-val="dark">${labels.dark}</button></div></div>`
          : ""
      }
      <label style="display:inline-flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer">
        <input type="checkbox" data-lg-solid ${tk.solid ? "checked" : ""} />
        <span>${labels.solid}</span>
      </label>
    </div>
  `;

  const readout = panel.querySelector("[data-lg-readout]") as HTMLElement | null;
  const range = panel.querySelector("[data-lg-range]") as HTMLInputElement | null;
  const solidBox = panel.querySelector("[data-lg-solid]") as HTMLInputElement | null;
  const presetBtns = Array.from(panel.querySelectorAll<HTMLButtonElement>("[data-preset]"));

  const syncUi = () => {
    const cur = controller.getTokens();
    if (readout) readout.textContent = cur.solid ? "Solid" : `${cur.tint}%`;
    if (range) range.value = String(cur.tint);
    if (solidBox) solidBox.checked = cur.solid;
    presetBtns.forEach((btn) => {
      const p = btn.dataset.preset as GlassPresetName;
      btn.classList.toggle("is-active", !cur.solid && cur.tint === GLASS_PRESETS[p]);
    });
  };

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      controller.setPreset(btn.dataset.preset as GlassPresetName);
      syncUi();
    });
  });

  range?.addEventListener("input", () => {
    controller.setTint(Number(range.value), false);
    syncUi();
  });

  solidBox?.addEventListener("change", () => {
    controller.setSolid(Boolean(solidBox.checked));
    syncUi();
  });

  panel.querySelectorAll<HTMLButtonElement>("[data-theme-val]").forEach((btn) => {
    btn.addEventListener("click", () => {
      controller.setTheme?.(btn.dataset.themeVal as FullAppTheme);
    });
  });

  return panel;
}

<div align="center">

# liquid-glass-web

**零依赖苹果液态玻璃（Apple Liquid Glass · iOS 26 / macOS Tahoe）双区光学折射 SVG 引擎 — 面向 Web、Electron 与 WebView2 桌面应用。**

[![CI](https://github.com/AyeSt0/liquid-glass-web/actions/workflows/ci.yml/badge.svg)](https://github.com/AyeSt0/liquid-glass-web/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/runtime%20deps-0-10b981.svg)](#快速上手)
[![Chromium Verified](https://img.shields.io/badge/Chromium%20%2F%20Skia-objectBoundingBox%20实机验证-38bdf8.svg)](#为什么需要-liquid-glass-web)
[![Adapters](https://img.shields.io/badge/框架适配-Vanilla%20%C2%B7%20React%20%C2%B7%20Vue%203-6366f1.svg)](#快速上手)

<p>
  <strong>简体中文</strong> &nbsp;|&nbsp;
  <a href="./README.en.md">English</a> &nbsp;|&nbsp;
  <a href="./docs/FULL-INTEGRATION-GUIDE.md">全量整站接入指南（必读）</a> &nbsp;|&nbsp;
  <a href="./docs/SPEC.md">完整工程规范（SPEC）</a> &nbsp;|&nbsp;
  <a href="./demo/index.html">本地交互演练场</a>
</p>

<br />

<img src="./docs/assets/zh/hero-showcase.png" alt="liquid-glass-web 深色模式双区液态玻璃实机渲染效果" width="100%" />

<sub>Headless Chromium 实机像素截图（零 PS、零 WebGL）：L3 双区大弹窗（外圈 5.5% 曲面玻璃弯折 + 内核 89% 等比柔和散景）与 L1 悬浮胶囊浮于 L0 锐利内容层之上。</sub>

</div>

---

## 核心特性

- **双区光学折射引擎（`objectBoundingBox`）** — 将任意尺寸的弹窗/面板物理拆分为 **外圈 5.5% 曲面玻璃边缘**（斯涅尔定律真实折射 + 细微 R/G/B 色散）与 **内核 89% 均匀柔和磨砂散景**，既呈现标志性的果味曲面弯折，又确保正文与控件 100% 清晰无重影。
- **零 WebGL、零第三方运行时依赖** — 纯 TypeScript + HTML5 Canvas 位移贴图生成 + 内联 SVG `<filter>` + CSS 变量。冷启动 `< 3 ms`，由浏览器 GPU 合成线程 60fps 驱动。
- **`0% Clear ↔ 100% Tinted` 连续无级插值** — 仅通过一个 `tint ∈ [0, 100]` 标量，即可 60fps 同步驱动折射幅度、内核模糊度、饱和度、深浅双色径向背景不透明度与边缘高光强度。
- **严格遵循 L0–L3 材质层级** — 贯彻 Apple WWDC25 HIG 铁律：**液态玻璃只允许出现在导航、悬浮胶囊与模态弹窗（L1–L3）**，**L0 核心内容层**（视频画布、时间轴、节点编辑区、3D 视口）永久保持零模糊。
- **5 路自动无障碍降级** — 面对 Safari/Firefox、手动 `solid` 实心模式、`prefers-reduced-transparency: reduce`、`forced-colors: active` 或 `prefers-reduced-motion: reduce` 时，自动优雅回退为纯净毛玻璃或高对比实心表面。
- **全框架即插即用** — 内置 **Vanilla JS/TS**、**React 18+（`useLiquidGlass`）** 与 **Vue 3（`useLiquidGlass`）** 原生 ESM 适配。

---

## 为什么需要 `liquid-glass-web`？

市面上大多数 Web SVG 液态玻璃示例只在 `40×40` 小图标或小按钮上表现良好，**一旦放到真实桌面/Web 应用的 `800×560` 大弹窗上，在 Chromium / Electron / WebView2 中立刻彻底翻车**。

根因非常隐蔽：SVG `<filter>` 默认使用 `primitiveUnits="userSpaceOnUse"`。当隐藏的宿主 `<svg>` 尺寸为 `0×0` 时，`<feImage width="100%" height="100%">` 会按 `0×0` 解析，导致位移贴图在整张弹窗上畸变拉伸，将 RGB 色散重影直接糊在正文中间，同时边缘弯曲折射完全消失。

`liquid-glass-web` 通过 `filterUnits="objectBoundingBox"` + `primitiveUnits="objectBoundingBox"` + `color-interpolation-filters="sRGB"` + 径向 `feComposite` 边缘遮罩从底层根治了这一缺陷：

<div align="center">
  <img src="./docs/assets/zh/bug-fix-comparison.png" alt="修复前后对比：userSpaceOnUse 中心色散重影 vs objectBoundingBox 双区光学折射" width="100%" />
  <sub>左图：默认 <code>userSpaceOnUse</code> 在大弹窗中央造成严重 RGB 彩色重影且无边缘折射。右图：<code>liquid-glass-web</code> 双区引擎将曲面折射精准锁定在外圈 5.5% 玻璃唇边，内核 89% 丝滑通透、文字锐利易读。</sub>
</div>

---

## 实机效果一览

### `0% Clear ↔ 100% Tinted` 连续光学插值对比

单滑块无缝过渡：从极致通透的 `0% Clear` 晶体折射，到日常办公黄金平衡点 `32% Default`，再到高对比度磨砂 `100% Tinted`：

<div align="center">
  <img src="./docs/assets/zh/clear-vs-tinted-compare.png" alt="0% Clear、32% 默认平衡、100% Tinted 三档实机对比" width="100%" />
</div>

### 深浅主题自适应（Light / Dark）

基于中心径向渐变可读性遮罩 + 双色物理镜面高光边（Specular Rim），无论在明亮日间界面还是深色剪辑/专业工作台下，均保持 Apple 原生级质感与 WCAG 可读性：

<div align="center">
  <img src="./docs/assets/zh/light-mode-showcase.png" alt="liquid-glass-web 浅色模式实机渲染效果" width="100%" />
</div>

---

## 双区光学滤镜架构

```mermaid
flowchart LR
    BG["SourceGraphic<br/>（实时背景画面）"] --> Z1["Zone A · 内核 89%<br/>feGaussianBlur（等比圆形散景）"]
    BG --> R["R 通道<br/>scale × 1.17"]
    BG --> G["G 通道<br/>scale × 1.00"]
    BG --> B["B 通道<br/>scale × 0.83"]
    MAP["Canvas 斯涅尔位移图<br/>feImage（1×1 归一化）"] --> R & G & B
    R & G & B --> CHROMA["Screen 滤色合成<br/>三通道色散折射"]
    MASK["feImage 边缘遮罩<br/>外圈 5.5% 曲面唇边"] --> COMP["feComposite (in)"]
    CHROMA --> COMP
    Z1 --> MERGE["feMerge<br/>双区液态玻璃最终输出"]
    COMP --> MERGE
```

### L0–L3 全站液态玻璃组件清单（v1.1 Full-App UI Kit）

> **⚠️ 避免「只改弹窗的半吊子接入」**：要完整复刻上方配图的整站果味液态玻璃观感，请直接全量套用下方内置 UI Kit，并参阅 [**全量整站接入指南（含 AI 一键全量迁移指令）**](./docs/FULL-INTEGRATION-GUIDE.md)。

| 层级 | 适用区域 | 材质策略 | 内置 CSS 样式类 |
| :--- | :--- | :--- | :--- |
| **L0 环境光 & 内容视口** | 根背景环境光 / 视频、画布、3D 视口 | 根部配柔和环境光供折射；**仅纯媒体视口严格零模糊** | `.lg-ambient`（环境光）<br>`.lg-canvas`、`[data-lg-layer="content"]`（零模糊保护） |
| **L1 整站主框架与胶囊** | 顶栏、侧边栏、激活导航项、悬浮搜索胶囊、底部 Dock | 顶栏/侧边栏通透镜面磨砂；胶囊/Dock 激活 `#lg-refract-pill` 弯曲折射 | `.lg-topbar`、`.lg-sidebar`、`.lg-nav-item.is-active`、`.lg-pill`、`.lg-dock` |
| **L2 卡片、浮层与控件** | 仪表盘/Bento 卡片、属性面板、气泡、Toast、按钮、分段控件、输入框 | 同心圆角 + 镜面唇边 + 弹簧微交互；重点卡片与浮层激活 `#lg-refract-window` | `.lg-card`、`.lg-card--refract`、`.lg-popover`、`.lg-toast`、`.lg-btn`、`.lg-segmented`、`.lg-input`、`.lg-badge`、`.lg-slider` |
| **L3 模态弹窗与抽屉** | 设置中心、确认对话框、侧边抽屉、底部 Sheet | **双区大窗光学折射**（`#lg-refract-window`）+ `.lg-scrim` 柔雾遮罩 | `.lg-scrim` + `.lg-modal` / `.lg-drawer` / `.lg-sheet` |

---

## 快速上手

### 0. 一键复刻配图全量效果（推荐 · Full-App Showcase 配置）

如果你想在现有项目里 **直接实现上方配图中的整站液态玻璃效果**（而不是只给几个弹窗加模糊），只需在应用入口调用一次 `mountFullAppLiquidGlass`（React/Vue 用 `useFullAppLiquidGlass`）：它会自动注入双区光学滤镜、开启根部双主题环境光衬底，并通过内置 `MutationObserver` 自动为顶栏、侧边栏、胶囊、卡片、气泡、动态弹窗与抽屉挂载 `.lg-*` 样式类，同时保护 L0 视频/画布零模糊。

```ts
import "@ayest0/liquid-glass-web/styles.css";
import {
  mountFullAppLiquidGlass,
  createLiquidGlassPanel,
} from "@ayest0/liquid-glass-web";

// 1 行启动「配图同款」全量液态玻璃配置
const glass = mountFullAppLiquidGlass({
  preset: "showcase",       // "showcase"(0% 配图同款) | "crystal"(8%) | "balanced"(24%) | "frosted"(72%)
  theme: "auto",            // "dark" | "light" | "auto"（自动跟随页面 html.dark / data-theme）
  accent: "#f59e0b",        // 品牌强调色（自动驱动选中胶囊、滑块与主按钮高光）
  ambientBackdrop: true,    // 自动给 body 开启双主题柔和环境光，确保玻璃边缘有光影可折射
  persistKey: "app-lg-v1",  // 自动持久化用户调节的 0–100% 透明度与实心无障碍模式
  watchDom: true,           // 自动监听 React/Vue 动态打开的弹窗、抽屉、气泡并挂载折射
  // 把你现有项目的选择器映射过来（缺省已内置常见类名）
  selectors: {
    topbar: "header, .app-header, .topbar",
    sidebar: "aside, .app-sidebar, .sidebar",
    pill: ".search-pill, .glass-dock, .floating-pill",
    card: ".card, .bento-card, .panel",
    refractCard: ".hero-card, .featured-card",
    popover: ".popover, .dropdown-menu, [role='menu'], .toast",
    modal: "[role='dialog'], .modal-shell, .dialog-shell",
    drawer: ".drawer-shell, .sheet-shell",
    scrim: ".modal-backdrop, .glass-scrim, .dialog-overlay",
    canvas: "video, canvas, [data-lg-layer='content']", // L0 媒体视口零模糊保护
  },
});

// （可选）1 行挂载配图同款「液态玻璃外观设置面板」（含 4 档预设 + 0–100% 滑块 + 深浅主题 + 实心开关）
settingsContainer.appendChild(createLiquidGlassPanel(glass, { lang: "zh" }));
```

React 18+ / Vue 3 同款一行全量接入：

```tsx
// React: import { useFullAppLiquidGlass } from "@ayest0/liquid-glass-web/react";
// Vue 3: import { useFullAppLiquidGlass } from "@ayest0/liquid-glass-web/vue";
const { tint, setTint, setPreset, setSolid, setTheme } = useFullAppLiquidGlass({
  preset: "showcase",
  ambientBackdrop: true,
  persistKey: "app-lg-v1",
  selectors: { topbar: ".topbar", sidebar: ".sidebar", card: ".card", modal: ".modal-shell" },
});
```

| 配置项 | 类型 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- |
| `preset` | `"showcase" \| "crystal" \| "balanced" \| "frosted"` | `"showcase"` (`0%`) | 快捷光学档位：`showcase(0%)` 为配图同款极致通透，`crystal(8%)`、`balanced(24%)`、`frosted(72%)` |
| `tint` | `number` (`0..100`) | 由 `preset` 决定 | 显式指定初始透明度，优先级高于 `preset` |
| `theme` | `"dark" \| "light" \| "auto"` | `"auto"` | 指定或自动跟随现有主题类名（`html.dark` / `data-theme="dark"`） |
| `accent` | `string` | `"#f59e0b"` | 品牌强调色（映射到 `--lg-accent`） |
| `ambientBackdrop` | `boolean` | `true` | 自动给 `<body>` 挂载 `.lg-ambient` 双主题柔和环境光 |
| `persistKey` | `string` | `undefined` | 开启后自动在 `localStorage` 记忆用户滑块与无障碍模式 |
| `selectors` | `FullAppSelectorMap \| false` | 内置常用映射 | 将现有项目组件选择器自动升级为 `.lg-*` 材质类；传 `false` 则完全手动写类名 |
| `watchDom` | `boolean` | `true` | 开启 `MutationObserver` 自动追踪动态挂载的弹窗/抽屉/菜单 |

---

### 1. 手动精细接入（Vanilla JS / TypeScript）

```ts
import "@ayest0/liquid-glass-web/styles.css";
import { mountLiquidGlass } from "@ayest0/liquid-glass-web";

// 挂载内联 SVG 光学滤镜并向 <html> 写入 CSS 变量
// preset 支持："crystal" (8% 极致果味通透) | "balanced" (24% 日常平衡) | "frosted" (72% 高对比磨砂)
const glass = mountLiquidGlass({
  preset: "crystal",
  persistKey: "app-liquid-glass",
});

// 绑定 0–100 透明度滑块，60fps 无级调节（自动持久化到 localStorage）
slider.addEventListener("input", (e) => {
  glass.setTint(Number((e.target as HTMLInputElement).value));
});

// 一键切换预设或无障碍实心模式
glass.setPreset("balanced");
glass.setSolid(true);

// 卸载清理
// glass.destroy();
```

在 HTML 中应用材质类：

```html
<!-- L0 内容层：永久零模糊保护 -->
<main class="lg-canvas">...</main>

<!-- L1 悬浮液态玻璃胶囊 -->
<div class="lg-pill">搜索命令、材质参数… ⌘K</div>

<!-- L3 双区液态玻璃弹窗 -->
<div class="lg-scrim">
  <section class="lg-modal">...</section>
</div>
```

### 2. React 18+ 适配器

```tsx
import "@ayest0/liquid-glass-web/styles.css";
import { useLiquidGlass } from "@ayest0/liquid-glass-web/react";

export function AppearancePanel() {
  const { tint, solid, setTint, setPreset, setSolid } = useLiquidGlass({
    preset: "crystal",
    persistKey: "app-liquid-glass",
  });

  return (
    <div className="lg-modal p-6">
      <div className="lg-segmented">
        <button type="button" onClick={() => setPreset("crystal")}>通透</button>
        <button type="button" onClick={() => setPreset("balanced")}>平衡</button>
        <button type="button" onClick={() => setPreset("frosted")}>磨砂</button>
      </div>
      <label>
        通透 ↔ 磨砂（{tint}%）
        <input
          className="lg-slider"
          type="range"
          min={0}
          max={100}
          value={tint}
          onChange={(e) => setTint(Number(e.target.value))}
        />
      </label>
      <button className="lg-btn" type="button" onClick={() => setSolid(!solid)}>
        {solid ? "关闭实心模式" : "开启实心模式"}
      </button>
    </div>
  );
}
```

### 3. Vue 3 组合式 API 适配器

```vue
<script setup lang="ts">
import "@ayest0/liquid-glass-web/styles.css";
import { useLiquidGlass } from "@ayest0/liquid-glass-web/vue";

const { tint, setTint } = useLiquidGlass({ initialTint: 32 });
</script>

<template>
  <section class="lg-modal">
    <input
      type="range"
      min="0"
      max="100"
      :value="tint"
      @input="setTint(Number(($event.target as HTMLInputElement).value))"
    />
  </section>
</template>
```

### 4. 本地运行单测与交互演练场

```bash
# 运行全部单元测试（Node 22+ 原生 TypeScript Runner，零外部依赖）
npm test

# 直接在 Chrome / Edge 中打开交互演示页
# 支持 URL 参数：?lang=zh|en、?theme=dark|light、?tint=0..100、?view=hero|compare|bugfix
start demo/index.html

# 使用本机 Edge/Chrome Headless 一键重新渲染全部 8 张中英实机截图
npm run demo:screenshots
```

---

## 连续光学插值公式表（`t = tint / 100`）

全部视觉变量均由纯函数 `computeLiquidGlassTokens(tint, solid)` 确定性计算：

| 参数 | CSS 变量 | `0%` Clear | `32%` 默认 | `100%` Tinted | 计算公式 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| 胶囊模糊度 | `--lg-pill-blur` | `4.4px` | `6.48px` | `10.9px` | `4.4 + 6.5t` |
| 弹窗内核模糊 | `--lg-modal-blur` | `18.0px` | `22.48px` | `32.0px` | `18 + 14t` |
| 遮罩背景模糊 | `--lg-scrim-blur` | `3.0px` | `4.6px` | `8.0px` | `3 + 5t` |
| 背景饱和度 | `--lg-sat` | `226%` | `208%` | `170%` | `226 - 56t` |
| 弹窗填充不透明度（深色） | `--lg-modal-alpha-dark` | `0.42` | `0.561` | `0.86` | `0.42 + 0.44t` |
| 弹窗填充不透明度（浅色） | `--lg-modal-alpha-light` | `0.48` | `0.628` | `0.94` | `0.48 + 0.46t` |
| 边缘高光（深色） | `--lg-rim-alpha-dark` | `0.42` | `0.356` | `0.22` | `0.42 - 0.20t` |
| 胶囊折射比例 | SVG `scale` | `0.0680` | `0.0566` | `0.0324` | `(px / 44) × 0.068` |
| 弹窗折射比例 | SVG `scale` | `0.0480` | `0.0378` | `0.0166` | `(px / 52) × 0.048` |

---

## 7 条血泪工程铁律（Chromium / Skia & 打包避坑指南）

1. **必须显式声明 `filterUnits="objectBoundingBox"` 与 `primitiveUnits="objectBoundingBox"`**，且所有 `<feImage>` 必须设置 `x="0" y="0" width="1" height="1" preserveAspectRatio="none"`。
2. **必须声明 `color-interpolation-filters="sRGB"`** — 否则位移贴图的中性零位移通道 `128/255` 在默认 `linearRGB` 下会产生偏移，导致整张背景画面漂移。
3. **严禁在 `backdrop-filter: url(#lg-refract-window)` 前叠加 CSS `blur(...)`** — Chromium/Skia 会先模糊再折射，把锐利的曲面边缘完全糊掉。内核散景必须由 SVG 内部的 Zone A 完成。
4. **`-webkit-backdrop-filter` 必须严格写在 `backdrop-filter` 之前** — Safari 不支持 `backdrop-filter: url(#svg)`，靠前置 `-webkit-backdrop-filter: blur(...)` 平滑降级；若顺序颠倒还会被 LightningCSS/Vite 优化器误删。
5. **宽屏弹窗必须补偿散景宽高比** — 在 `objectBoundingBox` 下，`16:10` 弹窗横向跨度大于纵向，采用 `stdDeviation="(blur × 0.00083) (blur × 0.00133)"` 才能维持等比圆形散景。
6. **严禁污染 L0 核心内容区** — 视频播放、画布、时间轴、3D 渲染窗口必须保持 `.lg-canvas` 零模糊保护。
7. **无障碍退化必须零配置生效** — 系统开启“降低透明度 / 高对比度 / 减弱动态效果”或用户切至 `solid` 模式时，自动退化为高对比实心面。

---

## 浏览器与桌面端兼容性矩阵

| 引擎 / 运行时 | 渲染模式 | 说明 |
| :--- | :--- | :--- |
| **Chrome / Edge ≥ 118** | 完整双区 SVG 光学折射 | 自动激活 `data-lg-refract="ready"` |
| **Electron（Chromium）** | 完整双区 SVG 光学折射 | Windows / macOS 桌面端生产验证 |
| **Tauri / WebView2（Windows）** | 完整双区 SVG 光学折射 | GPU 硬件合成 `backdrop-filter` |
| **Safari / WebKit** | 优雅毛玻璃降级 | 自动回退纯净 `-webkit-backdrop-filter` |
| **Firefox** | 优雅毛玻璃降级 | 自动回退纯净 `backdrop-filter` |
| **降低透明度 / 实心模式** | 高对比实心表面 | 零模糊，极致可读性 |

---

## 参考规范与致谢

- **Apple Human Interface Guidelines — Materials / Liquid Glass**（iOS 26 / iPadOS 26 / macOS Tahoe 26）
- **WWDC25 Session 219** — *Meet Liquid Glass*（L0–L3 分层、Clear/Tinted 自适应、高光边缘）
- **WWDC25 Session 323** — *Build a SwiftUI app with the new design*（同心圆角阶梯、悬浮导航 chrome）
- **开源社区光学研究致谢** — 斯涅尔定律 SVG 位移贴图思路参考自 [kube.io — Liquid Glass in the Browser](https://kube.io/blog/liquid-glass-css-svg/)、`archisvaze/liquid-glass`、`rdev/liquid-glass-react` 与 `dash-liquid-glass`，并在此基础上攻克了 Chromium 大弹窗 `objectBoundingBox` 双区合成难题。

---

## 开源协议

[MIT](./LICENSE) © 2026 AyeSt0

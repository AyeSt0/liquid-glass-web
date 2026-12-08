# 全量接入指南（Full-App Liquid Glass Adoption Standard）

> **致所有开发者与 AI 编程助手**：接入 `@ayest0/liquid-glass-web` 时，**禁止只给 2~3 个弹窗挂上滤镜就草草收工**！
> 若想实现 `README.md` 顶部配图中的 **完整 Apple iOS 26 / macOS Tahoe 整站液态玻璃质感**，必须按本清单完成 **全部 9 项界面与交互覆盖**。

---

## 为什么「只改弹窗」看起来不像配图？

1. **缺少环境光画布（`.lg-ambient`）**：如果页面底色是纯黑 `#000` 或纯白 `#fff` 死板背景，玻璃边缘没有任何色彩与光线梯度可折射，肉眼看起来就只是普通半透明黑框。
2. **只覆盖了弹窗，没覆盖主界面框架**：用户 90% 的时间停留在主界面（顶栏、侧边栏、导航胶囊、仪表盘卡片、工具条、输入框、按钮），如果主界面仍是传统扁平不透明色块，只有点开弹窗才有一点玻璃感，整体割裂感很强。
3. **缺少用户可调的「液态玻璃外观面板」**：没有向用户暴露 `0–100% 通透 ↔ 磨砂` 实时滑块、预设（`crystal` / `balanced` / `frosted`）与 `solid` 无障碍开关，用户无法按屏幕与喜好切到最惊艳的 `crystal`（8%）或 `0% Clear` 档位。
4. **把 L0 零模糊纪律误解成了“主界面不能用玻璃”**：**L0 仅指纯内容视口本身**（`<video>` 播放器、`<canvas>` 绘画/节点区、3D WebGL 视口、原始图片预览、代码编辑器正文），而**整站 UI 外壳（顶栏、侧边栏、悬浮胶囊、卡片、气泡、弹窗、控件）都应该全量使用液态玻璃材质**！

---

## 全量接入 9 项强制验收清单

任何项目（Web / Electron / WebView2 / React / Vue）接入本库时，必须逐项覆盖以下 9 个区域：

| # | 界面区域 | 必须挂载的样式类 / 能力 | 光学层级 |
| :---: | :--- | :--- | :--- |
| **1** | **全站根部环境光层** | `.lg-ambient`（或在项目双主题下保留柔和径向环境光斑） | L0 背景光 |
| **2** | **顶部导航栏 / 页头** | `.lg-topbar` / `.lg-header`（半透明磨砂 + 镜面底边） | L1 主框架 |
| **3** | **侧边栏 & 选中导航胶囊** | `.lg-sidebar` + `.lg-nav-item` + `.lg-nav-item.is-active` | L1 主框架 |
| **4** | **悬浮搜索栏 / 底部 Dock / 工具胶囊** | `.lg-pill` / `.lg-dock`（激活 `#lg-refract-pill` 弯曲折射） | L1 悬浮折射 |
| **5** | **页面卡片 / Bento 卡片 / 属性面板** | `.lg-card` / `.lg-panel`（核心展示卡/悬浮卡用 `.lg-card--refract` 激活双区折射） | L2 卡片层 |
| **6** | **下拉菜单 / 气泡 / Toast 通知** | `.lg-popover` / `.lg-dropdown` / `.lg-toast`（激活 `#lg-refract-window`） | L2 浮层折射 |
| **7** | **全部模态弹窗 / 侧边抽屉 / 底部表单** | `.lg-scrim` + `.lg-modal` / `.lg-drawer` / `.lg-sheet`（双区大窗折射） | L3 模态折射 |
| **8** | **全套交互控件** | `.lg-btn` / `.lg-btn-primary` / `.lg-segmented` / `.lg-input` / `.lg-badge` / `.lg-slider`（同心圆角 + 镜面高光 + 弹簧微交互） | L2 控件层 |
| **9** | **外观设置面板（必配！）** | 在设置页/右上角外观菜单中暴露：`crystal / balanced / frosted` 预设 + `0–100%` 实时滑块 + `solid` 实心降级开关，并开启 `persistKey` 自动写入 `localStorage` | 用户可调体验 |

> **L0 保护守则**：仅在真正的媒体/创作内容视口（视频播放区、3D 画布、节点编辑区、原图预览）加 `.lg-canvas` 或 `data-lg-layer="content"`，确保 100% 像素级锐利。

---

## 推荐初始化配置（一行启动配图同款全量配置）

```ts
import "@ayest0/liquid-glass-web/styles.css";
import {
  mountFullAppLiquidGlass,
  createLiquidGlassPanel,
} from "@ayest0/liquid-glass-web";

// 一行开启配图同款全量液态玻璃（preset: "showcase" = 0% 通透 + 根部环境光 + 选择器自动挂载）
const glass = mountFullAppLiquidGlass({
  preset: "showcase", // "showcase"(0%) | "crystal"(8%) | "balanced"(24%) | "frosted"(72%)
  ambientBackdrop: true,
  persistKey: "app-liquid-glass-v1",
  selectors: {
    topbar: "header, .app-header, .topbar",
    sidebar: "aside, .app-sidebar, .sidebar",
    pill: ".glass-dock, .search-pill, .floating-pill",
    card: ".card, .bento-card, .panel",
    refractCard: ".hero-card, .featured-card",
    popover: ".glass-popover, .dropdown-menu, [role='menu'], .toast",
    modal: "[role='dialog'], .modal-shell",
    drawer: ".drawer-shell, .sheet-shell",
    scrim: ".glass-scrim, .modal-backdrop",
    canvas: "video, canvas, [data-lg-layer='content']",
  },
});

// 1 行在设置页挂出内置外观调节面板（含 4 档预设 + 0–100% 滑块 + 深浅主题 + 实心开关）
settingsEl.appendChild(createLiquidGlassPanel(glass, { lang: "zh" }));
```

---

## 给其他 AI 编程助手的一键全量迁移指令（直接复制发送）

如果你正在另一个项目里让 AI 接入 `AyeSt0/liquid-glass-web`，请直接把下面这段话发给它，避免它只做「部分弹窗敷衍接入」：

```text
请严格按照 https://github.com/AyeSt0/liquid-glass-web 的 `docs/FULL-INTEGRATION-GUIDE.md` 对本项目执行「全量 Apple Liquid Glass UI 改造」，不要只改 2~3 个弹窗！必须完整落齐以下全部 9 项：
1. 引入 `@ayest0/liquid-glass-web` v1.1+ 全套核心与 `styles.css` UI Kit，根部挂载 `useLiquidGlass({ preset: "crystal", persistKey: "<app>-liquid-glass" })`（允许用户调至 0–100%）；
2. 页面根背景增加柔和双主题环境光（`.lg-ambient` 或适配项目主题的径向光斑），确保玻璃边缘有层次和色彩可折射；
3. 全站顶栏（`.lg-topbar`）、侧边栏与激活导航项（`.lg-sidebar` / `.lg-nav-item.is-active`）、悬浮搜索胶囊/底部 Dock（`.lg-pill` / `.lg-dock`）全部升级液态玻璃；
4. 页面主卡片/Bento/属性面板（`.lg-card` / 重点卡用 `.lg-card--refract`）、气泡/下拉菜单/Toast（`.lg-popover` / `.lg-toast`）、全部模态弹窗/抽屉/表单（`.lg-scrim` + `.lg-modal` / `.lg-drawer`）全面升级；
5. 全站主要按钮、分段切换器、输入框、徽章统一使用 `.lg-btn` / `.lg-segmented` / `.lg-input` / `.lg-badge` 的同心圆角、顶部镜面高光唇边与弹簧动效；
6. 在「设置 / 外观」入口内置实时液态玻璃调节面板（通透 Crystal 8% / 平衡 Balanced 24% / 磨砂 Frosted 72% 快捷预设 + 0–100% 无级滑块 + 实心无障碍模式开关），并持久化到 localStorage；
7. 仅在真正的视频/图片/3D/画布视口保留 `.lg-canvas`（L0 零模糊保护），不要把整个页面误判为 L0；
8. 完成后使用 Chromium 实机截图验收深色与浅色模式下的主界面、卡片、胶囊与弹窗，确认肉眼可见清晰的曲面边缘折射与镜面高光。
```

# Web / Electron / WebView2 苹果液态玻璃工程规范（Liquid Glass Spec v1.0）

> **适用范围**：所有基于 Chromium（Electron / WebView2 / Electrobun / Chrome / Edge）及现代浏览器的桌面软件、Web 应用与移动端 WebView（支持 React / Vue / 原生 HTML+CSS，零 WebGL 依赖、零外部运行时依赖）。
> **实机验证状态**：已在 Windows 11 Electron / WebView2 / Edge Chromium 实机像素验收通过（解决大窗口边缘无弯曲、中心透字看不清、CSS 构建剥离前缀等全部核心痛点）。

---

## 1. 参考源与设计血统

### 1.1 Apple 官方规范（WWDC 2025）
1. **Apple Human Interface Guidelines — Materials / Liquid Glass**（`developer.apple.com/design/human-interface-guidelines/materials`）
   - 材质层级纪律：内容与创作画布（L0）永不模糊，液态玻璃仅用于悬浮导航、工具条、气泡与模态窗口（L1–L3）。
   - 同心圆角阶梯（Concentric Radii）：外窗圆角 = 内卡圆角 + 间距（如 `20px → 16px → 14px → 12px → 10px → 8px`）。
   - 无障碍与可读性：提供「透明（Clear）↔ 色调（Tinted）」连续/分档控制及系统级 `prefers-reduced-transparency: reduce` 实体模式回退。
2. **WWDC25 Session 219（*Meet Liquid Glass*） & Session 323（*Build a SwiftUI app with the new design*）**
   - 光学折射（Refraction）+ 镜面高光唇边（Specular Rim）+ 弹簧阻尼交互（Spring Physics）。

### 1.2 Web 社区技术路线对照与本规范突破
- **社区常见路线**：
  - **SVG `<feDisplacementMap>` + `backdrop-filter: url(#...)`**（参考思路：`shuding/liquid-glass`、`rdev/liquid-glass-react`、Lucas Romo 等人的 SVG 折射实验）：零 WebGL 开销、可直接折射背后任意动态 DOM，但原版多面向小胶囊，直接套到大弹窗会出现中心文字畸变或因默认 `userSpaceOnUse` 坐标系失效。
  - **WebGL Shader 路线**（如 `paper-design/shaders`）：适合营销落地页背景，但桌面应用多弹窗同时创建 WebGL Context 显存开销过高，且无法自动采样真实 DOM 背景。
- **本规范的核心工程突破（100% 纯 TypeScript + Offscreen Canvas + SVG 自研，零外部库依赖）**：
  1. **修复 Chromium Skia `userSpaceOnUse` 陷阱**：强制声明 `filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" x="0" y="0" width="1" height="1"`，让一张 `128×128` / `256×256` 缓存 PNG 位移图 1:1 精准贴合任意尺寸弹窗与胶囊。
  2. **双区光学大窗口架构（Dual-Zone Window Filter）**：内区 ~89% 采用各向同性柔雾虚化 + 径向半透明护眼底色（防背景透字干扰选项），外区 ~5.5% 曲面玻璃唇边保留锐利 Snell 折射弯曲 + 克制 RGB 三通道微色散。
  3. **0–100% 无极连续光学插值**：单滑块 60fps 联动 CSS 变量与 SVG `<feDisplacementMap scale>` / `<feGaussianBlur stdDeviation>`。

---

## 2. 四层表面分级红线（Surface Hierarchy）

| 层级 | 典型元素 | 材质规则 |
|---|---|---|
| **L0 · 创作内容层** | 视频监看窗、时间轴、图片/3D 视口、文档编辑正文 | **严禁施加任何 `backdrop-filter` 或模糊**，保持 100% 原始锐利像素。 |
| **L1 · 悬浮胶囊与工具条** | 浮动搜索栏、状态胶囊、悬浮工具条、小气泡 | 使用 `#lg-refract-pill`（内 72% 严格中性 `rgb(128,128,128)` 零畸变，外 14% 饱满曲面弯曲）。 |
| **L2 · 侧边栏与浮层卡片** | 侧栏、下拉菜单、Popover、引导气泡 | 轻柔模糊 + 镜面内描边，确保正文对比度 ≥ WCAG AA（4.5:1）。 |
| **L3 · 大弹窗与设置面板** | 设置页、表单弹窗、模态对话框 | 遮罩层轻景深虚化（`3px → 8px`）+ 窗口自身使用 **`#lg-refract-window` 双区滤镜** + 径向中心护眼底色。 |

---

## 3. 核心光学实现标准（Chromium / Skia 实机验真版）

### 3.1 位移图数学模型（纯数学，启动一次性生成 < 3ms）
- 在归一化坐标 `(nx, ny) ∈ [-1, 1] × [-1, 1]` 下计算圆角矩形有向距离场（SDF），映射到边缘进度 `u ∈ [0, 1]` 与外法向 `(gx, gy)`：
  - **小胶囊图（`128×128`）**：`innerFlatLimit = 0.72`、`corner = 0.24`、`curvePower = 0.90`；
  - **大窗口图（`256×256`）**：`innerFlatLimit = 0.89`（仅外 ~5.5% 弯曲，绝不侵入弹窗内容）、`corner = 0.09`、`curvePower = 1.15`；
  - **大窗口边缘遮罩图（`256×256`）**：仅对外圈 `[0.87, 0.954]` 输出平滑渐变 Alpha，内区 `alpha = 0`。
- 通道编码（严格使用 `color-interpolation-filters="sRGB"`，防止中性值 `128` 被线性伽马偏移）：
  - 内平区：`R = 128, G = 128, B = 128, A = 255`（绝对 0 位移）；
  - 外曲面唇边：`profile = smoothstep(0, 1, edgeT) ^ curvePower`，`R = clamp(round(128 - gx * profile * 124), 0, 255)`，`G = clamp(round(128 - gy * profile * 124), 0, 255)`。

### 3.2 标准 SVG `<filter>` 定义（必须带 `objectBoundingBox`！）
```xml
<svg id="lg-svg-defs" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"
     width="0" height="0" style="position:fixed;left:-9999px;top:-9999px;pointer-events:none;overflow:hidden">
  <defs>
    <!-- 1. 悬浮胶囊 / 小控件折射滤镜 -->
    <filter id="lg-refract-pill" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox"
            x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="0.004 0.022" edgeMode="duplicate" result="soft" />
      <feImage href="DATA_URL_PILL_MAP" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="dm" />
      <feDisplacementMap in="soft" in2="dm" scale="0.0838" xChannelSelector="R" yChannelSelector="G" result="r1" />
      <feColorMatrix in="r1" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="oR" />
      <feDisplacementMap in="soft" in2="dm" scale="0.0687" xChannelSelector="R" yChannelSelector="G" result="g1" />
      <feColorMatrix in="g1" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="oG" />
      <feDisplacementMap in="soft" in2="dm" scale="0.0536" xChannelSelector="R" yChannelSelector="G" result="b1" />
      <feColorMatrix in="b1" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="oB" />
      <feBlend in="oR" in2="oG" mode="screen" result="rg" />
      <feBlend in="rg" in2="oB" mode="screen" />
    </filter>

    <!-- 2. 大窗口 / 设置弹窗双区滤镜（中心各向同性柔雾 + 四周 5.5% 锐利曲面折射） -->
    <filter id="lg-refract-window" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox"
            x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
      <feGaussianBlur id="lg-window-center-blur" in="SourceGraphic"
                      stdDeviation="0.0149 0.0239" edgeMode="duplicate" result="centerBlur" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="0.0022 0.0035" edgeMode="duplicate" result="rimSoft" />
      <feImage href="DATA_URL_WIN_MAP" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="dmW" />
      <feDisplacementMap in="rimSoft" in2="dmW" scale="0.0562" xChannelSelector="R" yChannelSelector="G" result="wR" />
      <feColorMatrix in="wR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="woR" />
      <feDisplacementMap in="rimSoft" in2="dmW" scale="0.0480" xChannelSelector="R" yChannelSelector="G" result="wG" />
      <feColorMatrix in="wG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="woG" />
      <feDisplacementMap in="rimSoft" in2="dmW" scale="0.0398" xChannelSelector="R" yChannelSelector="G" result="wB" />
      <feColorMatrix in="wB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="woB" />
      <feBlend in="woR" in2="woG" mode="screen" result="wRG" />
      <feBlend in="wRG" in2="woB" mode="screen" result="wRef" />
      <feImage href="DATA_URL_WIN_MASK" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="wMask" />
      <feComposite in="wRef" in2="wMask" operator="in" result="wRim" />
      <feMerge>
        <feMergeNode in="centerBlur" />
        <feMergeNode in="wRim" />
      </feMerge>
    </filter>
  </defs>
</svg>
```

### 3.3 CSS 径向中心护眼底色 + 镜面内高光
```css
.lg-modal {
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, var(--lg-rim-alpha, 0.35));
  background: radial-gradient(
    ellipse 78% 74% at 50% 50%,
    rgba(16, 21, 34, calc(var(--lg-modal-alpha-dark) + 0.14)) 0%,
    rgba(16, 21, 34, calc(var(--lg-modal-alpha-dark) + 0.06)) 68%,
    rgba(26, 36, 56, max(0.10, calc(var(--lg-modal-alpha-dark) - 0.30))) 100%
  );
  box-shadow:
    0 28px 64px -12px rgba(0, 0, 0, 0.62),
    inset 0 1px 0 rgba(255, 255, 255, 0.48),
    inset 0 -1px 0 rgba(255, 255, 255, 0.16);
  /* 必须将 -webkit-backdrop-filter 写在标准属性之前，防止 LightningCSS 误删 */
  -webkit-backdrop-filter: blur(var(--lg-modal-blur)) saturate(var(--lg-sat)) brightness(var(--lg-bright));
  backdrop-filter: url(#lg-refract-window) saturate(var(--lg-sat)) brightness(var(--lg-bright));
  overflow: hidden;
}
```

---

## 4. `0% 透明 → 100% 色调` 无极连续光学插值表

令归一化滑块值 `t = tint / 100 ∈ [0, 1]`（推荐默认 `tint = 32`）：

| 光学参数 | `0% 透明 (t=0)` | `50% 平衡 (t=0.5)` | `100% 色调 (t=1)` | 连续公式 |
|---|---|---|---|---|
| 胶囊模糊 `pillBlurPx` | `2 px` | `9 px` | `16 px` | `2 + 14 * t` |
| 大窗中心模糊 `modalBlurPx` | `18 px` | `25 px` | `32 px` | `18 + 14 * t` |
| 遮罩景深虚化 `scrimBlurPx` | `3 px` | `5.5 px` | `8 px` | `3 + 5 * t` |
| 色彩饱和度 `saturatePct` | `228%` | `196%` | `164%` | `228 - 64 * t` |
| 深色大窗中心不透明度 | `0.42` | `0.64` | `0.86` | `0.42 + 0.44 * t` |
| 浅色大窗中心不透明度 | `0.50` | `0.70` | `0.90` | `0.50 + 0.40 * t` |
| 胶囊折射归一化 `pillScale` | `0.088` | `0.058` | `0.028` | `(32 - 22 * t) / 32 * 0.088` |
| 大窗唇边折射 `winScale` | `0.048` | `0.032` | `0.017` | `(52 - 34 * t) / 52 * 0.048` |
| 大窗各向同性中心模糊 `stdDeviation` | `0.0149 0.0239` | `0.0208 0.0333` | `0.0266 0.0426` | `(blurPx * 0.00083) (blurPx * 0.00133)` |

---

## 5. 必须严守的 7 条工程避坑红线

1. **绝不可省略 `primitiveUnits="objectBoundingBox"`**：否则在 `width="0" height="0"` 隐藏 SVG 下 `<feImage width="100%">` 退化为角点单像素拉伸，导致整窗均匀色偏或边缘折射完全消失。
2. **大窗使用 `url(#lg-refract-window)` 时不要在 CSS 里前置 `blur()`**：CSS `blur()` 会先糊掉原图，把边缘曲面折射也一并糊死；中心虚化必须由滤镜内部 `feGaussianBlur` + `feMerge` 完成。
3. **必须声明 `color-interpolation-filters="sRGB"`**：SVG 默认 `linearRGB` 会把中性 `128` 偏移成非零位移，导致中心文字发生整体平移抖动。
4. **`-webkit-backdrop-filter` 必须写在 `backdrop-filter` 之前**：避免 Vite / LightningCSS 打包压缩时把带前缀属性误剥离，并确保 Safari 自动优雅回退为纯毛玻璃。
5. **宽窗各向同性 `stdDeviation="bx by"`**：在 `objectBoundingBox` 坐标系下 X/Y 按宽高分别缩放，单一标量会导致横向拉丝模糊；按常见弹窗 `~1.6:1` 比例取 `by ≈ 1.6 * bx` 即可得到纯圆散景。
6. **强制 5 路自动降级**：非 Chromium 引擎（Safari / Firefox）、用户开启「关闭透明效果（`solid`）」、系统 `prefers-reduced-transparency: reduce`、软件渲染 `[data-software-rendering]`、低内存移动模式（`?lowmem=1`）时自动卸载/关闭 SVG 滤镜并回退到高对比毛玻璃或纯实色。
7. **视觉回归必须真浏览器截屏验收**：任何参数改动都需用无头 Edge / Chrome（`--headless=new --screenshot=...`）在真实图文背景上校验「内 89% 零字迹穿透 + 外 5.5% 真实曲面弯曲」，严禁只凭代码想象验收。

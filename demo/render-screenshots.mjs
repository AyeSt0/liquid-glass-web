import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const demoHtml = resolve(root, "demo/index.html");
const outDir = resolve(root, "docs/assets");
const outDirZh = resolve(root, "docs/assets/zh");
mkdirSync(outDir, { recursive: true });
mkdirSync(outDirZh, { recursive: true });

const browserCandidates = [
  process.env.CHROMIUM_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
].filter(Boolean);

const browser = browserCandidates.find((p) => existsSync(p));
if (!browser) {
  throw new Error("No Chromium / Edge executable found. Set CHROMIUM_PATH to render screenshots.");
}

const shots = [
  { name: "hero-showcase.png", query: "?view=hero&theme=dark&tint=0&lang=en", size: "1280,760" },
  { name: "light-mode-showcase.png", query: "?view=hero&theme=light&tint=0&lang=en", size: "1280,760" },
  { name: "clear-vs-tinted-compare.png", query: "?view=compare&theme=dark&lang=en", size: "1280,520" },
  { name: "bug-fix-comparison.png", query: "?view=bugfix&theme=dark&lang=en", size: "1280,500" },
  { name: "zh/hero-showcase.png", query: "?view=hero&theme=dark&tint=0&lang=zh", size: "1280,760" },
  { name: "zh/light-mode-showcase.png", query: "?view=hero&theme=light&tint=0&lang=zh", size: "1280,760" },
  { name: "zh/clear-vs-tinted-compare.png", query: "?view=compare&theme=dark&lang=zh", size: "1280,520" },
  { name: "zh/bug-fix-comparison.png", query: "?view=bugfix&theme=dark&lang=zh", size: "1280,500" },
];

const profileDir = join(tmpdir(), "lg-web-screenshots-profile");
for (const shot of shots) {
  const outPath = join(outDir, shot.name);
  const url = `${pathToFileURL(demoHtml).href}${shot.query}`;
  const res = spawnSync(
    browser,
    [
      "--headless=new",
      `--user-data-dir=${profileDir}`,
      `--window-size=${shot.size}`,
      "--virtual-time-budget=2000",
      `--screenshot=${outPath}`,
      url,
    ],
    { stdio: "inherit" },
  );
  if (res.status !== 0 || !existsSync(outPath)) {
    throw new Error(`Failed rendering ${shot.name} (exit ${res.status})`);
  }
  console.log(`[OK] ${shot.name} (${statSync(outPath).size} B)`);
}

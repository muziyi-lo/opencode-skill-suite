---
name: doc-to-deck
slug: doc-to-deck
version: 0.4.0
description: 将任意文档转换为 1920×1080 HTML 演示页 + 配音台本。工作流：AI 创作文档 → 设计 HTML → TTS 生成音频 → 嵌入页面 → OBS 全屏录制。支持多主题 CSS 变量体系、音频同步、录制启动页、字号调参、四种动效、语法高亮。触发词：做成PPT、生成演示。
---

# Doc to Deck — 文档转演示页

## 何时使用

用户发来一篇文章、文档、Markdown 内容或粘贴文本，希望生成演示用的 HTML 文件时触发。完整工作流：AI 根据资料创作文档 → 设计 HTML 演示页 + 配音台本 → 用户 TTS 生成音频 → AI 嵌入每页 → 用户 OBS 全屏录制 → 剪掉头尾发布。输出 1920×1080 全屏翻页演示，可直接用于视频录制。

## 工作流

### Step 1 · 阅读文案

根据输入形式：

| 输入 | 读取方式 |
|------|---------|
| Markdown 文本 | 直接使用 |
| 文件路径 | `read` 工具读取 |
| 粘贴的纯文本 | 直接使用 |

### Step 2 · 规划分页

拆为 8-18 页 + 1 启动页，每页一个主题：

| 页面类型 | 用法 |
|---------|------|
| 启动页（Slide 0） | OBS 已就绪后的录制缓冲页，无配音，显示"按 → 开始"作为开始录制标记 |
| 封面 | 标题 + 一句话定位 |
| 内容页 | 概念 / 步骤 / 代码 / 对比 / 列表 |
| 结尾页 | 总结 / 感谢 |

内容多 → 拆分多页。每页只做一件事。

### Step 2.5 · 自动设计匹配

根据文档内容分析，自动匹配设计系统。匹配维度和数据来源：

| 维度 | 匹配依据 | 数据来源 |
|------|---------|---------|
| 风格 | 文档主题/行业 → 推荐 UI 风格 | 见「设计参考 · 风格匹配表」 |
| 配色 | 风格 → 主色 + 对比色方案 | 见「设计参考 · 配色指南」 |
| 字体 | 文档类型 → 标题/正文/代码字体 | 见「设计参考 · 字体配对」 |
| 动效 | 风格 → 入场动画 + 翻页过渡参数 | 见「设计参考 · 动效参数」 |

匹配规则：
- 技术/代码/架构文档 → `Minimalism + Dark Mode` 方向
- 产品/SaaS/商业 → `Glassmorphism + Flat` 方向
- 教育/教程 → `Claymorphism + Accessible` 方向
- 创意/设计/艺术 → `Vibrant + Bento Grid` 方向
- 金融/数据 → `Dark Mode (OLED) + Data-Dense` 方向
- 医疗/健康 → `Neumorphism + Accessible` 方向

AI 根据文档关键词/标题/内容特征自动匹配最接近的方向。输出的设计系统包含完整的 CSS 变量值（配色/字体/动效/字号），后续 HTML 元素均引用这些变量。

### Step 3 · 确认设计系统

展示自动匹配的设计决策，供用户确认或微调：

```
□ 风格方向：[Minimalism + Dark Mode]

□ 配色方案
   背景  ████████  表面  ████████  强调  ████████
   文字  ████████  文字副  ████████

□ 字体
   标题/正文：PingFang SC / system-ui
   代码：JetBrains Mono / Cascadia Code

□ 动效
   入场动画：fadeUp（上移渐入）
   翻页过渡：opacity .4s ease
   动画时长：0.5s

□ 动态背景：[是/否]
□ 鼠标交互强化：[是/否]
```

用户确认后进入生成，用户也可要求调整后再生效。

### Step 4 · 生成 HTML

采用模板 `templates/index.html` 为基础，填充内容。AI 根据 Step 2.5 匹配的设计系统，在 `<style>` 中注入 CSS 变量覆盖值（配色/字体/动效/字号），所有元素通过 `var()` 引用这些变量。框架如下，每页 `<section class="slide">` 带 `data-narration`：

```html
<!-- Slide 0: 启动页（录制前准备，无配音） -->
<section class="slide sc active" data-narration="">
  <div class="tag anim-up d2">打开 OBS，准备录制</div>
  <h1 class="anim-up d3">标题</h1>
  <p class="subtitle anim-up d4">副标题</p>
  <div class="meta anim-up d5">按 → 开始</div>
</section>

<!-- 内容页 -->
<section class="slide" data-narration="配音台词">
  <h2 class="d1">标题</h2>
  <div class="two-col">
    <div class="col"><!-- 左列 --></div>
    <div class="col"><!-- 右列 --></div>
  </div>
  <!-- 页码由 JS 自动生成，无需手工写 .slide-num -->
</section>
```

**页码自动编号**：SKILL.md 不写硬编码页码。模板 JS 在 init 时自动计算：
```js
slides.forEach((s, idx) => {
  var el = s.querySelector('.slide-num');
  if (el) el.textContent = (idx + 1) + ' / ' + total;
});
```
启动页（Slide 0）的页码元素会在编号时自动适配为 `0 / total`。
注意：需要在 init 时先调用 `goTo(0)` 再 `updateUI()`，确保启动页作为默认激活页。

**音频文件命名约定**：配音文件放在 `Audios/` 目录下，按 slide 索引命名：
```
Audios/SLUG-001.wav  ← slide 1
Audios/SLUG-002.wav  ← slide 2
...
```
Slide 0 无声，音频播放函数 `playAudio(0)` 直接 return。

**标准布局组件：**

| 布局 | 类名 | 说明 |
|------|------|------|
| 两栏 | `.two-col` | grid 1fr 1fr |
| 三栏 | `.three-col` | grid 1fr 1fr 1fr |
| 特性网格 | `.feature-grid` | 2×2 卡片 |
| 步骤列表 | `.step-list` + `.step-item` | 编号流程 |
| 代码块 | `<pre>` | 确保 ≤18 行，支持 `.hl-kw .hl-str .hl-fn .hl-num .hl-com .hl-op` 语法高亮 |
| 表格 | 标准 `<table>` | 对比/速查 |

**入场动效**：四种动画可选——`.anim-up`（上移渐入）、`.anim-fade`（淡入）、`.anim-scale`（缩放）和 `.anim-slide-r`（右滑）。配合 `.d1` ~ `.d10` 错帧延迟。

**硬约束：**
- 代码块 ≤18 行，视频录制不可滚动，移除所有 `max-height`
- 内容距边缘 ≥80px
- 字体通过 CSS 变量统一控制（13 个 `--fs-*` 变量，见模板）
- 全部 CSS/JS inline，单文件无外部依赖（中文环境使用系统字体回退，无需 Google Fonts CDN）
- 语法高亮使用预定义 `hl-*` 类：`hl-kw`（关键词）、`hl-str`（字符串）、`hl-fn`（函数）、`hl-num`（数字）、`hl-com`（注释）、`hl-op`（运算符）
- 翻页 `goTo()` 中 cloneNode 重置动画后必须重绑定交互事件（`bindSlideInteractions()`）
- 音频文件放 `Audios/` 目录，slide 索引 1:1 对应文件名

### Step 5 · 配音台本与音频嵌入

提取所有 `data-narration` 写入独立文件，同时生成 TTS 优化版：

```bash
node scripts/extract-narration.mjs index.html
```

**TTS 工作流：**
1. 用户使用 TTS 工具（Edge TTS / Fish Audio / 等）将 `narration-script-tts.txt` 转为音频文件
2. 音频按 slide 索引 1-based 命名，放入 `Audios/` 目录：`Audios/SLUG-001.wav`、`Audios/SLUG-002.wav` ...
3. Slide 0 无声（录制启动页，配音台本为空）
4. AI 确认音频文件完整后，更新 `data-narration` 中的时间戳标记（如有需要）

输出物：

| 文件 | 说明 |
|------|------|
| `narration-script.md` | 完整配音台本（Markdown 格式，每页一段） |
| `narration-script-tts.txt` | TTS 优化版（短句分行、保留英文术语） |
| `narration-script-tts-zh.txt` | TTS 优化版（中文术语本地化） |
| `Audios/SLUG-XXX.wav` | TTS 生成的音频文件（按 slide 索引命名） |

### Step 6 · 自审

```
□ 所有 slide 都有 data-narration（Slide 0 允许空串）
□ 代码块 ≤18 行，未溢出，无 max-height
□ 语法高亮使用 `hl-*` 类（hl-kw / hl-str / hl-fn / hl-num / hl-com / hl-op）
□ 音频文件：Audios/SLUG-XXX.wav 全部存在（文件名与 slide 索引对齐）
□ 字号通过 --fs-* 变量可调，无内联 font-size 覆盖
□ 键盘 ←→ / Space / 鼠标滚轮均可翻页
□ A 键切换配音、N 键切换脚本面板、F 键全屏
□ 音频进度条在底部显示，配音结束后 "→ 翻页" 提示出现
□ 全屏状态隐藏所有 UI 控件（.fs 规则包含 #audio-progress）
□ 中文系统字体回退链完整
□ @media print 支持 PDF 导出
□ 翻页后交互事件有重绑定（bindSlideInteractions）
□ 如需动态背景，slide/卡片/代码块使用 rgba 半透明背景
□ 如需鼠标视差，JS 中用 `setProperty(..., 'important')` 避开动画优先级陷阱
□ CSS 变量体系完整（配色/字体/动效/字号全部通过 var() 引用）
□ 所有可见元素有 hover 视觉反馈（增强录制观感）
```

## 技术实现指南

### 画布与缩放

```css
.deck { position:relative; width:1920px; height:1080px; transform-origin:0 0; }
/* JS: function fitDeck(){ var s=Math.min(innerWidth/1920,innerHeight/1080); deck.style.transform='scale('+s+')'; } */
```

### 字体策略（中国可用，无 CDN 依赖）

```css
body { font-family: 'PingFang SC', 'Microsoft YaHei', 'HarmonyOS Sans', system-ui, sans-serif; }
pre, code { font-family: 'JetBrains Mono', 'Cascadia Code', 'Consolas', monospace; }
/* 如需 Google Fonts 美观性，备选 CDN：
   <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC&family=JetBrains+Mono&display=swap" rel="stylesheet">
   但需确认网络可达。jsDelivr 备选：
   <link href="https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-sc/index.css" rel="stylesheet"> */
```

### CSS 变量体系（全文统一字号，CDP 实践验证的 13 变量集）

```css
:root {
  --fs-h1: 96px; --fs-h2: 60px; --fs-h3: 42px;
  --fs-subtitle: 36px; --fs-body: 18px;
  --fs-code: 22px; --fs-code-sm: 20px;
  --fs-card-title: 24px; --fs-card-body: 22px;
  --fs-step: 24px; --fs-table: 22px; --fs-table-h: 22px;
  --fs-meta: 23px; --fs-small: 13px; --fs-tiny: 24px;
}
```

调参面板的滑块也对应这 13 个变量（min/max/step 见模板中 `TWEAK_PROPS`）。
配色参考——深色和浅色主题见下方。

### 动效（入场缓动）

四种动画类型：

| 类名 | 效果 | keyframes |
|------|------|-----------|
| `.anim-up` | 上移渐入 | `fadeUp` — `translateY(24px)` → `translateY(0)` |
| `.anim-fade` | 纯淡入 | `fadeIn` — `opacity:0` → `1` |
| `.anim-scale` | 缩放进入 | `scaleIn` — `scale(.95)` → `scale(1)` |
| `.anim-slide-r` | 右侧滑入 | `slideInRight` — `translateX(40px)` → `0` |

```css
@keyframes fadeUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
@keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
@keyframes scaleIn { from { opacity:0; transform:scale(.95); } to { opacity:1; transform:scale(1); } }
@keyframes slideInRight { from { opacity:0; transform:translateX(40px); } to { opacity:1; transform:translateX(0); } }
.anim-up { animation: fadeUp 0.5s ease both; }
.anim-fade { animation: fadeIn 0.5s ease both; }
.anim-scale { animation: scaleIn 0.5s ease both; }
.d1 { animation-delay: 0.05s; } .d2 { animation-delay: 0.12s; } /* 直到 .d10 */
```

> ⚠️ **CSS 动画 transform 优先级陷阱**：`@keyframes` 动画的 `transform` 在渲染层中**高于** `element.style.transform`。如果元素带 `.anim-up`（含 transform）且需要通过 JS 做动态变换（如鼠标视差），必须用 `el.style.setProperty('transform', '...', 'important')` 反超。不带 transform 的动画（如 `.anim-fade` 只动 opacity）无此问题。

翻页时 `goTo()` 中用 cloneNode 重置动画，**`bindSlideInteractions()` 只做每页初始状态设置**：

```js
function goTo(i) {
  i = Math.max(0, Math.min(total - 1, i));
  slides.forEach((s, idx) => s.classList.toggle('active', idx === i));
  current = i;
  slides[current].querySelectorAll('.anim-up, .anim-fade, .anim-scale').forEach(function(el) {
    var clone = el.cloneNode(true);
    el.parentNode.replaceChild(clone, el);
  });
  bindSlideInteractions(current); // 设初始状态（如高亮第一步）
  updateUI();
  playAudio(i);
}
```

**交互事件用事件委托（document 级别），避开 cloneNode 销毁监听器**：

```js
// 在脚本顶层注册一次，不放在 bindSlideInteractions 中
document.addEventListener('click', function(e) {
  var item = e.target.closest('#my-interactive-area .step-item');
  if (!item) return;
  // ... 处理交互
});
```

事件委托的原理：`cloneNode(true)` + `replaceChild` 会销毁被克隆元素上绑定的所有事件监听，但事件委托注册在 `document` 上，不依赖具体 DOM 节点的监听器，因此不受 `replaceChild` 影响。`bindSlideInteractions` 只负责每页视觉初始状态（如高亮第一步），不负责注册事件。两者分工明确。

### 音频同步播放

配音文件放在 `Audios/` 目录，按 slide 索引 1-based 命名：

```html
<audio id="narration-audio" preload="auto"></audio>
```

```js
function playAudio(i) {
  if (i === 0) { audioEl.pause(); audioEl.currentTime = 0; return; } // Slide 0 无声
  if (!audioEnabled) return;
  var num = String(i).padStart(3, '0');
  audioEl.src = 'Audios/SLUG-' + num + '.wav';
  audioEl.currentTime = 0;
  audioEl.play().catch(function(e) {
    if (e.name !== 'AbortError') console.warn('Audio play failed:', e);
  });
}
```

音频切换按钮 + A 键快捷键联动：

```js
audioToggle.addEventListener('click', function() {
  audioEnabled = !audioEnabled;
  audioToggle.textContent = audioEnabled ? '\u{1F50A}' : '\u{1F507}';
  if (audioEnabled) playAudio(current);
  else { audioEl.pause(); audioEl.currentTime = 0; }
});
```
```js
// keydown handler
if (e.key === 'a' || e.key === 'A') { audioToggle.click(); }
```

### 导航

```js
// 键盘 ← → / Space / 鼠标滚轮 + 数字键跳转 + A/N/F/? 快捷键
document.addEventListener('keydown', function(e) {
  if (document.getElementById('help-overlay').classList.contains('show') && (e.key === 'Escape' || e.key === '?')) { toggleHelp(); return; }
  if (['ArrowRight','ArrowDown',' '].includes(e.key)) { e.preventDefault(); goTo(current+1); }
  if (['ArrowLeft','ArrowUp'].includes(e.key)) { e.preventDefault(); goTo(current-1); }
  if (e.key === 'n' || e.key === 'N') { toggleNarration(); }
  if (e.key === 'a' || e.key === 'A') { audioToggle.click(); }
  if (e.key === 'f' || e.key === 'F') { toggleFullscreen(); }
  if (e.key === '?') { toggleHelp(); }
  if (e.key === 'Escape') { panel.classList.remove('visible'); }
});
document.addEventListener('wheel', function(e) {
  e.deltaY > 0 ? goTo(current+1) : goTo(current-1);
}, { passive: true });
```

### 卡片布局参考

#### 后景 `#bg-layer`

全局持久背景，位于所有卡片之下，翻页不变。AI 在生成时根据后景方案注入实现。

后景类型与注入规范：

| 类型 | `--bg-type` | 注入方式 | 示例 |
|------|------------|---------|------|
| 纯色 | `color` | CSS | `#bg-layer{position:fixed;inset:0;background:var(--bg-color);z-index:0}` |
| 渐变 | `gradient` | CSS | `#bg-layer{...;background:linear-gradient(...);z-index:0}` |
| 图片 | `image` | CSS | `#bg-layer{...;background:url(...) center/cover;z-index:0}` |
| Canvas | `canvas` | JS | `<canvas id="bg-layer">` + JS 脚本（可引用 `scripts/starfield.js`） |
| 视频 | `video` | HTML | `<video id="bg-layer" autoplay loop muted playsinline>` |
| SVG | `svg` | HTML | `<svg id="bg-layer">` + 内联动画 |

卡片背景使用半透明色（`rgba`）透出后景：

```css
.slide { background: rgba(13,17,23,.35); }
```

后景为纯色/图片时也可用不透明卡片（`--card-opacity: 1`）。

#### 卡片角色

| 角色 | CSS 类 | 布局 | 配音 | 页码 |
|------|--------|------|------|------|
| 启动页 | `.slide.sc.active` | 居中满版，显示"按 → 开始" | 无 | 隐藏（Slide 0） |
| 封面 | `.slide.sc` | 居中满版 + 渐变光晕 | 有 | 自动编号 |
| 内容 | `.slide` | 左上标题 + 内容区填充 | 有 | 自动编号 |
| 结尾 | `.slide.sc` | 居中满版，"感谢观看" | 有 | 自动编号 |

#### 内容布局组件

AI 在卡片中组合以下 7 种组件，每页选 1-2 种即可。

**两栏 `.two-col`**

等分左右两列，适合对比/并列内容。

```html
<div class="two-col">
  <div class="col">左列内容</div>
  <div class="col">右列内容</div>
</div>
```

适用：对比说明、问题+方案、正文+示例、架构图+文字解释。

**三栏 `.three-col`**

三等分三列，适合特征列举/选项展示。内容不宜过密。

```html
<div class="three-col">
  <div class="col">特征 A</div>
  <div class="col">特征 B</div>
  <div class="col">特征 C</div>
</div>
```

适用：三个特点、三种方案对比、三步骤简化。

**特征网格 `.feature-grid`**

2×N 卡片网格，适合多条目枚举。每张卡片用 `.feature-card` 含标题和简述。

```html
<div class="feature-grid">
  <div class="feature-card compact">
    <h4>标题</h4>
    <p>简述文字</p>
  </div>
  <div class="feature-card compact">
    <h4>标题</h4>
    <p>简述文字</p>
  </div>
</div>
```

适用：功能列表、分类列举、概览摘要。条目 ≤ 8 个。

**步骤列表 `.step-list`**

编号流程，每步含编号圆点 + 描述文本。

```html
<div class="step-list">
  <div class="step-item">
    <div class="step-num">1</div>
    <div class="step-body">描述文字</div>
  </div>
  <div class="step-item">
    <div class="step-num">2</div>
    <div class="step-body">描述文字</div>
  </div>
</div>
```

适用：操作步骤、流程阶段、时间线。步骤 ≤ 6 个，文字不宜过长。

**架构图 `.arch-diagram`**

流程/层级关系的可视化。用 `.arch-box` 表示节点（支持 `.accent / .green / .purple` 色类），`.arch-arrow` 表示连线。

```html
<div class="arch-diagram">
  <div class="arch-box accent">节点 A</div>
  <div class="arch-arrow">▼</div>
  <div class="arch-box">节点 B</div>
  <div class="arch-arrow">▼</div>
  <div class="arch-box green">节点 C</div>
</div>
```

适用：系统架构、数据流、决策路径。节点 ≤ 8 个。

**表格 `table`**

标准 HTML 表格，首行 `<th>` 自动带 accent 字色+下划线。

```html
<table>
  <tr><th>列 A</th><th>列 B</th></tr>
  <tr><td>值</td><td>值</td></tr>
</table>
```

适用：结构化对比、参数列表、数据表格。列 ≤ 4，行 ≤ 8。

**代码块 `pre`**

代码示例，支持 6 类 `hl-*` 语法高亮。行数 ≤ 18。

```html
<pre>代码内容</pre>
```

适用：代码示例、配置片段、命令行。行数硬约束 ≤ 18。

#### 布局选择决策

| 内容类型 | 推荐组件 | 理由 |
|---------|---------|------|
| 对比两类事物 | `.two-col` | 左右并置，视觉对比直接 |
| 列举 2-4 个特征 | `.feature-grid` | 卡片式，每项有标题有正文 |
| 展示流程/步骤 | `.step-list` | 编号引导视线，适合线性叙述 |
| 展示架构/分层 | `.arch-diagram` | 节点+箭头，关系直观 |
| 结构化数据 | `table` | 行列对齐，信息密度高 |
| 代码示例 | `pre` | 高亮 + 固定宽度 |
| 三个并列选项 | `.three-col` | 等分，适合三选/三分 |

### 配色参考

```css
/* 深色主题（开发者向/技术类） */
--bg: #0d1117; --surface: #161b22; --text: #e6edf3; --accent: #58a6ff;

/* 浅色主题（文档类/非技术） */
--bg: #f8f9fa; --surface: #ffffff; --text: #1a1a2e; --accent: #3b82f6;
```

## 风格映射方法论

任意网页风格（Dribbble/参考网站/UIPM 风格库/设计稿）均可转化为 doc-to-deck CSS 变量配置。映射流程如下：

### 1. CSS 变量清单

AI 可操纵的目标变量，共 4 类：

**配色（12 变量）**

| 变量 | 用途 | 映射来源 |
|------|------|---------|
| `--bg` | 页面背景色 | 风格的背景色 |
| `--bg-gradient` | 背景渐变叠加层（Canvas/星空等） | 风格的装饰背景 |
| `--surface` | 卡片/面板底色 | 风格的第二层底色 |
| `--surface2` | 次要区块底色（hover/输入框背景等） | 风格的第三层底色 |
| `--border` | 边框色 | 风格的分隔线色 |
| `--text` | 主文字色 | 风格的正文色 |
| `--text2` | 副文字色（注释/标签） | 风格的次要文字色 |
| `--text3` | 辅助信息色（页码/小字） | 风格的最弱文字色 |
| `--accent` | 强调色（链接/按钮/active 状态） | 风格的主品牌色/CTA 色 |
| `--accent2` | 第二强调色（渐变终点/装饰） | 风格的辅助品牌色 |
| `--code-bg` | 代码块背景色 | 风格的代码区底色 |
| `--green / --orange / --red` | 语义色（成功/警告/错误） | 保留默认或按风格语义色覆盖 |

**透明/发光变体（4 变量）**

| 变量 | 生成规则 |
|------|---------|
| `--accent-bg` | `--accent` 在 8-12% 透明度的版本（用于背景光晕） |
| `--accent-glow` | `--accent` 在 40% 透明度的版本（用于阴影发光） |
| `--accent-ring` | `--accent` 在 50% 透明度的版本（用于光标环） |
| `--accent2-bg` | `--accent2` 在 6-10% 透明度的版本（用于第二光晕） |

**效果（4 变量）**

| 变量 | 用途 | 映射来源 |
|------|------|---------|
| `--radius` | 卡片/面板圆角 | 风格的圆角值 |
| `--blur` | 遮罩层模糊值（帮助弹窗背景） | 风格的 backdrop-filter 值 |
| `--shadow-sm/md/lg` | 三级阴影 | 风格的阴影层次 |
| `--code-bg` | 代码块背景 | 风格中代码区底色 |

**字体（3 变量）**

| 变量 | 用途 |
|------|------|
| `--font-heading` | 标题字体（h1/h2 等） |
| `--font-body` | 正文字体 |
| `--font-code` | 等宽代码字体 |

**动效（3 变量）**

| 变量 | 用途 | 映射来源 |
|------|------|---------|
| `--anim-duration` | 入场动画基准时长 | 风格的动画速度 |
| `--anim-easing` | 入场动画缓动曲线 | 风格的动效曲线 |
| `--transition-slide` | 翻页过渡 CSS | 风格的页面切换方式 |

### 2. 映射规则

从参考风格提取变量值的通用规则：

```
配色提取：
  --bg          → 取页面背景色（深色/浅色/渐变取主色）
  --surface     → 取卡片/面板底色（通常比 bg 亮 5-15% 或暗 5-15%）
  --surface2    → 取 hover/输入框底色（介于 bg 和 surface 之间）
  --border      → 取边框色（通常是 text3 或 surface2 的变体）
  --text        → 取正文色（对比度 ≥ 7:1）
  --text2       → 取注释色（比对正文淡 30-40%）
  --text3       → 取辅助色（比对正文淡 50-60%）
  --accent      → 取品牌色/CTA 色/强调色
  --accent2     → 取第二品牌色或渐变终点色

透明变体生成：
  --accent-bg   → accent 色 + 8-12% 透明度
  --accent-glow → accent 色 + 40% 透明度
  --accent-ring → accent 色 + 50% 透明度
  --accent2-bg  → accent2 色 + 6-10% 透明度

效果映射：
  --radius      → 取卡片圆角值（录制场景推荐 4-12px）
  --blur        → 取 backdrop-filter 值（录制场景推荐 4-8px）
  --shadow-sm   → 最浅阴影
  --shadow-md   → 中等阴影
  --shadow-lg   → 最深阴影（弹窗/面板）

字体映射：
  --font-heading → 风格中最突出的标题字体
  --font-body    → 风格的正文字体
  --font-code    → 风格的等宽字体（若无则用 JetBrains Mono 回退）

动效映射：
  --anim-duration  → 风格的微交互时长（录制场景推荐 0.4-0.6s）
  --anim-easing    → 风格的缓动曲线
  --transition-slide → 风格翻页过渡（推荐 opacity + 可选 transform）
```

### 3. 注入格式

AI 在生成 HTML 时，将映射结果注入 `<style>` 中的 `:root` 块：

```css
:root {
  /* 配色 */
  --bg: #0d1117; --surface: #161b22; --surface2: #1c2333;
  --border: #30363d; --accent: #58a6ff; --accent2: #d2a8ff;
  --text: #e6edf3; --text2: #8b949e; --text3: #848d97;
  --code-bg: #0d1117;
  /* 透明变体（自动生成） */
  --accent-bg: rgba(88,166,255,.08); --accent-glow: rgba(88,166,255,.4);
  --accent-ring: rgba(88,166,255,.5); --accent2-bg: rgba(210,168,255,.06);
  /* 效果 */
  --radius: 8px; --blur: 4px;
  --shadow-sm: 0 1px 3px rgba(0,0,0,.3);
  --shadow-md: 0 4px 12px rgba(0,0,0,.4);
  --shadow-lg: 0 8px 32px rgba(0,0,0,.5);
  /* 字体 */
  --font-body: 'PingFang SC','Microsoft YaHei','HarmonyOS Sans',system-ui,sans-serif;
  --font-heading: 'PingFang SC','Microsoft YaHei','HarmonyOS Sans',system-ui,sans-serif;
  --font-code: 'JetBrains Mono','Cascadia Code','Consolas',monospace;
  /* 动效 */
  --anim-duration: .5s; --anim-easing: ease;
  --transition-slide: opacity .4s ease;
  /* 字号（13 变量，保持不变） */
  --fs-h1: 96px; ...（完整列表见模板）
}
```

> 字号变量（13 个 `--fs-*`）是录制场景专用的视频优化值，通常不从参考风格直接映射，保持模板默认值即可，通过 T 面板调参微调。

### 4. 完整示例：从 UIPM 风格到 CSS 变量

以「Glassmorphism + SaaS 方向」为例：

**原始风格特征：**
- 配色：Translucent white `rgba(255,255,255,0.15)` + Vibrant Electric Blue `#0080FF`
- 效果：Backdrop blur 15px，border 1px solid `rgba(255,255,255,0.2)`，Z-depth
- 动效：平滑过渡 200-300ms

**映射为 doc-to-deck 变量：**

```css
:root {
  /* 深色底 + 蓝 accent（录制优化对比度 >7:1） */
  --bg: #0f172a; --surface: #1e293b; --surface2: #1a2332;
  --border: rgba(255,255,255,.12);
  --accent: #3b82f6; --accent2: #60a5fa;
  --text: #f1f5f9; --text2: #94a3b8; --text3: #64748b;
  --code-bg: #0f172a;
  /* 透明变体从 accent 自动计算 */
  --accent-bg: rgba(59,130,246,.1);
  --accent-glow: rgba(59,130,246,.4);
  --accent-ring: rgba(59,130,246,.5);
  --accent2-bg: rgba(96,165,250,.08);
  /* 效果：低圆角 + 轻微模糊 + 分层阴影 */
  --radius: 6px; --blur: 4px;
  --shadow-sm: 0 1px 3px rgba(0,0,0,.4);
  --shadow-md: 0 4px 12px rgba(0,0,0,.5);
  --shadow-lg: 0 8px 32px rgba(0,0,0,.6);
  /* 字体保留系统默认 */
  /* 动效：平滑缓出 */
  --anim-duration: .5s;
  --anim-easing: cubic-bezier(.4,0,.2,1);
  --transition-slide: opacity .4s ease;
}
```

### 5. 参考风格匹配表

以下预置映射关系，AI 可直接使用或作为风格映射的起点：

| 文档类型 | 推荐风格方向 | 配色基调 | 字体方向 | 动效特征 |
|---------|------------|---------|---------|---------|
| 技术/代码/架构 | Minimalism + Dark Mode | 深蓝底 + 绿/蓝 accent | 系统无衬体 + 等宽代码 | fadeUp，opacity |
| 产品/SaaS/商业 | Glassmorphism + Flat | 品牌蓝 + 橙 CTA accent | 清晰无衬体 | fadeUp，opacity+scale |
| 教育/教程 | Claymorphism + Accessible | 暖色 + 高对比 | 圆体 + 大字号 | scale，opacity |
| 创意/设计/艺术 | Vibrant + Bento Grid | 丰富 + 渐变 | 展示字体 + 无衬体 | fadeIn，slide |
| 金融/数据 | Dark Mode + Data-Dense | 深色 + 绿红指标 | 紧凑无衬体 + tabular | fadeIn，opacity |
| 医疗/健康 | Neumorphism + Accessible | 青绿 + 柔和 | 清晰可读 + 大字号 | fadeUp，opacity |

预置风格数据源参考 UIPM 数据库（`styles.csv` / `colors.csv` / `typography.csv`），但映射流程不依赖该数据源——**任何风格均可按上述方法论手动映射**。

### 可选增强：动态星空背景

需要沉浸式背景时，加入 Canvas 粒子星空，已验证参数：

```html
<canvas id="starfield" style="position:fixed;inset:0;z-index:0;pointer-events:none"></canvas>
```

```js
// 核心参数：900 星（远 500 + 近 400），亮度 0.5~1.0，极慢横向滚动 + 正弦闪烁
// 15% 带色温（淡蓝/橙），亮星带光晕。完整实现见模板 references/starfield.js
```

**半透明背景配合**：slide 背景用 `rgba(13,17,23,.35)`、卡片 `.45`、代码块 `.3`，让星空透过所有层级可见（纯黑 `#000` 会完全遮盖）。

### 鼠标交互强化（核心功能）

录制时鼠标移到任一元素应有视觉反馈，引导观众视线和翻页节奏：

- **文本元素**（h1/h2/.tag/.subtitle/.lead/.step-body/.meta）：hover 时背景转为 `rgba(88,166,255,.1)` + 文字变 `var(--accent)`
- **卡片容器**（.card/.feature-card）：hover 时背景转亮、边框变 accent、微光晕
- **代码块**（pre）：hover 时边框变 accent
- **架构图方框**（.arch-box）：hover 时背景提亮 + 蓝边框
- **鼠标视差**（封面标题）：监听 `mousemove`，每帧 rAF lerp 计算偏移，`setProperty(..., 'important')` 逆转动画优先级

## 内置功能（开箱即用）

| 功能 | 操作 | 说明 |
|------|------|------|
| 字号调参 | 点右上角 **T** 按钮 / 按 `T` 键 | 滑块调各级字号，自动保存，复制当前值 |
| 脚本预览 | 点右下角 **🎤 脚本** / 按 `N` 键 | 显示当前页配音台词 |
| 音频配音 | 翻页自动播放，按 **A** 键 / 点击 🔊 按钮 | 根据 slide 索引匹配 `Audios/SLUG-XXX.wav` |
| 音频进度条 | 页面底端 3px 渐变条 | 随配音实时填充，进度≥95% 显示 "→ 翻页" 提示 |
| 全屏录制 | 点 ⛶ / 按 `F` 键 | 隐藏所有 UI 控件，显示自定义圆点光标，悬停按钮放大 |
| 快捷键帮助 | 按 `?` 键 | 查看所有快捷键 |
| 代码复制 | 悬停代码块，点「复制」 | 一键复制代码到剪贴板 |
| 翻页 | ← → / Space / 鼠标滚轮 + 数字键 | 全部支持 |
| 入场动效 | 元素加 `.anim-up/.anim-fade/.anim-scale` + `d1`~`d10` | 四种动画可选，翻页时 cloneNode 重置 |

## 产出物

| 文件 | 说明 |
|------|------|
| `index.html` | 完整演示页，直接浏览器打开 |
| `narration-script.md` | 每页配音文本 |
| `narration-script-tts.txt` | TTS 优化版（短句分行，保留英文术语） |
| `narration-script-tts-zh.txt` | TTS 优化版（中文术语本地化） |
| `Audios/SLUG-XXX.wav` | 配音音频文件（可选，按 slide 索引命名） |

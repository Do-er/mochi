# 顶部悬浮按钮与全局浮层遮挡分析

本文分析 VS Code Webview 宿主（`body.molan-host-vscode`）下，顶部悬浮按钮（`.reader-header` 及其内部胶囊、`.molan-header-dot`）与其他弹窗、浮动工具条之间的层叠与遮挡关系。

---

## 一、层叠上下文（Stacking Context）结构

目前页面的 DOM 与层叠上下文存在两处关键隔离，导致全局 `z-index` 数值无法直接横向对比：

```text
body
├── .app  (position: relative; z-index: 1)                 ← 根级层叠上下文 #1
│   └── .main  (position: relative; overflow: hidden)
│       ├── .molan-header-dot   (absolute; z-index: 29)
│       ├── .reader-header      (absolute; z-index: 30)  ← 顶部悬浮按钮栏（含 .reader-actions / .molan-outline-prefs 及下拉菜单）
│       ├── .molan-find-bar     (absolute; z-index: 12)  ← 搜索框
│       └── .reader-body        (relative; z-index: 1)   ← .main 内部层叠上下文 #1
│           └── .editor-wrap    (relative; overflow: hidden)
│               ├── .vditor-outline      (absolute; z-index: 28)
│               ├── .molan-gesture-hint  (absolute; z-index: 25)
│               ├── .molan-insert-menu   (absolute; z-index: 22)
│               ├── .molan-block-insert  (absolute; z-index: 20)
│               └── .molan-diagram-toolbar (absolute; z-index: 3)
│
├── .molan-table-toolbar        (fixed; z-index: 8)      ← 直接挂在 body 下
├── .molan-format-bar           (fixed; z-index: 36)     ← 直接挂在 body 下
├── .molan-image-url-mask       (fixed; z-index: 40)     ← 直接挂在 body 下
├── .toast                      (fixed; z-index: 50)     ← 直接挂在 body 下
├── .lightbox                   (fixed; z-index: 80)     ← 直接挂在 body 下
├── .molan-feedback             (fixed; z-index: 80)     ← 直接挂在 body 下
├── .molan-mermaid-editor-mask  (fixed; z-index: 90)     ← 直接挂在 body 下
└── .molan-table-picker         (fixed; z-index: 90)     ← 直接挂在 body 下
```

核心结论：
1. **`.app` 创建了根级 `z-index: 1` 的层叠上下文**（`packages/molan-core/src/molan.css` 第 637–639 行）。因此，无论 `.reader-header` 写了 `z-index: 30`，在 `body` 根级下它所在的整个 `.app` 只相当于 `z-index: 1`。**任何直接挂载在 `body` 下且 `z-index > 1` 的 `position: fixed` 浮层，都会压在顶部悬浮按钮之上。**
2. **`.reader-body` 创建了 `.main` 内部的 `z-index: 1` 层叠上下文**（`packages/molan-core/src/molan.css` 第 2896–2898 行）。因此 `.reader-body` 内部的所有浮层（大纲、块插入菜单、图表工具条等），都会被同在 `.main` 下且 `z-index: 30` 的 `.reader-header` 压住。

---

## 二、搜索框与顶部悬浮按钮的冲突

### 1. 位置完全重叠
- `.reader-header`：`top: 10px; right: 16px;`（`packages/molan-core/src/molan.css` 第 4805–4807 行）
- `body.molan-host-vscode .molan-find-bar`：`top: 8px; right: 14px;`（`packages/molan-core/src/molan.css` 第 2314–2317 行）

### 2. 隐藏逻辑不完整且与 Pin 状态冲突
- 打开搜索框时，`openFind()`（`packages/molan-core/src/editor/find.js` 第 407 行）会给 `.reader-header` 添加 `.is-finding`。
- CSS 中 `.reader-header.is-finding .reader-actions` 隐藏了左侧操作按钮胶囊（`visibility: hidden; pointer-events: none;`，`molan.css` 第 2113–2116 行），但**右侧的大纲按钮胶囊 `.molan-outline-prefs`（`order: 2`）没有隐藏**。
- 同时，`initFloatingHeader()`（`packages/molan-host/src/vscode-bridge.ts` 第 485–488 行）将 `header.classList.contains("is-finding")` 作为 `isPinned()` 的条件之一，强制给 `.main` 添加 `.is-header-open`。
- 结果：搜索框打开时，`.molan-outline-prefs` 被强行保持显示在右上角，且 `.reader-header`（`z-index: 30`）高于 `.molan-find-bar`（`z-index: 12`），导致大纲按钮与搜索框右端直接叠在一起、互相遮挡。
- 另外 `molan.css` 第 4907 行将 `.reader-header.is-finding .reader-actions` 写入了 `opacity: 1; pointer-events: auto;` 的选择器组中（虽被 `visibility: hidden` 覆盖，但属于规则语义冲突）。

### 3. 固定大纲时的连带遮挡
- 当大纲固定（`.editor-wrap.is-outline-open.is-outline-pinned`）时，`.reader-header` 和 `.molan-header-dot` 均通过 `right: calc(16px + var(--molan-outline-w, 208px))` 左移避让大纲栏（`molan.css` 第 4824–4855 行），但 `.molan-find-bar` 未做对应避让，仍停留在 `right: 14px`，会直接挡住固定大纲栏顶部。

---

## 三、会「遮挡顶部悬浮按钮」的弹窗与浮层

所有直接挂载在 `body` 下且 `z-index > 1` 的元素均会压过 `.reader-header`（及其下拉菜单 `.type-menu` / `.theme-menu` / `.export-menu`）：

### 1. 会造成意外遮挡的非模态浮动工具条

| 组件 | 挂载位置 | 定位与层级 | 代码位置 | 遮挡场景 |
| --- | --- | --- | --- | --- |
| `.molan-format-bar`（文本格式栏） | `body` | `fixed; z-index: 36` | `format-bar.js:172` / `molan.css:5630-5632` | 在视口偏顶部选中文本时，格式栏出现在选区上方并压住顶部悬浮按钮 |
| `.molan-table-toolbar`（表格工具条） | `body` | `fixed; z-index: 8` | `table.js:367` / `molan.css:4436-4438` | 虽然 `8 < 30`，但因在 `.app`（`z-index: 1`）之外，仍会压住悬浮按钮；文档顶部为表格时触发 |
| `.molan-table-picker`（表格行列选择器） | `body` | `fixed; z-index: 90` | `table.js:560` / `molan.css:4478-4480` | 从靠近顶部区域打开选择器时会盖住悬浮按钮 |

### 2. 全屏模态遮罩（预期应覆盖悬浮按钮）

| 组件 | 定位与层级 | 代码位置 | 说明 |
| --- | --- | --- | --- |
| `.molan-image-url-mask` | `fixed; inset: 0; z-index: 40` | `image.js:123` / `molan.css:5345-5348` | 插入图片 URL 弹窗 |
| `.lightbox` | `fixed; inset: 0; z-index: 80` | `html.ts:276` / `molan.css:4540-4543` | 图片/图表灯箱预览 |
| `.molan-feedback` | `fixed; inset: 0; z-index: 80` | `html.ts:277` / `molan.css:4944-4947` | 反馈弹窗 |
| `.molan-mermaid-editor-mask` | `fixed; inset: 0; z-index: 90` | `mermaid-editor.js:483` / `molan.css:5415-5418` | 全屏 Mermaid 编辑器 |

*(注：`.toast` 为 `fixed; bottom: 28px; z-index: 50`，位于底部，与顶部区域不重叠。)*

---

## 四、会被「顶部悬浮按钮」遮挡的弹出与内容

`.reader-header`（`z-index: 30`）及其展开的下拉菜单会盖住 `.main` 内低层级元素及 `.reader-body`（`z-index: 1`）内部所有元素：

| 被遮挡组件 | 所在容器 | 定位与层级 | 代码位置 | 遮挡场景 |
| --- | --- | --- | --- | --- |
| `.molan-find-bar`（搜索框） | `.main` | `absolute; z-index: 12` | `find.js:506` / `molan.css:2127-2132` | `.reader-header` 中未隐藏的 `.molan-outline-prefs` 盖住搜索框右端 |
| `.molan-insert-menu`（块插入菜单） | `.editor-wrap` | `absolute; z-index: 22` | `insert.js:24` / `molan.css:5285-5289` | 光标位于视口最顶部几行时弹出菜单进入 `10px~50px` 区域，若触发顶部悬浮按钮展开会被盖住 |
| `.molan-block-insert`（行首 `+` 按钮） | `.editor-wrap` | `absolute; z-index: 20` | `insert.js:14` / `molan.css:5241-5245` | 悬停在视口首行时可能与展开的顶部悬浮按钮区域重叠 |
| `.molan-diagram-toolbar`（流程图工具条） | `.editor-wrap` | `absolute; z-index: 3` | `mermaid-preview.js` / `molan.css:4299-4303` | 图表滚动到视口顶部时，鼠标移向右上角工具条会触发 `clientY <= 44` 热区（`vscode-bridge.ts:516`），悬浮按钮弹出后直接盖住工具条 |
| `.vditor-outline`（悬浮大纲） | `.editor-wrap` | `absolute; top: 54px; z-index: 28` | `outline.js` / `molan.css:1904-1908` | 平时位于 `54px` 下方不冲突；展开悬浮按钮的下拉菜单时，菜单会盖在大纲面板上方（常规菜单行为） |

---

## 五、后续改进方向建议

1. **搜索框与悬浮按钮互斥或错位**：
   - 若采用互斥方案：在 `.reader-header.is-finding` 时隐藏整个 `.reader-header`（包含 `.molan-outline-prefs`），并移除 `vscode-bridge.ts` 中 `isPinned()` 对 `is-finding` 的绑定（同时清理 `molan.css:4907` 的冗余选择器）。
   - 同步为 `body.molan-host-vscode .main:has(.editor-wrap.is-outline-open.is-outline-pinned) .molan-find-bar` 增加 `right` 偏移，避免固定大纲时被搜索框遮挡。
2. **理顺全局层叠层级（消除跨上下文 `z-index` 错乱）**：
   - 评估移除 `.app` 上不必要的 `z-index: 1`（或统一各浮层的挂载点与 `z-index` 阶梯），避免 `body` 下低 `z-index` 的局部工具条（如 `.molan-table-toolbar` `z-index: 8`）反超 `.reader-header`（`z-index: 30`）。
   - 建议分层阶梯：
     `正文/图表工具条 < 搜索框 / 块插入菜单 / 悬浮大纲 < 顶部悬浮按钮及其下拉菜单 / 局部浮动工具条（格式栏、表格栏） < 全屏模态遮罩（image-url / lightbox / feedback / mermaid-editor）`。

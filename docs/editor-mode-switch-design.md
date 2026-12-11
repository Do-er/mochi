# Mochi MD 模式切换与默认打开方式 — 实施与细节方案

> 本文确定各模式下的按钮文案、图标文件与命名、主区浮岛开关、侧边栏 Pin 交互，以及后续清理项。

---

## 一、各模式下的 `editor/title` 与视图按钮


| 所处模式       | 显示按钮            | 命令 ID                        | Hover 文案                  | 图标文件（`extension/media/`）                                       | 说明                                     |
| -------------- | ------------------- | ------------------------------ | --------------------------- | -------------------------------------------------------------------- | ---------------------------------------- |
| **源码模式**   | 用 Mochi 打开       | `mochi.openWith`               | `用 Mochi 打开`             | `open-with-light.svg` / `open-with-dark.svg`                         | 单页 + 眼睛造型，一键切到 Mochi 主区     |
| **源码模式**   | 在侧边栏预览        | `mochi.openPreviewInSidePanel` | `在侧边栏预览`              | `open-preview-light.svg` / `open-preview-dark.svg`                   | 与`sidebar-icon.svg` 统一为左右分栏造型  |
| **Mochi 主区** | 切到源码            | `mochi.reopenAsText`           | `切到源码`                  | `reopen-as-text-light.svg` / `reopen-as-text-dark.svg`               | 单页 + 文本行造型，切回 VS Code 原生源码 |
| **侧边栏预览** | 锁定当前文档（Pin） | `mochi.toggleSidePreviewPin`   | `锁定当前文档` / `取消锁定` | 侧边栏视图标题栏`view/title`（沿用 VS Code pin / pinned 图标或 SVG） | 锁定后主区切换或关闭源码不影响继续阅读   |

> 说明：侧边栏容器图标 `sidebar-icon.svg` 与 `open-preview-*.svg` 保持同一套左右分栏造型；图标美感先不细雕，后续统一优化。

---

## 二、主区浮岛：用「默认源码打开」替换「查看原文」

### 1. 浮岛布局

- 去掉 VS Code 主区浮岛里的「查看原文」（`#sourceViewPrefs`）；
- 原位置替换为 **「默认源码打开」开关**（`#defaultSourceBtn`），浮岛保持 5 颗按钮：`[复制 | 默认源码 | 导出 | 编辑 | 外观]`。

### 2. 双态文案与同步逻辑


| 当前状态                 | `workbench.editorAssociations`                       | 按钮图标态       | Hover 文案                               | 切换后轻提示                                            |
| ------------------------ | ---------------------------------------------------- | ---------------- | ---------------------------------------- | ------------------------------------------------------- |
| **默认开 Mochi**（初始） | 无覆盖（走`"priority": "default"`）                  | 未高亮           | `设为默认用源码打开`                     | `已设为默认用源码打开（对后续打开的 Markdown 生效）`    |
| **默认开源码**           | `*.md / *.markdown / *.mdown / *.mdx` → `"default"` | 高亮（`.is-on`） | `已设为默认用源码打开（点击恢复 Mochi）` | `已恢复默认用 Mochi 打开（对后续打开的 Markdown 生效）` |

### 3. VS Code 设置项（双向同步）

- 在 `extension/package.json` 新增 `mochi.defaultOpenMode`（`"preview"` | `"source"`，默认 `"preview"`），标题 `默认打开方式`：
  - `preview`：`Mochi 预览（默认）`
  - `source`：`VS Code 源码`
- 按钮点击与设置项、上下文变量（`workbench.editorAssociations`）双向同步，仅对**后续新打开**的 Markdown 文件生效，不打断当前已打开的标签页。

---

## 三、涉及改动的文件清单


| 文件                                                               | 改动内容                                                                                                          |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `extension/media/open-with-light.svg` / `open-with-dark.svg`       | 新增「用 Mochi 打开」黑白主题图标（沿用单页+眼睛）                                                                |
| `extension/media/open-preview-light.svg` / `open-preview-dark.svg` | 改为与`sidebar-icon.svg` 一致的左右分栏图标                                                                       |
| `extension/package.json`                                           | 更新命令`title`、`icon`、`editor/title` 对称菜单、`view/title` 侧边栏 Pin 菜单、新增 `mochi.defaultOpenMode` 配置 |
| `extension/src/extension.ts`                                       | 注册默认打开方式切换与配置同步、侧边栏 Pin 命令                                                                   |
| `extension/src/sidePreviewProvider.ts`                             | 支持 Pin 锁定当前文档 URI（忽略`onDidChangeActiveTextEditor` 自动切换）                                           |
| `packages/molan-protocol/src/index.ts`                             | 补充宿主与 webview 同步「默认源码打开」状态的协议消息                                                             |
| `packages/molan-host/src/html.ts`、`vscode-bridge.ts`              | 主区浮岛以`#defaultSourceBtn` 替换 `#sourceViewPrefs`，同步 `.is-on` 状态与轻提示                                 |

---

## 四、遗留事项（后续迭代）

1. **图标设计统一精修**：整体重新设计并打磨 `open-with-*`、`open-preview-*`、`reopen-as-text-*`、`sidebar-icon.svg` 等图标的线条粗细与视觉美感。
2. **多余代码清理**：排查并清理 VS Code 端已隐藏或不再使用的按钮实现与样式代码，包括：
   - 查看原文（`#sourceViewPrefs` / `source.js` 中仅服务该按钮的冗余入口）
   - 搜索按钮（`#molanFindBtn`）
   - 撤销 / 重做按钮（`#historyPrefs`、`#undoBtn`、`#redoBtn`）
3. 根目录文件README.md编辑显示异常修复
4. 导出功能优化
5. 主区和侧边栏的主题应该统一
6. 字体设置候选优化

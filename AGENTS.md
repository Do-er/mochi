# AGENTS.md — Mochi MD 开发规则

## 仓库

```text
extension/                扩展壳、webview media、打包与检查脚本
packages/molan-protocol   宿主协议与类型
packages/molan-core       编辑器逻辑与 molan.css（唯一真源）
packages/molan-host       webview 壳与 VS Code 桥
scripts/                  构建、检查、发版工具
```

## 命名

产品名 **Mochi MD**，扩展显示名 `Mochi Markdown`，扩展 ID `doer.mochi-md`。改名按三层区分，看到 `molan` 不代表残留：

- **可见层用 Mochi**：`displayName`、视图标题、`configuration.title`、命令 `title` / `category`、通知与界面文案、README、商店关键词。
- **契约层用 `mochi`**：`viewType`（`mochi.markdownEditor`）、命令 ID（`mochi.*`）、配置键（`mochi.*`）、视图 ID（`mochi-side-preview` / `mochi.sidePreview`）、阅读位置 `mochi.readPosition:`、webview 存储键 `mochi-*`。新增代码不要再引入 `molan.*` 标识。
- **源码层保留 Molan**：`packages/molan-*`、`@molan/*`、`molan.css` / `molan-editor.js`、`MolanEditorProvider` 等类与函数名、`window.MolanEditor` / `MolanI18n` / `__MOLAN_*`、CSS 类 `.molan-*`。这些是内部实现名，不为品牌统一而改。

旧标识与新标识的对照，改代码时按此替换：

| 旧 | 新 |
| --- | --- |
| `molan.markdownEditor` | `mochi.markdownEditor` |
| `molan.sidePreview` | `mochi.sidePreview` |
| `molan-side-preview` | `mochi-side-preview` |
| `molan.*`（命令、配置） | `mochi.*` |
| `molan.readPosition:` | `mochi.readPosition:` |
| `molan-theme` / `molan-type` / `molan-flow-curve` 等 | `mochi-theme` / `mochi-type` / `mochi-flow-curve` 等 |

上游是 `fengshihao/molan`（MIT），README 的上游链接与 `CHANGELOG` 历史条目保留，不算旧名残留。

## 命令

```bash
pnpm install
pnpm build                 # protocol / core / host
pnpm test                  # 三个包单测
pnpm check                 # check-pr + 扩展编译与结构检查

pnpm vscode:mochi          # 只编译扩展
pnpm vscode:mochi:package  # extension/mochi-md-*.vsix
pnpm vscode:mochi:install  # 打包并安装到本机编辑器
pnpm release               # 自检、打标签、推送（先 --dry-run）
pnpm publish:extension     # 打包 + Open VSX + 商店管理页
```

## 约束

- `packages/molan-core` 是编辑器与纸面样式的唯一真源；`extension/media` 由构建同步，不手改。
- 编辑相关改动同时跑 `pnpm test`；扩展 UI 改动用 vsix 或开发宿主肉眼验收。
- webview 受 CSP 限制：不依赖远程脚本、远程字体或内联脚本。
- 一个提交只做一件事；提交前 `pnpm check` 必须绿。
- 发版只走 `pnpm release` / `pnpm publish:extension`，不手改标签与 Release。

## 发版

1. 调高 `extension/package.json` 的 `version`。
2. 干净的 `main` 上跑 `pnpm release --dry-run` 看说明，确认后 `pnpm release`。
3. CI 打包 `.vsix`、创建 GitHub Release，并在配置 `OVSX_PAT` 时发 Open VSX。

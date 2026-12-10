<p align="center">
  <img src="extension/icon.png" alt="molan" width="88" height="88" />
</p>

<h1 align="center">墨览 · molan</h1>

<p align="center">
  <strong>打开即阅读，要点再编辑。</strong><br />
  <em>Open to read. Click to edit.</em>
</p>

<p align="center">
  面向 VS Code / Cursor 的 Markdown 纸面工具。<br />
  默认预览、点一下再编辑，样式、表格、Mermaid、公式与导出都在同一张纸上。
</p>

<p align="center">
  <a href="https://open-vsx.org/extension/fengshihao/molan-markdown"><img alt="Open VSX" src="https://img.shields.io/badge/Open%20VSX-molan--markdown-3D4A42?style=for-the-badge&labelColor=141C18" /></a>
  <a href="https://marketplace.visualstudio.com/items?itemName=fengshihao.molan-markdown"><img alt="VS Marketplace" src="https://img.shields.io/badge/VS%20Marketplace-molan--markdown-007ACC?style=for-the-badge&labelColor=141C18" /></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/License-MIT-8A9A90?style=for-the-badge&labelColor=141C18" /></a>
</p>

<p align="center">
  <img src="extension/media/intro.gif" alt="墨览：打开即阅读，要点再编辑" width="760" />
</p>

---

## 它是什么

| | |
| --- | --- |
| **先读后改** | 打开 `.md` 默认预览；点「编辑」或双击段落再改，不必一上来面对源码墙 |
| **纸面** | 宣纸、墨夜、终端、胭脂、青石、薄雾、朱砂、Nord Dark、Nord Light，可微调亮度 / 对比 / 强调色 |
| **内容** | 表格（Tab 跳格）、任务列表、数学公式、代码块、Mermaid 流程图 |
| **阅读工具** | 查找替换、大纲、文内跳转、阅读位置记忆、侧边栏实时预览 |
| **导出** | PDF / 图片 / 可打印 HTML，保存写回原文件 |

扩展 ID：`fengshihao.molan-markdown`

---

## 快速开始

```bash
git clone https://github.com/fengshihao/molan.git
cd molan
pnpm install
pnpm build

pnpm vscode:molan:package   # 打包 .vsix
pnpm vscode:molan:install   # 安装到本机 Cursor / VS Code
```

| 命令 | 用途 |
| --- | --- |
| `pnpm build` | 构建 protocol / core / host |
| `pnpm test` | 跑三个包的单测 |
| `pnpm check` | 提交前检查：check-pr + 扩展编译与结构检查 |
| `pnpm vscode:molan:package` | 产出 `extension/molan-markdown-*.vsix` |
| `pnpm vscode:molan:install` | 打包并安装到本机编辑器 |
| `pnpm release` | 维护者发版：自检、打标签、推送 |
| `pnpm publish:extension` | 打包并发 Open VSX，打开商店管理页 |

---

## 仓库结构

```text
extension/                 VS Code / Cursor 扩展（入口、media、检查、打包）
packages/molan-protocol    @molan/protocol — 宿主协议
packages/molan-core        @molan/core    — 编辑器与纸面样式
packages/molan-host        @molan/host    — 壳与桥接
scripts/                   构建、发版、检查工具
docs/                      人与 AI 的说明
```

`extension/media` 由 `packages/molan-core` / `packages/molan-host` 构建同步，不要手改。

---

## 开发

开发规则与命令见 [`AGENTS.md`](AGENTS.md)。提交前跑：

```bash
pnpm build && pnpm test && pnpm check
```

---

## 发版（维护者）

1. 调高 `extension/package.json` 的 `version` 并合并到 `main`。
2. 在干净的 `main` 上执行 `pnpm release`（先看 `pnpm release --dry-run`）。
3. CI 会创建 GitHub Release、上传 `.vsix`，并在配置了 `OVSX_PAT` 时发布到 Open VSX。

日常只发扩展也可用 `pnpm publish:extension`（需要本机 `OVSX_PAT`）。

---

## DesignWeave

DesignWeave 工作台通过并列的 `file:../molan` 引用 `@molan/host`。

---

## License

[MIT](LICENSE) · © molan contributors

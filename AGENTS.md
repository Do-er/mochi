# AGENTS.md — 墨览开发规则

个人维护的 VS Code / Cursor Markdown 扩展。本文件是开发与 AI 协作的唯一规则源。

## 仓库

```text
extension/                扩展壳、webview media、打包与检查脚本
packages/molan-protocol   宿主协议与类型
packages/molan-core       编辑器逻辑与 molan.css（唯一真源）
packages/molan-host       webview 壳、iframe 桥、VS Code 桥
scripts/                  构建、检查、发版工具
```

## 命令

```bash
pnpm install
pnpm build                 # protocol / core / host
pnpm test                  # 三个包单测
pnpm check                 # check-pr + 扩展编译与结构检查

pnpm vscode:molan          # 只编译扩展
pnpm vscode:molan:package  # extension/molan-markdown-*.vsix
pnpm vscode:molan:install  # 打包并安装到本机编辑器
pnpm release               # 自检、打标签、推送（先 --dry-run）
pnpm publish:extension     # 打包 + Open VSX + 商店管理页
```

快速看真实 webview：

```bash
pnpm --filter molan-markdown compile
code --extensionDevelopmentPath="$PWD/extension" "$PWD"
```

## 约束

- `packages/molan-core` 是编辑器与纸面样式的唯一真源；`extension/media` 由构建同步，不手改。
- 编辑相关改动同时跑 `pnpm test`；扩展 UI 改动用 vsix 或开发宿主肉眼验收。
- webview 受 CSP 限制：不依赖远程脚本、远程字体或内联脚本。
- 一个提交只做一件事；提交前 `pnpm check` 必须绿。
- 不提交 `extension/out/`、`extension/media/vditor/`、`*.vsix`、密钥或 `.env` 实值。
- 发版只走 `pnpm release` / `pnpm publish:extension`，不手改标签与 Release。

## 发版

1. 调高 `extension/package.json` 的 `version`。
2. 干净的 `main` 上跑 `pnpm release --dry-run` 看说明，确认后 `pnpm release`。
3. CI 打包 `.vsix`、创建 GitHub Release，并在配置 `OVSX_PAT` 时发 Open VSX。

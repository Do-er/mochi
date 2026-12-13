# AGENTS.md

产品名 **Mochi MD**，扩展 ID `doer.mochi-md`。`molan` 是内部实现名，不要为了品牌统一去改它；新增对外标识一律用 `mochi.*`（例如 `mochi.markdownEditor`），内部源码与 CSS 类保留 `.molan-*`。

## 硬约束

- `packages/molan-core` 是编辑器与纸面样式的唯一真源；`extension/media` 由构建同步，不要手改。
- webview 受 CSP 限制：不依赖远程脚本、远程字体或内联脚本。
- 提交前 `pnpm build && pnpm test && pnpm check` 必须绿。
- 发版只走 `pnpm release` / `pnpm publish:extension`，不手改 tag 与 Release。

# Mochi MD 自动发布配置手册

本手册说明如何让「推送 `v*` tag」后自动完成三件事：

1. 创建 GitHub Release，并附上 `.vsix`
2. 发布到 Open VSX（PAT 方案）
3. 发布到 VS Code Marketplace（OIDC Trusted Publishing 方案）

两个商店的发布链路彼此独立，可以单独启用，也可以同时启用。工作流文件是 `.github/workflows/publish-extension.yml`。

---

## 整体流程

push `v1.0.0` 这样的 tag（匹配 `v*`）后自动执行：

```text
安装依赖 → 打包 vsix → 生成 release notes → 创建 GitHub Release
→ 发布 Open VSX → 发布 VS Code Marketplace
```

---

## 方案一：Open VSX 自动发布（PAT）

### 1. 获取 `OVSX_PAT`

1. 登录 [open-vsx.org](https://open-vsx.org/)。
2. 打开 [User Settings → Access Tokens](https://open-vsx.org/user-settings/tokens)，生成一个新的访问 token。
3. 确认 token 所属账号是 `Doer` namespace 的 owner / member，并有发布权限。namespace 管理页：
   [https://open-vsx.org/user-settings/namespaces/Doer](https://open-vsx.org/user-settings/namespaces/Doer)

### 2. 配置 GitHub Repository secret

在 GitHub 仓库 → **Settings → Secrets and variables → Actions → Repository secrets** 新建：

| Name        | Value                          |
| ----------- | ------------------------------ |
| `OVSX_PAT`  | 上一步生成的 Open VSX token    |

> 选 **Repository secrets**，不要选 Environment secrets。当前 workflow 没有声明 `environment:`，只能读到 Repository secrets。

### 3. 工作流说明

Open VSX 发布步骤已就绪，无需改动。它使用 `ovsx publish <vsix> -p "$OVSX_PAT"`；若 `OVSX_PAT` 未配置，该步骤会跳过并打印提示，不影响其他步骤。

### 4. 注意点

- **namespace 要先存在**：发布前确保 `Doer` namespace 已在 Open VSX 创建并归该账号所有。
- **版本不能重复发布**：同一个版本号在 Open VSX 只能发布一次，重复会失败。
- **token 有有效期**：到期后需要重新生成并更新 secret。

---

## 方案二：VS Code Marketplace 自动发布（OIDC Trusted Publishing）

该方案不存储 PAT，通过 GitHub Actions 的 OIDC token 与 Marketplace 建立信任关系。

### 1. 创建 Trusted Publishing 策略

1. 登录 [VS Marketplace publisher 管理页](https://marketplace.visualstudio.com/manage/publishers)。
2. 打开 publisher **Doer**，进入 **Trusted Publishing**。
3. 点 **Create**，填写：

| 字段              | 值                    |
| ----------------- | --------------------- |
| Policy name       | 任意，如 `Release workflow` |
| Repository owner  | `Do-er`               |
| Repository        | `mochi`               |
| Workflow          | `publish-extension.yml` |
| Environment       | 留空（当前 workflow 未使用 GitHub environment） |

### 2. 工作流要求

- 顶层 `permissions` 需包含 `id-token: write`（用于请求 OIDC token）。
- 发布步骤使用 `npx --yes @vscode/vsce publish --oidc --packagePath <vsix>`，`--oidc` 会自动使用 GitHub Actions 的 OIDC token，**不需要** `VSCE_PAT`。

当前仓库的 `.github/workflows/publish-extension.yml` 已经按上述要求配置好。

### 3. 注意点

- **策略字段必须完全匹配**：`Repository owner`、`Repository`、`Workflow` 三者要和实际 GitHub 仓库、workflow 文件名严格一致，否则 token 交换会失败。
- **`publisher` 必须匹配**：`extension/package.json` 里的 `"publisher"` 当前是 `"Doer"`，与 publisher 一致，不要改成小写。
- **先建策略再推 tag**：Marketplace OIDC 步骤没有「未配置则跳过」的兜底。如果策略还没创建就推 tag，这一步会失败（GitHub Release 和 Open VSX 可能已经成功，但整个 job 会显示红）。
- **版本唯一**：同一版本号在 Marketplace 不能重复发布。
- **公开仓库无需额外激活**：公开仓库创建策略后直接可用；私有仓库才需要在 48 小时内成功跑一次以激活策略。
- **OIDC token 一次性且 15 分钟过期**：由 vsce 内部自动处理，无需人工干预。

---

## 两个商店的关系

| 商店 | 授权方式 | 需要的 secret / 配置 | 是否已经就绪 |
| ---- | -------- | ------------------- | ------------ |
| Open VSX | PAT | `OVSX_PAT`（Repository secret） | workflow 已就绪，配 secret 即生效 |
| VS Marketplace | OIDC Trusted Publishing | 无 secret；需在 Marketplace 建策略 | workflow 已改好，建策略即生效 |

两者互不影响：改 Marketplace 发布步骤不会碰 Open VSX；Open VSX 仍使用 `OVSX_PAT`。

---

## 发布前本地自检

推 tag 之前建议先本地验证打包：

```bash
pnpm vscode:mochi:package
```

确认能生成 `extension/mochi-md-*.vsix`，且 `extension/package.json` 的 `version` 与要打的 tag 一致。商店不允许重复发布同一版本，每次发布前先调高 `version`。

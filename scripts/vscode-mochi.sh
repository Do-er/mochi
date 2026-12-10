#!/usr/bin/env bash
# 本地编译 Mochi MD VS Code 扩展（extension）
# 兼容 macOS / Linux / Windows Git Bash
# 用法：
#   bash scripts/vscode-mochi.sh            # 同步媒体并编译 TypeScript
#   bash scripts/vscode-mochi.sh package    # 编译并生成 .vsix
#   bash scripts/vscode-mochi.sh install    # 打包后安装到 VS Code
#   bash scripts/vscode-mochi.sh check      # 编译并跑检查
#   pnpm vscode:mochi / pnpm vscode:mochi:package / pnpm vscode:mochi:install
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
EXT_DIR="${ROOT}/extension"
ACTION="${1:-compile}"

cd "${ROOT}"

need_pnpm() {
  if ! command -v pnpm >/dev/null 2>&1; then
    echo "需要 pnpm（仓库 packageManager: pnpm@8.6.9）" >&2
    exit 1
  fi
}

ensure_deps() {
  need_pnpm
  node "${EXT_DIR}/scripts/ensure-deps.mjs"
}

latest_vsix() {
  local vsix=""
  vsix="$(ls -t "${EXT_DIR}"/mochi-md-*.vsix 2>/dev/null | head -n 1 || true)"
  if [[ -z "${vsix}" ]]; then
    echo "未找到 ${EXT_DIR}/mochi-md-*.vsix，请先 package" >&2
    exit 1
  fi
  echo "${vsix}"
}

install_cli() {
  if command -v code >/dev/null 2>&1; then
    echo "code"
    return 0
  fi
  echo ""
}

run_compile() {
  ensure_deps
  echo "==> 编译 Mochi MD 扩展（@molan/core / @molan/host 构建 + sync-media + tsc）"
  pnpm --filter mochi-md compile
  echo "编译完成：${EXT_DIR}/out"
  echo "调试：仓库根目录按 F5（「运行 Mochi MD 扩展」）"
  echo "装到本机：pnpm vscode:mochi:install"
}

run_package() {
  ensure_deps
  echo "==> 打包 Mochi MD 扩展 .vsix"
  pnpm --filter mochi-md package
  echo "已生成：$(latest_vsix)"
}

run_install() {
  run_package
  local vsix cli
  vsix="$(latest_vsix)"
  cli="$(install_cli)"
  if [[ -z "${cli}" ]]; then
    echo "未找到 code 命令行。可手动安装：" >&2
    echo "  code --install-extension \"${vsix}\"" >&2
    exit 1
  fi
  echo "==> 安装到 ${cli}"
  "${cli}" --install-extension "${vsix}" --force
  echo "已安装 ${vsix}"
  echo "请重载窗口后打开任意 .md 文件。"
}

run_check() {
  ensure_deps
  echo "==> 编译并检查 Mochi MD 扩展"
  pnpm --filter mochi-md check
}

case "${ACTION}" in
  compile)
    run_compile
    ;;
  package)
    run_package
    ;;
  install)
    run_install
    ;;
  check)
    run_check
    ;;
  -h|--help|help)
    sed -n '2,9p' "$0"
    ;;
  *)
    echo "未知命令：${ACTION}" >&2
    echo "用法：bash scripts/vscode-mochi.sh [compile|package|install|check]" >&2
    exit 1
    ;;
esac

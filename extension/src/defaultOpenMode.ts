import * as vscode from "vscode";

const MARKDOWN_PATTERNS = ["*.md", "*.markdown", "*.mdown", "*.mdx"] as const;
const MOCHI_VIEW_TYPE = "mochi.markdownEditor";

let syncing = false;

export function isDefaultSourceMode(): boolean {
  const assoc = vscode.workspace
    .getConfiguration("workbench")
    .get<Record<string, string>>("editorAssociations");
  const mdAssoc = assoc?.["*.md"];
  if (mdAssoc === "default") return true;
  if (mdAssoc === MOCHI_VIEW_TYPE) return false;
  return vscode.workspace.getConfiguration("mochi").get<string>("defaultOpenMode") === "source";
}

export async function applyDefaultSourceMode(enabled: boolean, notify = false): Promise<void> {
  if (syncing) return;
  syncing = true;
  try {
    const target = enabled ? "default" : MOCHI_VIEW_TYPE;
    const wb = vscode.workspace.getConfiguration("workbench");
    const assoc = { ...(wb.get<Record<string, string>>("editorAssociations") ?? {}) };
    let assocChanged = false;
    for (const pat of MARKDOWN_PATTERNS) {
      if (assoc[pat] !== target) {
        assoc[pat] = target;
        assocChanged = true;
      }
    }
    if (assocChanged) {
      await wb.update("editorAssociations", assoc, vscode.ConfigurationTarget.Global);
    }

    const mochiCfg = vscode.workspace.getConfiguration("mochi");
    const mode = enabled ? "source" : "preview";
    if (mochiCfg.get<string>("defaultOpenMode") !== mode) {
      await mochiCfg.update("defaultOpenMode", mode, vscode.ConfigurationTarget.Global);
    }

    if (notify) {
      void vscode.window.showInformationMessage(
        enabled
          ? "已设为默认用源码打开（对后续打开的 Markdown 生效）"
          : "已恢复默认用 Mochi 打开（对后续打开的 Markdown 生效）",
      );
    }
  } finally {
    syncing = false;
  }
}

export function isSyncingDefaultOpenMode(): boolean {
  return syncing;
}

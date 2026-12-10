import * as vscode from "vscode";
import { MOLAN_ISSUES_CHOOSE } from "@molan/host";
import { MolanEditorProvider } from "./markdownEditorProvider";
import { MolanSidePreviewProvider } from "./sidePreviewProvider";

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(MolanEditorProvider.register(context));
  const sidePreview = MolanSidePreviewProvider.register(context);
  context.subscriptions.push(sidePreview.disposable);

  context.subscriptions.push(
    vscode.commands.registerCommand("mochi.openPreviewInSidePanel", async (uri?: vscode.Uri) => {
      await sidePreview.provider.show(uri);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("mochi.openWith", async (uri?: vscode.Uri) => {
      const target = uri ?? getActiveEditorUri();
      if (!target) {
        void vscode.window.showWarningMessage("请先选择一个 Markdown 文件");
        return;
      }
      await vscode.commands.executeCommand("vscode.openWith", target, MolanEditorProvider.viewType);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("mochi.setAsDefault", async () => {
      const config = vscode.workspace.getConfiguration("workbench");
      const current = {
        ...(config.get<Record<string, string>>("editorAssociations") ?? {}),
      };
      current["*.md"] = MolanEditorProvider.viewType;
      current["*.markdown"] = MolanEditorProvider.viewType;
      current["*.mdown"] = MolanEditorProvider.viewType;
      current["*.mdx"] = MolanEditorProvider.viewType;
      await config.update("editorAssociations", current, vscode.ConfigurationTarget.Global);
      void vscode.window.showInformationMessage(
        "已将 Mochi 设为 Markdown 默认编辑器。点击 .md 文件将用 Mochi 打开。",
      );
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("mochi.reopenAsText", async () => {
      const target = getActiveEditorUri();
      if (!target) {
        void vscode.window.showWarningMessage("当前没有可切换的 Markdown 文件");
        return;
      }
      await vscode.commands.executeCommand("vscode.openWith", target, "default");
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("mochi.find", () => {
      MolanEditorProvider.postToActive("find");
    }),
    vscode.commands.registerCommand("mochi.findNext", () => {
      MolanEditorProvider.postToActive("findNext");
    }),
    vscode.commands.registerCommand("mochi.findPrev", () => {
      MolanEditorProvider.postToActive("findPrev");
    }),
    vscode.commands.registerCommand("mochi.formatBold", () => {
      MolanEditorProvider.postToActive("formatBold");
    }),
    vscode.commands.registerCommand("mochi.cut", () => MolanEditorProvider.postToActive("cut")),
    vscode.commands.registerCommand("mochi.undo", () => MolanEditorProvider.postToActive("undo")),
    vscode.commands.registerCommand("mochi.redo", () => MolanEditorProvider.postToActive("redo")),
    vscode.commands.registerCommand("mochi.formatItalic", () => {
      MolanEditorProvider.postToActive("formatItalic");
    }),
    vscode.commands.registerCommand("mochi.formatLink", () => {
      MolanEditorProvider.postToActive("formatLink");
    }),
    vscode.commands.registerCommand("mochi.toggleMode", () => MolanEditorProvider.postToActive("toggleMode")),
    vscode.commands.registerCommand("mochi.outlineToggle", () => {
      MolanEditorProvider.postToActive("outlineToggle");
    }),
    vscode.commands.registerCommand("mochi.reportFeedback", async () => {
      if (MolanEditorProvider.postToActive("openFeedback")) return;
      await vscode.env.openExternal(vscode.Uri.parse(MOLAN_ISSUES_CHOOSE));
    }),
  );
}

function getActiveEditorUri(): vscode.Uri | undefined {
  if (vscode.window.activeTextEditor?.document.uri) {
    return vscode.window.activeTextEditor.document.uri;
  }
  const tab = vscode.window.tabGroups.activeTabGroup.tabs.find((item) => item.isActive);
  const input = tab?.input as { uri?: vscode.Uri } | undefined;
  return input?.uri;
}

export function deactivate(): void {
  /* no-op */
}

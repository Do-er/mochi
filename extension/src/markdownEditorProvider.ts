import * as vscode from "vscode";
import type { HostToFrameMessage } from "@molan/protocol";
import { savePastedImageBeside } from "./savePastedImage.js";
import {
  asFrameMessage,
  buildMolanWebviewHtml,
  fileNameFromUri,
  getMolanLocalRoots,
  openRelativeLink,
  readMolanFontConfig,
  savePrintableHtml,
} from "./webviewHelpers.js";
import { isDefaultSourceMode } from "./defaultOpenMode.js";

export class MolanDocument implements vscode.CustomDocument {
  readonly uri: vscode.Uri;
  content: string;
  savedContent: string;
  restoredFromBackup = false;
  private readonly _onDidDispose = new vscode.EventEmitter<void>();
  readonly onDidDispose = this._onDidDispose.event;

  constructor(uri: vscode.Uri, content: string, savedContent = content) {
    this.uri = uri;
    this.content = content;
    this.savedContent = savedContent;
  }

  static async create(
    uri: vscode.Uri,
    backupId: string | undefined,
  ): Promise<MolanDocument> {
    const source = backupId ? vscode.Uri.parse(backupId) : uri;
    const data = await vscode.workspace.fs.readFile(source);
    const content = new TextDecoder("utf-8").decode(data);
    let savedContent = content;
    if (backupId) {
      try {
        const saved = await vscode.workspace.fs.readFile(uri);
        savedContent = new TextDecoder("utf-8").decode(saved);
      } catch {
        /* 原文件已删除时，撤销只能退回备份内容 */
      }
    }
    const document = new MolanDocument(uri, content, savedContent);
    document.restoredFromBackup = Boolean(backupId);
    return document;
  }

  dispose(): void {
    this._onDidDispose.fire();
    this._onDidDispose.dispose();
  }
}

export class MolanEditorProvider implements vscode.CustomEditorProvider<MolanDocument> {
  static readonly viewType = "mochi.markdownEditor";
  private static instance: MolanEditorProvider | undefined;

  private readonly _onDidChangeCustomDocument =
    new vscode.EventEmitter<vscode.CustomDocumentEditEvent<MolanDocument>>();
  readonly onDidChangeCustomDocument = this._onDidChangeCustomDocument.event;

  private readonly panels = new Map<string, vscode.WebviewPanel>();
  private readonly wordCounts = new Map<string, number>();
  private readonly statusBarItem: vscode.StatusBarItem | undefined;
  private readonly readPositionStore: ReadPositionStore;

  static register(context: vscode.ExtensionContext): vscode.Disposable {
    const provider = new MolanEditorProvider(context);
    MolanEditorProvider.instance = provider;
    if (provider.statusBarItem) {
      context.subscriptions.push(provider.statusBarItem);
    }
    return vscode.window.registerCustomEditorProvider(
      MolanEditorProvider.viewType,
      provider,
      {
        webviewOptions: { retainContextWhenHidden: true },
        supportsMultipleEditorsPerDocument: false,
      },
    );
  }

  static postToActive(
    type:
      | "find"
      | "findNext"
      | "findPrev"
      | "openFeedback"
      | "formatBold"
      | "cut"
      | "formatItalic"
      | "formatLink"
      | "toggleMode"
      | "outlineToggle",
  ): boolean {
    const provider = MolanEditorProvider.instance;
    if (!provider) return false;
    for (const panel of provider.panels.values()) {
      if (panel.active) {
        void panel.webview.postMessage({ type });
        return true;
      }
    }
    return false;
  }

  static broadcastDefaultSourceMode(enabled: boolean): void {
    const provider = MolanEditorProvider.instance;
    if (!provider) return;
    for (const panel of provider.panels.values()) {
      void panel.webview.postMessage({ type: "setDefaultSourceMode", enabled });
    }
  }

  constructor(private readonly context: vscode.ExtensionContext) {
    this.readPositionStore = new ReadPositionStore(context.workspaceState);
    if (typeof vscode.window?.createStatusBarItem === "function") {
      this.statusBarItem = vscode.window.createStatusBarItem(
        vscode.StatusBarAlignment?.Right ?? 2,
        100,
      );
      this.statusBarItem.tooltip = "Mochi Markdown 字数统计";
    }
  }

  private syncStatusBar(): void {
    if (!this.statusBarItem) return;
    for (const [key, panel] of this.panels.entries()) {
      if (!panel.active) continue;
      const count = this.wordCounts.get(key);
      if (count !== undefined) {
        this.statusBarItem.text = `${count.toLocaleString()} 字`;
        this.statusBarItem.show();
        return;
      }
    }
    this.statusBarItem.hide();
  }

  async openCustomDocument(
    uri: vscode.Uri,
    openContext: vscode.CustomDocumentOpenContext,
    _token: vscode.CancellationToken,
  ): Promise<MolanDocument> {
    const document = await MolanDocument.create(uri, openContext.backupId);
    if (document.restoredFromBackup) {
      const backupContent = document.content;
      const savedContent = document.savedContent;
      queueMicrotask(() => {
        this._onDidChangeCustomDocument.fire({
          document,
          label: "恢复备份",
          undo: async () => {
            this.applyContent(document, savedContent);
          },
          redo: async () => {
            this.applyContent(document, backupContent);
          },
        });
      });
    }
    return document;
  }

  private applyContent(document: MolanDocument, value: string): void {
    document.content = value;
    const panel = this.panels.get(document.uri.toString());
    if (!panel) return;
    const msg: HostToFrameMessage = {
      type: "setContent",
      value,
      fileName: fileNameFromUri(document.uri),
      dirty: false,
      keepMode: true,
    };
    void panel.webview.postMessage(msg);
  }

  async resolveCustomEditor(
    document: MolanDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken,
  ): Promise<void> {
    const key = document.uri.toString();
    this.panels.set(key, webviewPanel);

    webviewPanel.webview.options = {
      enableScripts: true,
      localResourceRoots: getMolanLocalRoots(this.context.extensionUri, document.uri),
    };
    webviewPanel.webview.html = buildMolanWebviewHtml(this.context, webviewPanel.webview, {
      documentUri: document.uri,
    });

    const fileName = fileNameFromUri(document.uri);
    let ready = false;

    const postContent = (value: string) => {
      const msg: HostToFrameMessage = {
        type: "setContent",
        value,
        fileName,
        dirty: false,
        keepMode: true,
      };
      void webviewPanel.webview.postMessage(msg);
    };

    const sendInit = () => {
      const msg: HostToFrameMessage = {
        type: "init",
        value: document.content,
        fileName,
        dirty: document.restoredFromBackup,
        readPosition: this.readPositionStore.get(document.uri),
      };
      void webviewPanel.webview.postMessage(msg);
    };

    const changeSub = webviewPanel.webview.onDidReceiveMessage(async (raw) => {
      const msg = asFrameMessage(raw);
      if (!msg) return;
      if (msg.type === "ready") {
        ready = true;
        sendInit();
        void webviewPanel.webview.postMessage(readMolanFontConfig());
        void webviewPanel.webview.postMessage({
          type: "setDefaultSourceMode",
          enabled: isDefaultSourceMode(),
        });
        return;
      }
      if (msg.type === "toggleDefaultSourceMode") {
        await vscode.commands.executeCommand("mochi.toggleDefaultSourceMode");
        return;
      }
      if (msg.type === "change") {
        // Vditor setValue/getValue 往返可能规范化 Markdown；webview 已过滤，这里再挡一层。
        const previous = document.content;
        const next = msg.value;
        if (next === previous) return;
        document.content = next;
        this._onDidChangeCustomDocument.fire({
          document,
          label: "编辑",
          undo: async () => {
            document.content = previous;
            postContent(previous);
          },
          redo: async () => {
            document.content = next;
            postContent(next);
          },
        });
        return;
      }
      if (msg.type === "history") {
        await vscode.commands.executeCommand(msg.value);
        return;
      }
      if (msg.type === "save") {
        await vscode.commands.executeCommand("workbench.action.files.save");
        return;
      }
      if (msg.type === "quickOpen") {
        await vscode.commands.executeCommand("workbench.action.quickOpen");
        return;
      }
      if (msg.type === "openRelative") {
        await openRelativeLink(document.uri, msg.value, MolanEditorProvider.viewType);
        return;
      }
      if (msg.type === "openExternal") {
        await vscode.env.openExternal(vscode.Uri.parse(msg.value));
        return;
      }
      if (msg.type === "copyText") {
        await vscode.env.clipboard.writeText(msg.value);
        return;
      }
      if (msg.type === "saveReadPosition") {
        // 每份文档记一个阅读位置，关掉再打开时停在上次看到的地方
        void this.readPositionStore.set(document.uri, msg.value);
        return;
      }
      if (msg.type === "wordCount") {
        this.wordCounts.set(key, msg.count);
        this.syncStatusBar();
        return;
      }
      if (msg.type === "saveExport") {
        void savePrintableHtml(webviewPanel.webview, document.uri, msg);
        return;
      }
      if (msg.type === "savePastedImage") {
        const reply = async () => {
          const out: HostToFrameMessage = {
            type: "pastedImage",
            requestId: msg.requestId,
            markdown: "",
          };
          try {
            const bytes = Uint8Array.from(Buffer.from(msg.data, "base64"));
            out.markdown = await savePastedImageBeside(document.uri, msg.mime, bytes);
          } catch (err) {
            if (String(err).includes("need-saved-file")) {
              void vscode.window.showWarningMessage(
                "请先保存文档，才能把截图存到文件旁边。",
              );
            } else {
              void vscode.window.showWarningMessage("无法保存粘贴的截图。");
            }
          }
          void webviewPanel.webview.postMessage(out);
        };
        void reply();
        return;
      }
    });

    const watcher = vscode.workspace.createFileSystemWatcher(
      new vscode.RelativePattern(vscode.Uri.joinPath(document.uri, ".."), fileName),
    );
    const reloadIfClean = async () => {
      const panel = this.panels.get(key);
      if (!panel) return;
      const data = await vscode.workspace.fs.readFile(document.uri);
      const text = new TextDecoder("utf-8").decode(data);
      if (text === document.content) return;
      // 有未保存更改时不覆盖正在编辑的内容
      const dirty = vscode.window.tabGroups.all
        .flatMap((g) => g.tabs)
        .some((tab) => {
          const input = tab.input as { uri?: vscode.Uri } | undefined;
          return input?.uri?.toString() === key && tab.isDirty;
        });
      if (dirty) return;
      document.content = text;
      document.savedContent = text;
      if (ready) {
        const msg: HostToFrameMessage = {
          type: "setContent",
          value: text,
          fileName,
          dirty: false,
          keepMode: true,
        };
        void panel.webview.postMessage(msg);
      }
    };
    watcher.onDidChange(() => { void reloadIfClean(); });
    const cfgSub = vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration("molan")) {
        void webviewPanel.webview.postMessage(readMolanFontConfig());
      }
    });

    const viewStateSub = webviewPanel.onDidChangeViewState(() => {
      this.syncStatusBar();
    });

    webviewPanel.onDidDispose(() => {
      changeSub.dispose();
      viewStateSub.dispose();
      watcher.dispose();
      cfgSub.dispose();
      this.panels.delete(key);
      this.wordCounts.delete(key);
      this.syncStatusBar();
    });
  }

  async saveCustomDocument(
    document: MolanDocument,
    _cancellation: vscode.CancellationToken,
  ): Promise<void> {
    await this.writeFile(document.uri, document.content);
    document.savedContent = document.content;
    const panel = this.panels.get(document.uri.toString());
    if (panel) {
      const msg: HostToFrameMessage = { type: "saved" };
      void panel.webview.postMessage(msg);
    }
  }

  async saveCustomDocumentAs(
    document: MolanDocument,
    destination: vscode.Uri,
    _cancellation: vscode.CancellationToken,
  ): Promise<void> {
    await this.writeFile(destination, document.content);
    document.savedContent = document.content;
  }

  async revertCustomDocument(
    document: MolanDocument,
    _cancellation: vscode.CancellationToken,
  ): Promise<void> {
    const data = await vscode.workspace.fs.readFile(document.uri);
    document.content = new TextDecoder("utf-8").decode(data);
    document.savedContent = document.content;
    const panel = this.panels.get(document.uri.toString());
    if (panel) {
      const msg: HostToFrameMessage = {
        type: "setContent",
        value: document.content,
        fileName: fileNameFromUri(document.uri),
        dirty: false,
        keepMode: true,
      };
      void panel.webview.postMessage(msg);
    }
  }

  async backupCustomDocument(
    document: MolanDocument,
    context: vscode.CustomDocumentBackupContext,
    _cancellation: vscode.CancellationToken,
  ): Promise<vscode.CustomDocumentBackup> {
    await this.writeFile(context.destination, document.content);
    return {
      id: context.destination.toString(),
      delete: async () => {
        try {
          await vscode.workspace.fs.delete(context.destination);
        } catch {
          /* ignore */
        }
      },
    };
  }

  private async writeFile(uri: vscode.Uri, text: string): Promise<void> {
    await vscode.workspace.fs.writeFile(uri, new TextEncoder().encode(text));
  }
}

/** 每份文档的阅读位置：存 workspaceState，关掉再打开时停在上次看到的地方 */
class ReadPositionStore {
  constructor(private readonly state: vscode.Memento) {}

  private key(uri: vscode.Uri): string {
    return `mochi.readPosition:${uri.toString()}`;
  }

  get(uri: vscode.Uri): string | undefined {
    const value = this.state.get<string>(this.key(uri));
    return typeof value === "string" && value ? value : undefined;
  }

  set(uri: vscode.Uri, value: string): Thenable<void> {
    return this.state.update(this.key(uri), value);
  }
}

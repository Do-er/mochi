import type { EditorApi, FrameToHostMessage, HostToFrameMessage } from "@molan/protocol";
import { parseHostToFrameMessage } from "@molan/protocol";
import { stripMarkdownExtension } from "./link-utils.js";
import { toolbarShortcut } from "./toolbar-shortcut.js";

export type BridgeChrome = {
  readerTitle?: HTMLElement | null;
  statusLeft?: HTMLElement | null;
  statusRight?: HTMLElement | null;
  modeBtn?: HTMLElement | null;
};

export type BridgeCoreOptions = {
  chrome: BridgeChrome;
  post: (msg: FrameToHostMessage) => void;
  toast: (msg: string) => void;
  countWords: (text: string) => number;
  ensureEditor: () => Promise<EditorApi>;
  statusRightSuffix?: string;
};

export function createBridgeCore(options: BridgeCoreOptions) {
  const {
    chrome,
    post,
    toast,
    countWords,
    ensureEditor,
    statusRightSuffix = "",
  } = options;

  let editorApi: EditorApi | null = null;
  let applyingRemote = false;
  let currentFileName = "";
  let baseline = "";
  let editorIdleTimer = 0;
  let lastReportedWords = -1;

  function syncModeButton() {
    const { modeBtn } = chrome;
    if (!modeBtn) return;
    const preview = editorApi?.isPreview?.() ?? false;
    modeBtn.classList.toggle("is-preview", preview);
    modeBtn.classList.toggle("is-on", !preview);
    modeBtn.setAttribute("aria-pressed", preview ? "false" : "true");
    const base = preview ? "编辑" : "退出编辑";
    const label = toolbarShortcut(base, "E");
    modeBtn.title = label;
    modeBtn.setAttribute("aria-label", label);
  }

  function setChrome(input: { fileName?: string; value?: string }) {
    const { fileName, value } = input;
    if (fileName) {
      currentFileName = fileName;
      if (chrome.readerTitle) {
        chrome.readerTitle.textContent = stripMarkdownExtension(fileName);
      }
    }

    if (chrome.statusLeft) {
      chrome.statusLeft.textContent = currentFileName || "Mochi";
    }

    const text = value ?? (editorApi ? editorApi.getValue() : "");
    const words = countWords(text);
    if (chrome.statusRight) {
      chrome.statusRight.textContent = statusRightSuffix || `${words} 字`;
    }
    if (!statusRightSuffix && words !== lastReportedWords) {
      lastReportedWords = words;
      post({ type: "wordCount", count: words });
    }

    syncModeButton();
  }

  function flushInput() {
    clearTimeout(editorIdleTimer);
    if (applyingRemote || !editorApi) return;
    const value = editorApi.getValue();
    setChrome({ value });
    // 一律上报：撤销回上次保存点也要让宿主知道，才能同步内容与脏状态
    post({ type: "change", value });
  }

  function scheduleEditorIdleWork() {
    clearTimeout(editorIdleTimer);
    editorIdleTimer = window.setTimeout(flushInput, 180);
  }

  async function applyHostContent(msg: Extract<HostToFrameMessage, { type: "init" | "setContent" }>) {
    const api = await ensureEditor();
    editorApi = api;
    clearTimeout(editorIdleTimer);
    applyingRemote = true;
    const incoming = msg.value ?? "";
    // 已在预览则只 setValue 一次；从编辑退出时跳过「先渲旧文」再渲新文
    if (!msg.keepMode && !api.isPreview()) {
      const setPreview = api.setPreview as (
        on: boolean,
        opts?: { skipRender?: boolean }
      ) => boolean | Promise<boolean>;
      await setPreview(true, { skipRender: true });
    }
    await api.setValue(incoming, true, msg.keepScroll ? { keepScroll: true } : undefined);
    baseline = api.getValue();
    applyingRemote = false;
    setChrome({
      fileName: msg.fileName || currentFileName,
      value: incoming,
    });
  }

  async function handleSaved() {
    if (editorApi) baseline = editorApi.getValue();
    setChrome({ value: baseline });
    toast("已保存");
  }

  function bindEditor(api: EditorApi) {
    editorApi = api;
    api.onPreviewChange?.(() => {
      syncModeButton();
    });
  }

  function onEditorInput() {
    if (applyingRemote) return;
    scheduleEditorIdleWork();
  }

  function onEditorCounter() {
    if (applyingRemote || !editorApi || editorApi.isPreview?.()) return;
    setChrome({ value: editorApi.getValue() });
  }

  async function handleHostMessage(data: unknown): Promise<boolean> {
    const msg = parseHostToFrameMessage(data);
    if (!msg) return false;

    if (msg.type === "init" || msg.type === "setContent") {
      await applyHostContent(msg);
      return true;
    }
    if (msg.type === "saved") {
      await handleSaved();
      return true;
    }
    return false;
  }

  return {
    get editorApi() {
      return editorApi;
    },
    setChrome,
    syncModeButton,
    scheduleEditorIdleWork,
    flushInput,
    applyHostContent,
    handleSaved,
    bindEditor,
    onEditorInput,
    onEditorCounter,
    handleHostMessage,
    ensureEditor,
    setBaseline(value: string) {
      baseline = value;
    },
    getBaseline() {
      return baseline;
    },
  };
}

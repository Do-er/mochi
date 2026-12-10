import assert from "node:assert/strict";
import { test } from "node:test";
import { createBridgeCore } from "./core.js";
import type { EditorApi, FrameToHostMessage } from "@molan/protocol";

function mockEl(id: string) {
  return {
    id,
    textContent: "",
    title: "",
    classList: {
      _set: new Set<string>(),
      toggle(name: string, on?: boolean) {
        if (on === undefined) {
          if (this._set.has(name)) this._set.delete(name);
          else this._set.add(name);
        } else if (on) this._set.add(name);
        else this._set.delete(name);
      },
    },
    setAttribute(_name: string, _value: string) {},
  } as unknown as HTMLElement;
}

function mockEditor(value = "# hello"): EditorApi {
  let preview = true;
  return {
    getValue: () => value,
    setValue: async (next: string) => {
      value = next;
    },
    setPreview: async (p: boolean) => {
      preview = p;
      return preview;
    },
    isPreview: () => preview,
    focus: () => {},
    onPreviewChange: () => () => {},
  };
}

test("createBridgeCore applyHostContent 同步 baseline 与 chrome", async () => {
  const readerTitle = mockEl("readerTitle");
  const statusRight = mockEl("statusRight");
  const posted: FrameToHostMessage[] = [];

  const bridge = createBridgeCore({
    chrome: { readerTitle, statusRight },
    post: (msg) => posted.push(msg),
    toast: () => {},
    countWords: (t) => t.length,
    ensureEditor: async () => mockEditor("初始"),
  });

  await bridge.applyHostContent({
    type: "init",
    value: "# 标题\n\n正文",
    fileName: "demo.md",
    dirty: false,
  });

  assert.equal(readerTitle.textContent, "demo");
  assert.match(String(statusRight.textContent), /字/);
  assert.equal(bridge.getBaseline(), "# 标题\n\n正文");
  assert.deepEqual(posted, [{ type: "wordCount", count: 8 }]);
});

test("createBridgeCore 把 keepScroll 交给编辑器", async () => {
  let keepScroll: boolean | undefined;
  const bridge = createBridgeCore({
    chrome: {},
    post: () => {},
    toast: () => {},
    countWords: (t) => t.length,
    ensureEditor: async () => ({
      ...mockEditor("正文"),
      setValue: async (_next: string, _clear?: boolean, opts?: { keepScroll?: boolean }) => {
        keepScroll = opts?.keepScroll;
      },
    }),
  });

  await bridge.applyHostContent({
    type: "setContent",
    value: "正文改了一点",
    fileName: "demo.md",
    keepScroll: true,
  });
  assert.equal(keepScroll, true);
});

test("createBridgeCore handleSaved 更新 baseline 并提示", async () => {
  const toasts: string[] = [];
  const bridge = createBridgeCore({
    chrome: {},
    post: () => {},
    toast: (msg) => toasts.push(msg),
    countWords: (t) => t.length,
    ensureEditor: async () => mockEditor("saved"),
  });

  await bridge.applyHostContent({
    type: "init",
    value: "saved",
    fileName: "a.md",
    dirty: true,
  });
  await bridge.handleSaved();
  assert.deepEqual(toasts, ["已保存"]);
  assert.equal(bridge.getBaseline(), "saved");
});

test("createBridgeCore flushInput 回到基线也会上报", async () => {
  const posts: FrameToHostMessage[] = [];
  const bridge = createBridgeCore({
    chrome: {},
    post: (msg) => posts.push(msg),
    toast: () => {},
    countWords: (t) => t.length,
    ensureEditor: async () => mockEditor("same"),
  });

  await bridge.applyHostContent({
    type: "init",
    value: "same",
    fileName: "a.md",
  });
  posts.length = 0;
  bridge.flushInput();
  assert.deepEqual(posts, [{ type: "change", value: "same" }]);
});

test("createBridgeCore keepMode 不强制切回预览", async () => {
  let preview = false;
  let setPreviewCalls = 0;
  const bridge = createBridgeCore({
    chrome: {},
    post: () => {},
    toast: () => {},
    countWords: (t) => t.length,
    ensureEditor: async () => ({
      ...mockEditor("old"),
      isPreview: () => preview,
      setPreview: async (next: boolean) => {
        setPreviewCalls += 1;
        preview = next;
        return preview;
      },
    }),
  });

  await bridge.applyHostContent({
    type: "setContent",
    value: "new",
    fileName: "a.md",
    keepMode: true,
  });

  assert.equal(setPreviewCalls, 0);
  assert.equal(preview, false);
});

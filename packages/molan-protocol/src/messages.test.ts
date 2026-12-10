import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FrameToHostMessageSchema,
  HostToFrameMessageSchema,
  parseFrameToHostMessage,
  parseHostToFrameMessage,
} from "./index.js";

test("HostToFrameMessageSchema init/setContent 正例", () => {
  const init = HostToFrameMessageSchema.parse({
    type: "init",
    value: "# hello",
    fileName: "demo.md",
    dirty: false,
  });
  assert.equal(init.type, "init");

  const setContent = HostToFrameMessageSchema.parse({
    type: "setContent",
    value: "next",
    fileName: "demo.md",
    dirty: true,
  });
  assert.equal(setContent.dirty, true);
  assert.equal(setContent.keepScroll, undefined);

  const kept = HostToFrameMessageSchema.parse({
    type: "setContent",
    value: "next",
    fileName: "demo.md",
    keepScroll: true,
  });
  assert.equal(kept.keepScroll, true);

  const keptMode = HostToFrameMessageSchema.parse({
    type: "setContent",
    value: "next",
    fileName: "demo.md",
    keepMode: true,
  });
  assert.equal(keptMode.keepMode, true);

  const initWithPosition = HostToFrameMessageSchema.parse({
    type: "init",
    value: "# hello",
    fileName: "demo.md",
    readPosition: "b3o96",
  });
  assert.equal(initWithPosition.readPosition, "b3o96");
  assert.equal(HostToFrameMessageSchema.safeParse({ type: "init", value: "x", readPosition: 3 }).success, false);
});

test("HostToFrameMessageSchema 拒绝缺字段", () => {
  assert.equal(
    HostToFrameMessageSchema.safeParse({ type: "init", value: "x" }).success,
    false,
  );
  assert.equal(
    HostToFrameMessageSchema.safeParse({ type: "unknown" }).success,
    false,
  );
});

test("FrameToHostMessageSchema 正例", () => {
  assert.deepEqual(FrameToHostMessageSchema.parse({ type: "ready" }), { type: "ready" });
  const change = FrameToHostMessageSchema.parse({
    type: "change",
    value: "body",
    dirty: true,
  });
  assert.equal(change.value, "body");
  assert.equal(change.dirty, true);
});

test("parseHostToFrameMessage / parseFrameToHostMessage 安全解析", () => {
  assert.equal(parseHostToFrameMessage(null), null);
  assert.equal(parseHostToFrameMessage({ type: "find" })?.type, "find");
  assert.equal(parseHostToFrameMessage({ type: "formatBold" })?.type, "formatBold");
  assert.equal(parseHostToFrameMessage({ type: "cut" })?.type, "cut");
  assert.equal(parseHostToFrameMessage({ type: "formatItalic" })?.type, "formatItalic");
  assert.equal(parseHostToFrameMessage({ type: "formatLink" })?.type, "formatLink");
  assert.equal(parseHostToFrameMessage({ type: "toggleMode" })?.type, "toggleMode");
  assert.equal(parseHostToFrameMessage({ type: "outlineToggle" })?.type, "outlineToggle");
  assert.equal(parseHostToFrameMessage({ type: "openFeedback" })?.type, "openFeedback");
  assert.equal(
    parseHostToFrameMessage({ type: "setFonts", fontFamily: "LXGW WenKai" })?.type,
    "setFonts",
  );
  assert.equal(parseFrameToHostMessage({ type: "copyText", value: "abc" })?.type, "copyText");
  assert.deepEqual(parseFrameToHostMessage({ type: "history", value: "undo" }), {
    type: "history",
    value: "undo",
  });
  assert.equal(parseFrameToHostMessage({ type: "history", value: "jump" }), null);
  assert.equal(parseFrameToHostMessage({ type: "quickOpen" })?.type, "quickOpen");
  assert.equal(parseFrameToHostMessage({ type: "saveReadPosition", value: "b2o48" })?.value, "b2o48");
  assert.equal(parseFrameToHostMessage({ type: "saveReadPosition" }), null);
  assert.deepEqual(parseFrameToHostMessage({ type: "wordCount", count: 128 }), {
    type: "wordCount",
    count: 128,
  });
  assert.equal(parseFrameToHostMessage({ type: "wordCount", count: -1 }), null);
  assert.equal(
    parseFrameToHostMessage({ type: "savePastedImage", requestId: 2, mime: "image/png", data: "abc" })
      ?.type,
    "savePastedImage",
  );
  assert.equal(
    parseHostToFrameMessage({ type: "pastedImage", requestId: 3, markdown: "![x](a.png)" })?.type,
    "pastedImage",
  );
  assert.equal(
    parseFrameToHostMessage({ type: "saveExport", requestId: 4, filename: "note.html", text: "<p>hi</p>" })
      ?.type,
    "saveExport",
  );
  assert.equal(parseFrameToHostMessage({ type: "saveExport", requestId: 4, filename: "note.html" }), null);
  const savedExport = parseHostToFrameMessage({
    type: "savedExport",
    requestId: 4,
    status: "saved",
    path: "/tmp/note.html",
  });
  assert.equal(savedExport?.type, "savedExport");
  if (savedExport?.type === "savedExport") assert.equal(savedExport.path, "/tmp/note.html");
  assert.equal(
    parseHostToFrameMessage({ type: "savedExport", requestId: 4, status: "nope", path: "" }),
    null,
  );
  assert.equal(
    parseHostToFrameMessage({ type: "setDefaultSourceMode", enabled: true })?.type,
    "setDefaultSourceMode",
  );
  assert.equal(
    parseFrameToHostMessage({ type: "toggleDefaultSourceMode" })?.type,
    "toggleDefaultSourceMode",
  );
});

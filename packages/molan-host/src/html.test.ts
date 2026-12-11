import assert from "node:assert/strict";
import { test } from "node:test";
import { renderHostHtml } from "./html.js";

const assets = {
  molanCss: "./molan.css",
  vditorCss: "./vditor/dist/index.css",
  vditorMethodJs: "./vditor/dist/method.min.js",
  vditorLuteJs: "./vditor/dist/js/lute/lute.min.js",
  vditorIconsJs: "./vditor/dist/js/icons/ant.js",
  editorJs: "./molan-editor.js",
  bridgeJs: "./vscode-bridge.js",
  vditorCdn: "https://cdn/vditor",
  linkBase: "",
};

test("renderHostHtml 含外观三 Tab 与 nonce", () => {
  const html = renderHostHtml({
    assets,
    nonce: "abc123",
    csp: "script-src 'nonce-abc123'",
    feedback: { extensionVersion: "0.1.28", editorVersion: "1.96.0" },
  });
  assert.match(html, /header-prefs/);
  assert.match(html, /prefs-tabs/);
  assert.match(html, /data-prefs-panel="type"/);
  assert.match(html, /data-prefs-panel="font"/);
  assert.match(html, /nonce="abc123"/);
  assert.match(html, /vscode-bridge\.js/);
  assert.match(html, /id="molanFeedback"/);
  assert.doesNotMatch(html, /id="feedbackBtn"/);
  assert.doesNotMatch(html, /id="molanFindBtn"/);
  assert.match(html, /__MOLAN_FEEDBACK__/);
  assert.match(html, /0\.1\.28/);
  assert.doesNotMatch(html, /readerEyebrow/);
  assert.doesNotMatch(html, /googleapis/);
  assert.match(html, /\.lightbox \{ display: none; \}/);
  assert.match(html, /body\.molan-host-vscode \.reader-actions \{ opacity: 0; pointer-events: none; \}/);
});

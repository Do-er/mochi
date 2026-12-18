import { existsSync, readFileSync, writeFileSync, cpSync, mkdtempSync, rmSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { readEditorBody } from "../../packages/molan-core/scripts/editor-modules.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = join(root, "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const editor = pkg.contributes.customEditors[0];

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

assert(pkg.name === "mochi-md", "package name");
assert(editor.viewType === "mochi.markdownEditor", "viewType");
assert(editor.priority === "default", "must be default so clicking .md opens Mochi");
assert(
  editor.selector.some((s) => s.filenamePattern === "*.md"),
  "selector includes *.md",
);
assert(existsSync(join(root, "icon.png")), "marketplace icon.png");
for (const icon of [
  "media/sidebar-icon.svg",
  "media/reopen-as-text-light.svg",
  "media/reopen-as-text-dark.svg",
  "media/open-preview-light.svg",
  "media/open-preview-dark.svg",
]) {
  assert(existsSync(join(root, icon)), `icon ${icon}`);
}
assert(
  pkg.contributes.viewsContainers?.secondarySidebar?.some((c) => c.id === "mochi-side-preview"),
  "secondarySidebar view container registered",
);
assert(
  pkg.contributes.views?.["mochi-side-preview"]?.some(
    (v) => v.id === "mochi.sidePreview" && v.type === "webview",
  ),
  "side preview webview view registered",
);
assert(existsSync(join(root, "LICENSE")), "LICENSE");
assert(existsSync(join(root, "media/molan.css")), "synced molan.css");
assert(existsSync(join(root, "media/molan-editor.js")), "synced molan-editor.js");
assert(existsSync(join(root, "media/vditor/dist/index.min.js")), "vendored vditor");
assert(existsSync(join(root, "media/vditor/dist/method.min.js")), "vendored method.min.js for preview");
assert(existsSync(join(root, "media/vditor/dist/js/mermaid/mermaid.min.js")), "vendored mermaid");
assert(existsSync(join(root, "media/vditor/dist/js/lute/lute.min.js")), "vendored lute");
assert(existsSync(join(root, "media/vditor/dist/js/katex/katex.min.js")), "vendored katex");
assert(existsSync(join(root, "media/vditor/dist/js/highlight.js/highlight.min.js")), "vendored highlight");
assert(!existsSync(join(root, "media/vditor/dist/js/mathjax")), "mathjax must be stripped");
assert(!existsSync(join(root, "media/vditor/dist/js/echarts")), "echarts must be stripped");
assert(!existsSync(join(root, "media/vditor/dist/js/graphviz")), "graphviz must be stripped");
assert(!existsSync(join(root, "media/vditor/dist/js/abcjs")), "abcjs must be stripped");
assert(!existsSync(join(root, "media/vditor/dist/js/markmap")), "markmap must be stripped");
assert(pkg.dependencies?.zod, "extension declares zod so pnpm/tsc can resolve protocol types");
assert(existsSync(join(root, "out/extension.js")), "compiled extension.js");

const js = readFileSync(join(root, "out/extension.js"), "utf8");
assert(!js.includes('require("@molan/host")'), "molan-host must be bundled, not a runtime require");
assert(!js.includes('require("@molan/protocol")'), "molan-protocol must not be a runtime require");
assert(!/\brequire\(["']zod["']\)/.test(js), "zod must be bundled into out/extension.js");
{
  const require = createRequire(join(root, "package.json"));
  let zodPath = "";
  try {
    zodPath = require.resolve("zod");
  } catch {
    try {
      zodPath = createRequire(join(repoRoot, "packages", "molan-protocol", "package.json")).resolve("zod");
    } catch {
      zodPath = "";
    }
  }
  assert(zodPath, "zod is installed for compiling the extension");
}
assert(js.includes("mochi.markdownEditor"), "compiled viewType");
assert(js.includes("mochi.sidePreview"), "compiled side preview viewType");
assert(js.includes("mochi.openPreviewInSidePanel"), "side preview command registered");
assert(js.includes("keepScroll"), "side preview keeps its scroll when the same document updates");
assert(js.includes("previewHold"), "side preview stays on the current document when a code link opens");
assert(js.includes("molan-host-vscode"), "webview host class");
assert(js.includes("__MOLAN_VDITOR_CDN__"), "vditor cdn injection");
assert(js.includes("vditorIconScript"), "icon sprite loaded with CSP nonce");
assert(js.includes("ant.js"), "ant icon script in webview");
assert(js.includes("method.min.js"), "preview loads method.min.js");
assert(js.includes("lute.min.js"), "preload lute in webview");
assert(js.includes('rel="preload"'), "webview preloads lute");
assert(js.includes("headerPrefsBtn"), "vscode header has settings button");
assert(!js.includes('id="feedbackBtn"'), "vscode header has no feedback button");
assert(!js.includes('id="molanFindBtn"'), "vscode header has no find button");
assert(js.includes("__MOLAN_FEEDBACK__"), "webview injects feedback env");
assert(js.includes("mochi.reportFeedback"), "feedback command registered");
assert(js.includes("mochi.readPosition"), "extension persists reading position per document");
assert(js.includes("savePastedImageBeside"), "extension saves pasted screenshots beside the markdown file");
assert(js.includes("showSaveDialog"), "extension saves printable HTML through a save dialog");
assert(js.includes("savedExport"), "extension reports where the printable HTML was saved");
assert(js.includes("splitLocalLink"), "extension opens local file links at a line");
assert(!js.includes('id="themeBtn"'), "vscode has no standalone theme button");
assert(js.includes("mochi-theme"), "webview restores stored theme");

assert(existsSync(join(root, "test/fixtures/实例演示.md")), "install e2e fixture");

const css = readFileSync(join(root, "media/molan.css"), "utf8");
assert(css.includes(".molan-table-toolbar"), "css for table toolbar");
assert(css.includes(".molan-table-picker"), "css for table size picker");
assert(css.includes('[data-type="table"].vditor-menu--disabled'), "table insert stays clickable when Vditor disables toolbar");
assert(css.includes(".editor-wrap > .vditor-outline"), "css docks Vditor outline as a left pane");
assert(css.includes(".molan-outline-prefs"), "outline button is header chrome");
assert(css.includes("#molanPreviewBody"), "css constrains preview body");
assert(css.includes('.vditor-ir__node[data-type="code-block"]:not(.vditor-ir__node--expand) > :not(.vditor-ir__preview)'), "IR code blocks hide source when collapsed");
assert(css.includes(".vditor-ir__node:not(.vditor-ir__node--expand):has(.language-mermaid) .vditor-ir__marker"), "IR mermaid hides language chip when collapsed");
assert(!css.includes(".molan-source-view"), "source view styles removed");
assert(css.includes(".molan-format-bar"), "css for selection format bubble");
assert(css.includes("@media print"), "print stylesheet for pdf export");

const coreI18n = readFileSync(join(repoRoot, "packages", "molan-core", "src", "editor", "i18n.js"), "utf8");
assert(coreI18n.includes("insertRowBelow"), "i18n has table row actions");
assert(coreI18n.includes("exportHtml"), "i18n has html export");
assert(!coreI18n.includes("viewSource"), "i18n removed source view label");
assert(!coreI18n.includes("exportPdf") && !coreI18n.includes("exportPdfUseBrowser"), "i18n removed pdf/browser print strings");

for (const path of [
  join(root, "media/molan-editor.js"),
  join(root, "media/vscode-bridge.js"),
]) {
  const result = spawnSync(process.execPath, ["--check", path], { encoding: "utf8" });
  assert(result.status === 0, `syntax ${path}: ${result.stderr}`);
}

{
  const mediaEditor = readFileSync(join(root, "media/molan-editor.js"), "utf8");
  const mediaBridge = readFileSync(join(root, "media/vscode-bridge.js"), "utf8");
  assert(mediaEditor.includes("MolanEditor"), "synced editor bundle exposes MolanEditor");
  assert(mediaEditor.includes("mochi-theme"), "synced editor bundle keeps theme key");
  assert(mediaBridge.includes("openRelative"), "synced bridge keeps relative-link message");
}

const editorSource = readEditorBody(join(repoRoot, "packages", "molan-core"));
assert(editorSource.includes("initType"), "reader type controls");
assert(editorSource.includes("molan-table-toolbar"), "table structure toolbar");
assert(editorSource.includes("molan-table-picker"), "table size picker");
assert(editorSource.includes("bindTableControls"), "table row/column controls");
assert(editorSource.includes("bindTableInsertPicker"), "table insert size picker");
assert(editorSource.includes("ensureEditorChrome"), "header has editor chrome");
assert(!editorSource.includes("sourceViewBtn"), "header has no view-source button");
assert(!editorSource.includes("editModeBtn"), "old edit-mode switcher is gone");
assert(editorSource.includes('document.querySelector(".reader-header")'), "outline button lives in the reader header");
assert(editorSource.includes("molan-outline-prefs"), "outline button is header chrome, not a floating dock");
assert(!editorSource.includes("pinOutlineDock"), "outline button is not position-fixed over the reader pane");
assert(editorSource.includes("is-in"), "outline pane has a slide-in animation state");
assert(editorSource.includes("scheduleOutlineRefresh"), "open outline follows document updates");
assert(editorSource.includes("relocateVditorOutline"), "uses Vditor outline on the article overlay");
assert(editorSource.includes('"outline"'), "vditor toolbar still has outline for the native panel");
assert(!editorSource.includes("relocateVditorChrome"), "does not move Vditor outline/edit-mode buttons into the header");
assert(editorSource.includes("bindFormatBar"), "edit mode shows a selection format bubble");
assert(editorSource.includes("previewFormatBar"), "editor can show the format bar in preview");
assert(!editorSource.includes('"fullscreen"'), "vditor toolbar has no fullscreen");
assert(/counter:\s*\{\s*enable:\s*false/.test(editorSource), "vditor word counter is off");
assert(editorSource.includes('pick: "image"'), "image insert opens a URL prompt instead of empty markdown");
assert(editorSource.includes("function promptImageUrl"), "image insert asks for an online URL");
assert(editorSource.includes("function parseOnlineImageUrl"), "image URL must be http or https");
assert(!editorSource.includes("pickImageFile"), "image insert does not open a local file picker");
assert(!editorSource.includes("resolveLocalImage"), "editor does not resolve local image paths");
assert(!editorSource.includes("pickImageAsDataMarkdown"), "images are not inlined as base64");
assert(editorSource.includes("function buildTableMarkdown"), "custom table markdown insert");

{
  const match = editorSource.match(/function buildTableMarkdown\(rows, cols\) \{[\s\S]*?\n  \}/);
  assert(match, "extract buildTableMarkdown");
  const buildTableMarkdown = new Function(`${match[0]}; return buildTableMarkdown;`)();
  const md = buildTableMarkdown(3, 4);
  const lines = md.split("\n");
  assert(lines.length === 4, "3-row table is header + sep + 2 body rows");
  assert(lines[0].split("|").filter(Boolean).length === 4, "4 columns in header");
  assert(lines[1].includes("---"), "alignment row");
  assert(buildTableMarkdown(1, 2).split("\n").length === 2, "1-row table is header + sep");
}
assert(editorSource.includes("initTheme"), "reader theme controls");
assert(editorSource.includes("mochi-type"), "persists type settings");
assert(editorSource.includes("mochi-theme"), "persists theme");
assert(editorSource.includes("MONO_FONT_SUGGESTIONS"), "mono font configurable in floating panel");
assert(editorSource.includes("global.MolanEditor"), "exports MolanEditor");
assert(editorSource.includes("function exportHtml"), "exports HTML via host save dialog");
assert(!editorSource.includes("exportPng"), "removed whole-document png export");
assert(!editorSource.includes("isUnsafePrintHost"), "removed browser print host guard");
assert(!editorSource.includes("isVscodeHost"), "removed non-vscode host check");
assert(!editorSource.includes("window.print"), "removed browser window.print");
assert(editorSource.includes("function isApplePlatform"), "shortcut helper is Mac-aware");
assert(!editorSource.includes("isPrimaryModKey"), "removed browser-only mod-key shortcut handler from core");
assert(editorSource.includes("function saveExportHtml"), "saves exported HTML via host");
assert(editorSource.includes("setExportSaver"), "editor can hand printable HTML to the host");
assert(editorSource.includes("create("), "has create()");
assert(editorSource.includes("setPreview"), "preview mode API");
assert(editorSource.includes("captureReadingSpot"), "preview/edit keeps the reading position");
assert(editorSource.includes("defaultPreview !== false"), "opens in preview by default");
assert(editorSource.includes("keepScroll"), "preview can refresh without jumping to the top");
assert(editorSource.includes("hide: false"), "toolbar stays visible");
assert(editorSource.includes("Vditor.preview"), "preview uses lightweight Vditor.preview");
assert(editorSource.includes("ensureFullVditor"), "loads index.min.js only when editing");
assert(editorSource.includes("markdownHasMermaid"), "preloads mermaid only when source has diagrams");
assert(editorSource.includes("function mermaidRoot"), "theme switch looks up preview+editor mermaid hosts");
assert(editorSource.includes("captureMermaidSource"), "saves mermaid source before Vditor replaces it");
assert(editorSource.includes("scheduleMermaidThemeRefresh"), "theme switch re-renders mermaid diagrams");
assert(editorSource.includes("onThemeChange"), "theme switch notifies editor to restyle mermaid");
assert(editorSource.includes("stampMermaidSources"), "preview stamps mermaid source before Vditor wipes it");
assert(editorSource.includes("preloadLute"), "preloads lute before preview");
assert(editorSource.includes("function copyTextToClipboard"), "text copy falls back when clipboard API is blocked");
assert(editorSource.includes("function mermaidCopySource"), "mermaid copy-code can recover source in preview");
assert(editorSource.includes("function bindPreviewCodeCopy"), "code fence copy uses the same clipboard fallback");
assert(editorSource.includes("function bindPreviewCopy"), "preview selection copy is handled");
assert(editorSource.includes("markdownFromPreviewSelection"), "preview copy maps selection to Markdown");
assert(editorSource.includes("function htmlFromPreviewTable"), "preview table copy attaches HTML for Excel");
assert(editorSource.includes("function htmlFromPreviewSelection"), "preview copy attaches HTML for rich documents");
assert(editorSource.includes("function plainFromPreviewMermaid"), "preview mermaid copy writes source");
assert(editorSource.includes("function previewCopySkipsMermaidHtml"), "preview mermaid copy skips SVG HTML");
assert(editorSource.includes("markdownFromPreviewCode"), "preview code selection copy keeps fences");
assert(editorSource.includes("fencedMarkdownForCodeSelection"), "code selection is wrapped in a fence");
assert(editorSource.includes("markdownFromPreviewMath"), "preview math selection copy keeps TeX");
assert(editorSource.includes("pickMathRawFromSource"), "math copy reads $ / $$ from source");
assert(editorSource.includes("mermaidCopySource(shell, getVditor)"), "mermaid edit recovers source the same way as copy-code");

const bridge = readdirSync(join(repoRoot, "packages", "molan-host", "src"))
  .filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts"))
  .map((name) => readFileSync(join(repoRoot, "packages", "molan-host", "src", name), "utf8"))
  .join("\n");
assert(bridge.includes("await setPreview(true, { skipRender: true })"), "defaults to preview on init");
assert(bridge.includes("onHistoryRequest"), "undo/redo requests go to the host edit stack");
assert(bridge.includes("flushInput"), "webview flushes pending edits before undo/redo");
assert(bridge.includes("keepMode"), "undo/redo keeps the current reading or editing mode");
assert(bridge.includes("openRelative"), "webview opens relative markdown links");
assert(bridge.includes("isLocalResourceHref"), "webview opens local file links in the editor");
assert(bridge.includes("scrollPreviewToFragment"), "webview scrolls to in-doc heading anchors");
assert(bridge.includes("saveReadPosition"), "webview reports reading position so the host can persist it");
assert(bridge.includes("applyReadPosition"), "webview restores the last reading position when a document opens");
assert(bridge.includes("quickOpen"), "webview forwards Cmd/Ctrl+P to Quick Open");
assert(bridge.includes("isPrimaryModKey"), "bridge uses platform primary modifier");
assert(bridge.includes("copyText"), "webview asks the extension host to write clipboard as fallback");
assert(bridge.includes("savePastedImage"), "webview asks host to save pasted clipboard images");
assert(bridge.includes("saveExport"), "webview asks host to save printable HTML with a path");
assert(bridge.includes("saveClipboardImage"), "webview wires clipboard image paste into the editor");
assert(editorSource.includes("bindClipboardImagePaste"), "editor intercepts image paste");
assert(editorSource.includes("imageFileFromClipboard"), "paste reads image files from the clipboard");

const readme = readFileSync(join(root, "README.md"), "utf8");
assert(
  /!\[[^\]]*\]\(https:\/\/[^)]+intro\.gif\)/.test(readme),
  "store intro gif uses a public https URL",
);
assert(readme.includes("留一页纸给阅读"), "store copy has Chinese");
assert(readme.includes("A page for reading"), "store copy has English");
assert(readme.includes("所见即所得"), "store copy mentions WYSIWYG");
assert(readme.includes("Mermaid"), "store copy mentions Mermaid");
assert(readme.includes("字号"), "store copy mentions type size");
assert(readme.includes("行距"), "store copy mentions line height");
assert(readme.includes("表格"), "store copy mentions tables");
assert(readme.includes("公式"), "store copy mentions math");
assert(!readme.includes("pnpm --filter"), "README must not contain packaging commands");
assert(!readme.includes("viewType"), "README must not contain implementation jargon");
assert(
  typeof pkg.vsce?.baseImagesUrl === "string" && pkg.vsce.baseImagesUrl.startsWith("https://"),
  "vsce baseImagesUrl must be a public https URL so Marketplace screenshots resolve",
);

{
  const dir = mkdtempSync(join(tmpdir(), "molan-ext-"));
  try {
    cpSync(join(root, "out/extension.js"), join(dir, "extension.js"));
    writeFileSync(
      join(dir, "vscode.cjs"),
      `module.exports = {
  window: {
    showWarningMessage() {},
    showInformationMessage() {},
    registerCustomEditorProvider() { return { dispose() {} }; },
    registerWebviewViewProvider() { return { dispose() {} }; },
    onDidChangeActiveTextEditor() { return { dispose() {} }; },
    tabGroups: { activeTabGroup: { tabs: [] } },
    activeTextEditor: undefined,
  },
  commands: { registerCommand() { return { dispose() {} }; } },
  workspace: {
    getConfiguration() { return { get() { return {}; }, update() { return Promise.resolve(); } }; },
    onDidChangeTextDocument() { return { dispose() {} }; },
    workspaceFolders: [],
    textDocuments: [],
    fs: {},
  },
  Disposable: {
    from(...items) {
      return { dispose() { items.forEach((item) => item?.dispose?.()); } };
    },
  },
  Uri: {
    joinPath() { return { fsPath: "", path: "", scheme: "file", toString() { return ""; } }; },
    parse(s) { return { fsPath: String(s), path: String(s), toString() { return String(s); } }; },
  },
  ConfigurationTarget: { Global: 1 },
  EventEmitter: class {
    constructor() { this.event = () => ({ dispose() {} }); }
    fire() {}
    dispose() {}
  },
};
`,
    );
    writeFileSync(
      join(dir, "run.cjs"),
      `const Module = require("module");
const path = require("path");
const orig = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === "vscode") return path.join(__dirname, "vscode.cjs");
  return orig.call(this, request, parent, isMain, options);
};
const ext = require("./extension.js");
if (typeof ext.activate !== "function") throw new Error("activate missing");
const subscriptions = [];
ext.activate({
  subscriptions,
  extensionUri: { fsPath: __dirname, path: __dirname, toString() { return "file://" + __dirname; } },
  extensionPath: __dirname,
});
if (!subscriptions.length) throw new Error("activate registered nothing");
console.log("isolated-activate-ok");
`,
    );
    const result = spawnSync(process.execPath, [join(dir, "run.cjs")], {
      encoding: "utf8",
      cwd: dir,
      env: { ...process.env, NODE_PATH: "" },
    });
    assert(
      result.status === 0 && (result.stdout || "").includes("isolated-activate-ok"),
      `extension must load without workspace molan-host: ${result.stderr || result.stdout || result.status}`,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log("mochi-md extension check ok");

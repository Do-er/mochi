  /* --- export: 导出 HTML/PNG 与 window.MolanEditor --- */
  function applyExportI18n() {
    const btn = document.getElementById("exportBtn");
    const menu = document.getElementById("exportMenu");
    const label = t("exportAria");
    if (btn) labelToolbarButton(btn, label);
    if (menu) menu.setAttribute("aria-label", label);
    menu?.querySelectorAll("[data-export]").forEach((el) => {
      const key = el.getAttribute("data-export") === "png" ? "exportPng" : "exportHtml";
      el.textContent = t(key);
    });
    ensurePrintPaperOption();
    paintPrintPaperPicker();
  }

  function exportMenuIsOpen() {
    const menu = document.getElementById("exportMenu");
    return !!(menu && !menu.hidden);
  }

  function openExportMenu() {
    closeType();
    closeHeaderPrefs();
    const menu = document.getElementById("exportMenu");
    const btn = document.getElementById("exportBtn");
    if (!menu || !btn) return;
    menu.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    btn.classList.add("is-on");
  }

  function closeExportMenu() {
    const menu = document.getElementById("exportMenu");
    const btn = document.getElementById("exportBtn");
    if (menu) menu.hidden = true;
    btn?.setAttribute("aria-expanded", "false");
    btn?.classList.remove("is-on");
  }

  function toggleExportMenu() {
    if (exportMenuIsOpen()) closeExportMenu();
    else openExportMenu();
  }

  function waitFrame() {
    return new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
  }

  function waitFonts() {
    try {
      if (document.fonts?.ready) {
        return Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
      }
    } catch (_) { /* ignore */ }
    return Promise.resolve();
  }

  function printDocumentTitle() {
    const name = (document.getElementById("readerTitle")?.textContent || "").trim();
    if (name && name !== "Mochi") return name;
    return document.title || "Mochi";
  }

  function safeFileName(name) {
    return String(name || "document").replace(/[\\/:*?"<>|]+/g, "_").trim() || "document";
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function collectSameOriginCss() {
    const out = [];
    const sheets = document.styleSheets || [];
    for (let i = 0; i < sheets.length; i += 1) {
      try {
        const rules = sheets[i].cssRules;
        if (!rules) continue;
        for (let j = 0; j < rules.length; j += 1) out.push(rules[j].cssText);
      } catch (_) { /* cross-origin */ }
    }
    return out.join("\n");
  }

  function readerCssVars() {
    try {
      const s = getComputedStyle(document.documentElement);
      return [
        "--reader-size",
        "--reader-leading",
        "--reader-gap",
        "--reader-tracking",
        "--reader-font",
        "--reader-heading",
      ].map((key) => `${key}:${s.getPropertyValue(key) || ""};`).join("");
    } catch (_) {
      return "";
    }
  }

  function clonePreviewHtml() {
    const src = document.getElementById("molanPreviewBody") || document.getElementById("molanPreview");
    if (!src) return "";
    const clone = src.cloneNode(true);
    clone.querySelectorAll?.("script, .molan-diagram-toolbar, .molan-block-insert, .molan-insert-menu")
      ?.forEach((el) => el.remove());
    return clone.innerHTML || "";
  }

  let exportSaver = null;

  /** 扩展注册后，导出 HTML 走宿主保存对话框落盘 */
  function setExportSaver(fn) {
    exportSaver = typeof fn === "function" ? fn : null;
  }

  function downloadBlob(filename, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function saveExportHtml() {
    const title = printDocumentTitle();
    const body = clonePreviewHtml();
    if (!body.trim()) return { status: "failed" };
    const css = collectSameOriginCss();
    const html = `<!DOCTYPE html>
<html class="${printDocClass()}" lang="${document.documentElement.lang || "zh-CN"}" data-theme="xuan">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    ${css}
    html.molan-print-doc { ${readerCssVars()} --reader-heading: var(--reader-font); }
    html.molan-print-doc, html.molan-print-doc body { height: auto !important; max-height: none !important; overflow: visible !important; background: ${printPaperColor()} !important; color: #1c1914; }
    html.molan-print-doc body { margin: 0 !important; padding: 0 !important; }
    html.molan-print-doc body::before, html.molan-print-doc body::after { display: none !important; }
    html.molan-print-doc.is-print-white { --paper: #ffffff; --paper-deep: #f4f4f4; --paper-lift: #ffffff; --diagram-card: #ffffff; --code-bg: #f6f6f6; --table-bg: #fafafa; }
    html.molan-print-doc.is-print-white .vditor-copy > span { background: rgba(0, 0, 0, 0.05) !important; border-color: rgba(0, 0, 0, 0.14) !important; color: #555 !important; }
    html.molan-print-doc.is-print-white .vditor-copy > span:hover { background: rgba(0, 0, 0, 0.1) !important; color: #111 !important; }
    html.molan-print-doc .molan-export-page { box-sizing: border-box; width: min(960px, 100%); margin: 0 auto; padding: 48px 40px 72px; }
    html.molan-print-doc .molan-preview, html.molan-print-doc .vditor-preview .vditor-reset { display: block !important; height: auto !important; min-height: 0 !important; max-height: none !important; overflow: visible !important; }
    html.molan-print-doc .vditor-preview .vditor-reset { padding: 0 !important; margin: 0 !important; width: 100% !important; }
    html.molan-print-doc .vditor-reset pre, html.molan-print-doc .vditor-reset table { max-width: 100%; overflow-x: auto; }
    html.molan-print-doc .molan-diagram-toolbar, html.molan-print-doc .molan-block-insert, html.molan-print-doc .molan-insert-menu { display: none !important; }
    @media (max-width: 640px) { html.molan-print-doc .molan-export-page { padding: 24px 18px 48px; } }
    @media print {
      html.molan-print-doc .molan-export-page { width: auto; padding: 0; }
      html.molan-print-doc .vditor-copy { display: none !important; }
      html.molan-print-doc body { max-width: none !important; margin: 0 !important; padding: 0 !important; }
      html.molan-print-doc pre, html.molan-print-doc table, html.molan-print-doc blockquote { break-inside: auto !important; page-break-inside: auto !important; }
      html.molan-print-doc pre, html.molan-print-doc table, html.molan-print-doc .vditor-reset { overflow: visible !important; }
      html.molan-print-doc .vditor-reset table { width: 100% !important; max-width: 100% !important; table-layout: auto !important; border-collapse: collapse !important; }
      html.molan-print-doc img, html.molan-print-doc .molan-mermaid-shell, html.molan-print-doc .molan-mermaid-shell svg { max-width: 100% !important; max-height: 220mm !important; height: auto !important; break-inside: avoid !important; }
      html.molan-print-doc.is-print-clear, html.molan-print-doc.is-print-clear body { background: transparent !important; }
    }
  </style>
</head>
<body>
  <main class="molan-export-page">
    <div class="molan-preview vditor-preview">
      <div class="vditor-reset">${body}</div>
    </div>
  </main>
  <script>
    (function () {
      function copyText(text, done) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, fallback);
          return;
        }
        fallback();
        function fallback() {
          var box = document.createElement("textarea");
          box.value = text;
          box.style.position = "fixed";
          box.style.left = "-99999px";
          document.body.appendChild(box);
          box.select();
          try { if (document.execCommand("copy")) done(); } catch (_) {}
          box.remove();
        }
      }
      function handleCopy(btn) {
        var pre = btn.closest("pre");
        var ta = btn.parentElement && btn.parentElement.querySelector("textarea");
        var code = pre && pre.querySelector("code");
        var text = (ta && ta.value) || (code && code.textContent) || "";
        if (!text) return;
        copyText(text, function () {
          var origin = btn.dataset.copyLabel || btn.textContent;
          btn.dataset.copyLabel = origin;
          btn.textContent = btn.dataset.copiedLabel || "\u5df2\u590d\u5236";
          btn.classList.add("is-copied");
          clearTimeout(btn._copyTimer);
          btn._copyTimer = setTimeout(function () {
            btn.textContent = origin;
            btn.classList.remove("is-copied");
          }, 1400);
        });
      }
      document.addEventListener("click", function (e) {
        var btn = e.target && e.target.closest ? e.target.closest(".vditor-copy > span") : null;
        if (btn) handleCopy(btn);
      });
      document.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        var btn = e.target && e.target.closest ? e.target.closest(".vditor-copy > span") : null;
        if (!btn) return;
        e.preventDefault();
        handleCopy(btn);
      });
    })();
  </script>
</body>
</html>`;
    const filename = `${safeFileName(title)}.html`;
    if (typeof exportSaver !== "function") return { status: "failed" };
    try {
      const saved = await exportSaver({ filename, text: html });
      if (saved?.status === "saved" || saved?.status === "cancelled" || saved?.status === "failed") {
        return saved;
      }
    } catch (_) { /* 宿主没写成 */ }
    return { status: "failed" };
  }

  function closePrintChrome() {
    try { closeFind(); } catch (_) { /* ignore */ }
    try { closeType(); } catch (_) { /* ignore */ }
    try { closeHeaderPrefs(); } catch (_) { /* ignore */ }
    try { closeOutline(true); } catch (_) { /* ignore */ }
    try { hideFormatBar(); } catch (_) { /* ignore */ }
    try { hideTableToolbar(document.getElementById("molanTableToolbar")); } catch (_) { /* ignore */ }
    try { closeExportMenu(); } catch (_) { /* ignore */ }
    document.getElementById("molanMermaidEditor")?.remove();
    document.getElementById("molanImageUrlMask")?.remove();
    const lightbox = document.getElementById("lightbox");
    if (lightbox) {
      lightbox.classList.remove("open");
      lightbox.setAttribute("aria-hidden", "true");
    }
  }

  function hasMermaidToRestyle() {
    const md = lastEditorApi && typeof lastEditorApi.getValue === "function"
      ? lastEditorApi.getValue()
      : "";
    return markdownHasMermaid(md) || !!document.querySelector(".language-mermaid svg, .molan-mermaid-shell svg");
  }

  async function waitForMermaidReady() {
    if (!hasMermaidToRestyle()) return;
    const deadline = Date.now() + 4000;
    while (Date.now() < deadline) {
      if (global.mermaid && typeof mermaid.render === "function") {
        try { await refreshMermaidDiagrams(mermaidRoot()); } catch (_) { /* ignore */ }
        if (document.querySelector(".language-mermaid svg, .molan-mermaid-shell svg")) return;
      }
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function inlineImages(root) {
    const imgs = Array.from(root.querySelectorAll?.("img") || []);
    await Promise.all(imgs.map(async (img) => {
      const src = img.getAttribute("src") || "";
      if (!src || src.startsWith("data:")) return;
      try {
        const res = await fetch(src);
        const blob = await res.blob();
        img.setAttribute("src", await blobToDataUrl(blob));
      } catch (_) { /* leave original src */ }
    }));
    root.querySelectorAll?.("svg")?.forEach((svg) => {
      if (!svg.getAttribute("xmlns")) svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    });
  }

  async function rasterizePreviewPng() {
    const src = document.getElementById("molanPreviewBody") || document.getElementById("molanPreview");
    if (!src) return null;
    const width = Math.max(1, Math.ceil(Math.max(src.scrollWidth, src.clientWidth)));
    const height = Math.max(1, Math.ceil(Math.max(src.scrollHeight, src.clientHeight)));
    const maxEdge = 8192;
    const scale = Math.min(2, maxEdge / width, maxEdge / height);
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));

    const clone = src.cloneNode(true);
    clone.querySelectorAll?.("script, .molan-diagram-toolbar, .molan-block-insert, .molan-insert-menu")
      ?.forEach((el) => el.remove());
    await inlineImages(clone);

    const root = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
    root.setAttribute("data-theme", "xuan");
    root.setAttribute("style", `width:${width}px;background:${printPaperColor()};color:#1c1914;${readerCssVars()}`);
    const style = document.createElementNS("http://www.w3.org/1999/xhtml", "style");
    style.textContent = `${collectSameOriginCss()}
      .molan-diagram-toolbar,.molan-block-insert,.molan-insert-menu{display:none!important}
      .molan-preview,#molanPreviewBody,.vditor-reset{overflow:visible!important;height:auto!important;max-height:none!important}`;
    root.appendChild(style);
    const preview = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
    preview.setAttribute("class", "molan-preview vditor-preview");
    preview.appendChild(clone);
    root.appendChild(preview);

    const xhtml = new XMLSerializer().serializeToString(root);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><foreignObject x="0" y="0" width="${width}" height="${height}">${xhtml}</foreignObject></svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    try {
      const image = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("raster"));
        img.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      if (!clearPrintPaper()) {
        ctx.fillStyle = printPaperColor();
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(image, 0, 0, w, h);
      return await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function exportPng() {
    if (exportBusy) return;
    const wrap = document.getElementById("editorWrap");
    if (!wrap?.classList.contains("visible")) {
      toast(t("exportHtmlEmpty"));
      return;
    }
    exportBusy = true;
    const btn = document.getElementById("exportBtn");
    if (btn) btn.disabled = true;
    const prevTheme = document.documentElement.getAttribute("data-theme") || readStoredTheme();
    let restoreEdit = false;
    const cleanup = async () => {
      clearPrintSurface();
      applyTheme(prevTheme, false);
      try { await refreshMermaidDiagrams(mermaidRoot()); } catch (_) { /* ignore */ }
      if (restoreEdit && lastEditorApi?.setPreview) {
        try { await lastEditorApi.setPreview(false); } catch (_) { /* ignore */ }
      }
      exportBusy = false;
      if (btn) btn.disabled = false;
    };
    try {
      closePrintChrome();
      if (lastEditorApi?.isPreview && !lastEditorApi.isPreview()) {
        restoreEdit = true;
        await lastEditorApi.setPreview(true);
      }
      toast(t("exportPngPreparing"));
      clearThemeTweakStyles();
      if (prevTheme !== "xuan") {
        document.documentElement.setAttribute("data-theme", "xuan");
      }
      applyPrintSurface();
      if (prevTheme !== "xuan" || whitePrintPaper()) applyMermaidTheme();
      await waitForMermaidReady();
      await waitFonts();
      await waitFrame();
      const blob = await rasterizePreviewPng();
      if (!blob) {
        toast(t("exportPngFail"));
        return;
      }
      downloadBlob(`${safeFileName(printDocumentTitle())}.png`, blob);
    } catch (err) {
      console.warn(err);
      toast(t("exportPngFail"));
    } finally {
      await cleanup();
    }
  }

  let exportBusy = false;

  async function exportHtml() {
    if (exportBusy) return;
    const wrap = document.getElementById("editorWrap");
    const hasDoc = !!(wrap && wrap.classList.contains("visible"));
    if (!hasDoc) {
      toast(t("exportHtmlEmpty"));
      return;
    }

    exportBusy = true;
    const btn = document.getElementById("exportBtn");
    if (btn) btn.disabled = true;

    const prevTheme = document.documentElement.getAttribute("data-theme") || readStoredTheme();
    let restoreEdit = false;

    const cleanup = async () => {
      clearPrintSurface();
      applyTheme(prevTheme, false);
      try { await refreshMermaidDiagrams(mermaidRoot()); } catch (_) { /* ignore */ }
      if (restoreEdit && lastEditorApi?.setPreview) {
        try { await lastEditorApi.setPreview(false); } catch (_) { /* ignore */ }
      }
      exportBusy = false;
      if (btn) btn.disabled = false;
    };

    try {
      closePrintChrome();
      if (lastEditorApi?.isPreview && !lastEditorApi.isPreview()) {
        restoreEdit = true;
        await lastEditorApi.setPreview(true);
      }

      const needPaper = hasMermaidToRestyle() && prevTheme !== "xuan";
      if (needPaper) toast(t("exportHtmlPreparing"));
      clearThemeTweakStyles();
      if (prevTheme !== "xuan") {
        document.documentElement.setAttribute("data-theme", "xuan");
      }
      applyPrintSurface();
      if (prevTheme !== "xuan" || whitePrintPaper()) applyMermaidTheme();
      await waitForMermaidReady();
      await waitFonts();
      await waitFrame();

      const saved = await saveExportHtml();
      if (!saved || saved.status === "failed") {
        toast(t("exportHtmlFail"));
        return;
      }
      if (saved.status === "cancelled") return;
      if (saved.status === "saved") {
        toast(t("exportHtmlSaved", { path: saved.path || "" }));
      }
    } catch (err) {
      console.warn(err);
      toast(t("exportHtmlFail"));
    } finally {
      await cleanup();
    }
  }

  global.MolanEditor = {
    DEFAULT_CDN,
    create,
    toast,
    countWords,
    exportHtml,
    exportPng,
    setExportSaver,
    escapeMdAlt,
    applyMermaidTheme,
    refreshMermaidDiagrams,
    refreshI18n,
    enhanceMermaidPreviews,
    watchMermaidPreviews,
    buildTableMarkdown,
    svgToPngBlob,
    copySvgAsPng,
    copyText: copyTextToClipboard,
    mermaidCopySource,
    find: {
      open: openFind,
      close: closeFind,
      next() { moveFind(1); },
      prev() { moveFind(-1); },
      replaceCurrent: replaceFindCurrent,
      replaceAll: replaceFindAll,
    },
    format: {
      bold() { return formatHotkeys.bold(); },
      italic() { return formatHotkeys.italic(); },
      link() { return formatHotkeys.link(); },
    },
    /** 扩展把 Cmd/Ctrl+X 送进 webview 后调用 */
    cut() {
      return lastEditorApi?.cutSelection?.() === true;
    },
    /** 扩展把 Cmd/Ctrl+Z / Y 送回 webview。编辑态走 Vditor，预览态走文档历史。 */
    history: {
      undo() { runHistory("undo"); },
      redo() { runHistory("redo"); },
    },
    /** 预览态复制：把选区写成 Markdown */
    copy() {
      return lastEditorApi?.copySelection?.() === true;
    },
    /** 对应顶栏阅读/编辑按钮；扩展经 toggleMode 消息调用 */
    toggleMode() {
      const modeBtn = document.getElementById("modeBtn");
      if (!modeBtn || modeBtn.hidden || modeBtn.disabled) return false;
      modeBtn.click();
      return true;
    },
    type: {
      open: openType,
      close: closeType,
    },
    prefs: {
      open: openHeaderPrefs,
      close: closeHeaderPrefs,
    },
    outline: {
      close: closeOutline,
      toggle: toggleOutlineHotkey,
    },
  };

  applyStoredType();
  document.addEventListener("click", (e) => {
    const item = e.target?.closest?.("[data-export]");
    if (item && item.closest("#exportMenu")) {
      e.preventDefault();
      const kind = item.getAttribute("data-export");
      closeExportMenu();
      if (kind === "png") void exportPng();
      else void exportHtml();
      return;
    }
    if (e.target?.closest?.("#exportBtn")) {
      e.preventDefault();
      toggleExportMenu();
      return;
    }
    if (!e.target?.closest?.(".export-prefs")) closeExportMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && exportMenuIsOpen()) {
      e.preventDefault();
      closeExportMenu();
      document.getElementById("exportBtn")?.focus();
    }
  });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initFind();
      initType();
      initTheme();
      initHeaderPrefs();
      applyExportI18n();
    });
  } else {
    initFind();
    initType();
    initTheme();
    initHeaderPrefs();
    applyExportI18n();
  }

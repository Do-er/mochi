  /* --- type: 排版（字号、行距、字体） --- */
  const TYPE_KEY = "mochi-type";
  const TYPE_DEFAULTS = {
    size: 0.98,
    leading: 1.58,
    gap: 0.65,
    tracking: 0,
    font: "theme",
    customFont: "",
    monoFont: "",
  };
  const TYPE_RANGES = {
    size: { min: 0.75, max: 2.0, step: 0.01 },
    leading: { min: 1.3, max: 2.2, step: 0.02 },
    gap: { min: 0.25, max: 1.4, step: 0.05 },
    tracking: { min: -0.03, max: 0.12, step: 0.005 },
  };
  const TYPE_FONTS = {
    theme: null,
    custom: {
      ui: "var(--font-ui)",
      display: "var(--font-display)",
    },
    sans: {
      ui: '"PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", "Segoe UI", system-ui, sans-serif',
      display: '"PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", "Segoe UI", system-ui, sans-serif',
    },
    serif: {
      ui: '"Songti SC", "STSong", SimSun, Georgia, "Times New Roman", serif',
      display: '"Songti SC", "STSong", SimSun, Georgia, "Times New Roman", serif',
    },
    fang: {
      ui: '"STFangsong", FangSong, "FangSong_GB2312", "Songti SC", SimSun, serif',
      display: '"STFangsong", FangSong, "FangSong_GB2312", "Songti SC", SimSun, serif',
    },
    kai: {
      ui: '"Kaiti SC", "STKaiti", KaiTi, "KaiTi_GB2312", serif',
      display: '"Kaiti SC", "STKaiti", KaiTi, "KaiTi_GB2312", serif',
    },
  };
  const TYPE_FONT_ORDER = ["theme", "custom", "sans", "serif", "fang", "kai"];
  const TYPE_FONT_I18N = {
    theme: "typeFontTheme",
    custom: "typeFontLocal",
    sans: "typeFontSans",
    serif: "typeFontSerif",
    fang: "typeFontFang",
    kai: "typeFontKai",
  };
  const TYPE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 19L8.2 5.5h1.7L14.5 19"/><path d="M5.4 13.6h7.2"/><path d="M16.4 19l2.6-8h1.1L22.6 19"/><path d="M17.5 15.6h4.1"/></svg>';

  const typeState = {
    open: false,
    fontsOpen: false,
    animToken: 0,
    values: { ...TYPE_DEFAULTS },
  };

  function clampType(key, value) {
    const range = TYPE_RANGES[key];
    const n = Number(value);
    if (!range || !Number.isFinite(n)) return TYPE_DEFAULTS[key];
    const snapped = range.step ? Math.round(n / range.step) * range.step : n;
    return Math.min(range.max, Math.max(range.min, snapped));
  }

  function normalizeTypeFont(id) {
    return Object.prototype.hasOwnProperty.call(TYPE_FONTS, id) ? id : TYPE_DEFAULTS.font;
  }

  const LOCAL_FONT_SUGGESTIONS = [
    "LXGW WenKai",
    "霞鹜文楷",
    "PingFang SC",
    "Microsoft YaHei",
    "Sarasa Gothic SC",
    "Maple Mono",
    "JetBrains Mono",
    "Fira Code",
    "Cascadia Code",
  ];

  const MONO_FONT_SUGGESTIONS = [
    "JetBrains Mono",
    "Fira Code",
    "Cascadia Code",
    "Maple Mono",
    "Sarasa Mono SC",
    "IBM Plex Mono",
    "Source Code Pro",
    "Consolas",
    "Menlo",
  ];

  function formatCustomFontStack(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    if (trimmed.includes(",") || trimmed.startsWith('"') || trimmed.startsWith("'")) {
      return `${trimmed}, var(--font-ui)`;
    }
    return `"${trimmed.replace(/"/g, '\\"')}", var(--font-ui)`;
  }

  function formatMonoFontStack(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    const fallback = 'var(--vscode-editor-font-family, "JetBrains Mono", "Cascadia Code", Consolas, ui-monospace, monospace)';
    if (trimmed.includes(",") || trimmed.startsWith('"') || trimmed.startsWith("'")) {
      return `${trimmed}, ${fallback}`;
    }
    return `"${trimmed.replace(/"/g, '\\"')}", ${fallback}`;
  }

  function readStoredType() {
    try {
      const raw = JSON.parse(localStorage.getItem(TYPE_KEY) || "null");
      if (!raw || typeof raw !== "object") return { ...TYPE_DEFAULTS };
      return {
        size: clampType("size", raw.size ?? TYPE_DEFAULTS.size),
        leading: clampType("leading", raw.leading ?? TYPE_DEFAULTS.leading),
        gap: clampType("gap", raw.gap ?? TYPE_DEFAULTS.gap),
        tracking: clampType("tracking", raw.tracking ?? TYPE_DEFAULTS.tracking),
        font: normalizeTypeFont(raw.font ?? TYPE_DEFAULTS.font),
        customFont: typeof raw.customFont === "string" ? raw.customFont.trim() : "",
        monoFont: typeof raw.monoFont === "string" ? raw.monoFont.trim() : "",
      };
    } catch (_) {
      return { ...TYPE_DEFAULTS };
    }
  }

  function persistType() {
    try {
      localStorage.setItem(TYPE_KEY, JSON.stringify(typeState.values));
    } catch (_) { /* ignore */ }
  }

  function applyTypeVars(values) {
    const root = document.documentElement.style;
    root.setProperty("--reader-size", `${values.size}rem`);
    root.setProperty("--reader-leading", String(values.leading));
    root.setProperty("--reader-gap", `${values.gap}em`);
    root.setProperty("--reader-tracking", `${values.tracking}em`);
    if (values.font === "custom") {
      const stack = formatCustomFontStack(values.customFont);
      if (stack) {
        root.setProperty("--reader-font", stack);
        root.setProperty("--reader-heading", stack);
      } else {
        root.removeProperty("--reader-font");
        root.removeProperty("--reader-heading");
      }
    } else {
      const preset = TYPE_FONTS[values.font];
      if (preset) {
        root.setProperty("--reader-font", preset.ui);
        root.setProperty("--reader-heading", preset.display);
      } else {
        root.removeProperty("--reader-font");
        root.removeProperty("--reader-heading");
      }
    }
    if (values.monoFont) {
      root.setProperty("--font-mono", formatMonoFontStack(values.monoFont));
    } else {
      root.removeProperty("--font-mono");
    }
  }

  function applyStoredType() {
    typeState.values = readStoredType();
    applyTypeVars(typeState.values);
  }

  function formatTypeValue(key, value) {
    if (key === "size") return String(Math.round(value * 16));
    if (key === "tracking") {
      if (Math.abs(value) < 0.0005) return "0";
      const sign = value > 0 ? "+" : "";
      return sign + value.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
    }
    return value.toFixed(2);
  }

  function setRangeFill(input) {
    if (!input) return;
    const min = Number(input.min);
    const max = Number(input.max);
    const val = Number(input.value);
    const pct = max === min ? 0 : ((val - min) / (max - min)) * 100;
    input.style.setProperty("--pct", `${pct}%`);
  }

  function typeFontLabel(id) {
    if (id === "custom" && typeState.values.customFont) {
      return typeState.values.customFont;
    }
    const key = TYPE_FONT_I18N[normalizeTypeFont(id)];
    return key ? t(key) : id;
  }

  function getPrefsTypePanel() {
    return document.querySelector('#headerPrefsMenu [data-prefs-panel="type"]');
  }

  function getPrefsFontPanel() {
    return document.querySelector('#headerPrefsMenu [data-prefs-panel="font"]');
  }

  function isUnifiedPrefs() {
    return !!(getPrefsTypePanel() && getPrefsFontPanel());
  }

  function getTypeRoot() {
    return isUnifiedPrefs()
      ? document.getElementById("headerPrefsMenu")
      : document.getElementById("typeMenu");
  }

  function ensureTypeFontButtons(menu) {
    if (!typeState.fontsOpen) return;
    const box = menu?.querySelector(".type-fonts");
    if (!box) return;
    const ids = TYPE_FONT_ORDER.filter((id) => Object.prototype.hasOwnProperty.call(TYPE_FONTS, id));
    const existing = Array.from(box.querySelectorAll("[data-type-font]"), (el) => el.getAttribute("data-type-font"));
    if (existing.join() !== ids.join()) {
      const buttonsHtml = ids.map((id) => {
        const key = TYPE_FONT_I18N[id];
        const label = key ? t(key) : id;
        return `<button type="button" role="radio" data-type-font="${id}" aria-checked="false">${label}</button>`;
      }).join("");
      const optionsHtml = LOCAL_FONT_SUGGESTIONS.map((name) => `<option value="${name}"></option>`).join("");
      const monoOptionsHtml = MONO_FONT_SUGGESTIONS.map((name) => `<option value="${name}"></option>`).join("");
      box.innerHTML = `${buttonsHtml}
        <div class="type-font-custom">
          <input type="text" id="typeCustomFontInput" list="molanLocalFonts" placeholder="${t("typeFontLocalPlaceholder")}" aria-label="${t("typeFontLocal")}" />
          <datalist id="molanLocalFonts">${optionsHtml}</datalist>
          <button type="button" id="typeCustomFontApply">${t("typeFontLocal")}</button>
        </div>
        <div class="type-font-custom">
          <input type="text" id="typeMonoFontInput" list="molanMonoFonts" placeholder="${t("typeMonoFontPlaceholder")}" aria-label="${t("typeMonoFont")}" />
          <datalist id="molanMonoFonts">${monoOptionsHtml}</datalist>
          <button type="button" id="typeMonoFontApply">${t("typeMonoFont")}</button>
        </div>`;
      const input = box.querySelector("#typeCustomFontInput");
      const applyBtn = box.querySelector("#typeCustomFontApply");
      const commitCustomFont = () => {
        if (!input) return;
        const val = input.value.trim();
        typeState.values.customFont = val;
        if (val) setTypeFont("custom");
        else {
          persistType();
          if (typeState.values.font === "custom") setTypeFont("theme");
        }
      };
      applyBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        commitCustomFont();
      });
      input?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commitCustomFont();
        }
      });
      const monoInput = box.querySelector("#typeMonoFontInput");
      const monoApplyBtn = box.querySelector("#typeMonoFontApply");
      const commitMonoFont = () => {
        if (!monoInput) return;
        typeState.values.monoFont = monoInput.value.trim();
        applyTypeVars(typeState.values);
        persistType();
      };
      monoApplyBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        commitMonoFont();
      });
      monoInput?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commitMonoFont();
        }
      });
    }
    const input = box.querySelector("#typeCustomFontInput");
    if (input && document.activeElement !== input) {
      input.value = typeState.values.customFont || "";
    }
    const monoInput = box.querySelector("#typeMonoFontInput");
    if (monoInput && document.activeElement !== monoInput) {
      monoInput.value = typeState.values.monoFont || "";
    }
  }

  function setTypeFontsOpen(open) {
    const next = !!open;
    if (typeState.fontsOpen === next) return;
    typeState.fontsOpen = next;
    paintTypeControls();
  }

  function paintTypeControls() {
    const menu = getTypeRoot();
    if (!menu) return;
    if (isUnifiedPrefs()) typeState.fontsOpen = true;
    if (typeState.fontsOpen) ensureTypeFontButtons(menu);
    Object.keys(TYPE_RANGES).forEach((key) => {
      const input = menu.querySelector(`[data-type-key="${key}"]`);
      const label = menu.querySelector(`[data-type-val="${key}"]`);
      const value = typeState.values[key];
      if (input) {
        input.value = String(value);
        setRangeFill(input);
      }
      if (label) label.textContent = formatTypeValue(key, value);
    });
    const fontLabel = menu.querySelector("[data-type-font-label]");
    if (fontLabel) fontLabel.textContent = typeFontLabel(typeState.values.font);
    const toggle = menu.querySelector("#typeFontToggle");
    if (toggle) toggle.setAttribute("aria-expanded", typeState.fontsOpen ? "true" : "false");
    const row = menu.querySelector(".type-row-fonts");
    if (row) row.classList.toggle("is-open", typeState.fontsOpen);
    const box = menu.querySelector(".type-fonts");
    if (box) box.hidden = isUnifiedPrefs() ? false : !typeState.fontsOpen;
    menu.querySelectorAll("[data-type-font]").forEach((btn) => {
      btn.setAttribute("aria-checked", btn.getAttribute("data-type-font") === typeState.values.font ? "true" : "false");
    });
  }

  function setTypeValue(key, raw, persist) {
    const next = clampType(key, raw);
    typeState.values[key] = next;
    applyTypeVars(typeState.values);
    paintTypeControls();
    if (persist !== false) persistType();
  }

  function setTypeFont(id, persist) {
    const next = normalizeTypeFont(id);
    const changed = typeState.values.font !== next;
    typeState.values.font = next;
    applyTypeVars(typeState.values);
    paintTypeControls();
    if (persist !== false) persistType();
    if (changed) {
      try { scheduleMermaidThemeRefresh(); } catch (_) { /* ignore */ }
    }
  }

  function resetType() {
    const fontChanged = typeState.values.font !== TYPE_DEFAULTS.font;
    typeState.values = { ...TYPE_DEFAULTS };
    applyTypeVars(typeState.values);
    paintTypeControls();
    persistType();
    if (fontChanged) {
      try { scheduleMermaidThemeRefresh(); } catch (_) { /* ignore */ }
    }
  }

  function typeIsOpen() {
    if (isUnifiedPrefs()) return headerPrefsIsOpen();
    const menu = document.getElementById("typeMenu");
    return !!(typeState.open && menu && !menu.hidden && menu.classList.contains("is-open"));
  }

  function paintTypeButton(btn) {
    if (!btn) return;
    btn.id = "typeBtn";
    btn.className = "icon-btn";
    btn.type = "button";
    if (!btn.querySelector("svg")) btn.innerHTML = TYPE_ICON;
  }

  function ensureTypeButton() {
    const actions = document.querySelector(".reader-actions");
    let wrap = document.getElementById("typePrefs") || document.querySelector(".type-prefs");
    let btn = document.getElementById("typeBtn");
    if (!wrap && actions) {
      wrap = document.createElement("div");
      wrap.id = "typePrefs";
      wrap.className = "type-prefs";
      const headerPrefs = document.getElementById("headerPrefs");
      if (headerPrefs && headerPrefs.parentElement === actions) actions.insertBefore(wrap, headerPrefs);
      else actions.appendChild(wrap);
    }
    if (!btn && wrap) {
      btn = document.createElement("button");
      wrap.appendChild(btn);
    } else if (btn && wrap && btn.parentElement !== wrap) {
      wrap.appendChild(btn);
    }
    paintTypeButton(btn);
    if (btn && !btn.dataset.bound) {
      btn.dataset.bound = "1";
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleType();
      });
    }
    return { wrap, btn };
  }

  function applyTypeI18n() {
    const btn = document.getElementById("typeBtn");
    const menu = getTypeRoot();
    const label = t("typeAria");
    const title = t("typeTitle");
    if (btn) {
      btn.title = title;
      btn.setAttribute("aria-label", label);
    }
    if (!menu) return;
    if (!isUnifiedPrefs()) menu.setAttribute("aria-label", label);
    const head = menu.querySelector(".type-head");
    if (head) head.textContent = t("typeLabel");
    const map = {
      size: "typeSize",
      leading: "typeLeading",
      gap: "typeGap",
      tracking: "typeTracking",
      font: "typeFont",
    };
    Object.keys(map).forEach((key) => {
      const el = menu.querySelector(`[data-type-name="${key}"]`);
      if (el) el.textContent = t(map[key]);
    });
    menu.querySelectorAll("[data-type-font]").forEach((btn) => {
      const key = TYPE_FONT_I18N[btn.getAttribute("data-type-font")];
      if (key) btn.textContent = t(key);
    });
    const fonts = menu.querySelector(".type-fonts");
    if (fonts) fonts.setAttribute("aria-label", t("typeFont"));
    const toggle = menu.querySelector("#typeFontToggle");
    if (toggle) toggle.setAttribute("aria-label", t("typeFont"));
    const fontLabel = menu.querySelector("[data-type-font-label]");
    if (fontLabel) fontLabel.textContent = typeFontLabel(typeState.values.font);
    const reset = menu.querySelector("#typeReset");
    if (reset) reset.textContent = t("typeReset");
    const defaultSourceLabel = menu.querySelector("[data-default-source-label]");
    if (defaultSourceLabel) defaultSourceLabel.textContent = t("defaultSourceLabel");
  }

  function openType() {
    if (isUnifiedPrefs()) {
      openHeaderPrefs("type");
      return;
    }
    closeHeaderPrefs();
    closeExportMenu();
    initType();
    const menu = document.getElementById("typeMenu");
    const btn = document.getElementById("typeBtn");
    if (!menu || !btn) return;
    typeState.animToken += 1;
    const already = typeIsOpen();
    typeState.open = true;
    paintTypeControls();
    menu.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    btn.classList.add("is-on");
    if (!already) {
      menu.classList.remove("is-out", "is-open");
      void menu.offsetWidth;
      menu.classList.add("is-open");
    }
  }

  function closeType() {
    if (isUnifiedPrefs()) return;
    typeState.fontsOpen = false;
    const menu = document.getElementById("typeMenu");
    const btn = document.getElementById("typeBtn");
    if (!menu || menu.hidden || menu.classList.contains("is-out")) {
      typeState.open = false;
      btn?.setAttribute("aria-expanded", "false");
      btn?.classList.remove("is-on");
      return;
    }
    const token = typeState.animToken + 1;
    typeState.animToken = token;
    typeState.open = false;
    menu.classList.remove("is-open");
    menu.classList.add("is-out");
    btn?.setAttribute("aria-expanded", "false");
    btn?.classList.remove("is-on");
    const finish = () => {
      if (token !== typeState.animToken) return;
      menu.hidden = true;
      menu.classList.remove("is-out");
    };
    if (prefersReducedMotion()) {
      finish();
      return;
    }
    menu.addEventListener("animationend", (e) => {
      if (e.target === menu) finish();
    }, { once: true });
    window.setTimeout(finish, 280);
  }

  function toggleType() {
    if (typeIsOpen()) closeType();
    else openType();
  }

  function typeSlidersMarkup() {
    const rows = [
      ["size", "typeSize", "字号", "16"],
      ["leading", "typeLeading", "行距", "1.58"],
      ["gap", "typeGap", "段距", "0.65"],
      ["tracking", "typeTracking", "字距", "0"],
    ];
    return rows.map(([key, i18nKey, label, fallback]) => `
        <label class="type-row">
          <span class="type-row-head">
            <span data-type-name="${key}" data-i18n="${i18nKey}">${label}</span>
            <span class="type-val" data-type-val="${key}">${fallback}</span>
          </span>
          <input type="range" data-type-key="${key}" min="${TYPE_RANGES[key].min}" max="${TYPE_RANGES[key].max}" step="${TYPE_RANGES[key].step}" />
        </label>`).join("");
  }

  function bindTypeEvents(root) {
    if (!root || root.dataset.typeBound) return;
    root.dataset.typeBound = "1";
    root.querySelectorAll("[data-type-key]").forEach((input) => {
      input.addEventListener("input", () => {
        setTypeValue(input.getAttribute("data-type-key"), input.value, false);
      });
      input.addEventListener("change", () => persistType());
    });
    root.querySelector("#typeFontToggle")?.addEventListener("click", () => {
      setTypeFontsOpen(!typeState.fontsOpen);
    });
    root.querySelector(".type-fonts")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-type-font]");
      if (!btn) return;
      setTypeFont(btn.getAttribute("data-type-font"));
    });
    root.querySelector("#typeReset")?.addEventListener("click", () => resetType());
  }

  function initType() {
    const unified = isUnifiedPrefs();
    if (initType.done) {
      if (!unified) ensureTypeButton();
      applyTypeI18n();
      paintTypeControls();
      return;
    }
    initType.done = true;
    applyStoredType();
    if (unified) {
      const typePanel = getPrefsTypePanel();
      const fontPanel = getPrefsFontPanel();
      const typeControls = typePanel?.querySelector("#typeControls") || typePanel;
      if (typeControls && !typeControls.querySelector("[data-type-key]")) {
        typeControls.innerHTML = `${typeSlidersMarkup()}
          <button type="button" class="type-reset" id="typeReset" data-i18n="typeReset">恢复默认</button>`;
        bindTypeEvents(typeControls);
      }
      if (fontPanel && !fontPanel.querySelector(".type-fonts")) {
        fontPanel.innerHTML = `<div class="type-fonts" id="typeFonts" role="radiogroup" aria-label="字体"></div>`;
        bindTypeEvents(fontPanel);
      }
      typeState.fontsOpen = true;
    } else {
      const { wrap } = ensureTypeButton();
      if (wrap && !document.getElementById("typeMenu")) {
        const menu = document.createElement("div");
        menu.id = "typeMenu";
        menu.className = "type-menu";
        menu.hidden = true;
        menu.setAttribute("role", "dialog");
        menu.innerHTML = `
          <div class="type-head" data-i18n="typeLabel">排版</div>
          ${typeSlidersMarkup()}
          <div class="type-row type-row-fonts">
            <button type="button" class="type-font-toggle" id="typeFontToggle" aria-expanded="false" aria-controls="typeFonts">
              <span data-type-name="font" data-i18n="typeFont">字体</span>
              <span class="type-val" data-type-font-label>跟随主题</span>
            </button>
            <div class="type-fonts" id="typeFonts" hidden role="radiogroup" aria-label="字体"></div>
          </div>
          <button type="button" class="type-reset" id="typeReset" data-i18n="typeReset">恢复默认</button>
        `;
        wrap.appendChild(menu);
        menu.addEventListener("click", (e) => e.stopPropagation());
        bindTypeEvents(menu);
      }
      const btn = document.getElementById("typeBtn");
      btn?.setAttribute("aria-expanded", "false");
      btn?.setAttribute("aria-haspopup", "dialog");
      btn?.setAttribute("aria-controls", "typeMenu");
    }
    applyTypeI18n();
    paintTypeControls();
    if (!unified) {
      document.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".type-prefs")) return;
        closeType();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeType();
      });
    }
    document.addEventListener("wheel", (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (!e.deltaY) return;
      if (e.target?.closest?.("#lightbox, .molan-mermaid-editor")) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.04 : -0.04;
      setTypeValue("size", typeState.values.size + delta, true);
    }, { passive: false });
  }

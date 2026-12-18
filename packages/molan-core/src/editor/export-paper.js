  /* --- export-paper: 导出时的纸面主题（胭脂 / 青石 / 薄雾） --- */
  const PRINT_PAPER_KEY = "mochi-print-paper";
  const EXPORT_PAPERS = ["rose", "slate", "mist"];
  const EXPORT_PAPER_COLORS = {
    rose: "#fbf4f1",
    slate: "#12151a",
    mist: "#f3f5f7",
  };
  const EXPORT_PAPER_I18N = {
    rose: "exportPaperRose",
    slate: "exportPaperSlate",
    mist: "exportPaperMist",
  };

  function printPaperMode() {
    try {
      const value = localStorage.getItem(PRINT_PAPER_KEY);
      if (EXPORT_PAPERS.includes(value)) return value;
    } catch (_) { /* ignore */ }
    return "rose";
  }

  function printPaperColor() {
    return EXPORT_PAPER_COLORS[printPaperMode()] || "#fbf4f1";
  }

  function printDocClass() {
    return "molan-print-doc";
  }

  function setPrintPaperMode(mode) {
    const next = EXPORT_PAPERS.includes(mode) ? mode : "rose";
    try {
      if (next === "rose") localStorage.removeItem(PRINT_PAPER_KEY);
      else localStorage.setItem(PRINT_PAPER_KEY, next);
    } catch (_) { /* ignore */ }
    paintPrintPaperPicker();
  }

  function paintPrintPaperPicker() {
    const picker = document.getElementById("printPaperPicker");
    if (!picker) return;
    const mode = printPaperMode();
    const title = t("exportPaperTitle");
    picker.title = title;
    picker.setAttribute("aria-label", t("exportPaper"));
    const label = picker.querySelector(".export-paper__label");
    if (label) label.textContent = t("exportPaper");
    picker.querySelectorAll("[data-print-paper]").forEach((btn) => {
      const id = btn.getAttribute("data-print-paper");
      btn.setAttribute("aria-checked", id === mode ? "true" : "false");
      btn.textContent = t(EXPORT_PAPER_I18N[id] || "exportPaperRose");
      btn.title = title;
    });
  }

  function ensurePrintPaperOption() {
    const menu = document.getElementById("exportMenu");
    if (!menu || document.getElementById("printPaperPicker")) return;
    const picker = document.createElement("div");
    picker.className = "export-paper";
    picker.id = "printPaperPicker";
    picker.setAttribute("role", "radiogroup");
    picker.innerHTML = `<span class="export-paper__label"></span><div class="export-paper__choices">${
      EXPORT_PAPERS.map((id) => `<button type="button" role="radio" data-print-paper="${id}"></button>`).join("")
    }</div>`;
    picker.addEventListener("click", (e) => {
      const btn = e.target?.closest?.("[data-print-paper]");
      if (!btn || !picker.contains(btn)) return;
      e.preventDefault();
      e.stopPropagation();
      setPrintPaperMode(btn.getAttribute("data-print-paper"));
    });
    menu.appendChild(picker);
    paintPrintPaperPicker();
  }

import { z } from "zod";

/** `MolanEditor.create` 入参（VS Code webview 运行时契约） */
export type EditorOptions = {
  elementId?: string;
  cdn?: string;
  linkBase?: string;
  defaultPreview?: boolean;
  lang?: string;
  placeholder?: string;
  previewActions?: unknown[];
  /** 预览态选中文字也出格式条 */
  previewFormatBar?: boolean;
  onInput?: () => void;
  onCounter?: () => void;
  onSave?: () => void;
  /** VS Code：撤销/重做交给宿主编辑栈 */
  onHistoryRequest?: (type: "undo" | "redo") => void;
  onReady?: (api: EditorApi) => void;
  /** VS Code：粘贴剪贴板图片时由宿主落盘，返回要插入的 Markdown 片段 */
  saveClipboardImage?: (file: File) => Promise<string>;
};

/** 编辑器实例 API（浏览器侧运行时契约） */
export type EditorApi = {
  getValue(): string;
  setValue(
    value: string,
    clearStack?: boolean,
    opts?: { keepScroll?: boolean },
  ): void | Promise<void>;
  setPreview(preview: boolean): boolean | Promise<boolean>;
  isPreview(): boolean;
  focus(): void;
  onPreviewChange(cb: (previewing: boolean) => void): () => void;
  getVditor?(): unknown;
};

const contentPayload = {
  value: z.string(),
  fileName: z.string(),
  dirty: z.boolean().optional(),
  /** 同一篇文档刷新时保住预览滚动位置，避免侧边栏被拉回顶部 */
  keepScroll: z.boolean().optional(),
  /** 撤销/重做时保持当前的阅读或编辑模式 */
  keepMode: z.boolean().optional(),
};

/** 宿主 → 编辑器 webview */
export const HostToFrameMessageSchema = z.discriminatedUnion("type", [
  /** init 附带上次阅读位置（块序号 + 偏移），webview 渲染完成后滚回原处 */
  z.object({ type: z.literal("init"), ...contentPayload, readPosition: z.string().optional() }),
  z.object({ type: z.literal("setContent"), ...contentPayload }),
  z.object({ type: z.literal("saved") }),
  z.object({ type: z.literal("find") }),
  z.object({ type: z.literal("findNext") }),
  z.object({ type: z.literal("findPrev") }),
  z.object({ type: z.literal("formatBold") }),
  z.object({ type: z.literal("cut") }),
  z.object({ type: z.literal("formatItalic") }),
  z.object({ type: z.literal("formatLink") }),
  z.object({ type: z.literal("toggleMode") }),
  z.object({ type: z.literal("outlineToggle") }),
  z.object({ type: z.literal("openFeedback") }),
  z.object({ type: z.literal("setDefaultSourceMode"), enabled: z.boolean() }),
  z.object({
    type: z.literal("setFonts"),
    fontFamily: z.string().optional(),
    headingFontFamily: z.string().optional(),
    monoFontFamily: z.string().optional(),
  }),
  z.object({
    type: z.literal("pastedImage"),
    requestId: z.number(),
    markdown: z.string(),
  }),
  /** 扩展把可打印网页写入用户选定的路径后回告；path 仅在 saved 时有值 */
  z.object({
    type: z.literal("savedExport"),
    requestId: z.number(),
    status: z.enum(["saved", "cancelled", "failed"]),
    path: z.string(),
  }),
]);
export type HostToFrameMessage = z.infer<typeof HostToFrameMessageSchema>;

/** 编辑器 webview → 宿主 */
export const FrameToHostMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ready") }),
  /** webview 的撤销/重做按钮或快捷键，交给宿主执行 VS Code 的编辑栈 */
  z.object({ type: z.literal("history"), value: z.enum(["undo", "redo"]) }),
  z.object({ type: z.literal("save"), value: z.string().optional() }),
  z.object({
    type: z.literal("change"),
    value: z.string(),
    dirty: z.boolean().optional(),
  }),
  /** 相对当前文档的本地文件。Markdown 用 Mochi 打开，其它文件用编辑器打开，`#L516` 跳到行 */
  z.object({ type: z.literal("openRelative"), value: z.string() }),
  z.object({ type: z.literal("openExternal"), value: z.string() }),
  z.object({ type: z.literal("copyText"), value: z.string() }),
  /** webview 把 Cmd/Ctrl+P 交回工作区 Quick Open，避免抢系统/IDE 快捷键 */
  z.object({ type: z.literal("quickOpen") }),
  /** webview 滚动后上报当前阅读位置，宿主按文档持久化 */
  z.object({ type: z.literal("saveReadPosition"), value: z.string() }),
  /** webview 上报当前字数统计，供宿主状态栏展示 */
  z.object({ type: z.literal("wordCount"), count: z.number().int().nonnegative() }),
  z.object({ type: z.literal("toggleDefaultSourceMode") }),
  z.object({
    type: z.literal("savePastedImage"),
    requestId: z.number(),
    mime: z.string(),
    data: z.string(),
  }),
  /** 编辑器窗口不能打印时，把可打印网页交给扩展，用保存对话框落盘 */
  z.object({
    type: z.literal("saveExport"),
    requestId: z.number(),
    filename: z.string(),
    text: z.string(),
  }),
]);
export type FrameToHostMessage = z.infer<typeof FrameToHostMessageSchema>;

export function parseHostToFrameMessage(data: unknown): HostToFrameMessage | null {
  const result = HostToFrameMessageSchema.safeParse(data);
  return result.success ? result.data : null;
}

export function parseFrameToHostMessage(data: unknown): FrameToHostMessage | null {
  const result = FrameToHostMessageSchema.safeParse(data);
  return result.success ? result.data : null;
}

export function isHostToFrameMessage(data: unknown): data is HostToFrameMessage {
  return HostToFrameMessageSchema.safeParse(data).success;
}

export function isFrameToHostMessage(data: unknown): data is FrameToHostMessage {
  return FrameToHostMessageSchema.safeParse(data).success;
}

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { transform } from "esbuild";
import { readEditorBody, wrapEditorIife } from "./editor-modules.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src");
const dist = join(root, "dist");

mkdirSync(dist, { recursive: true });

const editorJs = wrapEditorIife(readEditorBody(root));
const minified = await transform(editorJs, { minify: true, legalComments: "none" });
writeFileSync(join(dist, "molan-editor.js"), minified.code);
cpSync(join(src, "molan.css"), join(dist, "molan.css"));

writeFileSync(
  join(dist, "index.d.ts"),
  `export type { EditorApi, EditorOptions } from "@molan/protocol";\n`,
);

console.log("built @molan/core → dist/（editor 由 src/editor/* 拼接）");

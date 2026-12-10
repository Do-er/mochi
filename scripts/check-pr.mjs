#!/usr/bin/env node
/**
 * PR gate checks — keep in sync with docs/ai/CHECKLIST.md
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const errors = [];

function exists(rel) {
  return fs.existsSync(path.join(root, rel));
}

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const name of fs.readdirSync(dir)) {
    if (
      name === ".git" ||
      name === "node_modules" ||
      name === ".sync-cache" ||
      name.startsWith("TMP")
    ) {
      continue;
    }
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
}

// Required files
for (const rel of [
  "README.md",
  "AGENTS.md",
  "LICENSE",
  "docs/ai/START.md",
  "docs/ai/CHECKLIST.md",
  "docs/ai/PR_PLAYBOOK.md",
  "apps/vscode-molan/package.json",
  "apps/vscode-molan/test/fixtures/实例演示.md",
]) {
  if (!exists(rel)) errors.push(`missing required file: ${rel}`);
}

// Secret patterns in text files (shallow)
const secretRe =
  /(api[_-]?key\s*=\s*['\"][a-zA-Z0-9]{16,}|BEGIN (RSA |OPENSSH )?PRIVATE KEY|ghp_[a-zA-Z0-9]{20,}|sk-[a-zA-Z0-9]{20,})/i;
const textExt = new Set([
  ".md",
  ".html",
  ".css",
  ".js",
  ".mjs",
  ".ts",
  ".json",
  ".yml",
  ".yaml",
  ".txt",
]);

for (const file of walk(root)) {
  const rel = path.relative(root, file);
  const ext = path.extname(file);
  if (!textExt.has(ext)) continue;
  let body;
  try {
    body = fs.readFileSync(file, "utf8");
  } catch {
    continue;
  }
  if (secretRe.test(body)) {
    errors.push(`possible secret in ${rel}`);
  }
}

if (errors.length) {
  for (const e of errors) console.error(`error: ${e}`);
  process.exit(1);
}

console.log("check-pr: ok");

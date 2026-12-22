#!/usr/bin/env bun
/**
 * Imports documents exported from the former Broker-Admin into the portal document library.
 *
 * Usage:
 *   bun scripts/import-broker-admin-documents.mjs \
 *     --source <dir-or-zip> [--source <dir-or-zip> ...] \
 *     --target-url <backend url> [--key-env SUPABASE_SERVICE_ROLE_KEY] [--allow-remote] [--dry-run]
 *
 * Source: one or more folders / ZIP files that together hold `documents.json` and `documents/<key>`.
 * Target: the backend URL; the service key is read from the environment variable named by --key-env
 *         (never passed on the command line, never written anywhere).
 * A non-local target is refused unless --allow-remote is given.
 *
 * Repeatable: files are stored under broker-admin/<key> (existing identical files are skipped) and a
 * row is only inserted when no row with that file_path exists. Existing rows are never changed.
 */
import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BUCKET = "portal-documents";
const PREFIX = "broker-admin";
const CATEGORY_ALIASES = { academy: "SSM Academy" };
const MIME_BY_EXT = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain", csv: "text/csv", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", zip: "application/zip",
};

// ---- pure helpers (exported for reuse/tests) ----
export const safeFileName = (title, ext) => `${String(title).replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")}.${ext}`;
export const mimeFor = (type, ext) =>
  !type || type === "application/octet-stream" ? MIME_BY_EXT[String(ext).toLowerCase()] ?? "application/octet-stream" : type;
export const categoryName = (name) => CATEGORY_ALIASES[String(name ?? "").trim().toLowerCase()] ?? String(name ?? "").trim();
/** Missing dates take the next dated entry in the list (list is sorted by date, newest first). */
export function fillDates(list) {
  const out = list.map((d) => d.created_at ?? null);
  for (let i = out.length - 1, next = null; i >= 0; i--) { if (out[i]) next = out[i]; else out[i] = next; }
  for (let i = 0, prev = null; i < out.length; i++) { if (out[i]) prev = out[i]; else out[i] = prev; } // only if the tail has no date
  return out;
}

function parseArgs(argv) {
  const a = { sources: [], keyEnv: "SUPABASE_SERVICE_ROLE_KEY", allowRemote: false, dryRun: false, targetUrl: null };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    if (v === "--source") a.sources.push(argv[++i]);
    else if (v === "--target-url") a.targetUrl = argv[++i];
    else if (v === "--key-env") a.keyEnv = argv[++i];
    else if (v === "--allow-remote") a.allowRemote = true;
    else if (v === "--dry-run") a.dryRun = true;
    else throw new Error(`Unknown argument: ${v}`);
  }
  if (!a.sources.length || !a.targetUrl) throw new Error("Required: --source <dir|zip> (repeatable) and --target-url <url>");
  return a;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const host = new URL(args.targetUrl).hostname;
  const isLocal = ["127.0.0.1", "localhost", "::1"].includes(host);
  if (!isLocal && !args.allowRemote) throw new Error(`Target ${host} is not local. Pass --allow-remote to write to it on purpose.`);
  const key = process.env[args.keyEnv];
  if (!key) throw new Error(`Environment variable ${args.keyEnv} is not set`);
  console.log(`Target: ${args.targetUrl} (${isLocal ? "local" : "REMOTE"})${args.dryRun ? " — dry run" : ""}`);

  // Resolve sources: folders are used in place, ZIPs are unpacked to a temp folder that is removed afterwards.
  const temps = [];
  const dirs = args.sources.map((s) => {
    if (statSync(s).isDirectory()) return s;
    const t = mkdtempSync(join(tmpdir(), "broker-admin-import-"));
    temps.push(t);
    execFileSync("unzip", ["-q", "-o", s, "-d", t]);
    return t;
  });
  const errors = [];
  try {
    const listDir = dirs.find((d) => existsSync(join(d, "documents.json")));
    if (!listDir) throw new Error("documents.json not found in any source");
    const list = JSON.parse(readFileSync(join(listDir, "documents.json"), "utf8"));
    const dates = fillDates(list);
    const findFile = (k) => dirs.map((d) => join(d, "documents", k)).find(existsSync);

    const sb = createClient(args.targetUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });

    // Bucket must already exist and be private; the script never creates or changes it.
    const { data: bucket, error: bErr } = await sb.storage.getBucket(BUCKET);
    if (bErr || !bucket) throw new Error(`Bucket ${BUCKET} not found: ${bErr?.message ?? ""}`);
    if (bucket.public) throw new Error(`Bucket ${BUCKET} is public — aborting`);

    // Categories: match by name, create missing ones.
    const { data: cats, error: cErr } = await sb.from("document_categories").select("id, name, sort_order");
    if (cErr) throw cErr;
    const catId = new Map(cats.map((c) => [c.name.trim().toLowerCase(), c.id]));
    let nextSort = Math.max(-1, ...cats.map((c) => c.sort_order)) + 1;
    for (const name of [...new Set(list.map((d) => categoryName(d.category)).filter(Boolean))]) {
      if (catId.has(name.toLowerCase())) continue;
      console.log(`Creating category: ${name}`);
      if (args.dryRun) continue;
      const { data, error } = await sb.from("document_categories").insert({ name, sort_order: nextSort++ }).select("id").single();
      if (error) throw error;
      catId.set(name.toLowerCase(), data.id);
    }

    // What is already there.
    const stored = new Map();
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await sb.storage.from(BUCKET).list(PREFIX, { limit: 1000, offset });
      if (error) throw error;
      for (const o of data) stored.set(o.name, o.metadata?.size ?? null);
      if (data.length < 1000) break;
    }
    const existingRows = new Set();
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from("portal_documents").select("file_path").like("file_path", `${PREFIX}/%`).order("id").range(from, from + 999);
      if (error) throw error;
      for (const r of data) existingRows.add(r.file_path);
      if (data.length < 1000) break;
    }

    let uploaded = 0, skippedFiles = 0, inserted = 0, skippedRows = 0;
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      const label = `#${d.n} ${d.key}`;
      try {
        const path = `${PREFIX}/${d.key}`;
        const mime = mimeFor(d.type, d.ext);
        const file = findFile(d.key);
        if (!file) throw new Error("file missing in sources");
        const bytes = readFileSync(file);
        if (d.size != null && bytes.length !== d.size) console.warn(`${label}: size in list (${d.size}) differs from file (${bytes.length})`);
        if (stored.get(d.key) === bytes.length) skippedFiles++;
        else if (!args.dryRun) {
          const { error } = await sb.storage.from(BUCKET).upload(path, bytes, { contentType: mime, upsert: true });
          if (error) throw new Error(`upload: ${error.message}`);
          uploaded++;
        }
        if (existingRows.has(path)) { skippedRows++; continue; }
        if (args.dryRun) continue;
        const row = {
          title: d.title, file_path: path, file_name: safeFileName(d.title, d.ext), mime_type: mime,
          size: d.size ?? bytes.length, category_id: catId.get(categoryName(d.category).toLowerCase()) ?? null,
          created_by: null, created_by_name: d.created_by_name ?? null,
          ...(d.company ? { company: d.company } : {}),
          ...(dates[i] ? { created_at: dates[i] } : {}),
        };
        const { error } = await sb.from("portal_documents").insert(row);
        if (error) throw new Error(`row: ${error.message}`);
        inserted++;
      } catch (e) {
        errors.push(`${label}: ${e.message}`);
      }
    }
    console.log(JSON.stringify({ entries: list.length, uploaded, filesAlreadyThere: skippedFiles, rowsInserted: inserted, rowsAlreadyThere: skippedRows, errors }, null, 2));
  } finally {
    for (const t of temps) rmSync(t, { recursive: true, force: true });
  }
  if (errors.length) process.exit(1);
}

if (import.meta.main) main().catch((e) => { console.error(`Import failed: ${e.message}`); process.exit(1); });

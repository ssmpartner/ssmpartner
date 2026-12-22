#!/usr/bin/env bun
/**
 * Imports news exported from the former Broker-Admin into the portal news.
 *
 * Usage:
 *   bun scripts/import-broker-admin-news.mjs \
 *     --source <dir-or-zip> [--source <dir-or-zip> ...] \
 *     --target-url <backend url> [--key-env SUPABASE_SERVICE_ROLE_KEY] [--allow-remote] [--dry-run]
 *
 * Source: folders / ZIP files that together hold `news.json`, `news-files.json` and `news-files/<key>`.
 * Target: the backend URL; the service key is read from the environment variable named by --key-env
 *         (never passed on the command line, never written anywhere).
 * A non-local target is refused unless --allow-remote is given.
 *
 * Repeatable: every post gets a fixed id derived from its slug (date + title). Files are stored in the
 * private bucket news-files under <post_id>/<key> (identical files are skipped) and a post is only inserted
 * when that id does not exist yet. Existing rows are never changed. The bucket is created (private) when missing.
 */
import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const BUCKET = "news-files";
export const IMPORT_SOURCE = "broker-admin";
const NAMESPACE = "broker-admin-news";

/** Category colours come from the CI palette (dark tones, because the colour is used for text). */
export const CATEGORY_COLORS = {
  "SSM Intern": "#243e3a", "Partner News": "#6A7C76", "SSM Events": "#4F7A5F", "Visana": "#324642", "Random News": "#8A938E",
  "SSM Academy": "#4F7A5F", "SSM Kommuniqué": "#324642", "Café to Talk": "#6A7C76", "Provisionen": "#243e3a",
};
/** Posts meant for management only: imported as drafts so nobody sees them by accident. */
export const DRAFTS = [
  ["03.11.2026", "Wichtige Klarstellung zur Provisionsregelung bei Visana-Neuabschlüssen für bestehende Kunden"],
  ["28.05.2025", "SSM Vertrieb: Massnahme zur Zielerreichung"],
  ["07.12.2023", "GOOD NEWS für Führungskräfte! (Ersichtlich nur für Führungskräfte!)"],
];

// ---- pure helpers (exported for tests) ----
export const isDraft = (n) => DRAFTS.some(([d, t]) => d === n.date && t === n.title.trim());

export const slugify = (s) => String(s).toLowerCase()
  .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
  .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/g, "");

const isoDay = (date) => { const [d, m, y] = date.split("."); return `${y}-${m}-${d}`; };

/** Date + title; identical date and title get -2, -3 … in list order. */
export function uniqueSlugs(list) {
  const seen = new Map();
  return list.map((n) => {
    const base = `${isoDay(n.date)}-${slugify(n.title) || "news"}`;
    const c = (seen.get(base) ?? 0) + 1;
    seen.set(base, c);
    return c === 1 ? base : `${base}-${c}`;
  });
}

/** TT.MM.JJJJ at 08:00 Europe/Zurich as an ISO timestamp (summer and winter time). */
export function publishedAt(date) {
  const [d, m, y] = date.split(".").map(Number);
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Zurich", hour: "2-digit", hourCycle: "h23" });
  for (const off of [1, 2]) {
    const t = new Date(Date.UTC(y, m - 1, d, 8 - off));
    if (fmt.format(t) === "08") return t.toISOString();
  }
  throw new Error(`Invalid date: ${date}`);
}

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export const plainText = (html) => String(html)
  .replace(/<(br|\/p|\/li|\/h[1-6]|\/td|\/th|\/tr|\/figure|\/blockquote)\b[^>]*>/gi, " ").replace(/<[^>]*>/g, "")
  .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => e[0] === "#"
    ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
    : ENT[e.toLowerCase()] ?? m)
  .replace(/\s+/g, " ").trim();

/** About the first 160 characters of plain text, cut at a word; null when there is no text. */
export function excerptOf(html, max = 160) {
  const t = plainText(html);
  if (!t) return null;
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:.–-]+$/, "")}…`;
}

/** Fixed UUID (v5 layout) from the slug, so a second run finds the same post. */
export function postIdFor(slug) {
  const h = createHash("sha1").update(`${NAMESPACE}:${slug}`).digest();
  h[6] = (h[6] & 0x0f) | 0x50; h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}

const REF = /\b(src|href)="asset:([^"]*)"/g;
const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
/** File names referenced in the html as asset:<name>, in order of appearance. */
export const assetRefs = (html) => [...String(html).matchAll(REF)].map((m) => ({ attr: m[1], name: decode(m[2]) }));

/** Removes images and links whose file does not exist (the link text stays). */
export function dropDeadRefs(html, isDead) {
  const dead = (tag) => assetRefs(tag).some((r) => isDead(r.name));
  return String(html)
    .replace(/<figure\b[^>]*>\s*<img\b[^>]*>\s*(<figcaption\b[^>]*>[\s\S]*?<\/figcaption>\s*)?<\/figure>/gi, (m) => (dead(m) ? "" : m))
    .replace(/<img\b[^>]*>/gi, (m) => (dead(m) ? "" : m))
    .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, (m, inner) => (dead(m.slice(0, m.indexOf(">") + 1)) ? inner : m));
}

/** Everything the post row and its files need, from one list entry. */
export function planPost(n, slug, fileByName, hasFile) {
  const id = postIdFor(slug);
  const missing = [];
  const usable = (name) => { const f = fileByName.get(name); return f && hasFile(f.key) ? f : null; };
  const note = (name) => { if (!missing.includes(name)) missing.push(name); };
  const files = new Map();
  const add = (name, kind) => {
    const f = usable(name);
    if (!f) return note(name);
    const cur = files.get(name);
    if (cur) { if (kind === "attachment") cur.kind = kind; return; }
    files.set(name, { path: `${id}/${f.key}`, label: f.label || f.key, mime_type: f.type || "application/octet-stream", size: f.size ?? null, name, kind, key: f.key });
  };
  const refs = assetRefs(n.html);
  refs.forEach((r) => add(r.name, "inline"));
  (n.attachments ?? []).forEach((a) => add(a, "attachment"));
  const content = missing.length ? dropDeadRefs(n.html, (name) => missing.includes(name)) : n.html;
  const all = [...files.values()];
  const firstImg = refs.find((r) => r.attr === "src" && files.get(r.name)?.mime_type.startsWith("image/"));
  const cover = (firstImg && files.get(firstImg.name)) || all.find((f) => f.kind === "attachment" && f.mime_type.startsWith("image/")) || null;
  const at = publishedAt(n.date);
  return {
    id, missing, files: all,
    row: {
      id, title: n.title, slug, content, excerpt: excerptOf(content), published_at: at, created_at: at, updated_at: at,
      visibility: "all", published: !isDraft(n), is_important: false, is_urgent_banner: false, is_highlight: false,
      comments_enabled: false, archived_at: null, author_id: null, cover_image_path: cover?.path ?? null,
      attachments: all.map(({ key, ...f }) => f), import_source: IMPORT_SOURCE,
    },
  };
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

  const temps = [];
  const dirs = args.sources.map((s) => {
    if (statSync(s).isDirectory()) return s;
    const t = mkdtempSync(join(tmpdir(), "broker-admin-news-"));
    temps.push(t);
    execFileSync("unzip", ["-q", "-o", s, "-d", t]);
    return t;
  });
  const errors = [], warnings = [];
  try {
    const read = (f) => { const d = dirs.find((x) => existsSync(join(x, f))); if (!d) throw new Error(`${f} not found in any source`); return JSON.parse(readFileSync(join(d, f), "utf8")); };
    const list = read("news.json");
    const fileByName = new Map(read("news-files.json").map((f) => [f.name, f]));
    const findFile = (k) => dirs.map((d) => join(d, "news-files", k)).find(existsSync);
    const slugs = uniqueSlugs(list);
    const plans = list.map((n, i) => planPost(n, slugs[i], fileByName, (k) => !!findFile(k)));

    for (const [d, t] of DRAFTS) if (!list.some((n) => n.date === d && n.title.trim() === t)) errors.push(`draft post not found in list: ${d} ${t}`);
    plans.forEach((p, i) => p.missing.forEach((m) => warnings.push(`#${list[i].n} ${list[i].date} "${list[i].title}": file missing, reference left out: ${m}`)));
    const used = new Set(plans.flatMap((p) => p.files.map((f) => f.name)));
    const unreferenced = [...fileByName.keys()].filter((n) => !used.has(n));

    const sb = createClient(args.targetUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });

    // Bucket: must be private; created when missing.
    const { data: bucket } = await sb.storage.getBucket(BUCKET);
    if (bucket?.public) throw new Error(`Bucket ${BUCKET} is public — aborting`);
    if (!bucket) {
      console.log(`Creating private bucket: ${BUCKET}`);
      if (!args.dryRun) { const { error } = await sb.storage.createBucket(BUCKET, { public: false }); if (error) throw new Error(`bucket: ${error.message}`); }
    }

    // Categories: match by name, create missing ones; existing ones are never renamed.
    const { data: cats, error: cErr } = await sb.from("news_categories").select("id, name, slug, sort_order");
    if (cErr) throw cErr;
    const catId = new Map(cats.map((c) => [c.name.trim().toLowerCase(), c.id]));
    const catSlugs = new Set(cats.map((c) => c.slug));
    let nextSort = Math.max(0, ...cats.map((c) => c.sort_order)) + 1;
    for (const name of [...new Set(list.map((n) => String(n.category ?? "").trim()).filter(Boolean))]) {
      if (catId.has(name.toLowerCase())) continue;
      console.log(`Creating category: ${name}`);
      if (args.dryRun) continue;
      let slug = slugify(name) || "kategorie";
      for (let i = 2; catSlugs.has(slug); i++) slug = `${slugify(name)}-${i}`;
      catSlugs.add(slug);
      const { data, error } = await sb.from("news_categories").insert({ name, slug, color: CATEGORY_COLORS[name] ?? "#243e3a", sort_order: nextSort++ }).select("id").single();
      if (error) throw error;
      catId.set(name.toLowerCase(), data.id);
    }

    const existing = new Set();
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from("news_posts").select("id").eq("import_source", IMPORT_SOURCE).order("id").range(from, from + 999);
      if (error) throw error;
      for (const r of data) existing.add(r.id);
      if (data.length < 1000) break;
    }

    let uploaded = 0, filesAlreadyThere = 0, inserted = 0, postsAlreadyThere = 0;
    for (let i = 0; i < list.length; i++) {
      const n = list[i], p = plans[i];
      try {
        if (p.files.length && !args.dryRun) {
          const { data: objs, error } = await sb.storage.from(BUCKET).list(p.id, { limit: 1000 });
          if (error) throw new Error(`list: ${error.message}`);
          const stored = new Map((objs ?? []).map((o) => [o.name, o.metadata?.size ?? null]));
          for (const f of p.files) {
            const bytes = readFileSync(findFile(f.key));
            if (stored.get(f.key) === bytes.length) { filesAlreadyThere++; continue; }
            const { error: uErr } = await sb.storage.from(BUCKET).upload(f.path, bytes, { contentType: f.mime_type, upsert: true });
            if (uErr) throw new Error(`upload ${f.key}: ${uErr.message}`);
            uploaded++;
          }
        }
        if (existing.has(p.id)) { postsAlreadyThere++; continue; }
        if (args.dryRun) continue;
        const { error } = await sb.from("news_posts").insert({ ...p.row, category_id: catId.get(String(n.category ?? "").trim().toLowerCase()) ?? null });
        if (error) throw new Error(`row: ${error.message}`);
        inserted++;
      } catch (e) {
        errors.push(`#${n.n} ${n.date} "${n.title}": ${e.message}`);
      }
    }
    console.log(JSON.stringify({
      entries: list.length, drafts: plans.filter((p) => !p.row.published).length, filesPlanned: plans.reduce((s, p) => s + p.files.length, 0),
      uploaded, filesAlreadyThere, postsInserted: inserted, postsAlreadyThere, unreferencedFilesInSource: unreferenced.length, warnings, errors,
    }, null, 2));
  } finally {
    for (const t of temps) rmSync(t, { recursive: true, force: true });
  }
  if (errors.length) process.exit(1);
}

if (import.meta.main) main().catch((e) => { console.error(`Import failed: ${e.message}`); process.exit(1); });

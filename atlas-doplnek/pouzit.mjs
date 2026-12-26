#!/usr/bin/env node
// Doplní do Atlasu cest videa, dominanty míst, novou navigaci a úvodku. Použití: node pouzit.mjs <složka atlasu> [--zkouska]
// Data jen doplňuje. Kód upraví jen tehdy, když odpovídá živé verzi. Druhé spuštění už nic nezmění.
import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dry = process.argv.includes("--zkouska");
const start = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!start || !fs.existsSync(start)) fail("Zadej složku se zdrojem atlasu, třeba: node pouzit.mjs C:\\weby\\atlas");

function fail(msg) {
  console.error("CHYBA: " + msg);
  process.exit(1);
}
const isRoot = (d) => ["data/places.json", "data/ascents.json", "assets/app/gallery.js", "assets/css/app.css"].every((f) => fs.existsSync(path.join(d, f)));
function find(d, depth, out = []) {
  if (isRoot(d)) out.push(d);
  if (depth) for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory() && !/^(node_modules|\.git)$/.test(e.name)) find(path.join(d, e.name), depth - 1, out);
  return out;
}
const roots = find(path.resolve(start), 3);
if (!roots.length) fail("V téhle složce jsem nenašel atlas (data/places.json a assets/app/gallery.js vedle sebe).");
if (roots.length > 1) fail("Atlas je tu víckrát, spusť skript znovu s jednou z těchto složek (zdroj, ne sestavený výstup):\n  " + roots.join("\n  "));
const root = roots[0];
const file = (f) => path.join(root, f);
const read = (f) => fs.readFileSync(file(f), "utf8");
const json = (f) => JSON.parse(fs.readFileSync(path.join(here, "obsah", f), "utf8"));
const pending = new Map();

// 1) Kód: všechny úpravy se nejdřív ověří, zapisuje se až když sedí úplně všechno.
for (const { file: f, find: a, replace: b } of json("kod.json")) {
  const t = pending.get(f) ?? read(f);
  const eol = t.includes("\r\n") ? "\r\n" : "\n";
  const [from, to] = [a, b].map((s) => s.replace(/\n/g, eol));
  if (t.includes(to)) continue;
  if (t.split(from).length !== 2) fail(`Soubor ${f} se od živé verze liší, úprava nesedí:\n${a.slice(0, 160)}\nNic jsem nezměnil.`);
  pending.set(f, t.replace(from, () => to));
}

// 1b) Celé soubory (navigace, úvodka): vymění se jen soubor, který je stejný jako v živé verzi.
const sha = (s) => crypto.createHash("sha1").update(s.replace(/\r\n/g, "\n")).digest("hex");
for (const { file: f, src, old } of json("soubory.json")) {
  const next = fs.readFileSync(path.join(here, "obsah", src), "utf8");
  if (!fs.existsSync(file(f))) {
    pending.set(f, next);
    continue;
  }
  const now = read(f);
  if (sha(now) === sha(next)) continue;
  if (!old.includes(sha(now))) fail(`Soubor ${f} se od živé verze liší, nevyměnil jsem ho.\nNic jsem nezměnil.`);
  pending.set(f, now.includes("\r\n") ? next.replace(/\n/g, "\r\n") : next);
}

// 2) Data: přidá se jen pole, které tam ještě není.
const missing = [];
let added = 0;
function patchData(f, key, byField) {
  const raw = pending.get(f) ?? read(f);
  const d = JSON.parse(raw);
  const byId = new Map(d[key].map((x) => [x.id, x]));
  let n = 0;
  for (const [field, items] of Object.entries(byField))
    for (const [id, val] of Object.entries(items)) {
      const x = byId.get(id);
      if (!x) missing.push(`${key}/${id}`);
      else if (!x[field]) { x[field] = val; n++; }
    }
  if (!n) return;
  added += n;
  const indent = raw.match(/^[{[]\r?\n([ \t]+)/)?.[1];
  pending.set(f, JSON.stringify(d, null, indent) + (raw.endsWith("\n") ? "\n" : ""));
}
const videos = json("videa.json");
patchData("data/ascents.json", "records", { videos: videos.ascents });
patchData("data/places.json", "places", { videos: videos.places });

// 2b) Koruna zemí: nejvyšší bod země tam, kde ještě není vylezený ani zapsaný.
{
  const f = "data/countries.json";
  const raw = read(f);
  const d = JSON.parse(raw);
  let n = 0;
  for (const [code, hp] of Object.entries(json("koruna.json"))) {
    const c = d.countries.find((x) => x.code === code);
    if (!c) missing.push(`countries/${code}`);
    else if (!c.highestPoint) { c.highestPoint = hp; n++; }
  }
  // Rok první návštěvy: oprava jen tam, kde je v datech ještě původní (pozdější) rok.
  for (const [code, fix] of Object.entries(json("opravy.json"))) {
    const c = d.countries.find((x) => x.code === code);
    if (c && c.firstYear === fix.was && (c.years || []).includes(fix.firstYear)) { c.firstYear = fix.firstYear; n++; }
  }
  if (n) {
    added += n;
    pending.set(f, JSON.stringify(d, null, raw.match(/^[{[]\r?\n([ \t]+)/)?.[1]) + (raw.endsWith("\n") ? "\n" : ""));
  }
}

// 2c) Články: datum vydání a perex z blogu.
{
  const f = "data/blog.json";
  const raw = read(f);
  const d = JSON.parse(raw);
  let n = 0;
  for (const [slug, extra] of Object.entries(json("clanky.json"))) {
    const p = d.posts.find((x) => x.slug === slug);
    if (!p) { missing.push(`blog/${slug}`); continue; }
    for (const [k, v] of Object.entries(extra)) if (v && !p[k]) { p[k] = v; n++; }
  }
  if (n) {
    added += n;
    pending.set(f, JSON.stringify(d, null, raw.match(/^[{[]\r?\n([ \t]+)/)?.[1]) + (raw.endsWith("\n") ? "\n" : ""));
  }
}

// 3) Dominanty: fotky se stáhnou z Wikimedia Commons, do dat jde jen to, co se opravdu stáhlo.
const dir = file("assets/photos/dominanty");
const wanted = json("dominanty.json");
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
async function download(url, target) {
  if (fs.existsSync(target)) return true;
  for (let i = 0; i < 5; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "AtlasCest/1.0 (https://atlas.michaldokoupil.cz; osobni cestovni atlas)" }, signal: AbortSignal.timeout(30000) });
      if (r.ok && /^image\//.test(r.headers.get("content-type") || "")) {
        fs.writeFileSync(target, Buffer.from(await r.arrayBuffer()));
        await sleep(0.3);
        return true;
      }
      if (r.status === 404 || r.status === 400) return false;
      await sleep(Math.min(60, Number(r.headers.get("retry-after")) || 5));
    } catch {
      await sleep(3);
    }
  }
  return false;
}
const all = Object.values(wanted).flat();
const files = new Map(all.flatMap((l) => [[l.id, l.url], ["sm-" + l.id, l.urlSm]]));
const failed = new Set();
if (!dry) {
  fs.mkdirSync(dir, { recursive: true });
  let n = 0;
  let row = 0;
  for (const [name, url] of files) {
    const ok = await download(url, path.join(dir, name));
    if (!ok) failed.add(name.replace(/^sm-/, ""));
    row = ok ? 0 : row + 1;
    if (row === 5) {
      for (const f of files.keys()) if (!fs.existsSync(path.join(dir, f))) failed.add(f.replace(/^sm-/, ""));
      break;
    }
    process.stdout.write(`\rFotky: ${++n}/${files.size} `);
  }
  console.log();
}
{
  const f = "data/places.json";
  const raw = pending.get(f) ?? read(f);
  const d = JSON.parse(raw);
  let n = 0;
  for (const [id, list] of Object.entries(wanted)) {
    const p = d.places.find((x) => x.id === id);
    if (!p) { missing.push(`places/${id}`); continue; }
    for (const l of list) {
      if (failed.has(l.id) || p.landmarks?.some((x) => x.name === l.name)) continue;
      const base = "/assets/photos/dominanty/";
      (p.landmarks ||= []).push({ name: l.name, photo: { src: base + l.id, thumb: base + "sm-" + l.id, author: l.author, license: l.license, page: l.page } });
      n++;
    }
  }
  if (n) {
    added += n;
    pending.set(f, JSON.stringify(d, null, raw.match(/^[{[]\r?\n([ \t]+)/)?.[1]) + (raw.endsWith("\n") ? "\n" : ""));
  }
}

if (!dry) for (const [f, t] of pending) fs.writeFileSync(file(f), t);
console.log(`${dry ? "ZKOUŠKA, nic se nezapsalo. " : ""}Atlas: ${root}`);
console.log(`Upravené soubory: ${[...pending.keys()].join(", ") || "žádné, vše už je hotové"}`);
console.log(`Doplněných záznamů: ${added}`);
if (missing.length) console.log(`Nenalezeno v atlasu (přeskočeno): ${missing.join(", ")}`);
if (failed.size) console.log(`Nestažené fotky: ${failed.size}. Spusť skript znovu, doplní jen ty chybějící.`);
if (pending.size && !dry) console.log("Teď atlas sestav a nasaď jako obvykle (node tools/build.mjs), ať se obnoví i offline verze.");

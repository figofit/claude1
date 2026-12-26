import { esc, num, pl, countBy, fmtDate } from "../util.js";
import { icon } from "../icons.js";
import { photoList } from "../gallery.js";
import { kpi, tripCard, secHead, cols, flag, ridgeArt, freshHome } from "../ui.js";

export async function render(ctx) {
  const { db, main } = ctx;
  ctx.title = "Přehled";
  const years = countBy(db.trips, (t) => t.year).sort((a, b) => a[0] - b[0]);
  const byFirst = new Map();
  for (const c of db.visitedCountries) {
    const y = c.firstYear || "?";
    if (!byFirst.has(y)) byFirst.set(y, []);
    byFirst.get(y).push(c);
  }
  const firstYears = [...byFirst.entries()].sort((a, b) => (a[0] === "?" ? 1 : b[0] === "?" ? -1 : a[0] - b[0]));
  const h = db.highest;
  const ferr = db.ascents.filter((a) => a.type === "ferrata" && a.reached).length;
  const crown = [...db.highpoints].sort((a, b) => (b.highpoint.alt || 0) - (a.highpoint.alt || 0));
  main.innerHTML = `
  <div class="page">
    <section class="hero"><div class="wrap hero-grid">
      <div>
        <div class="eyebrow">${icon("globe")}Osobní cestovatelský atlas · od ${db.yearRange[0]}</div>
        <h1>Cesty a hory <em>na jedné mapě.</em></h1>
        <p class="lead">Místa, hrady i vrcholy. Roky vedle sebe.</p>
        <div class="btns"><a class="btn pri" href="/mapa/">${icon("map")}Otevřít mapu</a><a class="btn" href="/cesty/">${icon("route")}Všechny cesty</a></div>
      </div>
      <div class="map" id="hero-map" style="--map-h:min(640px,78vw)"></div>
    </div><div class="hero-art">${ridgeArt(3)}</div></section>

    <section class="wrap"><div class="kpis home">
      ${kpi({ v: num(db.visitedCountries.length), l: "navštívených zemí", s: `${flagsMini(db, 6)}`, href: "/zeme/", ic: "flag" })}
      ${kpi({ v: num(db.capitals.length), l: "hlavních měst", s: "chronologicky s vlajkami", href: "/zeme/#hlavni-mesta", ic: "star" })}
      ${kpi({ v: num(db.trips.length), l: "cest a výprav", s: `${db.yearRange[0]}–${db.yearRange[1]}`, href: "/cesty/", ic: "route" })}
      ${kpi({ v: num(db.listedPlaces.length), l: "míst", s: `${num(db.listedPlaces.filter((p) => p.type === "city").length)} měst`, href: "/mista/", ic: "pin" })}
      ${kpi({ v: num(db.castles.length), l: "hradů a zámků", s: "Praha, Wawel, Alhambra…", href: "/hrady/", ic: "castle" })}
      ${kpi({ v: num(db.summitPeaks.length), l: "navštívených vrcholů", s: `${num(ferr)} ferrat`, href: "/hory/", ic: "mountain" })}
      ${h ? kpi({ v: num(h.alt), unit: "m", l: "nejvýš", s: esc(h.peak?.name || h.name), href: `/hory/vystupy/?id=${h.id}`, ic: "trophy" }) : ""}
    </div></section>

    ${onThisDay(db)}

    <section class="wrap sec">
      ${secHead("Poslední cesty", { more: { href: "/cesty/", label: "Všechny cesty" } })}
      <div class="grid gauto latest">${db.latestTrips.slice(0, 6).map((t) => tripCard(db, t)).join("")}</div>
    </section>

    ${freshHome(db, { lists: false })}

    <section class="wrap sec">
      ${secHead("Země podle první návštěvy", { sub: `${pl(db.visitedCountries.length, "země", "země", "zemí")} a ${pl(db.capitals.length, "hlavní město", "hlavní města", "hlavních měst")}. Hvězdička značí navštívené hlavní město.`, more: { href: "/zeme/", label: "Všechny země" } })}
      <div class="panel"><div class="yearflags">${firstYears
        .map(([y, list]) => `<div class="y">${y}</div><div class="fl">${list.sort((a, b) => a.name.localeCompare(b.name, "cs")).map((c) => `<a href="/zeme/${c.code.toLowerCase()}/" title="${esc(c.name)}">${flag(c.code)}${esc(c.name)}${c.capitalVisited ? ` <span class="capstar" title="hlavní město: ${esc(c.capital)}">★</span>` : ""}</a>`).join("")}</div>`)
        .join("")}</div></div>
    </section>

    <section class="wrap sec">
      <div class="grid g2">
        <div class="panel">${secHead("Cesty rok po roku", { sub: "Klikni na rok pro výpis cest.", more: { href: "/rok/", label: "Rok v kostce" } })}${cols(years, { href: (y) => `/cesty/?rok=${y}` })}</div>
        <div class="panel crown">${secHead("Koruna zemí", { sub: "Nejvyšší body zemí, které jsem navštívil.", more: { href: "/hory/statistiky/#koruna", label: "Co zbývá" } })}
          <div class="crown-n"><b>${num(crown.length)}</b><span>z ${num(db.visitedCountries.length)} zemí</span></div>
          <div class="crown-bar" role="img" aria-label="${num(crown.length)} z ${num(db.visitedCountries.length)}"><i style="width:${Math.round((crown.length / db.visitedCountries.length) * 100)}%"></i></div>
          <div class="crown-fl">${crown.map((c) => `<button type="button" data-card="ascent:${c.highpoint.id}" title="${esc(c.name)} · ${esc(c.highpoint.peak?.name || c.highpoint.name)}">${flag(c.code)}</button>`).join("")}</div>
        </div>
      </div>
    </section>

    <section class="wrap sec">
      <a class="cross" href="/hory/" style="--xc:var(--glacier)">
        <span class="xi">${icon("mountain")}</span>
        <span><h3>Moje hory</h3><p>${num(db.summitPeaks.length)} vrcholů, ${num(ferr)} ferrat, ${num(db.highpoints.length)} nejvyšších bodů států.</p></span>
        <span class="btn glacier">Otevřít ${icon("arrow")}</span>
      </a>
    </section>
  </div>`;

  const { createMap } = await import("../map.js");
  const el = main.querySelector("#hero-map");
  createMap(el, db, { mode: "hero", layers: ["routes", "capitals", "castles", "world"], center: [17, 44], zoom: 2.4 }).catch((e) => {
    el.innerHTML = `<div class="map-msg">Mapu se nepodařilo načíst: ${esc(e.message)}</div>`;
  });
}

function flagsMini(db, n) {
  return [...db.visitedCountries].sort((a, b) => b.trips.length - a.trips.length).slice(0, n).map((c) => flag(c.code)).join(" ");
}

/** Co se dělo ve stejný den v minulých letech. Počítá jen s daty přesnými na den; když dnes nic není, vezme okolní týden. */
export function onThisDay(db, now = new Date()) {
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = iso(now);
  const find = (shift) => {
    const out = new Map();
    for (let y = now.getFullYear() - 1; y >= db.yearRange[0] - 1; y--) {
      const d = new Date(y, now.getMonth(), now.getDate() + shift);
      if (shift === 0 && d.getMonth() !== now.getMonth()) continue;
      const day = iso(d);
      const ascents = db.ascents.filter((a) => a.date === day);
      for (const t of db.trips) {
        if (t.datePrecision !== "day" || !t.dateStart || day < t.dateStart || day > (t.dateEnd || t.dateStart)) continue;
        out.set("t:" + t.id, { day, trip: t, ascents: ascents.filter((a) => a.trip === t) });
      }
      for (const a of ascents) if (!a.trip || !out.has("t:" + a.trip.id)) out.set("a:" + a.id, { day, ascents: [a] });
    }
    return [...out.values()];
  };
  let items = find(0);
  let exact = true;
  for (let i = 1; !items.length && i <= 3; i++) {
    exact = false;
    items = [...find(-i), ...find(i)];
  }
  if (!items.length) return "";
  items.sort((a, b) => b.day.localeCompare(a.day));
  const ago = (day) => {
    const n = +today.slice(0, 4) - +day.slice(0, 4);
    return n === 1 ? "před rokem" : `před ${n} lety`;
  };
  const card = ({ day, trip, ascents }) => {
    const top = [...ascents].sort((a, b) => (b.alt || 0) - (a.alt || 0))[0];
    const shot = photoList([...ascents.flatMap((a) => a.photos || []), ...(trip?.photos || [])])[0];
    const title = trip ? trip.title : top.peak?.name || top.name;
    const sub = ascents.length ? ascents.map((a) => `${a.peak?.name || a.name}${a.alt ? ` · ${num(a.alt)} m` : ""}`).join(", ") : trip.summary || "";
    const inner = `${shot ? `<img src="${esc(shot.thumb || shot.src)}" alt="" loading="lazy">` : `<span class="otd-art">${ridgeArt(day.length + +day.slice(8), "var(--accent)")}</span>`}
      <span class="otd-t"><span class="otd-ago">${ago(day)}${exact ? "" : ` · ${esc(fmtDate(day))}`}</span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span>`;
    return trip ? `<a class="otd" href="/cesty/${esc(trip.id)}/">${inner}</a>` : `<button type="button" class="otd" data-card="ascent:${esc(top.id)}">${inner}</button>`;
  };
  return `<section class="wrap sec">
    ${secHead(exact ? "Dnes před lety" : "Tento týden před lety", { eyebrow: `${icon("calendar")}${now.getDate()}. ${now.getMonth() + 1}.` })}
    <div class="otds">${items.slice(0, 4).map(card).join("")}</div>
  </section>`;
}

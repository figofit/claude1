import { esc, num, fmtDate, fold, pl } from "../util.js";
import { icon } from "../icons.js";
import { photoList } from "../gallery.js";
import { flag, secHead, ascentRow, empty } from "../ui.js";

// Články z blogu. S cestami a výstupy se párují podle adresy článku (blogUrl u cesty, sourceUrl u výstupu).
export async function render(ctx) {
  const { db, main } = ctx;
  ctx.title = "Články";
  const key = (u) => (u || "").replace(/\/$/, "");
  const posts = db.blog
    .map((p) => {
      const trips = db.trips.filter((t) => key(t.blogUrl) === key(p.url));
      const ascents = db.ascents.filter((a) => key(a.sourceUrl) === key(p.url));
      const top = [...ascents].sort((a, b) => (b.alt || 0) - (a.alt || 0))[0];
      const trip = trips[0] || ascents.find((a) => a.trip)?.trip;
      const cover = photoList([...ascents.flatMap((a) => a.photos || []), ...trips.flatMap((t) => t.photos || [])])[0];
      const countries = [...new Set([...ascents.map((a) => a.country), ...trips.flatMap((t) => t.countries)])];
      const when = p.published || ascents.map((a) => a.date).filter(Boolean).sort()[0] || trip?.dateStart || "";
      const hay = fold([p.title, p.excerpt, ...ascents.map((a) => a.name), ...countries.map((c) => db.country.get(c)?.name)].join(" "));
      return { p, top, trip, cover, countries, when, hay };
    })
    .sort((a, b) => b.when.localeCompare(a.when));
  const covered = new Set(db.ascents.filter((a) => a.sourceUrl || a.trip?.blogUrl).map((a) => a.peakId || a.id));
  const ideas = [];
  for (const a of [...db.ascents].sort((x, y) => (y.alt || 0) - (x.alt || 0))) {
    const id = a.peakId || a.id;
    if (!a.reached || covered.has(id) || !(a.featured || a.hcountries.length || a.alt >= 2500)) continue;
    covered.add(id);
    ideas.push(a);
  }

  main.innerHTML = `<div class="wrap page">
    <div class="phead"><div class="eyebrow">${icon("book")}Atlas cest</div><h1>Články</h1><p class="lead">${pl(posts.length, "článek", "články", "článků")} z blogu michaldokoupil.cz, propojených s cestami a výstupy.</p></div>
    <div class="filters" role="search">
      <label class="field grow">${icon("search")}<input type="search" id="f-q" placeholder="Hledat v článcích…"></label>
      <span class="count" id="f-count"></span>
    </div>
    <div class="acards" id="list"></div>
    ${ideas.length ? `<section class="sec">${secHead("Co ještě článek nemá", { sub: "Nejvyšší body států, TOP výstupy a hory nad 2 500 m, o kterých na blogu zatím nic není.", more: { href: "/inventar/", label: "Inventář dat" } })}<div class="rows">${ideas.slice(0, 12).map((a) => ascentRow(db, a)).join("")}</div></section>` : ""}
  </div>`;

  const card = ({ p, top, trip, cover, countries, when }) => `<article class="acard">
    <a class="cover" href="${esc(p.url)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${cover ? `<img src="${esc(cover.thumb || cover.src)}" alt="" loading="lazy">` : ""}</a>
    <div class="in">
      <div class="meta">${countries.slice(0, 3).map((c) => flag(c, "", db.country.get(c)?.name)).join("")}${when ? `<span>${esc(fmtDate(when))}</span>` : ""}</div>
      <h3><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title)}</a></h3>
      ${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ""}
      <div class="chips">
        ${top ? `<button type="button" class="chip xs" data-card="ascent:${esc(top.id)}">${icon("peak")}${esc(top.peak?.name || top.name)}${top.alt ? ` · ${num(top.alt)} m` : ""}</button>` : ""}
        ${trip ? `<a class="chip xs" href="/cesty/${esc(trip.id)}/">${icon("route")}Cesta v atlasu</a>` : ""}
      </div>
    </div>
  </article>`;
  const list = main.querySelector("#list");
  const run = (q = "") => {
    const words = fold(q.trim()).split(/\s+/).filter(Boolean);
    const res = posts.filter((x) => words.every((w) => x.hay.includes(w)));
    main.querySelector("#f-count").textContent = `${num(res.length)} z ${num(posts.length)}`;
    list.innerHTML = res.length ? res.map(card).join("") : empty("Žádný článek neodpovídá hledání.");
  };
  main.querySelector("#f-q").addEventListener("input", (e) => run(e.target.value));
  run();
}

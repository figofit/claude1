import { esc, num, pl, plural, qs, setQS } from "../util.js";
import { icon } from "../icons.js";
import { photoList } from "../gallery.js";
import { kpi, tripCard, ascentRow, secHead, flag, empty } from "../ui.js";

const FORMATS = { story: [1080, 1920, "Příběh 9:16"], post: [1080, 1350, "Příspěvek 4:5"] };

/** Rok první návštěvy: nejstarší z uloženého roku a z let, kdy v zemi opravdu je cesta. */
const firstVisit = (c) => Math.min(c.firstYear || 9999, ...(c.years || []));

/** Všechno, co se o roce dá říct jen z vyplněných dat. */
export function yearFacts(db, y) {
  const trips = db.trips.filter((t) => t.year === y).sort((a, b) => (a.dateStart || "").localeCompare(b.dateStart || ""));
  const ascents = db.ascents.filter((a) => a.year === y).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  const summits = ascents.filter((a) => a.isSummit);
  const codes = [...new Set([...trips.flatMap((t) => t.countries), ...ascents.map((a) => a.country)])].filter((c) => db.country.get(c)?.visited);
  const places = [...new Set(trips.flatMap((t) => t.placeList))];
  const highest = [...summits].filter((a) => a.alt).sort((a, b) => b.alt - a.alt)[0] || null;
  const days = trips.map((t) => t.days).filter(Boolean);
  const start = Math.min(...db.trips.map((t) => t.year).filter(Boolean));
  return {
    y,
    trips,
    ascents,
    highest,
    countries: codes.map((c) => db.country.get(c)),
    // První rok atlasu se nepočítá: tam je „poprvé“ všechno.
    newCountries: y === start ? [] : db.visitedCountries.filter((c) => firstVisit(c) === y),
    peaks: new Set(summits.map((a) => a.peakId)).size,
    ferratas: ascents.filter((a) => a.type === "ferrata" && a.reached).length,
    crowns: summits.filter((a) => a.hcountries.length).length,
    castles: places.filter((p) => p.type === "castle").length,
    capitals: db.capitals.filter((c) => (c.capitalYears?.length ? c.capitalYears : c.capitalPlace?.years || []).includes(y)).length,
    days: days.reduce((s, d) => s + d, 0),
    daysKnown: days.length,
    photos: photoList([...[...ascents].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.alt || 0) - (a.alt || 0)).flatMap((a) => a.photos || []), ...trips.flatMap((t) => t.photos || [])]),
  };
}

/** Čísla na kartu: jen nenulová, nejvýš šest, v pořadí podle důležitosti. */
function cardStats(f) {
  return [
    [f.trips.length, plural(f.trips.length, "cesta", "cesty", "cest")],
    [f.countries.length, plural(f.countries.length, "země", "země", "zemí")],
    [f.peaks, plural(f.peaks, "vrchol", "vrcholy", "vrcholů")],
    [f.highest ? f.highest.alt : 0, f.highest ? (f.highest.peak?.name || f.highest.name).replace(/\s*\(.*\)$/, "") : "", "m"],
    [f.newCountries.length, plural(f.newCountries.length, "nová země", "nové země", "nových zemí")],
    [f.crowns, plural(f.crowns, "nejvyšší bod státu", "nejvyšší body států", "nejvyšších bodů států")],
    [f.ferratas, plural(f.ferratas, "ferrata", "ferraty", "ferrat")],
    [f.castles, plural(f.castles, "hrad", "hrady", "hradů")],
    [f.capitals, plural(f.capitals, "hlavní město", "hlavní města", "hlavních měst")],
  ]
    .filter((s) => s[0])
    .slice(0, 6);
}

const loadImg = (src) =>
  new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });

/** Nakreslí kartu roku. Fotka i vlajky jsou z vlastního webu, takže se dá obrázek uložit. */
export async function drawCard(canvas, f, photo, format) {
  const [W, H] = FORMATS[format];
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  const css = getComputedStyle(document.documentElement);
  const v = (n, d) => css.getPropertyValue(n).trim() || d;
  const [gold, text, bg] = [v("--gold", "#d6a54e"), v("--text", "#ede8de"), v("--bg", "#0e1215")];
  const serif = v("--serif", "Georgia,serif");
  const sans = v("--sans", "sans-serif");
  await Promise.race([Promise.all([document.fonts.load(`600 200px ${serif}`, String(f.y)), document.fonts.load(`700 30px ${sans}`, "Rok"), document.fonts.load(`400 30px ${sans}`, "Rok")]), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  const stats = cardStats(f);
  const flags = f.countries.slice(0, 20);
  const [img, ...flagImgs] = await Promise.all([photo ? loadImg(photo.src) : null, ...flags.map((c) => loadImg(`/assets/flags/${c.code.toLowerCase()}.svg`))]);

  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  if (img) {
    const s = Math.max(W / img.width, H / img.height);
    g.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    const sky = g.createLinearGradient(0, 0, W, H);
    sky.addColorStop(0, "#1b2530");
    sky.addColorStop(1, bg);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
  }
  const shade = g.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, "rgba(7,11,14,.86)");
  shade.addColorStop(0.2, "rgba(7,11,14,.5)");
  shade.addColorStop(0.36, "rgba(7,11,14,.12)");
  shade.addColorStop(0.5, "rgba(7,11,14,.3)");
  shade.addColorStop(0.7, "rgba(7,11,14,.9)");
  shade.addColorStop(1, "rgba(7,11,14,.97)");
  g.fillStyle = shade;
  g.fillRect(0, 0, W, H);

  const M = 84;
  const tall = H > 1500;
  const spaced = (t, x, y, sp) => {
    if ("letterSpacing" in g) g.letterSpacing = sp;
    g.fillText(t, x, y);
    if ("letterSpacing" in g) g.letterSpacing = "0px";
  };
  const fit = (t, max) => {
    if (g.measureText(t).width <= max) return t;
    while (t.length > 1 && g.measureText(t + "…").width > max) t = t.slice(0, -1);
    return t.trimEnd() + "…";
  };
  g.textBaseline = "alphabetic";
  let y = tall ? 210 : 130;
  g.fillStyle = gold;
  g.font = `700 34px ${sans}`;
  spaced("ROK V KOSTCE", M, y, "7px");
  g.fillStyle = text;
  g.font = `600 ${tall ? 300 : 230}px ${serif}`;
  g.shadowColor = "rgba(0,0,0,.45)";
  g.shadowBlur = 28;
  g.fillText(String(f.y), M - 10, y + (tall ? 270 : 210));
  g.shadowBlur = 0;

  // Spodní blok: čísla ve dvou sloupcích (číslo, pod ním popisek), vlajky, podpis.
  const size = tall ? 128 : 92;
  const rowH = tall ? 226 : 158;
  const foot = H - (tall ? 150 : 84);
  const perRow = flags.length > 10 ? Math.ceil(flags.length / 2) : flags.length;
  const gap = 14;
  const fw = flags.length ? Math.min(80, (W - 2 * M - gap * (perRow - 1)) / perRow) : 0;
  const fh = fw * 0.75;
  const flagRows = flags.length ? Math.ceil(flags.length / perRow) : 0;
  const flagsH = flagRows ? flagRows * fh + (flagRows - 1) * gap + 44 : 0;
  const colW = (W - 2 * M) / 2;
  y = foot - 46 - flagsH - Math.ceil(stats.length / 2) * rowH;
  stats.forEach(([n, label, unit], i) => {
    const x = M + (i % 2) * colW;
    const top = y + Math.floor(i / 2) * rowH;
    g.fillStyle = text;
    g.font = `600 ${size}px ${serif}`;
    g.fillText(num(n), x, top + size * 0.82);
    if (unit) {
      const w = g.measureText(num(n)).width;
      g.font = `600 ${size * 0.36}px ${sans}`;
      g.fillText(unit, x + w + 12, top + size * 0.82);
    }
    g.fillStyle = unit ? gold : "rgba(237,232,222,.82)";
    g.font = `600 ${tall ? 38 : 30}px ${sans}`;
    const full = unit ? `nejvýš: ${label}` : label;
    g.fillText(fit(g.measureText(full).width <= colW - 24 ? full : label, colW - 24), x, top + size * 0.82 + (tall ? 56 : 44));
  });
  flagImgs.forEach((im, i) => {
    const x = M + (i % perRow) * (fw + gap);
    const fy = foot - 46 - flagsH + 44 + Math.floor(i / perRow) * (fh + gap) - 22;
    g.save();
    g.beginPath();
    g.roundRect ? g.roundRect(x, fy, fw, fh, 8) : g.rect(x, fy, fw, fh);
    g.clip();
    g.fillStyle = "#27303a";
    g.fillRect(x, fy, fw, fh);
    if (im) g.drawImage(im, x, fy, fw, fh);
    g.restore();
  });
  if (f.countries.length > flags.length) {
    g.fillStyle = "rgba(237,232,222,.7)";
    g.font = `600 30px ${sans}`;
    g.fillText(`+${f.countries.length - flags.length}`, M, foot - 8);
  }
  g.fillStyle = "rgba(237,232,222,.6)";
  g.font = `600 28px ${sans}`;
  spaced(location.host.toUpperCase(), M, foot + 24, "4px");
}

export async function render(ctx) {
  const { db, main } = ctx;
  const years = [...new Set([...db.trips.map((t) => t.year), ...db.ascents.map((a) => a.year)].filter(Boolean))].sort((a, b) => b - a);
  const asked = +qs().get("r");
  const now = new Date().getFullYear();
  const st = { y: years.includes(asked) ? asked : years.includes(now) ? now : years[0], format: "story", photo: 0 };
  ctx.title = `Rok ${st.y} v kostce`;

  main.innerHTML = `<div class="wrap page">
    <div class="phead"><div class="eyebrow">${icon("calendar")}Rok v kostce</div><h1 id="y-title"></h1><p class="lead" id="y-lead"></p></div>
    <div class="chips" id="y-years" role="group" aria-label="Rok">${years.map((y) => `<button type="button" class="chip" data-y="${y}">${y}</button>`).join("")}</div>
    <div class="yearbox">
      <div class="yearcard">
        <canvas id="y-canvas" aria-label="Obrázek ke sdílení"></canvas>
        <div class="seg" id="y-format" role="group" aria-label="Formát">${Object.entries(FORMATS).map(([k, f]) => `<button type="button" data-f="${k}">${f[2]}</button>`).join("")}</div>
        <div class="btns"><button type="button" class="btn pri" id="y-share" hidden>${icon("share")}Sdílet</button><button type="button" class="btn" id="y-save">${icon("download")}Stáhnout obrázek</button></div>
      </div>
      <div class="yearside">
        <div class="kpis" id="y-kpis"></div>
        <div id="y-photos"></div>
      </div>
    </div>
    <div id="y-lists"></div>
  </div>`;
  const $ = (s) => main.querySelector(s);
  const canvas = $("#y-canvas");
  let f;
  let run = 0;

  const paint = async () => {
    const mine = ++run;
    const off = document.createElement("canvas");
    await drawCard(off, f, f.photos[st.photo], st.format);
    if (mine !== run) return;
    canvas.width = off.width;
    canvas.height = off.height;
    canvas.getContext("2d").drawImage(off, 0, 0);
    canvas.dataset.ready = `${st.y}-${st.format}-${st.photo}`;
  };
  const show = () => {
    f = yearFacts(db, st.y);
    st.photo = 0;
    setQS({ r: st.y });
    document.title = document.title.replace(/Rok \d+ v kostce/, `Rok ${st.y} v kostce`);
    $("#y-title").textContent = st.y;
    const bits = [pl(f.trips.length, "cesta", "cesty", "cest"), pl(f.countries.length, "země", "země", "zemí"), f.peaks ? pl(f.peaks, "vrchol", "vrcholy", "vrcholů") : ""].filter(Boolean);
    $("#y-lead").textContent = `${bits.join(", ")}.${f.highest ? ` Nejvýš ${f.highest.peak?.name || f.highest.name}, ${num(f.highest.alt)} m.` : ""}`;
    main.querySelectorAll("[data-y]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.y === st.y)));
    $("#y-kpis").innerHTML = [
      kpi({ v: num(f.trips.length), l: plural(f.trips.length, "cesta", "cesty", "cest"), href: `/cesty/?rok=${st.y}`, ic: "route" }),
      kpi({ v: num(f.countries.length), l: plural(f.countries.length, "země", "země", "zemí"), s: f.countries.slice(0, 8).map((c) => flag(c.code, "", c.name)).join(" "), ic: "flag" }),
      f.newCountries.length ? kpi({ v: num(f.newCountries.length), l: "poprvé", s: f.newCountries.map((c) => esc(c.name)).join(", "), ic: "sparkle" }) : "",
      f.peaks ? kpi({ v: num(f.peaks), l: plural(f.peaks, "vrchol", "vrcholy", "vrcholů"), s: f.ferratas ? pl(f.ferratas, "ferrata", "ferraty", "ferrat") : "", href: `/hory/vystupy/?rok=${st.y}`, ic: "mountain" }) : "",
      f.highest ? kpi({ v: num(f.highest.alt), unit: "m", l: "nejvýš", s: esc(f.highest.peak?.name || f.highest.name), href: `/hory/vystupy/?id=${f.highest.id}`, ic: "trophy" }) : "",
      f.crowns ? kpi({ v: num(f.crowns), l: plural(f.crowns, "nejvyšší bod státu", "nejvyšší body států", "nejvyšších bodů států"), ic: "flag" }) : "",
      f.castles ? kpi({ v: num(f.castles), l: plural(f.castles, "hrad nebo zámek", "hrady a zámky", "hradů a zámků"), ic: "castle" }) : "",
      f.days ? kpi({ v: num(f.days), l: plural(f.days, "den na cestách", "dny na cestách", "dní na cestách"), s: f.daysKnown < f.trips.length ? `přesné datum má ${f.daysKnown} z ${f.trips.length} cest` : "", ic: "calendar" }) : "",
    ].join("");
    $("#y-photos").innerHTML = f.photos.length
      ? `<h4>Fotka na obrázek</h4><div class="yearshots">${f.photos.slice(0, 18).map((p, i) => `<button type="button" data-p="${i}" aria-pressed="${i === 0}" aria-label="Použít fotku ${i + 1}"><img src="${esc(p.thumb || p.src)}" alt="" loading="lazy"></button>`).join("")}</div>`
      : `<p class="faint">K roku ${st.y} v atlasu zatím nejsou fotky, obrázek bude bez pozadí.</p>`;
    $("#y-lists").innerHTML = `
      ${f.trips.length ? `<section class="sec">${secHead("Cesty roku", { more: { href: `/cesty/?rok=${st.y}`, label: "Ve výpisu cest" } })}<div class="grid gauto">${f.trips.map((t) => tripCard(db, t)).join("")}</div></section>` : ""}
      ${f.ascents.length ? `<section class="sec">${secHead("Výstupy roku", { more: { href: `/hory/vystupy/?rok=${st.y}`, label: "Ve výpisu výstupů" } })}<div class="rows">${f.ascents.map((a) => ascentRow(db, a)).join("")}</div></section>` : ""}
      ${!f.trips.length && !f.ascents.length ? empty("K tomuhle roku v atlasu nic není.") : ""}`;
    paint();
  };

  main.addEventListener("click", (e) => {
    const y = e.target.closest("[data-y]");
    const fm = e.target.closest("[data-f]");
    const p = e.target.closest("[data-p]");
    if (y) {
      st.y = +y.dataset.y;
      show();
    } else if (fm) {
      st.format = fm.dataset.f;
      main.querySelectorAll("[data-f]").forEach((b) => b.setAttribute("aria-pressed", String(b === fm)));
      paint();
    } else if (p) {
      st.photo = +p.dataset.p;
      main.querySelectorAll("[data-p]").forEach((b) => b.setAttribute("aria-pressed", String(b === p)));
      paint();
    }
  });
  const file = () => new Promise((res) => canvas.toBlob((b) => res(new File([b], `rok-${st.y}-v-kostce.png`, { type: "image/png" })), "image/png"));
  $("#y-save").onclick = async () => {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(await file()), download: `rok-${st.y}-v-kostce.png` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const probe = new File([""], "x.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [probe] })) {
    $("#y-share").hidden = false;
    $("#y-share").onclick = async () => {
      try {
        await navigator.share({ files: [await file()], title: `Rok ${st.y} v kostce` });
      } catch {
        /* zrušeno uživatelem */
      }
    };
  }
  main.querySelector(`[data-f="${st.format}"]`).setAttribute("aria-pressed", "true");
  show();
}

import { esc, $, num } from "./util.js";
import { icon, BRAND_SVG } from "./icons.js";
import { NAV, SITE } from "./routes.js";

// Jedna navigace pro celý web: nahoře to hlavní, zbytek pod „Více“. Hory jsou běžná položka a mají vlastní řádek jen uvnitř.
const MAIN = [
  { id: "home", href: "/", label: "Přehled", icon: "home" },
  { id: "map", href: "/mapa/", label: "Mapa", icon: "map" },
  { id: "trips", href: "/cesty/", label: "Cesty", icon: "route" },
  { id: "hory", href: "/hory/", label: "Hory", icon: "mountain" },
  { id: "places", href: "/mista/", label: "Místa", icon: "pin", wide: true },
  { id: "countries", href: "/zeme/", label: "Země", icon: "flag", wide: true },
];
const HORY = [
  { id: "horyHome", href: "/hory/", label: "Přehled", icon: "home" },
  { id: "ascents", href: "/hory/vystupy/", label: "Výstupy", icon: "list" },
  { id: "mapHory", href: "/mapa/?pohled=hory", label: "Mapa hor", icon: "map" },
  { id: "horyStats", href: "/hory/statistiky/", label: "Statistiky", icon: "trophy" },
  { id: "bucket", href: "/hory/bucketlist/", label: "Bucket list", icon: "sparkle" },
];
const MAIN_OF = { trip: "trips", country: "countries", castles: "places" };

export function renderShell(route, section) {
  document.documentElement.dataset.section = section;
  const isMap = route.page === "map";
  const cur = section === "hory" && !isMap ? "hory" : isMap ? "map" : MAIN_OF[route.page] || route.nav;
  const on = (id) => (id === cur ? ' aria-current="page"' : "");
  $("#hdr").innerHTML = `<div class="wrap">
    <a class="brand" href="/"><span class="brand-mark">${BRAND_SVG}</span><span>${SITE.atlas}</span></a>
    <nav class="hmain" aria-label="Hlavní navigace">${MAIN.map((i) => `<a href="${i.href}"${i.wide ? ' class="wide"' : ""}${on(i.id)}>${esc(i.label)}</a>`).join("")}<button type="button" data-mega aria-expanded="false" aria-controls="mega">Více${icon("chevron", "chev")}</button></nav>
    <span class="hspace"></span>
    <span class="offline-pill" title="Jsi offline — data jsou uložená v zařízení">${icon("wifiOff")}offline</span>
    <button class="hsearch" type="button" data-search>${icon("search")}<span>Hledat…</span><span class="kbd">Ctrl K</span></button>
    <button class="iconbtn h-find" type="button" data-search aria-label="Hledat">${icon("search")}</button>
    <button class="iconbtn h-install" type="button" data-install hidden title="Nainstalovat jako aplikaci">${icon("download")}</button>
  </div>`;

  const sub = isMap ? "mapHory" : route.nav === "region" ? `region:${route.params?.id}` : route.nav;
  const regions = NAV.hory.filter((i) => i.id.startsWith("region:"));
  const link = (i) => `<a href="${i.href}"${i.id === sub ? ' aria-current="page"' : ""}>${icon(i.icon)}${esc(i.label)}</a>`;
  $("#subnav").innerHTML = section === "hory" ? `<div class="wrap">${HORY.map(link).join("")}${regions.length ? `<span class="sn-sep"></span>${regions.map(link).join("")}` : ""}</div>` : "";

  const tabs = [
    { href: "/", label: "Přehled", ic: "home", on: cur === "home" },
    { href: "/mapa/", label: "Mapa", ic: "map", on: isMap },
    { href: "/cesty/", label: "Cesty", ic: "route", on: cur === "trips" },
    { href: "/hory/", label: "Hory", ic: "mountain", on: cur === "hory" },
  ];
  $("#tabbar").innerHTML = `${tabs.map((t) => `<a href="${t.href}"${t.on ? ' aria-current="page"' : ""}>${icon(t.ic)}${t.label}</a>`).join("")}
    <button type="button" data-mega aria-expanded="false">${icon("menu")}Více</button>`;

  $("#ftr").innerHTML = `<div class="wrap">
    <div><a class="brand" href="/"><span class="brand-mark">${BRAND_SVG}</span><span>${SITE.name}</span></a><p style="margin-top:12px;max-width:42ch">Osobní databáze cest a hor. Funguje i offline jako aplikace v mobilu.</p></div>
    <div><h5>Atlas cest</h5>${MAIN.filter((i) => i.id !== "hory").map((i) => `<a href="${i.href}">${esc(i.label)}</a>`).join("")}<a href="/hrady/">Hrady a zámky</a><a href="/lide/">Lidé</a><a href="/statistiky/">Statistiky</a></div>
    <div><h5>Moje hory</h5>${HORY.map((i) => `<a href="${i.href}">${esc(i.label === "Přehled" ? "Přehled hor" : i.label)}</a>`).join("")}</div>
    <div><h5>Data</h5><a href="/inventar/">Inventář dat</a><a href="https://michaldokoupil.cz/" rel="noopener">Blog michaldokoupil.cz ↗</a><a href="#" data-install-link>Nainstalovat aplikaci</a><span id="ftr-meta" class="faint" style="display:block;margin-top:8px"></span></div>
    <div class="fine"><span>© ${new Date().getFullYear()} Michal Dokoupil</span><span>Mapa © <a style="display:inline" href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a>, dlaždice <a style="display:inline" href="https://openfreemap.org" rel="noopener">OpenFreeMap</a>, vlajky flag-icons</span></div>
  </div>`;
  bindMega();
}

export function hydrateShell(db) {
  const link = (href, ic, title, n, cls = "") => `<a class="mlink${cls}" href="${href}"><span class="mi">${icon(ic)}</span><b>${esc(title)}</b>${n != null ? `<span class="n">${num(n)}</span>` : ""}</a>`;
  const mega = document.getElementById("mega") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "mega", className: "mega" }));
  mega.setAttribute("role", "dialog");
  mega.setAttribute("aria-label", "Více");
  mega.innerHTML = `<div class="wrap mega-in">
    <button class="iconbtn m-close" type="button" data-mega-close aria-label="Zavřít menu">${icon("x")}</button>
    <div class="mcol atlas"><h4><span class="dot"></span>Atlas</h4><div class="mgrid">
      ${link("/mista/", "pin", "Místa", db.listedPlaces.length, " narrow")}
      ${link("/zeme/", "flag", "Země", db.visitedCountries.length, " narrow")}
      ${link("/hrady/", "castle", "Hrady a zámky", db.castles.length)}
      ${link("/cesko/", "flag", "Česko")}
      ${link("/lide/", "users", "Lidé", db.people.length)}
      ${link("/rok/", "calendar", "Rok v kostce")}
      ${link("/clanky/", "book", "Články", db.blog.length)}
      ${link("/statistiky/", "chart", "Statistiky")}
      ${link("/pocasi/", "weather", "Počasí")}
    </div></div>
    <div class="mcol hory"><h4><span class="dot"></span>Hory</h4><div class="mgrid">
      ${link("/hory/vystupy/", "list", "Výstupy", db.ascents.length)}
      ${link("/hory/statistiky/", "trophy", "Statistiky a rekordy")}
      ${link("/hory/bucketlist/", "sparkle", "Bucket list", db.bucket.length)}
      ${db.regions.map((r) => link(`/hory/${r.id}/`, "peak", r.title)).join("")}
    </div></div>
    <div class="mcol"><h4>Ostatní</h4><div class="mgrid">
      ${link("/hory/pridat/", "plus", "Přidat výstup")}
      ${link("/inventar/", "inventory", "Inventář dat")}
    </div></div>
  </div>`;
  const m = document.getElementById("ftr-meta");
  if (m && db.meta) m.textContent = `Databáze v${db.meta.version} · ${num(db.ascents.length)} výstupů · ${num(db.trips.length)} cest`;
}

let megaBound = false;
function bindMega() {
  if (megaBound) return;
  megaBound = true;
  const bd = document.body.appendChild(Object.assign(document.createElement("div"), { className: "mega-backdrop" }));
  const setOpen = (open) => {
    const mega = document.getElementById("mega");
    if (!mega) return;
    mega.classList.toggle("open", open);
    bd.classList.toggle("open", open);
    document.querySelectorAll("[data-mega]").forEach((b) => b.setAttribute("aria-expanded", String(open)));
    if (open) mega.querySelector("a,button")?.focus({ preventScroll: true });
  };
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-mega]");
    if (t) {
      e.preventDefault();
      setOpen(!document.getElementById("mega")?.classList.contains("open"));
      return;
    }
    if (e.target.closest("[data-mega-close]") || e.target === bd) setOpen(false);
    if (e.target.closest("#mega a")) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });
}

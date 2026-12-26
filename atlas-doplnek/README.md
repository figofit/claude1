# Doplněk pro atlas.michaldokoupil.cz

Co přidává do živého Atlasu cest:

- **Jedna navigace.** Místo přepínače Atlas/Hory, podmenu a „Procházet“ je nahoře šest položek
  (Přehled, Mapa, Cesty, Hory, Místa, Země) a zbytek pod „Více“. Hory mají vlastní řádek jen uvnitř.
  „Na kole“ zůstává jako filtr v Cestách.
- **Úvodka.** Dvě tlačítka místo čtyř, „Dnes před lety“, Koruna zemí, kratší stránka na mobilu.
- **Mobil.** Filtry se schovají pod jedno tlačítko, menu je dole jako panel.
- **Koruna zemí** ve Statistikách hor: nejvyšší body navštívených zemí a co zbývá (ověřeno na Wikidatech).
- **Rok v kostce** (`/rok/`): souhrn každého roku od 2017 a obrázek ke sdílení (příběh 9:16 nebo
  příspěvek 4:5) s vlastní fotkou na pozadí. Počítá jen z toho, co v atlasu je.
- **Články** (`/clanky/`): 29 článků z blogu s náhledy a seznam výstupů, které článek ještě nemají.
- **Videa** k výstupům a městům (YouTube kanál Michal Dokoupil | ITFIT a videa z blogu).
- **Dominanty** měst a fotky míst z Wikimedia Commons, vždy s autorem a licencí.

## Použití

V počítači, kde je zdroj atlasu (složka, ve které vedle sebe leží `data/` a `assets/`):

```
node pouzit.mjs CESTA_K_ATLASU --zkouska   # jen ukáže, co by se změnilo
node pouzit.mjs CESTA_K_ATLASU             # provede změny
```

Potřebuje Node 18 nebo novější a internet: 250 fotek dominant si stáhne z Wikimedia
Commons do `assets/photos/dominanty/` (několik minut). Do dat přidá jen ty, které se
opravdu stáhly. Když nějaká selže, spusť skript znovu a doplní se jen chybějící.

Pak atlas sestav a nasaď jako obvykle (`node tools/build.mjs`).

Data skript jen doplňuje, tvoje fotky, popisky ani texty nemění. Jediná oprava: rok první
návštěvy u Česka (2018 → 2017) a Slovinska (2020 → 2018), podle tvých nejstarších cest. Kód upraví jen tehdy,
když odpovídá živé verzi: kdyby se zdroj lišil, skončí chybou a nezapíše nic.
Opakované spuštění už nic nezmění.

Soubory `assets/app/shell.js` a `assets/app/pages/home.js` se vymění celé, nové jsou
`assets/app/pages/articles.js` a `assets/app/pages/year.js`. Stránky `/clanky/` a `/rok/` jsou
přidané do `assets/app/routes.js`; kdyby je sestavení nevytvořilo, otevřou se přes stránku 404,
která appku načte taky.

Doplněk jde spustit i na atlas, kde už je některá starší verze doplňku: přidá jen to, co chybí.

Z úvodky zmizely seznamy „Naposledy doplněná místa“ a „Naposledy doplněné vrcholy“.

## Jak přidat další video, dominantu nebo článek

Video: do záznamu v `data/ascents.json` nebo `data/places.json` přidej

```json
"videos": [{ "yt": "ID_VIDEA", "title": "Název", "tall": true }]
```

`tall` je pro videa na výšku (Shorts). Místo `yt` může být `mp4` s adresou souboru.

Dominanta: do místa v `data/places.json` přidej `landmarks` ve stejném tvaru,
jaký je v `obsah/dominanty.json`.

Článek: přidej ho do `data/blog.json` (`slug`, `title`, `url`, `published`, `excerpt`) a jeho
adresu dej do `blogUrl` u cesty nebo do `sourceUrl` u výstupu. Stránka Články si je spáruje sama.

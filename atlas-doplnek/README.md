# Doplněk pro atlas.michaldokoupil.cz

Přidává do živého Atlasu cest:

- **videa** k výstupům a městům (YouTube kanál Michal Dokoupil | ITFIT a videa z blogu)
- **dominanty** měst a fotky míst z Wikimedia Commons, vždy s autorem a licencí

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

Skript jen přidává. Tvoje fotky, popisky ani texty nemění a opakované spuštění
už nic nezmění. Kdyby se zdroj od živé verze lišil, skončí chybou a nezapíše nic.

## Jak přidat další video nebo dominantu

Video: do záznamu v `data/ascents.json` nebo `data/places.json` přidej

```json
"videos": [{ "yt": "ID_VIDEA", "title": "Název", "tall": true }]
```

`tall` je pro videa na výšku (Shorts). Místo `yt` může být `mp4` s adresou souboru.

Dominanta: do místa v `data/places.json` přidej `landmarks` ve stejném tvaru,
jaký je v `obsah/dominanty.json`.

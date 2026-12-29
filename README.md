# Králičí farma

Prohlížečová hra o péči, krmení a křížení králíků. Celé rozhraní je česky. Postup se ukládá do `localStorage`.

Hratelná adresa po nasazení: [https://slapeto23.github.io/kralici-farma/](https://slapeto23.github.io/kralici-farma/)

## Co umí první verze

- Farma s králíkárnami, start se dvěma králíky a Mrkvičkami
- Péče: hlad, voda, čistota, štěstí, zdraví; krmení, napojení, čištění, mazlení, veterinář
- Věková stádia mládě, junior, dospělý, senior
- 12 plemen ve třech stupních vzácnosti
- Genetika lokusů A, B, C, D, E, En a trpasličí gen dw, skrytí nosiči, mutace, příbuznost
- Obchod, výkup NPC, sbírka, denní úkoly, úrovně
- PWA: instalace, offline cache, portrétní mobilní ovládání

Čas je v MVP zrychlený, aby šlo vrh vidět v jednom sezení.

## Vývoj

```bash
npm install
npm run icons
npm test
npm run dev
```

Produkční sestavení: `npm run build`. Náhled: `npm run preview`.

## GitHub Pages

Workflow `.github/workflows/deploy-pages.yml` sestaví hru a nasadí ji přes `actions/deploy-pages` při pushi do `main`.

Pokud web po merge neběží, v repozitáři otevři **Settings → Pages** a u **Source** zvol **GitHub Actions**. Workflow tohle oprávnění samo nezapne.

Základní cesta Vite je `/kralici-farma/`.

## Google Play

Postup zabalení je v [PLAY_STORE.md](PLAY_STORE.md).

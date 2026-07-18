# desens.dev

Statische Freelancer-Website von Nicklas Desens. Die Produktionsseite läuft unter
[www.desens.dev](https://www.desens.dev/) und wird über Vercel aus dem
GitHub-Repository `cyyprezz/desensdev` veröffentlicht.

Die Seiten werden mit [Eleventy](https://www.11ty.dev/) aus gemeinsamen Layouts und
Partials gebaut. Dadurch liegen Navigation, Footer, Styles und Browserlogik nur noch
an einer Stelle, während das Deployment weiterhin ausschließlich statisches HTML
ausliefert.

## Lokal entwickeln

Voraussetzungen: Node.js 22 oder neuer und npm.

```powershell
npm install
npm run dev
```

Eleventy startet anschließend den lokalen Entwicklungsserver mit Live-Reload.

## Produktions-Build

```powershell
npm run build
```

Die fertige Website wird in `_site/` erzeugt. Vercel verwendet denselben Build-Befehl
und veröffentlicht diesen Ordner.

## Qualität prüfen

```powershell
npx playwright install chromium
npm test
```

Der vollständige Check erstellt zuerst einen frischen Build, validiert sämtliche
HTML-Seiten und testet Desktop- sowie Mobilansicht mit Playwright. Geprüft werden
unter anderem interne Ziele, lokale Assets, Browserfehler, mobile Navigation,
horizontales Überlaufen, sichere externe Links, das aktuelle Open-Source-Projekt und
der Anfragebereich.

Einzelne Befehle:

```powershell
npm run test:html
npm run test:e2e
npm run test:e2e:headed
```

## Struktur

- `src/_includes/`: gemeinsames Layout, Header und Footer
- `src/assets/`: gemeinsames CSS und JavaScript
- `src/*.njk`: Inhalte und Metadaten der einzelnen Seiten
- `tests/`: Playwright-Smoke-, Layout- und Inhaltschecks
- `scripts/serve.mjs`: lokaler Server für den gebauten `_site`-Ordner
- `vercel.json`: Build-Ziel, permanenter `www`-Redirect und Sicherheitsheader

## Deployment

Vercel veröffentlicht den Stand des verbundenen Git-Branches. Vor einem Push sollte
`npm test` erfolgreich durchlaufen. Commits, Pushes und Produktions-Releases werden
nicht durch die lokalen Build- oder Testskripte ausgelöst.

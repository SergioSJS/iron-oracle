# Iron Oracle

Oracles for **Ironsworn**, **Ironsworn: Delve** and **Ironsworn: Starforged**, ready to roll at the table in English and Brazilian Portuguese. It runs in the browser, can be installed, and keeps working offline after the first visit.

[Open the app](https://sergiosjs.github.io/iron-oracle/) | [Leia em português](README.pt.md)

## What it does

- Asks the oracle and rolls every table from the three books.
- Rolls ready-made sets (planet, faction, character, settlement) where each result decides the next table.
- Follows links between tables inside the result itself.
- Searches by table name or by result, ignoring accents.
- Runs a Delve site exploration with a progress track. Accepts [extra themes and domains](src/data/README.en.md).
- Keeps results, favorites and preferences on the device.

## Development

Requires Node.js 22.

```bash
npm install
npm run dev      # http://localhost:5173/iron-oracle/
npm test         # roll engine and translations
npm run lint
npm run build
```

Every push to `main` deploys to GitHub Pages (`.github/workflows/deploy.yml`).

## Code

| Folder | Contents |
| --- | --- |
| `src/engine/` | Rules without interface: table index, rolling, sets, search, Delve |
| `src/moves/` | Moves: a separate module, loaded only when opened |
| `src/i18n/` | Interface strings and oracle translations |
| `src/state/` | State saved in the browser, and navigation |
| `src/components/` | Interface |
| `src/data/` | Extra Delve themes and domains |

A result stores only ids and numbers. Text is built when shown, so switching language also translates the history.

To add a set, add an item to `src/engine/recipes.ts` and its name to `src/i18n/strings.ts`. For translations, see [TRANSLATION_STATUS.md](TRANSLATION_STATUS.md).

## Credits and license

- Ironsworn, Delve and Starforged are by [Shawn Tomkin](https://www.ironswornrpg.com/).
- Data comes from [Datasworn](https://github.com/rsek/datasworn/), by rsek and contributors.
- The Portuguese text for Ironsworn and Starforged comes from the TriEditora edition, under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The Delve translation is our own.

A fan project, not affiliated with the author or the publisher.

3D dice use [dice-box](https://github.com/3d-dice/dice-box) (MIT). Its engine and the files in `public/dice/` load after the page and are cached.

# Start page

A simple browser start page: quick links, a clock, a search box, a calendar with day length, and weather. Plain HTML, CSS and JavaScript, with no dependencies and no build step.

## Running locally

You need Node.js 22 or later. In the project folder:

```
npm start
```

Then open <http://localhost:8000>. To use another port: `npm start -- 8080`. Settings made in the panel are tied to the address, including the port. Opening `index.html` straight from disk will not work, because browsers block JavaScript modules in that case.

Tests:

```
npm test
```

## Configuration

Settings have two layers:

1. `config.json`: defaults for all devices.
2. The settings panel (⚙): changes saved only in the current browser.

The page's interface is in Polish, so button names below are given in Polish with a translation.

A section changed in the panel, such as `links`, replaces the whole matching section from `config.json`. Later changes to that section in the file only become visible after you use „Przywróć domyślne” (Restore defaults), which removes all settings from the browser.

> **Privacy:** a GitHub Pages site is usually public, and anyone can read `config.json`. Add work and private links in the settings panel. Never enter passwords or tokens anywhere.

### `config.json` fields

| Field | Description |
|---|---|
| `general.title` | Browser tab title |
| `general.locale` | Date language and format, e.g. `pl-PL` |
| `general.theme` | `auto`, `light` or `dark` |
| `general.accentColor` | Accent color in `#rrggbb` format |
| `location.name` | Place name shown in the day details |
| `location.latitude`, `location.longitude` | Coordinates used to calculate day length |
| `location.timeZone` | Time zone for sunrise and sunset times, e.g. `Europe/Warsaw` |
| `clock.enabled`, `clock.showSeconds` | Clock and seconds: `true` or `false` |
| `search.enabled` | Search box: `true` or `false` |
| `search.openInNewTab` | Open results in a new tab: `true` or `false` |
| `search.url` | Search address containing `{query}` |
| `calendar.enabled` | Calendar: `true` or `false` |
| `calendar.monthsAhead` | Number of months after the current one, from 0 to 11 |
| `calendar.weekStartsOn` | First day of the week: 0 is Sunday, 1 is Monday |
| `calendar.showDayLength` | Day length below the dates: `true` or `false` |
| `calendar.showWeekNumbers` | Week numbers (ISO 8601): `true` or `false` |
| `calendar.showHolidays` | Polish public holidays: `true` or `false` |
| `weather.enabled` | Weather: `true` or `false` |
| `weather.forecastDays` | Number of forecast days, from 1 to 7 |
| `links.openInNewTab` | Open links in a new tab |
| `links.items` | List of links in display order, see the example below |

```json
"items": [
  { "name": "GitHub", "url": "https://github.com", "icon": "🐙" },
  { "name": "Example", "url": "https://example.com" }
]
```

Only `http` and `https` addresses are allowed. The icon is optional: it can be an emoji or a path to a file in the repository, e.g. `images/github.svg`. Without one, the first letter of the name is shown.

A section containing an error is skipped entirely, and the page shows which field to fix.

### Moving to another device

In the panel, choose „Eksportuj” (Export), then on the other device „Importuj” (Import) and „Zapisz” (Save). Keep the export as a backup, because clearing browser data deletes the settings. Settings from `localhost` and from the published page are separate.

The export file uses the `config.json` format, but it contains all links, including private ones.

## Weather

The forecast comes from [Open-Meteo](https://open-meteo.com/). The browser sends it the coordinates from the settings, at most once every 30 minutes. When the widget is disabled, it sends nothing.

## Publishing on GitHub Pages

1. Create a repository on GitHub and push the `main` branch to it.
2. Open **Settings → Pages**.
3. Under **Source**, choose **Deploy from a branch**, then the `main` branch and the `/ (root)` folder.
4. After a moment the page will be available at `https://<user>.github.io/<repository>/`.

On GitHub's free plan, Pages requires a public repository.

## Setting it as your start page

In your browser settings, find the section about startup and the home page, then paste the page address:

- **Chrome:** "On startup" → open a specific page; the home button address is under "Appearance".
- **Edge:** "Start, home, and new tabs".
- **Firefox:** "Home" → custom URL.

Names may differ between versions. Using your own page for new tabs requires an extension.

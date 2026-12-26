import { renderCalendar } from './calendar.js';
import { renderClock } from './clock.js';
import { loadConfig } from './config.js';
import { renderLinks } from './links.js';
import { renderSearch } from './search.js';
import { setupSettings } from './settings.js';
import { renderWeather } from './weather.js';

function applyGeneral({ title, locale, theme, accentColor }) {
  const root = document.documentElement;
  document.title = title;
  root.lang = locale;
  root.dataset.theme = theme;
  root.style.setProperty('--accent', accentColor);
}

function showProblems(problems) {
  const box = document.getElementById('problems');
  const list = box.querySelector('ul');
  list.replaceChildren(...problems.map((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  box.hidden = problems.length === 0;
}

const { config, base, problems } = await loadConfig();
applyGeneral(config.general);
showProblems(problems);
setupSettings(
  document.getElementById('open-settings'),
  document.getElementById('settings'),
  { config, base },
);
for (const name of ['clock', 'search', 'calendar', 'weather']) {
  document.getElementById(name).hidden = !config[name].enabled;
}

renderLinks(document.getElementById('links'), config.links);
if (config.clock.enabled) {
  renderClock(document.getElementById('clock'), config.clock, config.general.locale);
}
if (config.search.enabled) {
  renderSearch(document.getElementById('search'), config.search);
}
if (config.calendar.enabled) {
  renderCalendar(
    document.getElementById('calendar'),
    config.calendar,
    config.location,
    config.general.locale,
  );
}
if (config.weather.enabled) {
  renderWeather(
    document.getElementById('weather'),
    config.weather,
    config.location,
    config.general.locale,
  );
}

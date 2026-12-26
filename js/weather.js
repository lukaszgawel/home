const CACHE_KEY = 'homepage.weather';
const REFRESH = 30 * 60_000;

// Kody pogody WMO używane przez Open-Meteo: [najwyższy kod w zakresie, ikona, opis].
const CODES = [
  [0, '☀️', 'bezchmurnie'],
  [1, '🌤️', 'przeważnie pogodnie'],
  [2, '⛅', 'częściowe zachmurzenie'],
  [3, '☁️', 'pochmurno'],
  [48, '🌫️', 'mgła'],
  [55, '🌦️', 'mżawka'],
  [57, '🌧️', 'marznąca mżawka'],
  [65, '🌧️', 'deszcz'],
  [67, '🌧️', 'marznący deszcz'],
  [77, '🌨️', 'śnieg'],
  [82, '🌦️', 'przelotny deszcz'],
  [86, '🌨️', 'przelotny śnieg'],
  [99, '⛈️', 'burza'],
];

export function describeWeather(code, isDay = true) {
  const [, icon, text] = CODES.find(([max]) => code <= max) ?? [0, '❔', 'brak opisu'];
  return { icon: !isDay && code <= 1 ? '🌙' : icon, text };
}

export function forecastUrl({ latitude, longitude, timeZone }, days) {
  return `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
    latitude,
    longitude,
    timezone: timeZone,
    forecast_days: days,
    current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
  })}`;
}

function readCache(url) {
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY));
    return cache?.url === url ? cache : null;
  } catch {
    return null;
  }
}

function writeCache(cache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Bez pamięci podręcznej pogoda działa dalej, tylko częściej pyta serwer.
  }
}

async function download(url) {
  const response = await fetch(url, {
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  if (!data.current || !data.daily) throw new Error('niepełna odpowiedź');
  return data;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const degrees = (value) => `${Math.round(value) || 0}°`;

export function renderWeather(container, { forecastDays }, location, locale) {
  const url = forecastUrl(location, forecastDays);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  const clock = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });

  function createDay(daily, index) {
    const { icon, text } = describeWeather(daily.weather_code[index]);
    const rain = daily.precipitation_probability_max[index];
    const day = element('li');
    const image = element('span', 'weather-day-icon', icon);
    image.setAttribute('role', 'img');
    image.setAttribute('aria-label', text);
    image.title = text;
    day.append(
      element('span', 'muted', index === 0 ? 'dziś' : weekday.format(new Date(daily.time[index]))),
      image,
      element('span', '', `${degrees(daily.temperature_2m_max[index])} / ${degrees(daily.temperature_2m_min[index])}`),
      element('span', 'muted', rain === null ? '' : `opady ${rain}%`),
    );
    return day;
  }

  const summary = element('button', 'weather-summary');
  summary.type = 'button';
  summary.title = 'Szczegóły pogody';
  const panel = element('div', 'weather-panel');
  const setExpanded = (expanded) => summary.setAttribute('aria-expanded', String(expanded));
  setExpanded(false);
  summary.addEventListener('click', () => {
    setExpanded(summary.getAttribute('aria-expanded') !== 'true');
  });
  document.addEventListener('click', (event) => {
    if (!container.contains(event.target)) setExpanded(false);
  });
  container.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (panel.contains(document.activeElement)) summary.focus();
    setExpanded(false);
  });

  const range = (daily, index) =>
    `${degrees(daily.temperature_2m_max[index])}/${degrees(daily.temperature_2m_min[index])}`;

  /** Skrót dwóch kolejnych dni, a przy prognozie na jeden dzień skrót dzisiejszego. */
  function createNext(daily) {
    const line = element('span', 'weather-next');
    const indexes = daily.time.length > 1 ? [1, 2].filter((i) => i < daily.time.length) : [0];
    line.append(...indexes.map((index) => {
      const name = index === 0 ? 'dziś' : weekday.format(new Date(daily.time[index]));
      const { icon } = describeWeather(daily.weather_code[index]);
      return element('span', '', `${name} ${icon} ${range(daily, index)}`);
    }));
    return line;
  }

  function show({ data, savedAt }) {
    const { current, daily } = data;
    const { icon, text } = describeWeather(current.weather_code, current.is_day === 1);
    summary.replaceChildren(
      element('span', 'weather-now', `${icon} ${degrees(current.temperature_2m)}C, ${text}`),
      createNext(daily),
    );

    const days = element('ul', 'weather-days');
    days.append(...daily.time.map((_, index) => createDay(daily, index)));
    const source = element('p', 'source', `${location.name}, ${clock.format(savedAt)} · `);
    const link = element('a', '', 'Open-Meteo');
    link.href = 'https://open-meteo.com/';
    source.append(link);
    panel.replaceChildren(
      element('p', '', `Odczuwalna ${degrees(current.apparent_temperature)}, wiatr ${Math.round(current.wind_speed_10m)} km/h`),
      days,
      source,
    );
    // Przycisk i panel zostają te same, więc odświeżenie nie zamyka szczegółów.
    if (!container.contains(summary)) container.replaceChildren(summary, panel);
  }

  let timer;
  let loading = false;
  async function update() {
    if (loading) return;
    clearTimeout(timer);
    const cache = readCache(url);
    if (cache) show(cache);
    const age = cache ? Date.now() - cache.savedAt : Infinity;
    if (age >= 0 && age < REFRESH) {
      timer = setTimeout(update, REFRESH - age);
      return;
    }
    loading = true;
    try {
      const fresh = { url, savedAt: Date.now(), data: await download(url) };
      writeCache(fresh);
      show(fresh);
    } catch {
      // Starsza prognoza zostaje na ekranie razem z godziną pobrania.
      if (!container.hasChildNodes()) {
        container.replaceChildren(element('p', 'muted', 'Pogoda jest chwilowo niedostępna.'));
      }
    } finally {
      loading = false;
    }
    timer = setTimeout(update, REFRESH);
  }
  update();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) update();
  });
}

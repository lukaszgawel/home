// Konfiguracja: wartości wbudowane <- config.json <- localStorage.
// Sekcja z wyższej warstwy zastępuje w całości sekcję z niższej.
// Błędna sekcja jest pomijana i zgłaszana, nie blokuje strony.

export const STORAGE_KEY = 'homepage.config';

export const DEFAULTS = {
  general: { title: 'Siemano!', locale: 'pl-PL', theme: 'auto', accentColor: '#3b82f6' },
  location: { name: 'Wrocław', latitude: 51.11, longitude: 17.03, timeZone: 'Europe/Warsaw' },
  clock: { enabled: true, showSeconds: false },
  search: { enabled: true, openInNewTab: true, url: 'https://www.google.com/search?q={query}' },
  calendar: { enabled: true, monthsAhead: 1, weekStartsOn: 1, showDayLength: true, showWeekNumbers: true, showHolidays: true },
  weather: { enabled: true, forecastDays: 3 },
  links: { openInNewTab: true, items: [] },
};

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isBool = (v) => typeof v === 'boolean';
export const isText = (v) => typeof v === 'string' && v.trim() !== '';
const inRange = (min, max) => (v) => Number.isFinite(v) && v >= min && v <= max;
const intInRange = (min, max) => (v) => Number.isInteger(v) && v >= min && v <= max;

export function isHttpUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function doesNotThrow(fn) {
  try {
    fn();
    return true;
  } catch {
    return false;
  }
}

const isLocale = (v) => isText(v) && doesNotThrow(() => new Intl.DateTimeFormat(v));
const isTimeZone = (v) =>
  isText(v) && doesNotThrow(() => new Intl.DateTimeFormat('en', { timeZone: v }));

// Emoji lub ścieżka w repozytorium; adresy zewnętrzne ujawniałyby odwiedziny.
export const isIcon = (v) => typeof v === 'string' && !/^\s*([a-z][a-z0-9+.-]*:|\/\/)/i.test(v);

const isLink = (v) =>
  isObject(v) && isText(v.name) && isHttpUrl(v.url) &&
  (v.icon === undefined || isIcon(v.icon));

const RULES = {
  general: {
    title: isText,
    locale: isLocale,
    theme: (v) => ['auto', 'light', 'dark'].includes(v),
    accentColor: (v) => /^#[0-9a-f]{6}$/i.test(v),
  },
  location: {
    name: isText,
    latitude: inRange(-90, 90),
    longitude: inRange(-180, 180),
    timeZone: isTimeZone,
  },
  clock: { enabled: isBool, showSeconds: isBool },
  search: {
    enabled: isBool,
    openInNewTab: isBool,
    url: (v) => isHttpUrl(v) && v.includes('{query}'),
  },
  calendar: {
    enabled: isBool,
    monthsAhead: intInRange(0, 11),
    weekStartsOn: intInRange(0, 6), // 0 = niedziela, 1 = poniedziałek
    showDayLength: isBool,
    showWeekNumbers: isBool,
    showHolidays: isBool,
  },
  weather: { enabled: isBool, forecastDays: intInRange(1, 7) },
  links: { openInNewTab: isBool, items: (v) => Array.isArray(v) && v.every(isLink) },
};

export const isFieldValid = (section, field, value) => RULES[section][field](value);

/** Zwraca listę błędnych pól sekcji. Brakujące pola są dozwolone. */
export function invalidFields(section, value) {
  if (!isObject(value)) return [section];
  return Object.entries(RULES[section])
    .filter(([field, isValid]) => value[field] !== undefined && !isValid(value[field]))
    .map(([field]) => `${section}.${field}`);
}

/** Wcześniejsze wersje dzieliły linki na grupy; łączy je w jedną listę. */
function flattenGroups(links) {
  if (!Array.isArray(links?.groups) || links.items !== undefined) return links;
  const { groups, ...rest } = links;
  return { ...rest, items: groups.flatMap((group) => group?.items ?? []) };
}

/** Nakłada warstwy na wartości wbudowane. Warstwa: { label, data }. */
export function buildConfig(layers) {
  const config = structuredClone(DEFAULTS);
  const problems = [];
  for (const { label, data } of layers) {
    if (data === undefined) continue;
    if (!isObject(data)) {
      problems.push(`${label}: oczekiwano obiektu JSON`);
      continue;
    }
    for (const section of Object.keys(DEFAULTS)) {
      if (data[section] === undefined) continue;
      const value = section === 'links' ? flattenGroups(data.links) : data[section];
      const invalid = invalidFields(section, value);
      if (invalid.length > 0) {
        problems.push(`${label}: pominięto sekcję „${section}”, błędne: ${invalid.join(', ')}`);
      } else {
        config[section] = { ...structuredClone(DEFAULTS[section]), ...value };
      }
    }
  }
  return { config, problems };
}

async function readFile() {
  const response = await fetch('config.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function readLocal() {
  const text = localStorage.getItem(STORAGE_KEY);
  return text === null ? undefined : JSON.parse(text);
}

/** Zwraca też base: konfigurację bez zmian lokalnych. */
export async function loadConfig() {
  const layers = [];
  const readErrors = [];
  for (const [label, read] of [['config.json', readFile], ['Ustawienia lokalne', readLocal]]) {
    try {
      layers.push({ label, data: await read() });
    } catch (error) {
      readErrors.push(`${label}: nie udało się wczytać (${error.message})`);
    }
  }
  const { config, problems } = buildConfig(layers);
  const base = buildConfig(layers.filter(({ label }) => label === 'config.json')).config;
  return { config, base, problems: [...readErrors, ...problems] };
}

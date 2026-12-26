import { msToNextTick } from './clock.js';
import { holidayName } from './holidays.js';
import { sunDay } from './sun.js';

const DAY = 86_400_000;

// Dzień kalendarzowy jest liczbą dni od 1970-01-01, niezależną od strefy i zmiany czasu.
export const toSerial = (year, month, day) => Date.UTC(year, month, day) / DAY;

export function fromSerial(serial) {
  const date = new Date(serial * DAY);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() };
}

const weekday = (serial) => new Date(serial * DAY).getUTCDay();

/** Tygodnie miesiąca: tablice 7 dni, null poza miesiącem. month może wyjść poza 0-11. */
export function monthWeeks(year, month, weekStartsOn) {
  const first = toSerial(year, month, 1);
  const next = toSerial(year, month + 1, 1);
  const offset = (weekday(first) - weekStartsOn + 7) % 7;
  const weeks = [];
  for (let start = first - offset; start < next; start += 7) {
    weeks.push(Array.from({ length: 7 }, (_, i) => {
      const serial = start + i;
      return serial >= first && serial < next ? serial : null;
    }));
  }
  return weeks;
}

/** Numer tygodnia ISO 8601 dla wiersza kalendarza; decyduje czwartek w tym wierszu. */
export function weekNumber(week) {
  const filled = week.findIndex((serial) => serial !== null);
  const start = week[filled] - filled;
  const thursday = start + ((4 - weekday(start) + 7) % 7);
  return Math.floor((thursday - toSerial(fromSerial(thursday).year, 0, 1)) / 7) + 1;
}

const isWeekend = (serial) => [0, 6].includes(weekday(serial));

/** Liczba dni od poniedziałku do piątku, bez dni, dla których isHoliday zwraca prawdę. */
export function countWorkdays(weeks, isHoliday) {
  return weeks.flat()
    .filter((serial) => serial !== null && !isWeekend(serial) && !isHoliday(serial)).length;
}

function splitMinutes(ms) {
  const minutes = Math.round(ms / 60_000);
  return [Math.floor(minutes / 60), minutes % 60];
}

export function formatShort(ms) {
  const [hours, minutes] = splitMinutes(ms);
  return `${hours}:${String(minutes).padStart(2, '0')}`;
}

export function formatLong(ms) {
  const [hours, minutes] = splitMinutes(ms);
  return `${hours} h ${minutes} min`;
}

export function formatChange(ms) {
  const seconds = Math.round(ms / 1000);
  const total = Math.abs(seconds);
  const sign = seconds > 0 ? '+' : seconds < 0 ? '−' : '';
  const minutes = Math.floor(total / 60);
  return `${sign}${minutes > 0 ? `${minutes} min ` : ''}${total % 60} s`;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Słońce nad horyzontem ze strzałką w górę (wschód) lub w dół (zachód).
const SUN_ICONS = {
  Wschód: 'M12 9V2M9 5l3-3 3 3',
  Zachód: 'M12 2v7M9 6l3 3 3-3',
};

function createSunIcon(label) {
  const namespace = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(namespace, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('class', 'sun-icon');
  icon.setAttribute('role', 'img');
  icon.setAttribute('aria-label', label);
  const path = document.createElementNS(namespace, 'path');
  path.setAttribute('d', `${SUN_ICONS[label]}M2 18h20M6 22h12M7 18a5 5 0 0 1 10 0M4.5 10.5l1.5 1.5M19.5 10.5L18 12`);
  icon.append(path);
  return icon;
}

function todaySerial() {
  const now = new Date();
  return toSerial(now.getFullYear(), now.getMonth(), now.getDate());
}

export function renderCalendar(container, options, location, locale) {
  const { monthsAhead, weekStartsOn, showDayLength, showWeekNumbers, showHolidays } = options;
  // Numery dni są w UTC, godziny wschodu i zachodu w strefie lokalizacji.
  const dateFormat = (settings) => {
    const format = new Intl.DateTimeFormat(locale, { ...settings, timeZone: 'UTC' });
    return (serial) => format.format(serial * DAY);
  };
  const fullDate = dateFormat({ dateStyle: 'full' });
  const monthName = dateFormat({ month: 'long', year: 'numeric' });
  const weekdayShort = dateFormat({ weekday: 'short' });
  const weekdayLong = dateFormat({ weekday: 'long' });
  const timeFormat = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: location.timeZone,
  });

  // Intl obcina sekundy, więc najpierw zaokrąglenie do pełnej minuty.
  const formatTime = (date) => timeFormat.format(Math.round(date / 60_000) * 60_000);

  const holiday = (serial) => (showHolidays ? holidayName(fromSerial(serial)) : undefined);
  const sun = (serial) => sunDay(fromSerial(serial), location);
  const months = element('div', 'months');
  const details = element('div', 'day-details');
  details.setAttribute('aria-live', 'polite');
  container.replaceChildren(details, months);

  let today;
  let selected;
  let buttons = new Map();

  function createDay(serial) {
    const cell = element('td');
    if (serial === null) return cell;
    const button = element('button', 'day');
    button.type = 'button';
    button.dataset.serial = serial;
    button.append(element('span', 'day-number', fromSerial(serial).day));
    let label = fullDate(serial);
    const feast = holiday(serial);
    if (feast) {
      label += `, ${feast}`;
      button.title = feast;
      button.classList.add('holiday');
    }
    if (showDayLength) {
      const { dayLength } = sun(serial);
      button.append(element('span', 'day-length', formatShort(dayLength)));
      label += `, długość dnia ${formatLong(dayLength)}`;
    }
    button.setAttribute('aria-label', label);
    if (isWeekend(serial)) button.classList.add('weekend');
    if (serial === today) button.setAttribute('aria-current', 'date');
    buttons.set(serial, button);
    cell.append(button);
    return cell;
  }

  function createWeekHeader(scope, text, label) {
    const head = element('th', 'week-number', text);
    head.scope = scope;
    head.title = label;
    head.setAttribute('aria-label', label);
    return head;
  }

  function createMonth(year, month) {
    const weeks = monthWeeks(year, month, weekStartsOn);
    const table = element('table', 'month');
    const headRow = element('tr');
    // Dowolny pełny tydzień wystarczy do nazw dni; drugi tydzień nie ma pustych pól.
    headRow.append(...weeks[1].map((serial) => {
      const head = element('th', '', weekdayShort(serial));
      head.scope = 'col';
      head.abbr = weekdayLong(serial);
      return head;
    }));
    if (showWeekNumbers) headRow.prepend(createWeekHeader('col', 'tydz.', 'Numer tygodnia'));
    const head = element('thead');
    head.append(headRow);
    const body = element('tbody');
    body.append(...weeks.map((week) => {
      const row = element('tr');
      if (showWeekNumbers) {
        const number = weekNumber(week);
        row.append(createWeekHeader('row', number, `Tydzień ${number}`));
      }
      row.append(...week.map(createDay));
      return row;
    }));
    const workdays = element('span', 'workdays', `${countWorkdays(weeks, holiday)} dni rob.`);
    workdays.title = showHolidays ? 'Dni robocze: pon.–pt. bez świąt' : 'Dni robocze: pon.–pt.';
    const caption = element('caption', '', `${monthName(toSerial(year, month, 1))} `);
    caption.append(workdays);
    table.append(caption, head, body);
    const card = element('div', 'month-card');
    card.append(table);
    return card;
  }

  function renderDetails() {
    const { sunrise, sunset, dayLength } = sun(selected);
    const rows = sunrise
      ? [['Wschód', formatTime(sunrise)], ['Zachód', formatTime(sunset)]]
      : [['Słońce', dayLength > 0 ? 'nie zachodzi' : 'nie wschodzi']];
    rows.push(
      ['Długość dnia', formatLong(dayLength)],
      ['Zmiana', formatChange(dayLength - sun(selected - 1).dayLength)],
    );
    const list = element('dl');
    list.append(...rows.map(([term, value]) => {
      const row = element('div');
      const name = element('dt');
      if (SUN_ICONS[term]) {
        row.title = term;
        name.append(createSunIcon(term));
      } else {
        name.textContent = term;
      }
      row.append(name, element('dd', '', value));
      if (term === 'Zmiana') row.title = 'Względem poprzedniego dnia';
      return row;
    }));
    details.replaceChildren(
      element('h2', '', selected === today ? 'Dziś' : fullDate(selected)),
      ...(holiday(selected) ? [element('p', 'holiday-name', holiday(selected))] : []),
      list,
      element('p', 'day-place', location.name),
    );
  }

  function select(serial) {
    selected = serial;
    for (const [key, button] of buttons) {
      button.setAttribute('aria-pressed', String(key === serial));
      button.tabIndex = key === serial ? 0 : -1; // jeden przystanek Tab, dalej strzałki
    }
    renderDetails();
  }

  function refresh() {
    const current = todaySerial();
    if (current === today) return;
    const followToday = selected === today;
    const hadFocus = months.contains(document.activeElement);
    today = current;
    buttons = new Map();
    const { year, month } = fromSerial(today);
    months.replaceChildren(
      ...Array.from({ length: monthsAhead + 1 }, (_, i) => createMonth(year, month + i)),
    );
    select(followToday || !buttons.has(selected) ? today : selected);
    if (hadFocus) buttons.get(selected).focus();
  }

  months.addEventListener('click', (event) => {
    const button = event.target.closest('.day');
    if (button) select(Number(button.dataset.serial));
  });
  months.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!step || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    const target = selected + step;
    if (!buttons.has(target)) return;
    select(target);
    buttons.get(target).focus();
  });

  // Co minutę sprawdza, czy minęła północ, także po uśpieniu komputera.
  let timer;
  function tick() {
    clearTimeout(timer);
    refresh();
    timer = setTimeout(tick, msToNextTick(Date.now(), false));
  }
  tick();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tick();
  });
}

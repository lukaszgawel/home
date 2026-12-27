import { DEFAULTS, STORAGE_KEY, buildConfig, isFieldValid, isHttpUrl, isIcon, isText } from './config.js';

const SECTIONS = Object.keys(DEFAULTS);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Sekcje różniące się od config.json; tylko one trafiają do localStorage. */
export function buildOverrides(base, config) {
  return Object.fromEntries(
    SECTIONS.filter((name) => !same(base[name], config[name])).map((name) => [name, config[name]]),
  );
}

/** Dopisuje protokół do adresu wpisanego skrótowo, np. „github.com”. */
export function normalizeUrl(text) {
  const url = text.trim();
  if (/^localhost([:/?#]|$)/i.test(url)) return `http://${url}`;
  if (/^[\p{L}\d-]+(\.[\p{L}\d-]+)+([:/?#]|$)/u.test(url)) return `https://${url}`;
  return url;
}

/** Czyta tekst importu. Brakujące sekcje pozostają takie jak w current. */
export function parseImport(text, current) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return { problems: [`To nie jest poprawny JSON (${error.message})`] };
  }
  if (data?.version !== undefined && data.version !== 1) {
    return { problems: [`Nieobsługiwana wersja ustawień: ${data.version}`] };
  }
  const { config, problems } = buildConfig([
    { label: 'Obecne', data: current },
    { label: 'Import', data },
  ]);
  if (problems.length === 0 && !SECTIONS.some((name) => data[name] !== undefined)) {
    problems.push('Plik nie zawiera żadnych ustawień tej strony');
  }
  return problems.length > 0 ? { problems } : { config, problems };
}

/** Przesuwa link o 1; zwraca nowy indeks lub null, gdy się nie da. */
export function moveLink(items, index, step) {
  const target = index + step;
  if (!items[target]) return null;
  items.splice(target, 0, ...items.splice(index, 1));
  return target;
}

const DAYS = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];

const FIELDS = [
  ['Ogólne', 'general', [
    { name: 'title', label: 'Tytuł karty' },
    { name: 'theme', label: 'Motyw', options: [['auto', 'zgodny z systemem'], ['light', 'jasny'], ['dark', 'ciemny']] },
    { name: 'accentColor', label: 'Kolor akcentu', type: 'color' },
    { name: 'locale', label: 'Język i format dat', error: 'Podaj kod języka, np. pl-PL' },
  ]],
  ['Lokalizacja', 'location', [
    { name: 'name', label: 'Nazwa' },
    { name: 'latitude', label: 'Szerokość geograficzna', type: 'number', error: 'Podaj liczbę od -90 do 90' },
    { name: 'longitude', label: 'Długość geograficzna', type: 'number', error: 'Podaj liczbę od -180 do 180' },
    { name: 'timeZone', label: 'Strefa czasowa', error: 'Podaj strefę, np. Europe/Warsaw' },
  ]],
  ['Zegar', 'clock', [
    { name: 'enabled', label: 'Pokazuj zegar', type: 'checkbox' },
    { name: 'showSeconds', label: 'Pokazuj sekundy', type: 'checkbox' },
  ]],
  ['Wyszukiwarka', 'search', [
    { name: 'enabled', label: 'Pokazuj wyszukiwarkę', type: 'checkbox' },
    { name: 'openInNewTab', label: 'Otwieraj wyniki w nowej karcie', type: 'checkbox' },
    { name: 'url', label: 'Adres wyszukiwania', error: 'Podaj adres http(s) zawierający {query}' },
  ]],
  ['Kalendarz', 'calendar', [
    { name: 'enabled', label: 'Pokazuj kalendarz', type: 'checkbox' },
    { name: 'showDayLength', label: 'Pokazuj długość dnia pod datami', type: 'checkbox' },
    { name: 'showWeekNumbers', label: 'Pokazuj numery tygodni', type: 'checkbox' },
    { name: 'showHolidays', label: 'Pokazuj polskie święta', type: 'checkbox' },
    { name: 'monthsAhead', label: 'Liczba kolejnych miesięcy', type: 'number', error: 'Podaj liczbę całkowitą od 0 do 11' },
    { name: 'weekStartsOn', label: 'Pierwszy dzień tygodnia', options: [1, 2, 3, 4, 5, 6, 0].map((day) => [day, DAYS[day]]) },
  ]],
  ['Pogoda', 'weather', [
    { name: 'enabled', label: 'Pokazuj pogodę (wysyła współrzędne do Open-Meteo)', type: 'checkbox' },
    { name: 'forecastDays', label: 'Liczba dni prognozy', type: 'number', error: 'Podaj liczbę całkowitą od 1 do 7' },
  ]],
];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createButton(text, onClick, label) {
  const button = element('button', 'button', text);
  button.type = 'button';
  if (label) {
    button.setAttribute('aria-label', label);
    button.title = label;
  }
  button.addEventListener('click', onClick);
  return button;
}

function createField(label, control, className = 'field') {
  const wrapper = element('label', className);
  const caption = element('span', '', label);
  wrapper.append(...(control.type === 'checkbox' ? [control, caption] : [caption, control]));
  return wrapper;
}

/** config: obowiązujące ustawienia, base: ustawienia bez zmian lokalnych. */
export function setupSettings(openButton, dialog, { config, base }) {
  let draft;
  let checks; // funkcje ustawiające komunikaty błędów pól
  const loadedText = readStorage();

  const form = element('form', 'settings');
  form.noValidate = true; // sprawdzanie uruchamia validate()
  const fields = element('div');
  const linksEditor = element('div');
  const status = element('div', 'settings-status');
  status.setAttribute('role', 'status');
  const fileInput = element('input');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.hidden = true;

  function readStorage() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  function showStatus(messages, isError = false) {
    status.classList.toggle('error', isError);
    status.replaceChildren(...messages.map((text) => element('p', '', text)));
  }

  const isDirty = () => !same(draft, config);
  const mayDiscard = () => !isDirty() || confirm('Odrzucić niezapisane zmiany?');

  function bind(control, read, isValid, error) {
    const check = () => control.setCustomValidity(isValid() ? '' : error);
    control.addEventListener('input', () => {
      read();
      control.setCustomValidity('');
    });
    checks.push({ control, check });
  }

  function createControl(section, { name, type = 'text', options, error = 'Uzupełnij to pole' }) {
    const values = draft[section];
    const control = element(options ? 'select' : 'input');
    let read;
    if (options) {
      control.append(...options.map(([value, text]) => new Option(text, value)));
      control.value = values[name];
      read = () => { values[name] = options[control.selectedIndex][0]; };
    } else {
      control.type = type;
      if (type === 'number') control.step = 'any';
      if (type === 'checkbox') control.checked = values[name];
      else control.value = values[name];
      read = () => {
        values[name] = { checkbox: control.checked, number: control.valueAsNumber }[type] ?? control.value.trim();
      };
    }
    control.name = `${section}.${name}`;
    bind(control, read, () => isFieldValid(section, name, values[name]), error);
    return control;
  }

  function createSection(title, ...children) {
    const section = element('fieldset');
    section.append(element('legend', '', title), ...children);
    return section;
  }

  function createLinkInput(target, name, placeholder, label, isValid, error) {
    const input = element('input');
    input.type = 'text';
    input.placeholder = placeholder;
    input.value = target[name] ?? '';
    input.setAttribute('aria-label', label);
    const read = () => {
      const value = input.value.trim();
      if (name === 'icon' && value === '') delete target.icon;
      else target[name] = value;
    };
    bind(input, read, () => isValid(target[name]), error);
    if (name === 'url') {
      input.addEventListener('change', () => {
        input.value = normalizeUrl(input.value);
        read();
      });
    }
    return input;
  }

  function createLinkRow(link, index) {
    const { items } = draft.links;
    const row = element('li', 'edit-link');
    const move = (step, action) => () => {
      const target = moveLink(items, index, step);
      if (target !== null) renderLinksEditor(`${target}.${action}`);
    };
    const up = createButton('↑', move(-1, 'up'), 'Przesuń link wyżej');
    const down = createButton('↓', move(1, 'down'), 'Przesuń link niżej');
    const remove = createButton('✕', () => {
      items.splice(index, 1);
      renderLinksEditor('add');
    }, 'Usuń link');
    const name = createLinkInput(link, 'name', 'Nazwa', 'Nazwa linku', isText, 'Podaj nazwę linku');
    name.dataset.key = `${index}.name`;
    up.dataset.key = `${index}.up`;
    down.dataset.key = `${index}.down`;
    row.append(
      createLinkInput(link, 'icon', '🙂', 'Ikona: emoji lub plik z repozytorium',
        (value) => value === undefined || isIcon(value), 'Podaj emoji lub ścieżkę, np. images/jira.svg'),
      name,
      createLinkInput(link, 'url', 'https://…', 'Adres linku', isHttpUrl, 'Podaj adres http lub https'),
      up, down, remove,
    );
    return row;
  }

  function renderLinksEditor(focusKey) {
    // Stare pola linków znikają razem ze swoimi regułami.
    checks = checks.filter(({ control }) => !linksEditor.contains(control));
    const { items } = draft.links;
    const list = element('ul', 'edit-links');
    list.append(...items.map(createLinkRow));
    const add = createButton('+ Dodaj link', () => {
      items.push({ name: '', url: '' });
      renderLinksEditor(`${items.length - 1}.name`);
    });
    add.dataset.key = 'add';
    linksEditor.replaceChildren(list, add);
    if (focusKey) linksEditor.querySelector(`[data-key="${focusKey}"]`)?.focus();
  }

  function renderForm(source) {
    draft = structuredClone(source);
    checks = [];
    linksEditor.replaceChildren();
    const newTab = createControl('links', { name: 'openInNewTab', type: 'checkbox' });
    fields.replaceChildren(
      createSection('Linki', createField('Otwieraj w nowej karcie', newTab), linksEditor),
      ...FIELDS.map(([title, section, items]) => createSection(
        title,
        ...items.map((item) => createField(item.label, createControl(section, item))),
      )),
    );
    renderLinksEditor();
  }

  function validate() {
    for (const { check } of checks) check();
    // Kolejność na ekranie, żeby fokus trafił w pierwszy błąd od góry.
    return form.reportValidity();
  }

  function save() {
    if (!validate()) return;
    const overrides = buildOverrides(base, draft);
    try {
      if (Object.keys(overrides).length === 0) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...overrides }));
    } catch (error) {
      showStatus([`Nie udało się zapisać ustawień (${error.message})`], true);
      return;
    }
    location.reload();
  }

  function exportSettings() {
    if (!validate()) return;
    const text = `${JSON.stringify({ version: 1, ...draft }, null, 2)}\n`;
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const anchor = element('a');
    anchor.href = url;
    anchor.download = 'config.json';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showStatus(['Wyeksportowano ustawienia razem ze wszystkimi linkami. Nie umieszczaj tego pliku w publicznym repozytorium, jeśli są wśród nich prywatne.']);
  }

  async function importSettings() {
    const [file] = fileInput.files;
    if (!file) return;
    const text = await file.text();
    fileInput.value = ''; // pozwala ponownie wybrać ten sam plik
    const { config: imported, problems } = parseImport(text, draft);
    if (problems.length > 0) {
      showStatus(['Nie zaimportowano ustawień.', ...problems], true);
      return;
    }
    renderForm(imported);
    showStatus(['Wczytano ustawienia z pliku. Zacznie obowiązywać po kliknięciu „Zapisz”.']);
  }

  function reset() {
    if (!confirm('Usunąć wszystkie ustawienia zapisane w tej przeglądarce, także linki?')) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      showStatus([`Nie udało się przywrócić ustawień (${error.message})`], true);
      return;
    }
    location.reload();
  }

  const title = element('h2', '', 'Ustawienia');
  title.id = 'settings-title';
  dialog.setAttribute('aria-labelledby', title.id);
  const close = () => { if (mayDiscard()) dialog.close(); };
  const head = element('div', 'settings-head');
  head.append(title, createButton('✕', close, 'Zamknij ustawienia'));
  const submit = element('button', 'button primary', 'Zapisz');
  submit.type = 'submit';
  const actions = element('div', 'settings-actions');
  actions.append(
    submit,
    createButton('Eksportuj', exportSettings),
    createButton('Importuj', () => fileInput.click()),
    createButton('Przywróć domyślne', reset),
  );
  const footer = element('div', 'settings-footer');
  footer.append(status, actions);
  form.append(
    head,
    element('p', 'hint', 'Zmiany zapisują się tylko w tej przeglądarce.'),
    fields, fileInput, footer,
  );
  dialog.replaceChildren(form);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    save();
  });
  fileInput.addEventListener('change', importSettings);
  dialog.addEventListener('cancel', (event) => {
    // Zdarzenie cancel wysyła też okno wyboru pliku.
    if (event.target === dialog && !mayDiscard()) event.preventDefault();
  });
  openButton.addEventListener('click', () => {
    renderForm(config);
    showStatus([]);
    dialog.showModal();
  });

  // Stara karta nie może po cichu nadpisać zmian zapisanych w innej.
  function syncWithStorage() {
    if (readStorage() === loadedText) return;
    if (dialog.open && isDirty()) {
      showStatus(['Ustawienia zmieniono w innej karcie. Zapisanie tutaj zastąpi tamte zmiany.'], true);
    } else {
      location.reload();
    }
  }
  window.addEventListener('storage', syncWithStorage);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) syncWithStorage();
  });
}

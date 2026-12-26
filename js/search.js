/** Podstawia zapytanie do szablonu; null, gdy zapytanie jest puste. */
export function buildSearchUrl(template, text) {
  const query = text.trim();
  if (query === '') return null;
  // Funkcja zamiast tekstu, bo „$&” ma w replaceAll specjalne znaczenie.
  return template.replaceAll('{query}', () => encodeURIComponent(query));
}

export function renderSearch(container, { url, openInNewTab }) {
  const form = document.createElement('form');
  form.className = 'search-form';
  form.setAttribute('role', 'search');

  const input = document.createElement('input');
  input.type = 'search';
  input.placeholder = 'Szukaj…';
  input.autocomplete = 'off';
  input.setAttribute('aria-label', 'Szukaj w internecie');

  const button = document.createElement('button');
  button.type = 'submit';
  button.textContent = 'Szukaj';

  form.append(input, button);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const target = buildSearchUrl(url, input.value);
    if (!target) return;
    if (openInNewTab) window.open(target, '_blank', 'noopener');
    else location.assign(target);
  });
  container.replaceChildren(form);
  input.focus();
}

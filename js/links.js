const IMAGE = /\.(svg|png|ico|webp|jpe?g|gif)$/i;

/** Ikona: plik graficzny z repozytorium, tekst (emoji) lub pierwsza litera nazwy. */
export function resolveIcon({ name, icon = '' }) {
  const value = icon.trim();
  if (IMAGE.test(value)) return { type: 'image', value };
  if (value !== '') return { type: 'text', value };
  return { type: 'letter', value: [...name.trim()][0].toLocaleUpperCase() };
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createIcon(link) {
  const { type, value } = resolveIcon(link);
  const box = element('span', `link-icon link-icon-${type}`);
  box.setAttribute('aria-hidden', 'true');
  if (type === 'image') {
    const image = element('img');
    image.src = value;
    image.alt = '';
    box.append(image);
  } else {
    box.textContent = value;
  }
  return box;
}

function createLink(link, openInNewTab) {
  const anchor = element('a', 'link');
  anchor.href = link.url;
  if (openInNewTab) {
    anchor.target = '_blank';
    anchor.rel = 'noopener';
  }
  anchor.append(createIcon(link), element('span', 'link-name', link.name));
  const item = element('li');
  item.append(anchor);
  return item;
}

export function renderLinks(container, { items, openInNewTab }) {
  if (items.length === 0) {
    container.replaceChildren(element('p', 'empty', 'Brak linków. Dodaj je w ustawieniach (⚙).'));
    return;
  }
  const list = element('ul', 'link-list');
  list.append(...items.map((link) => createLink(link, openInNewTab)));
  container.replaceChildren(list);
}

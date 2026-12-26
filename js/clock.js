/** Czas w ms do następnej pełnej sekundy lub minuty. */
export function msToNextTick(now, showSeconds) {
  const step = showSeconds ? 1000 : 60_000;
  return step - (now % step);
}

/** Pokazuje czas urządzenia. */
export function renderClock(container, { showSeconds }, locale) {
  const timeFormat = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    ...(showSeconds && { second: '2-digit' }),
  });
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });

  const time = document.createElement('time');
  time.className = 'clock-time';
  const date = document.createElement('span');
  date.className = 'clock-date';
  container.replaceChildren(time, date);

  let timer;
  function tick() {
    clearTimeout(timer);
    const now = new Date();
    time.textContent = timeFormat.format(now);
    time.dateTime = now.toISOString();
    date.textContent = dateFormat.format(now);
    timer = setTimeout(tick, msToNextTick(now.getTime(), showSeconds));
  }
  tick();
  // Po uśpieniu komputera lub karty licznik może być spóźniony.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tick();
  });
}

// Dni ustawowo wolne od pracy w Polsce, liczone lokalnie.

const DAY = 86_400_000;

// Klucz: miesiąc-dzień. Wigilia jest wolna od 2025 roku.
const FIXED = {
  '1-1': 'Nowy Rok',
  '1-6': 'Święto Trzech Króli',
  '5-1': 'Święto Pracy',
  '5-3': 'Święto Konstytucji 3 Maja',
  '8-15': 'Wniebowzięcie Najświętszej Maryi Panny',
  '11-1': 'Wszystkich Świętych',
  '11-11': 'Narodowe Święto Niepodległości',
  '12-24': 'Wigilia Bożego Narodzenia',
  '12-25': 'Boże Narodzenie',
  '12-26': 'Drugi dzień Bożego Narodzenia',
};

// Klucz: liczba dni po Wielkanocy.
const MOVABLE = {
  0: 'Wielkanoc',
  1: 'Poniedziałek Wielkanocny',
  49: 'Zielone Świątki',
  60: 'Boże Ciało',
};

/** Niedziela wielkanocna (UTC, w ms) według algorytmu Meeusa/Jonesa/Butchera. */
export function easter(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/** Nazwa święta albo undefined. month: 0-11. */
export function holidayName({ year, month, day }) {
  return FIXED[`${month + 1}-${day}`]
    ?? MOVABLE[(Date.UTC(year, month, day) - easter(year)) / DAY];
}

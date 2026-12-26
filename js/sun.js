// Wschód i zachód Słońca według równań NOAA. Bez DOM i zapytań sieciowych.

const MINUTE = 60_000;
const DAY = 86_400_000;
const J2000 = Date.UTC(2000, 0, 1, 12);
const ZENITH = 90.833; // refrakcja i promień tarczy

const rad = (degrees) => (degrees * Math.PI) / 180;
const deg = (radians) => (radians * 180) / Math.PI;

/** Deklinacja (stopnie) i równanie czasu (minuty) dla chwili w ms. */
function sunPosition(ms) {
  const t = (ms - J2000) / DAY / 36525;
  const meanLongitude = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
  const anomaly = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const eccentricity = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const center =
    Math.sin(rad(anomaly)) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(rad(2 * anomaly)) * (0.019993 - 0.000101 * t) +
    Math.sin(rad(3 * anomaly)) * 0.000289;
  const node = rad(125.04 - 1934.136 * t);
  const longitude = meanLongitude + center - 0.00569 - 0.00478 * Math.sin(node);
  const obliquity =
    23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 +
    0.00256 * Math.cos(node);

  const y = Math.tan(rad(obliquity) / 2) ** 2;
  const l = rad(meanLongitude);
  const m = rad(anomaly);
  const equationOfTime = 4 * deg(
    y * Math.sin(2 * l) -
    2 * eccentricity * Math.sin(m) +
    4 * eccentricity * y * Math.sin(m) * Math.cos(2 * l) -
    0.5 * y * y * Math.sin(4 * l) -
    1.25 * eccentricity * eccentricity * Math.sin(2 * m),
  );
  const declination = deg(Math.asin(Math.sin(rad(obliquity)) * Math.sin(rad(longitude))));
  return { declination, equationOfTime };
}

/** Cosinus kąta godzinnego wschodu; poza [-1, 1] Słońce nie wschodzi lub nie zachodzi. */
function cosHourAngle(latitude, declination) {
  const phi = rad(latitude);
  const delta = rad(declination);
  return Math.cos(rad(ZENITH)) / (Math.cos(phi) * Math.cos(delta)) - Math.tan(phi) * Math.tan(delta);
}

/**
 * Dane dla dnia kalendarzowego (month: 0-11) w podanym miejscu.
 * Podczas dnia lub nocy polarnej sunrise i sunset mają wartość null.
 */
export function sunDay({ year, month, day }, { latitude, longitude }) {
  const midnight = Date.UTC(year, month, day);
  const noonAt = (ms) => midnight + (720 - 4 * longitude - sunPosition(ms).equationOfTime) * MINUTE;
  const noon = noonAt(midnight + DAY / 2 - 4 * longitude * MINUTE);

  const cosAtNoon = cosHourAngle(latitude, sunPosition(noon).declination);
  if (cosAtNoon > 1) return { sunrise: null, sunset: null, dayLength: 0 };
  if (cosAtNoon < -1) return { sunrise: null, sunset: null, dayLength: DAY };

  const eventAt = (direction) => {
    let ms = noon;
    // Pozycja Słońca zmienia się w ciągu dnia, więc wynik jest doprecyzowywany.
    for (let i = 0; i < 4; i++) {
      const cos = cosHourAngle(latitude, sunPosition(ms).declination);
      const angle = deg(Math.acos(Math.min(1, Math.max(-1, cos))));
      ms = noonAt(ms) + direction * 4 * angle * MINUTE;
    }
    return ms;
  };
  const sunrise = eventAt(-1);
  const sunset = eventAt(1);
  return { sunrise: new Date(sunrise), sunset: new Date(sunset), dayLength: sunset - sunrise };
}

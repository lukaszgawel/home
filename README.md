# Strona startowa

Prosta strona startowa przeglądarki: szybkie linki, zegar, wyszukiwarka, kalendarz z długością dnia i pogoda. Czysty HTML, CSS i JavaScript, bez zależności i budowania.

## Uruchomienie lokalne

Potrzebny jest Node.js 22 lub nowszy. W folderze projektu:

```
npm start
```

Następnie otwórz <http://localhost:8000>. Inny port: `npm start -- 8080`. Ustawienia z panelu są przypisane do adresu razem z portem. Otwarcie `index.html` prosto z dysku nie zadziała, bo przeglądarki blokują wtedy moduły JavaScript.

Testy:

```
npm test
```

## Konfiguracja

Ustawienia mają dwie warstwy:

1. `config.json`: wartości domyślne dla wszystkich urządzeń.
2. Panel ustawień (⚙): zmiany zapisywane tylko w danej przeglądarce.

Sekcja zmieniona w panelu, np. `links`, zastępuje w całości tę samą sekcję z `config.json`. Późniejsze zmiany tej sekcji w pliku będą widoczne dopiero po użyciu „Przywróć domyślne”, które usuwa wszystkie ustawienia z przeglądarki.

> **Prywatność:** strona na GitHub Pages jest zwykle publiczna, a `config.json` może przeczytać każdy. Linki firmowe i prywatne dodawaj w panelu ustawień. Nigdzie nie wpisuj haseł ani tokenów.

### Pola `config.json`

| Pole | Opis |
|---|---|
| `general.title` | Tytuł karty przeglądarki |
| `general.locale` | Język i format dat, np. `pl-PL` |
| `general.theme` | `auto`, `light` lub `dark` |
| `general.accentColor` | Kolor akcentu w formacie `#rrggbb` |
| `location.name` | Nazwa miejsca pokazywana w szczegółach dnia |
| `location.latitude`, `location.longitude` | Współrzędne do obliczania długości dnia |
| `location.timeZone` | Strefa godzin wschodu i zachodu, np. `Europe/Warsaw` |
| `clock.enabled`, `clock.showSeconds` | Zegar i sekundy: `true` lub `false` |
| `search.enabled` | Wyszukiwarka: `true` lub `false` |
| `search.openInNewTab` | Otwieranie wyników w nowej karcie: `true` lub `false` |
| `search.url` | Adres wyszukiwania zawierający `{query}` |
| `calendar.enabled` | Kalendarz: `true` lub `false` |
| `calendar.monthsAhead` | Liczba miesięcy po bieżącym, od 0 do 11 |
| `calendar.weekStartsOn` | Pierwszy dzień tygodnia: 0 to niedziela, 1 to poniedziałek |
| `calendar.showDayLength` | Długość dnia pod datami: `true` lub `false` |
| `calendar.showWeekNumbers` | Numery tygodni (ISO 8601): `true` lub `false` |
| `calendar.showHolidays` | Polskie święta: `true` lub `false` |
| `weather.enabled` | Pogoda: `true` lub `false` |
| `weather.forecastDays` | Liczba dni prognozy, od 1 do 7 |
| `links.openInNewTab` | Otwieranie linków w nowej karcie |
| `links.items` | Lista linków w kolejności wyświetlania, przykład poniżej |

```json
"items": [
  { "name": "GitHub", "url": "https://github.com", "icon": "🐙" },
  { "name": "Przykład", "url": "https://example.com" }
]
```

Dozwolone są tylko adresy `http` i `https`. Ikona jest opcjonalna: może to być emoji albo ścieżka do pliku w repozytorium, np. `icons/github.svg`. Bez niej widać pierwszą literę nazwy.

Sekcja z błędem jest pomijana w całości, a strona pokazuje, które pole poprawić.

### Przenoszenie na inne urządzenie

W panelu wybierz „Eksportuj”, a na drugim urządzeniu „Importuj” i „Zapisz”. Zachowaj eksport jako kopię zapasową, bo wyczyszczenie danych przeglądarki usuwa ustawienia. Ustawienia z `localhost` i z opublikowanej strony są osobne.

Plik eksportu ma format `config.json`, ale zawiera wszystkie linki, także prywatne.

## Pogoda

Prognoza pochodzi z [Open-Meteo](https://open-meteo.com/). Przeglądarka wysyła tam współrzędne z ustawień, najwyżej raz na 30 minut. Wyłączony widżet nie wysyła niczego.

## Publikacja na GitHub Pages

1. Utwórz repozytorium na GitHubie i wyślij do niego gałąź `main`.
2. Otwórz **Settings → Pages**.
3. W **Source** wybierz **Deploy from a branch**, a potem gałąź `main` i folder `/ (root)`.
4. Po chwili strona będzie dostępna pod `https://<użytkownik>.github.io/<repozytorium>/`.

W darmowym planie GitHuba Pages wymaga publicznego repozytorium.

## Ustawienie jako strony startowej

W ustawieniach przeglądarki znajdź sekcję dotyczącą uruchamiania i strony głównej, a potem wklej adres strony:

- **Chrome:** „Po uruchomieniu” → otwórz konkretną stronę; adres przycisku strony głównej jest w sekcji „Wygląd”.
- **Edge:** „Start, strona główna i nowe karty”.
- **Firefox:** „Strona startowa” → własny adres.

Nazwy mogą się różnić zależnie od wersji. Na nowej karcie własna strona wymaga rozszerzenia.

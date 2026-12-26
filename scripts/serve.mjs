// Lokalny serwer strony, dostępny tylko na tym komputerze.
// Użycie: npm start (port 8000) lub npm start -- 8080
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const PORT = Number(process.argv[2] ?? 8000);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
};

/** Ścieżka pliku dla adresu albo null, gdy wychodzi poza projekt lub jest ukryta. */
function resolvePath(url) {
  try {
    const path = decodeURIComponent(url.split('?')[0]);
    const file = join(ROOT, path.endsWith('/') ? `${path}index.html` : path);
    if (!file.startsWith(ROOT)) return null;
    return file.slice(ROOT.length).split(sep).some((part) => part.startsWith('.')) ? null : file;
  } catch {
    return null;
  }
}

const server = createServer(async (request, response) => {
  const file = resolvePath(request.url);
  try {
    if (!file) throw new Error('niedozwolona ścieżka');
    const body = await readFile(file);
    response.writeHead(200, {
      'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store', // zmiany w plikach widać po zwykłym odświeżeniu
    });
    response.end(body);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Nie znaleziono pliku');
  }
});

server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE'
    ? `Port ${PORT} jest zajęty. Podaj inny, np.: npm start -- 8080`
    : error.message);
  process.exitCode = 1;
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Strona działa pod adresem http://localhost:${PORT}`);
  console.log('Zatrzymanie: Ctrl + C');
});

/* Renders the Open Graph images (1200 x 630) from template.html, one per card,
   into public/assets/images/og-<name>.jpg. Run it again after changing the
   template or a card's words:

     npm run dev                         (the template takes the logo and images from it)
     node scripts/og-images/render.mjs   [--assets-port 4321]

   It serves this folder on localhost (the Adobe Fonts kit serves localhost) and
   screenshots each card with headless Edge or Chrome, whichever is installed;
   set BROWSER to use another. sharp (Astro's own image dependency) writes the JPEG. */
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '../../public/assets/images');
const CARDS = ['home', 'work', 'lets-talk', 'csj-architects', 'mikhail-riches', 'architectural-works'];
const PORT = 4399;
const argPort = process.argv.indexOf('--assets-port');
const assetsPort = argPort > -1 ? process.argv[argPort + 1] : '4321';

const browser = [
  process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((path) => path && existsSync(path));
if (!browser) throw new Error('No Edge or Chrome found: set BROWSER to a Chromium browser.');

const server = createServer(async (req, res) => {
  try {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(await readFile(join(here, 'template.html')));
  } catch {
    res.statusCode = 404;
    res.end();
  }
}).listen(PORT);

await mkdir(out, { recursive: true });
for (const card of CARDS) {
  const png = join(tmpdir(), `og-${card}.png`);
  await promisify(execFile)(browser, [
    // Its own throwaway profile, so it never joins a browser window already open.
    `--user-data-dir=${join(tmpdir(), 'og-images-profile')}`, '--no-first-run', '--no-default-browser-check',
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--window-size=1200,630', '--virtual-time-budget=8000', `--screenshot=${png}`,
    `http://localhost:${PORT}/?page=${card}&assets=${assetsPort}`,
  ], { timeout: 60000 });
  const file = join(out, `og-${card}.jpg`);
  await sharp(png).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true }).toFile(file);
  console.log('wrote', file);
}
server.close();

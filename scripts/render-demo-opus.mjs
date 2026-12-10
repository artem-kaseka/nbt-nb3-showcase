// Deterministic 1080p60 recorder for the Opus cut (/?demo=opus). Writes only *-opus outputs.
// Run: flock /tmp/ai-inspo-50-render.lock node scripts/render-demo-opus.mjs
// The dev server must already be up on http://127.0.0.1:5311.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEMO = path.join(ROOT, 'demo');
const STILLS = path.join(DEMO, 'stills-opus');
const WAV = path.join(DEMO, 'audio-bed-opus.wav');
const MP4 = path.join(DEMO, 'nbt-nb3-showcase-opus.mp4');
const TMP = path.join(DEMO, 'nbt-nb3-showcase-opus.partial.mp4');
const URL_ = process.env.DEMO_URL || 'http://127.0.0.1:5311/?demo=opus&t=0';
const SS = Number(process.env.SS || 16); // sub-frames per frame (motion blur + AA)
const CRF = Number(process.env.CRF || 18);
const FPS = 60;
const MAX_BYTES = 40_000_000;

// beat -> still name (128 BPM, 28.125 frames per beat)
const STILLS_AT = [
  [2.62, 'still-01-sticker-peel'], [3.5, 'still-02-never-in-the-original'], [7.05, 'still-03-birch-tray'], [11.6, 'still-04-unflatten'],
  [13.35, 'still-05-layer-fan'], [16.5, 'still-06-layer-stack'], [22.4, 'still-07-xray'], [24.7, 'still-08-day-golden-dusk'],
  [29, 'still-09-lantern'], [36.7, 'still-10-hex-lock'], [39.8, 'still-11-ukrainian'], [42.7, 'still-12-four-languages'],
  [44.5, 'still-13-curved-wrap'], [51.4, 'still-14-input-output'], [55.5, 'still-15-silhouette-lock'], [59.6, 'still-16-five-mediums'],
  [62.1, 'still-17-card-fan'], [67, 'still-18-recompose'], [70.9, 'still-19-postcard'], [77, 'still-20-end-card'],
];
const STILL_FRAMES = new Map(STILLS_AT.map(([b, n]) => [Math.round(b * 28.125), `${n}.png`]));

function findChromium() {
  const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
  for (const d of fs.readdirSync(cache).filter((x) => /^chromium-\d+$/.test(x)).sort().reverse())
    for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const p = path.join(cache, d, sub);
      if (fs.existsSync(p)) return p;
    }
  return undefined;
}

function encoder(crf) {
  const p = spawn('ffmpeg', [
    '-y', '-loglevel', 'warning', '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(FPS), '-i', '-', '-i', WAV,
    '-map', '0:v', '-map', '1:a', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-level:v', '4.2', '-pix_fmt', 'yuv420p', '-crf', String(crf),
    '-maxrate', '24M', '-bufsize', '40M', '-g', '60', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-r', String(FPS), '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', TMP,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { p.on('error', rej); p.on('exit', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exit ${c}`)))); });
  return { p, done };
}
const run = (args) => new Promise((res, rej) => spawn('ffmpeg', args, { stdio: 'inherit' }).on('exit', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exit ${c}`)))));

fs.mkdirSync(STILLS, { recursive: true });
const browser = await chromium.launch({
  headless: true, executablePath: findChromium(),
  args: ['--no-sandbox', '--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--force-device-scale-factor=1', '--force-color-profile=srgb'],
});
const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })).newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));
page.on('requestfailed', (r) => errors.push(`failed ${r.url()}`));
page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1:5311|data:|blob:|ws:)/.test(r.url())) errors.push(`external ${r.url()}`); });

await page.goto(URL_, { waitUntil: 'load' });
const ready = await page.evaluate(() => window.__show.ready);
if (ready.mode !== 'demo-opus') throw new Error(`wrong route: ${JSON.stringify(ready)}`);
const DURATION = await page.evaluate(() => window.__show.duration);
const TOTAL = Math.round(DURATION * FPS);

const audio = await page.evaluate(() => window.__renderOpusAudioWav());
fs.writeFileSync(WAV, Buffer.from(audio.base64, 'base64'));
console.log(`[opus] audio ${audio.duration}s @ ${audio.bpm} BPM -> ${WAV}`);

await page.evaluate((n) => window.__show.setSamples(n), SS);
const cdp = await page.context().newCDPSession(page);
const { p: ff, done } = encoder(CRF);
const t0 = Date.now();
for (let f = 0; f < TOTAL; f++) {
  await page.evaluate((t) => new Promise((r) => { window.__show.seek(t); requestAnimationFrame(() => r()); }), f / FPS);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
  const buf = Buffer.from(data, 'base64');
  if (STILL_FRAMES.has(f)) fs.writeFileSync(path.join(STILLS, STILL_FRAMES.get(f)), buf);
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  if (f % 150 === 0 || f === TOTAL - 1) console.log(`[opus] ${f + 1}/${TOTAL} elapsed ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
ff.stdin.end();
await done;
await browser.close();

// hold the size cap: raise CRF on the finished file only if it overshoots
let crf = CRF + 3;
while (fs.statSync(TMP).size >= MAX_BYTES && crf <= 30) {
  const next = `${TMP}.re.mp4`;
  await run(['-y', '-loglevel', 'warning', '-i', TMP, '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-level:v', '4.2', '-pix_fmt', 'yuv420p', '-crf', String(crf), '-c:a', 'copy', '-movflags', '+faststart', next]);
  fs.renameSync(next, TMP);
  crf += 2;
}
fs.renameSync(TMP, MP4);
console.log(`[opus] DONE ${MP4} ${(fs.statSync(MP4).size / 1e6).toFixed(2)} MB`);
console.log(errors.length ? `[opus] ERRORS ${errors.length}: ${errors.slice(0, 8).join(' | ')}` : '[opus] zero console / network errors');
if (errors.length) process.exitCode = 2;

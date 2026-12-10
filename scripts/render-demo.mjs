// Deterministic 1080p60 frame-locked demo recorder for UNFLATTEN.
// Run under render lock: flock /tmp/ai-inspo-50-render.lock node scripts/render-demo.mjs

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = '/home/artem/.t3/projects/nbt-nb3-showcase';
const DEMO_DIR = path.join(ROOT, 'demo');
const STILLS_DIR = path.join(DEMO_DIR, 'stills');
const AUDIO_WAV = path.join(DEMO_DIR, 'audio-bed.wav');
const OUT_MP4 = path.join(DEMO_DIR, 'nbt-nb3-showcase.mp4');
const URL = process.env.DEMO_URL || 'http://127.0.0.1:5311/?demo=1&t=0';
const FPS = 60;
const DURATION = Number(process.env.DEMO_DURATION || 36);
const TOTAL_FRAMES = Math.round(DURATION * FPS);
const MAX_BYTES = 40 * 1024 * 1024; // 40 MB cap

const STILL_FRAMES = new Map([
  [Math.round(1.6 * FPS), 'still-01-cold-open-lift.png'],
  [Math.round(5.0 * FPS), 'still-02-split-layers.png'],
  [Math.round(8.65 * FPS), 'still-03-relight-xray.png'],
  [Math.round(12.2 * FPS), 'still-04-relight-dusk-lantern.png'],
  [Math.round(16.9 * FPS), 'still-05-edit-chain-uk.png'],
  [Math.round(24.1 * FPS), 'still-06-same-moji.png'],
  [Math.round(32.5 * FPS), 'still-07-recompose.png'],
  [Math.round(35.0 * FPS), 'still-08-credits.png'],
]);

function findChromium() {
  const cacheDir = path.join(os.homedir(), '.cache', 'ms-playwright');
  if (fs.existsSync(cacheDir)) {
    const dirs = fs
      .readdirSync(cacheDir)
      .filter((d) => d.startsWith('chromium-'))
      .sort()
      .reverse();
    for (const d of dirs) {
      for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
        const candidate = path.join(cacheDir, d, sub);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return undefined;
}

async function launchBrowser() {
  const executablePath = findChromium();
  const baseArgs = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--force-device-scale-factor=1',
  ];

  // Try hardware GPU ANGLE first per Concept v2; fallback to SwiftShader only if headless GPU init fails.
  const profiles = [
    ['--use-gl=angle', '--enable-gpu', '--enable-unsafe-swiftshader'],
    ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  ];

  for (const extraArgs of profiles) {
    try {
      const browser = await chromium.launch({
        headless: true,
        executablePath,
        args: [...baseArgs, ...extraArgs],
      });
      const testCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
      const testPage = await testCtx.newPage();
      const glInfo = await testPage.evaluate(() => {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        if (!gl) return null;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      });
      await testCtx.close();
      if (glInfo) {
        console.log(`[render-demo] Chromium launched with WebGL renderer: ${glInfo}`);
        return browser;
      }
      await browser.close();
    } catch (err) {
      console.warn(`[render-demo] Launch profile failed (${extraArgs.join(' ')}):`, err.message);
    }
  }
  throw new Error('Failed to launch Chromium with WebGL support.');
}

function runFfmpegEncode(crf, audioPath, outPath) {
  return spawn(
    'ffmpeg',
    [
      '-y',
      '-f',
      'image2pipe',
      '-vcodec',
      'png',
      '-framerate',
      String(FPS),
      '-i',
      '-',
      '-i',
      audioPath,
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-profile:v',
      'high',
      '-level:v',
      '4.2',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      String(crf),
      '-r',
      String(FPS),
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-movflags',
      '+faststart',
      '-shortest',
      outPath,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );
}

async function reencodeIfTooLarge(filePath) {
  let size = fs.statSync(filePath).size;
  let crf = 22;
  while (size > MAX_BYTES && crf <= 28) {
    console.log(
      `[render-demo] Output ${(size / 1024 / 1024).toFixed(2)} MB > 40 MB. Re-encoding at CRF ${crf}...`
    );
    const tmp = `${filePath}.reenc.mp4`;
    await new Promise((resolve, reject) => {
      const p = spawn(
        'ffmpeg',
        [
          '-y',
          '-i',
          filePath,
          '-c:v',
          'libx264',
          '-preset',
          'medium',
          '-profile:v',
          'high',
          '-level:v',
          '4.2',
          '-pix_fmt',
          'yuv420p',
          '-crf',
          String(crf),
          '-c:a',
          'copy',
          '-movflags',
          '+faststart',
          tmp,
        ],
        { stdio: 'inherit' }
      );
      p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`reencode exit ${code}`))));
    });
    fs.renameSync(tmp, filePath);
    size = fs.statSync(filePath).size;
    crf += 2;
  }
}

async function main() {
  fs.mkdirSync(STILLS_DIR, { recursive: true });
  const browser = await launchBrowser();
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  console.log(`[render-demo] Loading ${URL}`);
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });

  // Wait for ALL Fontsource faces, window.__show.ready, and decode every <img> in the DOM
  await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('400 16px "Space Grotesk"'),
      document.fonts.load('500 16px "Space Grotesk"'),
      document.fonts.load('700 64px "Space Grotesk"'),
      document.fonts.load('500 14px "JetBrains Mono"'),
      document.fonts.load('700 14px "JetBrains Mono"'),
      document.fonts.load('700 14px "JetBrains Mono"', 'Українська'),
    ]);
    await document.fonts.ready;
    if (window.__show && window.__show.ready) {
      await window.__show.ready;
    }
    const imgs = Array.from(document.querySelectorAll('img'));
    await Promise.all(
      imgs.map(async (img) => {
        if (!img.complete) {
          await new Promise((res) => {
            img.addEventListener('load', res, { once: true });
            img.addEventListener('error', res, { once: true });
          });
        }
        if (img.naturalWidth > 0 && img.decode) {
          try {
            await img.decode();
          } catch {
            // ignore decode rejections
          }
        }
      })
    );
  });

  // Render exact 36s 120 BPM audio bed via browser's OfflineAudioContext
  console.log(`[render-demo] Rendering ${DURATION}s OfflineAudioContext bed...`);
  const audioResult = await page.evaluate(async (dur) => {
    if (typeof window.__renderDemoAudioWav !== 'function') {
      throw new Error('window.__renderDemoAudioWav is missing — import src/audio/index.js in main.js');
    }
    return window.__renderDemoAudioWav(dur, 48000);
  }, DURATION);

  fs.writeFileSync(AUDIO_WAV, Buffer.from(audioResult.base64, 'base64'));
  console.log(
    `[render-demo] Wrote ${AUDIO_WAV} (${(audioResult.byteLength / 1024 / 1024).toFixed(2)} MB, ${audioResult.bpm} BPM)`
  );

  // Verify window.__show.seek exists
  const hasSeek = await page.evaluate(() => typeof window.__show?.seek === 'function');
  if (!hasSeek) {
    throw new Error('window.__show.seek(sec) is missing on /?demo=1 route.');
  }

  const cdp = await context.newCDPSession(page);
  const ffmpeg = runFfmpegEncode(20, AUDIO_WAV, OUT_MP4);
  const ffmpegDone = new Promise((resolve, reject) => {
    ffmpeg.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
    ffmpeg.on('error', reject);
  });

  const t0 = Date.now();
  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const sec = frame / FPS;
    await page.evaluate(async (t) => {
      window.__show.seek(t);
      await new Promise((r) => requestAnimationFrame(r));
    }, sec);

    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      optimizeForSpeed: true,
    });
    const buf = Buffer.from(data, 'base64');

    if (STILL_FRAMES.has(frame)) {
      fs.writeFileSync(path.join(STILLS_DIR, STILL_FRAMES.get(frame)), buf);
    }

    if (!ffmpeg.stdin.write(buf)) {
      await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
    }

    if (frame % 180 === 0 || frame === TOTAL_FRAMES - 1) {
      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      const pct = (((frame + 1) / TOTAL_FRAMES) * 100).toFixed(1);
      console.log(`[render-demo] Frame ${frame + 1}/${TOTAL_FRAMES} (${pct}%) t=${sec.toFixed(2)}s elapsed=${elapsed}s`);
    }
  }

  ffmpeg.stdin.end();
  await ffmpegDone;
  await browser.close();

  await reencodeIfTooLarge(OUT_MP4);

  const finalSize = fs.statSync(OUT_MP4).size;
  console.log(`[render-demo] DONE -> ${OUT_MP4} (${(finalSize / 1024 / 1024).toFixed(2)} MB)`);
  if (consoleErrors.length > 0) {
    console.warn(`[render-demo] Console errors during capture (${consoleErrors.length}):`, consoleErrors.slice(0, 10));
  } else {
    console.log('[render-demo] Zero console errors during capture!');
  }
}

main().catch((err) => {
  console.error('[render-demo] FATAL:', err);
  process.exit(1);
});

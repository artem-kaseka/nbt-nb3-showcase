// Visual & runtime QA script across desktop (1440x900), mobile (390x844), reduced motion, and demo route.
// Captures screenshots to demo/qa/ and reports console errors, broken images, overflow, and external CDN leaks.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = '/home/artem/.t3/projects/nbt-nb3-showcase';
const QA_DIR = path.join(ROOT, 'demo', 'qa');
const BASE_URL = process.env.QA_URL || 'http://127.0.0.1:5311';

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

async function auditPage(browser, name, url, viewport, reducedMotion = false, scrollSteps = []) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();

  const errors = [];
  const externalRequests = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('request', (req) => {
    const u = req.url();
    if (u.startsWith('http://') || u.startsWith('https://')) {
      if (!u.startsWith('http://127.0.0.1:5311') && !u.startsWith('http://localhost:5311')) {
        externalRequests.push(u);
      }
    }
  });

  await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    if (window.__show?.ready) await window.__show.ready;
  });
  await page.waitForTimeout(350);

  const metrics = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    const brokenImgs = imgs
      .filter((i) => !i.complete || i.naturalWidth === 0)
      .map((i) => i.getAttribute('src'));
    const overflowX = document.documentElement.scrollWidth - window.innerWidth;
    const fontsLoaded = Array.from(document.fonts)
      .filter((f) => f.status === 'loaded')
      .map((f) => `${f.family}:${f.weight}`);
    const bodyHeight = document.documentElement.scrollHeight;
    return {
      imgCount: imgs.length,
      brokenImgs,
      overflowX,
      bodyHeight,
      fontsLoaded: [...new Set(fontsLoaded)],
    };
  });

  await page.screenshot({ path: path.join(QA_DIR, `${name}-top.png`) });

  for (const step of scrollSteps) {
    if (typeof step.t === 'number') {
      await page.evaluate(async (sec) => {
        if (window.__show?.seek) window.__show.seek(sec);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }, step.t);
    } else if (typeof step.frac === 'number') {
      await page.evaluate((f) => {
        const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo(0, Math.round(max * f));
      }, step.frac);
      await page.waitForTimeout(400);
    }
    await page.screenshot({ path: path.join(QA_DIR, `${name}-${step.label}.png`) });
  }

  await context.close();
  return { name, errors, externalRequests, metrics };
}

async function main() {
  fs.mkdirSync(QA_DIR, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    executablePath: findChromium(),
    args: [
      '--no-sandbox',
      '--ignore-gpu-blocklist',
      '--enable-webgl',
      '--use-gl=angle',
      '--enable-gpu',
      '--enable-unsafe-swiftshader',
    ],
  });

  const results = [];
  results.push(
    await auditPage(
      browser,
      'desktop-1440',
      BASE_URL,
      { width: 1440, height: 900 },
      false,
      [
        { frac: 0.14, label: 'act1-split' },
        { frac: 0.30, label: 'act2-lift' },
        { frac: 0.48, label: 'act3-relight' },
        { frac: 0.68, label: 'act4-edits' },
        { frac: 0.85, label: 'act5-moji' },
        { frac: 1.0, label: 'finale' },
      ]
    )
  );

  results.push(
    await auditPage(
      browser,
      'mobile-390',
      BASE_URL,
      { width: 390, height: 844 },
      false,
      [
        { frac: 0.30, label: 'act2-lift' },
        { frac: 0.68, label: 'act4-edits' },
        { frac: 1.0, label: 'finale' },
      ]
    )
  );

  results.push(
    await auditPage(
      browser,
      'reduced-motion',
      BASE_URL,
      { width: 1440, height: 900 },
      true,
      [{ frac: 0.5, label: 'mid' }]
    )
  );

  results.push(
    await auditPage(
      browser,
      'demo-1080p',
      `${BASE_URL}/?demo=1&t=0`,
      { width: 1920, height: 1080 },
      false,
      [
        { t: 1.6, label: 't01-6-cold-lift' },
        { t: 2.82, label: 't02-8-punch-split' },
        { t: 5.0, label: 't05-0-split' },
        { t: 7.82, label: 't07-8-punch-relight' },
        { t: 12.0, label: 't12-0-relight-dusk' },
        { t: 16.8, label: 't16-8-edits-uk' },
        { t: 24.0, label: 't24-0-same-moji' },
        { t: 35.0, label: 't35-0-credits' },
      ]
    )
  );

  await browser.close();
  console.log(JSON.stringify(results, null, 2));
}

main().catch((err) => {
  console.error('[qa-inspect] FATAL:', err);
  process.exit(1);
});

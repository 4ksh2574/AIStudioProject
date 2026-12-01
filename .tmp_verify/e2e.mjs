import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const OUT_DIR = '.tmp_verify/screenshots';
fs.mkdirSync(OUT_DIR, { recursive: true });

const BASE_URL = 'http://localhost:3000';

async function runDesktopFlow(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('#stage-creator');
  await page.waitForTimeout(450);

  // Verify cute defaults are active in Studio
  const lightAttr = await page.getAttribute('html', 'data-light-world');
  if (lightAttr !== 'true') throw new Error(`Expected data-light-world='true', got ${lightAttr}`);

  await page.screenshot({ path: path.join(OUT_DIR, '01-studio-desktop.png') });

  // Fill sample with small age=4 so we can pop all balloons cleanly
  await page.click('#btn-fill-sample');
  await page.fill('#input-age', '3');
  await page.click('#btn-create-link');
  await page.waitForSelector('#btn-launch-preview');
  await page.click('#btn-launch-preview');

  // Stage 1: Balloons
  await page.waitForSelector('#stage-balloons');
  await page.waitForTimeout(1250); // wait for prelude veil fade
  await page.screenshot({ path: path.join(OUT_DIR, '02-balloons-desktop.png') });

  // Pop balloons by probing grid points on canvas until pinata appears
  for (let round = 0; round < 3; round++) {
    const stillBalloons = await page.locator('#stage-balloons').isVisible().catch(() => false);
    if (!stillBalloons) break;
    for (let y = 180; y <= 650; y += 70) {
      for (let x = 180; x <= 1260; x += 110) {
        const visible = await page.locator('#stage-balloons').isVisible().catch(() => false);
        if (!visible) break;
        await page.mouse.click(x, y);
        await page.waitForTimeout(35);
      }
    }
  }

  // Fallback if one balloon evaded grid: query #balloon-count-num and tap around center
  await page.waitForSelector('#minigame-pinata', { timeout: 12000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, '03-pinata-desktop.png') });

  // Hit pinata 5 times
  for (let i = 0; i < 5; i++) {
    await page.click('#pinata-target-btn');
    await page.waitForTimeout(120);
  }

  // Stage 2: Cake
  await page.waitForSelector('#stage-cake', { timeout: 6000 });
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT_DIR, '04-cake-desktop.png') });

  const candleBtns = page.locator('.candle-tap-btn');
  const candleCount = await candleBtns.count();
  for (let i = 0; i < candleCount; i++) {
    await candleBtns.nth(i).click();
    await page.waitForTimeout(120);
  }

  // Stage 3: Pull-cord
  await page.waitForSelector('#stage-pullcord', { timeout: 6000 });
  await page.waitForSelector('#btn-cord-pull', { timeout: 5000 });
  await page.screenshot({ path: path.join(OUT_DIR, '05-pullcord-desktop.png') });
  await page.click('#btn-cord-pull');

  // Mini-game 2: Lantern Rush
  await page.waitForSelector('#minigame-lanterns', { timeout: 6000 });
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT_DIR, '06-lanterns-desktop.png') });
  await page.click('#btn-skip-lanterns');

  // Stage 4: Gift Box & Pink Heart Wax Seal
  await page.waitForSelector('#stage-gift', { timeout: 6000 });
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT_DIR, '07-gift-desktop.png') });

  await page.click('#wax-seal-btn');
  await page.waitForTimeout(120);
  await page.click('#wax-seal-btn');
  await page.waitForTimeout(200);
  await page.click('#ribbon-pull-handle');

  // Stage 5: Card Reveal & Scratch-Off
  await page.waitForSelector('#stage-card', { timeout: 6000 });
  await page.waitForTimeout(1500); // wait for card unfold
  await page.screenshot({ path: path.join(OUT_DIR, '08-card-desktop.png') });
  await page.click('#btn-reveal-scratch');
  await page.waitForTimeout(200);
  await page.click('#btn-fireworks-finale');
  await page.waitForTimeout(450);

  // Test switching back to Studio and selecting Observatory (dark world)
  await page.click('#btn-create-own');
  await page.waitForSelector('#stage-creator');
  await page.click('button[data-world="observatory"]');
  await page.waitForTimeout(200);
  const darkAttr = await page.getAttribute('html', 'data-light-world');
  if (darkAttr !== 'false') throw new Error(`Expected data-light-world='false' on observatory, got ${darkAttr}`);
  await page.fill('#input-name', 'Aria');
  await page.fill('#input-age', '2');
  await page.fill('#input-msg', 'Happy Birthday!');
  await page.fill('#input-from', 'Elena');
  await page.click('#btn-create-link');
  await page.waitForSelector('#btn-launch-preview');
  await page.click('#btn-launch-preview');
  await page.waitForSelector('#stage-balloons');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT_DIR, '09-observatory-dark-check.png') });

  if (errors.length) {
    throw new Error(`Desktop console/page errors:\n${errors.join('\n')}`);
  }
  await context.close();
}

async function runMobileCheck(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('#stage-creator');
  await page.waitForTimeout(350);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  if (overflow) throw new Error('Mobile horizontal overflow detected in Studio');
  await page.screenshot({ path: path.join(OUT_DIR, '10-studio-mobile.png') });

  await page.click('#btn-fill-sample');
  await page.click('#btn-create-link');
  await page.waitForSelector('#btn-launch-preview');
  await page.click('#btn-launch-preview');
  await page.waitForSelector('#stage-balloons');
  await page.waitForTimeout(1250);

  // Verify PartyDock fits within mobile viewport cleanly
  const dockBounds = await page.locator('#btn-cannon-right').boundingBox();
  if (!dockBounds || dockBounds.x + dockBounds.width > 390) {
    throw new Error(`Mobile PartyDock overflow: ${JSON.stringify(dockBounds)}`);
  }
  await page.screenshot({ path: path.join(OUT_DIR, '11-balloons-mobile.png') });

  if (errors.length) {
    throw new Error(`Mobile errors:\n${errors.join('\n')}`);
  }
  await context.close();
}

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader'],
});
try {
  await runDesktopFlow(browser);
  await runMobileCheck(browser);
  console.log('E2E PASS: All cute kawaii stages & responsive checks succeeded');
} finally {
  await browser.close();
}

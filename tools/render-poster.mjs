// Renders the 3D cutaway's wide view to src/assets/explainer-poster.png.
// The poster shows before WebGL is ready, without JS, and without WebGL.
// Usage: npm run build && npm run preview, then
//   node tools/render-poster.mjs [url] [path-to-playwright]
import { fileURLToPath } from 'node:url';
const url = process.argv[2] || 'http://localhost:4321/';
const pw = process.argv[3] || 'playwright';
const { chromium } = await import(pw);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(() => document.querySelector('#how-it-works')?.scrollIntoView());
await page.waitForSelector('[data-scene-host][data-ready]', { timeout: 20000 });
await page.addStyleTag({ content: '.pin{visibility:hidden!important}.how__stage::before{display:none!important}.how__poster{display:none!important}html,body,main,.how{background:transparent!important}' });
await page.waitForTimeout(1200);
const host = await page.$('[data-scene-host]');
await host.screenshot({ omitBackground: true, path: fileURLToPath(new URL('../src/assets/explainer-poster.png', import.meta.url)) });
await browser.close();
console.log('poster written');

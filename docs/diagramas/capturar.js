// Convierte los diagramas HTML de esta carpeta en imágenes PNG para el README (docs/img/).
// Uso (desde tests/, que ya tiene Playwright):  node ../docs/diagramas/capturar.js
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), __dirname] }));

const DIAGRAMAS = ['arquitectura', 'datos', 'construccion'];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 200 }, deviceScaleFactor: 2 });
  for (const name of DIAGRAMAS) {
    await page.goto(pathToFileURL(path.join(__dirname, name + '.html')).href);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const out = path.join(__dirname, '..', 'img', name + '.png');
    await page.screenshot({ path: out, fullPage: true });
    console.log('listo:', out);
  }
  await browser.close();
})();

// Pruebas rápidas de Hércules con Playwright (Chromium sin ventana).
// Uso:  cd tests && npm install && npx playwright install chromium && npm test
// Antes: python build.py  (genera pwa/ y apk/)
const fs = require('fs');
const http = require('http');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const seed = require('./seed.js');

const ROOT = path.resolve(__dirname, '..');
let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✔' : '✘'} ${msg}`); if (!cond) fails++; };

// Servidor local para la app web (pwa/), como cuando se publica
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
function serve() {
  const dir = path.join(ROOT, 'pwa');
  const srv = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.join(dir, rel);
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

async function open(browser, { url, data = null, init = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 860 }, isMobile: true, hasTouch: true, locale: 'es-CO', timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  // Anota cualquier cosa que bloquee la política de seguridad
  await ctx.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)); });
  if (init) await ctx.addInitScript(init);
  if (data) await ctx.addInitScript(d => { if (!sessionStorage.getItem('s')) { localStorage.clear(); localStorage.setItem('hierro.v1', d); sessionStorage.setItem('s', '1'); } }, JSON.stringify(data));
  const page = await ctx.newPage();
  page.errs = [];
  page.on('pageerror', e => page.errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_|fonts/.test(m.text())) page.errs.push(m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await page.goto(url);
  await page.waitForTimeout(2200); // pantalla de carga
  return { ctx, page };
}

(async () => {
  const srv = await serve();
  const WEB = `http://127.0.0.1:${srv.address().port}/`;
  const APK = pathToFileURL(path.join(ROOT, 'apk', 'index.html')).href;
  const browser = await chromium.launch();

  // 1) Datos: ejercicios, músculos y demostraciones
  {
    const { ctx, page } = await open(browser, { url: WEB });
    const r = await page.evaluate(() => {
      const ids = BUILTIN_EXERCISES.map(e => e.id);
      const sinDemo = ids.filter(id => !DEMOS[id]);
      const sinTexto = ids.filter(id => DEMOS[id] && !(DEMOS[id].how && DEMOS[id].how.s && DEMOS[id].how.s.length === 3 && DEMOS[id].how.tip));
      const sinMusculos = ids.filter(id => !EX_MUSCLES[id]);
      const conNaN = [];
      for (const id of ids) if (DEMOS[id]) for (const t of [0, 0.4, 0.9, 1.5, 2.2, 3.1]) if (/NaN/.test(demoSvg(id, t))) { conNaN.push(id); break; }
      const mezcla = Object.entries(DEMOS).filter(([, d]) => d.k && d.k.length > 1 && d.k.slice(1).some(k => Object.keys(k).some(x => !(x in d.k[0])))).map(([id]) => id);
      const repetidos = ids.length - new Set(ids).size;
      const poleaAntebrazo = BUILTIN_EXERCISES.filter(e => e.m === 'antebrazos' && e.e === 'polea').length;
      return { n: ids.length, sinDemo, sinTexto, sinMusculos, conNaN, mezcla, repetidos, poleaAntebrazo };
    });
    ok(r.repetidos === 0, `${r.n} ejercicios, sin ids repetidos`);
    ok(!r.sinDemo.length, `todos tienen demostración ${r.sinDemo.join(', ')}`);
    ok(!r.sinTexto.length, `todos tienen 3 pasos y un consejo ${r.sinTexto.join(', ')}`);
    ok(!r.sinMusculos.length, `todos tienen músculos ${r.sinMusculos.join(', ')}`);
    ok(!r.conNaN.length, `las animaciones calculan bien ${r.conNaN.join(', ')}`);
    ok(!r.mezcla.length, `los fotogramas usan las mismas claves ${r.mezcla.join(', ')}`);
    ok(r.poleaAntebrazo >= 4, `hay ${r.poleaAntebrazo} ejercicios de antebrazo en polea`);
    await ctx.close();
  }

  // 2) Navegación por todas las pantallas
  {
    const { ctx, page } = await open(browser, { url: WEB, data: seed() });
    for (const tab of ['home', 'routines', 'history', 'progress', 'body']) {
      await page.click(`.tab[data-tab="${tab}"]`); await page.waitForTimeout(150);
    }
    await page.click('.tab[data-tab="progress"]');
    await page.click('[data-a="ex-open"][data-id="press-banca"]'); await page.waitForTimeout(500);
    ok(await page.$('.howto .demo-svg') !== null, 'el detalle muestra "Cómo se hace"');
    await page.click('.tab[data-tab="home"]'); await page.click('.top [data-a="settings"]');
    ok((await page.textContent('.top h1')) === 'Ajustes', 'abre Ajustes');
    ok(!page.errs.length, `sin errores al navegar ${page.errs.join(' | ')}`);
    ok(!(await page.evaluate(() => window.__csp)).length, `la política de seguridad no bloquea nada de la app ${(await page.evaluate(() => window.__csp)).join(' | ')}`);
    await ctx.close();
  }

  // 2b) Botón atrás en la web instalada: sin entradas sobrantes en el historial
  {
    const { ctx, page } = await open(browser, { url: WEB, data: seed() });
    const st = () => page.url() !== WEB ? { fuera: true } : page.evaluate(() => ({ tab: ui.tab, stack: ui.stack.length, sheets: sheets.length, wo: !!(W && W.open), state: history.state }));
    const atras = async () => { await page.goBack(); await page.waitForTimeout(200); };
    // Una hoja cerrada con la ✕ no deja entrada: luego atrás vuelve de la pestaña a Inicio
    await page.evaluate(() => openSheet({ title: 'Prueba', body: 'x' })); await page.waitForTimeout(100);
    await page.click('.scrim [data-a="sheet-close"]'); await page.waitForTimeout(200);
    ok((await st()).state === null, 'cerrar una hoja con la ✕ no deja una entrada en el historial');
    await page.click('.tab[data-tab="routines"]'); await page.waitForTimeout(200);
    await atras();
    let s = await st();
    ok(s.tab === 'home' && page.url() === WEB, `atrás vuelve de otra pestaña a Inicio (${s.tab})`);
    // Una vista abierta y cerrada con su flecha tampoco deja entrada
    await page.click('.tab[data-tab="progress"]');
    await page.click('[data-a="ex-open"][data-id="press-banca"]'); await page.waitForTimeout(300);
    await page.click('.top [data-a="back"]'); await page.waitForTimeout(200);
    await atras();
    s = await st();
    ok(s.tab === 'home' && s.stack === 0 && page.url() === WEB, `atrás después de cerrar una vista vuelve a Inicio (${s.tab}, ${s.stack})`);
    // Atrás cierra lo de arriba, un paso a la vez: hoja, vista y pestaña
    await page.click('.tab[data-tab="progress"]');
    await page.click('[data-a="ex-open"][data-id="press-banca"]'); await page.waitForTimeout(300);
    await page.evaluate(() => { openSheet({ title: 'Uno', body: 'x' }); openSheet({ title: 'Dos', body: 'x' }); }); await page.waitForTimeout(100);
    await atras(); s = await st();
    ok(s.sheets === 1 && s.stack === 1, `atrás cierra solo la hoja de arriba (${s.sheets} hojas)`);
    await atras(); s = await st();
    ok(s.sheets === 0 && s.stack === 1, 'atrás cierra la segunda hoja');
    await atras(); s = await st();
    ok(s.stack === 0 && s.tab === 'progress', 'atrás cierra la vista');
    await atras(); s = await st();
    ok(s.tab === 'home' && page.url() === WEB, 'atrás vuelve a Inicio sin salir de la app');
    ok(s.state === null, 'en Inicio, sin nada abierto, no quedan entradas de la app en el historial');
    // El entreno: minimizarlo con su botón no deja entrada; atrás lo minimiza
    if (page.url() !== WEB) await page.goto(WEB);
    await page.click('.tab[data-tab="routines"]');
    await page.click('[data-a="start-rt"] >> nth=0'); await page.waitForTimeout(300);
    await page.click('#layer [data-a="wo-min"]'); await page.waitForTimeout(200);
    await atras(); s = await st();
    ok(s.tab === 'home' && !s.wo && page.url() === WEB, `minimizar el entreno no deja entrada sobrante (${s.tab})`);
    await page.click('#live'); await page.waitForTimeout(300);
    await atras(); s = await st();
    ok(!s.wo && page.url() === WEB, 'atrás minimiza el entreno');
    // Recargar con algo abierto: la app quita la entrada que quedó
    await page.evaluate(() => openSheet({ title: 'Prueba', body: 'x' })); await page.waitForTimeout(100);
    await page.reload(); await page.waitForTimeout(2400);
    ok((await st()).state === null, 'al recargar sin nada abierto, no queda la entrada anterior');
    ok(!page.errs.length, `sin errores con el botón atrás ${page.errs.join(' | ')}`);
    await ctx.close();
  }

  // 3) Entreno completo
  {
    const { ctx, page } = await open(browser, { url: WEB, data: seed() });
    const before = await page.evaluate(() => workouts().length);
    await page.click('.tab[data-tab="routines"]');
    await page.click('[data-a="start-rt"] >> nth=0'); await page.waitForTimeout(300);
    await page.locator('#layer [data-a="set-done"]').nth(0).click();
    await page.click('[data-a="rest-skip"]');
    await page.locator('#layer [data-a="set-done"]').nth(1).click();
    await page.click('[data-a="rest-skip"]');
    // Cuando se borra el entreno en curso, el terminado ya debe estar guardado
    await page.evaluate(() => { const id = ACTIVE.id, del = store.del; store.del = k => { if (k === LS_ACTIVE) window.__orden = (localStorage.getItem(LS_KEY) || '').includes(`"${id}"`); del(k); }; });
    await page.click('#layer [data-a="wo-finish"]'); await page.click('.scrim [data-r="1"]'); await page.waitForTimeout(300);
    const after = await page.evaluate(() => workouts().length);
    ok(after === before + 1, 'terminar un entreno lo guarda en el historial');
    ok(await page.evaluate(() => window.__orden) === true, 'el entreno se guarda antes de borrar el entreno en curso');
    ok(!page.errs.length, `sin errores en el entreno ${page.errs.join(' | ')}`);
    await ctx.close();
  }

  // 4) Seguridad: copias importadas, CSV y código inyectado
  {
    const { ctx, page } = await open(browser, { url: WEB, data: seed() });
    const r = await page.evaluate(() => {
      // Una copia propia no pierde nada al pasar por la revisión
      const mine = cleanBackup(JSON.parse(JSON.stringify(exportData())));
      const intacta = KINDS.every(k => mine[k].length === live(k).length) && mine.skipped === 0;
      // Una copia maliciosa
      const bad = cleanBackup(JSON.parse(`{"app":"hierro","settings":{"unit":"<img src=x>","theme":"dark"},
        "wo":[{"id":"__proto__","start":1},{"id":"ok1","start":1,"end":2,"name":"a","items":[{"ex":"x\\"><b>","sets":[]},{"ex":"press-banca","sets":[{"w":"<b>","r":5}]}]}],
        "rt":[{"id":"x\\" onmouseover=\\"alert(1)","name":"a"}],
        "ex":[{"id":"c-1","n":"<b>x</b>","m":"<script>","e":"?","t":"zz","__proto__":{"polluted":1}}],
        "bw":[{"id":"b1","date":"2026-01-01","w":"80"}]}`));
      importData(bad, false);
      return {
        intacta,
        sinProto: !Object.prototype.hasOwnProperty.call(S.wo, '__proto__') && ({}).polluted === undefined,
        wo: bad.wo.length, woItems: bad.wo[0].items.length, peso: bad.wo[0].items[0].sets[0].w,
        rt: bad.rt.length, exM: bad.ex[0].m, exT: bad.ex[0].t, bw: bad.bw.length,
        unidad: bad.settings.unit, tema: bad.settings.theme, saltados: bad.skipped,
        noCopia: cleanBackup({ hola: 1 }) === null && cleanBackup([1, 2]) === null,
        csv: csvCell('=HYPERLINK("x")').startsWith(`"'=`) && csvCell('-5') === '"-5"' && csvCell('Pierna') === '"Pierna"'
      };
    });
    ok(r.intacta, 'una copia propia pasa la revisión sin perder nada');
    ok(r.sinProto && r.wo === 1 && r.woItems === 1 && r.peso === 0 && r.rt === 0 && r.bw === 0 && r.saltados === 3, 'la importación descarta registros dañados o peligrosos');
    ok(r.exM === 'otro' && r.exT === 'w' && r.unidad === undefined && r.tema === 'dark', 'la importación solo acepta valores conocidos');
    ok(r.noCopia, 'rechaza archivos que no son copias');
    ok(r.csv, 'el CSV no deja pasar fórmulas');
    const inj = await page.evaluate(() => {
      const s = document.createElement('script'); s.textContent = 'window.__pwned = 1'; document.body.appendChild(s);
      const d = document.createElement('div'); d.innerHTML = '<img src="x" onerror="window.__pwned = 2">'; document.body.appendChild(d);
      return new Promise(res => setTimeout(() => res(window.__pwned), 300));
    });
    ok(inj === undefined, 'la política de seguridad bloquea código inyectado');
    await ctx.close();
  }

  // 5) Aviso de copia de seguridad en Inicio
  {
    const { ctx, page } = await open(browser, { url: WEB, data: seed() });
    ok(await page.$('#view [data-a="backup-drive"]') !== null, 'Inicio recuerda hacer una copia');
    await page.click('#view [data-a="backup-later"]'); await page.waitForTimeout(200);
    ok(await page.$('#view [data-a="backup-drive"]') === null, '"Más tarde" oculta el aviso');
    ok(!page.errs.length, `sin errores en el aviso ${page.errs.join(' | ')}`);
    await ctx.close();
  }

  // 6) Tipos de serie: aproximación, top set y back-off
  {
    const { ctx, page } = await open(browser, { url: WEB, data: seed() });
    // Rutina con series detalladas desde el editor
    await page.click('.tab[data-tab="routines"]');
    await page.evaluate(() => push({ v: 'routine', id: 'r1' })); await page.waitForTimeout(200);
    await page.click('[data-a="rt-plan"][data-k="0"]'); await page.waitForTimeout(200);
    const rowsOf = () => page.evaluate(() => S.rt.r1.items[0].plan.rows.map(x => `${x.k}:${x.n}x${x.r}@${x.w}/${x.rest}`).join(' '));
    ok(await rowsOf() === 'warm:2x5@undefined/60 top:1x6-8@undefined/180 back:3x6-8@undefined/120', `al activar las series detalladas propone A, T y B (${await rowsOf()})`);
    const f = (row, fld, v) => page.fill(`[data-i="rt-p"][data-row="${row}"][data-f="${fld}"][data-k="0"]`, v);
    await f(0, 'w', '40'); await f(1, 'r', '3'); await f(1, 'w', '80'); await f(2, 'n', '2'); await f(2, 'r', '6'); await f(2, 'rest', '');
    const ROWS = 'warm:2x5@40/60 top:1x3@80/180 back:2x6@undefined/undefined';
    const plan = await page.evaluate(() => S.rt.r1.items[0].sets);
    ok(await rowsOf() === ROWS && plan === 3, 'el editor guarda cada fila con sus series, reps, peso y descanso');
    // Filas: añadir, cambiar el tipo, mover y quitar
    await page.click('[data-a="rt-row-add"][data-k="0"]'); await page.waitForTimeout(100);
    await page.click('[data-a="rt-row-kind"][data-k="0"][data-row="3"]'); await page.waitForTimeout(100);
    const added = await rowsOf();
    ok(added === ROWS + ' :2x6@undefined/undefined', `"Añadir fila" copia la última y la letra cambia el tipo (${added})`);
    await page.click('[data-a="rt-row-mv"][data-k="0"][data-row="3"][data-dir="-1"]'); await page.waitForTimeout(100);
    const moved = await rowsOf();
    await page.click('[data-a="rt-row-rm"][data-k="0"][data-row="2"]'); await page.waitForTimeout(100);
    ok(moved.split(' ')[2].startsWith(':') && await rowsOf() === 'warm:2x5@40/60 top:1x3@80/180 back:2x6@undefined/undefined', `las filas se pueden mover y quitar (${await rowsOf()})`);
    ok(await rowsOf() === ROWS, 'cada fila guarda su propio peso y descanso');
    // Cambiar entre series simples y detalladas no borra los datos de ninguno de los dos modos
    await page.click('[data-a="rt-plan"][data-k="0"]'); await page.waitForTimeout(150);
    const simple = await page.evaluate(() => { const it = S.rt.r1.items[0]; return `${it.sets}/${it.reps}/${!!it.plan}`; });
    ok(simple === '4/6-8/false', `al volver a series simples recupera las series y reps de antes (${simple})`);
    await page.fill('[data-i="rt-f"][data-f="sets"][data-k="0"]', '5');
    await page.click('[data-a="rt-plan"][data-k="0"]'); await page.waitForTimeout(150);
    const back = await rowsOf();
    ok(back === ROWS, `al volver a series detalladas recupera peso, reps y descanso (${back})`);
    await page.click('[data-a="rt-plan"][data-k="0"]'); await page.waitForTimeout(150);
    const simple2 = await page.evaluate(() => { const it = S.rt.r1.items[0]; return `${it.sets}/${it.reps}`; });
    await page.click('[data-a="rt-plan"][data-k="0"]'); await page.waitForTimeout(150);
    ok(simple2 === '5/6-8', `los cambios en series simples también se conservan (${simple2})`);
    const kept = await page.evaluate(() => { const c = cleanBackup(JSON.parse(JSON.stringify(exportData()))); const it = c.rt.find(x => x.id === 'r1').items[0]; return !!(it.plan && it.savedSimple && it.savedSimple.sets === 5); });
    ok(kept, 'la copia de seguridad conserva los datos de ambos modos');
    // Al empezar, las series salen clasificadas y en orden
    await page.click('[data-a="start-rt"][data-id="r1"]'); await page.waitForTimeout(300);
    const kinds = await page.evaluate(() => ACTIVE.items[0].sets.map(setKind).join(','));
    ok(kinds === 'warm,warm,top,back,back', `el entreno arma A, A, T, B, B (${kinds})`);
    const sug = await page.evaluate(() => { const it = ACTIVE.items[0]; return it.sets.map(s => `${s.pw}/${s.pr}/${restOfSet(it, s)}`).join(' '); });
    ok(sug.startsWith('40/5/60 40/5/60 80/3/180 ') && sug.endsWith('/6/150'), `cada serie sugiere el peso, las reps y el descanso de su tipo (${sug})`);
    const labels = await page.$$eval('#layer .ex:first-of-type .set-n', b => b.map(x => x.textContent).join(''));
    ok(labels === 'AATBB', `las series se ven como A A T B B (${labels})`);
    // Tocar el número cambia el tipo: normal → A → T → B → normal
    const cyc = [];
    const sel = '#layer [data-a="set-kind"][data-k="1"][data-s="0"]';
    for (let i = 0; i < 4; i++) { await page.click(sel); cyc.push(await page.textContent(sel)); }
    ok(cyc.join(',') === 'A,T,B,1', `tocar el número rota los tipos (${cyc.join(',')})`);
    // Terminar guarda el tipo de cada serie
    for (let s = 0; s < 5; s++) { await page.locator(`#layer [data-a="set-done"][data-k="0"][data-s="${s}"]`).click(); const sk = await page.$('[data-a="rest-skip"]'); if (sk && await sk.isVisible()) await sk.click(); }
    await page.click('#layer [data-a="wo-finish"]'); await page.click('.scrim [data-r="1"]'); await page.waitForTimeout(300);
    const saved = await page.evaluate(() => { const w = workouts()[workouts().length - 1]; return w.items[0].sets.map(s => s.warm ? 'A' : s.k === 'top' ? 'T' : s.k === 'back' ? 'B' : 'N').join(''); });
    ok(saved === 'AATBB', `el entreno guardado conserva los tipos (${saved})`);
    const r = await page.evaluate(() => {
      const w = workouts()[workouts().length - 1];
      const chips = setChips(exById('press-banca'), w.items[0].sets);
      const back = cleanBackup(JSON.parse(JSON.stringify(exportData())));
      const bw = back.wo.find(x => x.id === w.id), br = back.rt.find(x => x.id === 'r1');
      const bad = cleanBackup({ app: 'hierro', wo: [{ id: 'z1', start: 1, items: [{ ex: 'press-banca', sets: [{ w: 1, r: 1, k: '<b>' }] }] }], rt: [{ id: 'z2', items: [{ ex: 'press-banca', plan: { t: { n: 99, r: 5 } } }, { ex: 'press-banca', plan: { rows: [{ k: '<b>', n: 3, r: 8, w: -1 }] } }] }] });
      return {
        chips: /k-top/.test(chips) && /k-back/.test(chips) && /k-warm/.test(chips),
        copia: bw.items[0].sets.map(s => s.k || (s.warm ? 'w' : '')).join(',') === 'w,w,top,back,back' && br.items[0].plan.rows[1].r === '3',
        malo: bad.wo[0].items[0].sets[0].k === undefined && JSON.stringify(bad.rt[0].items[0].plan) === '{"rows":[{"k":"top","n":0,"r":"5"}]}' && JSON.stringify(bad.rt[0].items[1].plan) === '{"rows":[{"k":"","n":3,"r":"8"}]}',
        prev: (() => { const it = makeItem('press-banca', { plan: S.rt.r1.items[0].plan }); return it.sets[2].prev && it.sets[2].prev.r === w.items[0].sets[2].r; })()
      };
    });
    ok(r.chips, 'el historial muestra A, T y B con su color');
    ok(r.copia, 'la copia de seguridad conserva los tipos y el plan');
    ok(r.malo, 'la importación limpia tipos y planes inválidos');
    ok(r.prev, '"Anterior" compara el top set con el top set de la vez pasada');
    ok(!page.errs.length, `sin errores con los tipos de serie ${page.errs.join(' | ')}`);
    await ctx.close();
  }

  // 6b) Plantilla "Entrenador Personal - Desarrollador" y planes del formato anterior
  {
    const data = seed();
    data.rt.r2.items[0].plan = { a: { n: 1, r: '5', w: 50 }, t: { n: 1, r: '3', w: 100, rest: 200 }, b: { n: 2, r: '8' } };
    const { ctx, page } = await open(browser, { url: WEB, data });
    const mig = await page.evaluate(() => S.rt.r2.items[0].plan.rows.map(x => `${x.k}:${x.n}x${x.r}@${x.w}/${x.rest}`).join(' '));
    ok(mig === 'warm:1x5@50/undefined top:1x3@100/200 back:2x8@undefined/undefined', `los planes del formato anterior se convierten a filas (${mig})`);
    await page.click('.tab[data-tab="routines"]');
    await page.click('[data-a="tpl"][data-id="ep-dev"]'); await page.waitForTimeout(200);
    await page.click('[data-tpl-ok]'); await page.waitForTimeout(300);
    const t = await page.evaluate(() => {
      const rts = routines().filter(r => /^Día/.test(r.name));
      const d1 = rts.find(r => r.name === 'Día 1: Empujes'), d2 = rts.find(r => r.name === 'Día 2: Tracciones');
      return {
        names: rts.map(r => `${r.name}[${r.days.join('')}]`).join(' | '), n: rts.reduce((a, r) => a + r.items.length, 0),
        pb: d1.items[0].plan.rows.map(x => `${x.k || 'E'}${x.n}×${x.r}@${x.w}/${x.rest}`).join(' '), sets: d1.items[0].sets, reps: d1.items[0].reps,
        remo: d2.items[0].ex, crunch: d2.items[6].plan.rows.map(x => `${x.k || 'E'}${x.n}×${x.r}@${x.w}`).join(' '), d1: d1.id
      };
    });
    ok(t.names === 'Día 1: Empujes[1] | Día 2: Tracciones[2] | Días 3 y 6: Pierna[36] | Día 5A: Empujes[5] | Día 5B: Tracciones[5]' && t.n === 32, `la plantilla añade 5 rutinas con 32 ejercicios (${t.names}, ${t.n})`);
    ok(t.pb === 'warm1×10@40/60 warm1×5@60/60 top1×5-8@74/180 back1×8-10@64/120' && t.sets === 2 && t.reps === '5-8', `press banca: 40×10, 60×5, top 74×5-8 y back-off 64×8-10 (${t.pb})`);
    ok(t.remo === 'remo-espalda-alta' && t.crunch === 'warm1×12@20 warm1×8@30 E4×10-20@50', `usa el remo para espalda alta y las series efectivas (${t.crunch})`);
    await page.evaluate(id => startWorkout(id), t.d1); await page.waitForTimeout(300);
    const w = await page.evaluate(() => { const it = ACTIVE.items[0]; return it.sets.map(s => `${KIND_TAG[setKind(s)] || 'N'}${s.pw}×${s.pr}/${restOfSet(it, s)}`).join(' '); });
    ok(w === 'A40×10/60 A60×5/60 T74×5/180 B64×8/120', `el entreno sale con cada serie de la plantilla (${w})`);
    ok(!page.errs.length, `sin errores con la plantilla ${page.errs.join(' | ')}`);
    await ctx.close();
  }

  // 7) Calculadora de discos: solo los discos disponibles
  {
    const { ctx, page } = await open(browser, { url: WEB, data: seed() });
    const side = t => page.evaluate(t => plateCalc(t).plates.map(p => p.w).join('+'), t);
    const d100 = await side(100), d75 = await side(75);
    ok(d100 === '20+20' && d75 === '20+5+2.5', `por defecto usa solo 20, 10, 5 y 2,5 kg (100 → ${d100}, 75 → ${d75})`);
    await page.click('.top [data-a="settings"]'); await page.click('[data-a="plates"]'); await page.waitForTimeout(200);
    await page.fill('.pc-in', '100');
    await page.click('.pc-av [data-pw="25"]'); await page.waitForTimeout(100);
    const txt = await page.textContent('.pc-out .plates-txt');
    ok(/Por lado: 25 \+ 10 \+ 5$/.test(txt.trim()), `activar el disco de 25 cambia el cálculo (${txt.trim()})`);
    await page.click('.pc-av [data-pw="25"]');
    await page.click('.pc-av [data-pw="1.25"]'); await page.fill('.pc-in', '97.5');
    const labels = await page.$$eval('.pc-out .plate', ps => ps.map(p => p.textContent).join(' '));
    const txt2 = (await page.textContent('.pc-out .plates-txt')).trim();
    ok(labels === '20 10 5 2,5 1,25' && txt2 === 'Por lado: 20 + 10 + 5 + 2,5 + 1,25', `todos los discos muestran su peso (${labels} | ${txt2})`);
    await page.click('.pc-av [data-pw="1.25"]');
    const saved = await page.evaluate(() => S.settings.platesKg.join(','));
    ok(saved === '20,10,5,2.5', `los discos elegidos quedan guardados (${saved})`);
    const clean = await page.evaluate(() => cleanSettings({ platesKg: [20, 7, '<b>', 5] }).platesKg.join(','));
    ok(clean === '20,5', 'la importación solo acepta discos que existen');
    ok(!page.errs.length, `sin errores en la calculadora ${page.errs.join(' | ')}`);
    await ctx.close();
  }

  // 8) Puente con Android (simulado)
  {
    const init = () => {
      window.__calls = []; window.__rem = null;
      window.HierroAndroid = {
        save: (n, m) => window.__calls.push('save:' + n + ':' + m), bars: d => window.__calls.push('bars:' + d), keepOn: o => window.__calls.push('keep:' + o),
        remind: (on, h, m, titles, done) => { window.__rem = { on, h, m, titles: titles.split('\n'), done }; }, askNotify: () => window.__calls.push('ask')
      };
    };
    const { ctx, page } = await open(browser, { url: APK, data: seed(), init });
    ok(await page.evaluate(() => window.hierroBack()) === false, 'atrás en Inicio sale de la app');
    await page.click('.tab[data-tab="progress"]');
    ok(await page.evaluate(() => window.hierroBack()) === true, 'atrás en otra pestaña vuelve a Inicio');
    await page.click('[data-a="settings"]'); await page.click('[data-a="export-json"]');
    let calls = await page.evaluate(() => window.__calls);
    ok(calls.some(c => c.startsWith('save:hercules-copia')), 'exportar usa el guardado de Android');
    ok(calls.includes('bars:false'), 'ajusta el color de las barras del sistema');
    await page.click('[data-a="backup-drive"]'); await page.click('.bk-go');
    calls = await page.evaluate(() => window.__calls);
    ok(calls.filter(c => c.startsWith('save:hercules-copia') && c.endsWith(':application/json')).length === 2, 'la copia en Drive abre el guardado de Android');
    const bk = await page.evaluate(() => { window.hierroSaved(true); return S.settings.bk; });
    ok(bk > Date.now() - 60000, 'guardar la copia anota la fecha de la última copia');
    // Recordatorios de entreno
    let rem = await page.evaluate(() => window.__rem);
    ok(rem && rem.on === false && rem.titles.length === 7, 'al abrir, la app pasa los recordatorios a Android (apagados)');
    await page.click('[data-a="tog"][data-k="rem"]'); await page.waitForTimeout(500);
    rem = await page.evaluate(() => window.__rem);
    calls = await page.evaluate(() => window.__calls);
    ok(calls.includes('ask') && rem.on === true && rem.h === 17 && rem.m === 0, 'activar los recordatorios pide permiso y programa las 5:00 p. m.');
    ok(rem.titles[1] === 'Hoy toca: Empuje' && rem.titles[0] === '' && /^\d{4}-\d{2}-\d{2}$/.test(rem.done), 'el aviso dice qué rutina toca cada día');
    await page.fill('[data-i="rem-time"]', '06:30'); await page.waitForTimeout(500);
    rem = await page.evaluate(() => window.__rem);
    ok(rem.h === 6 && rem.m === 30, 'cambiar la hora reprograma el aviso');
    ok(!page.errs.length, `sin errores en modo APK ${page.errs.join(' | ')}`);
    ok(!(await page.evaluate(() => window.__csp)).length, 'la política de seguridad no bloquea nada en el APK');
    await ctx.close();
  }

  // 7) Borrar datos, reemplazar con una copia y fallas de guardado
  {
    const { ctx, page } = await open(browser, { url: WEB, data: seed() });
    // Reemplazar deja solo lo de la copia, sin restos de lo anterior
    const rep = await page.evaluate(() => {
      importData(cleanBackup({ app: 'hierro', wo: [{ id: 'solo1', start: 1, end: 2, name: 'Único', items: [] }] }), true);
      const j = JSON.parse(localStorage.getItem(LS_KEY));
      return Object.keys(j.wo).length === 1 && !Object.keys(j.rt).length && !Object.keys(j.bw).length;
    });
    ok(rep, 'reemplazar con una copia no deja datos anteriores guardados');
    await ctx.close();
  }
  {
    const { ctx, page } = await open(browser, { url: WEB, data: seed() });
    const nombre = await page.evaluate(() => workouts()[0].name);
    await page.evaluate(() => { const r = live('rt')[0]; remove('rt', r.id); });
    await page.click('.top [data-a="settings"]'); await page.click('[data-a="wipe"]'); await page.click('.scrim [data-r="1"]'); await page.waitForTimeout(200);
    const j = await page.evaluate(() => JSON.parse(localStorage.getItem(LS_KEY)));
    ok(['ex', 'rt', 'wo', 'bw'].every(k => !Object.keys(j[k]).length) && !JSON.stringify(j).includes(nombre), 'borrar todos mis datos los quita de verdad del dispositivo');
    ok(!page.errs.length, `sin errores al borrar ${page.errs.join(' | ')}`);
    await ctx.close();
  }
  {
    const { ctx, page } = await open(browser, { url: WEB, data: seed() });
    const before = await page.evaluate(() => workouts().length);
    await page.click('.tab[data-tab="routines"]');
    await page.click('[data-a="start-rt"] >> nth=0'); await page.waitForTimeout(300);
    await page.locator('#layer [data-a="set-done"]').nth(0).click();
    await page.click('[data-a="rest-skip"]');
    await page.evaluate(() => { store.set = () => false; }); // el teléfono se quedó sin espacio
    await page.click('#layer [data-a="wo-finish"]'); await page.click('.scrim [data-r="1"]'); await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ n: workouts().length, activo: !!ACTIVE, abierto: W.open, aviso: ($('.toast') || {}).textContent || '' }));
    ok(r.n === before && r.activo && r.abierto && /No se pudo guardar el entreno/.test(r.aviso), 'si no hay espacio, el entreno sigue abierto y se avisa');
    const imp = await page.evaluate(() => { importData(cleanBackup({ app: 'hierro', wo: [] }), false); return $('.toast').textContent; });
    ok(/No se pudo guardar la copia/.test(imp), 'si no hay espacio, la importación avisa');
    ok(!page.errs.length, `sin errores sin espacio ${page.errs.join(' | ')}`);
    await ctx.close();
  }

  await browser.close();
  srv.close();
  console.log(fails ? `\n${fails} prueba(s) fallaron` : '\nTodo bien');
  process.exit(fails ? 1 : 0);
})();

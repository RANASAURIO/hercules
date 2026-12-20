// =====================================================================
// Entreno en curso / edición
// =====================================================================
let ACTIVE = null;   // entreno en curso (se guarda en el dispositivo)
let EDIT = null;     // copia de un entreno pasado mientras se edita
const W = { open: false };
const A_W = () => ACTIVE;
const cur = () => EDIT || ACTIVE;

function loadActive() { try { ACTIVE = JSON.parse(store.get(LS_ACTIVE) || 'null'); } catch (e) { ACTIVE = null; } }
let activeTimer;
function saveActive(immediate) {
  clearTimeout(activeTimer);
  const go = () => { if (ACTIVE) store.set(LS_ACTIVE, JSON.stringify(ACTIVE)); else store.del(LS_ACTIVE); };
  if (immediate) go(); else activeTimer = setTimeout(go, 250);
}
const persistW = () => { if (!EDIT) saveActive(); };
const restOf = it => it.rest === -1 ? 0 : (it.rest || S.settings.rest);
// Descanso después de una serie: el suyo (series detalladas de la rutina) o el del ejercicio
const restOfSet = (it, s) => s && s.rest != null ? s.rest : restOf(it);

function parseTime(s) {
  s = String(s || '').trim();
  if (!s) return NaN;
  if (s.includes(':')) { const [m, x] = s.split(':'); return (parseInt(m, 10) || 0) * 60 + (parseInt(x, 10) || 0); }
  return parseNum(s);
}

// opts: sets y reps (rutina simple), plan (rutina con series detalladas) o kinds (tipos de serie a repetir)
function makeItem(exId, opts = {}) {
  const last = lastSession(exId);
  const prevSets = last ? last.sets : [];
  let kinds;
  if (opts.plan) kinds = planKinds(opts.plan);
  else if (opts.kinds) kinds = opts.kinds.map(kind => ({ kind, reps: opts.reps || '' }));
  else if (!opts.sets && prevSets.some(s => setKind(s) === 'top' || setKind(s) === 'back')) kinds = prevSets.map(s => ({ kind: setKind(s), reps: '' }));
  else {
    const n = opts.sets || prevSets.filter(s => !s.warm).length || (exById(exId).t === 'c' ? 1 : 3);
    kinds = Array.from({ length: n }, () => ({ kind: '', reps: opts.reps || '' }));
  }
  const count = {}; let work = 0;
  const sets = kinds.map(({ kind, reps, w, rest }) => {
    const { p, ph } = prevFor(prevSets, kind, count[kind] = (count[kind] ?? -1) + 1, kind === 'warm' ? 0 : work++);
    const repsT = parseInt(String(reps).split(/[-–]/)[0], 10);
    // El peso y las reps de la rutina mandan; si no hay, se sugiere lo de la vez anterior
    const s = {
      w: '', r: '', done: false, warm: kind === 'warm', k: kind === 'top' || kind === 'back' ? kind : null,
      pw: w != null ? w : (ph ? ph.w : null), pr: !isNaN(repsT) && opts.plan ? repsT : (ph ? ph.r : (isNaN(repsT) ? null : repsT)), prev: p ? { w: p.w, r: p.r } : null
    };
    if (rest != null) s.rest = rest;
    return s;
  });
  return { ex: exId, rest: opts.rest || null, reps: opts.reps || '', plan: opts.plan || null, note: '', sets };
}
// "Objetivo 3 × 8-12" o, con series detalladas, "2 A × 5, 1 T × 3-5, 3 B × 8"
function targetText(it) {
  if (it.plan) return (normPlan(it.plan) || { rows: [] }).rows.filter(x => x.n).map(x => `${x.n}${KIND_TAG[x.k] ? ' ' + KIND_TAG[x.k] : ''}${x.r ? ` × ${esc(x.r)}` : ''}${x.w != null ? ` con ${fmtW(x.w)} ${wUnit()}` : ''}`).join(', ');
  return it.reps ? `${it.sets.filter(s => !s.warm).length} × ${esc(it.reps)}` : '';
}

function defaultName() {
  const h = new Date().getHours();
  return h < 12 ? 'Entreno de la mañana' : h < 19 ? 'Entreno de la tarde' : 'Entreno de la noche';
}

function startWorkout(rtId, fromWo) {
  if (ACTIVE) { toast('Ya tienes un entreno en curso'); openWorkout(); return; }
  const r = rtId ? S.rt[rtId] : null;
  let items = [];
  if (r) items = (r.items || []).map(it => makeItem(it.ex, { sets: it.sets, reps: it.reps, rest: it.rest, plan: it.plan || null }));
  else if (fromWo) items = (fromWo.items || []).map(it => makeItem(it.ex, { kinds: (it.sets || []).map(setKind) }));
  ACTIVE = { id: uid(), name: r ? r.name : fromWo ? fromWo.name : defaultName(), rid: r ? r.id : null, start: now(), items, note: '', rest: null };
  saveActive(true);
  openWorkout();
  if (!items.length) setTimeout(() => addExerciseToWorkout(), 250);
}

function openWorkout() {
  if (!cur()) return;
  W.open = true;
  if (STANDALONE) try { history.pushState({ w: 1 }, ''); } catch (e) {}
  renderWorkout();
  if (ACTIVE && !EDIT) keepAwake(true);
  renderLive();
}
function minimizeWorkout() {
  if (EDIT) { EDIT = null; }
  W.open = false;
  const l = $('#layer'); l.classList.add('hide'); l.innerHTML = '';
  keepAwake(false);
  renderRest();
  render();
}
A['wo-resume'] = () => openWorkout();
A['wo-min'] = () => minimizeWorkout();
document.addEventListener('click', e => { if (e.target.closest('#live')) openWorkout(); });

function prevLabel(ex, p) {
  if (!p) return '—';
  if (ex.t === 'w') return `${fmtW(p.w)}×${fmtN(p.r, 0)}`;
  if (ex.t === 'bw') return p.w ? `+${fmtW(p.w)}×${fmtN(p.r, 0)}` : `${fmtN(p.r, 0)}`;
  if (ex.t === 't') return clock(p.r || 0);
  if (ex.t === 'c') return `${fmtN(p.w || 0, 1)}/${fmtN(p.r || 0, 0)}′`;
  return '—';
}
const wInput = (ex, v) => v === '' || v == null ? '' : ex.t === 'c' ? fmtN(v, 2, false) : fmtN(roundDisp(toDisp(v)), 2, false);
const rInput = (ex, v) => v === '' || v == null ? '' : (ex.t === 't' && v >= 60 ? clock(v) : fmtN(v, 0, false));

function renderWorkout() {
  const w = cur();
  const layer = $('#layer');
  if (!w || !W.open) { layer.classList.add('hide'); return; }
  layer.classList.remove('hide');
  const edit = !!EDIT;
  const done = w.items.reduce((a, it) => a + it.sets.filter(s => s.done).length, 0);
  const tot = w.items.reduce((a, it) => a + it.sets.length, 0);
  const cards = w.items.map((it, ii) => {
    const ex = exById(it.ex);
    const cols = { w: [wUnit(), 'Reps'], bw: ['+' + wUnit(), 'Reps'], t: [null, 'Seg'], c: ['Km', 'Min'] }[ex.t] || [wUnit(), 'Reps'];
    let n = 0;
    const rows = it.sets.map((s, si) => {
      const kind = setKind(s), lbl = KIND_TAG[kind] || ++n;
      return `<tr class="set ${s.done ? 'done' : ''}">
        <td><button class="set-n ${kind ? 'k-' + kind : ''}" data-a="set-kind" data-k="${ii}" data-s="${si}" aria-label="Serie ${lbl}${kind ? ', ' + KIND_NAME[kind].toLowerCase() : ''}. Toca para cambiar el tipo: aproximación, top set o back-off">${lbl}</button></td>
        <td><button class="prev" data-a="set-prev" data-k="${ii}" data-s="${si}" aria-label="Copiar la vez anterior">${prevLabel(ex, s.prev)}</button></td>
        ${cols[0] ? `<td><input inputmode="decimal" enterkeyhint="next" autocomplete="off" data-i="set-w" data-k="${ii}" data-s="${si}" value="${esc(s.wt != null ? s.wt : wInput(ex, s.w))}" placeholder="${esc(s.pw != null ? wInput(ex, s.pw) : (ex.t === 'bw' ? '0' : ''))}" aria-label="${cols[0]} serie ${lbl}"></td>` : ''}
        <td><input inputmode="${ex.t === 't' ? 'text' : 'numeric'}" enterkeyhint="done" autocomplete="off" data-i="set-r" data-k="${ii}" data-s="${si}" value="${esc(s.rt != null ? s.rt : rInput(ex, s.r))}" placeholder="${esc(s.pr != null ? rInput(ex, s.pr) : '')}" aria-label="${cols[1]} serie ${lbl}"></td>
        <td><button class="ck" data-a="set-done" data-k="${ii}" data-s="${si}" aria-label="${s.done ? 'Desmarcar' : 'Marcar'} serie ${lbl}" aria-pressed="${s.done}">${IC('check')}</button></td></tr>`;
    }).join('');
    const tgt = targetText(it);
    const perSet = it.sets.some(s => s.rest != null);
    const sub = [tgt ? `Objetivo ${tgt}` : '', !edit ? (perSet ? 'descanso según el tipo de serie' : restOf(it) ? `descanso ${clock(restOf(it))}` : 'sin descanso') : ''].filter(Boolean).join(', ');
    return `<section class="ex" aria-label="${esc(ex.n)}">
      <div class="ex-h"><div class="grow"><button class="t" data-a="wo-ex-menu" data-k="${ii}">${esc(ex.n)}</button>${sub ? `<div class="s">${sub[0].toUpperCase() + sub.slice(1)}</div>` : ''}</div>
      <button class="icon-btn" data-a="wo-ex-menu" data-k="${ii}" aria-label="Opciones de ${esc(ex.n)}">${IC('more')}</button></div>
      ${it.showNote || it.note ? `<div class="ex-note"><input data-i="ex-note" data-k="${ii}" value="${esc(it.note || '')}" placeholder="Nota: agarre, asiento, sensaciones…" aria-label="Nota del ejercicio"></div>` : ''}
      <table class="sets"><thead><tr><th>Serie</th><th>Anterior</th>${cols[0] ? `<th>${cols[0]}</th>` : ''}<th>${cols[1]}</th><th><span class="sr">Hecha</span></th></tr></thead><tbody>${rows}</tbody></table>
      <div class="ex-f"><button class="btn" data-a="set-add" data-k="${ii}">${IC('plus')}Añadir serie</button>${it.sets.length ? `<button class="btn" style="flex:0 0 auto" data-a="set-rm" data-k="${ii}" aria-label="Quitar la última serie">${IC('x')}</button>` : ''}</div>
    </section>`;
  }).join('');

  const top = edit
    ? `<button class="icon-btn" data-a="wo-edit-cancel" aria-label="Cancelar edición">${IC('x')}</button><div class="clock"><div class="n" style="font-size:20px">Editando</div><div class="s">${fmtDate(w.start, { long: true })}</div></div><button class="btn primary sm" data-a="wo-edit-save">Guardar</button>`
    : `<button class="icon-btn" data-a="wo-min" aria-label="Minimizar entreno">${IC('down')}</button><div class="clock"><div class="n js-clock">${clock((now() - w.start) / 1000)}</div><div class="s">${done} de ${tot} series hechas</div></div><button class="btn primary sm" data-a="wo-finish">Terminar</button>`;

  const keep = document.activeElement && layer.contains(document.activeElement) ? document.activeElement : null;
  const kSel = keep && keep.dataset.i ? `[data-i="${keep.dataset.i}"][data-k="${keep.dataset.k || ''}"][data-s="${keep.dataset.s || ''}"]` : null;
  layer.innerHTML = `<div class="layer-inner"><div class="wo-top">${top}</div>
    <div class="wo-head"><input class="wo-name" data-i="wo-name" value="${esc(w.name)}" aria-label="Nombre del entreno" autocomplete="off">
    <div class="muted" style="font-size:14px">${edit ? 'Las series sin ✓ no se guardan.' : `Empezaste ${relDay(w.start)} a las ${fmtTime(w.start)}`}</div>
    <div class="muted" style="font-size:13px;margin-top:2px">Toca el número de una serie para marcarla como A (aproximación), T (top set) o B (back-off).</div></div>
    ${cards || '<div class="card empty" style="margin:12px"><h3>Entreno vacío</h3><p>Añade el primer ejercicio para empezar a registrar series.</p></div>'}
    <div class="wo-foot">
      <button class="btn primary block" data-a="wo-add-ex">${IC('plus')}Añadir ejercicio</button>
      <label class="field" style="margin:6px 0 0"><span>Notas del entreno</span><textarea class="input" data-i="wo-note" placeholder="Cómo te sentiste, sueño, energía…">${esc(w.note || '')}</textarea></label>
      ${edit ? '' : `<button class="btn ghost" style="color:var(--red)" data-a="wo-discard">Descartar entreno</button>`}
    </div></div>`;
  if (kSel) { const el = layer.querySelector(kSel.replace('[data-k=""]', '').replace('[data-s=""]', '')); if (el) el.focus({ preventScroll: true }); }
  renderRest();
}

// ---------- escritura ----------
function setAt(el) { const w = cur(); const it = w.items[+el.dataset.k]; return { w, it, s: it && it.sets[+el.dataset.s], ex: it && exById(it.ex) }; }
I['set-w'] = el => {
  const { s, ex } = setAt(el); if (!s) return;
  s.wt = el.value;
  const v = parseNum(el.value);
  s.w = isNaN(v) ? '' : (ex.t === 'c' ? v : fromDisp(v));
  persistW();
};
I['set-r'] = el => {
  const { s, ex } = setAt(el); if (!s) return;
  s.rt = el.value;
  const v = ex.t === 't' ? parseTime(el.value) : parseNum(el.value);
  s.r = isNaN(v) ? '' : Math.round(v);
  persistW();
};
I['wo-name'] = el => { cur().name = el.value; persistW(); };
I['wo-note'] = el => { cur().note = el.value; persistW(); };
I['ex-note'] = el => { cur().items[+el.dataset.k].note = el.value; persistW(); };

// ---------- series ----------
A['set-done'] = el => {
  primeAudio();
  const { it, s, ex } = setAt(el); if (!s) return;
  const ii = +el.dataset.k, si = +el.dataset.s;
  if (s.done) { s.done = false; persistW(); renderWorkout(); renderLive(); return; }
  if (s.r === '' || s.r == null) {
    if (s.pr != null) { s.r = s.pr; s.rt = null; }
    else { toast(ex.t === 't' ? 'Escribe los segundos' : ex.t === 'c' ? 'Escribe los minutos' : 'Escribe las repeticiones'); const inp = el.closest('tr').querySelector('[data-i="set-r"]'); inp && inp.focus(); return; }
  }
  if (s.w === '' || s.w == null) { s.w = s.pw != null ? s.pw : 0; s.wt = null; }
  s.done = true;
  // las siguientes series sin historial toman estos valores como sugerencia
  for (let j = si + 1; j < it.sets.length; j++) {
    const n = it.sets[j];
    if (n.done || n.prev) continue;
    if (n.w === '' && s.w) n.pw = s.w;
    if (n.r === '') n.pr = s.r;
  }
  persistW();
  buzz(25);
  if (!EDIT) startRest(ii, si);
  renderWorkout(); renderLive();
};
// Normal → A (aproximación) → T (top set) → B (back-off) → normal
A['set-kind'] = el => {
  const { s } = setAt(el); if (!s) return;
  const next = KIND_NEXT[setKind(s)];
  s.warm = next === 'warm'; s.k = next === 'top' || next === 'back' ? next : null;
  persistW(); renderWorkout();
};
A['set-prev'] = el => {
  const { s } = setAt(el); if (!s || !s.prev || s.done) return;
  s.w = s.prev.w; s.r = s.prev.r; s.wt = null; s.rt = null; persistW(); renderWorkout();
};
A['set-add'] = el => {
  const it = cur().items[+el.dataset.k];
  const last = it.sets[it.sets.length - 1];
  const ls = lastSession(it.ex, EDIT ? EDIT.start : Infinity);
  // la serie nueva sigue el tipo de la última (después de un top set vienen los back-off)
  const kind = last ? (setKind(last) === 'top' ? 'back' : setKind(last)) : '';
  const { p } = prevFor(ls ? ls.sets : [], kind, it.sets.filter(x => setKind(x) === kind).length, it.sets.filter(x => !x.warm).length);
  it.sets.push({
    w: '', r: '', done: false, warm: kind === 'warm', k: kind === 'top' || kind === 'back' ? kind : null, prev: p ? { w: p.w, r: p.r } : null,
    ...(last && last.rest != null ? { rest: last.rest } : {}),
    pw: last ? (last.w !== '' ? last.w : last.pw) : (p ? p.w : null),
    pr: last ? (last.r !== '' ? last.r : last.pr) : (p ? p.r : null)
  });
  persistW(); renderWorkout();
};
A['set-rm'] = el => {
  const it = cur().items[+el.dataset.k];
  const gone = it.sets.pop();
  persistW(); renderWorkout();
  if (gone && (gone.done || gone.w !== '' || gone.r !== '')) toast('Serie quitada', 'Deshacer', () => { it.sets.push(gone); persistW(); renderWorkout(); });
};

// ---------- ejercicios del entreno ----------
function addExerciseToWorkout() {
  pickExercises({
    onPick: ids => {
      const w = cur(); if (!w) return;
      for (const id of ids) {
        const item = makeItem(id);
        if (EDIT) item.sets.forEach(s => { s.prev = null; });
        w.items.push(item);
      }
      persistW(); renderWorkout();
      setTimeout(() => { const l = $('#layer'); const secs = l.querySelectorAll('.ex'); const last = secs[secs.length - ids.length]; if (last) last.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
    }
  });
}
A['wo-add-ex'] = () => addExerciseToWorkout();
A['wo-ex-menu'] = el => {
  const w = cur(), k = +el.dataset.k, it = w.items[k], ex = exById(it.ex);
  const items = [
    ...(DEMOS[it.ex] ? [{ icon: 'play', label: 'Cómo se hace', fn: () => howtoSheet(it.ex) }] : []),
    { icon: 'progress', label: 'Ver progreso e historial', fn: () => { minimizeWorkout(); push({ v: 'ex', id: it.ex }); } },
    { icon: 'note', label: it.note || it.showNote ? 'Editar nota' : 'Añadir nota', fn: () => { it.showNote = true; renderWorkout(); setTimeout(() => { const i = $(`#layer [data-i="ex-note"][data-k="${k}"]`); i && i.focus(); }, 30); } }
  ];
  if (!EDIT) items.push({ icon: 'timer', label: it.sets.some(s => s.rest != null) ? 'Descanso: según el tipo de serie' : restOf(it) ? `Descanso: ${clock(restOf(it))}` : 'Descanso: sin temporizador', fn: () => restPicker(it) });
  if (ex.bar && ex.t === 'w') items.push({ icon: 'plate', label: 'Calcular discos', fn: () => plateSheet(it.sets.find(s => !s.done) || it.sets[it.sets.length - 1]) });
  if (k > 0) items.push({ icon: 'up', label: 'Subir', fn: () => { [w.items[k - 1], w.items[k]] = [w.items[k], w.items[k - 1]]; persistW(); renderWorkout(); } });
  if (k < w.items.length - 1) items.push({ icon: 'down', label: 'Bajar', fn: () => { [w.items[k + 1], w.items[k]] = [w.items[k], w.items[k + 1]]; persistW(); renderWorkout(); } });
  items.push({ icon: 'swap', label: 'Cambiar por otro ejercicio', fn: () => pickExercises({ title: 'Cambiar ejercicio', multi: false, onPick: ([id]) => {
    const n = it.sets.length ? makeItem(id, { kinds: it.sets.map(setKind), reps: it.reps, rest: it.rest }) : makeItem(id, { sets: 3, reps: it.reps, rest: it.rest });
    n.note = it.note;
    w.items[k] = n; persistW(); renderWorkout();
  } }) });
  items.push({ icon: 'trash', label: 'Quitar ejercicio', danger: true, fn: () => {
    const [gone] = w.items.splice(k, 1); persistW(); renderWorkout();
    toast(`Quitaste ${ex.n}`, 'Deshacer', () => { w.items.splice(k, 0, gone); persistW(); renderWorkout(); });
  } });
  menuSheet(ex.n, items);
};
function restPicker(it) {
  const opts = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];
  const curV = restOf(it);
  const s = openSheet({
    title: 'Descanso entre series',
    body: `<div class="chips" style="flex-wrap:wrap">${opts.map(o => `<button class="chip" data-rs="${o}" aria-pressed="${o === curV}">${o ? clock(o) : 'Sin temporizador'}</button>`).join('')}</div>
      <p class="muted" style="font-size:14px">Solo para este ejercicio en este entreno. El descanso por defecto se cambia en Ajustes y el de cada rutina en su editor.</p>`,
    onMount: el => el.addEventListener('click', e => {
      const b = e.target.closest('[data-rs]'); if (!b) return;
      // elegir aquí el descanso lo aplica a todas las series del ejercicio
      it.rest = +b.dataset.rs || -1; it.sets.forEach(x => { delete x.rest; }); persistW(); closeSheet(s); renderWorkout();
    })
  });
}

// ---------- descanso ----------
function startRest(ii, si) {
  const it = ACTIVE.items[ii];
  const sec = restOfSet(it, it.sets[si]);
  if (!sec) { ACTIVE.rest = null; renderRest(); return; }
  ACTIVE.rest = { end: now() + sec * 1000, total: sec, ii, si, fired: false };
  saveActive();
  renderRest();
}
function nextSet() {
  const w = ACTIVE; if (!w || !w.rest) return null;
  const { ii, si } = w.rest;
  const order = [];
  for (let a = 0; a < w.items.length; a++) {
    const i = (ii + a) % w.items.length;
    const start = a === 0 ? si + 1 : 0;
    for (let j = start; j < w.items[i].sets.length; j++) order.push([i, j]);
  }
  for (const [i, j] of order) if (!w.items[i].sets[j].done) return { it: w.items[i], s: w.items[i].sets[j], i, j };
  return null;
}
function renderRest() {
  const el = $('#rest');
  const r = ACTIVE && ACTIVE.rest;
  if (!r || EDIT || !W.open) { el.classList.add('hide'); el.innerHTML = ''; return; }
  el.classList.remove('hide');
  const nx = nextSet();
  let next = '<div class="rest-next"><span>No quedan series pendientes. ¡Buen trabajo!</span></div>';
  let plates = '';
  if (nx) {
    const ex = exById(nx.it.ex);
    const wv = nx.s.w !== '' ? nx.s.w : nx.s.pw, rv = nx.s.r !== '' ? nx.s.r : nx.s.pr;
    const workIdx = nx.it.sets.slice(0, nx.j + 1).filter(x => !x.warm).length;
    const kind = setKind(nx.s);
    const what = kind === 'warm' ? 'aproximación' : kind === 'top' ? 'top set' : kind === 'back' ? 'back-off' : `serie ${workIdx}`;
    let val = '';
    if (ex.t === 'w' && wv != null && wv !== '') val = `${fmtW(wv)} ${wUnit()}${rv ? ` × ${rv}` : ''}`;
    else if (ex.t === 'bw' && rv) val = `${rv} reps`;
    else if (ex.t === 't' && rv) val = clock(rv);
    next = `<div class="rest-next"><span>Sigue: <b>${esc(ex.n)}</b>, ${what}</span><b class="num" style="font-size:17px;white-space:nowrap">${val}</b></div>`;
    if (ex.bar && ex.t === 'w' && wv) plates = platesHtml(toDisp(wv));
  }
  el.innerHTML = `<div class="rest-main"><div><div class="rest-lbl">Descanso</div><div class="rest-time" id="rest-time" aria-live="off">${clock(Math.ceil((r.end - now()) / 1000))}</div></div><div class="grow"></div>
    <button class="rest-btn" data-a="rest-adj" data-d="-15" aria-label="Restar 15 segundos">−15</button><button class="rest-btn" data-a="rest-adj" data-d="15" aria-label="Sumar 15 segundos">+15</button><button class="rest-btn skip" data-a="rest-skip">${r.fired ? 'Cerrar' : 'Saltar'}</button></div>
    <div class="rest-bar"><i id="rest-bar" style="width:${Math.max(0, Math.min(100, (r.end - now()) / (r.total * 10)))}%"></i></div>${next}${plates}`;
  el.classList.toggle('done-flash', !!r.fired);
}
A['rest-adj'] = el => {
  const r = ACTIVE && ACTIVE.rest; if (!r) return;
  const d = +el.dataset.d;
  if (r.fired) { r.fired = false; r.end = now(); }
  r.end = Math.max(now() + 1000, r.end + d * 1000);
  r.total = Math.max(r.total + d, Math.ceil((r.end - now()) / 1000));
  saveActive(); renderRest();
};
A['rest-skip'] = () => { if (ACTIVE) { ACTIVE.rest = null; saveActive(); } renderRest(); };

// ---------- discos ----------
// Discos que hay en el gym (Ajustes → Calculadora de discos); por defecto 20, 10, 5 y 2,5 kg
const plateKey = () => unit() === 'lb' ? 'platesLb' : 'platesKg';
const availPlates = () => { const a = S.settings[plateKey()]; return Array.isArray(a) && a.length ? a : DEFAULT_SETTINGS[plateKey()]; };
function plateCalc(total) {
  const avail = availPlates();
  const plates = (unit() === 'lb' ? PLATES_LB : PLATES_KG).filter(p => avail.includes(p.w));
  const bar = Number(S.settings.bar) || 0;
  let side = (total - bar) / 2;
  if (side < -0.001) return { under: true, bar };
  const out = [];
  for (const p of plates) while (side >= p.w - 1e-6) { out.push(p); side -= p.w; }
  return { plates: out, rest: side * 2, bar };
}
function platesHtml(total, big) {
  const c = plateCalc(total);
  if (c.under) return `<div class="plates-txt">Es menos que la barra sola (${fmtN(c.bar)} ${wUnit()}).</div>`;
  if (!c.plates.length) return `<div class="plates-txt">Solo la barra (${fmtN(c.bar)} ${wUnit()}).</div>`;
  const H = big ? 120 : 60;
  const width = p => { const r = unit() === 'lb' ? [45, 35, 25, 10, 5] : [20, 15, 10, 5, 2.5]; return p.w >= r[0] ? 18 : p.w >= r[1] ? 16 : p.w >= r[2] ? 14 : p.w >= r[3] ? 11 : p.w >= r[4] ? 9 : 7; };
  const mult = big ? 1.6 : 1;
  // Todos los discos llevan su peso: los delgados se ensanchan lo justo para que quepa el número
  const pl = c.plates.map(p => {
    const fs = (big ? 14 : 11) - (p.w < 2 ? 2 : 0);
    const wpx = Math.max(Math.round(width(p) * mult), fs + 4);
    return `<span class="plate ${p.c === '#F4F4F2' || p.c === '#F2B200' || p.c === '#B9C0C8' ? 'light' : ''}" style="height:${Math.round(p.h * H)}px;width:${wpx}px;background:${p.c};${p.c === '#F4F4F2' ? 'box-shadow:inset 0 0 0 1px #C9CED4;' : ''}font-size:${fs}px">${fmtN(p.w, 2)}</span>`;
  }).join('');
  const txt = c.plates.map(p => fmtN(p.w, 2)).join(' + ');
  return `<div class="plates" style="height:${H + 4}px" aria-hidden="true"><span class="shaft"></span><span class="collar" style="height:${big ? 36 : 22}px"></span>${pl}<span class="sleeve"></span></div>
    <div class="plates-txt">Por lado: ${txt}${c.rest > 0.01 ? `. Faltan ${fmtN(c.rest, 2)} ${wUnit()} para el peso exacto.` : ''}</div>`;
}
function plateSheet(set) {
  const st = { v: set && (set.w !== '' ? set.w : set.pw) ? roundDisp(toDisp(set.w !== '' ? set.w : set.pw)) : (unit() === 'kg' ? 60 : 135) };
  const s = openSheet({
    title: 'Calculadora de discos',
    body: `<div style="display:flex;gap:10px;align-items:flex-end"><label class="field" style="flex:1;margin:0"><span>Peso total (${wUnit()})</span><input class="input num pc-in" inputmode="decimal" style="font-size:26px;font-weight:600" value="${fmtN(st.v, 2, false)}"></label>
      <label class="field" style="width:120px;margin:0"><span>Barra (${wUnit()})</span><input class="input num pc-bar" inputmode="decimal" style="font-size:20px" value="${fmtN(S.settings.bar, 2, false)}"></label></div>
      <div class="pc-out mt" style="color:var(--ink)"></div>
      <div class="field mt" style="margin-bottom:0"><span>Discos disponibles en tu gym (${wUnit()})</span><div class="chips pc-av" style="flex-wrap:wrap"></div></div>
      <p class="muted" style="font-size:13px">Toca un disco para quitarlo o agregarlo. Colores según el código de competencia: rojo 25, azul 20, amarillo 15, verde 10, blanco 5.</p>`,
    onMount: el => {
      const paint = () => {
        const v = parseNum(el.querySelector('.pc-in').value);
        el.querySelector('.pc-out').innerHTML = v > 0 ? platesHtml(v, true) : '<div class="plates-txt">Escribe un peso.</div>';
        const av = availPlates();
        el.querySelector('.pc-av').innerHTML = (unit() === 'lb' ? PLATES_LB : PLATES_KG).map(p => `<button class="chip" data-pw="${p.w}" aria-pressed="${av.includes(p.w)}">${fmtN(p.w, 2)}</button>`).join('');
      };
      el.querySelector('.pc-av').addEventListener('click', e => {
        const b = e.target.closest('[data-pw]'); if (!b) return;
        const w = +b.dataset.pw, av = availPlates();
        const next = av.includes(w) ? av.filter(x => x !== w) : [...av, w];
        if (!next.length) { toast('Deja al menos un disco disponible'); return; }
        putSettings({ [plateKey()]: (unit() === 'lb' ? PLATES_LB : PLATES_KG).map(p => p.w).filter(x => next.includes(x)) });
        paint();
      });
      el.querySelector('.pc-in').addEventListener('input', paint);
      el.querySelector('.pc-bar').addEventListener('input', e => { const v = parseNum(e.target.value); if (v >= 0) { S.settings.bar = v; putSettings({ bar: v }); } paint(); });
      paint();
    }
  });
}
A['plates'] = () => plateSheet(null);

// ---------- terminar / descartar ----------
function cleanItems(w) {
  return w.items.map(it => {
    const ex = exById(it.ex);
    const sets = it.sets.filter(s => s.done).map(s => {
      const o = { w: Number(s.w) || 0, r: Number(s.r) || 0 };
      if (s.warm) o.warm = 1;
      else if (s.k === 'top' || s.k === 'back') o.k = s.k;
      if (ex.t === 't') delete o.w;
      return o;
    });
    const o = { ex: it.ex, sets };
    if (it.note && it.note.trim()) o.note = it.note.trim();
    return o;
  }).filter(it => it.sets.length);
}
A['wo-finish'] = async () => {
  const w = ACTIVE; if (!w) return;
  const done = w.items.reduce((a, it) => a + it.sets.filter(s => s.done).length, 0);
  if (!done) {
    const ok = await confirmSheet({ title: 'No has marcado ninguna serie', text: 'Marca cada serie con ✓ cuando la termines. Si no hiciste nada, puedes descartar este entreno.', ok: 'Descartar entreno', danger: true, cancel: 'Seguir entrenando' });
    if (ok) discardWorkout();
    return;
  }
  const pending = w.items.reduce((a, it) => a + it.sets.filter(s => !s.done && (s.w !== '' || s.r !== '')).length, 0);
  const ok = await confirmSheet({ title: '¿Terminar el entreno?', text: pending ? `Tienes ${plural(pending, 'serie', 'series')} con datos sin marcar; no se guardarán.` : `Se guardarán ${plural(done, 'serie', 'series')} en tu historial.`, ok: 'Terminar y guardar', cancel: 'Seguir' });
  if (!ok) return;
  const rec = { id: w.id, name: (w.name || '').trim() || 'Entreno', rid: w.rid || null, start: w.start, end: now(), note: (w.note || '').trim(), items: cleanItems(w) };
  // Primero se guarda el entreno terminado y solo después se borra el entreno en curso:
  // si la app se cierra en medio, no se pierde nada.
  put('wo', rec, { quiet: true });
  if (!saveLocal(true)) {
    delete S.wo[rec.id]; VER++;
    toast('No se pudo guardar el entreno: falta espacio. Libera espacio y vuelve a tocar Terminar.');
    return;
  }
  ACTIVE = null; saveActive(true);
  W.open = false; keepAwake(false);
  $('#layer').classList.add('hide'); $('#layer').innerHTML = '';
  renderRest();
  render();
  showSummary(rec);
};
function showSummary(rec) {
  const sm = woSummary(rec);
  const prs = exHistory().prs[rec.id] || [];
  openSheet({
    title: '¡Entreno guardado!',
    body: `<div class="today-card" style="padding:0"><div class="name" style="font-size:34px">${esc(rec.name)}</div></div>
      <div class="stats mt"><div class="stat" style="box-shadow:none;background:var(--sunk)"><div class="v">${fmtDur(sm.dur).replace(' min', '<small>min</small>').replace(' h ', '<small>h</small> ')}</div><div class="l">duración</div></div>
      <div class="stat" style="box-shadow:none;background:var(--sunk)"><div class="v">${sm.sets}</div><div class="l">series</div></div>
      <div class="stat" style="box-shadow:none;background:var(--sunk)"><div class="v">${fmtCompact(toDisp(sm.vol))}<small>${wUnit()}</small></div><div class="l">volumen</div></div></div>
      ${prs.length ? `<div class="section"><h2>${prs.length === 1 ? 'Nuevo récord' : `${prs.length} récords nuevos`}</h2></div><div class="group">${prs.map(p => `<div class="row"><span class="grow"><span class="t">${esc(exById(p.ex).n)}</span><span class="s" style="display:block">${p.label}</span></span><span class="pr-badge">${prText(p)}</span></div>`).join('')}</div>`
        : '<p class="sub mt">Sin récords esta vez. La constancia es lo que suma.</p>'}
      <button class="btn primary block mt2" data-a="sheet-close">Listo</button>`
  });
}
function discardWorkout() {
  const copy = ACTIVE;
  ACTIVE = null; saveActive(true);
  W.open = false; keepAwake(false);
  $('#layer').classList.add('hide'); $('#layer').innerHTML = '';
  renderRest(); render();
  toast('Entreno descartado', 'Deshacer', () => { ACTIVE = copy; saveActive(true); openWorkout(); });
}
A['wo-discard'] = async () => {
  if (await confirmSheet({ title: '¿Descartar este entreno?', text: 'No se guardará nada de lo que registraste en esta sesión.', ok: 'Descartar', danger: true })) discardWorkout();
};

// ---------- editar entreno pasado ----------
function editWorkout(id) {
  const w = S.wo[id]; if (!w) return;
  EDIT = {
    id: w.id, name: w.name, start: w.start, note: w.note || '',
    items: (w.items || []).map(it => ({ ex: it.ex, note: it.note || '', rest: null, reps: '', sets: (it.sets || []).map(s => ({ w: s.w ?? '', r: s.r ?? '', done: true, warm: !!s.warm, k: s.warm ? null : (s.k === 'top' || s.k === 'back' ? s.k : null), pw: null, pr: null, prev: null })) }))
  };
  openWorkout();
}
A['wo-edit-cancel'] = () => { EDIT = null; W.open = false; $('#layer').classList.add('hide'); $('#layer').innerHTML = ''; render(); };
A['wo-edit-save'] = () => {
  const e = EDIT; if (!e) return;
  const orig = S.wo[e.id];
  EDIT = null; W.open = false; $('#layer').classList.add('hide'); $('#layer').innerHTML = '';
  put('wo', { ...orig, name: (e.name || '').trim() || 'Entreno', note: (e.note || '').trim(), items: cleanItems(e) });
  toast('Cambios guardados');
  render();
};

// ---------- sonido, vibración, pantalla ----------
let actx = null;
function primeAudio() {
  if (!S.settings.sound) return;
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {}
}
function beep() {
  if (!S.settings.sound || !actx) return;
  try {
    const t = actx.currentTime;
    [0, 0.2, 0.4].forEach((d, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = i === 2 ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.4, t + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.16);
      o.connect(g); g.connect(actx.destination); o.start(t + d); o.stop(t + d + 0.18);
    });
  } catch (e) {}
}
function buzz(p) { if (!S.settings.vib) return; try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
let wakeLock = null;
async function keepAwake(on) {
  if (IN_APK) { try { window.HierroAndroid.keepOn(!!on && !!S.settings.wake); } catch (e) {} return; }
  try {
    if (on && S.settings.wake && 'wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && W.open && ACTIVE) keepAwake(true);
  if (document.visibilityState === 'hidden') { saveLocal(true); if (ACTIVE) saveActive(true); }
});

// ---------- reloj ----------
function tick() {
  if (ACTIVE) {
    const t = clock((now() - ACTIVE.start) / 1000);
    $$('.js-clock').forEach(e => { if (e.textContent !== t) e.textContent = t; });
    const r = ACTIVE.rest;
    const ln = $('#live-n'), ll = $('#live-l');
    if (ln) {
      const resting = r && !r.fired && r.end > now();
      const v = resting ? clock(Math.ceil((r.end - now()) / 1000)) : t;
      if (ln.textContent !== v) ln.textContent = v;
      const lab = resting ? 'descanso' : '';
      if (ll && ll.textContent !== lab) ll.textContent = lab;
    }
    if (r && W.open && !EDIT) {
      const left = (r.end - now()) / 1000;
      const te = $('#rest-time'), be = $('#rest-bar');
      if (left <= 0 && !r.fired) {
        r.fired = true; saveActive();
        beep(); buzz([220, 90, 220, 90, 320]);
        renderRest();
        const el = $('#rest-time'); if (el) el.textContent = '¡Ya!';
        setTimeout(() => { if (ACTIVE && ACTIVE.rest === r) { ACTIVE.rest = null; saveActive(); renderRest(); } }, 12000);
      } else if (te && !r.fired) {
        te.textContent = clock(Math.ceil(left));
        if (be) be.style.width = Math.max(0, Math.min(100, left / r.total * 100)) + '%';
      } else if (te && r.fired) te.textContent = '¡Ya!';
    } else if (r && !r.fired && r.end < now()) {
      r.fired = true; beep(); buzz([220, 90, 220]); ACTIVE.rest = null; saveActive();
    }
  }
}

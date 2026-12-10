// PORTAL Visual Lab — app: state, UI, audio, preview loop, export.

const $ = (s, el = document) => el.querySelector(s);
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
};

const STORE = 'pvl.current.v1';
const LIB = 'pvl.library.v1';
const VIEW = 'pvl.view.v1';
let uidN = 1;
const uid = () => 'l' + Date.now().toString(36) + (uidN++);

// ---------- state ----------

function compFromPreset(p) {
  return {
    name: p.name === 'Blank' ? 'Untitled look' : p.name,
    master: { values: { ...(p.master || {}) }, expose: {} },
    custom: {},
    images: [],
    layers: p.layers.map((l) => makeLayer(l.module, l, { custom: {} })),
  };
}

function makeLayer(module, from = {}, c) {
  const m = getModule(module, c);
  return {
    uid: uid(),
    module,
    enabled: from.enabled !== false,
    blend: BLENDS[from.blend] ? from.blend : m.blend,
    image: Math.min(4, Math.max(1, from.image | 0 || 1)),
    values: JSON.parse(JSON.stringify(from.values || {})),
    expose: { ...(from.expose || {}) },
  };
}

function sanitize(c) {
  if (!c || !Array.isArray(c.layers)) return null;
  c.master = c.master || { values: {}, expose: {} };
  c.master.values = c.master.values || {};
  c.master.expose = c.master.expose || {};
  c.custom = c.custom && typeof c.custom === 'object' ? c.custom : {};
  const okImg = (im) => im && typeof im.url === 'string' && im.url.startsWith('data:image/') && im.w > 0 && im.h > 0;
  c.images = [0, 1, 2, 3].map((i) => (Array.isArray(c.images) && okImg(c.images[i]) ? c.images[i] : null));
  c.layers = c.layers.filter((l) => getModule(l.module, c)).map((l) => makeLayer(l.module, l, c));
  c.name = c.name || 'Untitled look';
  return c;
}

// Browser storage may be missing or throw (for example inside a Claude artifact frame).
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  json(k, fallback) { try { const v = JSON.parse(store.get(k)); return v == null ? fallback : v; } catch (e) { return fallback; } },
};
const IN_CLAUDE = !!window.claude; // running as an artifact inside claude.ai

let comp = sanitize(store.json(STORE, null)) || compFromPreset(PRESETS[2]);
let view = Object.assign({ w: 1920, h: 1080, quality: 0.5 }, store.json(VIEW, {}));
let selected = comp.layers.length ? comp.layers[comp.layers.length - 1].uid : null;
let structureKey = '';
let saveTimer = 0;

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    store.set(STORE, JSON.stringify(comp));
    store.set(VIEW, JSON.stringify(view));
  }, 250);
}

const library = () => store.json(LIB, []);
const setLibrary = (l) => store.set(LIB, JSON.stringify(l));

// ---------- in-page dialogs (browser prompt/confirm/alert are blocked in artifacts) ----------

function uiDialog({ message, input = null, choices = null, okText = 'OK', cancel = true }) {
  return new Promise((resolve) => {
    const dlg = $('#dlg');
    $('#dlgMsg').textContent = message;
    const field = $('#dlgField');
    field.innerHTML = '';
    let ctl = null;
    if (choices) {
      ctl = h('select', {}, ...choices.map((c) => h('option', { value: c }, c)));
    } else if (input !== null) {
      ctl = h('input', { type: 'text', value: input, spellcheck: 'false' });
    }
    if (ctl) field.append(ctl);
    $('#dlgOk').textContent = okText;
    $('#dlgCancel').hidden = !cancel;
    dlg.hidden = false;
    (ctl || $('#dlgOk')).focus();
    if (ctl && ctl.select) ctl.select();
    const done = (ok) => {
      dlg.hidden = true;
      $('#dlgOk').onclick = $('#dlgCancel').onclick = dlg.onkeydown = null;
      resolve(ok ? (ctl ? ctl.value : true) : null);
    };
    $('#dlgOk').onclick = () => done(true);
    $('#dlgCancel').onclick = () => done(false);
    dlg.onkeydown = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); done(true); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); }
    };
  });
}
const uiPrompt = (message, value = '') => uiDialog({ message, input: value });
const uiConfirm = async (message, okText = 'OK') => (await uiDialog({ message, okText })) !== null;
const uiAlert = (message) => uiDialog({ message, cancel: false });

// ---------- colour helpers ----------

const toHex = (c) => '#' + c.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0')).join('');
const fromHex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);

// ---------- audio ----------

const audio = {
  src: 'off',
  ctx: null, analyser: null, data: null, srcNode: null, stream: null, el: null,
  peak: { bass: 0.05, level: 0.05, high: 0.05 },
  sm: { bass: 0, level: 0, high: 0 },
  bassAvg: 0, kickEnv: 0, lastKick: 0, phase: 0,
  rate: 120, decay: 7,
  manual: { energy: 0.5, highs: 0.2 },
  out: { kick: 0, energy: 0.4, highs: 0 },
  spectrum: null,
};

function ensureCtx() {
  if (!audio.ctx) {
    audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    audio.analyser = audio.ctx.createAnalyser();
    audio.analyser.fftSize = 2048;
    audio.analyser.smoothingTimeConstant = 0.5;
    audio.data = new Uint8Array(audio.analyser.frequencyBinCount);
  }
  if (audio.ctx.state === 'suspended') audio.ctx.resume();
}

function disconnectSource() {
  try { audio.srcNode && audio.srcNode.disconnect(); } catch (e) {}
  try { audio.analyser && audio.analyser.disconnect(); } catch (e) {}
  if (audio.stream) audio.stream.getTracks().forEach((t) => t.stop());
  audio.stream = null;
  audio.srcNode = null;
}

async function startMic(deviceId) {
  ensureCtx();
  disconnectSource();
  const constraints = { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } };
  if (deviceId) constraints.audio.deviceId = { exact: deviceId };
  audio.stream = await navigator.mediaDevices.getUserMedia(constraints);
  audio.srcNode = audio.ctx.createMediaStreamSource(audio.stream);
  audio.srcNode.connect(audio.analyser);
}

function startFile(file) {
  ensureCtx();
  disconnectSource();
  if (!audio.el) {
    audio.el = h('audio', { controls: true, loop: true });
    audio.elNode = audio.ctx.createMediaElementSource(audio.el);
  }
  audio.el.src = URL.createObjectURL(file);
  audio.elNode.connect(audio.analyser);
  audio.analyser.connect(audio.ctx.destination);
  audio.srcNode = audio.elNode;
  audio.el.play();
}

function bandAvg(lo, hi) {
  const binHz = audio.ctx.sampleRate / audio.analyser.fftSize;
  const a = Math.max(1, Math.floor(lo / binHz));
  const b = Math.min(audio.data.length - 1, Math.ceil(hi / binHz));
  let s = 0;
  for (let i = a; i <= b; i++) s += audio.data[i];
  return s / ((b - a + 1) * 255);
}

function updateAudio(dt, now) {
  let energy = audio.manual.energy;
  let highs = audio.manual.highs;
  const live = (audio.src === 'mic' || audio.src === 'file') && audio.srcNode;
  if (live) {
    audio.analyser.getByteFrequencyData(audio.data);
    audio.spectrum = audio.data;
    const raw = { bass: bandAvg(30, 150), level: bandAvg(30, 12000), high: bandAvg(4000, 12000) };
    const n = {};
    for (const k in raw) {
      audio.peak[k] = Math.max(raw[k], audio.peak[k] * (1 - dt * 0.12), 0.03);
      n[k] = Math.min(1, raw[k] / audio.peak[k]);
      const s = audio.sm[k];
      audio.sm[k] = n[k] > s ? s + (n[k] - s) * 0.6 : s + (n[k] - s) * (1 - Math.exp(-dt * 6));
    }
    if (n.bass > audio.bassAvg * 1.2 + 0.08 && n.bass > 0.45 && now - audio.lastKick > 0.12) {
      audio.kickEnv = 1;
      audio.lastKick = now;
    }
    audio.bassAvg += (n.bass - audio.bassAvg) * (1 - Math.exp(-dt * 3));
    energy = audio.sm.level;
    highs = audio.sm.high;
  } else if (audio.src === 'pulse') {
    audio.phase += (dt * audio.rate) / 60;
    if (audio.phase >= 1) {
      audio.phase -= Math.floor(audio.phase);
      audio.kickEnv = 1;
    }
    energy = 0.55 + 0.25 * Math.sin(now * 0.4);
    const off = (audio.phase + 0.5) % 1;
    highs = off < 0.12 ? 0.8 : 0.15;
    audio.spectrum = null;
  } else {
    audio.spectrum = null;
  }
  audio.kickEnv *= Math.exp(-dt * audio.decay);
  audio.out = { kick: audio.kickEnv, energy, highs };
}

function tapKick() {
  audio.kickEnv = 1;
}

// ---------- preview ----------

const canvas = $('#c');
let renderer;
try {
  renderer = new ISFRenderer(canvas);
} catch (e) {
  document.body.innerHTML = '<p style="padding:40px;color:#fff">This browser has no WebGL. Use a current Chrome, Edge or Safari.</p>';
  throw e;
}

function compile() {
  let src = '';
  let err;
  try {
    src = generateISF(comp, { bake: false });
    err = renderer.load(src);
  } catch (e) {
    err = e.message;
  }
  const box = $('#err');
  if (err) {
    box.textContent = 'Shader error: ' + err;
    box.hidden = false;
    console.error(err, src);
  } else {
    box.hidden = true;
  }
  return err;
}

function structureSignature() {
  return JSON.stringify([
    comp.layers.map((l) => [l.module, l.enabled, l.blend, l.image]),
    comp.custom,
    (comp.images || []).map((im) => (im ? [im.w, im.h] : 0)),
  ]);
}

function liveValues() {
  const v = { ...audio.out };
  MASTER_PARAMS.forEach((p) => (v[p.name] = paramValue(comp.master.values, p)));
  comp.layers.filter((l) => l.enabled).forEach((l, i) => {
    const pre = `L${i + 1}_`;
    layerParamList(l, comp).forEach((p) => (v[pre + p.name] = paramValue(l.values, p)));
  });
  return v;
}

function sizeCanvas() {
  const qual = rec.on ? 1 : view.quality;
  const w = Math.max(16, Math.round(view.w * qual));
  const hh = Math.max(16, Math.round(view.h * qual));
  if (canvas.width !== w || canvas.height !== hh) {
    canvas.width = w;
    canvas.height = hh;
  }
  const vp = $('#viewport');
  const aw = vp.clientWidth - 32;
  const ah = vp.clientHeight - 32;
  const s = Math.min(aw / view.w, ah / view.h);
  canvas.style.width = Math.floor(view.w * s) + 'px';
  canvas.style.height = Math.floor(view.h * s) + 'px';
}

let t0 = performance.now();
let last = t0;
let fpsAcc = 0;
let fpsN = 0;
let paused = false;
let pausedAt = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const sig = structureSignature();
  if (sig !== structureKey) {
    structureKey = sig;
    compile();
  }
  updateAudio(dt, now / 1000);
  syncTextures();
  sizeCanvas();
  const time = paused ? pausedAt : (now - t0) / 1000;
  renderer.draw(time, dt, liveValues());
  drawMeters();
  fpsAcc += dt;
  fpsN++;
  if (fpsAcc > 0.5) {
    $('#fps').textContent = Math.round(fpsN / fpsAcc) + ' fps';
    fpsAcc = 0;
    fpsN = 0;
  }
  requestAnimationFrame(frame);
}

// ---------- images (source pictures that blocks can animate) ----------

const imgEls = new Map(); // data URL -> loaded <img>

function syncTextures() {
  for (let s = 1; s <= 4; s++) {
    const im = comp.images && comp.images[s - 1];
    if (!im) {
      renderer.setImage('image' + s, null);
      continue;
    }
    let el = imgEls.get(im.url);
    if (!el) {
      el = new Image();
      el.src = im.url;
      imgEls.set(im.url, el);
    }
    if (el.complete && el.naturalWidth) renderer.setImage('image' + s, el, im.url);
  }
}

// Shrink, detect transparency and the background colour (from the corners).
async function prepareImage(file, maxEdge = 1280) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0, c.width, c.height);
  const px = g.getImageData(0, 0, c.width, c.height).data;
  let alpha = false;
  for (let i = 3; i < px.length; i += 4 * 37) if (px[i] < 245) { alpha = true; break; }
  const patch = Math.max(2, Math.round(Math.min(c.width, c.height) * 0.04));
  const corners = [[0, 0], [c.width - patch, 0], [0, c.height - patch], [c.width - patch, c.height - patch]].map(([x0, y0]) => {
    const d = g.getImageData(x0, y0, patch, patch).data;
    const sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; }
    const n = d.length / 4;
    return sum.map((v) => v / n / 255);
  });
  const bg = [0, 1, 2].map((ch) => corners.reduce((a, cc) => a + cc[ch], 0) / 4);
  const spread = Math.max(...corners.map((cc) => Math.hypot(cc[0] - bg[0], cc[1] - bg[1], cc[2] - bg[2])));
  const url = alpha ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9);
  return {
    url, w: c.width, h: c.height, alpha,
    bg: bg.map((v) => +v.toFixed(3)),
    plainBg: !alpha && spread < 0.12, // corners agree, so the background can probably be keyed out
    name: (file.name || 'image').replace(/\.[^.]+$/, '').slice(0, 40),
  };
}

// Put an image in a slot (or the first free one / one no layer uses). Returns the slot number or 0.
function placeImage(im, slot) {
  if (!slot) {
    const free = comp.images.findIndex((x) => !x);
    const unused = [0, 1, 2, 3].find((i) => !comp.layers.some((l) => l.enabled && l.image === i + 1 && getModule(l.module).code.includes('$SRC')));
    slot = (free >= 0 ? free : unused === undefined ? -1 : unused) + 1;
  }
  if (!slot) return 0;
  comp.images[slot - 1] = im;
  renderImages();
  save();
  return slot;
}

async function addImageFile(file, slot) {
  if (!file || !file.type.startsWith('image/')) return 0;
  try {
    return placeImage(await prepareImage(file), slot);
  } catch (e) {
    toast('Could not read that image');
    return 0;
  }
}

function renderImages() {
  const box = $('#imageSlots');
  if (!box) return;
  box.innerHTML = '';
  for (let s = 1; s <= 4; s++) {
    const im = comp.images[s - 1];
    const pick = () => {
      const f = h('input', { type: 'file', accept: 'image/*' });
      f.onchange = async () => {
        const n = await addImageFile(f.files[0], s);
        if (n && !im) addImageLayer(n);
      };
      f.click();
    };
    box.append(h('div', { class: 'slot' + (im ? ' full' : ''), title: im ? `Image ${s}: ${im.name} (click to replace)` : `Load image ${s}` },
      im ? h('img', { src: im.url, alt: im.name, onclick: pick }) : h('button', { onclick: pick }, '+'),
      h('span', {}, String(s)),
      im ? h('button', { class: 'x', title: 'Remove', onclick: () => { comp.images[s - 1] = null; renderImages(); renderInspector(); save(); } }, '✕') : null));
  }
}

// New Image layer for a slot, set up to cut out a plain background.
function addImageLayer(slot) {
  if (comp.layers.length >= 8) return;
  const im = comp.images[slot - 1];
  const l = makeLayer('image', { image: slot, values: im && im.plainBg ? { keyOn: true, keyCol: im.bg } : {} });
  comp.layers.push(l);
  selected = l.uid;
  renderAll();
  save();
}

// ---------- UI: params ----------

function fmt(v, p) {
  const range = p.max - p.min;
  return range >= 50 ? Math.round(v).toString() : range >= 5 ? v.toFixed(1) : v.toFixed(2);
}

function paramRow(p, bag, exposeBag, { pinnable = true } = {}) {
  const v = paramValue(bag, p);
  const row = h('div', { class: 'prow' });
  const pin = h('button', {
    class: 'pin' + (exposeBag && exposeBag[p.name] ? ' on' : ''),
    title: 'Expose this control in Resolume (otherwise it is baked in on export)',
    onclick: () => {
      exposeBag[p.name] = !exposeBag[p.name];
      pin.classList.toggle('on', !!exposeBag[p.name]);
      updateExposedCount();
      save();
    },
  }, 'R');
  if (!pinnable) pin.style.visibility = 'hidden';
  const label = h('label', { title: 'Double-click the control to reset' }, p.label);
  let ctrl;
  let out = h('span', { class: 'val' });
  if (p.type === 'float') {
    const step = (p.max - p.min) / 1000;
    ctrl = h('input', { type: 'range', min: p.min, max: p.max, step, value: v });
    out.textContent = fmt(v, p);
    ctrl.addEventListener('input', () => {
      bag[p.name] = parseFloat(ctrl.value);
      out.textContent = fmt(bag[p.name], p);
      save();
    });
    ctrl.addEventListener('dblclick', () => {
      delete bag[p.name];
      ctrl.value = p.def;
      out.textContent = fmt(p.def, p);
      save();
    });
  } else if (p.type === 'color') {
    ctrl = h('input', { type: 'color', value: toHex(v) });
    out.textContent = toHex(v).toUpperCase();
    ctrl.addEventListener('input', () => {
      bag[p.name] = fromHex(ctrl.value);
      out.textContent = ctrl.value.toUpperCase();
      save();
    });
    ctrl.addEventListener('dblclick', () => {
      delete bag[p.name];
      ctrl.value = toHex(p.def);
      out.textContent = toHex(p.def).toUpperCase();
      save();
    });
  } else {
    ctrl = h('input', { type: 'checkbox', class: 'toggle' });
    ctrl.checked = !!v;
    out.textContent = v ? 'On' : 'Off';
    ctrl.addEventListener('change', () => {
      bag[p.name] = ctrl.checked;
      out.textContent = ctrl.checked ? 'On' : 'Off';
      save();
    });
  }
  row.append(pin, label, ctrl, out);
  return row;
}

function group(title, rows, open = true) {
  const d = h('details', { class: 'grp', open });
  d.append(h('summary', {}, title), ...rows);
  return d;
}

function renderInspector() {
  const box = $('#inspector');
  box.innerHTML = '';
  const layer = comp.layers.find((l) => l.uid === selected);
  if (!layer) {
    box.append(h('div', { class: 'empty' },
      h('p', {}, 'No layer selected.'),
      h('button', { class: 'primary', onclick: openPicker }, '+ Add a layer')));
    return;
  }
  const m = getModule(layer.module);
  const blendSel = h('select', {
    onchange: (e) => {
      layer.blend = e.target.value;
      renderLayers();
      save();
    },
  }, ...Object.keys(BLENDS).map((b) => h('option', { value: b, selected: b === layer.blend }, b[0].toUpperCase() + b.slice(1))));
  box.append(
    h('div', { class: 'insp-head' },
      h('div', {},
        h('div', { class: 'insp-title' }, m.name),
        h('div', { class: 'insp-desc' }, m.desc)),
      h('label', { class: 'blend' }, 'Blend', blendSel)),
    m.code.includes('$SRC') ? h('label', { class: 'imgsel' }, 'Source image',
      h('select', { onchange: (e) => { layer.image = +e.target.value; save(); } },
        ...[1, 2, 3, 4].map((s) => h('option', { value: s, selected: s === layer.image },
          `Image ${s}${comp.images[s - 1] ? ': ' + comp.images[s - 1].name : ' (empty)'}`)))) : null,
    group('Look', m.params.map((p) => paramRow(p, layer.values, layer.expose))),
    group('Layer', LAYER_PARAMS.filter((p) => p.group === 'layer').map((p) => paramRow(p, layer.values, layer.expose))),
    group('Transform', LAYER_PARAMS.filter((p) => p.group === 'xform').map((p) => paramRow(p, layer.values, layer.expose)), false),
    h('p', { class: 'hint' }, 'R = keep this control live in Resolume. Everything else is baked into the export. Double-click a control to reset it.'),
  );
}

function renderMaster() {
  const box = $('#masterParams');
  box.innerHTML = '';
  MASTER_PARAMS.forEach((p) => box.append(paramRow(p, comp.master.values, comp.master.expose)));
}

// ---------- UI: layers ----------

function moveLayer(l, d) {
  const i = comp.layers.indexOf(l);
  const j = i + d;
  if (j < 0 || j >= comp.layers.length) return;
  comp.layers.splice(i, 1);
  comp.layers.splice(j, 0, l);
  renderLayers();
  save();
}

function renderLayers() {
  const ul = $('#layerList');
  ul.innerHTML = '';
  const enabled = comp.layers.filter((l) => l.enabled);
  [...comp.layers].reverse().forEach((l) => {
    const n = enabled.indexOf(l) + 1;
    const li = h('li', {
      class: (l.uid === selected ? 'sel ' : '') + (l.enabled ? '' : 'off'),
      onclick: () => {
        selected = l.uid;
        renderLayers();
        renderInspector();
      },
    },
      h('button', {
        class: 'eye', title: l.enabled ? 'Hide layer' : 'Show layer',
        onclick: (e) => {
          e.stopPropagation();
          l.enabled = !l.enabled;
          renderLayers();
          updateExposedCount();
          save();
        },
      }, l.enabled ? '●' : '○'),
      h('span', { class: 'lname' }, h('b', {}, getModule(l.module).name), h('small', {}, l.blend + (n ? ` · L${n}` : ''))),
      h('span', { class: 'lact' },
        h('button', { title: 'Move up', onclick: (e) => { e.stopPropagation(); moveLayer(l, 1); } }, '↑'),
        h('button', { title: 'Move down', onclick: (e) => { e.stopPropagation(); moveLayer(l, -1); } }, '↓'),
        h('button', {
          title: 'Duplicate',
          onclick: (e) => {
            e.stopPropagation();
            const c = makeLayer(l.module, l);
            comp.layers.splice(comp.layers.indexOf(l) + 1, 0, c);
            selected = c.uid;
            renderAll();
            save();
          },
        }, '⧉'),
        h('button', {
          title: 'Delete',
          onclick: (e) => {
            e.stopPropagation();
            comp.layers.splice(comp.layers.indexOf(l), 1);
            if (selected === l.uid) selected = comp.layers.length ? comp.layers[comp.layers.length - 1].uid : null;
            renderAll();
            save();
          },
        }, '✕'))
    );
    ul.append(li);
  });
  if (!comp.layers.length) ul.append(h('li', { class: 'none' }, 'No layers yet.'));
  updateExposedCount();
}

function openPicker() {
  const grid = $('#pickerGrid');
  grid.innerHTML = '';
  const entries = [...Object.entries(comp.custom || {}).map(([k, m]) => [k, m, true]), ...Object.entries(MODULES).map(([k, m]) => [k, m, false])];
  entries.forEach(([key, m, isCustom]) => {
    grid.append(h('button', {
      class: 'card',
      onclick: () => {
        if (comp.layers.length >= 8) {
          uiAlert('8 layers maximum, to keep the shader fast on the show machine.');
          return;
        }
        const firstImg = comp.images.findIndex(Boolean) + 1;
        const im = comp.images[firstImg - 1];
        const l = makeLayer(key, {
          image: firstImg || 1,
          values: key === 'image' && im && im.plainBg ? { keyOn: true, keyCol: im.bg } : {},
        });
        if (m.code.includes('$SRC') && !firstImg) toast('Load an image under Images on the left for this block to show');
        const at = comp.layers.findIndex((x) => x.uid === selected);
        comp.layers.splice(at < 0 ? comp.layers.length : at + 1, 0, l);
        selected = l.uid;
        closePicker();
        renderAll();
        save();
      },
    }, h('b', {}, m.name, isCustom ? h('em', { class: 'tag' }, 'Made with Claude') : null), h('span', {}, m.desc)));
  });
  $('#picker').hidden = false;
}
function closePicker() {
  $('#picker').hidden = true;
}

function updateExposedCount() {
  let n = Object.values(comp.master.expose).filter(Boolean).length;
  comp.layers.filter((l) => l.enabled).forEach((l) => (n += Object.values(l.expose).filter(Boolean).length));
  $('#exposed').textContent = `${n + AUDIO_INPUTS.length} controls in Resolume (Kick, Energy, Highs + ${n} pinned)`;
}

// ---------- looks / presets ----------

function renderPresetMenu() {
  const sel = $('#presetSel');
  sel.innerHTML = '';
  sel.append(h('option', { value: '' }, 'Load a look…'));
  const g1 = h('optgroup', { label: 'Portal starting points' });
  PRESETS.forEach((p, i) => g1.append(h('option', { value: 'p' + i }, p.name)));
  sel.append(g1);
  const lib = library();
  if (lib.length) {
    const g2 = h('optgroup', { label: 'My looks' });
    lib.forEach((l, i) => g2.append(h('option', { value: 'm' + i }, l.name)));
    sel.append(g2);
  }
}

function loadComp(c, { keepImages = false } = {}) {
  const imgs = comp && comp.images;
  comp = sanitize(JSON.parse(JSON.stringify(c)));
  if (keepImages && imgs) comp.images = imgs;
  selected = comp.layers.length ? comp.layers[comp.layers.length - 1].uid : null;
  renderAll();
  save();
}

async function saveToLibrary() {
  const name = await uiPrompt('Save this look as:', comp.name);
  if (!name) return;
  comp.name = name;
  $('#compName').value = name;
  const lib = library();
  const i = lib.findIndex((l) => l.name === name);
  const entry = JSON.parse(JSON.stringify(comp));
  if (i >= 0) {
    if (!(await uiConfirm(`Replace the saved look "${name}"?`, 'Replace'))) return;
    lib[i] = entry;
  } else lib.push(entry);
  setLibrary(lib);
  renderPresetMenu();
  save();
  toast(`Saved "${name}"`);
}

async function deleteFromLibrary() {
  const lib = library();
  if (!lib.length) return toast('No saved looks yet');
  const name = await uiDialog({ message: 'Delete which saved look?', choices: lib.map((l) => l.name), okText: 'Delete' });
  if (!name) return;
  const i = lib.findIndex((l) => l.name === name);
  if (i < 0) return toast('No look with that name');
  lib.splice(i, 1);
  setLibrary(lib);
  renderPresetMenu();
  toast(`Deleted "${name}"`);
}

const slug = (s) => (s || 'look').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'look';

async function download(name, data, type = 'text/plain') {
  if (IN_CLAUDE) {
    const d = await window.claude.use('downloads');
    if (!d) {
      uiAlert('Saving files is not available here. Use View ISF code → Copy instead.');
      return false;
    }
    try {
      await d.save({ filename: name, data });
      return true;
    } catch (e) {
      if (e && e.code !== 'declined') toast('Could not save the file (' + (e.code || 'error') + ')');
      return false;
    }
  }
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1000);
}

// ---------- export ----------

let validator = null;
function validateISF(src) {
  if (!validator) validator = new ISFRenderer(document.createElement('canvas'));
  return validator.load(src);
}

function exportSource() {
  return generateISF(comp, { bake: !$('#exposeAll').checked });
}

async function exportFS() {
  if (!comp.layers.some((l) => l.enabled)) return toast('Add a layer first');
  const src = exportSource();
  const err = validateISF(src);
  if (err) {
    uiAlert('The export did not compile, so nothing was saved:\n\n' + err);
    return;
  }
  if (IN_CLAUDE) {
    // Artifact downloads only allow common file types, so the shader is saved as text.
    if (await download(`Portal-${slug(comp.name)}.fs.txt`, src)) {
      uiAlert('Saved as a .txt file. Rename it to end in .fs (remove the .txt) before dragging it into Wire.');
    }
    return;
  }
  download(`Portal-${slug(comp.name)}.fs`, src);
  toast('Exported. Drag the .fs file into Wire.');
}

function exportPNG() {
  const q = view.quality;
  view.quality = 1;
  sizeCanvas();
  renderer.draw((performance.now() - t0) / 1000, 0.016, liveValues());
  canvas.toBlob((b) => {
    view.quality = q;
    download(`Portal-${slug(comp.name)}-${view.w}x${view.h}.png`, b, 'image/png');
  }, 'image/png');
}

// Record the preview at full output size to a video file for Arena (convert to DXV with Resolume Alley).
const rec = { on: false, mr: null };

function recordFormat() {
  const opts = ['video/mp4;codecs=avc1.640033', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  if (typeof MediaRecorder === 'undefined') return null;
  return opts.find((t) => MediaRecorder.isTypeSupported(t)) || null;
}

async function recordVideo() {
  if (rec.on) return rec.mr && rec.mr.stop();
  if (!comp.layers.some((l) => l.enabled)) return toast('Add a layer first');
  const type = recordFormat();
  if (!type || !canvas.captureStream) return uiAlert('This browser cannot record video. Use a current Chrome, Edge or Safari.');
  const pick = await uiDialog({
    message: `Record a clip at ${view.w}×${view.h}. The preview plays in real time while it records, with whatever sound source is active.`,
    choices: ['8 seconds', '16 seconds', '32 seconds', '64 seconds'],
    okText: 'Record',
  });
  if (!pick) return;
  const secs = parseInt(pick, 10);
  const q = view.quality;
  view.quality = 1;
  sizeCanvas();
  const stream = canvas.captureStream(60);
  const mr = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: Math.round(Math.min(80e6, view.w * view.h * 60 * 0.25)) });
  const chunks = [];
  mr.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
  const btn = $('#recBtn');
  const started = performance.now();
  const tick = setInterval(() => {
    const left = Math.max(0, secs - (performance.now() - started) / 1000);
    btn.textContent = `■ Stop (${Math.ceil(left)}s)`;
  }, 200);
  const timer = setTimeout(() => mr.state !== 'inactive' && mr.stop(), secs * 1000);
  mr.onstop = async () => {
    clearInterval(tick);
    clearTimeout(timer);
    stream.getTracks().forEach((t) => t.stop());
    rec.on = false;
    rec.mr = null;
    view.quality = q;
    btn.textContent = 'Record video';
    btn.classList.remove('rec');
    const ext = type.startsWith('video/mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: type.split(';')[0] });
    if (await download(`Portal-${slug(comp.name)}-${view.w}x${view.h}.${ext}`, blob, blob.type)) {
      toast(`Saved the ${ext.toUpperCase()}. Convert it to DXV with Resolume Alley for smooth playback in Arena.`);
    }
  };
  rec.on = true;
  rec.mr = mr;
  btn.classList.add('rec');
  mr.start(1000);
}

function toggleCode(show) {
  const d = $('#codeDrawer');
  d.hidden = show === undefined ? !d.hidden : !show;
  if (!d.hidden) $('#codeText').value = exportSource();
}

// ---------- audio UI ----------

function setSource(src) {
  audio.src = src;
  document.querySelectorAll('#srcSeg button').forEach((b) => b.classList.toggle('on', b.dataset.src === src));
  const extra = $('#srcExtra');
  extra.innerHTML = '';
  if (src !== 'mic' && src !== 'file') disconnectSource();
  if (audio.el && src !== 'file') audio.el.pause();
  if (src === 'off') {
    extra.append(
      sliderRow('Energy', audio.manual.energy, (v) => (audio.manual.energy = v)),
      sliderRow('Highs', audio.manual.highs, (v) => (audio.manual.highs = v)),
      h('p', { class: 'hint' }, 'Press Space (or Tap) to fire a kick.')
    );
  } else if (src === 'mic') {
    const sel = h('select', { onchange: (e) => startMic(e.target.value).catch(micError) }, h('option', {}, 'Default input'));
    extra.append(h('label', { class: 'row' }, 'Input', sel),
      h('p', { class: 'hint' }, 'Use a line-in or loopback device for a clean feed. The browser asks for permission first.'));
    startMic()
      .then(async () => {
        const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
        sel.innerHTML = '';
        devs.forEach((d) => sel.append(h('option', { value: d.deviceId }, d.label || 'Input ' + (sel.length + 1))));
      })
      .catch(micError);
  } else if (src === 'file') {
    const inp = h('input', { type: 'file', accept: 'audio/*', onchange: (e) => e.target.files[0] && startFile(e.target.files[0]) });
    extra.append(inp);
    if (audio.el) extra.append(audio.el);
    else ensureCtx(), extra.append(h('p', { class: 'hint' }, 'Pick a track to play through the preview.'));
    if (audio.el) {
      audio.elNode.connect(audio.analyser);
      audio.analyser.connect(audio.ctx.destination);
      audio.srcNode = audio.elNode;
      if (audio.el.src) audio.el.play();
    }
    inp.addEventListener('change', () => {
      if (!extra.contains(audio.el)) extra.append(audio.el);
    });
  } else if (src === 'pulse') {
    extra.append(sliderRow('Pulses / min', audio.rate, (v) => (audio.rate = v), 60, 180, 1),
      h('p', { class: 'hint' }, 'A steady test kick, for designing without music.'));
  }
}

function micError(e) {
  if (IN_CLAUDE) uiAlert('The microphone is blocked inside claude.ai. Use Audio file or Test pulse here, or open the downloaded HTML file in Chrome for live input.');
  else toast('Could not open the input: ' + (e && e.message ? e.message : e));
  setSource('off');
}

function sliderRow(label, v, on, min = 0, max = 1, step = 0.01) {
  const out = h('span', { class: 'val' }, String(step >= 1 ? v : v.toFixed(2)));
  const inp = h('input', { type: 'range', min, max, step, value: v });
  inp.addEventListener('input', () => {
    const x = parseFloat(inp.value);
    on(x);
    out.textContent = step >= 1 ? String(x) : x.toFixed(2);
  });
  return h('div', { class: 'prow nopin' }, h('label', {}, label), inp, out);
}

function drawMeters() {
  const o = audio.out;
  $('#mKick').style.width = Math.round(o.kick * 100) + '%';
  $('#mEnergy').style.width = Math.round(Math.min(1, o.energy) * 100) + '%';
  $('#mHighs').style.width = Math.round(Math.min(1, o.highs) * 100) + '%';
}

// ---------- output size ----------

const SIZES = [
  [1920, 1080, '1920 × 1080 (HD)'],
  [3840, 2160, '3840 × 2160 (4K)'],
  [1280, 720, '1280 × 720'],
  [3840, 1080, '3840 × 1080 (wide LED)'],
  [1080, 1920, '1080 × 1920 (tall spine)'],
  [1080, 1080, '1080 × 1080 (square)'],
];

function renderSizeMenu() {
  const sel = $('#sizeSel');
  sel.innerHTML = '';
  let matched = false;
  SIZES.forEach(([w, hh, label]) => {
    const on = w === view.w && hh === view.h;
    matched = matched || on;
    sel.append(h('option', { value: w + 'x' + hh, selected: on }, label));
  });
  sel.append(h('option', { value: 'custom', selected: !matched }, matched ? 'Custom…' : `${view.w} × ${view.h} (custom)`));
}

// ---------- misc ----------

let toastTimer = 0;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

function renderAll() {
  $('#compName').value = comp.name;
  renderLayers();
  renderInspector();
  renderMaster();
  renderImages();
  if (!$('#codeDrawer').hidden) $('#codeText').value = exportSource();
}

// ---------- wire up ----------

function init() {
  $('#compName').addEventListener('input', (e) => {
    comp.name = e.target.value;
    save();
  });
  $('#presetSel').addEventListener('change', async (e) => {
    const v = e.target.value;
    e.target.value = '';
    if (!v) return;
    if (comp.layers.length && !(await uiConfirm('Replace the current look? Save it first if you want to keep it.', 'Replace'))) return;
    if (v[0] === 'p') loadComp(compFromPreset(PRESETS[+v.slice(1)]), { keepImages: true });
    else loadComp(library()[+v.slice(1)]);
  });
  $('#addLayer').addEventListener('click', openPicker);
  $('#pickerClose').addEventListener('click', closePicker);
  $('#picker').addEventListener('click', (e) => e.target.id === 'picker' && closePicker());
  $('#exportBtn').addEventListener('click', exportFS);
  $('#pngBtn').addEventListener('click', exportPNG);
  $('#recBtn').addEventListener('click', recordVideo);
  $('#codeBtn').addEventListener('click', () => toggleCode());
  $('#codeClose').addEventListener('click', () => toggleCode(false));
  $('#exposeAll').addEventListener('change', () => toggleCode(true));
  $('#copyCode').addEventListener('click', () => {
    const ta = $('#codeText');
    const fallback = () => {
      ta.focus();
      ta.select();
      try { document.execCommand('copy'); toast('Copied'); } catch (e) { toast('Select the code and press Ctrl/Cmd+C'); }
    };
    if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(() => toast('Copied'), fallback);
    else fallback();
  });
  $('#saveLook').addEventListener('click', saveToLibrary);
  $('#deleteLook').addEventListener('click', deleteFromLibrary);
  $('#downloadLook').addEventListener('click', () => download(`Portal-${slug(comp.name)}.look.json`, JSON.stringify(comp, null, 2), 'application/json'));
  $('#openLook').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const c = sanitize(JSON.parse(await f.text()));
      if (!c) throw new Error('Not a look file');
      loadComp(c);
      toast(`Opened "${c.name}"`);
    } catch (err) {
      uiAlert('Could not open that file: ' + err.message);
    }
  });
  document.querySelectorAll('#srcSeg button').forEach((b) => b.addEventListener('click', () => setSource(b.dataset.src)));
  $('#tapBtn').addEventListener('click', tapKick);
  $('#sizeSel').addEventListener('change', async (e) => {
    let v = e.target.value;
    if (v === 'custom') {
      const s = await uiPrompt('Output size in pixels, e.g. 2880x960', `${view.w}x${view.h}`);
      if (!s) return renderSizeMenu();
      v = s;
    }
    const m = v.match(/(\d+)\s*[x×*]\s*(\d+)/);
    if (!m) return renderSizeMenu();
    view.w = Math.min(8192, Math.max(16, +m[1]));
    view.h = Math.min(8192, Math.max(16, +m[2]));
    renderSizeMenu();
    save();
  });
  $('#qualSel').value = String(view.quality);
  $('#qualSel').addEventListener('change', (e) => {
    view.quality = parseFloat(e.target.value);
    save();
  });
  $('#pauseBtn').addEventListener('click', () => {
    const now = performance.now();
    if (paused) {
      t0 = now - pausedAt * 1000;
      paused = false;
    } else {
      pausedAt = (now - t0) / 1000;
      paused = true;
    }
    $('#pauseBtn').textContent = paused ? 'Play' : 'Pause';
  });
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space') return;
    const t = e.target.tagName;
    if (t === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
    if (t === 'TEXTAREA' || t === 'SELECT') return;
    e.preventDefault();
    tapKick();
  });
  window.addEventListener('keydown', (e) => e.key === 'Escape' && (closePicker(), toggleCode(false)));

  renderPresetMenu();
  renderSizeMenu();
  setSource('off');
  renderAll();
  requestAnimationFrame(frame);
}

init();

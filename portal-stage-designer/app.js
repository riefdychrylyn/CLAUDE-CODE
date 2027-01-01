/* Portal stage designer. All lengths are metres.
   x: 0 is the room's centre line. z: 0 is the back wall, + towards the guests. y: 0 is the floor.
   An item's x,z is its centre and y its underside; its front faces the guests (+z) at angle 0. */
{
const $ = id => document.getElementById(id), T = THREE, PERSON = 1.6, EYES = 1.5, KEY = 'portal-stage-designer';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), r2 = v => Math.round(v * 100) / 100, m = v => r2(v).toFixed(2) + ' m';

/* ---------- what can be added ---------- */
const LOOKS = ['Painted concrete, 07-B', 'Rusty metal sheets', 'Graffiti boards', 'Weathered frame', 'Camo netting'];
// fixed: size can't change. extra: [key, label, min, max, step, default]
const TYPES = {
  person:   {label: '1.6 m person', w: .5, h: PERSON, d: .3, color: '#ffe600', fixed: 1},
  led:      {label: 'LED wall', w: 4, h: 2, d: .1, color: '#c8202b', extra: [['pitch', 'Pixel pitch (mm)', 1, 20, .1, 3.9]]},
  tower:    {label: 'Screen tower', w: 3.5, h: 2.5, d: .5, color: '#c8202b', extra: [['n', 'Steps', 1, 8, 1, 3], ['pitch', 'Pixel pitch (mm)', 1, 20, .1, 3.9]]},
  deck:     {label: 'Stage deck', w: 6, h: .8, d: 3, color: '#3a3a38', extra: [['bend', 'Curve towards guests (°)', 0, 180, 2.5, 0]]},
  stairs:   {label: 'Stairs', w: 1.2, h: .8, d: 1.2, color: '#5a5a56', extra: [['n', 'Steps', 1, 12, 1, 4]]},
  booth:    {label: 'DJ booth', w: 2, h: 1, d: .8, color: '#1d1d1c'},
  truss:    {label: 'Truss', w: 8, h: .3, d: .3, color: '#9a9a96'},
  canopy:   {label: 'Ceiling canopy', w: 12, h: .7, d: 7, color: '#efe6d8', extra: [['n', 'Scallops', 1, 12, 1, 4]]},
  speaker:  {label: 'Speaker stack', w: .7, h: 2, d: .8, color: '#1d1d1c', extra: [['n', 'Boxes', 1, 8, 1, 2]]},
  light:    {label: 'Moving light', w: .4, h: .6, d: .4, color: '#ffffff', extra: [['tilt', 'Tilt down (°)', -90, 90, 5, 25]]},
  projector:{label: 'Projector', w: .5, h: .2, d: .5, color: '#ffffff', extra: [['ratio', 'Throw ratio', .2, 10, .1, 1.2], ['dist', 'Distance to image (m)', .5, 40, .5, 8], ['tilt', 'Tilt down (°)', -90, 90, 1, 8]]},
  boxes:    {label: 'Cardboard wall', w: 4, h: 2.6, d: .6, color: '#c79a63', extra: [['relief', 'Depth range (m)', 0, .6, .05, .15], ['big', 'Largest box (m)', .4, 1.2, .2, .8], ['crest', 'Uneven top (m)', 0, 1, .2, .2], ['seed', 'Arrangement no.', 1, 999, 1, 1], ['gap', 'Opening width (m)', 0, 20, .2, 0], ['gapx', 'Opening, right of middle', -60, 60, .2, 0], ['gapy', 'Opening starts at (m)', 0, 20, .2, 1], ['bend', 'Curve towards guests (°)', 0, 180, 2.5, 0]]},
  screen:   {label: 'Projection surface', w: 4, h: 2.5, d: .05, color: '#f4f4f1', extra: [['worn', 'Surface', 1, 2, 1, 1, ['Clean', 'Weathered']]]},
  scenery:  {label: 'Painted scenery', w: 2, h: 2, d: .4, color: '#ffffff', extra: [['look', 'Look', 1, LOOKS.length, 1, 1, LOOKS], ['seed', 'Pattern no.', 1, 999, 1, 1]]},
  ring:     {label: 'Gold ring and door', w: 2.4, h: 2.4, d: .15, color: '#e0a526'},
  barrier:  {label: 'Crowd barrier', w: 3, h: 1.1, d: .5, color: '#9a9a96'},
  crowd:    {label: 'Guests', w: 10, h: PERSON, d: 8, color: '#8d8d88', flat: 1, extra: [['n', 'People', 1, 1000, 1, 200]]},
  pillar:   {label: 'Venue pillar', w: .5, h: 5, d: .5, color: '#a9a9a4'},
  fixture:  {label: 'Venue fixture', w: .9, h: 2.1, d: .06, color: '#3b3f3e'},
  block:    {label: 'Plain block', w: 1, h: 1, d: 1, color: '#8d8d88'}
};
const SCREENS = {led: 1, tower: 1};
let seq = 1;
const make = (type, o = {}) => {
  const t = TYPES[type], it = {id: 'i' + seq++, type, name: t.label, x: 0, y: 0, z: 0, w: t.w, h: t.h, d: t.d, r: 0, color: t.color, hidden: false, locked: false};
  for (const e of t.extra || []) it[e[0]] = e[5];
  return Object.assign(it, o);
};
const blank = () => ({name: 'New stage', room: {w: 16, d: 20, h: 5}, guests: 200, snap: .1, items: [make('person', {x: 0, z: 6, name: '1.6 m person'})]});
const portal = () => ({name: 'Portal stage', room: {w: 16, d: 20, h: 5}, guests: 200, snap: .1, items: [
  make('person', {name: '1.6 m person', x: 2, z: 7.5}),
  make('person', {name: '1.6 m DJ', x: 0, y: .8, z: 2.1}),
  make('deck', {name: 'Stage deck', w: 12, d: 3, z: 2.5}),
  make('led', {name: 'Lower LED wall', w: 12, h: 1, z: 4.05}),
  make('led', {name: 'DJ backdrop spine', w: 2, h: 3, y: .8, z: 1.25}),
  make('tower', {name: 'Screen tower left', x: -3.75, y: .8, z: 1.5}),
  make('tower', {name: 'Screen tower right', x: 3.75, y: .8, z: 1.5}),
  make('booth', {name: 'DJ booth', y: .8, z: 3.2}),
  make('canopy', {name: 'Ceiling canopy', w: 14, d: 7, y: 4.2, z: 4.5}),
  make('speaker', {name: 'Speakers left', x: -7, z: 4}),
  make('speaker', {name: 'Speakers right', x: 7, z: 4}),
  make('crowd', {name: 'Guests', w: 12, d: 10, z: 13, hidden: true})]});

const cardboard = () => { // four 4 × 2.6 m walls of boxes in one line, wings turned 35°. The DJ stands inside it: boxes in front to 1 m, open above, nothing projected behind
  const Q = 35 * Math.PI / 180, front = 3.1, up = .8, d = .6, g = 'cardboard', items = [], X = v => Math.round(v * 1e4) / 1e4;
  const cx = 4 + 2 * Math.cos(Q) + d / 2 * Math.sin(Q), cz = front + 2 * Math.sin(Q) - d / 2 * Math.cos(Q), spots = [[-cx, cz, 35], [-2, front - d / 2, 0], [2, front - d / 2, 0], [cx, cz, -35]];
  items.push(make('person', {name: '1.6 m person', x: 2.6, z: 8}), make('person', {name: '1.6 m DJ', x: 0, y: up + .3, z: 1.5}));
  spots.forEach(([x, z, r], k) => items.push(make('boxes', {name: `Block ${k + 1}`, x: X(x), y: up, z: X(z), r, d, g, seed: [7, 12, 23, 31][k], ...(k === 1 ? {gap: 2, gapx: 2} : k === 2 ? {gap: 2, gapx: -2} : {})})));
  items.push(make('deck', {name: 'Stage deck', w: 8, h: up, d: 2.8, z: front - 1.4, color: '#2a2a28'}));
  for (const [n, k] of [['left', 0], ['right', 3]]) items.push(make('deck', {name: `Plinth ${n}`, w: 4.16, h: up, d, x: X(spots[k][0]), z: X(spots[k][1]), r: spots[k][2], color: '#2a2a28'}));
  items.push(make('deck', {name: 'DJ riser', w: 2.4, h: .3, d: 1.5, y: up, z: 1.7, color: '#2a2a28'}), make('booth', {name: 'DJ table', y: up + .3, h: .9, z: 2.1, d: .6}), make('block', {name: 'Black drape behind DJ', w: 4, h: 3.2, d: .05, y: up, z: .4, color: '#111110'}), make('canopy', {name: 'Ceiling canopy', w: 14, d: 7, y: 4.2, z: 6.2}));
  // one projector per wall, all on one truss: the wing pair sits square to its wing
  const wx = X(4 + 2 * Math.cos(Q) - 8 * Math.sin(Q)), pz = X(front + 7.7); [[-wx, -145, 1.7, 7.97, 13.4], [-2, 180, 1.65, 7.69, 13.9], [2, 180, 1.65, 7.69, 13.9], [wx, 145, 1.7, 7.97, 13.4]].forEach(([x, r, ratio, dist, tilt], k) => items.push(make('projector', {name: `Projector ${k + 1}`, x, y: 3.9, z: pz, r, ratio, dist, tilt})));
  items.push(make('truss', {name: 'Projector truss', w: 6, y: 4.15, z: pz}), make('speaker', {name: 'Speakers left', x: -7.4, z: 6.5}), make('speaker', {name: 'Speakers right', x: 7.4, z: 6.5}), make('crowd', {name: 'Guests', w: 12, d: 11, z: 13.5, hidden: true}));
  return {name: 'Portal cardboard stage', room: {w: 16, d: 20, h: 5}, guests: 200, snap: .1, items};
};

const studio = () => { // Evolve Arts dance studio, Singapore. Sizes are estimates read off the listing photos, taking each exit door as 0.9 × 2.1 m. The black curtain end is the back wall
  const W = 4.9, D = 10.5, H = 4, L = -W / 2, items = [make('person', {name: '1.6 m person', x: .6, z: 6})];
  const fx = (name, w, h, d, x, y, z, color, o = {}) => items.push(make('fixture', {name, w, h, d, x, y, z, color, locked: true, ...o}));
  fx('Exit door, curtain end', .95, 2.1, .06, L + .03, 0, .63, '#3b3f3e', {r: 90}); fx('Exit sign, curtain end', .35, .15, .06, L + .03, 2.3, .63, '#19c37d', {r: 90});
  fx('Exit door, cabinet end', .9, 2.1, .06, L + .85, 0, D - .03, '#3b3f3e'); fx('Exit sign, cabinet end', .35, .15, .06, L + .85, 2.3, D - .03, '#19c37d');
  fx('Cabinets', 2.8, 1.8, .55, W / 2 - .3 - 1.4, 0, D - .275, '#e9e7e1');
  fx('Black curtain', 2, 3.6, .04, 0, 0, .02, '#111110'); fx('Black box at the ceiling', .75, .37, .3, 0, 3.63, .15, '#111110');
  for (let k = 0; k < 4; k++) fx(`Mirror on wheels ${k + 1}`, 1.2, 1.93, .08, -1.8 + k * 1.2, 0, .1, '#cfd6d9', {locked: false});
  [8.13, 5.17, 2.17].forEach((z, k) => fx(`Blue acoustic panel ${k + 1}`, 1.3, 1.3, .05, L + .025, 1.8, z, '#1f2fbf', {r: 90}));
  fx('Window ledge', D, 1.2, .3, W / 2 - .15, 0, D / 2, '#dcdcd6', {r: 90});
  [2, 5.2, 8.5].forEach((z, k) => fx(`Blue window curtain ${k + 1}`, 1.5, 1.6, .06, W / 2 - .03, 1.5, z, '#2a4fd0', {r: 90}));
  [3.5, 7.5].forEach((z, k) => fx(`Air-con ${k + 1}`, .9, .3, .25, W / 2 - .125, 3.4, z, '#f1f1ee', {r: 90}));
  return {name: 'Evolve Arts dance studio (estimate)', room: {w: W, d: D, h: H}, guests: 30, snap: .1, items};
};

const caliente = () => { // Caliente Mega Room, Midland House, Singapore: Green room (7 × 11 m) and Yellow room (7 × 8 m) joined. Sizes are the listing's own; doors and fixtures are placed from its photos. The straight 14 m mirror wall is the back wall
  const W = 14, D = 11, H = 2.7, items = [make('person', {name: '1.6 m person', x: 1, z: 6})];
  const fx = (name, w, h, d, x, y, z, color, o = {}) => items.push(make('fixture', {name, w, h, d, x, y, z, color, locked: true, ...o}));
  fx('Lounge next door (not part of the room)', 7, H, 3, -3.5, 0, 9.5, '#bdbdb7');
  fx('Wall mirrors, Yellow room side', 6.6, 2, .04, -3.5, 0, .02, '#cfd6d9'); fx('Wall mirrors, Green room side', 6.6, 2, .04, 3.5, 0, .02, '#cfd6d9'); fx('Pier between the mirrors', .35, H, .35, 0, 0, .175, '#e9e7e1');
  fx('Folding wall, stacked open', .9, 2.6, 1, 0, 0, 7.5, '#b9ad6e'); fx('Folding wall track (wall is open)', .1, .02, 6.65, 0, 0, 3.675, '#8d8d88');
  fx('Windows', 10, 1.2, .06, W / 2 - .03, .9, 5.5, '#b9767a', {r: 90});
  fx('Door, Green room', .95, 2.1, .06, 4.5, 0, D - .03, '#7a2530'); fx('Door, Yellow room', .95, 2.1, .06, -3.75, 0, 8 - .03, '#7a2530');
  return {name: 'Caliente Mega Room (from the listing)', room: {w: W, d: D, h: H}, guests: 50, snap: .1, items};
};

const port37 = () => { // PORT37, 37 Keppel Road #04-01D, Singapore. Sizes are the venue's own technical brief and as-built floor plan (11 Sep 2026); heights of fixtures are read from its photos. The LED wall is the back wall. X is metres from the left wall, Z from the LED wall
  const W = 15.2, D = 9, H = 5.5, M = 2.6, U = 2.4, O = '#d4552d', items = [make('person', {name: '1.6 m person', x: .75, z: 4})];
  const add = (type, name, w, h, d, X, y, Z, color, o = {}) => items.push(make(type, {name, w, h, d, x: r2(X - W / 2), y, z: Z, color, locked: true, venue: true, skin: 'p37/' + name.split(' (')[0].toLowerCase().replace(/[^a-z0-9]+/g, '-'), ...o})), fx = (...a) => add('fixture', ...a);
  add('led', 'House LED wall (7.04 × 2.4 m)', 7.04, 2.4, .1, 8.35, .2, .22, '#dfe9ee', {pitch: 1.9});
  fx('High windows', 11.7, 1.9, .06, 9.25, 2.62, .03, '#22282b'); fx('Back exit door', 1, 2.1, .06, 2.61, 0, .03, '#3b3f3e'); fx('Exit sign', .35, .15, .06, 2.61, 2.25, .03, '#19c37d');
  fx('Foyer (outside the room)', 3.72, U, 2.85, 1.86, 0, 7.575, '#e9e7e1'); fx('Foyer wall', 2, U, .65, 1, 0, 5.825, '#e9e7e1'); fx('Drinks fridges', 1.5, 2, .6, 2.75, 0, 5.83, '#141413');
  fx('Container door, way in (2.2 × 2.2 m)', 2.2, 2.2, .06, 3.75, 0, 7.55, '#c8402a', {r: 90}); fx('Electrical cabinet', .65, 1.2, .34, 4.18, .8, 8.83, '#e9e7e1');
  fx('Shutters on the left wall', 5.3, U, .18, .09, 0, 2.82, '#55595a', {r: 90});
  const C = {clear: true}; fx('Mezzanine, left (staff only, 2.4 m clear under)', 1.94, M - U, 5.5, .97, U, 2.75, O, C); fx('Mezzanine over the foyer', 3.72, M - U, 3.5, 1.86, U, 7.25, O, C);
  fx('Mezzanine, rear (staff only, 2.4 m clear under)', 11.48, M - U, 2.75, 9.46, U, 7.625, O, C); fx('Mezzanine, right (staff only, 2.4 m clear under)', 2.72, M - U, 4.58, 13.84, U, 3.96, O, C); fx('Stair landing', .68, M - U, 1.07, 14.86, U, 1.135, O, C);
  add('stairs', 'Stairs to the mezzanine, left (1.2 m wide)', 1.2, M, 3.34, 2.57, 0, 3.8, O, {n: 12, r: 180}); add('stairs', 'Stairs to the mezzanine, right (0.93 m wide)', .93, M, 2.28, 13.38, 0, 1.13, O, {n: 12, r: -90});
  [[3.68, 5.52], [6.68, 6.53], [9.63, 6.53], [12.52, 6.53], [12.52, 1.72], [1.81, .1], [1.81, 2.72]].forEach(([X, Z], k) => fx(`Mezzanine leg ${k + 1}`, .12, U, .12, X, 0, Z, O));
  fx('Rail, rear mezzanine', 8.75, .05, .05, 8.095, M + 1, 6.27, O); fx('Rail, right mezzanine', 4.58, .05, .05, 12.49, M + 1, 3.96, O, {r: 90}); fx('Rail, left mezzanine', 2.13, .05, .05, 1.92, M + 1, 1.065, O, {r: 90});
  fx('Container feature above the mezzanine', 2.44, 2.6, 2.4, 11.98, M, 5.9, O, {r: 45}); fx('See-through screen on the container (2.0 × 2.2 m)', 2, 2.2, .04, 11.1, M + .2, 5.02, '#dfe9ee', {r: 45});
  // hanging rails and folding arms: heights measured across four of the venue's photos, good to about 10 cm. Nothing here is from the brief, so tape-measure it
  for (const [n, X, Z, w, y, r] of [['front', 8, 1.4, 4.1, 3.94, 0], ['rear', 8, 5.05, 4.1, 3.94, 0], ['left', 6.1, 3.22, 3.65, 3.94, 90], ['right', 9.77, 3.22, 3.65, 3.94, 90], ['inner 1', 7.87, 3.07, 2.95, 4.06, 0], ['inner 2', 7.87, 3.67, 2.95, 4.06, 0]]) fx(`Hanging rail, ${n} (about 4 m up)`, w, .06, .06, X, y, Z, '#1d1d1c', {r});
  [[6.83, 1.4, 3.35], [8.68, 1.4, 3.35], [7.1, 3.07, 3.65], [7.8, 3.07, 3.65], [6.8, 3.67, 3.6], [8.85, 3.67, 3.75], [6.66, 5.05, 3.35], [9.3, 5.05, 3.3]].forEach(([X, Z, y], k) => fx(`Folding arm ${k + 1}`, .3, r2((k > 1 && k < 6 ? 4.06 : 3.94) - y), .3, X, y, Z, '#1d1d1c', {locked: false}));
  return {name: 'PORT37 (from the venue’s plan)', room: {w: W, d: D, h: H}, guests: 100, snap: .1, skin: 'port37', items};
};

const port37stage = () => { // a quarter circle of cardboard in PORT37, from the house LED wall round to the right mezzanine. Black boxes, never lit, to 1.65 m, so guests can stand right against it, then two curved blocks lit from 1.65 to 3.85 m, one projector each. Nobody goes on the mezzanine: the VJ stands on the floor inside a 1 × 1 m tower that carries both projectors
  const S37 = port37(), items = S37.items.filter(i => i.type !== 'person'), n4 = v => Math.round(v * 1e4) / 1e4, add = (type, o) => items.push(make(type, o));
  items.find(i => i.type === 'led').color = '#121416'; // the house LED wall is off
  const arm = items.find(i => i.name === 'Folding arm 2'); arm.x = -.3; arm.name = 'Folding arm 2, slid clear of the beam';
  // 3.85 m is the highest picture that still passes under the front rail (3.94 m) with about 15 cm to spare
  const cx = .8, cz = 4.1, q = 2.7 / (Math.PI / 4), d = .35, low = 1.65, lit = 2.2, floor = 1.1, on = (deg, back) => { const a = deg * Math.PI / 180, s = q + back; return {x: n4(cx + s * Math.sin(a)), z: n4(cz - s * Math.cos(a)), r: -deg}; }; // a point round the curve, this far behind its front
  add('person', {name: '1.6 m person', x: 1.9, z: 5.3}); add('person', {name: '1.6 m DJ', ...on(45, .72), y: floor}); add('person', {name: '1.6 m VJ', x: -3.3, z: 5.78, r: 90});
  [22.5, 67.5].forEach((a, k) => add('boxes', {name: `Lit block ${k + 1}`, ...on(a, d / 2), y: low, w: 2.7, h: lit, d, bend: 45, g: 'cardboard', relief: .1, crest: 0, seed: [7, 23][k], gap: 1.6, gapx: k ? -1.35 : 1.35, gapy: .2}));
  [22.5, 67.5].forEach((a, k) => add('boxes', {name: `Black boxes ${k + 1}, not lit`, color: '#1a1a19', ...on(a, d / 2), w: 2.7, h: low, d, bend: 45, g: 'base', relief: .1, crest: 0, seed: [12, 31][k]}));
  add('deck', {name: 'DJ platform', ...on(45, d + .33), w: 1.3, h: floor, d: .65, color: '#2a2a28'}); add('booth', {name: 'DJ table on the box ledge', ...on(45, .3), y: low + .2, w: 1.4, h: .15, d: .4});
  const s0 = on(45, .62); add('stairs', {name: 'DJ steps', x: n4(s0.x + .778), z: n4(s0.z + .778), r: 45, w: .5, h: floor, d: .9, n: 6});
  add('booth', {name: 'VJ table', x: -2.95, z: 5.6, w: .7, h: 1, d: .3, r: 90});
  for (const [n, x, z] of [['1', -3.72, 5.08], ['2', -2.82, 5.08], ['3', -3.72, 5.98], ['4', -2.82, 5.98]]) add('truss', {name: `Tower leg ${n}`, x, z, w: .1, h: 3.15, d: .1});
  for (const [n, z] of [['front', 5.08], ['back', 5.98]]) add('truss', {name: `Tower top, ${n}`, x: -3.27, z, y: 3.15, w: 1, h: .1, d: .1});
  // throw 1.36 = a 16:9 picture that covers a 4 × 2.6 m block from 6.3 m
  [[-2.7, 5.28, 22.5], [-2.7, 5.8, 67.5]].forEach(([x, z, a], k) => { const t = on(a, 0), dx = t.x - x, dz = t.z - z, f = Math.hypot(dx, dz), Y = 3, D = Y - low - lit / 2; add('projector', {name: `Projector ${k + 1}, for Lit block ${k + 1}`, x: n4(x - dx / f * .25), y: Y - .1, z: n4(z - dz / f * .25), r: n4(Math.atan2(dx, dz) * 180 / Math.PI), ratio: 1.36, dist: n4(Math.hypot(f, D)), tilt: n4(Math.atan2(D, f) * 180 / Math.PI)}); });
  add('speaker', {name: 'Speakers left', x: .2, z: .8, w: .5, h: 1.8, d: .5, r: -20}); add('speaker', {name: 'Speakers right', x: 4.5, z: 4.75, w: .5, h: 1.8, d: .5, r: -70});
  add('crowd', {name: 'Guests, up against the stage', x: .7, w: 5, d: 3.8, z: 4.1, n: 55, hidden: true}); add('crowd', {name: 'Guests, under the mezzanine', x: 1, w: 6.6, d: 2.1, z: 7.6, n: 45, hidden: true});
  return {...S37, name: 'Curved cardboard stage in PORT37', guests: 100, items};
};

const port37set = () => { // the shack and billboard from the user's photo of PORT37, measured off it with the venue's own mezzanine legs for scale: a 4.05 m wall set 14° off square in front of the hanging container, screen above, scenery below. Good to about 10 cm
  const S37 = port37(), items = S37.items.filter(i => i.type !== 'person'), n4 = v => Math.round(v * 1e4) / 1e4, add = (type, o) => items.push(make(type, o)), R = -104, A = R * Math.PI / 180;
  const on = (along, out) => ({x: n4(3.59 + along * Math.cos(A) + out * Math.sin(A)), z: n4(1.7 - along * Math.sin(A) + out * Math.cos(A)), r: R}); // metres along the wall from its end by the LED wall, and out in front of it
  items.find(i => i.type === 'led').color = '#121416'; // the house LED wall is off
  const arm = items.find(i => i.name === 'Folding arm 8'); arm.x = .8; arm.name = 'Folding arm 8, slid clear of the beam';
  add('person', {name: '1.6 m person', x: 1.55, z: 5.55, r: -104});
  add('scenery', {name: 'Shack 07-B, painted concrete', skin: 'set/shack-a', ...on(1.015, -.16), w: 2.03, h: 1.92, d: .42, look: 1, seed: 7, g: 'shack'}); add('scenery', {name: 'Shack 07-B, rusty sheets', skin: 'set/shack-b', ...on(3.04, -.15), w: 2.02, h: 1.92, d: .6, look: 2, seed: 5, g: 'shack'});
  add('block', {name: 'Ledge under the screen', skin: 'set/ledge', ...on(2, -.1), y: 1.92, w: 4.2, h: .16, d: .62, color: '#5b5146'});
  add('screen', {name: 'Projection screen', skin: 'set/screen', ...on(1.99, .01), y: 2.21, w: 3.66, h: 1.41, d: .05, color: '#e6dcc6', worn: 2}); add('scenery', {name: 'Screen frame', skin: 'set/frame', ...on(1.99, .02), y: 2.08, w: 3.92, h: 1.67, d: .12, look: 4, seed: 3});
  add('scenery', {name: 'Netting, by the LED wall', ...on(-.3, -.5), w: .7, h: 3.9, d: .2, look: 5, seed: 2}); add('scenery', {name: 'Netting, above the screen', ...on(1.1, -.3), y: 3.3, w: 2.4, h: .75, d: .2, look: 5, seed: 6});
  add('scenery', {name: 'Graffiti boards behind the rail', skin: 'set/boards', x: -.1, y: 2.62, z: 6.6, r: 180, w: 6.8, h: 1.55, d: .08, look: 3, seed: 11});
  add('block', {name: 'Pallet stack', skin: 'set/pallets', x: 1.55, z: 8.05, w: 1.7, h: .95, d: 1, color: '#9a7a58'}); add('block', {name: 'Flight case', skin: 'set/case', x: -1.6, z: 8.45, w: 1.3, h: .5, d: .5, color: '#1d1d1c'});
  // not in the photo: one projector square on to the screen at the 6.3 m minimum, on the VJ's 1 × 1 m tower
  const lens = on(1.99, 6.335), Y = 3, D = Y - 2.915, back = on(1.99, 6.585); add('projector', {name: 'Projector, for the screen', ...back, y: Y - .1, r: 76, ratio: 1.36, dist: n4(Math.hypot(6.3, D)), tilt: n4(Math.atan2(D, 6.3) * 180 / Math.PI)});
  const tx = n4(lens.x - .55), tz = lens.z; for (const [n, a, b] of [['1', -.45, -.45], ['2', .45, -.45], ['3', -.45, .45], ['4', .45, .45]]) add('truss', {name: `Tower leg ${n}`, x: n4(tx + a), z: n4(tz + b), w: .1, h: 2.8, d: .1}); for (const [n, b] of [['front', -.45], ['back', .45]]) add('truss', {name: `Tower top, ${n}`, x: tx, z: n4(tz + b), y: 2.8, w: 1, h: .1, d: .1});
  add('booth', {name: 'VJ table', x: n4(tx + .3), z: tz, w: .7, h: 1, d: .3, r: 90}); add('person', {name: '1.6 m VJ', x: n4(tx - .1), z: tz, r: 90});
  add('crowd', {name: 'Guests, facing the screen', x: .1, z: 3.6, w: 5.2, d: 3.6, n: 55, hidden: true}); add('crowd', {name: 'Guests, under the mezzanine', x: -1.2, w: 4.2, d: 1.4, z: 7.3, n: 25, hidden: true});
  return {...S37, name: 'Shack and screen in PORT37', guests: 100, photo: true, items};
};

/* ---------- reading a saved design ---------- */
const num = (v, a, b, def) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : def;
const clean = s => {
  if (!s || typeof s !== 'object' || !Array.isArray(s.items) || !s.room) throw Error('not a design');
  const R = s.room, o = {name: String(s.name || 'Stage').slice(0, 80), room: {w: num(R.w, 2, 200, 16), d: num(R.d, 2, 200, 20), h: num(R.h, 2, 60, 5)}, guests: num(s.guests, 0, 20000, 200), snap: num(s.snap, 0, 1, .1), items: []}; if (typeof s.skin === 'string' && /^[a-z0-9]{1,20}$/.test(s.skin)) o.skin = s.skin; if (s.photo === true) o.photo = true; // skin: the photo textures that fit this room
  for (const i of s.items.slice(0, 600)) {
    if (!i || !Object.hasOwn(TYPES, i.type)) continue;
    const t = TYPES[i.type], n = make(i.type);
    n.name = String(i.name || t.label).slice(0, 60);
    for (const k of ['x', 'y', 'z']) n[k] = num(i[k], -300, 300, 0);
    n.r = num(i.r, -360, 360, 0);
    if (!t.fixed) { n.w = num(i.w, .02, 200, t.w); n.d = num(i.d, .02, 200, t.d); if (!t.flat) n.h = num(i.h, .02, 60, t.h); }
    for (const e of t.extra || []) n[e[0]] = num(i[e[0]], e[2], e[3], e[5]);
    if (/^#[0-9a-f]{6}$/i.test(i.color)) n.color = i.color;
    if (typeof i.g === 'string' && i.g) n.g = i.g.slice(0, 40); n.hidden = !!i.hidden; n.locked = !!i.locked; if (i.venue === true) n.venue = true; if (typeof i.skin === 'string' && i.skin) n.skin = i.skin.slice(0, 60); if (i.clear === true) n.clear = true; // venue: part of the building, so left out of the kit list
    o.items.push(n);
  }
  return o;
};
const pack = () => JSON.stringify({app: KEY, version: 1, units: 'metres', ...S, items: S.items.map(({id, ...i}) => i)}, null, 1);

let S = portal(), sel = null, view = '3d', show = false, past = [], future = [], now = '', saved = null, solo = true, by = {m: .5, a: 15, s: 10}; // solo: a block in a row is moved on its own; by: how far one press of a button goes, in metres, degrees and percent
let shown = 'tunnel', also = new Set(), many = false, own = false; // also: ids selected besides sel; many: every click adds or removes; own: a selection turns item by item, each on its spot
const cur = () => S.items.find(i => i.id === sel), picked = () => S.items.filter(i => i.id === sel || also.has(i.id));

/* ---------- 3D set-up ---------- */
const box = $('view'), scene = new T.Scene(), persp = new T.PerspectiveCamera(45, 1, .05, 500), ortho = new T.OrthographicCamera(-1, 1, 1, -1, -300, 600);
let gl, cam = persp, ctl, dirty = true;
const ray = new T.Raycaster(), stage = new T.Group(), roomG = new T.Group(), gizmo = new T.Group(), meshes = new Map();
scene.add(stage, roomG, gizmo);
const amb = new T.HemisphereLight(0xffffff, 0xb0b0a8, .75), sun = new T.DirectionalLight(0xffffff, .5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
scene.add(amb, sun, sun.target);
const draw = () => { dirty = true; };
const noPick = o => { o.raycast = () => {}; return o; };
const free = g => { g.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(x => x.dispose()); if (o.isInstancedMesh) o.dispose(); }); g.clear(); };

/* ---------- shapes ---------- */
const merge = gs => {
  const P = [], N = [];
  for (const g of gs) { const n = g.toNonIndexed(); P.push(...n.attributes.position.array); N.push(...n.attributes.normal.array); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return o;
};
const cap = (r, len, x, y, z = 0, rz = 0, sz = 1) => new T.CapsuleGeometry(r, len, 4, 10).scale(1, 1, sz).rotateZ(rz).translate(x, y, z);
const HUMAN = merge([ // exactly 1.60 m from soles to crown
  new T.SphereGeometry(.105, 16, 12).scale(.88, 1.1, 1).translate(0, 1.4845, 0), cap(.045, .1, 0, 1.36),
  cap(.145, .3, 0, 1.07, 0, 0, .7), cap(.13, .06, 0, .83, 0, 0, .75),
  cap(.042, .5, -.2, 1.02, 0, -.08), cap(.042, .5, .2, 1.02, 0, .08),
  cap(.065, .64, -.082, .45), cap(.065, .64, .082, .45),
  new T.BoxGeometry(.09, .07, .24).translate(-.085, .035, .04), new T.BoxGeometry(.09, .07, .24).translate(.085, .035, .04)]);
HUMAN.keep = true;
const mat = (c, o = {}) => new T.MeshLambertMaterial({color: c, ...o});
const cube = (g, w, h, d, x, y, z, mt) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), mt); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const segs = (pts, color, o = {}) => noPick(new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pts, 3)), new T.LineBasicMaterial({color, ...o})));
const screenMat = c => mat(c, {emissive: c, emissiveIntensity: show ? .85 : .12});
const cabinets = (g, w, h, x, y, z) => { // half-metre LED cabinets drawn on the front face
  const p = [], nx = Math.max(1, Math.round(w / .5)), ny = Math.max(1, Math.round(h / .5));
  for (let i = 0; i <= Math.min(nx, 200); i++) p.push(x - w / 2 + w * i / nx, y, z, x - w / 2 + w * i / nx, y + h, z);
  for (let i = 0; i <= Math.min(ny, 200); i++) p.push(x - w / 2, y + h * i / ny, z, x + w / 2, y + h * i / ny, z);
  g.add(segs(p, show ? 0x000000 : 0xffffff, {transparent: true, opacity: .3}));
};
const levels = i => Array.from({length: i.n}, (_, k) => ({w: i.w * (1 - k / i.n * .75), h: i.h / i.n, y: k * i.h / i.n}));
const proxy = (g, i) => g.add(Object.assign(new T.Mesh(new T.BoxGeometry(i.w, i.h, i.d), new T.MeshBasicMaterial({visible: false})), {})) && g.children[g.children.length - 1].position.set(0, i.h / 2, 0);
const aim = i => { const a = i.tilt * Math.PI / 180; return new T.Vector3(0, -Math.sin(a), Math.cos(a)); };
// a curved wall or deck: its width is measured along the front face, and both ends curl towards the guests. s is how far behind the front a point sits, a how far round the curve it is
const arc = i => i.bend > 0 ? i.w / (i.bend * Math.PI / 180) : 0;
const curl = (i, x, z) => { const q = arc(i); if (!q) return {x, z, a: 0}; const a = x / q, s = q + i.d / 2 - z; return {x: s * Math.sin(a), z: i.d / 2 + q - s * Math.cos(a), a: -a}; };
const rim = i => { const n = i.bend > 0 ? 32 : 1, p = []; for (let k = 0; k <= n; k++) p.push(curl(i, i.w * (k / n - .5), i.d / 2)); for (let k = n; k >= 0; k--) p.push(curl(i, i.w * (k / n - .5), -i.d / 2)); return p; };
const shell = (i, h = i.h) => i.bend > 0 ? new T.ExtrudeGeometry(new T.Shape(rim(i).map(p => new T.Vector2(p.x, p.z))), {depth: h, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, h / 2, 0) : new T.BoxGeometry(i.w, h, i.d); // centred on its height
// packs closed boxes on a 20 cm grid so the wall is filled exactly: same number, same arrangement. s: how far a front sits back from the foremost one
const opening = i => { const x0 = Math.max(-i.w / 2, i.gapx - i.gap / 2), x1 = Math.min(i.w / 2, i.gapx + i.gap / 2); return i.gap > 0 && x1 - x0 > .01 && i.gapy < i.h ? {x0, x1, y: i.gapy} : null; }; // the gap a DJ shows through, open at the top
const packed = i => {
  let q = (Math.floor(i.seed) * 7919 + 13) >>> 0; const rnd = () => { q = (q + 0x6D2B79F5) >>> 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const nx = clamp(Math.round(i.w / .2), 1, 120), ny = clamp(Math.round(i.h / .2), 1, 60), cw = i.w / nx, ch = i.h / ny, full = Array.from({length: ny}, () => Array(nx).fill(0)), max = Math.max(2, Math.round(i.big / .2)), out = [], rel = Math.min(i.relief, Math.max(0, i.d - .1)), L = Math.floor(rel / .05 + 1e-6);
  const cut = Math.min(ny - 1, Math.round(i.crest / .2)); if (cut) for (let x = 0; x < nx;) { const n = 2 + Math.floor(rnd() * 3), c = rnd() < .45 && x && x + n < nx ? 1 + Math.floor(rnd() * cut) : 0; for (let k = x; k < Math.min(nx, x + n); k++) for (let y = 0; y < c; y++) full[ny - 1 - y][k] = 1; x += n; }
  const hole = opening(i); if (hole) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (cw * (x + .5) - i.w / 2 > hole.x0 && cw * (x + .5) - i.w / 2 < hole.x1 && ch * (y + .5) > hole.y) full[y][x] = 1;
  const none = full.flatMap((r, y) => r.flatMap((v, x) => v ? [{x0: -i.w / 2 + cw * x, x1: -i.w / 2 + cw * (x + 1), y0: ch * y, y1: ch * (y + 1)}] : []));
  const SZ = [[4, 3, 3], [3, 3, 3], [3, 2, 5], [2, 3, 4], [2, 2, 4], [4, 2, 2], [5, 3, 1], [5, 4, 1], [6, 4, 1]].filter(a => a[0] <= max);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (!full[y][x]) {
    const fits = (w, h) => { if (x + w > nx || y + h > ny) return false; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (full[y + b][x + a]) return false; return true; };
    let F = SZ.filter(a => fits(a[0], a[1])); if (!F.length) F = [[3, 1, 1], [1, 3, 1], [2, 1, 2], [1, 2, 2]].filter(a => fits(a[0], a[1])); if (!F.length) F = [[1, 1, 1]];
    let t = rnd() * F.reduce((s, a) => s + a[2], 0), a = F[0]; for (const f of F) { a = f; if ((t -= f[2]) < 0) break; }
    for (let b = 0; b < a[1]; b++) for (let c = 0; c < a[0]; c++) full[y + b][x + c] = 1;
    out.push({x: -i.w / 2 + cw * (x + a[0] / 2), y: ch * y, w: cw * a[0], h: ch * a[1], s: L && x && x + a[0] < nx ? Math.floor(rnd() * (L + 1)) * rel / L : (rnd(), 0), t: rnd()}); // the end boxes sit flush, so neighbouring walls close up
  }
  return {L: out, none, rel: L ? rel : 0, deep: Math.max(.05, i.d - (L ? rel : 0) - .05)};
};
const cm = v => Math.round(v * 100), sizes = i => { const p = packed(i), M = new Map(); for (const b of p.L) { const k = `${cm(b.w)} × ${cm(b.h)} × ${cm(p.deep)}`; M.set(k, (M.get(k) || 0) + 1); } return M; };
/* photo look: the venue's photos wrapped onto the room and the set. Only while the room keeps the size the photos were fitted to */
const SKINS = window.PORTAL_SKINS || {}, PIX = new Map(), FACES = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];
const skin = () => { const k = S.photo && (view === '3d' || view === 'eye') && S.skin && SKINS[S.skin]; // plans and elevations stay plain, so they read clearly
  return k && ['w', 'd', 'h'].every(a => Math.abs(k.dims[a] - S.room[a]) < .01) ? k : null; };
const pix = k => { let t = PIX.get(k); if (!t) { t = new T.TextureLoader().load('data:image/jpeg;base64,' + SKINS[S.skin].tex[k], draw); t.anisotropy = 8; PIX.set(k, t); } return t; };
const pmat = (k, o = {}) => new T.MeshBasicMaterial({map: pix(k), color: show ? 0x4a4a4a : 0xffffff, ...o});
const dress = (g, i) => { // swap the plain faces of a venue or set piece for what the photos show there
  const sk = skin(); if (!sk || !i.skin || i.hidden) return; const has = FACES.map(f => sk.tex[i.skin + ':' + f] ? i.skin + ':' + f : '');
  if (!has.some(Boolean)) { if (/leg|rail-|stairs|landing/.test(i.skin) && i.skin.startsWith('p37/') && !/hanging/.test(i.skin)) g.traverse(o => o.isMesh && [].concat(o.material).forEach(m => m.color.set(sk.steel).multiplyScalar(show ? .3 : 1))); return; }
  const flat = new T.Color(sk.flat[has.find(Boolean)]).multiplyScalar(show ? .22 : .8), old = g.children.filter(o => o.isMesh || o.isLineSegments);
  for (const o of old) { g.remove(o); o.geometry.dispose(); [].concat(o.material).forEach(m => m.dispose()); }
  cube(g, i.w, i.h, i.d, 0, 0, 0, has.map(k => k ? pmat(k) : new T.MeshBasicMaterial({color: flat})));
};
const BUILD = {
  boxes(g, i) {
    const own = i.color.toLowerCase() !== TYPES.boxes.color, tint = k => mat(new T.Color(i.color).multiplyScalar(k)), rear = own ? tint(.6) : mat('#5d4427'), dark = new T.Color(i.color).getHSL({}).l < .2, p = packed(i), kraft = own ? tint(.92) : mat('#b98a54'), o = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), [kraft, kraft, kraft, kraft, mat(i.color), kraft], p.L.length), M = new T.Matrix4(), c = new T.Color(), e = [], f = .004;
    p.L.forEach((b, k) => { const z = i.d / 2 - b.s, w = b.w / 2 - f, y0 = b.y + f, y1 = b.y + b.h - f; const at = curl(i, b.x, z), turn = (x, z) => [at.x + x * Math.cos(at.a) + z * Math.sin(at.a), at.z - x * Math.sin(at.a) + z * Math.cos(at.a)], [mx, mz] = turn(0, -p.deep / 2); M.makeRotationY(at.a).scale(new T.Vector3(b.w - f * 2, b.h - f * 2, p.deep)); M.setPosition(mx, b.y + b.h / 2, mz); o.setMatrixAt(k, M); o.setColorAt(k, c.setScalar(show ? .94 + b.t * .1 : .8 + b.t * .28)); const q = [[-w, y0], [w, y0], [w, y1], [-w, y1]].map(([x, y]) => { const [X, Z] = turn(x, .002); return [X, y, Z]; }); q.forEach((a, n) => e.push(...a, ...q[(n + 1) % 4])); });
    o.castShadow = o.receiveShadow = true; g.add(o); if (!show) g.add(segs(e, dark ? 0x6a6a66 : 0x4f3416, {transparent: true, opacity: .6}));
    const low = i.h - Math.min(i.crest, i.h * .8); const H = opening(i), back = (a, b, h) => { if (b - a > .01 && h > .01 && i.bend > 0) { const n = Math.ceil((b - a) / .2), W = (b - a) / n; for (let k = 0; k < n; k++) { const c = curl(i, a + W * (k + .5), -i.d / 2 + .02); cube(g, W * (1 + i.d / arc(i)), h, .04, c.x, 0, c.z, rear).rotation.y = c.a; } } else if (b - a > .01 && h > .01) cube(g, b - a, h, .04, (a + b) / 2, 0, -i.d / 2 + .02, rear); };
    if (H) { back(-i.w / 2, H.x0, low); back(H.x0, H.x1, Math.min(low, H.y)); back(H.x1, i.w / 2, low); } else back(-i.w / 2, i.w / 2, low);
  },
  person(g, i) { const o = new T.Mesh(HUMAN, mat(i.color, {emissive: i.color, emissiveIntensity: show ? .6 : .25})); o.castShadow = true; g.add(o); },
  crowd(g, i) {
    const nx = Math.max(1, Math.round(Math.sqrt(i.n * i.w / i.d))), nz = Math.ceil(i.n / nx), o = new T.InstancedMesh(HUMAN, mat(i.color), i.n), M = new T.Matrix4(), at = [], rnd = k => { const s = Math.sin(k * 127.1) * 43758.5; return s - Math.floor(s) - .5; };
    for (let k = 0; k < i.n; k++) { const cx = i.w / nx, cz = i.d / nz; M.makeRotationY(Math.PI + rnd(k + .3)); M.setPosition(-i.w / 2 + cx * (k % nx + .5 + rnd(k) * .5), 0, -i.d / 2 + cz * (Math.floor(k / nx) + .5 + rnd(k + 999) * .5)); o.setMatrixAt(k, M); at.push(M.clone()); }
    o.userData.at = at; o.castShadow = true; g.add(o);
  },
  led(g, i) { cube(g, i.w, i.h, i.d, 0, 0, 0, [0, 1, 2, 3, 4, 5].map(k => k === 4 ? screenMat(i.color) : mat('#222221'))); cabinets(g, i.w, i.h, 0, 0, i.d / 2 + .004); },
  tower(g, i) { for (const l of levels(i)) { cube(g, l.w, l.h, i.d, 0, l.y, 0, [0, 1, 2, 3, 4, 5].map(k => k === 4 ? screenMat(i.color) : mat('#222221'))); cabinets(g, l.w, l.h, 0, l.y, i.d / 2 + .004); } },
  deck(g, i) { const t = Math.min(.12, i.h); if (i.bend > 0) { const c = mat(i.color), o = new T.Mesh(shell(i), [c, mat(new T.Color(i.color).multiplyScalar(.6))]); o.position.y = i.h / 2; o.castShadow = o.receiveShadow = true; g.add(o); return; } cube(g, i.w, t, i.d, 0, i.h - t, 0, mat(i.color)); if (i.h > t) cube(g, i.w - .06, i.h - t, i.d - .06, 0, 0, 0, mat(new T.Color(i.color).multiplyScalar(.6))); },
  stairs(g, i) { for (let k = 0; k < i.n; k++) cube(g, i.w, i.h * (k + 1) / i.n, i.d / i.n, 0, 0, i.d / 2 - i.d / i.n * (k + .5), mat(i.color)); },
  booth(g, i) {
    const c = mat(i.color), b = i.h - .08; cube(g, i.w, b, .06, 0, 0, i.d / 2 - .03, c); cube(g, .06, b, i.d - .06, -i.w / 2 + .03, 0, -.03, c); cube(g, .06, b, i.d - .06, i.w / 2 - .03, 0, -.03, c);
    cube(g, i.w, .04, i.d, 0, i.h - .08, 0, c); const k = mat('#4a4a47');
    for (const x of [-.52, 0, .52]) if (Math.abs(x) < i.w / 2 - .2) cube(g, x ? .32 : .36, .04, Math.min(.42, i.d * .8), x, i.h - .04, 0, k);
  },
  truss(g, i) {
    const ax = i.w >= i.h && i.w >= i.d ? 0 : i.h >= i.d ? 1 : 2, s = [i.w, i.h, i.d], L = s[ax], u = (ax + 1) % 3, v = (ax + 2) % 3, A = s[u] / 2 - .02, B = s[v] / 2 - .02, bars = [], pt = (a, b, c) => { const p = [0, 0, 0]; p[ax] = a; p[u] = b; p[v] = c; p[1] += i.h / 2; return new T.Vector3(...p); };
    for (const a of [-A, A]) for (const b of [-B, B]) bars.push([pt(-L / 2, a, b), pt(L / 2, a, b), .045]);
    const n = clamp(Math.round(L / Math.max(.25, s[u])), 1, 120);
    for (let k = 0; k < n; k++) { const a = -L / 2 + L * k / n, b = a + L / n, f = k % 2 ? 1 : -1; for (const q of [-1, 1]) bars.push([pt(a, -A * f, B * q), pt(b, A * f, B * q), .02], [pt(a, A * q, -B * f), pt(b, A * q, B * f), .02]); }
    const o = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat(i.color), bars.length), M = new T.Matrix4(), Q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    bars.forEach(([a, b, t], k) => { const dir = b.clone().sub(a), len = dir.length(); Q.setFromUnitVectors(up, dir.normalize()); M.compose(a.clone().add(b).multiplyScalar(.5), Q, new T.Vector3(t, len, t)); o.setMatrixAt(k, M); });
    o.castShadow = true; g.add(noPick(o)); proxy(g, i);
  },
  canopy(g, i) { // hung at the top edge, drooping between fixing lines
    const nx = i.n * 14, P = [], X = [], at = k => i.h * (1 - Math.sin(Math.PI * ((k / 14) % 1)));
    for (let k = 0; k <= nx; k++) for (const z of [-.5, .5]) P.push(-i.w / 2 + i.w * k / nx, k % 14 ? at(k) : i.h, z * i.d);
    for (let k = 0; k < nx; k++) { const a = k * 2; X.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setIndex(X); G.computeVertexNormals();
    g.add(new T.Mesh(G, mat(i.color, {side: T.DoubleSide, transparent: true, opacity: view === 'plan' ? .12 : .55, depthWrite: false, emissive: i.color, emissiveIntensity: show ? .3 : .1})));
    const e = []; for (let k = 0; k < nx; k++) for (const s of [0, 1]) e.push(...P.slice((k * 2 + s) * 3, (k * 2 + s) * 3 + 3), ...P.slice((k * 2 + 2 + s) * 3, (k * 2 + 2 + s) * 3 + 3));
    g.add(segs(e, 0x6b6b66));
  },
  speaker(g, i) { const h = i.h / i.n; for (let k = 0; k < i.n; k++) { cube(g, i.w, h - .02, i.d, 0, k * h, 0, mat(i.color)); const r = Math.min(i.w, h) * .36, c = new T.Mesh(new T.CylinderGeometry(r, r, .02, 28).rotateX(Math.PI / 2), mat('#55554f')); c.position.set(0, k * h + h / 2, i.d / 2 + .006); g.add(c); } },
  light(g, i) {
    cube(g, i.w, i.h * .2, i.d, 0, 0, 0, mat('#1d1d1c')); const dir = aim(i), hd = new T.Mesh(new T.CylinderGeometry(i.w * .32, i.w * .28, i.h * .6, 18), [mat('#1d1d1c'), mat(i.color, {emissive: i.color, emissiveIntensity: .9}), mat('#1d1d1c')]);
    hd.position.y = i.h * .62; hd.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir); hd.castShadow = true; g.add(hd);
    if (show) { const L = 9, c = new T.Mesh(new T.ConeGeometry(.8, L, 28, 1, true).translate(0, -L / 2, 0), new T.MeshBasicMaterial({color: i.color, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending})); c.position.copy(hd.position); c.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), dir); g.add(noPick(c)); }
  },
  projector(g, i) {
    cube(g, i.w, i.h, i.d, 0, 0, 0, mat('#e8e8e4')); const o = new T.Vector3(0, i.h / 2, i.d / 2), f = aim(i), up = new T.Vector3(0, f.z, -f.y), W = i.dist / i.ratio, H = W * 9 / 16, c = o.clone().addScaledVector(f, i.dist);
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.clone().add(new T.Vector3(a * W / 2, 0, 0)).addScaledVector(up, b * H / 2)), p = [];
    q.forEach((a, k) => p.push(...o.toArray(), ...a.toArray(), ...a.toArray(), ...q[(k + 1) % 4].toArray())); const onWall = target(i); g.add(segs(p, show ? 0xffffff : 0x1c5fb8, {transparent: true, opacity: show && shown !== 'off' ? .1 : onWall ? .3 : 1}));
    if (onWall || (show && shown !== 'off')) return;
    const G = new T.BufferGeometry().setFromPoints([q[0], q[1], q[2], q[0], q[2], q[3]]); g.add(noPick(new T.Mesh(G, new T.MeshBasicMaterial({color: i.color, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false}))));
  },
  ring(g, i) {
    const c = () => mat(i.color, {emissive: i.color, emissiveIntensity: show ? .8 : .15}), t = Math.min(i.w, i.h) * .035, o = new T.Mesh(new T.TorusGeometry(.5, .035, 10, 64), c()); o.scale.set((i.w - 0) / 1.07, i.h / 1.07, i.d / .07); o.position.y = i.h / 2; o.castShadow = true; g.add(o);
    const w = i.w * .32, h = i.h * .56, y = i.h * .22; for (const s of [-1, 1]) cube(g, t, h, i.d, s * w / 2, y, 0, c()); cube(g, w + t, t, i.d, 0, y + h, 0, c()); cube(g, w + t, t, i.d, 0, y, 0, c());
  },
  barrier(g, i) { const c = mat(i.color); cube(g, i.w, .05, .05, 0, i.h - .05, i.d / 2 - .03, c); cube(g, i.w, .03, i.d, 0, 0, 0, c); const n = clamp(Math.round(i.w / .15), 1, 200); for (let k = 0; k <= n; k++) cube(g, .02, i.h - .05, .02, (i.w - .02) * (k / n - .5), 0, i.d / 2 - .03, c); proxy(g, i); },
  block(g, i) { BUILD.any(g, i); const e = noPick(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(i.w, i.h, i.d)), new T.LineBasicMaterial({color: show ? 0x77776f : 0x2a2a28}))); e.position.y = i.h / 2; g.add(e); },
  fixture(g, i) { if (!i.clear || skin()) return BUILD.any(g, i); cube(g, i.w, i.h, i.d, 0, 0, 0, mat(i.color, {transparent: true, opacity: .4, depthWrite: false})).castShadow = false; }, // clear: a deck overhead, drawn see-through so the floor under it stays visible
  screen(g, i) { cube(g, i.w, i.h, i.d, 0, 0, 0, i.worn >= 1.5 ? [0, 1, 2, 3, 4, 5].map(k => mat(i.color, k === 4 ? {map: wear(i.w, i.h)} : {})) : mat(i.color)); },
  scenery(g, i) { // white leaves the paint as it is; any other colour tints it
    const look = clamp(Math.round(i.look), 1, LOOKS.length), key = [look, i.seed, r2(i.w), r2(i.h)].join('|'); let P = PARTS.get(key); const map = art(key, i.w, i.h, x => { P = FACE[look](x, i.w, i.h, dice(i.seed)) || []; PARTS.set(key, P); }), side = c => mat(new T.Color(c).multiply(new T.Color(i.color)));
    if (look === 5) { const G = new T.PlaneGeometry(i.w, i.h, 48, 8), p = G.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, i.d / 2 * Math.sin(p.getX(k) * 11 + i.seed) * (.4 + .6 * (.5 - p.getY(k) / i.h))); G.computeVertexNormals(); const o = new T.Mesh(G, mat(i.color, {map, transparent: true, side: T.DoubleSide, depthWrite: false})); o.position.y = i.h / 2; g.add(o); return; }
    if (look === 4) { const b = Math.min(.13, i.w / 4, i.h / 4), M = () => mat(i.color, {map}); cube(g, i.w, b, i.d, 0, 0, 0, M()); cube(g, i.w, b, i.d, 0, i.h - b, 0, M()); for (const s of [-1, 1]) cube(g, b, i.h - b * 2, i.d, s * (i.w - b) / 2, b, 0, M()); return; }
    const edge = side(['', '#9c8f78', '#4a2b1a', '#8a5c31'][look]), out = P.length ? Math.min(.1, i.d * .5) : 0, front = (x, y, w, h) => { const m = mat(i.color, {map}), G = new T.BoxGeometry(w, h, 1), u = G.attributes.uv, a = x / i.w, b = (x + w) / i.w, t = 1 - y / i.h, l = 1 - (y + h) / i.h; [[a, t], [b, t], [a, l], [b, l]].forEach((q, k) => u.setXY(16 + k, ...q)); return new T.Mesh(G, [edge, edge, edge, edge, m, edge]); };
    const put = (x, y, w, h, z0, z1) => { const o = front(x, y, w, h); o.scale.z = z1 - z0; o.position.set(x + w / 2 - i.w / 2, i.h - y - h / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; g.add(o); }, f = i.d / 2 - out;
    if (look !== 3) put(0, 0, i.w, i.h, -i.d / 2, f); for (const [x, y, w, h, t] of P) put(x, y, w, h, look === 3 ? -i.d / 2 : f - .005, f + Math.min(out, t)); // the box's front is its furthest part
  },
  any(g, i) { cube(g, i.w, i.h, i.d, 0, 0, 0, mat(i.color)); }
};
const half = i => { const a = i.r * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return [i.w / 2 * c + i.d / 2 * s, i.w / 2 * s + i.d / 2 * c]; };
const edges = i => { if (i.bend > 0) { const P = rim(i).map(p => local(i, p.x, 0, p.z)), X = P.map(p => p.x), Z = P.map(p => p.z); return {x0: Math.min(...X), x1: Math.max(...X), y0: i.y, y1: i.y + i.h, z0: Math.min(...Z), z1: Math.max(...Z)}; } const [a, b] = half(i); return {x0: i.x - a, x1: i.x + a, y0: i.y, y1: i.y + i.h, z0: i.z - b, z1: i.z + b}; };
const row = i => i.g ? S.items.filter(j => j !== i && j.g === i.g) : [], mates = i => also.size ? picked().filter(j => j !== i) : solo ? [] : row(i), tied = (i, j) => mates(i).includes(j);
const low = i => i.y - Math.min(i.y, ...mates(i).filter(j => !j.locked).map(j => j.y)); // how far down i can go before the lowest of them meets the floor
const r4 = v => Math.round(v * 1e4) / 1e4; // a turned row keeps tenths of a millimetre so its joints stay closed
const carry = (i, x, y, z) => { for (const j of mates(i)) if (!j.locked) { j.x = r4(j.x + i.x - x); j.y = Math.max(0, r4(j.y + i.y - y)); j.z = r4(j.z + i.z - z); place(j); } }; // the rest of a row follows
const pose = i => { const L = [i, ...mates(i).filter(j => !j.locked)]; return {L: L.map(j => ({j, x: j.x, z: j.z, r: j.r})), x: L.reduce((s, j) => s + j.x, 0) / L.length, z: L.reduce((s, j) => s + j.z, 0) / L.length}; };
const spin = (p, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), n = Math.sin(a); for (const o of p.L) { const X = o.x - p.x, Z = o.z - p.z; if (!(own && also.size)) { o.j.x = r4(p.x + X * c + Z * n); o.j.z = r4(p.z - X * n + Z * c); } o.j.r = r2(((o.r + deg + 180) % 360 + 360) % 360 - 180); place(o.j); } }; // about the vertical, round the middle of the item or row
const grown = i => { const p = pose(i); for (const o of p.L) Object.assign(o, {y: o.j.y, w: o.j.w, h: o.j.h, d: o.j.d, e: edges(o.j)});
  for (const o of p.L) o.on = p.L.find(q => q !== o && q.h > .03 && Math.abs(q.e.y1 - o.y) < .02 && q.e.x0 < o.e.x1 && q.e.x1 > o.e.x0 && q.e.z0 < o.e.z1 && q.e.z1 > o.e.z0); // what it stands on, if that is being resized too
  p.L.sort((a, b) => a.y - b.y); p.clear = Math.min(...p.L.map(o => o.e.z0)) > -.005; return p; };
const grow = (p, f) => { // scale round the shared middle, or each on its spot; things keep standing on what they stood on; stops before any item gets too small or too big, so proportions hold
  for (const o of p.L) if (!TYPES[o.j.type].fixed) for (const k of ['w', 'd', ...(TYPES[o.j.type].flat ? [] : ['h'])]) f = clamp(f, .02 / o[k], (k === 'h' ? 60 : 200) / o[k]);
  for (const o of p.L) { const j = o.j, t = TYPES[j.type]; if (!(own && also.size)) { j.x = r4(p.x + (o.x - p.x) * f); j.z = r4(p.z + (o.z - p.z) * f); } if (!t.fixed) { j.w = r4(o.w * f); j.d = r4(o.d * f); if (!t.flat) j.h = r4(o.h * f); } j.y = o.on ? r4(o.on.j.y + o.on.j.h) : o.y; }
  const out = p.clear ? Math.min(0, ...p.L.map(o => edges(o.j).z0)) : 0; for (const o of p.L) { o.j.z = r4(o.j.z - out); build(o.j); } // never grows through the back wall
  return f; };
const place = i => { const g = meshes.get(i.id); if (g) { g.position.set(i.x, i.y, i.z); g.rotation.y = i.r * Math.PI / 180; } };
const build = i => {
  let g = meshes.get(i.id); if (g) free(g); else { g = new T.Group(); g.userData.id = i.id; meshes.set(i.id, g); stage.add(g); }
  if (!i.hidden) { (BUILD[i.type] || BUILD.any)(g, i); if (i.skin && i.type !== 'led') dress(g, i); }
  place(i); if (i.type === 'crowd' && view === 'eye') elbow(); draw();
};

/* ---------- room ---------- */
const css = k => getComputedStyle(k).backgroundColor;
const buildRoom = () => {
  free(roomG); const {w, d, h} = S.room, dark = getComputedStyle(document.documentElement).colorScheme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme:dark)').matches);
  const wall = show ? '#1b1b1a' : dark ? '#4a4a47' : '#f3f3f0', fl = show ? '#242422' : dark ? '#3d3d3a' : '#c9c9c4', ln = show ? 0x3a3a37 : dark ? 0x64645f : 0xa9a9a3;
  scene.background = new T.Color(show ? '#0d0d0c' : css($('view')));
  const sk = skin(), pb = $('photo'); if (pb) { pb.hidden = !(S.skin && SKINS[S.skin]); pb.setAttribute('aria-pressed', !!S.photo); }
  if (sk) { // each wall, the floor and the ceiling as the photos show them; seen from inside only, as the plain room is
    for (const f of sk.room) { const q = k => f.o.map((a, n) => a + (k & 1 ? f.u[n] : 0) + (k & 2 ? f.v[n] : 0)), G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 3].flatMap(q), 3)); G.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); G.setIndex([0, 2, 1, 1, 2, 3]); roomG.add(noPick(new T.Mesh(G, pmat(f.k)))); }
    const sh = noPick(new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.ShadowMaterial({opacity: .3}))); sh.position.set(0, .004, d / 2); sh.receiveShadow = true; roomG.add(sh);
  } else { const o = noPick(new T.Mesh(new T.BoxGeometry(w, h, d), [0, 1, 2, 3, 4, 5].map(k => mat(k === 3 ? fl : wall, {side: T.BackSide})))); o.position.set(0, h / 2, d / 2); o.receiveShadow = true; roomG.add(o); }
  const p = [], e = .008; // one-metre grid: floor from the centre line and back wall, back wall from the floor
  for (let x = -Math.floor(w / 2); x <= w / 2; x++) p.push(x, e, 0, x, e, d, x, 0, e, x, h, e);
  for (let z = 0; z <= d; z++) p.push(-w / 2, e, z, w / 2, e, z);
  for (let y = 0; y <= h; y++) p.push(-w / 2, y, e, w / 2, y, e);
  if (!sk) roomG.add(segs(p, ln)); if (!sk) roomG.add(segs([0, e * 2, 0, 0, e * 2, d], show ? 0x7a7a74 : dark ? 0x9a9a94 : 0x7d7d77));
  const b = new T.EdgesGeometry(new T.BoxGeometry(w, h, d).translate(0, h / 2, d / 2)); roomG.add(noPick(new T.LineSegments(b, new T.LineBasicMaterial({color: show ? 0x55554f : 0x8a8a84}))));
  amb.intensity = show ? .28 : .78; sun.intensity = show ? .12 : .42; beamKey = '';
  const R = Math.max(w, d) * .75; sun.position.set(w * .35, h + R, d * .9); sun.target.position.set(0, 0, d / 2);
  Object.assign(sun.shadow.camera, {left: -R, right: R, top: R, bottom: -R, near: .1, far: R * 4}); sun.shadow.camera.updateProjectionMatrix(); draw();
};

/* ---------- painted scenery: every surface is drawn on a canvas, in metres from its top left corner ---------- */
const ART = new Map(), PARTS = new Map(); // PARTS: what stands proud of each painted front
const dice = s => { let q = (Math.floor(s) * 7919 + 13) >>> 0; const f = () => { q = (q + 0x6D2B79F5) >>> 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.in = (a, b) => a + (b - a) * f(); f.of = L => L[Math.floor(f() * L.length)]; return f; };
const art = (key, w, h, paint) => { // drawn once per look and size, then shared
  let t = ART.get(key); if (t) { ART.delete(key); ART.set(key, t); return t; }
  const k = Math.min(200, 2048 / Math.max(w, h)), c = el('canvas', {width: Math.max(2, Math.round(w * k)), height: Math.max(2, Math.round(h * k))}), x = c.getContext('2d'); x.scale(k, k); paint(x); t = new T.CanvasTexture(c); t.anisotropy = 8; ART.set(key, t);
  if (ART.size > 48) { const [o, v] = ART.entries().next().value; ART.delete(o); v.dispose(); } return t;
};
const PEN = {
  area(x, X, Y, w, h, f) { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); f(); x.restore(); },
  stain(x, X, Y, r, c, a) { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(.55, `rgba(${c},${a * .5})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); },
  run(x, X, Y, w, l, c, a) { const g = x.createLinearGradient(0, Y, 0, Y + l); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(X, Y, w, l); }, // a dirty drip
  grime(x, w, h, R, n, c = '70,48,28') { for (let k = 0; k < n * w * h; k++) PEN.stain(x, R() * w, R() * h, R.in(.04, .3), c, R.in(.03, .16)); for (let k = 0; k < n * w; k++) PEN.run(x, R() * w, R() * h * .7, R.in(.006, .03), R.in(.15, .7), c, R.in(.08, .35)); },
  sheet(x, X, Y, w, h, kind, R) { // one corrugated metal sheet
    PEN.area(x, X, Y, w, h, () => {
      x.fillStyle = {rust: '#8f4a22', brown: '#6f3a20', amber: '#b9792a', zinc: '#a3aaa0'}[kind]; x.fillRect(X, Y, w, h);
      for (let k = 0; k < 26 * w * h + 4; k++) PEN.stain(x, X + R() * w, Y + R() * h, R.in(.05, .24), kind === 'zinc' ? R.of(['140,66,26', '196,200,190', '120,124,116']) : R.of(['58,26,14', '196,104,40', '122,54,24', '206,150,70']), R.in(.12, .42));
      if (kind === 'zinc') for (let k = 0; k < 5 * w + 2; k++) PEN.run(x, X + R() * w, Y, R.in(.02, .08), h * R.in(.3, 1), '134,60,24', R.in(.3, .7));
      const s = .05; for (let a = X - R() * s; a < X + w; a += s) { const g = x.createLinearGradient(a, 0, a + s, 0); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(.35, 'rgba(255,240,215,.2)'); g.addColorStop(.65, 'rgba(255,240,215,.04)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); x.fillStyle = g; x.fillRect(a, Y, s, h); }
      PEN.run(x, X, Y, w, .05, '20,10,5', .5); x.fillStyle = 'rgba(25,12,6,.55)'; x.fillRect(X, Y + h - .02, w, .02);
    }); }
};
const FACE = { // the painted front of each look; each returns the parts that stand proud: [left, top, width, height, how far]
  1(x, w, h, R) { // measured off the photo at 2.03 × 1.92 m, then stretched to fit
    const sx = w / 2.03, sy = h / 1.92, at = (l, b, r, t) => [l * sx, h - t * sy, (r - l) * sx, (t - b) * sy];
    x.fillStyle = '#d9cdb2'; x.fillRect(0, 0, w, h); for (let k = 0; k < 30 * w * h; k++) PEN.stain(x, R() * w, R() * h, R.in(.08, .4), R.of(['240,230,205', '178,160,128', '205,190,160']), R.in(.1, .35));
    const band = at(0, .9, 2.03, 1.24); x.fillStyle = '#c4522c'; x.fillRect(...band); for (let k = 0; k < 60 * w; k++) PEN.stain(x, R() * w, band[1] + R() * band[3], R.in(.01, .06), '217,205,178', R.in(.2, .8));
    x.fillStyle = 'rgba(60,45,30,.55)'; for (const a of [.62, 1.12, 1.62]) x.fillRect(a * sx, 0, .012, h); for (const b of [.62, 1.42]) x.fillRect(0, h - b * sy, w, .012);
    PEN.grime(x, w, h, R, 9); PEN.run(x, 0, 0, w, .3, '50,36,24', .45);
    x.save(); x.fillStyle = '#b5391f'; x.font = `800 1px "Hanken Grotesk",Impact,sans-serif`; const [a, b, c, d] = at(.45, 1.47, 1, 1.69); x.translate(a, b + d); x.scale(c / x.measureText('07-B').width, d / .72); x.fillText('07-B', 0, 0); x.restore(); x.fillStyle = 'rgba(217,205,178,.9)'; for (const s of [.515, .925]) x.fillRect(s * sx, b, .014, d); // stencil bridges
    const S = [['rust', .39, .62, .75, 1.44], ['zinc', .75, .62, 1.09, 1.45], ['rust', 1.22, .78, 1.58, 1.49], ['brown', 1.58, .95, 1.9, 1.49], ['rust', 1.22, 0, 1.5, .78], ['zinc', 1.45, .3, 1.7, .78], ['amber', 1.62, .48, 1.9, .95], ['zinc', 1.5, .02, 1.92, .5]].map(([k, ...q], n) => { const r = at(...q); PEN.sheet(x, ...r, k, R); return [...r, .02 + n % 3 * .012]; });
    const v = at(.5, .08, 1.06, .57); x.fillStyle = '#54412f'; x.fillRect(...v); for (const s of [0, 1]) for (let k = 0; k < 7; k++) { const X = v[0] + v[2] * (.05 + s * .48), Y = v[1] + v[3] * (.08 + k * .123); x.fillStyle = '#17110c'; x.fillRect(X, Y, v[2] * .42, v[3] * .08); x.fillStyle = '#8a735a'; x.fillRect(X, Y + v[3] * .075, v[2] * .42, v[3] * .03); }
    const e = at(.24, .82, .39, 1.07); x.fillStyle = '#6d6a63'; x.fillRect(...e); x.fillStyle = '#22211e'; x.fillRect(e[0] + e[2] * .2, e[1] + e[3] * .15, e[2] * .6, e[3] * .4); x.fillStyle = '#c9c4b6'; x.fillRect(e[0] + e[2] * .3, e[1] + e[3] * .62, e[2] * .4, e[3] * .08);
    const p = at(.1, .55, .13, 1.92); x.fillStyle = '#4a4038'; x.fillRect(...p); const o = at(.27, 1.57, .43, 1.73); x.fillStyle = '#6d6a63'; x.fillRect(...o); x.fillStyle = '#e4dcc4'; x.beginPath(); x.arc(o[0] + o[2] / 2, o[1] + o[3] / 2, Math.min(o[2], o[3]) * .36, 0, 7); x.fill();
    return [...S, [...v, .03], [...e, .08], [...p, .03], [...o, .1]]; },
  2(x, w, h, R) { // patched sheets, four to a course
    const out = []; x.fillStyle = '#3a2416'; x.fillRect(0, 0, w, h); const N = Math.max(1, Math.round(w / .5)), W = w / N;
    for (let c = 0; c < N; c++) { const cut = [0, h * (.36 + R() * .12), h * (.68 + R() * .1), h]; for (let k = 0; k < 3; k++) { const r = [Math.max(0, c * W - R() * .05), cut[k], 0, cut[k + 1] - cut[k]]; r[2] = Math.min(w, (c + 1) * W + .02) - r[0]; const kind = c % 4 === 1 && k < 2 ? 'zinc' : R.of(['rust', 'rust', 'brown', 'amber', 'zinc']); PEN.sheet(x, ...r, kind, R); out.push([...r, .015 + R() * .045]); } }
    return out; },
  3(x, w, h, R) { // spray-painted plywood boards side by side
    const out = [], N = Math.max(1, Math.round(w / .85)), W = w / N, INK = ['#e8458f', '#36b3ae', '#f0862a', '#f3c838', '#6b41a6', '#d5342f', '#4c8fd6', '#efe6d2'];
    for (let c = 0; c < N; c++) { const top = R() * h * .07, X = c * W, H = h - top, u = Math.min(W, H); PEN.area(x, X, 0, W, h, () => {
      x.fillStyle = '#a9713c'; x.fillRect(X, 0, W, h); for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(${R.of(['80,48,22', '205,150,92'])},${R.in(.08, .3)})`; x.fillRect(X + R() * W, 0, R.in(.004, .02), h); }
      const P = [...INK].sort(() => R() - .5), blob = (n, a, b, r, f) => { x.beginPath(); for (let k = 0; k <= n * 8; k++) { const t = k / (n * 8) * Math.PI * 2, q = r * (1 + .28 * Math.sin(t * n + a * 9)); x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q * .85); } x.closePath(); x.fillStyle = f; x.fill(); };
      x.lineJoin = x.lineCap = 'round'; for (let k = 0; k < 12; k++) { x.globalAlpha = .85; blob(3 + k % 3, X + R() * W, top + R() * H, u * R.in(.16, .4), P[k % 5]); } x.globalAlpha = 1;
      for (let k = 0; k < 3; k++) { // fat outlined letters, the way a tag is painted: pale halo, black line, bright fill, a shine on top
        const word = R.of(['OKE', 'ZEN', 'RSO', 'BAO', 'SKY', 'NOVA', 'ECHO', 'RUN', 'DUSK', 'MOB']), z = H * R.in(.27, .34); x.save(); x.translate(X + W / 2, top + H * (.19 + k * .31)); x.rotate(R.in(-.2, .2)); x.transform(1, 0, R.in(-.25, .1), 1, 0, 0); x.scale(1, z); x.font = '800 1px "Hanken Grotesk",Impact,sans-serif'; x.textBaseline = 'middle'; const L = x.measureText(word).width, q = W * R.in(.88, 1.05) / L; x.scale(q, 1); let a = -L / 2;
        const C = [...word].map((c, n) => { const o = {c, a, y: (n % 2 ? .09 : -.05) + R.in(-.03, .03), f: P[4 + (k + n % 2) % 4]}; a += x.measureText(c).width; return o; }); for (const [lw, st] of [[.34, k % 2 ? '#f4ead6' : P[k]], [.2, '#17130f']]) { x.lineWidth = lw; x.strokeStyle = st; for (const o of C) x.strokeText(o.c, o.a, o.y); }
        for (const o of C) { x.lineWidth = .07; x.strokeStyle = x.fillStyle = o.f; x.fillText(o.c, o.a, o.y); x.strokeText(o.c, o.a, o.y); } x.fillStyle = 'rgba(255,255,255,.75)'; for (const o of C) x.fillRect(o.a + .12, o.y - .27, .12, .045); x.restore(); }
      for (let k = 0; k < 4; k++) { const a = X + W * R.in(.15, .85), b = top + H * R.in(.08, .92), r = u * R.in(.07, .13), v = Math.floor(R() * 3); x.strokeStyle = R.of(['#fff', '#17130f', '#17130f']); x.lineWidth = u * .026; x.beginPath(); if (v === 0) for (let t = 0; t < 14; t += .3) x.lineTo(a + Math.cos(t) * r * t / 14, b + Math.sin(t) * r * t / 14); else if (v === 1) for (let t = 0; t < 4; t++) { const g = t * Math.PI / 4; x.moveTo(a - Math.cos(g) * r, b - Math.sin(g) * r); x.lineTo(a + Math.cos(g) * r, b + Math.sin(g) * r); } else [[-.4, -1.3], [.3, -.3], [-.2, -.1], [.5, 1.3]].forEach(([p, q]) => x.lineTo(a + p * r, b + q * r)); x.stroke(); }
      for (let k = 0; k < 5; k++) { x.fillStyle = R.of(P); x.fillRect(X + R() * W, top + H * R.in(.3, .8), .012, R.in(.08, .3)); }
    }); out.push([X + .006, top, W - .012, H, R() * .03]); }
    return out; },
  4(x, w, h, R) { x.fillStyle = '#a39c8c'; x.fillRect(0, 0, w, h); PEN.grime(x, w, h, R, 14, '60,50,38'); for (let k = 0; k < 20 * w; k++) PEN.stain(x, R() * w, R() * h, R.in(.02, .12), '205,198,180', R.in(.1, .4)); },
  5(x, w, h, R) { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(38,48,36,.55)'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(16,22,16,.95)'; x.lineWidth = .008; x.beginPath(); for (let a = -h; a < w; a += .05) { x.moveTo(a, 0); x.lineTo(a + h, h); x.moveTo(a + h, 0); x.lineTo(a, h); } x.stroke(); for (let k = 0; k < 22 * w * h; k++) PEN.stain(x, R() * w, R() * h, R.in(.05, .25), R.of(['24,34,24', '70,84,58', '12,16,12']), R.in(.2, .7)); }
};
const wear = (w, h) => art(`worn|${r2(w)}|${r2(h)}`, w, h, x => { const R = dice(5); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let k = 0; k < 22 * w * h; k++) PEN.stain(x, R() * w, R() * h, R.in(.1, .5), R.of(['196,184,158', '170,156,130', '225,216,196']), R.in(.1, .32)); for (let k = 0; k < 5 * w; k++) PEN.run(x, R() * w, h * R.in(0, .8), R.in(.01, .05), h * R.in(.1, .4), '96,84,64', R.in(.1, .4)); for (let k = 0; k < 14 * w * h; k++) { x.fillStyle = `rgba(84,72,54,${R.in(.2, .6)})`; x.fillRect(R() * w, R() * h, R.in(.01, .05), R.in(.004, .014)); } for (let k = 0; k < 6 * w; k++) PEN.stain(x, R() * w, h, R.in(.04, .16), '70,60,46', R.in(.2, .5)); });

/* ---------- projection: each projector is a light that throws a picture, so box edges cast true shadows ---------- */
const beams = []; let beamKey = '';
const facing = i => { const a = i.r * Math.PI / 180, dir = aim(i).clone().applyAxisAngle(new T.Vector3(0, 1, 0), a); return {o: local(i, 0, i.h / 2, i.d / 2 + .03), dir: dir.normalize()}; };
const target = i => { // the wall whose front this projector is aimed at
  const {o, dir} = facing(i), hit = o.clone().addScaledVector(dir, i.dist); let best = 1.5, by = null;
  for (const j of S.items) if (!j.hidden && ['boxes', 'screen', 'block'].includes(j.type)) { const n = new T.Vector3(Math.sin(j.r * Math.PI / 180), 0, Math.cos(j.r * Math.PI / 180)), l = local(j, 0, j.h / 2, j.d / 2).distanceTo(hit); if (l < best && n.dot(dir) < -.2) { best = l; by = j; } }
  return by; };
const throwAll = () => {
  const P = show && shown !== 'off' ? S.items.filter(i => i.type === 'projector' && !i.hidden).slice(0, 6) : [], key = shown + show + JSON.stringify(P.length ? S.items.filter(i => ['projector', 'boxes', 'screen', 'block'].includes(i.type)).map(i => [i.type, i.x, i.y, i.z, i.w, i.h, i.d, i.r, i.ratio, i.dist, i.tilt, i.relief, i.bend, i.gap, i.gapx, i.gapy, i.hidden, i.g]) : 0);
  if (key === beamKey) return; beamKey = key; amb.intensity = show ? (P.length ? .13 : .28) : .78;
  while (beams.length < P.length) { const c = el('canvas', {width: 1024, height: 1024}), l = new T.SpotLight(0xffffff, 2.4, 0, .5, 0, 0); l.map = new T.CanvasTexture(c); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -.0004; l.shadow.camera.near = .3; l.shadow.camera.far = 60; beams.push({c, l}); scene.add(l, l.target); }
  beams.forEach((b, k) => { b.l.visible = k < P.length; if (b.l.visible) paintBeam(b, P[k]); });
};
const paintBeam = ({c, l}, i) => {
  const {o, dir} = facing(i), W = i.dist / i.ratio, H = W * 9 / 16, R = Math.hypot(W, H) / 2, N = 1024, x = c.getContext('2d'), j = target(i), C = new T.PerspectiveCamera(Math.atan(R / i.dist) * 360 / Math.PI, 1, .3, 60), v = new T.Vector3();
  l.position.copy(o); l.target.position.copy(o).addScaledVector(dir, i.dist); l.angle = Math.atan(R / i.dist); C.position.copy(o); C.lookAt(l.target.position); C.updateMatrixWorld(); l.updateMatrixWorld(); l.target.updateMatrixWorld();
  // the picture is drawn in wall metres (u along the wall, y up) and bent to fit, the way mapping software does it
  const set = j ? S.items.filter(q => q.g && q.g === j.g && q.type === j.type) : [], n = set.length || 1, k = Math.max(0, set.indexOf(j)), w = j ? j.w : W, h = j ? j.h : H, u0 = (k - (n - 1) / 2) * w, right = new T.Vector3().crossVectors(dir, new T.Vector3(0, 1, 0)).normalize(), up = new T.Vector3().crossVectors(right, dir), mid = l.target.position, P = j?.type === 'boxes' ? packed(j) : null, bent = j?.bend > 0; let back = P ? P.rel / 2 : 0, on = null;
  const at = (u, y) => { if (j && bent) { const c = curl(j, on ? on.x : 0, j.d / 2 - back), q = u - u0 - (on ? on.x : 0); v.copy(local(j, c.x + q * Math.cos(c.a), y, c.z - q * Math.sin(c.a))); } else if (j) v.copy(local(j, u - u0, y, j.d / 2 - back)); else v.copy(mid).addScaledVector(right, u).addScaledVector(up, y - H / 2); v.project(C); return [(v.x + 1) / 2 * N, (1 - v.y) / 2 * N]; };
  const poly = (pts, fill) => { x.beginPath(); pts.forEach((p, q) => x[q ? 'lineTo' : 'moveTo'](...at(...p))); x.closePath(); x.fillStyle = fill; x.fill(); }, bar = (a, b, c, d, t, f) => { const L = Math.hypot(c - a, d - b) || 1, p = (d - b) / L * t / 2, q = (c - a) / L * t / 2; poly([[a - p, b + q], [c - p, d + q], [c + p, d - q], [a + p, b - q]], f); };
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.save(); x.beginPath(); x.rect(N / 2 * (1 - W / 2 / R), N / 2 * (1 - H / 2 / R), N / 2 * W / R, N / 2 * H / R); x.clip();
  const within = (a, b, c, d) => { x.beginPath(); [[a, b], [c, b], [c, d], [a, d]].forEach((p, q) => x[q ? 'lineTo' : 'moveTo'](...at(...p))); x.clip(); }, U = n * w / 2, m0 = h / 2;
  const picture = () => {
  x.save();
  if (shown === 'grid') {
    poly([[u0 - w / 2, 0], [u0 + w / 2, 0], [u0 + w / 2, h], [u0 - w / 2, h]], '#1d1d1d'); for (let a = -Math.floor(U / .5); a <= U / .5; a++) bar(a * .5, 0, a * .5, h, a % 2 ? .02 : .035, '#fff'); for (let b = 0; b <= h / .5 + .01; b++) bar(-U, b * .5, U, b * .5, b % 2 ? .02 : .035, '#fff');
    for (const s of [-1, 1]) bar(u0 - w / 2, m0 + s * h / 2, u0 + w / 2, m0 - s * h / 2, .03, '#e33'); const r = h * .36; for (let q = 0; q < 72; q++) { const a = q * Math.PI / 36, b = (q + 1.1) * Math.PI / 36; bar(u0 + r * Math.cos(a), m0 + r * Math.sin(a), u0 + r * Math.cos(b), m0 + r * Math.sin(b), .05, '#e33'); }
    const [ax, ay] = at(u0, m0), [bx, by] = at(u0 + .1, m0), [dx, dy] = at(u0, m0 + .1); x.setTransform((bx - ax) / 10, (by - ay) / 10, (ax - dx) / 10, (ay - dy) / 10, ax, ay); x.fillStyle = '#fff'; x.font = '700 80px "Hanken Grotesk",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(k + 1), 0, 4);
  } else { // red and white tunnel lines racing to one point behind the DJ, continuous across all the walls
    poly([[u0 - w / 2, 0], [u0 + w / 2, 0], [u0 + w / 2, h], [u0 - w / 2, h]], '#160203');
    for (let q = 0; q < 40; q++) { const a = (q + .5) * Math.PI / 20, c = Math.cos(a), d = Math.sin(a), D = U * 1.5, t = q % 4 === 1 ? .012 : .022; poly([[c * .25, m0 + d * .25], [D * Math.cos(a - t), m0 + D * Math.sin(a - t)], [D * Math.cos(a + t), m0 + D * Math.sin(a + t)]], q % 4 === 1 ? '#fff' : '#f01822'); }
    for (let a = .34, q = 0; a < U * 1.1; a *= 1.42, q++) { const b = a * .62, t = a * .07, f = q % 3 === 2 ? '#fff' : '#f01822'; bar(-a, m0 - b, a, m0 - b, t, f); bar(-a, m0 + b, a, m0 + b, t, f); bar(-a, m0 - b, -a, m0 + b, t, f); bar(a, m0 - b, a, m0 + b, t, f); }
  }
  x.restore(); };
  if (!bent) { x.save(); within(u0 - w / 2, 0, u0 + w / 2, h); picture(); x.restore(); } // on a curve every box front gets its own flat piece of the picture instead
  if (P) { // then once more on each box front at its own depth, nearest last, so lines run straight across every step; gaps and the DJ's opening stay dark
    back = 0; const e = .01; if (!bent) for (const v of P.none) poly([[u0 + v.x0 - e, v.y0 - e], [u0 + v.x1 + e, v.y0 - e], [u0 + v.x1 + e, v.y1 + e], [u0 + v.x0 - e, v.y1 + e]], '#000');
    for (const f of [...P.L].sort((a, b) => b.s - a.s)) { back = f.s; on = f; x.save(); within(u0 + f.x - f.w / 2, f.y, u0 + f.x + f.w / 2, f.y + f.h); picture(); x.restore(); }
  }
  x.restore(); l.map.needsUpdate = true;
};
const hidden = j => { // widest strip of picture lost beside a box edge, from the projector aimed at this wall
  const P = S.items.filter(i => i.type === 'projector' && !i.hidden && target(i) === j); if (!P.length) return null; let worst = 0; const rel = packed(j).rel, a = j.r * Math.PI / 180, n = new T.Vector3(Math.sin(a), 0, Math.cos(a)), r = new T.Vector3(Math.cos(a), 0, -Math.sin(a));
  for (const i of P) { const {o} = facing(i); for (const s of [-1, 1]) for (const y of [0, j.h]) { const e = curl(j, s * j.w / 2, j.d / 2), up = new T.Vector3(0, 1, 0), N = n.clone().applyAxisAngle(up, e.a), q = o.clone().sub(local(j, e.x, y, e.z)), z = Math.max(.05, q.dot(N)); worst = Math.max(worst, rel * Math.abs(q.dot(r.clone().applyAxisAngle(up, e.a))) / z, rel * Math.abs(q.y) / z); } } return {worst, name: P[0].name}; };

/* ---------- views ---------- */
const VIEWS = [['3d', '3D'], ['front', 'Front'], ['side', 'Side'], ['plan', 'Plan'], ['eye', 'Audience view']];
const size = () => {
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h || !gl) return; gl.setSize(w, h); persp.aspect = w / h; persp.updateProjectionMatrix();
  const R = S.room, [a, b] = view === 'side' ? [R.d, R.h] : view === 'plan' ? [R.w, R.d] : [R.w, R.h], v = Math.max(b / 2 * h / Math.max(h - 144, h * .4), a / 2 * 1.12 / (w / h)); // room for the view buttons
  Object.assign(ortho, {left: -v * w / h, right: v * w / h, top: v, bottom: -v}); ortho.updateProjectionMatrix(); draw();
};
const watcher = () => S.items.find(i => i.id === sel && i.type === 'person' && !i.hidden) || S.items.find(i => i.type === 'person' && !i.hidden && i.y === 0) || S.items.find(i => i.type === 'person' && !i.hidden);
// audience view: where the viewer stands. Every spot is a 1.6 m guest's eyes, 1.5 m up
const SPOTS = [['front', 'Front row'], ['mid', 'Middle'], ['back', 'Back'], ['left', 'Left side'], ['right', 'Right side'], ['me', 'Yellow person']];
let eye = {spot: 'mid', x: 0, y: 0, z: 0};
const lip = all => { const v = Math.max(0, ...S.items.filter(i => (all || (edges(i).x0 < 1.5 && edges(i).x1 > -1.5)) && !i.hidden && i.y < 1.5 && ['led', 'tower', 'deck', 'stairs', 'booth', 'speaker', 'screen', 'block', 'boxes'].includes(i.type)).map(i => edges(i).z1).filter(z => z < S.room.d * .6)); return v || (all ? 0 : lip(true)); }; // front edge of the stage
const stand = k => {
  const {w, d} = S.room, f = Math.min(lip() + 1.2, d - 1), b = d - 1, c = (f + b) / 2, side = Math.max(0, w / 2 - 1), q = k === 'me' && watcher();
  eye = {spot: q || k !== 'me' ? k : 'mid', ...(q ? {x: q.x, y: q.y, z: q.z} : {x: k === 'left' ? -side : k === 'right' ? side : 0, y: 0, z: k === 'front' ? f : k === 'back' ? b : c})};
  const t = new T.Vector3(0, Math.min(S.room.h * .4, 1.9), Math.min(1.5, eye.z / 3)), e = new T.Vector3(eye.x, eye.y + EYES, eye.z); const C = S.items.filter(i => !i.hidden && (i.type === 'boxes' ? i.bend > 0 : i.type === 'screen' && Math.abs(i.r) > 45)); if (C.length) t.set(C.reduce((a, i) => a + i.x, 0) / C.length, 1.9, C.reduce((a, i) => a + i.z, 0) / C.length); // a curved stage or a turned screen can sit off to one side: look at it
  if (eye.y && Math.hypot(t.x - eye.x, t.z - eye.z) < 1.5) t.set(-t.x, 1.2, d); else if (eye.y && !C.length) t.set(0, 1.2, eye.z > d / 2 ? 0 : d); // someone up on the stage looks out at the room, someone up at the back looks at the stage
  cam.position.copy(e); ctl.target.copy(e).addScaledVector(t.sub(e).normalize(), .02);
};
const walk = (fwd, side) => { // steps follow the way you are looking and stop at the walls
  const f = ctl.target.clone().sub(cam.position).setY(0).normalize(), {w, d} = S.room, x = clamp(eye.x + f.x * fwd - f.z * side, -w / 2 + .3, w / 2 - .3), z = clamp(eye.z + f.z * fwd + f.x * side, .3, d - .3), v = new T.Vector3(x - eye.x, 0, z - eye.z);
  eye = {...eye, x, z, spot: ''}; cam.position.add(v); ctl.target.add(v); ctl.update(); pov();
};
const elbow = () => { // guests standing where you stand step out of the way
  for (const g of meshes.values()) for (const o of g.children) if (o.userData.at) { const Z = new T.Matrix4().makeScale(0, 0, 0), c = new T.Vector3(); g.updateMatrixWorld(); o.userData.at.forEach((M, k) => { c.setFromMatrixPosition(M).applyMatrix4(g.matrixWorld); o.setMatrixAt(k, view === 'eye' && Math.hypot(c.x - eye.x, c.z - eye.z) < .85 ? Z : M); }); o.instanceMatrix.needsUpdate = true; }
};
const pov = () => {
  $('povs').hidden = view !== 'eye'; const on = S.items.some(i => i.type === 'crowd' && !i.hidden);
  for (const b of $('povs').children) { if (b.dataset.s) b.setAttribute('aria-pressed', b.dataset.s === eye.spot); if (b.id === 'crowdb') b.setAttribute('aria-pressed', on); }
  elbow(); hint(); mark();
};
const crowdOn = () => { const L = S.items.filter(i => i.type === 'crowd'), on = L.some(i => !i.hidden); if (!L.length) { const f = lip(true) + 1.5, D = Math.max(2, S.room.d - f - 1); const i = make('crowd', {w: Math.max(2, S.room.w - 3), d: r2(D), z: r2(f + D / 2), n: clamp(S.guests || 200, 1, 1000)}); S.items.push(i); build(i); } else for (const i of L) { i.hidden = on; build(i); } list(); commit(); pov(); };
const go = v => {
  const was = skin(); view = v; if (was !== skin()) { S.items.forEach(build); buildRoom(); } const {w, d, h} = S.room, flat = v === 'front' || v === 'side' || v === 'plan'; cam = flat ? ortho : persp; persp.fov = v === 'eye' ? 65 : skin() ? 58 : 45; ctl.object = cam;
  const c = new T.Vector3(0, h / 2, d / 2); ctl.enableZoom = v !== 'eye'; ctl.enablePan = v !== 'eye'; ctl.enableRotate = !flat;
  ctl.mouseButtons.LEFT = flat ? T.MOUSE.PAN : T.MOUSE.ROTATE; ctl.touches.ONE = flat ? T.TOUCH.PAN : T.TOUCH.ROTATE; ctl.maxPolarAngle = v === '3d' ? Math.PI * .54 : Math.PI; ctl.rotateSpeed = v === 'eye' ? -.4 : 1;
  ortho.zoom = 1;
  if (v === 'eye') stand(eye.spot || 'mid');
  else { ctl.target.copy(c); cam.position.copy(c); if (v === 'front') cam.position.z += 100; if (v === 'side') cam.position.x += 100; if (v === 'plan') cam.position.y += 100;
    const q = S.items.find(i => i.type === 'screen' && !i.hidden && Math.abs(i.r) > 45 && Math.abs(i.r) < 135), n = q && Math.sign(Math.sin(q.r * Math.PI / 180)); // a screen on a side wall: open on its front
    if (v === '3d') { const k = Math.max(1, 1.15 / (box.clientWidth / box.clientHeight || 1)), sk = skin(); if (sk) { const a = q ? q.r * Math.PI / 180 : 0; ctl.target.set(q ? q.x : 0, q ? Math.min(q.y + q.h / 2, 1.9) : h * .35, q ? q.z : d / 2); if (q) cam.position.set(clamp(q.x + Math.sin(a) * 5.8, .6 - w / 2, w / 2 - .6), 1.7, clamp(q.z + Math.cos(a) * 5.8 + 2.6, .6, d - .6)); else cam.position.set(sk.cam.x, sk.cam.y, sk.cam.z); } /* photo look: start inside the room, on the floor, facing the screen; with no screen, where the photo was taken */ else if (q) { ctl.target.set(-n * w * .1, h * .3, d * .45); cam.position.set(n * w * .72 * k, h * 1.5 * k, d * (.45 + .45 * k)); } else if (d > w * 1.5) { ctl.target.set(0, h * .3, d * .45); cam.position.set(Math.max(w, d * .6) * k, d * .7 * k, d * (.45 + .75 * k)); } else { ctl.target.set(0, h * .4, d * .17); cam.position.set(w * .42 * k, Math.max(h * 1.12, w * .34) * k, d * .17 + Math.max(w, d * .7) * .86 * k); } } }
  sun.castShadow = !flat; S.items.forEach(i => i.type === 'canopy' && build(i)); size(); ctl.update(); for (const b of $('views').children) if (b.dataset.v) b.setAttribute('aria-pressed', b.dataset.v === v);
  pov();
};
const hint = () => { $('hint').textContent = view === 'eye' ? `What a 1.6 m guest sees${eye.y ? ' from up on the stage' : `, ${Math.max(0, eye.z - lip()).toFixed(1)} m from the stage`}. Drag to look around, arrow keys to walk.` : many ? 'Click items to add them to the selection, or click again to take them out.' : sel && mates(cur()).length ? `${mates(cur()).length + 1} items selected. Drag any of them to move them all.${view === 'front' || view === 'side' ? ' To turn them, use 3D or Plan.' : ' Blue arrows: slide, turn, resize.'}` : sel ? (view === '3d' ? 'Drag it to move it. Straight arrows: slide. Curved arrow: turn. Top arrow: lift. Dots: resize.' : view === 'plan' ? 'Drag it to move it. Straight arrows: slide. Curved arrow: turn. Dots: resize.' : 'Drag it, or pull an arrow, to move it. Pull a dot to resize. To turn it, use 3D or Plan.') : view === '3d' ? 'Click anything to select it, Shift-click to add more. Drag empty space to turn the view, scroll to zoom.' : 'Click anything to select it, Shift-click to add more. Drag empty space to slide the view, scroll to zoom.'; };

/* ---------- selection marks: size lines, handles, labels ---------- */
let tags = [], grips = [];
const local = (i, x, y, z) => new T.Vector3(x, y, z).applyAxisAngle(new T.Vector3(0, 1, 0), i.r * Math.PI / 180).add(new T.Vector3(i.x, i.y, i.z));
const mark = () => {
  free(gizmo); $('labels').textContent = ''; tags = []; grips = []; const tag = (p, text, c = '') => { const e = el('div', {textContent: text, className: c}); $('labels').append(e); tags.push([e, p, c]); };
  for (const i of S.items) if (i.type === 'person' && !i.hidden && !(view === 'eye' && eye.spot === 'me' && i === watcher())) tag(new T.Vector3(i.x, i.y + PERSON, i.z), '1.6 m', 'who');
  for (const [id, g] of meshes) g.visible = !(view === 'eye' && eye.spot === 'me' && watcher()?.id === id);
  const i = cur(); if (i && !i.hidden && view !== 'eye') {
    const col = show ? 0xffffff : 0x0a62d0, W = i.w / 2, H = i.h, D = i.d / 2, o = .18, line = (a, b, c) => { const s = segs([...a.toArray(), ...b.toArray()], c || col, {depthTest: false, transparent: true}); s.renderOrder = 9; gizmo.add(s); };
    const b = segs([], col); b.geometry.dispose(); b.geometry = new T.EdgesGeometry(shell(i), 20); b.position.copy(local(i, 0, H / 2, 0)); b.rotation.y = i.r * Math.PI / 180; gizmo.add(b);
    for (const j of mates(i)) if (!j.hidden) { const e = noPick(new T.LineSegments(new T.EdgesGeometry(shell(j), 20), new T.LineBasicMaterial({color: col}))); e.position.set(j.x, j.y + j.h / 2, j.z); e.rotation.y = j.r * Math.PI / 180; gizmo.add(e); } // everything that will move is outlined
    if (i.type !== 'person' && !also.size) {
      line(local(i, -W, 0, D + o), local(i, W, 0, D + o)); if (view !== 'side') tag(local(i, 0, 0, D + o), m(i.w));
      line(local(i, W + o, 0, D), local(i, W + o, H, D)); if (view !== 'plan') tag(local(i, W + o, H / 2, D), m(i.h));
      line(local(i, W + o, 0, -D), local(i, W + o, 0, D)); if (view !== 'front' && (i.d >= .4 || view !== '3d')) tag(local(i, W + o, view === 'plan' ? 0 : H, 0), m(i.d));
    }
    if (!i.locked) {
      const grip = (k, x, y, z, G) => { const o = new T.Mesh(G || new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial({color: col, depthTest: false, transparent: true})); o.renderOrder = 10; o.position.copy(local(i, x, y, z)); o.userData.grip = k; gizmo.add(o); grips.push(o); };
      const t = TYPES[i.type], p = pose(i), foot = Math.min(...p.L.map(({j}) => j.y)), top = Math.max(...p.L.map(({j}) => j.y + j.h)), multi = p.L.length > 1; if (!t.fixed && !multi) { if (view !== 'side') grip('w', W, H / 2, 0); if (view !== 'plan' && !t.flat) grip('h', 0, H, 0); if (view !== 'front') grip('d', 0, H / 2, D); }
      const last = () => grips[grips.length - 1], cone = (h, x) => new T.ConeGeometry(1.5, 2.8, 14).rotateX(h * Math.PI / 2).translate(0, 0, h * x), two = [cone(1, 3.4), cone(-1, 3.4), new T.CylinderGeometry(.5, .5, 4.2, 8).rotateX(Math.PI / 2)], across = () => two.map(g => g.clone().rotateY(Math.PI / 2));
      grip('y', 0, H, 0, new T.ConeGeometry(1, 2.4, 14).translate(0, 5, 0)); last().userData.off = new T.Vector3(0, 5, 0); if (multi) last().position.set(p.x, top, p.z); if (view === 'plan') { gizmo.remove(last()); last().geometry.dispose(); last().material.dispose(); grips.pop(); }
      if (view === 'front' || view === 'side') { const k = view === 'front' ? 'x' : 'z'; grip(k, 0, 0, 0, merge((k === 'x' ? across() : two).map(g => g.translate(0, -5, 0)))); last().position.set(p.x, foot, p.z); last().userData.off = new T.Vector3(0, -5, 0); last().userData.reach = 26; } // below the item: left and right from the front, back and forth from the side
      if (view === '3d' || view === 'plan') {
        // both sit on a ring round the item or row: straight arrow (always along the room) front left, curved arrow front right
        const px = cam === ortho ? (ortho.top - ortho.bottom) / ortho.zoom / box.clientHeight : 2 * Math.tan(persp.fov * Math.PI / 360) * cam.position.distanceTo(tmp.set(p.x, foot, p.z)) / box.clientHeight;
        const R = Math.max(66 * px, Math.min(3, Math.max(...p.L.map(({j}) => Math.hypot(j.x - p.x, j.z - p.z) + Math.hypot(j.w, j.d) / 2)) + .35)), q = [], at = a => [p.x + R * Math.sin(a), foot + .02, p.z + R * Math.cos(a)], turning = act?.k === 'turn', a0 = Math.PI / 4 + (turning ? (i.r - act.was.r) * Math.PI / 180 : 0);
        for (let k = 0; k < 64; k++) q.push(...at(k * Math.PI / 32), ...at((k + 1) * Math.PI / 32)); const ring = segs(q, col, {depthTest: false, transparent: true, opacity: .55}); ring.renderOrder = 9; gizmo.add(ring);
        const knob = (k, a, gs, text) => { grip(k, 0, 0, 0, merge(gs)); const g = last(); g.position.set(...at(a)); g.userData.reach = 26; tag(g.position.clone(), text, k); return g; };
        if (!turning) { knob('z', -Math.PI / 4, two, 'Back and forth'); knob('x', 0, across(), 'Left and right'); }
        if (!turning && sized(i, 'w').length && multi) knob('scale', Math.PI / 2, across(), act?.k === 'scale' && act.f ? `${Math.round(act.f * 100)}%` : 'Resize');
        knob('turn', a0, [new T.TorusGeometry(2, .5, 8, 24, 4.7).rotateX(Math.PI / 2), new T.ConeGeometry(1.4, 2.4, 12).rotateX(Math.PI / 2).translate(2, 0, .8)], also.size ? (turning ? `Turn ${r2(((i.r - act.was.r + 180) % 360 + 360) % 360 - 180)}°` : 'Turn') : i.r ? `Turn ${r2(i.r)}°` : 'Turn').rotation.y = a0;
      }
    }
  }
  draw();
};
const tmp = new T.Vector3();
const paint = () => {
  requestAnimationFrame(paint); if (!dirty || !gl) return; dirty = false; throwAll(); const w = box.clientWidth, h = box.clientHeight;
  for (const g of grips) g.scale.setScalar(cam === ortho ? (ortho.top - ortho.bottom) / ortho.zoom / h * 7 : cam.position.distanceTo(g.position) * .0095 * Math.max(.7, 600 / h));
  gl.render(scene, cam);
  for (const [e, p, c] of tags) { tmp.copy(p).project(cam); const off = tmp.z > 1; e.style.display = off ? 'none' : ''; e.style.transform = `translate(${((tmp.x + 1) / 2 * w).toFixed(1)}px,${((1 - tmp.y) / 2 * h).toFixed(1)}px) translate(${c === 'z' ? '-100%' : c === 'turn' || c === 'scale' ? '0' : '-50%'},${c === 'who' ? '-125%' : '-50%'}) translate(${c === 'z' ? -20 : c === 'turn' ? 22 : c === 'scale' ? 30 : 0}px,${c === 'x' ? 26 : 0}px)`; }
};

/* ---------- moving and resizing with the pointer ---------- */
let act = null; const ptr = new T.Vector2();
const cast = e => { const r = gl.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ptr, cam); return ray; };
const pick = () => { // the see-through canopy gives way to anything behind it
  const L = ray.intersectObjects([...meshes.values()].filter(g => g.visible), true).map(a => { let o = a.object; while (o && !o.userData.id) o = o.parent; return o && {id: o.userData.id, p: a.point}; }).filter(Boolean); return L.find(h => S.items.find(i => i.id === h.id)?.type !== 'canopy') || L[0]; };
const snap = v => S.snap ? Math.round(v / S.snap) * S.snap : v;
const along = (o, dir) => { // distance along an axis nearest to the pointer ray
  const w = o.clone().sub(ray.ray.origin), b = dir.dot(ray.ray.direction), c = 1 - b * b; return c < 1e-4 ? null : (b * w.dot(ray.ray.direction) - w.dot(dir)) / c; };
const magnet = (i, axes) => { // pull edges flush with a neighbour's, or onto the centre line
  if (!S.snap) return; const reach = Math.max(.08, S.snap * .8), a = edges(i);
  for (const k of axes) { let best = reach, by = 0; const t = v => { if (Math.abs(v) < best) { best = Math.abs(v); by = v; } }; if (k === 'x') t(-i.x); if (k !== 'x') t(-a[k + 0]);
    for (const j of S.items) if (j !== i && !tied(i, j) && !j.hidden && j.type !== 'crowd' && j.type !== 'person') { const b = edges(j); for (const p of [0, 1]) for (const q of [0, 1]) t(b[k + q] - a[k + p]); }
    i[k] = best < reach ? i[k] + by : i[k]; } };
const grab = () => ray.intersectObjects(picked().filter(i => !i.hidden).map(i => meshes.get(i.id)), true)[0];
const down = e => {
  if (!ctl || e.button > 0 || !e.isPrimary) { act = null; if (ctl) ctl.enabled = true; return; } cast(e); act = {x: e.clientX, y: e.clientY}; const i = cur();
  if (view === 'eye' || !i || i.locked) return;
  const near = grips.map(g => { tmp.copy(g.position); if (g.userData.off) tmp.addScaledVector(g.userData.off, g.scale.y); tmp.project(cam); const r = gl.domElement.getBoundingClientRect(); return [g, (e.pointerType === 'touch' ? 24 : g.userData.reach || 13) - Math.hypot((tmp.x + 1) / 2 * r.width - (e.clientX - r.left), (1 - tmp.y) / 2 * r.height - (e.clientY - r.top))]; }).sort((a, b) => b[1] - a[1])[0];
  if (near && near[1] > 0) {
    const k = near[0].userData.grip;
    if (k === 'turn') { const p = pose(i), plane = new T.Plane(new T.Vector3(0, 1, 0), -near[0].position.y); if (ray.ray.intersectPlane(plane, tmp)) { act = {...act, k, plane, p, a0: Math.atan2(tmp.x - p.x, tmp.z - p.z), was: {...i}}; ctl.enabled = false; gl.domElement.setPointerCapture(e.pointerId); } return; }
    if (k === 'scale') { const p = grown(i), plane = new T.Plane(new T.Vector3(0, 1, 0), -near[0].position.y); if (ray.ray.intersectPlane(plane, tmp)) { act = {...act, k, plane, p, d0: Math.max(.05, Math.hypot(tmp.x - p.x, tmp.z - p.z)), was: {...i}}; ctl.enabled = false; gl.domElement.setPointerCapture(e.pointerId); } return; }
    const dir = k === 'x' ? new T.Vector3(1, 0, 0) : k === 'z' ? new T.Vector3(0, 0, 1) : k === 'h' || k === 'y' ? new T.Vector3(0, 1, 0) : (k === 'w' ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1)).applyAxisAngle(new T.Vector3(0, 1, 0), i.r * Math.PI / 180), o = near[0].position.clone(), s = along(o, dir);
    if (s !== null) { act = {...act, k, dir, o, s, was: {...i}}; ctl.enabled = false; }
  } else { const q = grab(), h = q && {p: q.point}; if (h) { // the selected item can be dragged even when something else is in front
    const n = view === 'front' ? new T.Vector3(0, 0, 1) : view === 'side' ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0); act = {...act, k: 'move', plane: new T.Plane().setFromNormalAndCoplanarPoint(n, h.p), p: h.p.clone(), was: {...i}}; ctl.enabled = false; } }
  if (act.k) gl.domElement.setPointerCapture(e.pointerId);
};
const move = e => {
  if (!act?.k) { if (gl && e.pointerType === 'mouse' && !e.buttons && cur()) { cast(e); gl.domElement.style.cursor = !cur().locked && grab() ? 'move' : 'grab'; } return; }
  if (!act.go && Math.hypot(e.clientX - act.x, e.clientY - act.y) < 4) return; act.go = 1; cast(e); const i = cur(), a = act.was; if (!i) return; const {x, y, z} = i, f = low(i);
  if (act.k === 'turn') { if (!ray.ray.intersectPlane(act.plane, tmp)) return; let g = (Math.atan2(tmp.x - act.p.x, tmp.z - act.p.z) - act.a0) * 180 / Math.PI; if (!e.shiftKey) g = Math.round((a.r + g) / 5) * 5 - a.r; spin(act.p, g); }
  else if (act.k === 'scale') { if (!ray.ray.intersectPlane(act.plane, tmp)) return; const v = Math.hypot(tmp.x - act.p.x, tmp.z - act.p.z) / act.d0; act.f = grow(act.p, clamp(e.shiftKey ? v : Math.round(v * 20) / 20, .05, 20)); }
  else if (act.k === 'move') { if (!ray.ray.intersectPlane(act.plane, tmp)) return; const q = tmp.clone().sub(act.p), ax = view === 'front' ? ['x', 'y'] : view === 'side' ? ['z', 'y'] : ['x', 'z'];
    if (q.length() > 200) return; for (const k of ax) { i[k] = r2(snap(a[k] + q[k])); } magnet(i, ax); if (ax[1] === 'y') i.y = Math.max(f, i.y); place(i); carry(i, x, y, z); }
  else { const s = along(act.o, act.dir); if (s === null) return; const v = s - act.s;
    if (act.k === 'z' || act.k === 'x') { i[act.k] = r2(snap(a[act.k] + v)); magnet(i, [act.k]); place(i); carry(i, x, y, z); }
    else if (act.k === 'y') { i.y = Math.max(f, r2(snap(a.y + v))); magnet(i, ['y']); i.y = Math.max(f, i.y); place(i); carry(i, x, y, z); } else { resize(i, act.k, r2(Math.max(S.snap || .05, snap(a[act.k] + v))), a); build(i); } }
  mark(); sync();
};
const up = () => { if (!act) return; if (ctl) ctl.enabled = true; const a = act; act = null; if (a.go) commit(); if (a.k === 'turn' || a.k === 'scale') mark(); };
const click = e => { if (!gl || view === 'eye') return; cast(e); const h = pick(); if (many || e.shiftKey || e.metaKey || e.ctrlKey) { if (h) toggle(h.id); } else if (h?.id !== sel || also.size) choose(h?.id || null); };
// width grows from the left edge when pulled, depth from the back edge, height from the underside
const resize = (i, k, v, from = i) => { const old = from[k], b = (v - old) / 2, q = i.r * Math.PI / 180; i[k] = v; if (k === 'w') { i.x = from.x + b * Math.cos(q); i.z = from.z - b * Math.sin(q); } if (k === 'd') { i.x = from.x + b * Math.sin(q); i.z = from.z + b * Math.cos(q); } };

/* ---------- history ---------- */
const store = () => { try { localStorage.setItem(KEY, JSON.stringify({d: now, saved, whole: !solo, by})); } catch {} };
const commit = () => { const j = pack(); if (j !== now) { past.push(now); if (past.length > 120) past.shift(); future = []; now = j; } store(); chrome(); };
const load = (j, keep) => { const at = keep ? S.items.findIndex(i => i.id === sel) : -1, more = keep ? S.items.flatMap((i, k) => also.has(i.id) ? [k] : []) : []; S = clean(JSON.parse(j)); for (const g of meshes.values()) { free(g); stage.remove(g); } meshes.clear(); sel = S.items[at]?.id || null; also = new Set(sel ? more.flatMap(k => S.items[k]?.id || []) : []); S.items.forEach(build); buildRoom(); };
const step = (a, b) => { if (!a.length) return; b.push(now); now = a.pop(); const room = JSON.stringify(S.room); load(now, true); if (JSON.stringify(S.room) !== room) go(view); refresh(); store(); };
const swap = (d, note) => { const j = typeof d === 'string' ? d : JSON.stringify(d); load(j); commit(); go(view === 'eye' ? '3d' : view); refresh(); if (note) toast(note); };

/* ---------- panels ---------- */
let timer; const toast = t => { $('toast').textContent = t; clearTimeout(timer); timer = setTimeout(() => $('toast').textContent = '', 5000); };
const tab = t => { document.body.dataset.tab = t; for (const b of $('tabs').children) b.setAttribute('aria-selected', b.dataset.t === t); };
const chosen = () => { mark(); editor(); list(); hint(); };
const choose = id => { sel = id; also.clear(); if (id && innerWidth < 1100) tab('edit'); chosen(); };
const several = on => { many = on; $('many').setAttribute('aria-pressed', on); editor(); hint(); };
const toggle = id => { // add an item to the selection, or take it out; a row set to Whole row goes in and out as one
  const i = S.items.find(j => j.id === id), set = i => solo ? [i] : [i, ...row(i)], was = cur(), ids = new Set((also.size ? picked() : was ? set(was) : []).filter(j => !j.locked).map(j => j.id));
  if (ids.has(id)) set(i).forEach(j => ids.delete(j.id)); else { if (i.locked || i.hidden) return toast(`${i.name} is ${i.locked ? 'locked. Unlock' : 'hidden. Show'} it first.`); set(i).filter(j => !j.locked).forEach(j => ids.add(j.id)); if (was?.locked && !also.size) toast(`${was.name} is locked, so it was left out.`); }
  sel = ids.has(id) ? id : [...ids].pop() || null; ids.delete(sel); also = ids; chosen();
};
const everything = () => { const L = S.items.filter(i => !i.hidden && !i.locked); sel = L[0]?.id || null; also = new Set(L.slice(1).map(i => i.id)); chosen(); };
const chrome = () => {
  $('undo').disabled = !past.length; $('redo').disabled = !future.length; $('state').textContent = now === saved ? 'Saved to a file' : 'Not saved to a file yet'; if (document.activeElement !== $('name')) $('name').value = S.name;
  const R = S.room, bad = [], fmt = v => m(v); let used = 0;
  for (const i of S.items) if (!i.hidden) { const e = edges(i), t = .005; if (e.y1 > R.h + t) bad.push([i, `${i.name} is ${fmt(e.y1 - R.h)} above the ceiling`]); else if (e.x0 < -R.w / 2 - t || e.x1 > R.w / 2 + t || e.z0 < -t || e.z1 > R.d + t) bad.push([i, `${i.name} goes through a wall`]); }
  // floor taken: 25 cm squares covered by anything under head height
  const c = .25, solid = S.items.filter(i => !i.hidden && i.type !== 'crowd' && i.type !== 'person' && i.y < 2).map(i => ({...edges(i), i, q: i.r * Math.PI / 180}));
  const nx = Math.ceil(R.w / c), nz = Math.ceil(R.d / c); if (nx * nz < 90000) for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const x = -R.w / 2 + (a + .5) * c, z = (b + .5) * c; if (solid.some(s => { if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) return false; const X = x - s.i.x, Z = z - s.i.z; if (s.i.bend > 0) { const u = X * Math.cos(s.q) - Z * Math.sin(s.q), v = X * Math.sin(s.q) + Z * Math.cos(s.q), q = arc(s.i), w = s.i.d / 2 + q - v, r = Math.hypot(u, w); return r >= q && r <= q + s.i.d && Math.abs(Math.atan2(u, w)) <= s.i.bend * Math.PI / 360; } return Math.abs(X * Math.cos(s.q) - Z * Math.sin(s.q)) <= s.i.w / 2 && Math.abs(X * Math.sin(s.q) + Z * Math.cos(s.q)) <= s.i.d / 2; })) used++; }
  const freeA = Math.max(0, R.w * R.d - used * c * c); $('space').textContent = `About ${Math.round(freeA)} m² of floor is left clear` + (S.guests ? `, ${(freeA / S.guests).toFixed(1)} m² for each of ${S.guests} guests.` : '.');
  $('checks').replaceChildren(...bad.slice(0, 8).map(([i, t]) => el('p', {className: 'bad', textContent: t + '.'})));
};
const field = (id, text, val, set, o = {}) => {
  if (o.options) { const n = el('select', {id, disabled: !!o.off}, ...o.options.map((t, k) => el('option', {value: k + 1, textContent: t}))); n.sync = () => { n.value = val(); }; n.sync(); n.onchange = () => { set(+n.value); commit(); }; return el('label', {}, text, n); }
  const n = el('input', {id, type: o.type || 'number', value: val()}); if (n.type === 'number') Object.assign(n, {step: o.step || .1, inputMode: 'decimal'}); if (o.min !== undefined) n.min = o.min; if (o.max !== undefined) n.max = o.max; if (n.type === 'text') n.maxLength = 60;
  n.disabled = !!o.off; n.sync = () => { if (document.activeElement !== n) n.value = val(); };
  n.oninput = () => { let v = n.value; if (n.type === 'number') { v = parseFloat(v); if (!isFinite(v) || v < (o.min ?? -300) || v > (o.max ?? 300)) return; } set(v); };
  n.onchange = () => { n.value = val(); commit(); }; return el('label', {}, text, n);
};
const sync = () => { document.querySelectorAll('#edit input,#edit select').forEach(n => n.sync?.()); facts(); };
const facts = () => {
  const i = cur(), p = $('facts'); if (!i || !p) return; const top = i.y + i.h, out = [`Top edge ${m(top)} off the floor, ${(top / PERSON).toFixed(1)} times the 1.6 m person.`];
  if (SCREENS[i.type]) { const c = cabs(i); out.push(`About ${c.n} half-metre LED cabinets, ${c.px} × ${c.py} pixels${i.type === 'tower' ? ' across its full outline' : ''}.`); } if (i.type === 'projector') { const W = i.dist / i.ratio; out.push(`Throws an image ${m(W)} wide and ${m(W * 9 / 16)} high (16:9).`); } if (i.type === 'boxes') { const p = packed(i), H = hidden(i); out.push(`${p.L.length} closed boxes in ${sizes(i).size} sizes. Fronts sit within ${cm(p.rel)} cm of each other.${opening(i) ? ' No picture is thrown into the opening.' : ''}`); if (H) out.push(`With ${H.name}, a box edge hides at most ${cm(H.worst)} cm of picture beside it.${H.worst > .1 ? ' That is enough to break up the picture: lower the depth range.' : ''}`); }
  if (i.type === 'projector') { const j = target(i); if (j) out.push(`Aimed at ${j.name}.`); } if (i.type === 'crowd') out.push(`${(i.w * i.d / i.n).toFixed(1)} m² each in this area.`); if (i.type === 'person') out.push('Height is fixed at 1.60 m, so it always stays a true reference.');
  const k0 = row(i).length; if (k0) out.push(solo ? `One of ${k0 + 1} in a row. Moving, turning and resizing affects this one only.` : `One of ${k0 + 1} in a row. Moving, turning and resizing affects the whole row.`);
  p.textContent = out.join(' ');
  // the selected item beside the person, at one scale
  const W = 264, H = 120, w = half(i)[0] * 2, k = Math.min((H - 14) / Math.max(i.h, PERSON), (W - 24) / (w + .9)), x0 = (W - (w + .9) * k) / 2, y = H - 6, px = x0 + .25 * k, bx = x0 + .9 * k, P = 'var(--ink)';
  $('scale').innerHTML = `<g fill="#ffe600" stroke="${P}" stroke-width="1"><circle cx="${px}" cy="${y - 1.485 * k}" r="${.115 * k}"/><rect x="${px - .19 * k}" y="${y - 1.34 * k}" width="${.38 * k}" height="${.62 * k}" rx="${.12 * k}"/><rect x="${px - .15 * k}" y="${y - .74 * k}" width="${.3 * k}" height="${.74 * k}" rx="${.05 * k}"/></g>` + (i.type === 'person' ? '' : (i.type === 'tower' && !(i.r % 180) ? levels(i) : [{w, h: i.h, y: 0}]).map(l => `<rect x="${bx + (w - l.w) / 2 * k}" y="${y - (l.y + l.h) * k}" width="${Math.max(1, l.w * k)}" height="${Math.max(1, l.h * k)}" fill="${i.color}" stroke="${P}"/>`).join('')) + `<path d="M0 ${y}H${W}" stroke="${P}"/>`;
};
const cabs = i => { const L = i.type === 'tower' ? levels(i) : [{w: i.w, h: i.h}]; return {n: L.reduce((s, l) => s + Math.ceil(l.w / .5 - .01) * Math.ceil(l.h / .5 - .01), 0), px: Math.round(i.w * 1000 / i.pitch), py: Math.round(i.h * 1000 / i.pitch)}; };
const picker = (i, b) => { // for a row: one button per block, then the whole row
  if (!row(i).length) return []; const L = S.items.filter(j => j.g === i.g), set = (v, id, k) => () => { solo = v; choose(id); store(); $(k)?.focus(); };
  const n = L.map((j, k) => { const c = b(String(k + 1), set(true, j.id, 'b-n' + k), {id: 'b-n' + k, title: j.name}); c.setAttribute('aria-label', j.name + ' only'); c.setAttribute('aria-pressed', solo && j === i); return c; }), all = b('Whole row', set(false, i.id, 'b-row'), {id: 'b-row'}); all.setAttribute('aria-pressed', !solo);
  return [el('p', {className: 'note', textContent: 'Which block to move:'}), el('div', {id: 'pick', role: 'group', ariaLabel: 'Which block to move'}, ...n, all)];
};
const editor = () => {
  const i = cur(), E = $('edit'), b = (x, f, o = {}) => el('button', {textContent: x, onclick: f, ...o}), L = !!i?.locked, on = (n, v) => { n.setAttribute('aria-pressed', v); return n; };
  const more = () => on(b('Select several', () => several(!many), {id: 'b-more'}), many);
  if (!i) { E.replaceChildren(el('h2', {textContent: 'Nothing selected'}), el('p', {className: 'note', textContent: many ? 'Click each item you want, in the view or in the list.' : 'Click an item in the view, or pick it from the list, to change its size and position.'}), el('div', {className: 'acts'}, more())); return; }
  const pad = () => [el('div', {className: 'grid two', id: 'pad'},
      ...[['← Left', 'b-left', () => slide('x', -by.m)], ['→ Right', 'b-right', () => slide('x', by.m)], ['↑ Up', 'b-up', () => slide('y', by.m)], ['↓ Down', 'b-down', () => slide('y', -by.m)], ['↖ Back', 'b-back', () => slide('z', -by.m)], ['↘ Forward', 'b-fwd', () => slide('z', by.m)], ['↺ Turn left', 'b-ccw', () => turn(by.a)], ['↻ Turn right', 'b-cw', () => turn(-by.a)]].map(([x, id, f]) => b(x, f, {id, disabled: L})),
      field('f-by', 'Each press, m', () => by.m, v => by.m = v, {min: .01, max: 20}), field('f-ba', 'Each turn, °', () => by.a, v => by.a = v, {min: 1, max: 180, step: 5}))];
  const dims = () => el('div', {className: 'grid'}, ...[['w', 'Width'], ['h', 'Height'], ['d', 'Depth']].map(([k, x]) => { const f = field('f-' + k, x, () => { const A = sized(i, k), a = A[0] || i; return A.every(j => Math.abs(j[k] - a[k]) < .005) ? r2(a[k]) : ''; }, v => { setSize(i, k, v); mark(); facts(); }, {min: .02, max: k === 'h' ? 60 : 200, off: L || !sized(i, k).length}); f.lastChild.placeholder = 'Mixed'; return f; }));
  const zoom = () => [el('div', {className: 'grid two'}, b('− Smaller', () => scale(1 / (1 + by.s / 100)), {id: 'b-small', disabled: L}), b('+ Bigger', () => scale(1 + by.s / 100), {id: 'b-big', disabled: L})), field('f-bs', 'Each resize, %', () => by.s, v => by.s = v, {min: 1, max: 100, step: 5})];
  if (also.size) {
    const P = picked(), how = (x, v, id) => on(b(x, () => { own = v; editor(); $(id).focus(); }, {id}), own === v);
    E.replaceChildren(el('h2', {id: 'count', textContent: `${P.length} items selected`}), el('p', {className: 'note', textContent: P.slice(0, 8).map(j => j.name).join(', ') + (P.length > 8 ? ` and ${P.length - 8} more` : '')}), el('div', {className: 'acts'}, more(), b('Clear selection', () => { several(false); choose(null); }, {id: 'b-clear'})),
      el('h2', {textContent: 'Move and turn together'}), ...pad(), el('p', {className: 'note', textContent: 'When turning or resizing:'}), el('div', {className: 'grid two'}, how('As one group', false, 'b-grp'), how('Each on its spot', true, 'b-own')),
      el('h2', {textContent: 'Resize together'}), ...zoom(), el('p', {className: 'note', textContent: 'Or give them all the same size, in metres:' }), dims(), ...(P.some(j => TYPES[j.type].fixed) ? [el('p', {className: 'note', textContent: 'The 1.6 m person moves with the rest but keeps its size.'})] : []),
      el('div', {className: 'acts'}, b('Centre them', centre), b('Copy', copy, {id: 'b-copy'}), ...(P.some(j => j.type === 'block') ? [b('Make them cardboard', card, {id: 'b-card'})] : []), b('Mirror copy', mirror), b('Delete', del, {id: 'b-del'}))); return;
  }
  const t = TYPES[i.type], live = f => v => { f(v); build(i); mark(); facts(); }, shift = f => live(v => { const {x, y, z} = i; f(v); carry(i, x, y, z); });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'scale'; svg.setAttribute('viewBox', '0 0 264 120'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Selected item beside the 1.6 m person, at the same scale');
  E.replaceChildren(field('f-name', 'Name', () => i.name, v => { i.name = v || t.label; list(); }, {type: 'text'}), svg, el('p', {className: 'note', id: 'facts'}),
    el('h2', {textContent: 'Move and turn'}), ...picker(i, b), ...pad(),
    el('h2', {textContent: 'Size in metres'}), ...(mates(i).length ? zoom() : []), dims(),
    el('h2', {textContent: 'Position in metres'}), el('div', {className: 'grid two'},
      field('f-x', 'Right of centre', () => r2(i.x), shift(v => i.x = v), {off: L}), field('f-z', 'Gap to back wall', () => r2(edges(i).z0), shift(v => i.z += v - edges(i).z0), {off: L}),
      field('f-y', 'Height off floor', () => r2(i.y), shift(v => i.y = v), {min: 0, max: 60, off: L}), field('f-r', 'Turn (°)', () => i.r, live(v => { spin(pose(i), v - i.r); i.r = v; }), {min: -360, max: 360, step: 5, off: L}),
      ...(t.extra || []).map(([k, x, a, z, s, , options]) => field('f-' + k, x, () => i[k], live(v => i[k] = s === 1 && k === 'n' ? Math.round(v) : v), {min: a, max: z, step: s, off: L, options})),
      ...(i.type === 'person' ? [] : [field('f-color', 'Colour', () => i.color, live(v => i.color = v), {type: 'color', off: L})])),
    el('div', {className: 'acts'}, b('Centre it', centre, {disabled: L}), b('Rest on what’s below', () => tweak(rest), {disabled: L}), b('Copy', copy), b('Mirror copy', mirror), more(), ...(i.type === 'block' ? [b('Make it cardboard', card, {id: 'b-card', disabled: L})] : []), b(L ? 'Unlock' : 'Lock', () => { i.locked = !L; mark(); editor(); commit(); }), ...(row(i).length ? [b('Split the row', () => { const g = i.g; for (const j of S.items) if (j.g === g) delete j.g; editor(); commit(); })] : []), b('Delete', del, {disabled: L})));
  facts();
};
const list = () => $('list').replaceChildren(...S.items.map(i => { const n = el('button', {className: 'n', textContent: i.name, title: i.name, onclick: e => { many || e.shiftKey || e.metaKey || e.ctrlKey ? toggle(i.id) : choose(i.id); document.querySelector(`#list [data-id="${i.id}"]`)?.focus({preventScroll: true}); }}); n.dataset.id = i.id; n.setAttribute('aria-pressed', i.id === sel || also.has(i.id));
  const v = el('button', {className: 'v', textContent: i.hidden ? 'Show' : 'Hide', onclick: () => { i.hidden = !i.hidden; build(i); if (i.hidden && also.size && picked().includes(i)) toggle(i.id); pov(); list(); commit(); }}); v.setAttribute('aria-label', v.textContent + ' ' + i.name); return el('li', {className: i.hidden ? 'off' : ''}, n, v); }));
const roomPanel = () => {
  const R = k => v => { const was = skin(); S.room[k] = v; if (was !== skin()) S.items.forEach(build); buildRoom(); size(); };
  $('roomf').replaceChildren(field('r-w', 'Width (m)', () => S.room.w, R('w'), {min: 2, max: 200, step: .5}), field('r-d', 'Depth (m)', () => S.room.d, R('d'), {min: 2, max: 200, step: .5}), field('r-h', 'Ceiling (m)', () => S.room.h, R('h'), {min: 2, max: 60}));
  $('roomg').replaceChildren(field('r-g', 'Guests', () => S.guests, v => S.guests = Math.round(v), {min: 0, max: 20000, step: 10}), field('r-s', 'Snap to (m), 0 is off', () => S.snap, v => S.snap = v, {min: 0, max: 1, step: .05}));
};
const refresh = () => { mark(); list(); editor(); roomPanel(); chrome(); hint(); };

/* ---------- actions ---------- */
const turn = deg => { const i = cur(); if (!i || i.locked) return; spin(pose(i), deg); mark(); sync(); commit(); };
const scale = f => { const i = cur(); if (!i || i.locked) return; grow(grown(i), f); mark(); sync(); commit(); };
const sized = (i, k) => [i, ...mates(i)].filter(j => !j.locked && !TYPES[j.type].fixed && !(k === 'h' && TYPES[j.type].flat));
const setSize = (i, k, v) => { // the same width, height or depth for everything selected; a whole row stays edge to edge
  const A = sized(i, k), p = pose(i), a = A[0]; if (!a) return; const old = a[k], joined = k === 'w' && a.g && !(own && also.size) && A.length === row(a).length + 1 && A.every(j => j.g === a.g && Math.abs(j.r - a.r) < .01 && Math.abs(j.w - old) < .005);
  for (const j of A) { if (joined) { const q = j.r * Math.PI / 180, t = ((j.x - p.x) * Math.cos(q) - (j.z - p.z) * Math.sin(q)) * (v / old - 1); j.x = r4(j.x + t * Math.cos(q)); j.z = r4(j.z - t * Math.sin(q)); } if (k === 'w') j.w = v; else resize(j, k, v); build(j); } };
const slide = (k, d) => tweak(i => { // x is left and right, y up and down, z back and forward; stops at the walls, floor and ceiling
  const e = [i, ...mates(i).filter(j => !j.locked)].map(edges), lo = {x: -S.room.w / 2, y: 0, z: 0}[k], hi = {x: S.room.w / 2, y: S.room.h, z: S.room.d}[k], back = Math.min(...e.map(a => a[k + 0])) - lo, on = hi - Math.max(...e.map(a => a[k + 1])), v = d < 0 ? Math.min(0, Math.max(d, -back)) : Math.max(0, Math.min(d, on));
  if (Math.abs(v) < .005) toast({x: d < 0 ? 'It’s already at the left wall.' : 'It’s already at the right wall.', y: d < 0 ? 'It’s already on the floor.' : 'It’s already at the ceiling.', z: d < 0 ? 'It’s already against the back wall.' : 'It’s already at the front of the room.'}[k]); else i[k] = r4(i[k] + v); });
const centre = () => tweak(i => { const a = [i, ...mates(i)].map(edges); i.x = r2(i.x - (Math.min(...a.map(e => e.x0)) + Math.max(...a.map(e => e.x1))) / 2); });
const tweak = f => { const i = cur(); if (!i || i.locked) return; const {x, y, z} = i; f(i); carry(i, x, y, z); build(i); mark(); sync(); commit(); };
const rest = i => { const a = edges(i); let y = 0; for (const j of S.items) if (j !== i && !tied(i, j) && !j.hidden && !['person', 'crowd', 'canopy', 'light', 'projector'].includes(j.type)) { const b = edges(j), e = .01; if (a.x0 < b.x1 - e && a.x1 > b.x0 + e && a.z0 < b.z1 - e && a.z1 > b.z0 + e && b.y1 <= i.y + i.h / 2 + e) y = Math.max(y, b.y1); } i.y = r2(y); };
const card = () => { // plain blocks become walls of boxes; the front face stays where it was
  const i = cur(); if (!i) return; for (const j of [i, ...mates(i)]) if (j.type === 'block' && !j.locked) { const a = j.r * Math.PI / 180, t = TYPES.boxes, d = Math.min(j.d, t.d), b = (j.d - d) / 2; for (const e of t.extra) j[e[0]] = e[5]; Object.assign(j, {type: 'boxes', color: t.color, x: r4(j.x + b * Math.sin(a)), z: r4(j.z + b * Math.cos(a)), d, seed: 1 + S.items.indexOf(j) * 11 % 999}); build(j); }
  chosen(); commit(); };
const insert = i => { S.items.push(i); build(i); choose(i.id); commit(); };
const twin = f => { const n = picked().map(i => ({...i, g: undefined, id: 'i' + seq++, locked: false, ...f(i)})); S.items.push(...n); n.forEach(build); choose(n[0].id); also = new Set(n.slice(1).map(i => i.id)); chosen(); commit(); };
const copy = () => { const i = cur(); if (!i) return; if (also.size) return twin(j => ({x: r4(j.x + .5), z: r4(j.z + .5)})); twin(() => ({x: r2(i.x + (i.x + i.w * 1.5 > S.room.w / 2 ? -1 : 1) * Math.max(.5, Math.min(i.w, S.room.w / 4)))})); };
const mirror = () => { const i = cur(); if (!i) return; if (picked().every(j => Math.abs(j.x) < .01)) return toast('It sits on the centre line, so a mirror copy would land on top of it.'); twin(j => ({name: /left/i.test(j.name) ? j.name.replace(/left/i, 'right') : /right/i.test(j.name) ? j.name.replace(/right/i, 'left') : j.name, x: -j.x, r: -j.r})); };
const del = () => { const i = cur(); if (!i || i.locked) return; const D = picked().filter(j => !j.locked); S.items = S.items.filter(j => !D.includes(j)); for (const j of D) { const g = meshes.get(j.id); free(g); stage.remove(g); meshes.delete(j.id); } sel = null; also.clear(); refresh(); commit(); toast(D.length > 1 ? `${D.length} items deleted. Undo brings them back.` : `${i.name} deleted. Undo brings it back.`); };
const roomy = i => { // slide sideways, then towards the guests, to the first clear spot
  const e = .01, hit = () => { const a = edges(i); return S.items.some(j => { if (j.hidden || j.type === 'crowd') return false; const b = edges(j); return a.x0 < b.x1 - e && a.x1 > b.x0 + e && a.y0 < b.y1 - e && a.y1 > b.y0 + e && a.z0 < b.z1 - e && a.z1 > b.z0 + e; }); }, x = i.x, z = i.z, W = S.room.w / 2 - i.w / 2, D = S.room.d - i.d / 2;
  if (i.type === 'crowd' || i.type === 'canopy') return i;
  for (let zz = z; zz <= D; zz += 1) for (let k = 0; k <= S.room.w; k++) for (const s of k ? [1, -1] : [1]) { i.x = r2(x + s * k * .5); i.z = r2(zz); if (Math.abs(i.x) <= W + e && !hit()) return i; }
  return Object.assign(i, {x, z}); };
const addNew = type => { const {w, d, h} = S.room, o = {z: Math.min(d * .4, 8)}; if (type === 'canopy') Object.assign(o, {w: Math.min(12, w - 1), y: Math.max(0, r2(h - .8))}); if (type === 'truss') o.y = Math.max(0, r2(h - .8)); if (type === 'projector') Object.assign(o, {y: r2(Math.max(0, h - 1)), z: Math.min(d - 1, 10), r: 180}); if (type === 'pillar') o.h = h; if (type === 'crowd') Object.assign(o, {w: Math.min(10, w - 2), d: r2(Math.max(2, d * .5)), z: r2(d * .7)}); if (type === 'person') Object.assign(o, {x: -1.5, z: Math.min(d * .4, 6.5)}); insert(roomy(make(type, o))); };

const blockRow = () => { // four plain blocks, 4.00 m wide and 2.60 m high each, edge to edge and centred on the back wall
  const n = 4, w = 4, h = 2.6, d = 1, at = roomy(make('block', {w: n * w, h, d, z: d / 2})), g = 'row' + Date.now().toString(36);
  for (let k = 0; k < n; k++) { const i = make('block', {name: `Block ${k + 1}`, w, h, d, g, x: r2(at.x + (k - (n - 1) / 2) * w), z: at.z}); S.items.push(i); build(i); }
  solo = true; choose(S.items[S.items.length - n].id); commit(); toast('Four blocks added. Pick 1, 2, 3 or 4 to move one, or Whole row to move them all.');
};

const dialog = (title, body, acts) => { $('dt').textContent = title; $('db').replaceChildren(...body); $('da').replaceChildren(...acts, el('button', {textContent: 'Close', onclick: () => $('dlg').close()})); if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; };
const copyText = async (t, area) => { try { await navigator.clipboard.writeText(t); toast('Copied.'); $('dlg').close(); } catch { if (area) { area.focus(); area.select(); } } };

/* saving: the claude.ai page hands files over through its downloads service; opened from disk, a plain download works */
let dl = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null, dlNow; dl?.then(v => dlNow = v);
const slug = () => S.name.trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'stage';
const give = async (filename, data) => { // 'ok', 'no' (person said no) or 'fail'
  if (!dl) { const a = el('a', {href: URL.createObjectURL(data instanceof Blob ? data : new Blob([data], {type: 'application/json'})), download: filename}); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); return 'ok'; }
  const d = dlNow || await Promise.race([dl, new Promise(r => setTimeout(r, 6000))]); if (!d) return 'fail';
  try { await d.save({filename, data}); return 'ok'; } catch (e) { return e?.code === 'declined' ? 'no' : e?.code === 'rate_limited' ? 'wait' : 'fail'; }
};
const save = async () => {
  document.activeElement?.blur?.(); commit(); const j = now, f = slug() + '.stage.json', r = await give(f, j);
  if (r === 'ok') { saved = j; store(); chrome(); toast(`Saved as ${f}. Use Open file to load it again.`); } else if (r === 'no') toast('Not saved. Press Save file to try again.'); else if (r === 'wait') toast('A save is already waiting for your answer. Try again in a moment.');
  else { const t = el('textarea', {id: 'raw', value: j, readOnly: true}); t.setAttribute('aria-label', 'Design file contents'); dialog('This browser blocked the file', [el('p', {textContent: `Copy the text below into a plain text file and name it ${f}. Open file will read it.`}), t], [el('button', {className: 'main', textContent: 'Copy', onclick: () => copyText(j, t)})]); }
};
const read = async f => { if (!f) return; if (f.size > 5e6) return toast('That file is too big to be a stage design.'); try { const s = clean(JSON.parse(await f.text())), note = `Opened ${f.name}. Undo brings back the last design.`; swap(s, note); saved = now; store(); chrome(); } catch { toast(`${f.name} isn’t a stage design file, so nothing changed.`); } };
const picture = async () => {
  const s = sel; sel = null; mark(); const w = box.clientWidth, h = box.clientHeight; dirty = true; throwAll(); gl.setPixelRatio(Math.max(2, devicePixelRatio)); gl.render(scene, cam); const c = el('canvas', {width: gl.domElement.width, height: gl.domElement.height}), x = c.getContext('2d'), k = c.width / w; x.drawImage(gl.domElement, 0, 0); x.scale(k, k);
  x.font = '600 13px "Hanken Grotesk",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [, p, c] of tags) { if (c !== 'who') continue; tmp.copy(p).project(cam); if (tmp.z > 1) continue; const X = (tmp.x + 1) / 2 * w, Y = (1 - tmp.y) / 2 * h - 16; x.fillStyle = '#ffe600'; x.fillRect(X - 23, Y - 10, 46, 20); x.fillStyle = '#151514'; x.fillText('1.6 m', X, Y + 1); }
  gl.setPixelRatio(Math.min(2, devicePixelRatio)); sel = s; mark(); const r = await give(slug() + '-' + (view === 'eye' ? 'audience' : view) + '.png', await new Promise(r => c.toBlob(r, 'image/png'))); toast(r === 'ok' ? 'Picture of this view saved.' : 'The picture wasn’t saved.');
};
const kit = () => {
  const G = new Map(); for (const i of S.items) if (!i.hidden && !i.venue && !['person', 'crowd', 'pillar', 'fixture'].includes(i.type)) { const n = SCREENS[i.type] ? `${cabs(i).n} cabinets, ${cabs(i).px} × ${cabs(i).py} px` : i.type === 'projector' ? `Throw ratio ${i.ratio}, image ${m(i.dist / i.ratio)} wide` : i.type === 'scenery' ? LOOKS[Math.round(i.look) - 1] : '', k = [TYPES[i.type].label, r2(i.w), r2(i.h), r2(i.d), n].join('|'), g = G.get(k) || {q: 0, t: TYPES[i.type].label, s: `${r2(i.w)} × ${r2(i.h)} × ${r2(i.d)}`, n, a: []}; g.q++; g.a.push(i.name); G.set(k, g); }
  const B = new Map(); for (const i of S.items) if (!i.hidden && i.type === 'boxes') for (const [k, q] of sizes(i)) { const b = B.get(k) || {q: 0, a: new Set()}; b.q += q; b.a.add(i.name); B.set(k, b); }
  const rows = [...G.values()].map(g => [g.q, g.t, g.s, g.n, [...new Set(g.a)].join(', ')]).concat([...B].sort((a, b) => b[1].q - a[1].q).map(([k, b]) => [b.q, 'Cardboard box', k.split(' × ').map(v => v / 100).join(' × '), 'Closed, plain side out', [...b.a].join(', ')])), H = ['Qty', 'Item', 'Width × height × depth (m)', 'Each', 'Used for'], tsv = [H, ...rows].map(r => r.join('\t')).join('\n');
  const tr = (r, t) => el('tr', {}, ...r.map(c => el(t, {textContent: c}))), area = el('textarea', {value: tsv, readOnly: true, hidden: true});
  dialog('Kit list', rows.length ? [el('p', {className: 'note', textContent: 'Everything showing in the design. Hidden items, people and the venue’s own pillars and fixtures are left out.'}), el('div', {className: 'scroll'}, el('table', {}, el('thead', {}, tr(H, 'th')), el('tbody', {}, ...rows.map(r => tr(r, 'td'))))), area] : [el('p', {textContent: 'Nothing on the stage yet. Add something first.'})], rows.length ? [el('button', {className: 'main', textContent: 'Copy for a spreadsheet', onclick: () => { area.hidden = false; copyText(tsv, area); }})] : []);
};

/* ---------- wiring ---------- */
const start = hot => {
  for (const [k, t] of Object.entries(TYPES)) $('add').append(el('button', {textContent: t.label, className: k === 'person' ? 'p' : '', onclick: () => addNew(k)}));
  $('add').append(el('button', {id: 'row4', textContent: 'Row of 4 blocks, 4 × 2.6 m each', className: 'all', onclick: blockRow}));
  for (const [k, t] of VIEWS) { const b = el('button', {textContent: t, onclick: () => go(k)}); b.dataset.v = k; $('views').append(b); }
  for (const [k, t] of SPOTS) { const b = el('button', {textContent: t, onclick: () => { if (k === 'me' && !watcher()) return toast('There’s no yellow person showing. Add one first.'); stand(k); ctl.update(); pov(); }}); b.dataset.s = k; $('povs').append(b); }
  $('povs').append(el('button', {textContent: 'Step closer', onclick: () => walk(.5, 0)}), el('button', {textContent: 'Step back', onclick: () => walk(-.5, 0)}), el('button', {id: 'crowdb', textContent: 'Crowd', onclick: crowdOn}));
  const sl = el('button', {id: 'showl', textContent: 'Show lighting', onclick: () => { show = !show; sl.setAttribute('aria-pressed', show); $('casts').hidden = !show; S.items.forEach(build); buildRoom(); mark(); }}); sl.setAttribute('aria-pressed', false); $('views').append(sl);
  $('views').append(el('button', {id: 'photo', textContent: 'Photo look', hidden: true, onclick: () => { S.photo = !S.photo; if (view === '3d') go('3d'); S.items.forEach(build); buildRoom(); mark(); }}));
  $('casts').append(...[['tunnel', 'Tunnel'], ['grid', 'Test grid'], ['off', 'No picture']].map(([k, t]) => { const b = el('button', {textContent: t, onclick: () => { shown = k; for (const q of $('casts').children) q.setAttribute('aria-pressed', q === b); S.items.filter(i => i.type === 'projector').forEach(build); draw(); }}); b.setAttribute('aria-pressed', k === shown); return b; }));
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}
  try { const d = hot?.d || old?.d; if (d) { S = clean(JSON.parse(d)); saved = (hot?.d ? hot : old).saved ?? null; const o = hot?.d ? hot : old; solo = !o.whole; by = {m: num(o.by?.m, .01, 20, .5), a: num(o.by?.a, 1, 180, 15), s: num(o.by?.s, 1, 100, 10)}; } } catch { S = portal(); }
  now = pack();
  try { gl = new T.WebGLRenderer({antialias: true}); } catch { $('hint').textContent = 'This browser can’t draw 3D. Try the page in Chrome, Edge or Safari with graphics acceleration on.'; $('hint').style.display = 'block'; }
  if (gl) {
    gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; const c = gl.domElement; box.prepend(c);
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', e => { const a = act; up(); if (a && !a.go && (!a.k || a.k === 'move') && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 5) click(e); }); c.addEventListener('pointercancel', up);
    ctl = new T.OrbitControls(persp, c); ctl.screenSpacePanning = true; ctl.minDistance = .01; ctl.addEventListener('change', draw);
    S.items.forEach(build); buildRoom(); go('3d'); new ResizeObserver(size).observe(box); paint();
  }
  refresh(); tab('add');
  $('name').oninput = e => { S.name = e.target.value || 'Stage'; }; $('name').onchange = () => { commit(); $('name').value = S.name; };
  $('many').onclick = () => several(!many); $('all').onclick = everything;
  $('undo').onclick = () => step(past, future); $('redo').onclick = () => step(future, past); $('save').onclick = save; $('open').onclick = () => $('file').click(); $('file').onchange = e => { read(e.target.files[0]); e.target.value = ''; }; $('pic').onclick = () => gl && picture(); $('kit').onclick = kit;
  $('new').onclick = () => { const b = (t, f, c = '') => el('button', {textContent: t, className: c, onclick: () => { $('dlg').close(); saved = null; swap(f(), 'New design started. Undo brings back the last one.'); }}); dialog('Start a new design', [el('p', {textContent: 'Your current design is replaced. Save it to a file first if you want to keep it.'})], [b('Cardboard stage', cardboard, 'main'), b('Portal stage layout', portal), b('Evolve Arts studio', studio), b('Caliente Mega Room', caliente), b('PORT37', port37), b('Curved stage in PORT37', port37stage), b('Shack and screen in PORT37', port37set), b('Empty room', blank)]); };
  for (const b of $('tabs').children) b.onclick = () => tab(b.dataset.t);
  addEventListener('dragover', e => { e.preventDefault(); box.classList.add('drop'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) box.classList.remove('drop'); }); addEventListener('drop', e => { e.preventDefault(); box.classList.remove('drop'); read(e.dataTransfer.files[0]); });
  addEventListener('keydown', e => {
    if ($('dlg').open) return; const typing = /INPUT|TEXTAREA/.test(e.target.tagName), c = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
    if (c && k === 's') { e.preventDefault(); return save(); } if (c && k === 'o') { e.preventDefault(); return $('file').click(); } if (typing) return;
    if (c && k === 'z') { e.preventDefault(); return e.shiftKey ? step(future, past) : step(past, future); } if (c && k === 'y') { e.preventDefault(); return step(future, past); } if (c && k === 'd') { e.preventDefault(); return copy(); } if (c && k === 'a') { e.preventDefault(); return everything(); } if (c) return;
    if (k === 'escape') { several(false); return choose(null); } if (k === 'delete' || k === 'backspace') { e.preventDefault(); return del(); }
    if (view === 'eye') { const q = {arrowup: [.5, 0], w: [.5, 0], arrowdown: [-.5, 0], s: [-.5, 0], arrowleft: [0, -.5], a: [0, -.5], arrowright: [0, .5], d: [0, .5]}[k]; if (q) { e.preventDefault(); return walk(...q); } }
    if (k === 'r') return turn(e.shiftKey ? -by.a : by.a);
    const s = S.snap || .05, v = {arrowleft: ['x', -s], arrowright: ['x', s], arrowup: view === 'front' || view === 'side' ? ['y', s] : ['z', -s], arrowdown: view === 'front' || view === 'side' ? ['y', -s] : ['z', s], pageup: ['y', s], pagedown: ['y', -s]}[k];
    if (v && sel) { e.preventDefault(); if (view === 'side' && v[0] === 'x') v[0] = 'z', v[1] *= -1; tweak(i => { const f = low(i); i[v[0]] = r2(i[v[0]] + v[1]); i.y = Math.max(f, i.y); }); }
  });
  const theme = () => { buildRoom(); mark(); }; new MutationObserver(theme).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']}); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme);
  window.claude?.hot?.snapshot?.(() => ({d: pack(), saved, whole: !solo, by}));
};
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}

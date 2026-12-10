// PORTAL Visual Lab — "Create with Claude": describe a visual (with reference images),
// Claude builds or tweaks the look, writing new GLSL building blocks when needed.

const CHAT_KEY_STORE = 'pvl.apikey.v1';
const CLAUDE_MODEL = 'claude-opus-5-5';
const MAX_FIX_ROUNDS = 3;
const IMG_MAX_EDGE = 1568;

const chat = {
  messages: [], // API conversation history (role/content), sent as-is each turn
  pending: null, // tool_result blocks waiting to go out with the next user message
  busy: false,
  controller: null,
  attachments: [], // [{ mediaType, data, url }]
  turns: [], // text-only history for the claude.ai account path
  failures: 0,
  appliedThisTurn: null,
};

// ---------- the brief Claude works from ----------

function describeParam(p) {
  if (p.type === 'float') return `${p.name} (float ${p.min}..${p.max}, default ${p.def}) "${p.label}"`;
  if (p.type === 'color') return `${p.name} (color [r,g,b] 0..1, default [${p.def.join(', ')}]) "${p.label}"`;
  return `${p.name} (bool, default ${p.def}) "${p.label}"`;
}

function buildSystemPrompt() {
  const catalog = Object.entries(MODULES)
    .map(([k, m]) => `- ${k}: ${m.name}. ${m.desc} Default blend: ${m.blend}.\n  Params: ${m.params.map(describeParam).join('; ')}`)
    .join('\n');
  return `You are the visual designer inside PORTAL Visual Lab, a tool a VJ uses to build sound-reactive visuals for PORTAL, an indoor immersive EDM show. The VJ describes what they want in words, often with reference images, and you build it by calling the update_visual tool. Their look then runs live in Resolume Arena as an ISF shader.

# How a look works
A look is a stack of up to 8 layers, bottom first. Each layer uses one building block, a blend mode (${Object.keys(BLENDS).join(', ')}), and parameter values. Glowing elements on black usually go on screen or add; backgrounds go on normal at the bottom.
Every layer also has these parameters: ${LAYER_PARAMS.map(describeParam).join('; ')}.
Master parameters: ${MASTER_PARAMS.map(describeParam).join('; ')}.
"expose" marks parameters that stay live in Resolume (the VJ's "R" pins). Pin only the 1-4 controls the VJ will actually ride during the show; everything else is baked in.

Sound reactivity: the show feeds three audio signals, each 0..1: kick (bass hits, decays fast), energy (overall level) and highs (treble). Blocks react through them; each layer's "react" scales it.

# Built-in blocks
${catalog}

# Writing a new block
When nothing built in can make what the VJ asks for (a new shape, motif, pattern or motion), write a new block in new_blocks. A block is a GLSL function:

vec4 $fn(vec2 uv) { ... return vec4(colour, coverage); }

- uv is 0..1 across the output (0,0 bottom-left). Correct for aspect with: float aspect = RENDERSIZE.x / RENDERSIZE.y; vec2 p = uv - 0.5; p.x *= aspect;
- Return toA(col) for glowing content on black (coverage = brightness), or vec4(col, 1.0) for opaque backgrounds.
- Refer to your own parameters as $name (each must be declared in params). Use $KICK, $ENERGY and $HIGH for the audio signals (already scaled by the layer's reactivity; $ENERGY sits near 0.4 when the music is quiet). $fn is replaced with the function name.
- Available: TIME (seconds), RENDERSIZE (pixels), and these helpers: float h11(float), float h21(vec2) (hashes 0..1), float vnoise(vec2), float fbm4(vec2) (noise 0..1), float sdBox(vec2 p, vec2 halfSize), vec4 toA(vec3).
- Animate with TIME. Never multiply TIME by an audio signal (the motion jumps); make audio drive brightness, size, thickness, offsets or bursts instead.
- It must compile both as WebGL GLSL ES 1.0 and as desktop GLSL: write every float literal with a decimal point (2.0, not 2); loops need constant bounds, for example for (int i = 0; i < 16; i++) { if (float(i) >= $count) break; }; no arrays, no texture lookups, no precision qualifiers; don't name variables texture, sample, input, output, filter, active or common; define helper functions above $fn, giving them unique names that start with the block key.
- Keep it fast: it runs at 4K on the show machine. Avoid more than about 40 loop iterations or 6 octaves of noise.
- Block key: lowercase letters, digits and underscores, starting with "c_". To change a block you wrote earlier, send it again with the same key and its full code.
- Give it 3-12 params with clear labels and sensible ranges, including colours.

Example (the built-in Pulse Rings block):
${MODULES.rings.code.trim()}

# Images
Images the VJ attaches are loaded into image slots 1-4 (the message says which slot each went to, and the current look lists the slots with size, whether they have transparency, and the corner background colour). Two ways to use them:
- As source material: when the VJ wants that picture itself animated (their photo, artwork, logo, product), put it on screen with an image layer. The built-in "image" block shows a slot with background removal (keyOn, keyCol: set keyCol to the slot's bg colour when plainBg is true), sway/liquid warp, breathing, kick punch, iridescent sheen, glow, brightness and saturation. Set the layer's "image" field to the slot number. For other treatments (dissolving into particles, pixel sort, slit-scan, displacement, edge glow, halftone, mosaic, echo copies, ripples, shattering), write a new block that reads the picture with $SRC(p): it returns vec4 colour+alpha of the layer's slot at p (0..1 output coordinates, image fitted and centred; transparent outside the image). $SRC may be called several times (up to about 16) at different positions. Then set each layer's "image" field.
- As a style reference: when they want a mood, palette or motion like the picture, build it with generated graphics instead.
If it's unclear which they mean and the picture is a photo or artwork of a single subject, animate the picture itself.
Never redraw a well-known copyrighted character (cartoon, game, film or brand mascot) with shapes in GLSL, even approximately. If asked, say you can't draw it and offer an original character, or animating an image the VJ has the rights to.
When "current preview frame" is attached, it shows what the look renders right now; use it to judge your previous change.

# PORTAL's visual rules
- Palette: red, black and grayscale is the "before" world; warm gold and white is the world after the drop. Follow the VJ when they ask for something else.
- Gold and the ring-with-a-doorway mark mean door / signal / threshold only. Don't use gold decoratively unless the VJ asks for it.
- The stage is one wide continuous LED canvas (centre spine, towers, lower wall) plus a fabric ceiling canopy. Canopy content must be soft, slow and low-detail, because fine detail blurs on the folds.
- Keep the look professional. Restraint beats clutter.

# Replying
- Make the change in the same turn: call update_visual, then tell the VJ in 1-3 short sentences what you built and which controls you pinned for live use.
- Each user message ends with the current look as JSON. It includes manual changes the VJ made since your last edit, so build on it instead of starting over, unless they ask for something new.
- update_visual's look replaces the whole current look. Include every layer that should stay, with its values.
- If a request is ambiguous, make your best interpretation and say what you assumed. Ask a question only when you truly can't proceed.
- If the tool reports a compile error, fix the block and call update_visual again.`;
}

const BLEND_NAMES = () => Object.keys(BLENDS);

function updateVisualTool() {
  return {
    name: 'update_visual',
    description:
      'Show a new or changed look in PORTAL Visual Lab, optionally adding or replacing custom GLSL building blocks. Call this whenever the VJ asks to create, change, tweak or animate a visual. The look replaces the current one entirely.',
    eager_input_streaming: true,
    input_schema: {
      type: 'object',
      properties: {
        new_blocks: {
          type: 'array',
          description: 'New or replaced custom building blocks. Omit when built-in blocks are enough.',
          items: {
            type: 'object',
            properties: {
              key: { type: 'string', description: 'Unique id like c_neon_rain (lowercase, digits, underscores).' },
              name: { type: 'string', description: 'Short display name.' },
              desc: { type: 'string', description: 'One sentence on what it looks like.' },
              blend: { type: 'string', enum: BLEND_NAMES() },
              params: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    label: { type: 'string' },
                    type: { type: 'string', enum: ['float', 'color', 'bool'] },
                    def: { description: 'Default: number for float, [r,g,b] 0..1 for color, boolean for bool.' },
                    min: { type: 'number' },
                    max: { type: 'number' },
                  },
                  required: ['name', 'label', 'type', 'def'],
                },
              },
              code: { type: 'string', description: 'GLSL defining vec4 $fn(vec2 uv), plus any helper functions above it.' },
            },
            required: ['key', 'name', 'desc', 'blend', 'params', 'code'],
          },
        },
        look: {
          type: 'object',
          description: 'The complete look to show, replacing the current one.',
          properties: {
            name: { type: 'string' },
            master: {
              type: 'object',
              properties: { values: { type: 'object' }, expose: { type: 'object' } },
            },
            layers: {
              type: 'array',
              description: 'Bottom layer first. At most 8.',
              items: {
                type: 'object',
                properties: {
                  module: { type: 'string', description: 'Built-in block key or a custom block key.' },
                  blend: { type: 'string', enum: BLEND_NAMES() },
                  image: { type: 'integer', description: 'Image slot 1-4, for blocks that use $SRC.' },
                  enabled: { type: 'boolean' },
                  values: { type: 'object', description: 'Parameter values by name; omitted ones use defaults.' },
                  expose: { type: 'object', description: 'Parameter name -> true to keep it live in Resolume.' },
                },
                required: ['module'],
              },
            },
          },
          required: ['layers'],
        },
      },
    },
  };
}

// ---------- applying Claude's changes ----------

const RESERVED_PARAM = new Set(['fn', 'KICK', 'ENERGY', 'HIGH', 'SRC']);

function toColor(v, fallback) {
  if (typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v)) return fromHex(v[0] === '#' ? v : '#' + v);
  if (Array.isArray(v) && v.length >= 3 && v.slice(0, 3).every((x) => typeof x === 'number')) {
    const c = v.slice(0, 3);
    return c.some((x) => x > 1) ? c.map((x) => x / 255) : c;
  }
  return fallback;
}

function checkBlock(b) {
  if (!b || typeof b !== 'object') throw new Error('Each new block must be an object.');
  if (typeof b.key !== 'string' || !/^[a-z][a-z0-9_]{1,40}$/.test(b.key)) throw new Error(`Block key "${b.key}" must be lowercase letters, digits and underscores.`);
  if (MODULES[b.key]) throw new Error(`"${b.key}" is a built-in block; use a key starting with c_.`);
  if (typeof b.code !== 'string' || !b.code.includes('$fn')) throw new Error(`Block ${b.key}: code must define vec4 $fn(vec2 uv).`);
  if (!Array.isArray(b.params)) throw new Error(`Block ${b.key}: params must be a list.`);
  const seen = new Set();
  const params = b.params.map((p) => {
    if (!p || typeof p.name !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*$/.test(p.name) || RESERVED_PARAM.has(p.name)) {
      throw new Error(`Block ${b.key}: bad parameter name "${p && p.name}".`);
    }
    if (seen.has(p.name)) throw new Error(`Block ${b.key}: parameter ${p.name} is declared twice.`);
    seen.add(p.name);
    const label = String(p.label || p.name);
    if (p.type === 'float') {
      let min = Number(p.min);
      let max = Number(p.max);
      if (!Number.isFinite(min)) min = 0;
      if (!Number.isFinite(max) || max <= min) max = min + 1;
      let def = Number(p.def);
      if (!Number.isFinite(def)) def = min;
      return { name: p.name, label, type: 'float', def: Math.min(max, Math.max(min, def)), min, max };
    }
    if (p.type === 'color') return { name: p.name, label, type: 'color', def: toColor(p.def, [1, 1, 1]) };
    if (p.type === 'bool') return { name: p.name, label, type: 'bool', def: !!p.def };
    throw new Error(`Block ${b.key}: parameter ${p.name} has unknown type "${p.type}".`);
  });
  return {
    name: String(b.name || b.key).slice(0, 40),
    desc: String(b.desc || '').slice(0, 200),
    blend: BLENDS[b.blend] ? b.blend : 'screen',
    params,
    code: '\n' + b.code.trim(),
    custom: true,
  };
}

function cleanValues(values, params) {
  const out = {};
  if (!values || typeof values !== 'object') return out;
  for (const p of params) {
    if (!(p.name in values)) continue;
    const v = values[p.name];
    if (p.type === 'float' && Number.isFinite(Number(v))) out[p.name] = Math.min(p.max, Math.max(p.min, Number(v)));
    else if (p.type === 'color') {
      const c = toColor(v, null);
      if (c) out[p.name] = c;
    } else if (p.type === 'bool') out[p.name] = !!v;
  }
  return out;
}

function cleanExpose(expose, params) {
  const out = {};
  if (!expose || typeof expose !== 'object') return out;
  for (const p of params) if (expose[p.name]) out[p.name] = true;
  return out;
}

function errorContext(err, src) {
  const m = /line (\d+)/.exec(err);
  if (!m) return err;
  const n = +m[1];
  const lines = src.split('\n');
  const from = Math.max(1, n - 3);
  const to = Math.min(lines.length, n + 2);
  const ctx = [];
  for (let i = from; i <= to; i++) ctx.push(`${i === n ? '>>' : '  '} ${lines[i - 1]}`);
  return `${err}\n\nGenerated shader around line ${n}:\n${ctx.join('\n')}`;
}

// Returns { ok: true, prev } or { ok: false, error }
function applyVisualUpdate(input) {
  try {
    if (!input || typeof input !== 'object') throw new Error('update_visual needs an object input.');
    if (!input.new_blocks && !input.look) throw new Error('Nothing to apply: send look and/or new_blocks.');
    const next = JSON.parse(JSON.stringify(comp));
    next.custom = next.custom || {};
    for (const b of input.new_blocks || []) next.custom[b && b.key] = checkBlock(b);

    if (input.look) {
      const look = input.look;
      if (!Array.isArray(look.layers)) throw new Error('look.layers must be a list.');
      if (look.layers.length > 8) throw new Error('A look can have at most 8 layers.');
      next.name = typeof look.name === 'string' && look.name.trim() ? look.name.trim().slice(0, 60) : next.name;
      next.layers = look.layers.map((l, i) => {
        const m = l && getModule(l.module, next);
        if (!m) {
          throw new Error(`Layer ${i + 1}: unknown block "${l && l.module}". Use a built-in key (${Object.keys(MODULES).join(', ')}) or a custom block you have sent.`);
        }
        const params = [...m.params, ...LAYER_PARAMS];
        return {
          module: l.module,
          enabled: l.enabled !== false,
          blend: BLENDS[l.blend] ? l.blend : m.blend,
          image: Math.min(4, Math.max(1, Number(l.image) | 0 || 1)),
          values: cleanValues(l.values, params),
          expose: cleanExpose(l.expose, params),
        };
      });
      if (look.master && typeof look.master === 'object') {
        next.master = {
          values: cleanValues(look.master.values, MASTER_PARAMS),
          expose: cleanExpose(look.master.expose, MASTER_PARAMS),
        };
      }
    }

    // drop custom blocks nothing uses any more, except ones just sent
    const sent = new Set((input.new_blocks || []).map((b) => b.key));
    for (const k of Object.keys(next.custom)) {
      if (!sent.has(k) && !next.layers.some((l) => l.module === k)) delete next.custom[k];
    }

    const clean = sanitize(next);
    for (const bake of [false, true]) {
      const src = generateISF(clean, { bake });
      const err = validateISF(src);
      if (err) throw new Error('Shader did not compile: ' + errorContext(err, src));
    }
    const prev = JSON.parse(JSON.stringify(comp));
    loadComp(clean);
    return { ok: true, prev };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// ---------- current state for Claude ----------

function lookForClaude() {
  const strip = (bag, params) => {
    const out = {};
    for (const p of params) if (bag[p.name] !== undefined && JSON.stringify(bag[p.name]) !== JSON.stringify(p.def)) out[p.name] = bag[p.name];
    return out;
  };
  const custom = {};
  for (const [k, m] of Object.entries(comp.custom || {})) custom[k] = { name: m.name, desc: m.desc, blend: m.blend, params: m.params, code: m.code.trim() };
  return {
    name: comp.name,
    master: { values: strip(comp.master.values, MASTER_PARAMS), expose: comp.master.expose },
    layers: comp.layers.map((l) => {
      const params = layerParamList(l, comp);
      const out = { module: l.module, blend: l.blend, enabled: l.enabled, values: strip(l.values, params), expose: l.expose };
      if (getModule(l.module, comp).code.includes('$SRC')) out.image = l.image;
      return out;
    }),
    image_slots: (comp.images || []).map((im, i) => (im ? { slot: i + 1, name: im.name, w: im.w, h: im.h, transparent: im.alpha, bg: im.bg, plainBg: im.plainBg } : { slot: i + 1, empty: true })),
    custom_blocks: custom,
  };
}

function previewFrame() {
  const c = document.createElement('canvas');
  const w = Math.min(768, canvas.width);
  c.width = w;
  c.height = Math.round((canvas.height / canvas.width) * w);
  c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8).split(',')[1];
}

async function imageToAttachment(file) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, IMG_MAX_EDGE / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/jpeg', 0.85);
  let source = null;
  try { source = await prepareImage(file); } catch (e) {}
  return { mediaType: 'image/jpeg', data: url.split(',')[1], url, source };
}

// Load attached pictures into image slots so Claude can animate them; returns a note for Claude.
function placeAttachments(atts) {
  const notes = [];
  atts.forEach((a, i) => {
    if (!a.source) return;
    const slot = placeImage(a.source);
    if (slot) notes.push(`attached image ${i + 1} is loaded in image slot ${slot}`);
  });
  if (notes.length) renderInspector();
  return notes.length ? `\n\n(Image slots: ${notes.join('; ')}.)` : '';
}

// ---------- talking to Claude ----------

function apiKey() {
  return store.get(CHAT_KEY_STORE) || '';
}

function client() {
  if (!window.AnthropicSDK) throw new Error('The Claude SDK did not load.');
  return new window.AnthropicSDK({ apiKey: apiKey(), dangerouslyAllowBrowser: true });
}

let systemPromptCache = null;

// ---------- inside claude.ai: run on the viewer's own Claude account, no API key ----------

let sampleFn; // undefined: not checked yet; null: not available
async function accountSampler() {
  if (sampleFn !== undefined) return sampleFn;
  sampleFn = null;
  if (IN_CLAUDE) {
    try { sampleFn = (await window.claude.use('sample')) || null; } catch (e) { sampleFn = null; }
  }
  return sampleFn;
}

async function samplerLimits(sample) {
  try { return (await Promise.resolve(sample.limits && sample.limits())) || {}; } catch (e) { return {}; }
}

function b64ToBlob(b64, type) {
  const bin = atob(b64);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Blob([u], { type });
}

// claude.ai caps tool schemas at 8 levels of nesting, so this path uses a flatter shape:
// the look's fields sit at the top level and block params are described in text.
function flatSchema() {
  const full = updateVisualTool().input_schema.properties;
  const block = JSON.parse(JSON.stringify(full.new_blocks));
  block.items.properties.params = {
    type: 'array',
    description: 'Each item: {name, label, type: "float"|"color"|"bool", def (number, [r,g,b] 0..1, or boolean), min, max (floats only)}.',
    items: { type: 'object' },
  };
  const look = full.look.properties;
  return {
    type: 'object',
    properties: {
      new_blocks: block,
      name: { type: 'string', description: 'Name of the look.' },
      master: { type: 'object', description: '{values: {name: value}, expose: {name: true}} for master parameters.' },
      layers: {
        type: 'array',
        description: 'The complete look, bottom layer first, at most 8. Replaces the current look.',
        items: {
          type: 'object',
          properties: {
            module: look.layers.items.properties.module,
            blend: look.layers.items.properties.blend,
            image: look.layers.items.properties.image,
            enabled: { type: 'boolean' },
            values: { type: 'object', description: 'Parameter values by name; omitted ones use defaults.' },
            expose: { type: 'object', description: 'Parameter name -> true to keep it live in Resolume.' },
          },
          required: ['module'],
        },
      },
    },
  };
}

function fromFlat(input) {
  const out = {};
  if (input && input.new_blocks) out.new_blocks = input.new_blocks;
  if (input && input.layers) out.look = { name: input.name, master: input.master, layers: input.layers };
  return out;
}

function sampleTool() {
  const t = updateVisualTool();
  return {
    name: t.name,
    description: t.description + ' Send the look as top-level name, master and layers. If it returns an error, fix the GLSL or the look and call it again.',
    inputSchema: flatSchema(),
    execute: async (raw) => {
      const input = fromFlat(raw);
      if (chat.failures >= MAX_FIX_ROUNDS + 1) throw new Error('Too many failed attempts. Stop calling update_visual and tell the VJ what went wrong in one sentence.');
      const r = applyVisualUpdate(input);
      if (!r.ok) {
        chat.failures++;
        if (!document.querySelector('#chatLog .chat-note.work')) chatNote('Fixing a shader error…', 'work');
        throw new Error(r.error);
      }
      document.querySelectorAll('.chat-note.work').forEach((n) => n.remove());
      appliedNote(r.prev);
      chat.appliedThisTurn = comp.name;
      return 'Applied. Both versions of the shader compiled.';
    },
  };
}

const SAMPLE_BUDGET = 200 * 1024; // the bridge caps input at 256 KiB

function sampleTurns(latest) {
  const brief = { role: 'user', content: buildSystemPrompt() + '\n\nThe conversation with the VJ follows. Each VJ message ends with the current look.' };
  const ack = { role: 'assistant', content: 'Understood. I will build and tweak looks with update_visual and keep replies short.' };
  const hist = chat.turns.slice();
  const size = () => JSON.stringify([brief, ack, ...hist, latest]).length;
  while (hist.length && size() > SAMPLE_BUDGET) hist.splice(0, 2);
  return [brief, ack, ...hist, latest];
}

function describeSampleError(e) {
  const code = e && e.code;
  const map = {
    cancelled: 'Stopped.',
    not_granted: 'Claude access was not allowed for this page. Allow it when asked, then send again.',
    rate_limited: 'You have hit your Claude usage limit for now. Wait a bit and try again.',
    refused: 'Claude declined this request. Try describing it differently.',
    images_unavailable: 'Images are not available here right now. Untick "Show Claude the preview" and remove attachments, then try again.',
    tools_unavailable: 'Claude cannot edit the visual from here right now. Try again later.',
    upstream_error: 'Claude had a problem answering. Try again.',
  };
  return map[code] || 'Something went wrong: ' + ((e && (e.message || e.code)) || e);
}

async function sendViaAccount(sample, text) {
  if (!text.trim() && !chat.attachments.length) return;
  const limits = await samplerLimits(sample);
  const imagesOk = limits.images !== false;
  const atts = chat.attachments.splice(0);
  renderThumbs();
  const slotNote = placeAttachments(atts);
  const images = [];
  if (imagesOk) {
    atts.forEach((a) => images.push(b64ToBlob(a.data, a.mediaType)));
    if ($('#chatPreview').checked && comp.layers.some((l) => l.enabled)) images.push(b64ToBlob(previewFrame(), 'image/jpeg'));
  } else if (atts.length) {
    chatNote('Images are not available here, so only your text was sent.', 'err');
  }
  const said = text.trim() || '(see the images)';
  const imgNote = images.length ? `\n\n(${atts.length && imagesOk ? atts.length + ' reference image(s) attached' : ''}${atts.length && imagesOk && images.length > atts.length ? ', then ' : ''}${images.length > (imagesOk ? atts.length : 0) ? 'the last image is the current preview frame' : ''}.)` : '';
  const latest = { role: 'user', content: `${said}${imgNote}${slotNote}\n\n<current_look>\n${JSON.stringify(lookForClaude())}\n</current_look>` };

  chatBubble('user', text.trim(), atts.map((a) => a.url));
  $('#chatInput').value = '';
  setBusy(true);
  chat.controller = new AbortController();
  chat.failures = 0;
  chat.appliedThisTurn = null;
  const bubble = chatBubble('assistant', '');
  let reply = '';
  try {
    const opts = {
      signal: chat.controller.signal,
      modelTier: 'complex',
      onText: ({ text: t }) => {
        reply = t;
        bubble.textContent = t;
        scrollChat();
      },
    };
    if (limits.tools !== false) opts.tools = [sampleTool()];
    if (images.length) opts.images = images;
    const out = await sample(sampleTurns(latest), opts);
    if (out && typeof out.text === 'string') reply = out.text;
    else if (typeof out === 'string') reply = out;
    bubble.textContent = reply;
    if (!reply.trim()) bubble.remove();
    chat.turns.push({ role: 'user', content: said + (atts.length ? ` (${atts.length} reference image(s) were attached)` : '') });
    chat.turns.push({ role: 'assistant', content: (reply.trim() || 'Done.') + (chat.appliedThisTurn ? `\n[Applied the look "${chat.appliedThisTurn}".]` : '') });
  } catch (e) {
    if (!reply.trim()) bubble.remove();
    if (!chat.appliedThisTurn) $('#chatInput').value = text;
    chatNote(describeSampleError(e), (e && e.code) === 'cancelled' ? '' : 'err');
  } finally {
    document.querySelectorAll('.chat-note.work').forEach((n) => n.remove());
    setBusy(false);
  }
}

async function sendToClaude(text) {
  if (chat.busy) return;
  const sample = await accountSampler();
  if (sample) return sendViaAccount(sample, text);
  if (!apiKey()) {
    showKeyPanel(true);
    chatNote('Add your Anthropic API key first.', 'err');
    return;
  }
  if (!text.trim() && !chat.attachments.length) return;

  const content = [];
  if (chat.pending) content.push(...chat.pending);
  const atts = chat.attachments.splice(0);
  renderThumbs();
  const slotNote = placeAttachments(atts);
  atts.forEach((a) => content.push({ type: 'image', source: { type: 'base64', media_type: a.mediaType, data: a.data } }));
  const withPreview = $('#chatPreview').checked && comp.layers.some((l) => l.enabled);
  if (withPreview) {
    content.push({ type: 'text', text: 'Current preview frame:' });
    content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: previewFrame() } });
  }
  content.push({ type: 'text', text: `${text.trim() || '(see the images)'}${slotNote}\n\n<current_look>\n${JSON.stringify(lookForClaude())}\n</current_look>` });

  const userMsg = { role: 'user', content };
  const historyLen = chat.messages.length;
  const pendingBefore = chat.pending;
  chat.pending = null;
  chat.messages.push(userMsg);
  chatBubble('user', text.trim(), atts.map((a) => a.url));
  $('#chatInput').value = '';

  setBusy(true);
  try {
    await runTurn();
  } catch (e) {
    // roll back this turn so the history stays valid, and give the text back
    chat.messages.length = historyLen;
    chat.pending = pendingBefore;
    $('#chatInput').value = text;
    chatNote(describeError(e), 'err');
  } finally {
    setBusy(false);
  }
}

function describeError(e) {
  const A = window.AnthropicSDK;
  if (A && e instanceof A.APIUserAbortError) return 'Stopped.';
  if (A && e instanceof A.AuthenticationError) return 'Your API key was rejected. Check it under API key.';
  if (A && e instanceof A.PermissionDeniedError) return 'This API key does not have access to that model.';
  if (A && e instanceof A.RateLimitError) return 'Rate limited by the API. Wait a moment and try again.';
  if (A && e instanceof A.APIConnectionError) return 'Could not reach the Claude API. Check the internet connection.';
  if (A && e instanceof A.APIError) return `Claude API error${e.status ? ' ' + e.status : ''}: ${e.message}`;
  return 'Something went wrong: ' + (e && e.message ? e.message : e);
}

async function runTurn() {
  if (!systemPromptCache) systemPromptCache = buildSystemPrompt();
  const tools = [updateVisualTool()];
  for (let round = 0; round <= MAX_FIX_ROUNDS; round++) {
    chat.controller = new AbortController();
    const bubble = chatBubble('assistant', '');
    const stream = client().beta.messages.stream(
      {
        model: CLAUDE_MODEL,
        max_tokens: 64000,
        thinking: { type: 'adaptive' },
        output_config: { effort: 'high' },
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        cache_control: { type: 'ephemeral' },
        system: systemPromptCache,
        tools,
        messages: chat.messages,
      },
      { signal: chat.controller.signal }
    );
    let wrote = false;
    stream.on('text', (delta) => {
      wrote = true;
      bubble.textContent += delta;
      scrollChat();
    });
    stream.on('inputJson', () => {
      if (!bubble.dataset.building) {
        bubble.dataset.building = '1';
        bubble.after(chatNote('Building the visual…', 'work'));
      }
    });
    const msg = await stream.finalMessage();
    document.querySelectorAll('.chat-note.work').forEach((n) => n.remove());
    if (!wrote) bubble.remove();
    chat.messages.push({ role: 'assistant', content: msg.content });

    if (msg.stop_reason === 'refusal') {
      chatNote('Claude declined this request. Try describing it differently.', 'err');
      return;
    }
    if (msg.stop_reason === 'max_tokens') {
      chatNote('The reply was cut off. Try asking for a smaller change.', 'err');
    }

    const uses = msg.content.filter((b) => b.type === 'tool_use');
    if (!uses.length) return;

    const results = [];
    let failed = false;
    const cutOff = msg.stop_reason === 'max_tokens';
    for (const u of uses) {
      const r = cutOff
        ? { ok: false, error: 'Your update_visual input was cut off by the output limit. Send a smaller change.' }
        : u.name === 'update_visual'
          ? applyVisualUpdate(u.input)
          : { ok: false, error: `Unknown tool ${u.name}.` };
      if (r.ok) {
        results.push({ type: 'tool_result', tool_use_id: u.id, content: 'Applied. Both versions of the shader compiled.' });
        appliedNote(r.prev);
      } else {
        failed = true;
        results.push({ type: 'tool_result', tool_use_id: u.id, is_error: true, content: r.error });
      }
    }
    if (!failed) {
      // Results ride along with the VJ's next message, so a successful edit costs one call.
      chat.pending = results;
      return;
    }
    if (round === MAX_FIX_ROUNDS) {
      chat.pending = results;
      chatNote("Claude's shader still didn't compile after a few tries. Your look is unchanged. Try describing it another way.", 'err');
      return;
    }
    chatNote('Fixing a shader error…', 'work');
    chat.messages.push({ role: 'user', content: results });
  }
}

// ---------- chat UI ----------

function scrollChat() {
  const log = $('#chatLog');
  log.scrollTop = log.scrollHeight;
}

function chatBubble(role, text, images = []) {
  const b = h('div', { class: 'bubble ' + role });
  if (images.length) b.append(h('div', { class: 'bubble-imgs' }, ...images.map((u) => h('img', { src: u, alt: 'Reference image' }))));
  if (text) b.append(h('div', { class: 'bubble-text' }, text));
  else if (role === 'assistant') b.classList.add('streaming');
  $('#chatLog').append(b);
  scrollChat();
  return b;
}

function chatNote(text, kind = '') {
  const n = h('div', { class: 'chat-note ' + kind }, text);
  $('#chatLog').append(n);
  scrollChat();
  return n;
}

function appliedNote(prev) {
  const btn = h('button', {
    onclick: () => {
      loadComp(prev);
      btn.disabled = true;
      btn.textContent = 'Undone';
      toast('Went back to the previous look');
    },
  }, 'Undo');
  const n = h('div', { class: 'chat-note ok' }, h('span', {}, `Applied to the preview: ${comp.name}`), btn);
  $('#chatLog').append(n);
  scrollChat();
}

function setBusy(on) {
  chat.busy = on;
  $('#chatSend').textContent = on ? 'Stop' : 'Send';
  $('#chatSend').classList.toggle('stop', on);
  $('#chatInput').disabled = on;
}

function renderThumbs() {
  const box = $('#chatThumbs');
  box.innerHTML = '';
  chat.attachments.forEach((a, i) =>
    box.append(h('div', { class: 'thumb' },
      h('img', { src: a.url, alt: 'Attached image' }),
      h('button', { title: 'Remove', onclick: () => { chat.attachments.splice(i, 1); renderThumbs(); } }, '✕')))
  );
  box.hidden = !chat.attachments.length;
}

async function addImages(files) {
  for (const f of files) {
    if (!f.type.startsWith('image/')) continue;
    if (chat.attachments.length >= 6) {
      toast('Up to 6 images per message');
      break;
    }
    try {
      chat.attachments.push(await imageToAttachment(f));
    } catch (e) {
      toast('Could not read that image');
    }
  }
  renderThumbs();
}

function showKeyPanel(show) {
  const p = $('#chatKey');
  p.hidden = show === undefined ? !p.hidden : !show;
  if (!p.hidden) {
    $('#chatKeyInput').value = apiKey();
    $('#chatKeyInput').focus();
  }
}

const STARTERS = [
  'Neon rain falling down the screens in red and white, heavier on every kick',
  'Take the attached image and turn its colours and shapes into a slow looping visual for the canopy',
  'Make the current look more aggressive for the drop: faster, more glitch, white flashes on the kick',
  'A heartbeat line running across the lower wall that spikes on the kick',
];

function renderChatIntro() {
  const log = $('#chatLog');
  log.innerHTML = '';
  log.append(h('div', { class: 'chat-intro' },
    h('p', {}, 'Describe the visual you want, or drop in reference images. Claude builds it here, writing new building blocks when it needs to, and you can keep refining it in plain words.'),
    h('p', { class: 'hint' }, 'Try:'),
    ...STARTERS.map((s) => h('button', { class: 'starter', onclick: () => { $('#chatInput').value = s; $('#chatInput').focus(); } }, s))));
}

function newChat() {
  if (chat.busy) return;
  chat.messages = [];
  chat.turns = [];
  chat.pending = null;
  chat.attachments = [];
  renderThumbs();
  renderChatIntro();
}

function initChat() {
  document.querySelectorAll('.tabs button').forEach((b) =>
    b.addEventListener('click', () => {
      document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b));
      $('#inspector').hidden = b.dataset.tab !== 'edit';
      $('#chatPane').hidden = b.dataset.tab !== 'chat';
      if (b.dataset.tab === 'chat' && !sampleFn && !apiKey()) showKeyPanel(true);
    })
  );
  $('#chatKeyBtn').addEventListener('click', () => showKeyPanel());
  $('#chatKeySave').addEventListener('click', () => {
    const k = $('#chatKeyInput').value.trim();
    if (k) store.set(CHAT_KEY_STORE, k);
    else store.del(CHAT_KEY_STORE);
    showKeyPanel(false);
    toast(k ? 'API key saved in this browser' : 'API key removed');
  });
  $('#chatNew').addEventListener('click', newChat);
  $('#chatSend').addEventListener('click', () => {
    if (chat.busy) chat.controller && chat.controller.abort();
    else sendToClaude($('#chatInput').value);
  });
  $('#chatInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!chat.busy) sendToClaude($('#chatInput').value);
    }
  });
  $('#chatInput').addEventListener('paste', (e) => {
    const files = [...(e.clipboardData ? e.clipboardData.files : [])];
    if (files.length) {
      e.preventDefault();
      addImages(files);
    }
  });
  $('#chatFile').addEventListener('change', (e) => {
    addImages([...e.target.files]);
    e.target.value = '';
  });
  const pane = $('#chatPane');
  pane.addEventListener('dragover', (e) => {
    e.preventDefault();
    pane.classList.add('drop');
  });
  pane.addEventListener('dragleave', () => pane.classList.remove('drop'));
  pane.addEventListener('drop', (e) => {
    e.preventDefault();
    pane.classList.remove('drop');
    addImages([...e.dataTransfer.files]);
  });
  renderChatIntro();
  renderThumbs();
  accountSampler().then((sample) => {
    if (!sample) return;
    $('#chatKeyBtn').hidden = true;
    $('#chatWho').textContent = 'Runs on your Claude account';
  });
}

initChat();

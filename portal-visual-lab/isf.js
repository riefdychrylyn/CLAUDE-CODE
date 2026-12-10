// ISF generation (composition -> one ISF shader) and a small ISF runtime for the preview.

function fnum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(6) : '0.0';
}

function paramValue(bag, p) {
  return bag && bag[p.name] !== undefined ? bag[p.name] : p.def;
}

function isfInput(name, label, p, v) {
  if (p.type === 'float') return { NAME: name, LABEL: label, TYPE: 'float', DEFAULT: +(+v).toFixed(4), MIN: p.min, MAX: p.max };
  if (p.type === 'color') return { NAME: name, LABEL: label, TYPE: 'color', DEFAULT: [...v.map((x) => +(+x).toFixed(4)), 1.0] };
  if (p.type === 'bool') return { NAME: name, LABEL: label, TYPE: 'bool', DEFAULT: !!v };
  throw new Error('Unknown param type ' + p.type);
}

function constDecl(name, p, v) {
  if (p.type === 'float') return `const float ${name} = ${fnum(v)};`;
  if (p.type === 'color') return `const vec4 ${name} = vec4(${v.map(fnum).join(', ')}, 1.0);`;
  if (p.type === 'bool') return `const bool ${name} = ${v ? 'true' : 'false'};`;
  throw new Error('Unknown param type ' + p.type);
}

// Built-in blocks live in MODULES; blocks made with Claude live in comp.custom.
function getModule(key, c) {
  if (c === undefined && typeof comp !== 'undefined') c = comp;
  return (c && c.custom && c.custom[key]) || MODULES[key] || null;
}

function layerParamList(layer, c) {
  return [...getModule(layer.module, c).params, ...LAYER_PARAMS];
}

// bake = true: parameters not marked "expose" become constants (clean Resolume panel).
function generateISF(comp, { bake = false } = {}) {
  const inputs = [];
  const consts = [];
  const emit = (name, label, p, v, expose) => {
    if (!bake || expose) inputs.push(isfInput(name, label, p, v));
    else consts.push(constDecl(name, p, v));
  };

  AUDIO_INPUTS.forEach((p) => inputs.push(isfInput(p.name, p.label, p, p.def)));
  MASTER_PARAMS.forEach((p) => emit(p.name, p.label, p, paramValue(comp.master.values, p), !!comp.master.expose[p.name]));

  const layers = comp.layers.filter((l) => l.enabled);
  // Image slots: an ISF image input per slot that an enabled layer actually reads through $SRC.
  const imgs = comp.images || [];
  const slotOf = (l) => Math.min(4, Math.max(1, l.image | 0 || 1));
  const used = new Set();
  layers.forEach((l) => {
    const m = getModule(l.module, comp);
    if (m && m.code.includes('$SRC') && imgs[slotOf(l) - 1]) used.add(slotOf(l));
  });
  let srcFns = '';
  for (let s = 1; s <= 4; s++) {
    if (!used.has(s)) {
      srcFns += `vec4 src${s}(vec2 uv) { return vec4(0.0); }\n`;
      continue;
    }
    const im = imgs[s - 1];
    inputs.push({ NAME: `image${s}`, LABEL: `Image ${s}`, TYPE: 'image' });
    // fit the whole image inside the frame, centred, keeping its proportions
    srcFns += `vec4 src${s}(vec2 uv) {
  float sa = RENDERSIZE.x / RENDERSIZE.y;
  float ia = ${fnum(im.w / im.h)};
  vec2 p = uv - 0.5;
  p.x *= sa;
  p /= min(1.0, sa / ia);
  p.x /= ia;
  p += 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return vec4(0.0);
  return IMG_NORM_PIXEL(image${s}, p);
}
`;
  }
  let fns = srcFns;
  let main = '';
  layers.forEach((l, i) => {
    const n = i + 1;
    const pre = `L${n}_`;
    const m = getModule(l.module, comp);
    if (!m) throw new Error(`Unknown block "${l.module}"`);
    layerParamList(l, comp).forEach((p) =>
      emit(pre + p.name, `${n} ${m.name} · ${p.label}`, p, paramValue(l.values, p), !!l.expose[p.name])
    );
    fns += m.code.replace(/\$([A-Za-z_]\w*)/g, (_, t) => {
      if (t === 'fn') return `layer${n}`;
      if (t === 'SRC') return `src${slotOf(l)}`;
      if (t === 'KICK') return `(kick * ${pre}react)`;
      if (t === 'HIGH') return `(highs * ${pre}react)`;
      if (t === 'ENERGY') return `clamp(mix(0.4, energy, ${pre}react), 0.0, 1.5)`;
      if (!m.params.some((p) => p.name === t)) throw new Error(`Block "${m.name}" uses $${t} but has no parameter named ${t}`);
      return pre + t;
    }) + '\n';
    main += `  // ${n}: ${m.name} (${l.blend})
  {
    vec4 c4 = layer${n}(xform(uv, ${pre}zoom, ${pre}rotate, ${pre}spin, ${pre}offX, ${pre}offY, ${pre}kaleido, ${pre}mirror));
    vec3 c = c4.rgb;
    float a = c4.a * ${pre}opacity;
    b = ${BLENDS[l.blend] || BLENDS.normal};
  }
`;
  });

  const header = {
    DESCRIPTION: `PORTAL Visual Lab - ${comp.name || 'Untitled'}. In Arena, link Kick to the bass band, Energy to overall level and Highs to the treble band.`,
    CREDIT: 'Portal Visual Lab',
    ISFVSN: '2',
    CATEGORIES: ['Portal', 'Generator'],
    INPUTS: inputs,
  };

  const json = JSON.stringify(header, null, 2).replace(/·/g, '-').replace(/[^\x00-\x7F]/g, '');
  return `/*${json}*/

${consts.join('\n')}
${PRELUDE}
${fns}
void main() {
  vec2 uv = isf_FragNormCoord;
  vec3 b = vec3(0.0);
${main}
  b *= master;
  b += vec3(kick * kickFlash);
  b *= 1.0 - vignette * smoothstep(0.25, 0.8, length(uv - 0.5));
  gl_FragColor = vec4(clamp(b, 0.0, 1.0), 1.0);
}
`;
}

// ---------- ISF runtime (WebGL1) ----------

function parseISF(src) {
  const start = src.indexOf('/*');
  const end = src.indexOf('*/', start + 2);
  if (start < 0 || end < 0) throw new Error('No ISF JSON header found');
  const meta = JSON.parse(src.slice(start + 2, end));
  const headerText = src.slice(0, end + 2);
  const blank = headerText.replace(/[^\n]/g, '');
  const body = blank + src.slice(end + 2);
  return { meta, body };
}

const ISF_VERT = `
attribute vec2 pos;
varying vec2 isf_FragNormCoord;
void main() {
  isf_FragNormCoord = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}`;

class ISFRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, alpha: false });
    if (!gl) throw new Error('WebGL is not available in this browser');
    this.gl = gl;
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    this.prog = null;
    this.inputs = [];
    this.frame = 0;
    this.textures = {}; // input name -> { tex, key }
  }

  // Upload an image (HTMLImageElement / canvas / ImageBitmap) for an image input. key avoids re-uploading.
  setImage(name, source, key) {
    const gl = this.gl;
    const cur = this.textures[name];
    if (!source) {
      if (cur) gl.deleteTexture(cur.tex);
      delete this.textures[name];
      return;
    }
    if (cur && cur.key === key) return;
    const tex = cur ? cur.tex : gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.textures[name] = { tex, key };
  }

  // returns null on success or an error string
  load(src) {
    const gl = this.gl;
    let parsed;
    try {
      parsed = parseISF(src);
    } catch (e) {
      return 'Header: ' + e.message;
    }
    const inputs = parsed.meta.INPUTS || [];
    const decl = inputs
      .map((i) => {
        const t = { float: 'float', bool: 'bool', color: 'vec4', long: 'int', point2D: 'vec2', event: 'bool', image: 'sampler2D' }[i.TYPE];
        return t ? `uniform ${t} ${i.NAME};` : `// unsupported input ${i.NAME} (${i.TYPE})`;
      })
      .join('\n');
    const prefix = `precision highp float;
uniform float TIME;
uniform float TIMEDELTA;
uniform vec2 RENDERSIZE;
uniform int FRAMEINDEX;
varying vec2 isf_FragNormCoord;
#define IMG_NORM_PIXEL(img, c) texture2D(img, c)
${decl}
`;
    const prefixLines = prefix.split('\n').length - 1;
    const vs = this._shader(gl.VERTEX_SHADER, ISF_VERT);
    const fs = this._shader(gl.FRAGMENT_SHADER, prefix + parsed.body);
    if (typeof fs === 'string') {
      return fs.replace(/ERROR: 0:(\d+)/g, (_, l) => `line ${Math.max(1, l - prefixLines)}`);
    }
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.bindAttribLocation(p, 0, 'pos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return gl.getProgramInfoLog(p);
    if (this.prog) gl.deleteProgram(this.prog);
    this.prog = p;
    this.inputs = inputs;
    this.loc = {};
    ['TIME', 'TIMEDELTA', 'RENDERSIZE', 'FRAMEINDEX', ...inputs.map((i) => i.NAME)].forEach((n) => {
      this.loc[n] = gl.getUniformLocation(p, n);
    });
    return null;
  }

  _shader(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return gl.getShaderInfoLog(s) || 'Compile failed';
    return s;
  }

  draw(time, dt, values) {
    const gl = this.gl;
    if (!this.prog) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const L = this.loc;
    let unit = 0;
    if (L.TIME) gl.uniform1f(L.TIME, time);
    if (L.TIMEDELTA) gl.uniform1f(L.TIMEDELTA, dt);
    if (L.RENDERSIZE) gl.uniform2f(L.RENDERSIZE, w, h);
    if (L.FRAMEINDEX) gl.uniform1i(L.FRAMEINDEX, this.frame++);
    for (const i of this.inputs) {
      const loc = L[i.NAME];
      if (!loc) continue;
      const v = values[i.NAME] !== undefined ? values[i.NAME] : i.DEFAULT !== undefined ? i.DEFAULT : 0;
      if (i.TYPE === 'float') gl.uniform1f(loc, v);
      else if (i.TYPE === 'bool' || i.TYPE === 'event') gl.uniform1i(loc, v ? 1 : 0);
      else if (i.TYPE === 'long') gl.uniform1i(loc, v | 0);
      else if (i.TYPE === 'color') gl.uniform4f(loc, v[0], v[1], v[2], v[3] === undefined ? 1 : v[3]);
      else if (i.TYPE === 'point2D') gl.uniform2f(loc, v[0], v[1]);
      else if (i.TYPE === 'image') {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, this.textures[i.NAME] ? this.textures[i.NAME].tex : null);
        gl.uniform1i(loc, unit++);
      }
    }
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}

if (typeof module !== 'undefined') module.exports = { generateISF, parseISF };

// PORTAL Visual Lab — building blocks.
// Each module is a GLSL function `vec4 $fn(vec2 uv)` returning colour + coverage.
// Tokens: $name -> this layer's parameter, $KICK / $ENERGY / $HIGH -> audio inputs
// scaled by the layer's Reactivity, $fn -> the generated function name.

const C = (r, g, b) => [r, g, b];

const MODULES = {
  tunnel: {
    name: 'Tunnel Lines', blend: 'screen',
    desc: 'Red and white lines racing to a vanishing point.',
    params: [
      { name: 'speed', label: 'Speed', type: 'float', def: 0.6, min: 0, max: 3 },
      { name: 'lines', label: 'Line Count', type: 'float', def: 56, min: 6, max: 160 },
      { name: 'width', label: 'Line Width', type: 'float', def: 0.16, min: 0.02, max: 0.7 },
      { name: 'streak', label: 'Streak Length', type: 'float', def: 0.4, min: 0.05, max: 1 },
      { name: 'whiteMix', label: 'Accent Lines', type: 'float', def: 0.3, min: 0, max: 1 },
      { name: 'cx', label: 'Vanish X', type: 'float', def: 0.5, min: 0, max: 1 },
      { name: 'cy', label: 'Vanish Y', type: 'float', def: 0.5, min: 0, max: 1 },
      { name: 'colA', label: 'Line Colour', type: 'color', def: C(0.95, 0.05, 0.04) },
      { name: 'colB', label: 'Accent Colour', type: 'color', def: C(1, 1, 1) },
      { name: 'reverse', label: 'Fly Outward', type: 'bool', def: false },
    ],
    code: `
vec4 $fn(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - vec2($cx, $cy);
  p.x *= aspect;
  float r = length(p);
  float a = atan(p.y, p.x);
  float n = floor($lines);
  float seg = (a / 6.2831853 + 0.5) * n;
  float id = floor(seg);
  float f = fract(seg);
  float rnd = h11(id);
  float rnd2 = h11(id + 17.0);
  float w = $width * 0.5 * (1.0 + $KICK * 0.8);
  float line = 1.0 - smoothstep(w * 0.35, w, abs(f - 0.5));
  float dir = $reverse ? -1.0 : 1.0;
  float z = 0.35 / max(r, 0.0001);
  float s = fract(z * (0.6 + rnd * 0.8) + rnd * 13.0 - TIME * $speed * (0.5 + rnd) * dir);
  if ($reverse) { s = 1.0 - s; }
  float streak = smoothstep(1.0 - $streak, 1.0, s);
  vec3 lc = mix($colA.rgb, $colB.rgb, step(rnd2, $whiteMix));
  float b = line * streak * (0.35 + 0.9 * $ENERGY) + line * 0.05 + line * $KICK * 0.55;
  vec3 col = lc * b * smoothstep(0.0, 0.12, r);
  col += mix($colA.rgb, $colB.rgb, 0.5) * exp(-r * 9.0) * (0.15 + 0.85 * $KICK) * (0.4 + $ENERGY);
  return toA(col);
}`,
  },

  lasers: {
    name: 'Laser Fan', blend: 'screen',
    desc: 'Beams fanning out from a point, sweeping side to side.',
    params: [
      { name: 'count', label: 'Beams', type: 'float', def: 9, min: 1, max: 16 },
      { name: 'spread', label: 'Spread', type: 'float', def: 1.6, min: 0, max: 3.1 },
      { name: 'sweep', label: 'Sweep Amount', type: 'float', def: 0.35, min: 0, max: 1.5 },
      { name: 'sweepSpeed', label: 'Sweep Speed', type: 'float', def: 0.6, min: 0, max: 4 },
      { name: 'phase', label: 'Beam Offset', type: 'float', def: 0.5, min: 0, max: 3 },
      { name: 'width', label: 'Beam Width', type: 'float', def: 1, min: 0.2, max: 6 },
      { name: 'haze', label: 'Haze', type: 'float', def: 0.5, min: 0, max: 1 },
      { name: 'reach', label: 'Reach', type: 'float', def: 1.4, min: 0.2, max: 3 },
      { name: 'cx', label: 'Origin X', type: 'float', def: 0.5, min: 0, max: 1 },
      { name: 'cy', label: 'Origin Y', type: 'float', def: 0.1, min: -0.5, max: 1.5 },
      { name: 'color', label: 'Beam Colour', type: 'color', def: C(1, 0.08, 0.06) },
    ],
    code: `
vec4 $fn(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - vec2($cx, $cy);
  p.x *= aspect;
  float r = length(p);
  float a = atan(p.x, p.y);
  float n = floor($count);
  float w = $width * 0.004 * (1.0 + $KICK);
  float acc = 0.0;
  for (int i = 0; i < 16; i++) {
    if (float(i) >= n) { break; }
    float fi = n > 1.0 ? float(i) / (n - 1.0) - 0.5 : 0.0;
    float ba = fi * $spread + sin(TIME * $sweepSpeed + float(i) * $phase) * $sweep;
    float da = abs(a - ba);
    float d = sin(min(da, 1.5707)) * r;
    float beam = exp(-d * d / (w * w)) + exp(-d / (w * 10.0)) * 0.12 * $haze;
    acc += beam * step(da, 1.5707);
  }
  float fall = 1.0 - smoothstep(0.0, $reach, r) * 0.85;
  vec3 col = $color.rgb * acc * fall * (0.45 + 0.8 * $ENERGY + 0.6 * $KICK);
  col += $color.rgb * exp(-r * 20.0) * (0.3 + $KICK);
  return toA(col);
}`,
  },

  grid: {
    name: 'Grid Glitch', blend: 'screen',
    desc: 'Cold grayscale perspective wireframe that fractures.',
    params: [
      { name: 'speed', label: 'Speed', type: 'float', def: 0.35, min: 0, max: 3 },
      { name: 'density', label: 'Grid Density', type: 'float', def: 1.2, min: 0.3, max: 5 },
      { name: 'lineW', label: 'Line Width', type: 'float', def: 1, min: 0.2, max: 4 },
      { name: 'depth', label: 'Perspective', type: 'float', def: 0.6, min: 0.1, max: 2 },
      { name: 'glitch', label: 'Glitch Amount', type: 'float', def: 0.3, min: 0, max: 1 },
      { name: 'rate', label: 'Glitch Rate', type: 'float', def: 8, min: 1, max: 30 },
      { name: 'bands', label: 'Glitch Bands', type: 'float', def: 24, min: 4, max: 80 },
      { name: 'dropout', label: 'Cell Dropout', type: 'float', def: 0.15, min: 0, max: 0.9 },
      { name: 'grain', label: 'Grain', type: 'float', def: 0.08, min: 0, max: 0.5 },
      { name: 'tint', label: 'Tint', type: 'color', def: C(0.82, 0.88, 1) },
    ],
    code: `
vec4 $fn(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - 0.5;
  p.x *= aspect;
  float g = clamp($glitch + $KICK * 0.6, 0.0, 1.5);
  float tStep = floor(TIME * $rate);
  float band = floor(uv.y * $bands);
  float active = step(1.0 - g * 0.45, h21(vec2(band, tStep)));
  p.x += active * (h21(vec2(band + 3.1, tStep)) - 0.5) * 0.35 * g;
  float ay = max(abs(p.y), 0.004);
  float z = $depth / ay;
  vec2 gp = vec2(p.x * z, z + TIME * $speed * 2.0) * $density;
  vec2 gf = abs(fract(gp) - 0.5);
  float wz = clamp($lineW * 0.012 * z * $density, 0.0, 0.5);
  float grid = max(1.0 - smoothstep(0.0, wz, 0.5 - gf.x), 1.0 - smoothstep(0.0, wz, 0.5 - gf.y));
  grid *= step($dropout * (0.5 + g), h21(floor(gp) + tStep * 0.37));
  grid *= exp(-z * 0.08);
  float v = grid * (0.45 + 0.8 * $ENERGY) + exp(-ay * 22.0) * (0.25 + 0.5 * $ENERGY) + $KICK * 0.25 * grid;
  float inv = active * step(0.75, h21(vec2(floor(uv.x * 12.0), band + tStep)));
  v = mix(v, 1.0 - v, inv * g * 0.8);
  v += (h21(uv * RENDERSIZE + fract(TIME) * 91.0) - 0.5) * $grain * (1.0 + $HIGH * 2.0);
  return toA(clamp(v, 0.0, 1.0) * $tint.rgb);
}`,
  },

  image: {
    name: 'Image', blend: 'normal',
    desc: 'One of your loaded images (slot chosen per layer), with background removal, sway, breathing, sheen and glow.',
    params: [
      { name: 'keyOn', label: 'Remove Background', type: 'bool', def: false },
      { name: 'keyCol', label: 'Background Colour', type: 'color', def: C(0, 0, 0) },
      { name: 'keyTol', label: 'Removal Range', type: 'float', def: 0.08, min: 0, max: 1 },
      { name: 'keySoft', label: 'Edge Softness', type: 'float', def: 0.07, min: 0, max: 0.5 },
      { name: 'sway', label: 'Sway / Liquid Warp', type: 'float', def: 0.2, min: 0, max: 1 },
      { name: 'swaySpeed', label: 'Sway Speed', type: 'float', def: 0.15, min: 0, max: 2 },
      { name: 'breathe', label: 'Breathing', type: 'float', def: 0.3, min: 0, max: 1 },
      { name: 'kickPunch', label: 'Kick Punch (scale)', type: 'float', def: 0.3, min: 0, max: 1 },
      { name: 'sheen', label: 'Iridescent Sheen', type: 'float', def: 0, min: 0, max: 1 },
      { name: 'glow', label: 'Glow', type: 'float', def: 0.3, min: 0, max: 1.5 },
      { name: 'bright', label: 'Brightness', type: 'float', def: 1, min: 0, max: 2 },
      { name: 'sat', label: 'Saturation', type: 'float', def: 1, min: 0, max: 2 },
    ],
    code: `
vec4 $fn(vec2 uv) {
  float t = TIME * $swaySpeed;
  vec2 q = uv - 0.5;
  q /= 1.0 + $breathe * 0.035 * sin(TIME * 0.9) + $KICK * $kickPunch * 0.06;
  vec2 wv = vec2(fbm4(uv * 2.5 + vec2(t, 0.0)), fbm4(uv * 2.5 + vec2(3.7, t))) - 0.5;
  vec2 p = q + 0.5 + wv * $sway * 0.05;
  vec4 c = $SRC(p);
  float a = c.a;
  if ($keyOn) a *= smoothstep($keyTol, $keyTol + $keySoft + 0.001, distance(c.rgb, $keyCol.rgb));
  vec3 col = c.rgb;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, $sat) * $bright;
  vec3 iri = 0.5 + 0.5 * cos(6.2831853 * (l * 1.6 + p.y * 0.6 + TIME * 0.08 + vec3(0.0, 0.33, 0.67)));
  col = mix(col, col * (0.55 + 0.9 * iri) + iri * 0.08, $sheen);
  if ($glow > 0.0) {
    // soft halo: wide samples of the cut-out picture, spilling past its edges
    vec3 g = vec3(0.0);
    float ga = 0.0;
    for (int i = 0; i < 12; i++) {
      float an = float(i) * 0.5235988;
      vec2 o = vec2(cos(an), sin(an)) * (0.01 + 0.02 * mod(float(i), 2.0));
      vec4 s = $SRC(p + o);
      float sa = s.a;
      if ($keyOn) sa *= smoothstep($keyTol, $keyTol + $keySoft + 0.001, distance(s.rgb, $keyCol.rgb));
      g += s.rgb * sa;
      ga += sa;
    }
    float k = $glow * (0.5 + $ENERGY);
    vec3 halo = g / 12.0 * $bright * k;
    col = col * a + halo * (0.25 + 0.75 * (1.0 - a)) * 0.6;
    a = clamp(max(a, ga / 12.0 * k * 0.6), 0.0, 1.0);
    col /= max(a, 0.001);
  }
  return vec4(col, a);
}`,
  },
  mark: {
    name: 'Portal Mark', blend: 'screen',
    desc: 'The gold ring with a doorway inside. Door / signal / threshold only.',
    params: [
      { name: 'size', label: 'Size', type: 'float', def: 0.3, min: 0.05, max: 0.9 },
      { name: 'thick', label: 'Line Thickness', type: 'float', def: 0.012, min: 0.002, max: 0.06 },
      { name: 'glow', label: 'Glow', type: 'float', def: 0.5, min: 0, max: 1 },
      { name: 'doorLight', label: 'Light Through Door', type: 'float', def: 0.25, min: 0, max: 1 },
      { name: 'pulseRate', label: 'Auto Pulse Rate', type: 'float', def: 0.5, min: 0, max: 6 },
      { name: 'pulseDepth', label: 'Auto Pulse Depth', type: 'float', def: 0.3, min: 0, max: 1 },
      { name: 'reveal', label: 'Reveal (draw on)', type: 'float', def: 1, min: 0, max: 1 },
      { name: 'whiteOut', label: 'White Out (threshold)', type: 'float', def: 0, min: 0, max: 1 },
      { name: 'gold', label: 'Gold', type: 'color', def: C(1, 0.72, 0.26) },
    ],
    code: `
vec4 $fn(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - 0.5;
  p.x *= aspect;
  float pulse = clamp((0.5 + 0.5 * sin(TIME * $pulseRate * 6.2831853)) * $pulseDepth + $KICK, 0.0, 1.5);
  float R = $size * 0.5 * (1.0 + pulse * 0.06);
  float r = length(p);
  float ang = atan(p.x, p.y) / 6.2831853 + 0.5;
  float dRing = mix(1.0, abs(r - R) - $thick, step(ang, $reveal));
  float dw = R * 0.36;
  float doorBottom = -R * 0.62;
  float archY = R * 0.12;
  float dFill = min(sdBox(p - vec2(0.0, (doorBottom + archY) * 0.5), vec2(dw, (archY - doorBottom) * 0.5)),
                    length(p - vec2(0.0, archY)) - dw);
  float doorReveal = smoothstep(0.55, 1.0, $reveal);
  float dDoor = mix(1.0, abs(dFill) - $thick * 0.8, step(0.001, doorReveal));
  float d = min(dRing, dDoor);
  float px = 1.5 / RENDERSIZE.y;
  float stroke = 1.0 - smoothstep(0.0, px, d);
  float halo = exp(-max(d, 0.0) * mix(120.0, 14.0, $glow)) * (0.3 + $glow);
  float inner = (1.0 - smoothstep(-px, px, dFill)) * $doorLight * doorReveal;
  float shimmer = 0.85 + 0.15 * sin(ang * 18.85 - TIME * 2.0);
  vec3 col = $gold.rgb * (stroke * 1.2 + halo * (0.6 + pulse)) * shimmer * (0.6 + 0.6 * $ENERGY);
  col += mix($gold.rgb, vec3(1.0), 0.4) * inner * (0.6 + 0.6 * pulse);
  col += vec3(1.0) * stroke * pulse * 0.25;
  float flood = 1.0 - smoothstep($whiteOut * 1.6 - 0.25, $whiteOut * 1.6, r);
  col = mix(col, vec3(1.0), clamp($whiteOut * 1.2, 0.0, 1.0) * max(flood, stroke));
  col += vec3(1.0, 0.95, 0.85) * flood * $whiteOut;
  return toA(col);
}`,
  },

  sparks: {
    name: 'Spark Burst', blend: 'screen',
    desc: 'White radial spike explosion. Loops on its own or fires on the kick.',
    params: [
      { name: 'onKick', label: 'Fire On Kick', type: 'bool', def: false },
      { name: 'auto', label: 'Auto Loop', type: 'bool', def: true },
      { name: 'rate', label: 'Auto Rate', type: 'float', def: 0.6, min: 0.1, max: 4 },
      { name: 'burst', label: 'Manual Burst', type: 'float', def: 0, min: 0, max: 1 },
      { name: 'spikes', label: 'Spike Count', type: 'float', def: 90, min: 8, max: 240 },
      { name: 'len', label: 'Spike Length', type: 'float', def: 0.9, min: 0.1, max: 1.8 },
      { name: 'width', label: 'Spike Width', type: 'float', def: 0.8, min: 0.1, max: 4 },
      { name: 'core', label: 'Core Flash', type: 'float', def: 0.7, min: 0, max: 1 },
      { name: 'cx', label: 'Centre X', type: 'float', def: 0.5, min: 0, max: 1 },
      { name: 'cy', label: 'Centre Y', type: 'float', def: 0.5, min: 0, max: 1 },
      { name: 'color', label: 'Spark Colour', type: 'color', def: C(1, 1, 1) },
    ],
    code: `
vec4 $fn(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - vec2($cx, $cy);
  p.x *= aspect;
  float r = length(p);
  float a = atan(p.y, p.x);
  float prog = clamp($burst, 0.0, 1.0);
  float fade = prog;
  float seed = 0.0;
  if ($onKick) {
    prog = clamp($KICK, 0.0, 1.0);
    fade = prog;
  } else if ($auto) {
    float t = TIME * $rate;
    seed = floor(t);
    prog = 1.0 - pow(1.0 - fract(t), 3.0);
    fade = 1.0 - smoothstep(0.35, 1.0, fract(t));
  }
  float n = floor($spikes);
  float seg = (a / 6.2831853 + 0.5) * n;
  float id = floor(seg);
  float rnd = h11(id + seed * 13.0);
  float rnd2 = h11(id * 3.7 + seed * 7.0);
  float f = fract(seg) - 0.5 - (rnd2 - 0.5) * 0.5;
  float len = $len * prog * (0.25 + 0.75 * rnd);
  float along = clamp(r / max(len, 0.0001), 0.0, 1.0);
  float d = abs(f) / n * 6.2831853 * r;
  float wpx = $width * 0.004 * (1.0 - along) + 0.0005;
  float spike = (1.0 - smoothstep(0.0, wpx, d)) * step(r, len) * (0.4 + 0.6 * (1.0 - along));
  float core = exp(-r * mix(30.0, 6.0, prog)) * $core;
  return toA($color.rgb * (spike * (1.4 + $HIGH) + core) * fade);
}`,
  },

  embers: {
    name: 'Embers', blend: 'screen',
    desc: 'Warm embers and fireflies rising over an optional gradient.',
    params: [
      { name: 'density', label: 'Density', type: 'float', def: 0.45, min: 0, max: 1 },
      { name: 'rise', label: 'Rise Speed', type: 'float', def: 0.25, min: 0, max: 2 },
      { name: 'sway', label: 'Sway', type: 'float', def: 0.3, min: 0, max: 1 },
      { name: 'esize', label: 'Ember Size', type: 'float', def: 1, min: 0.3, max: 3 },
      { name: 'bg', label: 'Gradient Amount', type: 'float', def: 0, min: 0, max: 1 },
      { name: 'colA', label: 'Ember Colour A', type: 'color', def: C(1, 0.68, 0.22) },
      { name: 'colB', label: 'Ember Colour B', type: 'color', def: C(1, 0.42, 0.45) },
      { name: 'bgLow', label: 'Gradient Bottom', type: 'color', def: C(0.55, 0.18, 0.12) },
      { name: 'bgHigh', label: 'Gradient Top', type: 'color', def: C(0.08, 0.02, 0.04) },
    ],
    code: `
vec4 $fn(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec3 col = mix($bgLow.rgb, $bgHigh.rgb, smoothstep(0.0, 1.0, uv.y)) * $bg * (0.7 + 0.3 * $ENERGY + 0.2 * $KICK);
  vec3 em = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float L = float(i);
    vec2 gp = vec2(uv.x * aspect, uv.y) * (6.0 + L * 5.0);
    gp.y -= TIME * $rise * (1.5 + L * 0.8);
    gp.x += sin(TIME * 0.3 + L * 1.7 + uv.y * 3.0) * $sway * 0.6;
    vec2 id = floor(gp);
    vec2 f = fract(gp) - 0.5;
    float r1 = h21(id + L * 7.13);
    float r2 = h21(id * 1.7 + L * 3.1);
    float r3 = h21(id * 2.3 + L * 9.7);
    vec2 off = vec2(r2 - 0.5, r3 - 0.5) * 0.55;
    off.x += sin(TIME * (0.8 + r2) + r3 * 6.28) * 0.12 * $sway;
    float d = length(f - off);
    float sz = mix(0.025, 0.07, r2) * $esize * (1.0 + $KICK * 0.6);
    float glow = exp(-d * d / (sz * sz) * 3.0) + exp(-d / (sz * 3.0)) * 0.25;
    float flicker = 0.6 + 0.4 * sin(TIME * (2.0 + r3 * 5.0) + r1 * 20.0);
    em += mix($colA.rgb, $colB.rgb, r3) * glow * flicker * step(1.0 - $density, r1) * (1.0 - L * 0.18);
  }
  em *= 0.55 + 0.7 * $ENERGY + 0.6 * $KICK + 0.3 * $HIGH;
  vec4 o = toA(col + em);
  o.a = max(o.a, $bg);
  return o;
}`,
  },

  wash: {
    name: 'Colour Wash', blend: 'normal',
    desc: 'Soft slow texture for the canopy. Story Cue runs cool > red > gold/white > warm gold.',
    params: [
      { name: 'cue', label: 'Story Cue', type: 'float', def: 0, min: 0, max: 1 },
      { name: 'bright', label: 'Brightness', type: 'float', def: 0.6, min: 0, max: 1.5 },
      { name: 'tex', label: 'Texture', type: 'float', def: 0.5, min: 0, max: 1 },
      { name: 'scale', label: 'Texture Scale', type: 'float', def: 1.2, min: 0.3, max: 4 },
      { name: 'drift', label: 'Drift Speed', type: 'float', def: 0.06, min: 0, max: 0.5 },
      { name: 'pull', label: 'Pull To Centre', type: 'float', def: 0, min: 0, max: 1 },
      { name: 'flood', label: 'Flood (full wash)', type: 'float', def: 0, min: 0, max: 1 },
      { name: 'c0', label: 'Cue 1 · Cool', type: 'color', def: C(0.32, 0.42, 0.58) },
      { name: 'c1', label: 'Cue 2 · Red', type: 'color', def: C(0.78, 0.06, 0.04) },
      { name: 'c2', label: 'Cue 3 · Gold/White', type: 'color', def: C(1, 0.9, 0.72) },
      { name: 'c3', label: 'Cue 4 · Warm Gold', type: 'color', def: C(1, 0.58, 0.18) },
    ],
    code: `
vec4 $fn(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - 0.5;
  p.x *= aspect;
  float r = length(p);
  float x = clamp($cue, 0.0, 1.0) * 3.0;
  vec3 cc = mix($c0.rgb, $c1.rgb, clamp(x, 0.0, 1.0));
  cc = mix(cc, $c2.rgb, clamp(x - 1.0, 0.0, 1.0));
  cc = mix(cc, $c3.rgb, clamp(x - 2.0, 0.0, 1.0));
  vec2 q = p * $scale;
  float ph = fract(TIME * $drift * $pull * 1.5);
  vec2 flow = vec2(TIME * $drift, -TIME * $drift * 0.7);
  float n = mix(fbm4(q * exp2(ph) + flow), fbm4(q * exp2(ph - 1.0) + flow), ph);
  float n2 = fbm4(q * 0.5 + n * 1.5 + TIME * $drift * 0.5);
  float t = mix(1.0, 0.45 + 0.9 * n2, $tex);
  float centre = mix(1.0, (1.0 - smoothstep(0.0, 1.1, r)) * 1.5, $pull);
  vec3 col = cc * $bright * t * centre * (0.7 + 0.3 * $ENERGY + 0.25 * $KICK);
  col = mix(col, cc * 1.1, $flood);
  return vec4(col, 1.0);
}`,
  },

  gradient: {
    name: 'Gradient', blend: 'normal',
    desc: 'Two-colour background gradient. Can repeat and scroll.',
    params: [
      { name: 'colA', label: 'Colour A', type: 'color', def: C(0.45, 0.04, 0.08) },
      { name: 'colB', label: 'Colour B', type: 'color', def: C(0.02, 0.0, 0.02) },
      { name: 'angle', label: 'Angle', type: 'float', def: 90, min: 0, max: 360 },
      { name: 'repeat', label: 'Repeat', type: 'float', def: 1, min: 1, max: 12 },
      { name: 'scroll', label: 'Scroll Speed', type: 'float', def: 0, min: -2, max: 2 },
      { name: 'radial', label: 'Radial', type: 'bool', def: false },
    ],
    code: `
vec4 $fn(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - 0.5;
  p.x *= aspect;
  float an = radians($angle);
  float t = $radial ? length(p) * 1.4 : dot(p, vec2(cos(an), sin(an))) + 0.5;
  t = t * $repeat - TIME * $scroll;
  float k = 0.5 - 0.5 * cos(t * 3.14159265);
  vec3 col = mix($colA.rgb, $colB.rgb, k) * (0.8 + 0.25 * $ENERGY + 0.2 * $KICK);
  return vec4(col, 1.0);
}`,
  },

  rings: {
    name: 'Pulse Rings', blend: 'screen',
    desc: 'Concentric rings or polygons expanding from the centre.',
    params: [
      { name: 'sides', label: 'Sides (0 = circle)', type: 'float', def: 0, min: 0, max: 8 },
      { name: 'density', label: 'Ring Count', type: 'float', def: 6, min: 1, max: 30 },
      { name: 'speed', label: 'Speed', type: 'float', def: 0.4, min: -3, max: 3 },
      { name: 'thick', label: 'Thickness', type: 'float', def: 0.05, min: 0.005, max: 0.45 },
      { name: 'reach', label: 'Fade Distance', type: 'float', def: 1, min: 0.1, max: 2 },
      { name: 'colA', label: 'Colour A', type: 'color', def: C(1, 0.1, 0.08) },
      { name: 'colB', label: 'Colour B', type: 'color', def: C(1, 1, 1) },
      { name: 'alt', label: 'Alternate Colours', type: 'float', def: 0.3, min: 0, max: 1 },
    ],
    code: `
vec4 $fn(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - 0.5;
  p.x *= aspect;
  float d = length(p);
  float sd = floor($sides);
  if (sd >= 3.0) {
    float a = atan(p.x, p.y);
    float s = 6.2831853 / sd;
    d = cos(floor(0.5 + a / s) * s - a) * length(p);
  }
  float x = d * $density - TIME * $speed;
  float w = $thick * (1.0 + $KICK * 1.5);
  float ring = 1.0 - smoothstep(w, w + 0.02 * $density, abs(fract(x) - 0.5));
  vec3 c = mix($colA.rgb, $colB.rgb, step(0.5, mod(floor(x), 2.0)) * $alt);
  vec3 col = c * ring * (1.0 - smoothstep(0.0, $reach, d)) * (0.5 + 0.8 * $ENERGY + 0.5 * $KICK);
  return toA(col);
}`,
  },

  bars: {
    name: 'Light Bars', blend: 'screen',
    desc: 'Moving bars with flicker. Good for LED walls and strobing.',
    params: [
      { name: 'count', label: 'Bar Count', type: 'float', def: 12, min: 1, max: 64 },
      { name: 'duty', label: 'Bar Width', type: 'float', def: 0.35, min: 0.02, max: 0.98 },
      { name: 'angle', label: 'Angle', type: 'float', def: 0, min: 0, max: 180 },
      { name: 'speed', label: 'Speed', type: 'float', def: 0.3, min: -4, max: 4 },
      { name: 'flicker', label: 'Flicker', type: 'float', def: 0.3, min: 0, max: 1 },
      { name: 'flickRate', label: 'Flicker Rate', type: 'float', def: 8, min: 1, max: 30 },
      { name: 'colA', label: 'Colour A', type: 'color', def: C(1, 1, 1) },
      { name: 'colB', label: 'Colour B', type: 'color', def: C(1, 0.08, 0.06) },
    ],
    code: `
vec4 $fn(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - 0.5;
  p.x *= aspect;
  float an = radians($angle);
  float x = dot(p, vec2(cos(an), sin(an))) * $count + TIME * $speed;
  float id = floor(x);
  float f = fract(x);
  float soft = min(0.04, $duty * 0.4);
  float bar = smoothstep(0.0, soft, f) * (1.0 - smoothstep($duty - soft, $duty, f));
  float on = mix(1.0, step(0.5, h11(id * 1.37 + floor(TIME * $flickRate))), clamp($flicker + $HIGH * 0.5, 0.0, 1.0));
  vec3 col = mix($colA.rgb, $colB.rgb, mod(id, 2.0)) * bar * on * (0.4 + 0.8 * $ENERGY + 0.6 * $KICK);
  return toA(col);
}`,
  },

  crt: {
    name: 'CRT Static', blend: 'screen',
    desc: 'Stacked screens of static with scanlines and a rolling bar. Kick tears it.',
    params: [
      { name: 'sx', label: 'Screens Across', type: 'float', def: 3, min: 1, max: 8 },
      { name: 'sy', label: 'Screens Down', type: 'float', def: 2, min: 1, max: 6 },
      { name: 'bezel', label: 'Bezel', type: 'float', def: 0.06, min: 0, max: 0.25 },
      { name: 'amount', label: 'Static', type: 'float', def: 0.8, min: 0, max: 1 },
      { name: 'scan', label: 'Scanlines', type: 'float', def: 0.5, min: 0, max: 1 },
      { name: 'lineDensity', label: 'Scanline Density', type: 'float', def: 240, min: 60, max: 720 },
      { name: 'roll', label: 'Roll Bar Speed', type: 'float', def: 0.3, min: 0, max: 2 },
      { name: 'curve', label: 'Curvature', type: 'float', def: 0.15, min: 0, max: 0.5 },
      { name: 'tint', label: 'Tint', type: 'color', def: C(0.9, 0.95, 1) },
    ],
    code: `
vec4 $fn(vec2 uv) {
  vec2 grid = vec2(floor($sx), floor($sy));
  vec2 sid = floor(uv * grid);
  vec2 su = fract(uv * grid);
  float sr = h21(sid + 4.0);
  vec2 c = su * 2.0 - 1.0;
  c *= 1.0 + $curve * dot(c, c) * 0.5;
  vec2 cu = c * 0.5 + 0.5;
  float b = $bezel * 0.5;
  float mask = step(b, cu.x) * step(cu.x, 1.0 - b) * step(b, cu.y) * step(cu.y, 1.0 - b);
  float frame = floor(TIME * 30.0);
  float row = floor(cu.y * 40.0);
  float tear = (h21(vec2(row, frame + sr * 10.0)) - 0.5) * $KICK * 0.25 * step(0.6, h21(vec2(row * 0.37, frame)));
  vec2 px = floor(vec2(cu.x + tear, cu.y) * RENDERSIZE / grid * 0.5);
  float v = mix(0.5, h21(px + frame * 1.37 + sid * 17.0), clamp($amount + $HIGH * 0.3, 0.0, 1.0));
  v += smoothstep(0.85, 1.0, fract(cu.y - TIME * $roll * (0.7 + sr * 0.6))) * 0.35;
  v *= mix(1.0, 0.5 + 0.5 * sin(cu.y * $lineDensity * 3.14159), $scan);
  vec2 vg = cu - 0.5;
  v *= (1.0 - dot(vg, vg) * 1.4) * (0.55 + 0.45 * sr) * (0.5 + 0.7 * $ENERGY + 0.5 * $KICK);
  return toA(clamp(v, 0.0, 1.0) * $tint.rgb * mask);
}`,
  },

  smoke: {
    name: 'Smoke Tendrils', blend: 'screen',
    desc: 'Smoky monochrome energy drift with film grain.',
    params: [
      { name: 'scale', label: 'Scale', type: 'float', def: 2, min: 0.5, max: 6 },
      { name: 'speed', label: 'Drift Speed', type: 'float', def: 0.12, min: 0, max: 1 },
      { name: 'warp', label: 'Warp', type: 'float', def: 2.5, min: 0, max: 6 },
      { name: 'contrast', label: 'Contrast', type: 'float', def: 2.2, min: 0.5, max: 5 },
      { name: 'thin', label: 'Thinness', type: 'float', def: 0.45, min: 0, max: 0.9 },
      { name: 'grain', label: 'Grain', type: 'float', def: 0.1, min: 0, max: 0.5 },
      { name: 'tint', label: 'Tint', type: 'color', def: C(0.92, 0.92, 0.95) },
    ],
    code: `
vec4 $fn(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5) * $scale;
  float t = TIME * $speed;
  vec2 q = vec2(fbm4(p + vec2(0.0, t)), fbm4(p + vec2(5.2, 1.3 - t)));
  vec2 r = vec2(fbm4(p + $warp * q + vec2(1.7, 9.2) + t * 0.6), fbm4(p + $warp * q + vec2(8.3, 2.8) - t * 0.4));
  float f = fbm4(p + $warp * r);
  float v = pow(smoothstep($thin, 1.0, f), 1.0 / $contrast) * smoothstep($thin, $thin + 0.25, f);
  v *= 0.5 + 0.8 * $ENERGY + 0.5 * $KICK;
  v += (h21(uv * RENDERSIZE + fract(TIME * 7.0) * 113.0) - 0.5) * $grain;
  return toA(clamp(v, 0.0, 1.0) * $tint.rgb);
}`,
  },
};

// Every layer also gets these.
const LAYER_PARAMS = [
  { name: 'opacity', label: 'Opacity', type: 'float', def: 1, min: 0, max: 1, group: 'layer' },
  { name: 'react', label: 'Sound Reactivity', type: 'float', def: 1, min: 0, max: 2, group: 'layer' },
  { name: 'zoom', label: 'Zoom', type: 'float', def: 1, min: 0.1, max: 4, group: 'xform' },
  { name: 'rotate', label: 'Rotate', type: 'float', def: 0, min: -180, max: 180, group: 'xform' },
  { name: 'spin', label: 'Spin Speed', type: 'float', def: 0, min: -1, max: 1, group: 'xform' },
  { name: 'offX', label: 'Offset X', type: 'float', def: 0, min: -1, max: 1, group: 'xform' },
  { name: 'offY', label: 'Offset Y', type: 'float', def: 0, min: -1, max: 1, group: 'xform' },
  { name: 'kaleido', label: 'Kaleidoscope (0 = off)', type: 'float', def: 0, min: 0, max: 16, group: 'xform' },
  { name: 'mirror', label: 'Mirror Left/Right', type: 'bool', def: false, group: 'xform' },
];

const MASTER_PARAMS = [
  { name: 'master', label: 'Master Brightness', type: 'float', def: 1, min: 0, max: 2 },
  { name: 'kickFlash', label: 'Kick Flash', type: 'float', def: 0, min: 0, max: 1 },
  { name: 'vignette', label: 'Vignette', type: 'float', def: 0, min: 0, max: 1 },
];

// Always exposed: these are what you link to audio in Arena.
const AUDIO_INPUTS = [
  { name: 'kick', label: 'Kick (link to bass)', type: 'float', def: 0, min: 0, max: 1 },
  { name: 'energy', label: 'Energy (link to level)', type: 'float', def: 0.4, min: 0, max: 1 },
  { name: 'highs', label: 'Highs (link to treble)', type: 'float', def: 0, min: 0, max: 1 },
];

const BLENDS = {
  normal: 'mix(b, c, a)',
  add: 'b + c * a',
  screen: 'mix(b, 1.0 - (1.0 - clamp(b, 0.0, 1.0)) * (1.0 - clamp(c, 0.0, 1.0)), a)',
  multiply: 'mix(b, b * c, a)',
  lighten: 'mix(b, max(b, c), a)',
  difference: 'mix(b, abs(b - c), a)',
};

const PRELUDE = `
float h11(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
float h21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm4(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * vnoise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return v;
}
float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 toA(vec3 c) { return vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)); }
vec2 xform(vec2 uv, float zoom, float rotDeg, float spin, float ox, float oy, float kal, bool mir) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - 0.5;
  p.x *= aspect;
  if (mir) { p.x = abs(p.x); }
  float k = floor(kal);
  if (k >= 2.0) {
    float r = length(p);
    float s = 6.2831853 / k;
    float a = mod(atan(p.y, p.x), s);
    a = abs(a - s * 0.5);
    p = r * vec2(cos(a), sin(a));
  }
  float an = radians(rotDeg) + TIME * spin * 6.2831853;
  float cs = cos(an);
  float sn = sin(an);
  p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y);
  p /= max(zoom, 0.001);
  p -= vec2(ox, oy);
  p.x /= aspect;
  return p + 0.5;
}
`;

// Starting points built from the Portal stage storyflow.
const PRESETS = [
  { name: 'Blank', layers: [] },
  {
    name: 'Beat 1 · Lost in the dark',
    layers: [
      { module: 'wash', values: { cue: 0, bright: 0.22, tex: 0.7 }, expose: { cue: true } },
      { module: 'smoke', values: { opacity: 0.6, speed: 0.06, thin: 0.25, contrast: 1.4, tint: [0.7, 0.72, 0.78] } },
      { module: 'crt', values: { opacity: 0.12, sx: 4, sy: 2 } },
    ],
  },
  {
    name: 'Beat 2 · A signal cracks through',
    layers: [
      { module: 'grid', values: { opacity: 0.55, glitch: 0.45 }, expose: { glitch: true } },
      { module: 'tunnel', values: { speed: 0.8 } },
      { module: 'mark', values: { size: 0.22, pulseRate: 0.4 }, expose: { reveal: true } },
    ],
  },
  {
    name: 'Beat 3 · The Portal assembles',
    layers: [
      { module: 'grid', values: { glitch: 0.7, rate: 14, opacity: 0.7 }, expose: { glitch: true } },
      { module: 'tunnel', values: { speed: 1.6, lines: 80 } },
      { module: 'lasers', values: { count: 7, sweep: 0.5, sweepSpeed: 1.2, opacity: 0.8 } },
      { module: 'mark', values: { size: 0.36, pulseRate: 2, pulseDepth: 0.6 }, expose: { pulseRate: true } },
    ],
  },
  {
    name: 'Beat 4 · The threshold',
    master: { kickFlash: 0.35 },
    layers: [
      { module: 'wash', values: { cue: 0.66, bright: 0.5, flood: 0.4 }, expose: { flood: true } },
      { module: 'sparks', values: { len: 1.3, spikes: 140 } },
      { module: 'mark', values: { size: 0.4, glow: 0.9, whiteOut: 0.35 }, expose: { whiteOut: true } },
    ],
  },
  {
    name: 'Beat 5 · The world of happiness',
    layers: [
      { module: 'gradient', values: { colA: [0.6, 0.2, 0.18], colB: [0.12, 0.02, 0.06], angle: 90 } },
      { module: 'embers', values: { density: 0.55 } },
      { module: 'rings', values: { colA: [1, 0.55, 0.5], colB: [1, 0.85, 0.7], opacity: 0.35, speed: 0.2, thick: 0.03 } },
    ],
  },
  {
    name: 'Laser tunnel (red/black)',
    layers: [
      { module: 'tunnel', values: { speed: 1.1, whiteMix: 0.15 } },
      { module: 'lasers', values: { count: 12, spread: 2.6, cy: -0.05 }, expose: {} },
      { module: 'lasers', values: { count: 12, spread: 2.6, cy: 1.05, sweepSpeed: -0.6 } },
    ],
  },
  {
    name: 'Canopy cues',
    layers: [{ module: 'wash', values: { tex: 0.6, scale: 0.8 }, expose: { cue: true, flood: true } }],
  },
];

if (typeof module !== 'undefined') module.exports = { MODULES, LAYER_PARAMS, MASTER_PARAMS, AUDIO_INPUTS, BLENDS, PRELUDE, PRESETS };

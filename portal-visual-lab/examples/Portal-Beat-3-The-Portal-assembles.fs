/*{
  "DESCRIPTION": "PORTAL Visual Lab - Beat 3 - The Portal assembles. In Arena, link Kick to the bass band, Energy to overall level and Highs to the treble band.",
  "CREDIT": "Portal Visual Lab",
  "ISFVSN": "2",
  "CATEGORIES": [
    "Portal",
    "Generator"
  ],
  "INPUTS": [
    {
      "NAME": "kick",
      "LABEL": "Kick (link to bass)",
      "TYPE": "float",
      "DEFAULT": 0,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "energy",
      "LABEL": "Energy (link to level)",
      "TYPE": "float",
      "DEFAULT": 0.4,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "highs",
      "LABEL": "Highs (link to treble)",
      "TYPE": "float",
      "DEFAULT": 0,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "L1_glitch",
      "LABEL": "1 Grid Glitch - Glitch Amount",
      "TYPE": "float",
      "DEFAULT": 0.7,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "L4_pulseRate",
      "LABEL": "4 Portal Mark - Auto Pulse Rate",
      "TYPE": "float",
      "DEFAULT": 2,
      "MIN": 0,
      "MAX": 6
    }
  ]
}*/

const float master = 1.000000;
const float kickFlash = 0.000000;
const float vignette = 0.000000;
const float L1_speed = 0.350000;
const float L1_density = 1.200000;
const float L1_lineW = 1.000000;
const float L1_depth = 0.600000;
const float L1_rate = 14.000000;
const float L1_bands = 24.000000;
const float L1_dropout = 0.150000;
const float L1_grain = 0.080000;
const vec4 L1_tint = vec4(0.820000, 0.880000, 1.000000, 1.0);
const float L1_opacity = 0.700000;
const float L1_react = 1.000000;
const float L1_zoom = 1.000000;
const float L1_rotate = 0.000000;
const float L1_spin = 0.000000;
const float L1_offX = 0.000000;
const float L1_offY = 0.000000;
const float L1_kaleido = 0.000000;
const bool L1_mirror = false;
const float L2_speed = 1.600000;
const float L2_lines = 80.000000;
const float L2_width = 0.160000;
const float L2_streak = 0.400000;
const float L2_whiteMix = 0.300000;
const float L2_cx = 0.500000;
const float L2_cy = 0.500000;
const vec4 L2_colA = vec4(0.950000, 0.050000, 0.040000, 1.0);
const vec4 L2_colB = vec4(1.000000, 1.000000, 1.000000, 1.0);
const bool L2_reverse = false;
const float L2_opacity = 1.000000;
const float L2_react = 1.000000;
const float L2_zoom = 1.000000;
const float L2_rotate = 0.000000;
const float L2_spin = 0.000000;
const float L2_offX = 0.000000;
const float L2_offY = 0.000000;
const float L2_kaleido = 0.000000;
const bool L2_mirror = false;
const float L3_count = 7.000000;
const float L3_spread = 1.600000;
const float L3_sweep = 0.500000;
const float L3_sweepSpeed = 1.200000;
const float L3_phase = 0.500000;
const float L3_width = 1.000000;
const float L3_haze = 0.500000;
const float L3_reach = 1.400000;
const float L3_cx = 0.500000;
const float L3_cy = 0.100000;
const vec4 L3_color = vec4(1.000000, 0.080000, 0.060000, 1.0);
const float L3_opacity = 0.800000;
const float L3_react = 1.000000;
const float L3_zoom = 1.000000;
const float L3_rotate = 0.000000;
const float L3_spin = 0.000000;
const float L3_offX = 0.000000;
const float L3_offY = 0.000000;
const float L3_kaleido = 0.000000;
const bool L3_mirror = false;
const float L4_size = 0.360000;
const float L4_thick = 0.012000;
const float L4_glow = 0.500000;
const float L4_doorLight = 0.250000;
const float L4_pulseDepth = 0.600000;
const float L4_reveal = 1.000000;
const float L4_whiteOut = 0.000000;
const vec4 L4_gold = vec4(1.000000, 0.720000, 0.260000, 1.0);
const float L4_opacity = 1.000000;
const float L4_react = 1.000000;
const float L4_zoom = 1.000000;
const float L4_rotate = 0.000000;
const float L4_spin = 0.000000;
const float L4_offX = 0.000000;
const float L4_offY = 0.000000;
const float L4_kaleido = 0.000000;
const bool L4_mirror = false;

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


vec4 layer1(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - 0.5;
  p.x *= aspect;
  float g = clamp(L1_glitch + (kick * L1_react) * 0.6, 0.0, 1.5);
  float tStep = floor(TIME * L1_rate);
  float band = floor(uv.y * L1_bands);
  float active = step(1.0 - g * 0.45, h21(vec2(band, tStep)));
  p.x += active * (h21(vec2(band + 3.1, tStep)) - 0.5) * 0.35 * g;
  float ay = max(abs(p.y), 0.004);
  float z = L1_depth / ay;
  vec2 gp = vec2(p.x * z, z + TIME * L1_speed * 2.0) * L1_density;
  vec2 gf = abs(fract(gp) - 0.5);
  float wz = clamp(L1_lineW * 0.012 * z * L1_density, 0.0, 0.5);
  float grid = max(1.0 - smoothstep(0.0, wz, 0.5 - gf.x), 1.0 - smoothstep(0.0, wz, 0.5 - gf.y));
  grid *= step(L1_dropout * (0.5 + g), h21(floor(gp) + tStep * 0.37));
  grid *= exp(-z * 0.08);
  float v = grid * (0.45 + 0.8 * clamp(mix(0.4, energy, L1_react), 0.0, 1.5)) + exp(-ay * 22.0) * (0.25 + 0.5 * clamp(mix(0.4, energy, L1_react), 0.0, 1.5)) + (kick * L1_react) * 0.25 * grid;
  float inv = active * step(0.75, h21(vec2(floor(uv.x * 12.0), band + tStep)));
  v = mix(v, 1.0 - v, inv * g * 0.8);
  v += (h21(uv * RENDERSIZE + fract(TIME) * 91.0) - 0.5) * L1_grain * (1.0 + (highs * L1_react) * 2.0);
  return toA(clamp(v, 0.0, 1.0) * L1_tint.rgb);
}

vec4 layer2(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - vec2(L2_cx, L2_cy);
  p.x *= aspect;
  float r = length(p);
  float a = atan(p.y, p.x);
  float n = floor(L2_lines);
  float seg = (a / 6.2831853 + 0.5) * n;
  float id = floor(seg);
  float f = fract(seg);
  float rnd = h11(id);
  float rnd2 = h11(id + 17.0);
  float w = L2_width * 0.5 * (1.0 + (kick * L2_react) * 0.8);
  float line = 1.0 - smoothstep(w * 0.35, w, abs(f - 0.5));
  float dir = L2_reverse ? -1.0 : 1.0;
  float z = 0.35 / max(r, 0.0001);
  float s = fract(z * (0.6 + rnd * 0.8) + rnd * 13.0 - TIME * L2_speed * (0.5 + rnd) * dir);
  if (L2_reverse) { s = 1.0 - s; }
  float streak = smoothstep(1.0 - L2_streak, 1.0, s);
  vec3 lc = mix(L2_colA.rgb, L2_colB.rgb, step(rnd2, L2_whiteMix));
  float b = line * streak * (0.35 + 0.9 * clamp(mix(0.4, energy, L2_react), 0.0, 1.5)) + line * 0.05 + line * (kick * L2_react) * 0.55;
  vec3 col = lc * b * smoothstep(0.0, 0.12, r);
  col += mix(L2_colA.rgb, L2_colB.rgb, 0.5) * exp(-r * 9.0) * (0.15 + 0.85 * (kick * L2_react)) * (0.4 + clamp(mix(0.4, energy, L2_react), 0.0, 1.5));
  return toA(col);
}

vec4 layer3(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - vec2(L3_cx, L3_cy);
  p.x *= aspect;
  float r = length(p);
  float a = atan(p.x, p.y);
  float n = floor(L3_count);
  float w = L3_width * 0.004 * (1.0 + (kick * L3_react));
  float acc = 0.0;
  for (int i = 0; i < 16; i++) {
    if (float(i) >= n) { break; }
    float fi = n > 1.0 ? float(i) / (n - 1.0) - 0.5 : 0.0;
    float ba = fi * L3_spread + sin(TIME * L3_sweepSpeed + float(i) * L3_phase) * L3_sweep;
    float da = abs(a - ba);
    float d = sin(min(da, 1.5707)) * r;
    float beam = exp(-d * d / (w * w)) + exp(-d / (w * 10.0)) * 0.12 * L3_haze;
    acc += beam * step(da, 1.5707);
  }
  float fall = 1.0 - smoothstep(0.0, L3_reach, r) * 0.85;
  vec3 col = L3_color.rgb * acc * fall * (0.45 + 0.8 * clamp(mix(0.4, energy, L3_react), 0.0, 1.5) + 0.6 * (kick * L3_react));
  col += L3_color.rgb * exp(-r * 20.0) * (0.3 + (kick * L3_react));
  return toA(col);
}

vec4 layer4(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - 0.5;
  p.x *= aspect;
  float pulse = clamp((0.5 + 0.5 * sin(TIME * L4_pulseRate * 6.2831853)) * L4_pulseDepth + (kick * L4_react), 0.0, 1.5);
  float R = L4_size * 0.5 * (1.0 + pulse * 0.06);
  float r = length(p);
  float ang = atan(p.x, p.y) / 6.2831853 + 0.5;
  float dRing = mix(1.0, abs(r - R) - L4_thick, step(ang, L4_reveal));
  float dw = R * 0.36;
  float doorBottom = -R * 0.62;
  float archY = R * 0.12;
  float dFill = min(sdBox(p - vec2(0.0, (doorBottom + archY) * 0.5), vec2(dw, (archY - doorBottom) * 0.5)),
                    length(p - vec2(0.0, archY)) - dw);
  float doorReveal = smoothstep(0.55, 1.0, L4_reveal);
  float dDoor = mix(1.0, abs(dFill) - L4_thick * 0.8, step(0.001, doorReveal));
  float d = min(dRing, dDoor);
  float px = 1.5 / RENDERSIZE.y;
  float stroke = 1.0 - smoothstep(0.0, px, d);
  float halo = exp(-max(d, 0.0) * mix(120.0, 14.0, L4_glow)) * (0.3 + L4_glow);
  float inner = (1.0 - smoothstep(-px, px, dFill)) * L4_doorLight * doorReveal;
  float shimmer = 0.85 + 0.15 * sin(ang * 18.85 - TIME * 2.0);
  vec3 col = L4_gold.rgb * (stroke * 1.2 + halo * (0.6 + pulse)) * shimmer * (0.6 + 0.6 * clamp(mix(0.4, energy, L4_react), 0.0, 1.5));
  col += mix(L4_gold.rgb, vec3(1.0), 0.4) * inner * (0.6 + 0.6 * pulse);
  col += vec3(1.0) * stroke * pulse * 0.25;
  float flood = 1.0 - smoothstep(L4_whiteOut * 1.6 - 0.25, L4_whiteOut * 1.6, r);
  col = mix(col, vec3(1.0), clamp(L4_whiteOut * 1.2, 0.0, 1.0) * max(flood, stroke));
  col += vec3(1.0, 0.95, 0.85) * flood * L4_whiteOut;
  return toA(col);
}

void main() {
  vec2 uv = isf_FragNormCoord;
  vec3 b = vec3(0.0);
  // 1: Grid Glitch (screen)
  {
    vec4 c4 = layer1(xform(uv, L1_zoom, L1_rotate, L1_spin, L1_offX, L1_offY, L1_kaleido, L1_mirror));
    vec3 c = c4.rgb;
    float a = c4.a * L1_opacity;
    b = mix(b, 1.0 - (1.0 - clamp(b, 0.0, 1.0)) * (1.0 - clamp(c, 0.0, 1.0)), a);
  }
  // 2: Tunnel Lines (screen)
  {
    vec4 c4 = layer2(xform(uv, L2_zoom, L2_rotate, L2_spin, L2_offX, L2_offY, L2_kaleido, L2_mirror));
    vec3 c = c4.rgb;
    float a = c4.a * L2_opacity;
    b = mix(b, 1.0 - (1.0 - clamp(b, 0.0, 1.0)) * (1.0 - clamp(c, 0.0, 1.0)), a);
  }
  // 3: Laser Fan (screen)
  {
    vec4 c4 = layer3(xform(uv, L3_zoom, L3_rotate, L3_spin, L3_offX, L3_offY, L3_kaleido, L3_mirror));
    vec3 c = c4.rgb;
    float a = c4.a * L3_opacity;
    b = mix(b, 1.0 - (1.0 - clamp(b, 0.0, 1.0)) * (1.0 - clamp(c, 0.0, 1.0)), a);
  }
  // 4: Portal Mark (screen)
  {
    vec4 c4 = layer4(xform(uv, L4_zoom, L4_rotate, L4_spin, L4_offX, L4_offY, L4_kaleido, L4_mirror));
    vec3 c = c4.rgb;
    float a = c4.a * L4_opacity;
    b = mix(b, 1.0 - (1.0 - clamp(b, 0.0, 1.0)) * (1.0 - clamp(c, 0.0, 1.0)), a);
  }

  b *= master;
  b += vec3(kick * kickFlash);
  b *= 1.0 - vignette * smoothstep(0.25, 0.8, length(uv - 0.5));
  gl_FragColor = vec4(clamp(b, 0.0, 1.0), 1.0);
}

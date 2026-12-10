/*{
  "DESCRIPTION": "PORTAL Visual Lab - Laser tunnel (red/black). In Arena, link Kick to the bass band, Energy to overall level and Highs to the treble band.",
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
    }
  ]
}*/

const float master = 1.000000;
const float kickFlash = 0.000000;
const float vignette = 0.000000;
const float L1_speed = 1.100000;
const float L1_lines = 56.000000;
const float L1_width = 0.160000;
const float L1_streak = 0.400000;
const float L1_whiteMix = 0.150000;
const float L1_cx = 0.500000;
const float L1_cy = 0.500000;
const vec4 L1_colA = vec4(0.950000, 0.050000, 0.040000, 1.0);
const vec4 L1_colB = vec4(1.000000, 1.000000, 1.000000, 1.0);
const bool L1_reverse = false;
const float L1_opacity = 1.000000;
const float L1_react = 1.000000;
const float L1_zoom = 1.000000;
const float L1_rotate = 0.000000;
const float L1_spin = 0.000000;
const float L1_offX = 0.000000;
const float L1_offY = 0.000000;
const float L1_kaleido = 0.000000;
const bool L1_mirror = false;
const float L2_count = 12.000000;
const float L2_spread = 2.600000;
const float L2_sweep = 0.350000;
const float L2_sweepSpeed = 0.600000;
const float L2_phase = 0.500000;
const float L2_width = 1.000000;
const float L2_haze = 0.500000;
const float L2_reach = 1.400000;
const float L2_cx = 0.500000;
const float L2_cy = -0.050000;
const vec4 L2_color = vec4(1.000000, 0.080000, 0.060000, 1.0);
const float L2_opacity = 1.000000;
const float L2_react = 1.000000;
const float L2_zoom = 1.000000;
const float L2_rotate = 0.000000;
const float L2_spin = 0.000000;
const float L2_offX = 0.000000;
const float L2_offY = 0.000000;
const float L2_kaleido = 0.000000;
const bool L2_mirror = false;
const float L3_count = 12.000000;
const float L3_spread = 2.600000;
const float L3_sweep = 0.350000;
const float L3_sweepSpeed = -0.600000;
const float L3_phase = 0.500000;
const float L3_width = 1.000000;
const float L3_haze = 0.500000;
const float L3_reach = 1.400000;
const float L3_cx = 0.500000;
const float L3_cy = 1.050000;
const vec4 L3_color = vec4(1.000000, 0.080000, 0.060000, 1.0);
const float L3_opacity = 1.000000;
const float L3_react = 1.000000;
const float L3_zoom = 1.000000;
const float L3_rotate = 0.000000;
const float L3_spin = 0.000000;
const float L3_offX = 0.000000;
const float L3_offY = 0.000000;
const float L3_kaleido = 0.000000;
const bool L3_mirror = false;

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
  vec2 p = uv - vec2(L1_cx, L1_cy);
  p.x *= aspect;
  float r = length(p);
  float a = atan(p.y, p.x);
  float n = floor(L1_lines);
  float seg = (a / 6.2831853 + 0.5) * n;
  float id = floor(seg);
  float f = fract(seg);
  float rnd = h11(id);
  float rnd2 = h11(id + 17.0);
  float w = L1_width * 0.5 * (1.0 + (kick * L1_react) * 0.8);
  float line = 1.0 - smoothstep(w * 0.35, w, abs(f - 0.5));
  float dir = L1_reverse ? -1.0 : 1.0;
  float z = 0.35 / max(r, 0.0001);
  float s = fract(z * (0.6 + rnd * 0.8) + rnd * 13.0 - TIME * L1_speed * (0.5 + rnd) * dir);
  if (L1_reverse) { s = 1.0 - s; }
  float streak = smoothstep(1.0 - L1_streak, 1.0, s);
  vec3 lc = mix(L1_colA.rgb, L1_colB.rgb, step(rnd2, L1_whiteMix));
  float b = line * streak * (0.35 + 0.9 * clamp(mix(0.4, energy, L1_react), 0.0, 1.5)) + line * 0.05 + line * (kick * L1_react) * 0.55;
  vec3 col = lc * b * smoothstep(0.0, 0.12, r);
  col += mix(L1_colA.rgb, L1_colB.rgb, 0.5) * exp(-r * 9.0) * (0.15 + 0.85 * (kick * L1_react)) * (0.4 + clamp(mix(0.4, energy, L1_react), 0.0, 1.5));
  return toA(col);
}

vec4 layer2(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - vec2(L2_cx, L2_cy);
  p.x *= aspect;
  float r = length(p);
  float a = atan(p.x, p.y);
  float n = floor(L2_count);
  float w = L2_width * 0.004 * (1.0 + (kick * L2_react));
  float acc = 0.0;
  for (int i = 0; i < 16; i++) {
    if (float(i) >= n) { break; }
    float fi = n > 1.0 ? float(i) / (n - 1.0) - 0.5 : 0.0;
    float ba = fi * L2_spread + sin(TIME * L2_sweepSpeed + float(i) * L2_phase) * L2_sweep;
    float da = abs(a - ba);
    float d = sin(min(da, 1.5707)) * r;
    float beam = exp(-d * d / (w * w)) + exp(-d / (w * 10.0)) * 0.12 * L2_haze;
    acc += beam * step(da, 1.5707);
  }
  float fall = 1.0 - smoothstep(0.0, L2_reach, r) * 0.85;
  vec3 col = L2_color.rgb * acc * fall * (0.45 + 0.8 * clamp(mix(0.4, energy, L2_react), 0.0, 1.5) + 0.6 * (kick * L2_react));
  col += L2_color.rgb * exp(-r * 20.0) * (0.3 + (kick * L2_react));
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

void main() {
  vec2 uv = isf_FragNormCoord;
  vec3 b = vec3(0.0);
  // 1: Tunnel Lines (screen)
  {
    vec4 c4 = layer1(xform(uv, L1_zoom, L1_rotate, L1_spin, L1_offX, L1_offY, L1_kaleido, L1_mirror));
    vec3 c = c4.rgb;
    float a = c4.a * L1_opacity;
    b = mix(b, 1.0 - (1.0 - clamp(b, 0.0, 1.0)) * (1.0 - clamp(c, 0.0, 1.0)), a);
  }
  // 2: Laser Fan (screen)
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

  b *= master;
  b += vec3(kick * kickFlash);
  b *= 1.0 - vignette * smoothstep(0.25, 0.8, length(uv - 0.5));
  gl_FragColor = vec4(clamp(b, 0.0, 1.0), 1.0);
}

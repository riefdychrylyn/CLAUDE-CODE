/*{
  "DESCRIPTION": "PORTAL Visual Lab - Beat 5 - The world of happiness. In Arena, link Kick to the bass band, Energy to overall level and Highs to the treble band.",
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
const vec4 L1_colA = vec4(0.600000, 0.200000, 0.180000, 1.0);
const vec4 L1_colB = vec4(0.120000, 0.020000, 0.060000, 1.0);
const float L1_angle = 90.000000;
const float L1_repeat = 1.000000;
const float L1_scroll = 0.000000;
const bool L1_radial = false;
const float L1_opacity = 1.000000;
const float L1_react = 1.000000;
const float L1_zoom = 1.000000;
const float L1_rotate = 0.000000;
const float L1_spin = 0.000000;
const float L1_offX = 0.000000;
const float L1_offY = 0.000000;
const float L1_kaleido = 0.000000;
const bool L1_mirror = false;
const float L2_density = 0.550000;
const float L2_rise = 0.250000;
const float L2_sway = 0.300000;
const float L2_esize = 1.000000;
const float L2_bg = 0.000000;
const vec4 L2_colA = vec4(1.000000, 0.680000, 0.220000, 1.0);
const vec4 L2_colB = vec4(1.000000, 0.420000, 0.450000, 1.0);
const vec4 L2_bgLow = vec4(0.550000, 0.180000, 0.120000, 1.0);
const vec4 L2_bgHigh = vec4(0.080000, 0.020000, 0.040000, 1.0);
const float L2_opacity = 1.000000;
const float L2_react = 1.000000;
const float L2_zoom = 1.000000;
const float L2_rotate = 0.000000;
const float L2_spin = 0.000000;
const float L2_offX = 0.000000;
const float L2_offY = 0.000000;
const float L2_kaleido = 0.000000;
const bool L2_mirror = false;
const float L3_sides = 0.000000;
const float L3_density = 6.000000;
const float L3_speed = 0.200000;
const float L3_thick = 0.030000;
const float L3_reach = 1.000000;
const vec4 L3_colA = vec4(1.000000, 0.550000, 0.500000, 1.0);
const vec4 L3_colB = vec4(1.000000, 0.850000, 0.700000, 1.0);
const float L3_alt = 0.300000;
const float L3_opacity = 0.350000;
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
  vec2 p = uv - 0.5;
  p.x *= aspect;
  float an = radians(L1_angle);
  float t = L1_radial ? length(p) * 1.4 : dot(p, vec2(cos(an), sin(an))) + 0.5;
  t = t * L1_repeat - TIME * L1_scroll;
  float k = 0.5 - 0.5 * cos(t * 3.14159265);
  vec3 col = mix(L1_colA.rgb, L1_colB.rgb, k) * (0.8 + 0.25 * clamp(mix(0.4, energy, L1_react), 0.0, 1.5) + 0.2 * (kick * L1_react));
  return vec4(col, 1.0);
}

vec4 layer2(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec3 col = mix(L2_bgLow.rgb, L2_bgHigh.rgb, smoothstep(0.0, 1.0, uv.y)) * L2_bg * (0.7 + 0.3 * clamp(mix(0.4, energy, L2_react), 0.0, 1.5) + 0.2 * (kick * L2_react));
  vec3 em = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float L = float(i);
    vec2 gp = vec2(uv.x * aspect, uv.y) * (6.0 + L * 5.0);
    gp.y -= TIME * L2_rise * (1.5 + L * 0.8);
    gp.x += sin(TIME * 0.3 + L * 1.7 + uv.y * 3.0) * L2_sway * 0.6;
    vec2 id = floor(gp);
    vec2 f = fract(gp) - 0.5;
    float r1 = h21(id + L * 7.13);
    float r2 = h21(id * 1.7 + L * 3.1);
    float r3 = h21(id * 2.3 + L * 9.7);
    vec2 off = vec2(r2 - 0.5, r3 - 0.5) * 0.55;
    off.x += sin(TIME * (0.8 + r2) + r3 * 6.28) * 0.12 * L2_sway;
    float d = length(f - off);
    float sz = mix(0.025, 0.07, r2) * L2_esize * (1.0 + (kick * L2_react) * 0.6);
    float glow = exp(-d * d / (sz * sz) * 3.0) + exp(-d / (sz * 3.0)) * 0.25;
    float flicker = 0.6 + 0.4 * sin(TIME * (2.0 + r3 * 5.0) + r1 * 20.0);
    em += mix(L2_colA.rgb, L2_colB.rgb, r3) * glow * flicker * step(1.0 - L2_density, r1) * (1.0 - L * 0.18);
  }
  em *= 0.55 + 0.7 * clamp(mix(0.4, energy, L2_react), 0.0, 1.5) + 0.6 * (kick * L2_react) + 0.3 * (highs * L2_react);
  vec4 o = toA(col + em);
  o.a = max(o.a, L2_bg);
  return o;
}

vec4 layer3(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - 0.5;
  p.x *= aspect;
  float d = length(p);
  float sd = floor(L3_sides);
  if (sd >= 3.0) {
    float a = atan(p.x, p.y);
    float s = 6.2831853 / sd;
    d = cos(floor(0.5 + a / s) * s - a) * length(p);
  }
  float x = d * L3_density - TIME * L3_speed;
  float w = L3_thick * (1.0 + (kick * L3_react) * 1.5);
  float ring = 1.0 - smoothstep(w, w + 0.02 * L3_density, abs(fract(x) - 0.5));
  vec3 c = mix(L3_colA.rgb, L3_colB.rgb, step(0.5, mod(floor(x), 2.0)) * L3_alt);
  vec3 col = c * ring * (1.0 - smoothstep(0.0, L3_reach, d)) * (0.5 + 0.8 * clamp(mix(0.4, energy, L3_react), 0.0, 1.5) + 0.5 * (kick * L3_react));
  return toA(col);
}

void main() {
  vec2 uv = isf_FragNormCoord;
  vec3 b = vec3(0.0);
  // 1: Gradient (normal)
  {
    vec4 c4 = layer1(xform(uv, L1_zoom, L1_rotate, L1_spin, L1_offX, L1_offY, L1_kaleido, L1_mirror));
    vec3 c = c4.rgb;
    float a = c4.a * L1_opacity;
    b = mix(b, c, a);
  }
  // 2: Embers (screen)
  {
    vec4 c4 = layer2(xform(uv, L2_zoom, L2_rotate, L2_spin, L2_offX, L2_offY, L2_kaleido, L2_mirror));
    vec3 c = c4.rgb;
    float a = c4.a * L2_opacity;
    b = mix(b, 1.0 - (1.0 - clamp(b, 0.0, 1.0)) * (1.0 - clamp(c, 0.0, 1.0)), a);
  }
  // 3: Pulse Rings (screen)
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

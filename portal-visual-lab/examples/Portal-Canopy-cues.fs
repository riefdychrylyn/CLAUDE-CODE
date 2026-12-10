/*{
  "DESCRIPTION": "PORTAL Visual Lab - Canopy cues. In Arena, link Kick to the bass band, Energy to overall level and Highs to the treble band.",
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
      "NAME": "L1_cue",
      "LABEL": "1 Colour Wash - Story Cue",
      "TYPE": "float",
      "DEFAULT": 0,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "L1_flood",
      "LABEL": "1 Colour Wash - Flood (full wash)",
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
const float L1_bright = 0.600000;
const float L1_tex = 0.600000;
const float L1_scale = 0.800000;
const float L1_drift = 0.060000;
const float L1_pull = 0.000000;
const vec4 L1_c0 = vec4(0.320000, 0.420000, 0.580000, 1.0);
const vec4 L1_c1 = vec4(0.780000, 0.060000, 0.040000, 1.0);
const vec4 L1_c2 = vec4(1.000000, 0.900000, 0.720000, 1.0);
const vec4 L1_c3 = vec4(1.000000, 0.580000, 0.180000, 1.0);
const float L1_opacity = 1.000000;
const float L1_react = 1.000000;
const float L1_zoom = 1.000000;
const float L1_rotate = 0.000000;
const float L1_spin = 0.000000;
const float L1_offX = 0.000000;
const float L1_offY = 0.000000;
const float L1_kaleido = 0.000000;
const bool L1_mirror = false;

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
  float r = length(p);
  float x = clamp(L1_cue, 0.0, 1.0) * 3.0;
  vec3 cc = mix(L1_c0.rgb, L1_c1.rgb, clamp(x, 0.0, 1.0));
  cc = mix(cc, L1_c2.rgb, clamp(x - 1.0, 0.0, 1.0));
  cc = mix(cc, L1_c3.rgb, clamp(x - 2.0, 0.0, 1.0));
  vec2 q = p * L1_scale;
  float ph = fract(TIME * L1_drift * L1_pull * 1.5);
  vec2 flow = vec2(TIME * L1_drift, -TIME * L1_drift * 0.7);
  float n = mix(fbm4(q * exp2(ph) + flow), fbm4(q * exp2(ph - 1.0) + flow), ph);
  float n2 = fbm4(q * 0.5 + n * 1.5 + TIME * L1_drift * 0.5);
  float t = mix(1.0, 0.45 + 0.9 * n2, L1_tex);
  float centre = mix(1.0, (1.0 - smoothstep(0.0, 1.1, r)) * 1.5, L1_pull);
  vec3 col = cc * L1_bright * t * centre * (0.7 + 0.3 * clamp(mix(0.4, energy, L1_react), 0.0, 1.5) + 0.25 * (kick * L1_react));
  col = mix(col, cc * 1.1, L1_flood);
  return vec4(col, 1.0);
}

void main() {
  vec2 uv = isf_FragNormCoord;
  vec3 b = vec3(0.0);
  // 1: Colour Wash (normal)
  {
    vec4 c4 = layer1(xform(uv, L1_zoom, L1_rotate, L1_spin, L1_offX, L1_offY, L1_kaleido, L1_mirror));
    vec3 c = c4.rgb;
    float a = c4.a * L1_opacity;
    b = mix(b, c, a);
  }

  b *= master;
  b += vec3(kick * kickFlash);
  b *= 1.0 - vignette * smoothstep(0.25, 0.8, length(uv - 0.5));
  gl_FragColor = vec4(clamp(b, 0.0, 1.0), 1.0);
}

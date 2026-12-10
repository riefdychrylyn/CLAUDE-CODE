/*{
  "DESCRIPTION": "PORTAL Visual Lab - Beat 1 - Lost in the dark. In Arena, link Kick to the bass band, Energy to overall level and Highs to the treble band.",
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
    }
  ]
}*/

const float master = 1.000000;
const float kickFlash = 0.000000;
const float vignette = 0.000000;
const float L1_bright = 0.220000;
const float L1_tex = 0.700000;
const float L1_scale = 1.200000;
const float L1_drift = 0.060000;
const float L1_pull = 0.000000;
const float L1_flood = 0.000000;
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
const float L2_scale = 2.000000;
const float L2_speed = 0.060000;
const float L2_warp = 2.500000;
const float L2_contrast = 1.400000;
const float L2_thin = 0.250000;
const float L2_grain = 0.100000;
const vec4 L2_tint = vec4(0.700000, 0.720000, 0.780000, 1.0);
const float L2_opacity = 0.600000;
const float L2_react = 1.000000;
const float L2_zoom = 1.000000;
const float L2_rotate = 0.000000;
const float L2_spin = 0.000000;
const float L2_offX = 0.000000;
const float L2_offY = 0.000000;
const float L2_kaleido = 0.000000;
const bool L2_mirror = false;
const float L3_sx = 4.000000;
const float L3_sy = 2.000000;
const float L3_bezel = 0.060000;
const float L3_amount = 0.800000;
const float L3_scan = 0.500000;
const float L3_lineDensity = 240.000000;
const float L3_roll = 0.300000;
const float L3_curve = 0.150000;
const vec4 L3_tint = vec4(0.900000, 0.950000, 1.000000, 1.0);
const float L3_opacity = 0.120000;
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

vec4 layer2(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5) * L2_scale;
  float t = TIME * L2_speed;
  vec2 q = vec2(fbm4(p + vec2(0.0, t)), fbm4(p + vec2(5.2, 1.3 - t)));
  vec2 r = vec2(fbm4(p + L2_warp * q + vec2(1.7, 9.2) + t * 0.6), fbm4(p + L2_warp * q + vec2(8.3, 2.8) - t * 0.4));
  float f = fbm4(p + L2_warp * r);
  float v = pow(smoothstep(L2_thin, 1.0, f), 1.0 / L2_contrast) * smoothstep(L2_thin, L2_thin + 0.25, f);
  v *= 0.5 + 0.8 * clamp(mix(0.4, energy, L2_react), 0.0, 1.5) + 0.5 * (kick * L2_react);
  v += (h21(uv * RENDERSIZE + fract(TIME * 7.0) * 113.0) - 0.5) * L2_grain;
  return toA(clamp(v, 0.0, 1.0) * L2_tint.rgb);
}

vec4 layer3(vec2 uv) {
  vec2 grid = vec2(floor(L3_sx), floor(L3_sy));
  vec2 sid = floor(uv * grid);
  vec2 su = fract(uv * grid);
  float sr = h21(sid + 4.0);
  vec2 c = su * 2.0 - 1.0;
  c *= 1.0 + L3_curve * dot(c, c) * 0.5;
  vec2 cu = c * 0.5 + 0.5;
  float b = L3_bezel * 0.5;
  float mask = step(b, cu.x) * step(cu.x, 1.0 - b) * step(b, cu.y) * step(cu.y, 1.0 - b);
  float frame = floor(TIME * 30.0);
  float row = floor(cu.y * 40.0);
  float tear = (h21(vec2(row, frame + sr * 10.0)) - 0.5) * (kick * L3_react) * 0.25 * step(0.6, h21(vec2(row * 0.37, frame)));
  vec2 px = floor(vec2(cu.x + tear, cu.y) * RENDERSIZE / grid * 0.5);
  float v = mix(0.5, h21(px + frame * 1.37 + sid * 17.0), clamp(L3_amount + (highs * L3_react) * 0.3, 0.0, 1.0));
  v += smoothstep(0.85, 1.0, fract(cu.y - TIME * L3_roll * (0.7 + sr * 0.6))) * 0.35;
  v *= mix(1.0, 0.5 + 0.5 * sin(cu.y * L3_lineDensity * 3.14159), L3_scan);
  vec2 vg = cu - 0.5;
  v *= (1.0 - dot(vg, vg) * 1.4) * (0.55 + 0.45 * sr) * (0.5 + 0.7 * clamp(mix(0.4, energy, L3_react), 0.0, 1.5) + 0.5 * (kick * L3_react));
  return toA(clamp(v, 0.0, 1.0) * L3_tint.rgb * mask);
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
  // 2: Smoke Tendrils (screen)
  {
    vec4 c4 = layer2(xform(uv, L2_zoom, L2_rotate, L2_spin, L2_offX, L2_offY, L2_kaleido, L2_mirror));
    vec3 c = c4.rgb;
    float a = c4.a * L2_opacity;
    b = mix(b, 1.0 - (1.0 - clamp(b, 0.0, 1.0)) * (1.0 - clamp(c, 0.0, 1.0)), a);
  }
  // 3: CRT Static (screen)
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

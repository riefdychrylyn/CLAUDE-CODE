/*{
  "DESCRIPTION": "PORTAL Visual Lab - Beat 4 - The threshold. In Arena, link Kick to the bass band, Energy to overall level and Highs to the treble band.",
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
      "NAME": "L1_flood",
      "LABEL": "1 Colour Wash - Flood (full wash)",
      "TYPE": "float",
      "DEFAULT": 0.4,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "L3_whiteOut",
      "LABEL": "3 Portal Mark - White Out (threshold)",
      "TYPE": "float",
      "DEFAULT": 0.35,
      "MIN": 0,
      "MAX": 1
    }
  ]
}*/

const float master = 1.000000;
const float kickFlash = 0.350000;
const float vignette = 0.000000;
const float L1_cue = 0.660000;
const float L1_bright = 0.500000;
const float L1_tex = 0.500000;
const float L1_scale = 1.200000;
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
const bool L2_onKick = false;
const bool L2_auto = true;
const float L2_rate = 0.600000;
const float L2_burst = 0.000000;
const float L2_spikes = 140.000000;
const float L2_len = 1.300000;
const float L2_width = 0.800000;
const float L2_core = 0.700000;
const float L2_cx = 0.500000;
const float L2_cy = 0.500000;
const vec4 L2_color = vec4(1.000000, 1.000000, 1.000000, 1.0);
const float L2_opacity = 1.000000;
const float L2_react = 1.000000;
const float L2_zoom = 1.000000;
const float L2_rotate = 0.000000;
const float L2_spin = 0.000000;
const float L2_offX = 0.000000;
const float L2_offY = 0.000000;
const float L2_kaleido = 0.000000;
const bool L2_mirror = false;
const float L3_size = 0.400000;
const float L3_thick = 0.012000;
const float L3_glow = 0.900000;
const float L3_doorLight = 0.250000;
const float L3_pulseRate = 0.500000;
const float L3_pulseDepth = 0.300000;
const float L3_reveal = 1.000000;
const vec4 L3_gold = vec4(1.000000, 0.720000, 0.260000, 1.0);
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
  vec2 p = uv - vec2(L2_cx, L2_cy);
  p.x *= aspect;
  float r = length(p);
  float a = atan(p.y, p.x);
  float prog = clamp(L2_burst, 0.0, 1.0);
  float fade = prog;
  float seed = 0.0;
  if (L2_onKick) {
    prog = clamp((kick * L2_react), 0.0, 1.0);
    fade = prog;
  } else if (L2_auto) {
    float t = TIME * L2_rate;
    seed = floor(t);
    prog = 1.0 - pow(1.0 - fract(t), 3.0);
    fade = 1.0 - smoothstep(0.35, 1.0, fract(t));
  }
  float n = floor(L2_spikes);
  float seg = (a / 6.2831853 + 0.5) * n;
  float id = floor(seg);
  float rnd = h11(id + seed * 13.0);
  float rnd2 = h11(id * 3.7 + seed * 7.0);
  float f = fract(seg) - 0.5 - (rnd2 - 0.5) * 0.5;
  float len = L2_len * prog * (0.25 + 0.75 * rnd);
  float along = clamp(r / max(len, 0.0001), 0.0, 1.0);
  float d = abs(f) / n * 6.2831853 * r;
  float wpx = L2_width * 0.004 * (1.0 - along) + 0.0005;
  float spike = (1.0 - smoothstep(0.0, wpx, d)) * step(r, len) * (0.4 + 0.6 * (1.0 - along));
  float core = exp(-r * mix(30.0, 6.0, prog)) * L2_core;
  return toA(L2_color.rgb * (spike * (1.4 + (highs * L2_react)) + core) * fade);
}

vec4 layer3(vec2 uv) {
  float aspect = RENDERSIZE.x / RENDERSIZE.y;
  vec2 p = uv - 0.5;
  p.x *= aspect;
  float pulse = clamp((0.5 + 0.5 * sin(TIME * L3_pulseRate * 6.2831853)) * L3_pulseDepth + (kick * L3_react), 0.0, 1.5);
  float R = L3_size * 0.5 * (1.0 + pulse * 0.06);
  float r = length(p);
  float ang = atan(p.x, p.y) / 6.2831853 + 0.5;
  float dRing = mix(1.0, abs(r - R) - L3_thick, step(ang, L3_reveal));
  float dw = R * 0.36;
  float doorBottom = -R * 0.62;
  float archY = R * 0.12;
  float dFill = min(sdBox(p - vec2(0.0, (doorBottom + archY) * 0.5), vec2(dw, (archY - doorBottom) * 0.5)),
                    length(p - vec2(0.0, archY)) - dw);
  float doorReveal = smoothstep(0.55, 1.0, L3_reveal);
  float dDoor = mix(1.0, abs(dFill) - L3_thick * 0.8, step(0.001, doorReveal));
  float d = min(dRing, dDoor);
  float px = 1.5 / RENDERSIZE.y;
  float stroke = 1.0 - smoothstep(0.0, px, d);
  float halo = exp(-max(d, 0.0) * mix(120.0, 14.0, L3_glow)) * (0.3 + L3_glow);
  float inner = (1.0 - smoothstep(-px, px, dFill)) * L3_doorLight * doorReveal;
  float shimmer = 0.85 + 0.15 * sin(ang * 18.85 - TIME * 2.0);
  vec3 col = L3_gold.rgb * (stroke * 1.2 + halo * (0.6 + pulse)) * shimmer * (0.6 + 0.6 * clamp(mix(0.4, energy, L3_react), 0.0, 1.5));
  col += mix(L3_gold.rgb, vec3(1.0), 0.4) * inner * (0.6 + 0.6 * pulse);
  col += vec3(1.0) * stroke * pulse * 0.25;
  float flood = 1.0 - smoothstep(L3_whiteOut * 1.6 - 0.25, L3_whiteOut * 1.6, r);
  col = mix(col, vec3(1.0), clamp(L3_whiteOut * 1.2, 0.0, 1.0) * max(flood, stroke));
  col += vec3(1.0, 0.95, 0.85) * flood * L3_whiteOut;
  return toA(col);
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
  // 2: Spark Burst (screen)
  {
    vec4 c4 = layer2(xform(uv, L2_zoom, L2_rotate, L2_spin, L2_offX, L2_offY, L2_kaleido, L2_mirror));
    vec3 c = c4.rgb;
    float a = c4.a * L2_opacity;
    b = mix(b, 1.0 - (1.0 - clamp(b, 0.0, 1.0)) * (1.0 - clamp(c, 0.0, 1.0)), a);
  }
  // 3: Portal Mark (screen)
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

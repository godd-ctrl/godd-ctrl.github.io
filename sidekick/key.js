"use strict";
/* The Sidekick icon as a real thing: a key of black glass with five tubes of light let into it, in a tray of machined aluminium, photographed under soft lamps.
   Every dot is traced by the graphics card (glass, reflections of the tubes, shadows). While the key moves it is drawn once per picture; as soon as it rests,
   forty pictures are laid over each other, each a hair apart, so that every edge gets as fine as in a print. Nothing is drawn while nothing changes. */
function makeKey(canvas) {
  const gl = canvas.getContext("webgl2", {alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true});
  if (!gl) return null;
  const vertex = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const fragment = `#version 300 es
precision highp float;
uniform vec3 spot;             // the middle of the key in the picture, and how many dots one unit is
uniform vec2 nudge;
uniform vec3 turn;             // tilt up and down, left and right, round itself
uniform float press, lift, out_, night, lamp, day;
uniform float h[5];
uniform sampler2D legend;
out vec4 color;
const float FAR = 10., GAP = .272, TUBE = .086, TOP = .30, DOWN = .17;

float swing(vec2 v) { vec2 w = v * v; return .62 * sqrt(w.x + w.y) + .38 * sqrt(sqrt(dot(w, w))); }                                                     // corners that swing in slowly, without a kink in the light
float outline(vec2 p, float b, float r) { vec2 q = abs(p) - b + r; return swing(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float solid(float d, float z, float e) { vec2 w = vec2(d, z) + e; return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - e; }

vec3 inKey(vec3 p) { p.z -= lift - press * DOWN; return p; }
vec2 pair(vec3 k, float i) {                                                                                      // how far to tube i, and to the slot it lies in
  float l = h[int(i)], x = k.x - (i - 2.) * GAP, y = k.y - clamp(k.y, -l, l), a = x * x + y * y, z = k.z - TOP + .012;
  return vec2(sqrt(a + (z - out_) * (z - out_)) - TUBE, sqrt(a + z * z) - TUBE - .013);
}
vec2 map(vec3 p) {
  vec3 k = inKey(p);
  float dip = .055 * exp(-dot(k.xy, k.xy) * 1.25) * smoothstep(0., .3, k.z);                                        // a finger finds the middle
  float s = solid(outline(k.xy, 1. - .05 * (k.z + TOP), .50), abs(k.z + dip) - TOP, .105);
  float n = k.x / GAP + 2., i = clamp(floor(n + .5), 0., 4.), j = clamp(i + (n > i ? 1. : -1.), 0., 4.);
  vec2 a = pair(k, i), b = pair(k, j);
  if (b.x < a.x) { a.x = b.x; i = j; }
  vec2 m = vec2(max(s, -min(a.y, b.y)), 1.);
  if (a.x < m.x) m = vec2(a.x, 2. + i);
  float f = outline(p.xy, 1.175, .66), t = solid(f, abs(p.z + .41) - .14, .01);
  t = max(t, (f + p.z + .27) * .7071 + .027);                                                                      // the cut, polished edge
  t = max(t, -max(outline(p.xy, 1.043, .54), -(p.z + .50)));                                                        // the bed the key sinks into
  if (t < m.x) m = vec2(t, 0.);
  return m;
}
vec3 normal(vec3 p, float e) {
  vec3 n = vec3(0.);
  for (int i = min(0, int(day)); i < 4; i++) { vec3 a = .5773 * (2. * vec3(((i + 3) >> 1) & 1, (i >> 1) & 1, i & 1) - 1.); n += a * map(p + a * e).x; }
  return normalize(n);
}

/* ---- the studio, seen from the camera: one large soft lamp overhead, a strip at each side, one behind ---- */
float pane(vec3 o, vec3 d, vec3 c, vec3 n, vec3 u, vec2 b, float s) {
  float t = dot(c - o, n) / dot(d, n); if (t <= 0.) return 0.;
  vec3 q = o + d * t - c;
  vec2 a = vec2(dot(q, u), dot(q, cross(n, u))), e = abs(a) - b;
  return smoothstep(s, -s, e.x) * smoothstep(s, -s, e.y) * (.62 - .30 * a.x / b.x + .16 * a.y / b.y);
}
float over = 1.;                                                                                                    // how much of the large lamp: a round corner would show it as a stray spot
vec3 studio(vec3 o, vec3 d, float s) {
  float up = d.y * .5 + .5;
  vec3 c = mix(vec3(.05, .052, .065), vec3(.42, .45, .55), up * up * up) * mix(1., .16, night);
  c += vec3(.26, .265, .29) * smoothstep(.15, -.55, d.y) * day;                                                     // the white table
  float x = lamp * 1.6;
  c += vec3(6.6, 6.8, 7.4) * over * mix(1., .62, night) * pane(o, d, vec3(-2.35 + x, 5.1, 3.5), vec3(.12, -.828, -.547), normalize(vec3(.985, .20, -.09)), vec2(1.95, 1.45), .20 + s);
  c += vec3(7.5, 7.9, 9.6) * pane(o, d, vec3(-5.6 + x * .5, 1.2, .6), vec3(.98, -.14, -.1), vec3(.14, .99, 0.), vec2(3.8, .36), .34 + s);
  c += vec3(6.4, 6.6, 8.6) * pane(o, d, vec3(5.4 + x * .5, 1.8, -.4), vec3(-.96, -.24, .1), vec3(-.24, .97, 0.), vec2(3.6, .30), .30 + s);
  c += vec3(5.2, 5.4, 6.4) * pane(o, d, vec3(.8 + x * 1.6, 5.4, -4.2), vec3(0., -.79, .613), vec3(1., 0., 0.), vec2(3.2, .62), .25 + s);
  return c;
}

vec3 tint(float i) { float m = abs(i - 2.); return m < .5 ? vec3(.40, .13, 1.) : m < 1.5 ? vec3(.20, .20, 1.) : vec3(.07, .30, 1.); }
vec3 neon(vec3 k, vec3 n, vec3 r, float i) {                                                                       // glass, with a thread of light inside
  float l = h[int(i)];
  vec3 a = tint(i), q = refract(r, n, .69), e = k - vec3((i - 2.) * GAP, 0., TOP - .012 + out_);
  a = mix(a, a * vec3(.62, .75, 1.), .6 * (.5 - .5 * e.y / (l + .08)));
  e += q * clamp(-dot(e.xz, q.xz) / max(dot(q.xz, q.xz), .04), 0., .3); e.y -= clamp(e.y, -l, l);
  float d = length(e), power = 1. + 2.4 * out_ + .25 * night;
  return power * (a * (.34 + .75 * exp(-d * d * 420.)) + mix(a, vec3(1.), .42) * 1.15 * exp(-d * d * 1500.));
}
/* The light the tubes throw on something close to them. */
vec3 spill(vec3 k, vec3 n) {
  vec3 c = vec3(0.);
  for (int i = 0; i < 5; i++) {
    float f = float(i), l = h[i]; vec3 v = vec3((f - 2.) * GAP, clamp(k.y, -l, l), TOP + .02 + out_) - k; float d = dot(v, v);
    c += tint(f) * max(dot(n, v) / sqrt(d) + .12, 0.) * (.0052 / (d + .006));
  }
  return c;
}
float shadow(vec3 p, vec3 l) {
  float r = 1., t = .02;
  for (int i = 0; i < 24; i++) { float d = map(p + l * t).x; r = min(r, .5 + 3.2 * d / t); t += clamp(d, .02, .16); if (r < .01 || t > 1.7) break; }
  r = clamp(r, 0., 1.); return r * r * (3. - 2. * r);
}
float open_(vec3 p, vec3 n) {                                                                                      // how much of the room a place sees
  float o = 0., w = 1.;
  for (int i = 1; i < 5; i++) { float t = .035 * float(i * i); o += w * max(t - map(p + n * t).x, 0.) / t; w *= .62; }
  return clamp(1. - o * .62, 0., 1.);
}
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }

mat3 m;                                                                                                             // from the camera to the key
vec3 metal(vec3 p, vec3 n, vec3 r, float sh, float ao) {
  float cut = smoothstep(.25, .5, abs(n.z)) * smoothstep(.97, .86, abs(n.z)), side = smoothstep(.4, .1, abs(n.z));
  float g = grain(p.xy * 210. + p.z * 170.) + .5 * grain(p.xy * 90.) - .75;
  vec3 base = mix(vec3(.86, .87, .89), vec3(.13, .135, .165), night);
  n = normalize(n + (1. - cut) * .03 * vec3(g, -g, 0.));
  vec3 d = reflect(r, n) * m, o = p * m, sun = normalize(vec3(-.42, .80, .62));
  float high = pow(max(dot(d, normalize(vec3(-.36 + lamp * .2, .78, .52))), 0.), 5.), left = pow(max(dot(d, vec3(-.96, .2, .1)), 0.), 6.), right = pow(max(dot(d, vec3(.93, .32, -.1)), 0.), 6.), far = pow(max(dot(d, vec3(.1, .78, -.61)), 0.), 7.);
  vec3 rough = vec3(.34, .35, .375) * mix(1., .10, night) * (.75 + .25 * d.y) + vec3(.46) * smoothstep(.1, -.6, d.y) * day
    + (vec3(1.) * high * mix(.35, 1., sh) + vec3(.85, .9, 1.1) * left + vec3(.8, .84, 1.1) * right + vec3(.8) * far) * mix(.62, 1.1, night);
  vec3 sharp = studio(o, d, .2) * .20 + vec3(.10) + vec3(.80, .81, .84) * smoothstep(.35, -.35, d.y) * day;
  float inside = smoothstep(.0, .035, outline(p.xy, 1.043, .54) + .012);
  vec3 c = base * mix(rough * (1. + .10 * g), sharp, cut) * mix(.30, 1., ao);
  return mix(c * .18, c, inside);
}
vec3 beyond(vec3 o, vec3 d) {                                                                                      // what is seen in the black glass
  float t = .012; vec2 q = vec2(9.);
  for (int i = 0; i < 34; i++) { q = map(o + d * t); if (q.x < .0015 || t > 2.4) break; t += q.x; }
  if (q.x < .004) {
    vec3 p = o + d * t;
    if (q.y > 1.5) { vec3 k = inKey(p); float i = q.y - 2., l = h[int(i)]; vec3 n = k - vec3((i - 2.) * GAP, clamp(k.y, -l, l), TOP - .012 + out_); return neon(k, normalize(n), d, i); }
    if (q.y < .5) return mix(vec3(.40, .41, .44), vec3(.02, .02, .03), night) * exp(-t * 1.6);
    return vec3(.006);
  }
  return studio(o * m, d * m, .015);
}

void main() {
  vec2 uv = (gl_FragCoord.xy + nudge - spot.xy) / spot.z;
  mat3 rx = mat3(1., 0., 0., 0., cos(turn.x), sin(turn.x), 0., -sin(turn.x), cos(turn.x));
  mat3 ry = mat3(cos(turn.y), 0., -sin(turn.y), 0., 1., 0., sin(turn.y), 0., cos(turn.y));
  mat3 rz = mat3(cos(turn.z), sin(turn.z), 0., -sin(turn.z), cos(turn.z), 0., 0., 0., 1.);
  m = rz * ry * rx;
  vec3 o = m * vec3(0., 0., FAR), r = m * normalize(vec3(uv, -FAR));
  float px = 1.25 / spot.z;

  /* the halo round the tubes: light in the air and in the lens */
  vec3 halo = vec3(0.);
  float seen = smoothstep(-.05, .45, -r.z);
  for (int i = 0; i < 5; i++) {
    float f = float(i), l = h[i]; vec3 a = vec3((f - 2.) * GAP, 0., TOP + out_ + lift - press * DOWN), w = o - a;
    float b = r.y, d = dot(r, w), e = w.y, y = clamp((e - b * d) / (1. - b * b), -l, l);                             // the place on the tube that this ray passes closest
    vec3 v = w - vec3(0., y, 0.); v -= r * dot(r, v); float q = dot(v, v);
    halo += tint(f) * (.0012 / (q + .010) + .0008 / (q + .14)) * (l + .15);
  }
  halo *= seen * (.42 + 1.5 * out_ + 1.05 * night) * smoothstep(2.3, .9, length(uv));

  /* the shadow on the table, when there is a table */
  vec4 back = vec4(0.);
  if (day > .003) {
    float c = cos(turn.x), z = (dot(vec3(0., sin(turn.x), c), vec3(0., 0., FAR)) + .56) / max(c + uv.y / FAR * -sin(turn.x), .05);
    vec2 g = vec2(uv.x / FAR * z, (uv.y / FAR * z) * c + (FAR - z) * -sin(turn.x));
    float wide = .12 + .88 * abs(cos(turn.y));
    float d = outline(vec2(g.x / wide - .03, g.y + .05), 1.17, .66), e = max(d, 0.), up = 1. + 5. * lift;
    float under = smoothstep(1.3, -1.3, g.y), a = .40 * exp(-e * 24. / up) / up + (.24 * exp(-e * 7. / up) / sqrt(up) + .05 * exp(-e * 3.2)) * under;
    a *= smoothstep(1., .0, e) * smoothstep(1., .0, e) * day;
    back = vec4(vec3(.055, .055, .10) * a, a);
  }

  vec3 lo = (vec3(-1.19, -1.19, -.56) - o) / r, hi = (vec3(1.19, 1.19, max(lift, 0.) + .46 + out_) - o) / r, n1 = min(lo, hi), f1 = max(lo, hi);
  float t = max(max(n1.x, n1.y), n1.z) - .02, far = min(min(f1.x, f1.y), f1.z) + .02, near = 1., at = t; vec2 hit = vec2(9.); bool miss = true;
  if (t > far + .02) { color = back + vec4(halo * (1. - .0), 0.); return; }
  for (int i = 0; i < 96; i++) {
    hit = map(o + r * t);
    if (hit.x < .0004) { miss = false; break; }
    if (hit.x / t < near) { near = hit.x / t; at = t; }
    t += hit.x * .94; if (t > far) break;
  }
  float cover = 1.;
  if (miss) { cover = 1. - smoothstep(0., px / FAR, near); if (cover < .01) { color = back + vec4(halo, 0.); return; } t = at; hit = map(o + r * t); }

  vec3 p = o + r * t, n = normal(p, .0011), k = inKey(p), col;
  float face = clamp(dot(n, -r), 0., 1.), rim = pow(1. - face, 5.);
  vec3 seenIn = reflect(r, n);
  if (hit.y > 1.5) {
    vec3 room = studio(p * m, seenIn * m, .03);
    col = neon(k, n, r, hit.y - 2.) + room * (.035 + .6 * rim);
  } else {
    vec3 sun = m * normalize(vec3(-.42, .80, .62));
    float light = max(dot(n, sun), 0.), ao = open_(p, n), sh = light > 0. ? shadow(p + n * .004, sun) : 0.;
    if (hit.y < .5) {
      col = metal(p, n, r, sh, ao);
      float gap = max(outline(p.xy, 1.0, .50), 0.), ring = exp(-gap * 34.) + .22 * exp(-gap * 7.);                     // light that leaks out under the key
      col += mix(tint(0.), tint(2.), smoothstep(1.1, 0., abs(p.x))) * (.10 * night + press * (.5 + .6 * night)) * ring;
    } else {
      float up = smoothstep(.9, .995, n.z), slot = smoothstep(.0, -.05, k.z - TOP + .055 * exp(-dot(k.xy, k.xy) * 1.25) + .004) * step(max(abs(k.x), abs(k.y)), .85);
      vec3 body = vec3(.0052, .0054, .0082) * (.5 + 1.6 * light * sh * mix(1., .4, night)) * ao;
      float glassy = .040 + .96 * rim;
      over = smoothstep(.978, .998, n.z);
      body += beyond(p + n * .004, seenIn) * glassy * mix(1., ao, .5);
      body += spill(k, n) * (.16 + .8 * out_ + .10 * night) * (1. + slot * (45. * out_ - .5));
      vec2 u = (k.xy - vec2(-.70, -.715)) / vec2(.36, .18);                                                        // the small print
      if (up > .5 && abs(u.x) < .5 && abs(u.y) < .5) body += texture(legend, vec2(u.x + .5, .5 - u.y)).a * vec3(.46, .47, .52) * mix(.8, .5, night);
      col = body;
    }
  }
  col += halo * mix(1., .55, smoothstep(0., .35, face));
  /* the exposure: bright things roll off, colours stay what they are */
  float low = min(col.r, min(col.g, col.b)), toe = low < .08 ? low - 6.25 * low * low : .04; col -= toe * .6;
  float peak = max(col.r, max(col.g, col.b));
  if (peak > .74) { float a = 1. - .0676 / (peak + .26 - .74); col *= a / peak; col = mix(col, vec3(a), 1. - 1. / (.16 * (peak - a) + 1.)); }
  col = max(col, 0.);
  color = vec4(col * cover, cover) + back * (1. - cover) + vec4(halo * (1. - cover), 0.);
}`;
  /* From the fine picture to the dots of the screen. */
  const finish = `#version 300 es
precision highp float;
uniform sampler2D fine; uniform vec4 from; out vec4 color;
vec3 screen(vec3 v) { return mix(1.055 * pow(max(v, 0.), vec3(1. / 2.4)) - .055, v * 12.92, vec3(lessThan(v, vec3(.0031308)))); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 at = (gl_FragCoord.xy - from.xy) * from.z, one = 1. / vec2(textureSize(fine, 0)), s = one * from.z * .25;
  vec4 c = vec4(0.); at *= one;
  c = (texture(fine, at + s * vec2(1., 1.)) + texture(fine, at + s * vec2(-1., 1.)) + texture(fine, at + s * vec2(1., -1.)) + texture(fine, at - s)) * .25;
  vec3 body = min(c.rgb, c.a), light = c.rgb - body;                      // what covers the page, and what only shines on it
  float noise = (hash(gl_FragCoord.xy) - .5) / 255.;                      // no stripes in soft shadows
  vec3 v = c.a > .0001 ? screen(body / c.a) * c.a : vec3(0.);
  v = max(v + screen(light) + noise * step(.00004, c.a + c.b), 0.);
  if (c.a > .0001 && c.a < .999) c.a = clamp(c.a - noise, 0., 1.);
  color = vec4(v, c.a);
}`;
  const fast = gl.getExtension("KHR_parallel_shader_compile"), deep = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
  const build = text => { const g = gl.createProgram(); for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, text]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(g, s); } gl.bindAttribLocation(g, 0, "p"); gl.linkProgram(g); return g; };
  const scene = build(fragment), last = build(finish);
  let state = 0, U, F, grid, fbo, side = 0;
  const names = (g, l) => Object.fromEntries(l.map(n => [n, gl.getUniformLocation(g, n)]));
  /* 0: the graphics card is still learning it, 1: ready, -1: it cannot. Asking never holds the page up. */
  function ready() {
    if (state) return state;
    if (fast && !(gl.getProgramParameter(scene, fast.COMPLETION_STATUS_KHR) && gl.getProgramParameter(last, fast.COMPLETION_STATUS_KHR))) return 0;
    for (const g of [scene, last]) if (!gl.getProgramParameter(g, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(g), ...gl.getAttachedShaders(g).map(s => gl.getShaderInfoLog(s))); return state = -1; }
    U = names(scene, ["spot", "nudge", "turn", "press", "lift", "out_", "night", "lamp", "day", "h", "legend"]); F = names(last, ["fine", "from"]);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    print();
    return state = 1;
  }
  /* The small print on the key: which key it is. */
  let paper;
  function print() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const x = c.getContext("2d");
    x.font = "500 150px Inter, -apple-system, 'Segoe UI', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff"; x.fillText("ctrl", 256, 128);
    paper ||= gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, paper);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const a = gl.getExtension("EXT_texture_filter_anisotropic"); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }
  function room(n) {                                       // the fine picture, only as large as needed
    if (side >= n) return;
    side = n; if (grid) { gl.deleteTexture(grid); gl.deleteFramebuffer(fbo); }
    grid = gl.createTexture(); fbo = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grid);
    gl.texStorage2D(gl.TEXTURE_2D, 1, deep ? gl.RGBA16F : gl.RGBA8, n, n);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, grid, 0);
  }
  const most = Math.min(2, Math.max(.85, 2 / (devicePixelRatio || 1) ** .8));
  let fine = most, exact = null;                           // dots of ours for one of the screen, each way
  try { new ResizeObserver(([e]) => { const b = e.devicePixelContentBoxSize?.[0]; exact = b ? [b.inlineSize, b.blockSize] : null; }).observe(canvas, {box: "device-pixel-content-box"}); } catch {}
  let laid = 0, scene_ = "";                               // how many pictures of which scene lie over each other
  const halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = i / b | 0; } return r; };
  return {
    ready, print,
    /* s: how the key stands. x, y: its middle on the canvas, big: its size, both in CSS dots. rest: it stands still, so every further picture of exactly the same scene is laid over the ones before. */
    draw(s, x, y, big, day, rest = false) {
      const dpr = devicePixelRatio || 1, about = [Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr)];
      const [W, H] = exact && about.every((v, i) => Math.abs(v - exact[i]) < 3) ? exact : about;
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      const unit = big * dpr / 2.476, reach = Math.ceil(unit * (2.35 + Math.max(0, s.lift))), left = Math.round(x * dpr) - reach, low = Math.round(H - y * dpr) - reach;
      const x0 = Math.max(0, left), y0 = Math.max(0, low), w = Math.min(W, left + 2 * reach) - x0, t = Math.min(H, low + 2 * reach) - y0;        // only what is on the screen
      if (w <= 0 || t <= 0) return;
      const f = Math.min(rest ? Math.max(fine, Math.min(1.3, most, fine * 2)) : fine, 4096 / Math.max(w, t)), FW = Math.ceil(w * f), FH = Math.ceil(t * f);
      const now = [x0, y0, FW, FH, unit, x, y, day, s.tx, s.ty, s.tz, s.press, s.lift, s.out, s.night, s.lamp, ...s.h].join();
      const n = laid = rest && now === scene_ ? laid + 1 : 1; scene_ = now;
      room(Math.ceil(Math.max(FW, FH) / 256) * 256);
      gl.useProgram(scene); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, FW, FH); gl.disable(gl.SCISSOR_TEST);
      if (n > 1) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / n); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } else gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, paper); gl.uniform1i(U.legend, 1);
      gl.uniform3f(U.spot, (x * dpr - x0) * f, (H - y * dpr - y0) * f, unit * f);
      gl.uniform2f(U.nudge, n > 1 ? halton(n, 2) - .5 : 0, n > 1 ? halton(n, 3) - .5 : 0);
      gl.uniform3f(U.turn, s.tx, s.ty, s.tz);
      for (const q of ["press", "lift", "night", "lamp"]) gl.uniform1f(U[q], s[q]);
      gl.uniform1f(U.out_, s.out); gl.uniform1f(U.day, day); gl.uniform1fv(U.h, s.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(last); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND);
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, w, t);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grid); gl.uniform1i(F.fine, 0); gl.uniform4f(F.from, x0, y0, f, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
    },
    /* On a slow graphics card fewer dots while it moves; at rest it is always sharp. */
    easier() { fine = Math.max(.5, fine * .78); }, finer() { fine = Math.min(most, fine * 1.28); }, get fine() { return fine; },
  };
}

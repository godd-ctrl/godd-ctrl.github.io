"use strict";
const DOWNLOAD = "";                                         // the one place for the address of the installer. Empty: not out yet
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const root = document.documentElement, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wait = ms => new Promise(r => setTimeout(r, ms));
root.classList.add("js");

/* On a phone nobody can install it: the button sends the link to where the PC is. */
const phone = matchMedia("(pointer:coarse) and (max-width:860px)").matches;
function toast(text) { const t = $("#toast"); t.textContent = text; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3200); }
$$("[data-download]").forEach(a => {
  if (phone) a.textContent = a.classList.contains("small") ? "Send to my PC" : "Send the link to my PC"; else if (DOWNLOAD) a.href = DOWNLOAD;
  a.addEventListener("click", async e => {
    if (!phone && DOWNLOAD) return;
    e.preventDefault();
    if (!phone) return toast("It’s not out yet. Very soon.");
    const url = location.href.split(/[?#]/)[0];
    try { if (navigator.share) await navigator.share({title: "Sidekick", text: "Use your PC without a mouse or keyboard.", url}); else { await navigator.clipboard.writeText(url); toast("Link copied. Open it on your PC."); } } catch {}
  });
});

/* Whoever has asked Windows for less motion gets a quiet page, and a button to change that here. */
const less = matchMedia("(prefers-reduced-motion: reduce)");
const kept = {get() { try { return localStorage.getItem("motion"); } catch { return null; } }, set(v) { try { localStorage.setItem("motion", v); } catch {} }};
const asked = new URLSearchParams(location.search).get("motion"); if (asked === "on" || asked === "off") kept.set(asked);
let calm = false;
function settle() { calm = kept.get() === "off"; root.classList.toggle("calm", calm); $("#move").hidden = !less.matches && !calm; $("#move").textContent = calm ? "Turn animations on" : "Turn animations off"; }
$("#move").onclick = () => { kept.set(calm ? "on" : "off"); settle(); measure(); at = -1; wake(); evening(0); };
less.addEventListener("change", settle); settle();

/* ---- the key ---- */
const pin = $("#pin"), button = $("#key"), canvas = $("#canvas"), key = makeKey(canvas), screen = $("#screen"), tryit = $("#try");
const SHARP = 40;                                            // so many pictures over each other when the key rests
let up = false;                                              // the graphics card knows how to draw it
function learn(began) {
  const can = key ? key.ready() : -1, still = $("img", button);
  if (!can) { if (!still && performance.now() - began > 1500) learn.picture(); return setTimeout(learn, 40, began); }
  if (can < 0) { if (!still) learn.picture(); canvas.hidden = true; return; }
  if (still) still.remove();
  root.classList.add("warm"); let n = 0;
  requestAnimationFrame(function step() { if (++n < 4) return requestAnimationFrame(step); root.classList.remove("warm"); up = true; if (!still) land(); wake(); });
}
learn.picture = () => button.append(Object.assign(new Image(), {src: "key.png", alt: ""}));
const REST = [.2, .42, .62, .42, .2], ONE = ["tx", "ty", "tz", "press", "lift", "out", "night", "lamp"];
const s = {tx: .5, ty: 0, tz: 0, press: 0, lift: 0, out: 0, night: 0, lamp: -.1, h: [...REST]}, goal = {...s, h: [...REST]}, v = {tx: 0, ty: 0, tz: 0, press: 0, lift: 0, out: 0, night: 0, lamp: 0, h: [0, 0, 0, 0, 0]};
const FEEL = {tx: [80, 15], ty: [80, 15], tz: [60, 11], press: [620, 26], lift: [120, 11], out: [260, 17], night: [60, 15], lamp: [30, 10], h: [300, 17]};
let held = false, level = 0, ticking = false, last = 0, pace = 12, good = 0, tries = 0, seen = true, over = -1, still = 0, mouse = {x: 0, y: 0};
const wake = () => { still = 0; if (!ticking && seen && !document.hidden) { ticking = true; last = performance.now(); requestAnimationFrame(tick); } };
function spring(n, i, dt) {
  const [k, c] = FEEL[n], a = i === undefined ? [s, v, goal, n] : [s.h, v.h, goal.h, i], [S, V, G, x] = a;
  if (calm) { S[x] = G[x]; V[x] = 0; return 0; }
  V[x] += (k * (G[x] - S[x]) - c * V[x]) * dt; S[x] += V[x] * dt;
  return Math.abs(G[x] - S[x]) + Math.abs(V[x]) * .1;
}

/* ---- the film: scrolling turns the key, the three words follow, and it ends at a desk with a screen that does what is said ---- */
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const END = 4.2;                                             // the film has so many parts; from 3.2 on the desk stands still
let H = 1, B = 1, long = 1, at = -1, first = {}, desk = {}, leaping = false, begun = false, swapping = false;
const NIGHT = {tz: 0, press: 0, dance: 0, night: 1};
const FILM = [[0, first],
  [.95, {...NIGHT, y: .15, k: 1.2, tx: 1.02, ty: -.52, tz: .05, lamp: -.7}],
  [1.22, {...NIGHT, y: .145, k: 1.2, tx: .98, ty: -.44, tz: .04, lamp: -.2}],
  [1.42, {...NIGHT, y: .14, k: 1.2, tx: .95, ty: -.38, tz: .03, press: 1, lamp: .2}],
  [1.62, {...NIGHT, y: .135, k: 1.18, tx: .92, ty: -.34, tz: .03, press: 1, lamp: .4}],
  [2.0, {...NIGHT, y: .03, k: .66, tx: .2, ty: 0, press: 1, dance: 1, lamp: -.3}],
  [2.5, {...NIGHT, y: .03, k: .66, tx: .12, ty: 0, press: 1, dance: 1, lamp: .3}],
  [2.66, {...NIGHT, y: .03, k: .66, tx: .3, ty: 0, lamp: .1}],
  [3.2, desk],
  [9, desk]];
function pose(q) {
  let i = 1; while (q > FILM[i][0]) i++;
  const [a, A] = FILM[i - 1], [b, Z] = FILM[i], m = smooth((q - a) / (b - a)), p = {};
  for (const n in A) p[n] = A[n] + (Z[n] - A[n]) * m;
  return p;
}
function measure() {
  H = pin.clientHeight; long = Math.max(1, $("#film").offsetHeight - H); B = Math.min(innerWidth * .76, H * .66);
  button.style.width = button.style.height = B + "px"; button.style.margin = `${-B / 2}px 0 0 ${-B / 2}px`;
  const top = $("#open").offsetHeight + 12, bottom = H - 134;
  Object.assign(first, {y: (top + bottom) / 2 / H - .5, k: clamp((bottom - top) / (B * 1.02), .28, 1), tx: .5, ty: 0, tz: 0, press: 0, dance: 0, night: 0, lamp: -.1});
  const narrow = innerWidth < 861, under = screen.offsetTop + screen.offsetHeight, room = narrow ? H - under - 166 : H - under - 38, size = narrow ? clamp(room * .62, 96, 144) : clamp((room - 2) * .92, 92, 172);   // on a phone the words to say stand below the key
  pin.style.setProperty("--ks", size.toFixed(0) + "px");
  Object.assign(desk, {...NIGHT, y: (under + room / 2) / H - .5, k: size / B, tx: .46, ty: 0, lamp: -.1});
}
const acts = $$(".act"), said = $("#said");
const see = (e, o) => { e.style.opacity = o.toFixed(3); e.style.visibility = o < .004 ? "hidden" : "visible"; };
function stage(q) {
  const f = (a, b) => smooth((q - a) / (b - a)), from = (e, a, b, c, d) => { const i = f(a, b), o = f(c, d); see(e, leaping ? 0 : i * (1 - o)); e.style.transform = `translateY(${((1 - i) * 46 - o * 46).toFixed(1)}px)`; };
  const spread = f(.06, .74), d = $("#dim"); see(d, spread > 0 ? 1 : 0); d.style.setProperty("--y", ((.5 + pose(q).y) * 100).toFixed(1) + "%"); d.style.setProperty("--r", (1 + spread * spread * 1.35 * Math.hypot(innerWidth, H)).toFixed(0) + "px");       // the dark grows out from behind the key
  see($("#open"), 1 - f(.03, .30)); $("#open").style.transform = `translateY(${(-q * H * .16).toFixed(1)}px)`;
  for (const e of [pill, $("#under")]) see(e, 1 - f(.03, .22));
  from(acts[0], .74, .98, 1.56, 1.76); from(acts[1], 1.86, 2.04, 2.36, 2.52); from(acts[2], 2.54, 2.66, 2.84, 3.0);
  const phrase = pc.label("start"), n = Math.round(f(2.06, 2.46) * phrase.length);                    // it is said while they scroll through "Say it."
  see(said, leaping ? 0 : f(1.96, 2.1) * (1 - f(2.86, 3.02))); $("#saidwords").textContent = `“${phrase.slice(0, n)}”`; said.className = "pill said " + (q < 2.56 ? "is-hear" : "is-think");
  const o = f(2.88, 3.2); see(screen, o); screen.style.transform = `translateY(${((1 - o) * -34).toFixed(1)}px) scale(${(.955 + .045 * o).toFixed(4)})`;
  see(tryit, f(3.16, 3.34));
  if (q > 3.1 && !begun) { begun = true; pc.play("start"); }
}
const where = () => calm ? (scrollY > H * .6 ? 3.5 : 0) : clamp(scrollY / long * END, 0, END), front = () => where() < .3, there = () => where() > 3.0;
/* To the desk, quickly but so that it can be watched. */
function leap() {
  const to = calm ? H : long * 3.5 / END + 1, from = scrollY;
  if (Math.abs(from - to) < 4) return Promise.resolve();
  root.style.scrollBehavior = "auto";
  if (calm) { scrollTo(0, to); root.style.scrollBehavior = ""; return wait(450); }
  leaping = true;
  const began = performance.now(), time = clamp(Math.abs(to - from) / 2.3, 450, 1500);
  return new Promise(done => requestAnimationFrame(function step(t) {
    const m = clamp((t - began) / time, 0, 1); scrollTo(0, from + (to - from) * (m < .5 ? 2 * m * m : 1 - (2 - 2 * m) ** 2 / 2));
    if (m < 1) return requestAnimationFrame(step);
    root.style.scrollBehavior = ""; setTimeout(() => { leaping = false; wake(); done(); }, 380);
  }));
}
$$("[data-leap]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); leap(); }));

function tick(t) {
  const real = t - last, dt = clamp(real / 1000, .001, .03); last = t;
  if (up && !still) {                          // too slow for a while: fewer dots; quick for a while: more again
    pace += (clamp(real, 0, 60) - pace) * .07;
    if (pace > 21) { key.easier(); pace = 12; good = 0; tries++; } else if (tries && ++good > 300 * tries && tries < 9) { key.finer(); good = 0; }
  }
  const to = where(), was = at;
  if (at < 0) at = to;
  else if (calm) { if (to !== at && !swapping) { swapping = true; pin.classList.add("swap"); setTimeout(() => { at = where(); stage(at); pin.classList.remove("swap"); swapping = false; wake(); }, 210); } }
  else { at += (to - at) * (1 - Math.exp(-dt * 11)); if (Math.abs(to - at) < .0006) at = to; }
  const p = pose(at), near = at < .3 ? 1 : .3;
  if (at !== was) stage(at);
  button.style.transform = `translateY(${(p.y * H).toFixed(1)}px) scale(${p.k.toFixed(4)})`;
  goal.tx = clamp(p.tx + mouse.y * .28 * near, -.2, 1.2); goal.ty = p.ty - mouse.x * .55 * near; goal.tz = p.tz; goal.lamp = p.lamp - mouse.x * .5;
  goal.press = held ? 1 : p.press; goal.night = p.night;
  if (held && !ear) level = .5 + .5 * Math.abs(Math.sin(t / 170) * Math.sin(t / 61 + 1)); else if (!held) level = .62 + .38 * Math.sin(t / 240);
  const talk = held ? 1 : p.dance;
  for (let i = 0; i < 5; i++) {
    let h = REST[i];
    if (tune.on) h = .1 + .62 * tune.levels[i];
    else if (talk > .02) h += (.14 + .56 * level * Math.abs(Math.sin(t / 105 + i * 1.35) * .75 + Math.sin(t / 63 + i * 2.1) * .35) - h) * talk;
    else if (over >= 0) h += .2 * Math.exp(-((i - over) ** 2) / .9) * (.72 - REST[i]) / .3;
    goal.h[i] = Math.min(h, .7);
  }
  goal.out = Math.max(talk * .16, tune.on ? .12 : over >= 0 ? .05 : 0);
  let busy = held || tune.on || talk > .02 || at !== to ? 1 : 0;
  for (const n of ONE) busy += spring(n, undefined, dt);
  for (let i = 0; i < 5; i++) busy += spring("h", i, dt);
  if (tune.on) { tune.listen(); pc.beat(tune.levels); }
  still = busy < .004 ? still + 1 : 0;
  if (still === 1) { for (const n of ONE) { s[n] = goal[n]; v[n] = 0; } s.h = [...goal.h]; v.h = [0, 0, 0, 0, 0]; }
  if (up) key.draw(s, pin.clientWidth / 2, H / 2 + p.y * H, B * p.k, (1 - smooth(at / .4)) * (1 - s.night), still > 0);
  if (still < (still > 4 && real > 45 ? 0 : SHARP) && seen && !document.hidden) requestAnimationFrame(tick); else ticking = false;
}
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); else if (tune.on) tune.stop(); }).observe($("#film"));
addEventListener("resize", () => { measure(); at = -1; still = 0; wake(); bar(); });
addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse" || !seen) return;
  const r = button.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  mouse = {x: clamp(x * .55, -1, 1), y: clamp(y * .6, -.8, .8)};
  over = (front() || there()) && Math.abs(x) < .4 && Math.abs(y) < .44 ? clamp(x / .11 + 2, 0, 4) : -1;
  wake();
}, {passive: true});
document.addEventListener("pointerleave", () => { over = -1; mouse = {x: 0, y: 0}; wake(); });

/* The bar at the top is dark over dark pages. */
const nights = $$("[data-dark]"), head = $("#bar");
function bar() {
  const under = e => { const r = e.getBoundingClientRect(); return r.top < 40 && r.bottom > 40; };
  head.classList.toggle("scrolled", scrollY > 12);
  head.classList.toggle("dark", under($("#film")) ? where() > .4 : nights.some(under));
}
addEventListener("scroll", () => { bar(); wake(); }, {passive: true});

/* ---- the caption under the key, before there is a screen ---- */
const pill = $("#pill"), words = $("#words");
function caption(text, state = "rest") {
  const before = pill.offsetWidth;
  words.textContent = text; pill.className = "pill is-" + state;
  pill.style.width = "auto"; const after = pill.offsetWidth + 2;
  pill.style.width = before + "px"; void pill.offsetWidth; pill.style.width = after + "px";
}

/* A little tune of our own, only when somebody asks for it. */
const tune = {
  on: false, levels: [0, 0, 0, 0, 0], top: [60, 60, 60, 60, 60],
  play() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A || this.on) return;
    const c = this.ctx ||= new A(); c.resume();
    const out = this.out = c.createGain(), eye = this.eye = c.createAnalyser(), soft = c.createBiquadFilter();
    soft.type = "lowpass"; soft.frequency.value = 2600; eye.fftSize = 2048; eye.smoothingTimeConstant = .55; this.data = new Uint8Array(1024);
    out.gain.value = .22; out.connect(soft).connect(eye).connect(c.destination);
    const hz = n => 98 * 2 ** (n / 12), CHORDS = [[0, 7, 10, 14, 15], [-4, 3, 8, 12, 15], [3, 10, 14, 17, 19], [-2, 5, 10, 14, 17]];
    const note = (f, at, long, loud, type = "triangle") => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .008); g.gain.exponentialRampToValueAtTime(.001, at + long); o.connect(g).connect(out); o.start(at); o.stop(at + long + .02); };
    this.on = true; let step = 0, next = c.currentTime + .06; const HOP = 60 / 104 / 4;
    this.timer = setInterval(() => {
      while (next < c.currentTime + .18) {
        const chord = CHORDS[(step >> 4) % 4], b = step % 16;
        if (b % 8 === 0) note(hz(chord[0] - 12), next, .55, .75, "sine");
        if ([0, 3, 6, 10, 12, 14].includes(b)) note(hz(chord[[1, 3, 4, 2, 4, 3][[0, 3, 6, 10, 12, 14].indexOf(b)]] + 12), next, .42, .34);
        if ([4, 12].includes(b)) chord.slice(1).forEach(n => note(hz(n), next, .26, .13));
        if (b % 4 === 2) note(5200, next, .03, .05, "square");
        step++; next += HOP;
      }
      if (step > 260) this.stop();
    }, 60);
    wake();
  },
  listen() {
    this.eye.getByteFrequencyData(this.data);
    const edge = [2, 7, 14, 22, 34, 64];                      // every bar has its own part of the sound, and its own loudest moment
    for (let i = 0; i < 5; i++) { let m = 1; for (let k = edge[i]; k < edge[i + 1]; k++) m = Math.max(m, this.data[k]); this.top[i] = Math.max(this.top[i] * .997, m, 60); this.levels[i] += ((m / this.top[i]) ** 3 - this.levels[i]) * .45; }
  },
  quiet(on) { if (this.on) this.out.gain.linearRampToValueAtTime(on ? .05 : .22, this.ctx.currentTime + .15); },     // as on the PC: it is turned down while they talk
  stop() { if (!this.on) return; this.on = false; clearInterval(this.timer); this.out.gain.linearRampToValueAtTime(0, this.ctx.currentTime + .2); wake(); },
};

/* ---- the small PC, and what stands beside the key ---- */
const hint = $("#hint"), pc = makeDesk(screen, {calm: () => calm, tune, changed: hints});
for (const [i, id] of pc.chips.entries()) {
  const b = Object.assign(document.createElement("button"), {type: "button", className: "chip"}); b.dataset.id = id;
  b.onclick = async () => { if (held) return; press(id); await wait(560); release(); };
  $(i < 4 ? "#chipsl" : "#chipsr").append(b);
}
function hints() {
  const next = pc.next();
  $$(".chip").forEach(c => { c.textContent = `“${pc.label(c.dataset.id)}”`; if (c.dataset.id === next) c.setAttribute("aria-current", "true"); else c.removeAttribute("aria-current"); });
  hint.textContent = ear ? "Hold the key and talk" : `Hold the key to say “${pc.label(next)}”`;
}
let invite;
function later() { clearTimeout(invite); invite = setTimeout(() => { if (!held && front()) caption(ear ? "Hold the key and talk" : `Hold for “${pc.label(pc.next())}”`); }, 4200); }

/* ---- hold, talk, let go ---- */
let text = "", typer, ear = null, heard = "", downAt = 0, chosen = "";
const show = t => front() ? caption(t ? `“${t}”` : "…", "hear") : pc.hear(t);
function press(id) {
  if (held || leaping || !(front() || there())) return;
  held = true; downAt = performance.now(); clearTimeout(invite); tune.quiet(true); pin.classList.add("hearing"); root.classList.add("held"); wake();
  if (ear) { heard = ""; show(""); try { ear.start(); } catch {} return; }
  chosen = id || pc.next(); text = pc.label(chosen); let n = 0; clearInterval(typer); show("");
  typer = setInterval(() => { n++; show(text.slice(0, n)); if (n >= text.length) clearInterval(typer); }, 22);
}
async function release() {
  if (!held) return;
  const short = 420 - (performance.now() - downAt);
  if (short > 0) await wait(short);
  if (!held) return;
  held = false; pin.classList.remove("hearing"); root.classList.remove("held"); tune.quiet(false); wake();
  if (ear) return ear.stop();
  clearInterval(typer); show(text); await wait(180); if (!held) act(chosen);
}
/* What was said is done on the screen. From the top of the page the visitor is taken there first. */
async function act(id, spoken) {
  if (front()) { begun = true; caption(spoken ? `“${spoken}”` : words.textContent, "think"); await leap(); caption("Hold the key"); later(); }
  if (id) pc.play(id); else if (spoken) pc.cant(); else pc.unheard();
}
function cancel() {                                           // the finger wanted to scroll, not to talk
  if (!held) return;
  held = false; pin.classList.remove("hearing"); root.classList.remove("held"); clearInterval(typer); tune.quiet(false); if (ear) { const e = ear; ear = null; e.abort(); ear = e; }
  if (front()) { caption("Hold the key"); later(); } else pc.unsaid();
  wake();
}
button.addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); button.focus({preventScroll: true}); button.setPointerCapture(e.pointerId); press(); });
button.addEventListener("pointerup", release);
button.addEventListener("pointercancel", cancel);
button.addEventListener("contextmenu", e => e.preventDefault());
button.addEventListener("click", async e => { if (e.detail === 0 && !held) { press(); await wait(700); release(); } });
addEventListener("keydown", e => {
  if (e.key === "Tab") root.classList.add("tabbed");
  if (!seen || e.repeat || e.code !== "ControlRight" && !(e.code === "Space" && e.target === button)) return;
  if (e.code === "Space") e.preventDefault();
  press();
});
addEventListener("keyup", e => { if (e.code === "ControlRight" || e.code === "Space" && e.target === button) { e.preventDefault(); release(); } });
addEventListener("blur", cancel);
addEventListener("pointerdown", () => root.classList.remove("tabbed"));
document.addEventListener("visibilitychange", () => { if (document.hidden) { cancel(); tune.stop(); } else wake(); });

/* Their own voice, if they like: the speech service of their browser, never ours. */
const Ear = window.SpeechRecognition || window.webkitSpeechRecognition;
if (Ear) {
  const mic = $("#mic"), note = $("#micnote"), off = why => { ear = null; mic.setAttribute("aria-pressed", "false"); $("span", mic).textContent = "Use my own voice"; note.textContent = why || ""; held = false; pin.classList.remove("hearing"); hints(); };
  mic.hidden = false;
  mic.onclick = () => {
    if (ear) return off();
    const e = new Ear(); e.lang = "en-GB"; e.interimResults = true; e.continuous = true;
    e.onresult = r => { heard = [...r.results].map(x => x[0].transcript).join(" ").trim(); level = .6 + Math.random() * .4; show(heard); };
    e.onend = () => { if (ear !== e) return; if (held) { try { e.start(); } catch {} } else act(heard ? pc.match(heard) : "", heard); };
    e.onerror = x => { if (x.error !== "no-speech" && x.error !== "aborted") off(x.error === "not-allowed" ? "The browser said no to the microphone." : "The browser can’t listen just now."); };
    ear = e; mic.setAttribute("aria-pressed", "true"); $("span", mic).textContent = "Stop using my voice";
    note.textContent = "Your browser’s own speech service turns your voice into words. We never get it."; hints();
  };
}

/* ---- further down ---- */
/* Three speeds: each line fills as long as the thing takes. */
const lanes = $$("#lanes li");
lanes.forEach(li => $(".track i", li).addEventListener("animationend", () => li.classList.add("there")));
new IntersectionObserver(([e]) => lanes.forEach((li, i) => { li.classList.remove("run", "there"); if (e.isIntersecting) setTimeout(() => li.classList.add("run"), calm ? 0 : 250 + i * 350); }), {threshold: .6}).observe($("#lanes"));

/* They ask for an app, watch a film, and two hours later it is there. The evening can be dragged through. */
const tv = $("#tv"), range = $("#tvtime");
const BEGINS = [0, .12, .34, .68, .96], LINES = [[0, "“Build me an app for my reminders.”", "hear"], [.035, "On it. WHO is building it. Enjoy the film.", "done"], [.13, ""], [.36, "WHO asks: should a reminder make a sound?", "ask"], [.43, "“Yes, a soft one.”", "hear"], [.48, ""], [.96, "Your reminders app is ready. Want to see it?", "done"]];
let who = "Claude", playing = 0, was = 0;
function evening(t) {
  was = t; range.value = Math.round(t * 1000); tv.style.setProperty("--t", t.toFixed(4)); range.style.setProperty("--p", (t * 100).toFixed(2) + "%");
  const m = Math.round(20 * 60 + 14 + t * 137), time = `${m / 60 | 0}:${String(m % 60).padStart(2, "0")}`; $("#tvclock").textContent = time; range.setAttribute("aria-valuetext", time);
  let now = 0; BEGINS.forEach((b, i) => { if (t >= b) now = i; });
  $$("#tvsteps li").forEach((li, i) => { li.className = i < now || t >= .96 ? "done" : i === now ? "now" : ""; });
  let line = LINES[0]; for (const l of LINES) if (t >= l[0]) line = l;
  tv.classList.toggle("quiet", !line[1]);
  if (line[1]) { $("#tvwords").textContent = line[1].replace("WHO", who); $(".pill", tv).className = "pill is-" + line[2]; }
  tv.classList.toggle("ready", t >= .975); $("#tvwho").textContent = t >= .96 ? `${who} has finished` : `${who} is on it`;
}
function evenings(from = 0) {
  const me = ++playing, began = performance.now(), time = 16000 * (1 - from);
  requestAnimationFrame(function f(t) { if (me !== playing) return; const m = clamp((t - began) / time, 0, 1); evening(from + (1 - from) * m); if (m < 1) requestAnimationFrame(f); });
}
range.addEventListener("input", () => { playing++; evening(range.value / 1000); });
$("#tvagain").onclick = () => calm ? evening(0) : evenings(0);
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); if (!calm) evenings(0); } }, {threshold: .5}).observe(tv);
const whos = $$("#who button");
whos.forEach(b => { b.onclick = () => { whos.forEach(x => x.setAttribute("aria-pressed", x === b)); who = b.firstChild.textContent.trim(); pc.who(who); evening(was); }; });
evening(0);

/* Things to say: three rows that drift, and each says what happens. */
const says = $("#says"), lines = $$("#says > li"), does = $("#saydoes"), kinds = $$("#kinds button");
let lit = null, wallx = 0, way = 1, hover = false, drifting = false, before = 0;
lines.forEach(li => li.insertAdjacentHTML("beforeend", `<span class="vh">: ${li.dataset.does}</span>`));
function lay(kind) {
  const show = lines.filter(li => !kind || li.dataset.k === kind), n = show.length > 12 ? 3 : show.length > 5 ? 2 : 1;
  says.replaceChildren(); says.classList.add("drift");
  const rows = Array.from({length: n}, () => { const r = document.createElement("li"), u = document.createElement("ul"); r.className = "r"; r.setAttribute("role", "presentation"); r.append(u); says.append(r); return u; });
  show.forEach((li, i) => rows[i % n].append(li)); wallx = says.scrollLeft = 0; way = 1;
}
function point(li) { if (li === lit) return; lit?.classList.remove("on"); lit = li; li.classList.add("on"); does.textContent = li.dataset.does; }
says.addEventListener("pointerover", e => { const li = e.target.closest("li[data-does]"); if (li) point(li); });
says.addEventListener("click", e => { const li = e.target.closest("li[data-does]"); if (li) point(li); });
says.addEventListener("pointerenter", e => { hover = e.pointerType === "mouse"; }); says.addEventListener("pointerleave", () => { hover = false; });
says.addEventListener("scroll", () => { if (Math.abs(says.scrollLeft - wallx) > 2) wallx = says.scrollLeft; }, {passive: true});
says.addEventListener("touchstart", () => { drifting = false; }, {passive: true});
kinds.forEach(b => { b.onclick = () => { kinds.forEach(x => x.setAttribute("aria-pressed", x === b)); lay(b.dataset.k); }; });
function drift(t) {
  if (!drifting) return;
  const dt = Math.min(50, t - before), most = says.scrollWidth - says.clientWidth; before = t;
  if (!hover && !calm && most > 4) { wallx += way * dt * .03; if (wallx >= most) { wallx = most; way = -1; } else if (wallx <= 0) { wallx = 0; way = 1; } says.scrollLeft = wallx; }
  requestAnimationFrame(drift);
}
new IntersectionObserver(([e]) => { const on = e.isIntersecting; if (on && !drifting) { drifting = true; before = performance.now(); requestAnimationFrame(drift); } else if (!on) drifting = false; }).observe(says);
lay("");

/* Its name is theirs: whatever they type, the page says from then on. */
const NAME = /[^\p{L}\p{N} '’-]/gu;
$("#name").addEventListener("input", e => { const n = e.target.value.replace(NAME, "").trim().slice(0, 12) || "Sidekick"; $$("[data-n]").forEach(x => { x.textContent = n; }); pc.name(n); level5(shown); });
const looks = $$("#looks button");
looks.forEach(b => { b.onclick = () => { looks.forEach(x => x.setAttribute("aria-pressed", x === b)); $("#over").dataset.look = b.textContent.toLowerCase(); }; });

/* The real window, page by page. */
const shot = $("#shot"), picks = $$("#shots .pick button");
picks.forEach(b => { b.onclick = () => {
  picks.forEach(x => x.setAttribute("aria-pressed", x === b)); shot.classList.add("out");
  const next = new Image(); next.onload = next.onerror = () => { shot.src = next.src; shot.alt = `The Sidekick window, page ${b.textContent}`; $("#shotsays").textContent = b.dataset.says; shot.classList.remove("out"); };
  next.src = `app-${b.dataset.shot}.png`;
}; });

/* The tutorial: a bar for each level, and what is said in it. */
const LEVELS = [["First words", ["“Open Notepad.”", "“Write a shopping list: milk, eggs and coffee.”", "“What’s this?”", "“Set a timer for one minute.”"]],
  ["Make it yours", ["“I’ll call you NAME.”", "“Remember I like tea.”", "“Save this as NAME start.”", "“NAME start.”"]],
  ["Your whole PC", ["“Open YouTube on the left and Notepad on the right.”", "“Turn on dark mode.”", "“Find the last thing I downloaded.”", "“Get me Spotify.”"]],
  ["Errands", ["“What’s in the news today?”", "“Find a train from Leeds to London tomorrow, in the background.”", "“Find an umbrella under £15 and put it in my basket.”"]],
  ["Your team", ["“Get me T3 Code.”", "Sign in to the AI you use: Claude, ChatGPT or Gemini. No paid plan needed.", "“Make me a page that counts down to my birthday.”", "“How’s it going?”"]]];
const bars = $$("#game .bars button");
let shown = 0;
function level5(k) {
  shown = k; const [title, steps] = LEVELS[k], n = $("#name").value.replace(NAME, "").trim().slice(0, 12) || "Buddy";
  bars.forEach((b, i) => { b.setAttribute("aria-pressed", i === k); b.classList.toggle("lit", i <= k); });
  $("#levelname").textContent = title; $("#levelno").textContent = k === 4 ? "Level 5 of 5. All five bars lit." : `Level ${k + 1} of 5`;
  $("#levelsteps").replaceChildren(...steps.map(t => Object.assign(document.createElement("li"), {textContent: t.replace("NAME", n)})));
}
bars.forEach((b, i) => { b.onclick = () => level5(i); });
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); level5(0); } }, {threshold: .5}).observe($("#game"));

const ask = $("#ask"), verdict = (a, b) => { $("#verdict").textContent = a; $("#verdict2").textContent = b; ask.classList.add("turned"); setTimeout(() => $("#again").focus({preventScroll: true}), 340); };
$("[data-yes]", ask).onclick = () => verdict("Paid once.", "Never twice, even if you say it again.");
$("[data-no]", ask).onclick = () => verdict("Left alone.", "Nothing was paid, and it won’t try another way.");
$("#again").onclick = () => { ask.classList.remove("turned"); setTimeout(() => $("[data-no]", ask).focus({preventScroll: true}), 340); };

/* It wakes when it is held: with the mouse on it, a finger, or the key itself. */
const deaf = $("#deaf"), hear = on => deaf.classList.toggle("up", on && !calm);
deaf.addEventListener("pointerenter", () => hear(true)); ["pointerleave", "pointerup", "pointercancel"].forEach(n => deaf.addEventListener(n, e => { if (n === "pointerleave" || e.pointerType !== "mouse") hear(false); }));
addEventListener("keydown", e => { if (e.code === "ControlRight") hear(true); }); addEventListener("keyup", e => { if (e.code === "ControlRight") hear(false); });
const come = new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) return; come.unobserve(deaf); setTimeout(() => hear(true), 500); setTimeout(() => { if (!deaf.matches(":hover")) hear(false); }, 2300); }), {threshold: .25});
come.observe(deaf);

/* What it has learned can be deleted. Here it comes back. */
$$("#learned button").forEach(b => { b.onclick = async () => {
  const li = b.parentElement; li.classList.add("off"); await wait(calm ? 0 : 280); li.hidden = true;
  if ($$("#learned li:not([hidden])").length) return;
  await wait(1800); $$("#learned li").forEach(e => { e.hidden = false; }); await wait(30); $$("#learned li").forEach(e => e.classList.remove("off"));
}; });

/* The five bars at the end can be played like keys. */
const piano = $("#piano"), P = $$("i", piano).map((el, i) => ({el, i, x: 0, v: 0, g: 0}));
let strumming = false, mx = -1, then = 0;
const low = i => [.3, .52, .74, .52, .3][i];
P.forEach(p => { p.x = p.g = low(p.i); p.el.style.setProperty("--h", p.x); });
function run(t) {
  const dt = clamp((t - then) / 1000, .001, .03); then = t; let busy = 0;
  for (const p of P) {
    p.g = mx < 0 ? low(p.i) : clamp(low(p.i) * .55 + .72 * Math.exp(-((mx * 5 - .5 - p.i) ** 2) / .7), .1, .98);
    if (calm) { p.x = p.g; p.v = 0; } else { p.v += (190 * (p.g - p.x) - 13 * p.v) * dt; p.x += p.v * dt; }
    busy += Math.abs(p.g - p.x) + Math.abs(p.v) * .05; p.el.style.setProperty("--h", clamp(p.x, .04, 1).toFixed(4));
  }
  if (busy > .002) requestAnimationFrame(run); else strumming = false;
}
const strum = x => { mx = x; if (!strumming) { strumming = true; then = performance.now(); requestAnimationFrame(run); } };
piano.addEventListener("pointermove", e => strum(e.clientX / innerWidth)); piano.addEventListener("pointerleave", () => strum(-1));

/* The key lands. */
function land() { if (!calm && scrollY < 40) { s.lift = 2.1; s.ty = 2.4; s.tx = 1.05; s.h = [.02, .02, .02, .02, .02]; v.lift = -1; } }
measure(); hints(); learn(performance.now());
wake(); bar(); caption("Hold the key"); later();
document.fonts?.load("500 20px Inter").then(() => { if (up) key.print(); }).catch(() => {});
document.fonts?.ready.then(() => { measure(); at = -1; wake(); if (!held) caption(words.textContent, pill.className.replace("pill is-", "")); });

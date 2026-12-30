"use strict";
/* The screen on the desk: a small PC that does what the visitor says. Every window is real HTML, and a scene changes what is there,
   so one thing leads to the next as on a real PC: the train that was found can be shown, and then circled. Whoever wants to can use it with the mouse as well. Nothing here is a film. */
function makeDesk(screen, env) {
  const $ = (q, e = screen) => e.querySelector(q), $$ = (q, e = screen) => [...e.querySelectorAll(q)];
  const wins = $(".wins"), cap = $(".cap"), words = $("#capwords"), answer = $("#capanswer"), jobs = $(".jobs"), clock = $("#clock"), told = $("#capsays");
  const make = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const STOP = Symbol("stop"), BARS = "<i></i><i></i><i></i><i></i><i></i>";
  let run = 0, z = 10, question = null, asked = "", follow = null, turn = 0, who = "Claude", name = "Sidekick", dark = false, locked = false, rolling = 0, moving = 0, busy = false, away = 0;
  const step = ms => new Promise((ok, no) => { const me = run; setTimeout(() => me === run ? ok() : no(STOP), env.calm() ? Math.min(ms, 140) : ms); });

  /* What goes on in the background has a clock of its own and carries on, whatever else is said. What it has to tell waits until nobody is talking. */
  const aside = new Map();
  const pace = id => { const me = Symbol(id); aside.set(id, me); return ms => new Promise((ok, no) => { setTimeout(() => aside.get(id) === me ? ok() : no(STOP), env.calm() ? Math.min(ms, 140) : ms); }); };
  const beside = go => { go().catch(e => { if (e !== STOP) throw e; }); };
  async function tell(rest, text, then) { while (busy || question || cap.classList.contains("is-hear")) await rest(250); say(text); follow = then; env.changed(); }

  /* ---- the caption: resting dots, listening, a wave while it works, the mark when it is done, amber when a yes counts ---- */
  function say(text, state = "done", ask) {
    clearTimeout(away);
    cap.className = "pill cap is-" + state + (text ? "" : " bare"); answer.hidden = !ask;
    if (state !== "hear") { question = ask || null; asked = ask ? text : ""; if (text) told.textContent = text; }
    Move.caption(cap, words, text, state === "hear");
    if (state === "done" && !ask) away = setTimeout(() => { if (!busy && !question) cap.classList.add("away"); }, 6500);
  }

  /* ---- windows ---- */
  const WIDE = {full: [1, 1.6, 98, 96.8], left: [1, 1.6, 48.6, 96.8], right: [50.4, 1.6, 48.6, 96.8], back: [1, 1.6, 48.6, 96.8], fore: [50.4, 1.6, 48.6, 96.8], mid: [21, 7, 58, 84], corner: [63, 44, 35.6, 54], tall: [36, 3, 28, 94]};
  const SMALL = {full: [1.5, 1.6, 97, 96.8], left: [1.5, 1.6, 48, 96.8], right: [50.5, 1.6, 48, 96.8], back: [1.5, 1.6, 84, 66], fore: [17, 31, 81.5, 67.4], mid: [5, 6, 90, 86], corner: [34, 40, 64.5, 58.4], tall: [17, 3, 66, 94]};   // a phone: windows lie over each other, as on a small screen
  const slots = () => screen.clientWidth < 560 ? SMALL : WIDE;
  const NAME = {browser: "Browser", notes: "Notes", t3: "T3 Code", chat: "WhatsApp", music: "Music", files: "Downloads", app: "Reminders", pad: "Pad"};
  const APP = {
    browser: `<div class="tabs"></div><div class="url"></div><div class="pg"></div>`,
    notes: `<p class="ttl">Shopping</p><ul class="list"><li>Milk</li><li>Eggs</li><li>Coffee</li><li>Something for Mum</li></ul>`,
    t3: `<ul class="threads"></ul><div class="work"></div><p class="box">Ask for anything</p>`,
    chat: `<ul class="people"><li class="on"><b>Mum</b><span>Where are you?</span></li><li><b>Sam</b><span>See you at three</span></li><li><b>Five-a-side</b><span>Thursday is on</span></li></ul><div class="talk"><p>Are you coming for tea?</p><p class="me">Yes, on my way.</p><p>Where are you?</p></div>`,
    music: `<div class="cover">${BARS}</div><p class="ttl">Five Bars</p><p class="by">Sidekick</p><span class="line"><i></i></span>`,
    files: `<ul class="files"><li><i></i>holiday-photos.zip<span>4 Dec</span></li><li class="hit"><i></i>invoice-november.pdf<span>30 Nov</span></li><li><i></i>tickets-leeds.pdf<span>21 Nov</span></li><li><i></i>recipe.docx<span>12 Nov</span></li><li><i></i>cv-2026.docx<span>2 Nov</span></li></ul>`,
    app: `<p class="by">Today</p><ul class="todo"><li class="ok">Water the plants<span>8:00</span></li><li>Call Mum<span>18:00</span></li><li>Put the bins out<span>20:00</span></li></ul><p class="by">Tomorrow</p><ul class="todo"><li>Book the dentist<span>9:30</span></li><li>Pack for Leeds<span>19:00</span></li></ul>`,
  };
  const post = (who, what) => `<article><b>${who}</b><p>${what}</p></article>`;
  const PAGE = {
    ChatGPT: ["chatgpt.com", "gpt", `<p class="hello">Good morning.<br>What are we doing today?</p><p class="box">Ask anything</p>`],
    YouTube: ["youtube.com/watch", "yt", `<div class="vid plays"><div class="scene"><img src="film-sky.svg" alt=""><img class="moon" src="film-moon.svg" alt=""><img src="film-hills.svg" alt=""><img class="train" src="film-train.svg" alt=""><img src="film-front.svg" alt=""></div><i></i><span><b></b></span><em><u>3:12</u> / 10:00:00</em></div><p class="ttl">The night train, ten hours of it</p><p class="by">Quiet Hours · 1.2M views</p><ul class="next"><li><i></i><span>First light over the hills<small>8:41:00</small></span></li><li><i></i><span>Rain on a tin roof<small>3:00:00</small></span></li><li><i></i><span>A fire in the grate<small>12:05</small></span></li></ul>`],
    Trains: ["nationalrail.co.uk", "rail", `<p class="ttl">London King’s Cross to Leeds</p><p class="by">Wednesday 30 December, before noon</p><ul class="rows"><li><span>09:15</span><span>2 h 13 min</span><b>£32.00</b></li><li class="best"><span>10:20</span><span>2 h 09 min</span><b>£18.00</b></li><li><span>11:30</span><span>2 h 16 min</span><b>£24.00</b></li></ul>`],
    [SHOPS[1][0]]: ["hilltop.example/iphone-18-pro-max", "shop", (([n, m, up]) => `<p class="ttl">iPhone 18 Pro Max</p><p class="by">${n}</p><dl><div><dt>A month</dt><dd>${pounds(m)}</dd></div><div><dt>Upfront</dt><dd>${pounds(up)}</dd></div><div><dt>For</dt><dd>${MONTHS} months</dd></div></dl><p class="by">An example. There is no such shop.</p>`)(SHOPS[1])],
    X: ["x.com/home", "feed", [["Sam Taylor", "Fixed the shed door. Only took three years."], ["The Leeds Gazette", "Snow on the tops tonight. The trains are running."], ["Priya", "Made soup. Told everyone. Nobody asked."], ["Tom at the allotment", "Leeks are in. See you in spring."], ["Five-a-side", "Thursday is on. Bring a light shirt and a dark one."],
      ["Aunt Jo", "Who has my pie dish? I will find out."], ["Quiet Hours", "New video: the night train, ten hours of it."], ["Mia", "Three days to the holiday. Not counting. Counting."], ["Corner Bakery", "The last mince pies of the year. Then we rest."], ["Dad", "How do I turn this off"],
      ["The Weather", "Tomorrow: dry, bright and cold. A good day for a walk."], ["Sam Taylor", "The shed door has fallen off again."]].map(p => post(...p)).join("")],
  };
  const up = new Map();
  let tabs = [], threads = [{title: "Website", state: "Working, 12 min", by: "Claude", steps: ["Read your notes", "Built the first page", "Checking it on a phone"], at: 2}, {title: "Holiday photos", state: "Sorted", by: "Gemini", steps: ["Looked through 412 photos", "Made a folder for each trip"], at: 2}, {title: "Budget sheet", state: "Done", by: "Codex", steps: ["Added up the year"], at: 1}];
  const iconOf = app => $(`.tb [data-app="${app}"]`) || $(".job") || $(".tray .logo"), inFront = () => [...up].filter(([a]) => a !== "pad").sort((a, b) => b[1].style.zIndex - a[1].style.zIndex)[0]?.[0];
  const lights = () => { const front = inFront(); for (const i of $$(".tb [data-app]")) { i.classList.toggle("on", up.has(i.dataset.app)); i.classList.toggle("front", i.dataset.app === front); } };
  const raise = w => { w.style.zIndex = ++z; lights(); return w; };
  function place(w, slot) { const r = slots()[slot]; w.dataset.slot = slot; ["--x", "--y", "--w", "--h"].forEach((k, i) => w.style.setProperty(k, r[i])); return raise(w); }
  /* A window grows out of its icon, and goes back into it. */
  function atIcon(w, app) {
    const i = iconOf(app).getBoundingClientRect(), r = w.getBoundingClientRect(), k = screen.getBoundingClientRect().width / screen.offsetWidth || 1;
    return {opacity: 0, translate: `${((i.left + i.width / 2 - r.left - r.width / 2) / k).toFixed(1)}px ${((i.top + i.height / 2 - r.top - r.height / 2) / k).toFixed(1)}px`, scale: Math.max(i.width / r.width, .04).toFixed(3)};
  }
  const nod = app => { if (!env.calm()) iconOf(app)?.animate([{scale: "1"}, {scale: ".8"}, {scale: "1"}], Move.curve(.5, .5)); };
  function open(app, slot) {
    let w = up.get(app);
    if (w) { if (slot) place(w, slot); else raise(w); return w; }
    w = make(`<div class="w ${app}"><div class="wt"><b>${NAME[app]}</b><span class="wc"><i data-do="min"></i><i data-do="max"></i><i data-do="close"></i></span></div><div class="wb">${APP[app]}</div></div>`);
    wins.append(w); up.set(app, w); place(w, slot || "mid"); screen.classList.add("full"); nod(app); Move.from(w, atIcon(w, app), .5, .8);
    if (app === "t3") draw();
    return w;
  }
  function close(app) {
    const w = up.get(app); if (!w) return; up.delete(app); lights(); screen.classList.toggle("full", up.size > 0); if (app === "pad") { pad = that = null; w.style.pointerEvents = "none"; return Move.away(w, {opacity: 0, translate: "calc(12*var(--u)) 0"}, 160); } nod(app);
    if (env.calm()) return w.remove(); w.style.pointerEvents = "none"; w.animate([{}, atIcon(w, app)], {duration: 260, easing: "cubic-bezier(.5,0,.8,.3)", fill: "forwards"}).finished.then(() => w.remove(), () => w.remove());
  }
  const only = (...keep) => { for (const a of [...up.keys()]) if (!keep.includes(a)) close(a); };
  function browse(on, slot) {
    if (!tabs.includes(on)) tabs.push(on);
    const w = open("browser", slot || up.get("browser")?.dataset.slot || "full"), [url, kind, html] = PAGE[on], pg = $(".pg", w), same = pg.dataset.of === on;
    $(".tabs", w).innerHTML = tabs.map(t => t === on ? `<b data-tab="${t}">${t}</b>` : `<span data-tab="${t}">${t}</span>`).join("");
    $(".url", w).textContent = url; pg.className = "pg " + kind; pg.dataset.of = on; pg.innerHTML = html; pg.scrollTop = 0; moving++;
    if (!same) Move.from(pg, {opacity: 0, translate: "0 10px"}, .4, .9);
    return w;
  }
  /* ---- its own small screen (pad.js) ---- It stands on the right, in the middle of the height, and grows from there; where they have put it, the next thing comes as well. No window of theirs makes way for it, and none is taken away. */
  let pad = null, that = null;                                 // that: the shop that was spoken of last
  function stands(w, h) {
    const e = up.get("pad") || pad?.el; if (!e) return; const W = wins.offsetWidth, H = wins.offsetHeight, u = parseFloat(getComputedStyle(e).fontSize) / 14, pw = w * u / W * 100, ph = h * u / H * 100, x = parseFloat(e.style.getPropertyValue("--x")), y = parseFloat(e.style.getPropertyValue("--y")), was = e.sized; e.sized = [pw, ph];
    const right = was ? x + was[0] : 100 - 24 * u / W * 100, mid = was ? y + was[1] / 2 : 50; e.style.setProperty("--x", Move.clamp(was && x < 100 - right ? x : right - pw, .6, Math.max(.6, 99.4 - pw)).toFixed(2)); e.style.setProperty("--y", Move.clamp(mid - ph / 2, 1.2, Math.max(1.2, 98.8 - ph)).toFixed(2));
  }
  function shown() {
    if (pad) return pad; const w = make(`<div class="w pad" data-slot="free"></div>`); wins.append(w); up.set("pad", w); pad = makePad(w, {closed: () => { close("pad"); env.changed(); }, sized: stands}); screen.classList.add("full");
    Move.from(w, {opacity: 0, translate: "calc(12*var(--u)) 0"}, .4, .95); return pad;
  }
  const ON_PAD = ["flag", "phone", "second", "sum", "shut", "bigger", "lights", "tune", "stop", "yes", "no"];           // whoever goes on to something else has seen it

  /* The jobs on the left: the one in front has moved there, and the others made room. On the right how far it is, and what was asked and said. */
  function draw() {
    const w = up.get("t3"); if (!w) return;
    const list = $(".threads", w), work = $(".work", w), t = threads[0];
    Move.flip(() => list.children, () => list.replaceChildren(...threads.map((x, i) => { x.li ||= make("<li><b></b><span></span></li>"); x.li.className = i ? "" : "on"; $("b", x.li).textContent = x.title; $("span", x.li).textContent = x.state; return x.li; })));
    if (work.dataset.of !== t.title) {
      work.dataset.of = t.title; work.innerHTML = `<p class="ttl"></p><p class="by"></p><ol class="steps"></ol><div class="talks"></div>`; $(".steps", work).append(...t.steps.map(s => Object.assign(document.createElement("li"), {textContent: s})));
      for (const e of work.children) Move.from(e, {opacity: 0, translate: "0 8px"}, .4, .9);
    }
    $(".ttl", work).textContent = t.title; $(".by", work).textContent = t.by; $$(".steps li", work).forEach((li, i) => { li.className = i < t.at ? "done" : i === t.at ? "now" : ""; });
  }
  function thread(title, state, at) {
    let t = threads.find(x => x.title === title);
    if (!t) threads.push(t = {title, steps: ["Plan it", "Build the list", "Add the reminders", "Test it"]});
    Object.assign(t, {state, by: who, at}); threads = [t, ...threads.filter(x => x !== t)]; draw();
  }

  /* ---- with the mouse ---- Windows are taken at their title. At the left or right edge they take one half and the other window makes room, at the top all of it; anywhere else they stay where they are put. */
  const shade = make(`<div class="snap"></div>`); wins.append(shade);
  let took = null;
  const FREE = () => screen.clientWidth < 560 ? [74, 62] : [50, 70];
  function show(slot) {                                       // where it would go
    if (took.slot === slot) return; took.slot = slot; shade.classList.toggle("on", !!slot); if (slot) { shade.style.zIndex = took.w.style.zIndex - 1; ["--x", "--y", "--w", "--h"].forEach((k, i) => shade.style.setProperty(k, slots()[slot][i])); }
  }
  function follows() {
    if (!took?.on) return; const {w, W, H} = took, x = took.x - took.at * w.offsetWidth, y = took.y - took.deep;
    w.style.setProperty("--x", (x / W * 100).toFixed(2)); w.style.setProperty("--y", (y / H * 100).toFixed(2)); requestAnimationFrame(follows);
  }
  wins.addEventListener("pointerdown", e => {
    const w = e.target.closest(".w"); if (!w || e.button || took) return; raise(w); if (!e.target.closest(".wt,.ph") || e.target.closest("[data-do],[data-p]")) return;
    const o = wins.getBoundingClientRect(), r = w.getBoundingClientRect(); e.preventDefault(); wins.setPointerCapture(e.pointerId);
    took = {w, id: e.pointerId, on: false, left: o.left, top: o.top, W: o.width, H: o.height, x: e.clientX - o.left, y: e.clientY - o.top, x0: e.clientX, y0: e.clientY, at: (e.clientX - r.left) / r.width, deep: e.clientY - r.top, vx: 0, vy: 0, t: e.timeStamp, slot: null};
  });
  wins.addEventListener("pointermove", e => {
    if (took?.id !== e.pointerId) return; const x = e.clientX - took.left, y = e.clientY - took.top;
    if (!took.on) {
      if (Math.hypot(e.clientX - took.x0, e.clientY - took.y0) < 5) return; took.on = true; moving++; const [w, h] = FREE(), el = took.w; el.classList.add("held2");
      if (el.dataset.slot !== "free") { el.style.setProperty("--w", w); el.style.setProperty("--h", h); el.dataset.slot = "free"; } took.tilt = new Move.Spring(0, a => { el.style.rotate = a.toFixed(2) + "deg"; }, .35, .6); requestAnimationFrame(follows);
    }
    const dt = Math.max(e.timeStamp - took.t, 1); took.vx = took.vx * .6 + (x - took.x) / dt * .4; took.vy = took.vy * .6 + (y - took.y) / dt * .4; Object.assign(took, {x, y, t: e.timeStamp}); took.tilt.to(Move.clamp(took.vx * 1.6, -3, 3)); clearTimeout(took.still); took.still = setTimeout(() => took?.tilt?.to(0), 90);
    if (took.w !== up.get("pad")) show(x < took.W * .05 ? "left" : x > took.W * .95 ? "right" : y < took.H * .035 ? "full" : null);
  });
  function letGo(e) {
    if (took?.id !== e.pointerId) return; const t = took, {w, slot} = t; took = null; shade.classList.remove("on"); if (!t.on) return; clearTimeout(t.still); t.tilt.to(0); void w.offsetWidth; w.classList.remove("held2");
    if (slot) { const other = [...up.values()].filter(o => o !== w && o !== up.get("pad")).sort((a, b) => b.style.zIndex - a.style.zIndex)[0], half = slot === "left" ? "right" : "left"; if (slot !== "full" && other && other.dataset.slot !== half) place(other, half); place(w, slot); return; }
    const far = e.timeStamp - t.t > 80 ? 0 : 110, x = (t.x + t.vx * far - t.at * w.offsetWidth) / t.W * 100, y = (t.y + t.vy * far - t.deep) / t.H * 100, [fw, fh] = [w.offsetWidth / t.W * 100, 100];
    w.style.setProperty("--x", Move.clamp(x, -fw * .4, 100 - fw * .6).toFixed(2)); w.style.setProperty("--y", Move.clamp(y, .6, fh - 9).toFixed(2));
  }
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) wins.addEventListener(n, letGo);
  const whole = w => place(w, w.dataset.slot === "full" ? "mid" : "full");
  wins.addEventListener("dblclick", e => { const w = e.target.closest(".w"); if (w && e.target.closest(".wt") && !e.target.closest("[data-do]")) whole(w); });
  wins.addEventListener("click", e => {
    const w = e.target.closest(".w"), what = e.target.closest("[data-do]")?.dataset.do, tab = e.target.closest("[data-tab]")?.dataset.tab;
    if (what) { const app = [...up].find(([, v]) => v === w)?.[0]; if (what === "max") whole(w); else if (app) { if (app === "music") env.tune.stop(); close(app); } }
    else if (tab && PAGE[tab]) browse(tab);
    e.target.closest(".todo li")?.classList.toggle("ok"); e.target.closest(".vid")?.classList.toggle("plays");
  });
  $(".apps").addEventListener("click", e => {
    const app = e.target.closest("[data-app]")?.dataset.app; if (!app || locked) return; if (app === "start") { nod(app); return void play("start"); }
    if (!up.has(app)) { if (app === "browser") browse(tabs.at(-1) && PAGE[tabs.at(-1)] ? tabs.at(-1) : "YouTube", "mid"); else open(app, app === "music" ? "corner" : "mid"); } else if (inFront() === app) close(app); else { raise(up.get(app)); nod(app); }
  });
  /* The video goes on, and its watch with it. */
  let watched = 192;
  setInterval(() => { const v = $(".vid.plays"); if (!v || document.hidden || env.calm() || !env.seen()) return; watched++; Move.roll($("u", v), `${watched / 60 | 0}:${String(watched % 60).padStart(2, "0")}`, 1); }, 1000);

  /* ---- what goes on in the background stands in the corner until it is ready ---- */
  function job(id, title, note) {
    let j = $(`.job[data-id="${id}"]`);
    if (!j) { j = make(`<div class="job" data-id="${id}"><span class="logo" aria-hidden="true">${BARS}</span><p><b></b><small></small></p><button type="button" hidden>Show</button></div>`); Move.flip(() => jobs.children, () => jobs.append(j), {come: {opacity: 0, translate: "40px 0", scale: ".94"}}); }
    const b = $("button", j), set = t => Move.words($("small", j), t);
    $("b", j).textContent = title; set(note); j.classList.add("busy"); b.hidden = true;
    return {note: set, ready(t, then) { j.classList.remove("busy"); set(t); b.hidden = false; Move.from(b, {opacity: 0, scale: ".5"}, .42, .6); b.onclick = () => { aside.delete(id); play(then); }; }};
  }
  const mins = t => +t.slice(0, 2) * 60 + +t.slice(3);
  function roll(to, ms) {
    const from = mins(Move.read(clock)), end = mins(to), began = performance.now(), me = ++rolling, show = m => Move.roll(clock, `${String(m / 60 | 0).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
    if (env.calm()) return show(end);
    requestAnimationFrame(function f(t) { if (me !== rolling) return; const m = Math.min(1, (t - began) / ms); show(Math.round(from + (end - from) * m)); if (m < 1) requestAnimationFrame(f); });
  }
  function glide(pg) {
    const me = ++moving; let last = performance.now(), at = pg.scrollTop;                      // kept here: read back it is a whole number, and on a quick screen a step is less than half a pixel
    requestAnimationFrame(function f(t) { if (me !== moving || !pg.isConnected || env.calm()) return; if (!env.seen()) return void setTimeout(requestAnimationFrame, 400, f); if (Math.abs(pg.scrollTop - at) > 2) at = pg.scrollTop; at += Math.min(50, t - last) * .045; last = t; if (at + pg.clientHeight >= pg.scrollHeight - 1) at = 0; pg.scrollTop = at; requestAnimationFrame(f); });
    return me;
  }

  /* ---- what can be said ---- */
  let gliding = 0;
  const SCENES = {
    start: {say: () => `${name} start.`, hear: /\bstart\b|good morning/, async run() {
      only("browser", "t3"); await step(120);
      tabs = ["ChatGPT", "WhatsApp", "YouTube"]; browse("ChatGPT", "back"); await step(180); open("t3", "fore");
      say("Good morning.");
    }},
    side: {say: "YouTube left, notes right.", fast: true, hear: /youtube|side by side|left|right|notes/, async run() {
      only("browser", "notes"); browse("YouTube", "left"); open("notes", "right"); say("Done.");
    }},
    mum: {say: "Text Mum I’m running late.", hear: /mum|mom|text|message|late|whatsapp/, async run() {
      const w = open("chat", "mid"), talk = $(".talk", w); $$(".draft,.state", w).forEach(e => e.remove());
      await step(420);
      const d = make(`<p class="me draft"></p>`), st = make(`<small class="state">Not sent yet</small>`); talk.append(d);
      for (const c of "I’m running ten minutes late.") { d.textContent += c; await step(15); }
      talk.append(st);
      say("Send this to Mum?", "ask", yes => { if (yes) { d.classList.remove("draft"); st.textContent = "Sent"; say("Sent."); } else { st.textContent = "Kept as a draft"; say("Not sent."); } });
    }},
    train: {say: "Find me a train to Leeds.", hear: /train|leeds|ticket/, async run() {
      say("Looking. Carry on.");
      const j = job("train", "Train to Leeds", "Looking at three sites"), rest = pace("train");
      beside(async () => { await rest(1500); j.note("Comparing the prices"); await rest(1500); j.ready("10:20 for £18.00", "show"); await tell(rest, "Found one. 10:20 from King’s Cross, £18.", "show"); });
    }},
    show: {say: "Show me.", hear: /show|see it|open it/, async run() {
      browse("Trains", "full"); await step(420); $(".rows .best")?.classList.add("hit"); say("The cheapest one before noon."); follow = "circle";
    }},
    circle: {say: "Circle the cheapest.", hear: /circle|cheap|price/, async run() {
      if (!$(".rows")) { browse("Trains", "full"); await step(420); if (!$(".rows")) browse("Trains", "full"); }         // they may have gone to another tab meanwhile
      const b = $(".rows .best b"); $("svg", b)?.remove(); $(".rows .best").classList.add("hit");
      b.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 100 60" preserveAspectRatio="none"><path pathLength="1" d="M84 13C64 1 20 1 7 24S24 58 52 58 98 46 95 25 66 2 38 6"/></svg>`);
      await step(900); say("Circled, and copied for you to paste.");
    }},
    build: {say: "Build me a reminders app.", hear: /build|\bapp\b|remind|make me/, async run() {
      close("app"); say(`On it. ${who} is building it. Carry on.`);
      const j = job("build", "Reminders app", `${who} is planning it`), rest = pace("build"); thread("Reminders app", "Planning", 0);
      beside(async () => {
        let at = 0; for (const [note, time] of [["building the list", "20:52"], ["adding the reminders", "21:37"], ["testing it", "22:18"]]) { await rest(1150); j.note(`${who} is ${note}`); thread("Reminders app", note[0].toUpperCase() + note.slice(1), ++at); roll(time, 900); }
        await rest(1250); roll("22:31", 500); j.ready("Ready to look at", "app"); thread("Reminders app", "Ready to look at", 4);
        await tell(rest, "Your reminders app is ready. Want to see it?", "app");
      });
    }},
    app: {say: "Show me.", async run() { open("app", "tall"); await step(200); say("Here it is. Tick one off."); }},
    ask: {say: () => `Ask ${threads[0].by} how long it needs.`, hear: /how long|hows it going|how is it going|ask (claude|codex|gemini|deepseek)|ready yet/, async run() {
      const t = threads[0], over = t.at >= t.steps.length;
      if (!up.has("t3")) { browse("YouTube", "left"); await step(180); open("t3", "right"); await step(420); } else raise(up.get("t3"));
      say(`Asking ${t.by}.`, "think"); const w = up.get("t3") || open("t3", "right"), talks = $(".talks", w), rows = () => talks.children, put = html => { const m = make(html); Move.flip(rows, () => { talks.append(m); while (talks.children.length > 2) talks.firstElementChild.remove(); }, {come: {opacity: 0, translate: "0 16px", scale: ".92"}}); return m; };
      await step(260); put(`<p class="me">How long will it take?</p>`); await step(520);
      const a = put(`<p class="is-think">${`<span class="logo">${BARS}</span>`}</p>`); await step(1100); a.className = ""; a.textContent = over ? "It’s finished. You can look at it." : "About eight minutes. Two checks left."; Move.from(a, {opacity: .3, scale: ".96"}, .4, .7);
      say(over ? `${t.by} says it’s finished.` : `${t.by} says: about eight minutes.`);
    }},
    flag: {say: "Show me the flag of Japan.", hear: /flag|japan/, async run() {
      const p = shown(); that = null; if (p.sheet !== SHEETS.japan) { p.show(SHEETS.wait("Japan", "Looking for the flag of Japan")); say("Looking for the flag of Japan.", "think"); await step(720); p.show(SHEETS.japan); } say("The flag of Japan.");
    }},
    phone: {say: "Show me iPhone 18 Pro Max prices.", hear: /iphone|phone|month|price/, async run() {
      const p = shown(), names = SHOPS.map(s => s[0]); that = null; p.show(SHEETS.wait(SHEETS.phone.title, "Looking for shops that have it")); say("Looking at three shops.", "think"); await step(760);
      await p.fill(SHEETS.phone, names.map(n => `Looking at ${n}`), step); that = 2; follow = "second"; say(`${names[2]} is the cheapest, at ${pounds(SHOPS[2][1])} a month.`);
    }},
    second: {say: "The second one.", hear: /second|number two|the other one/, async run() {
      if (that === null) return say("Ask me for a list first, then say “the second one”.");
      const small = screen.clientWidth < 560; if (small) close("pad"); that = 1; browse(SHOPS[1][0], small ? "full" : "left"); follow = "sum"; say(`${SHOPS[1][0]}, ${pounds(SHOPS[1][1])} a month.`);
    }},
    sum: {say: "How much is that altogether?", hear: /altogether|in total|in all|how much/, async run() {
      if (that === null) return say("How much is what? Ask me for the prices first.");
      const i = that, [n, m, first] = SHOPS[i]; shown().show(SHEETS.whole(i)); that = i; follow = "shut"; say(`${pounds(m * MONTHS + first)} with ${n}.`);
    }},
    shut: {say: "Close it.", fast: true, hear: /^(ok |okay |now )?(close|hide|shut) (it|that|this|the pad|your pad)( now| please)?$/, async run() { if (pad) { close("pad"); say("Closed."); } else say("Nothing of mine is open."); }},
    bigger: {say: "Make it bigger.", fast: true, hear: /bigger|larger/, async run() { if (pad) { pad.size(1.25); say("Bigger."); } else say("Nothing of mine is open."); }},
    tune: {say: "Play something relaxing.", hear: /play|music|song|tune|relax/, async run() { open("music", "corner"); env.tune.play(); say("Playing."); follow = "stop"; }},
    stop: {say: "Stop.", fast: true, hear: /stop|pause|quiet|enough|silence/, async run() { const was = gliding === moving || env.tune.on; env.tune.stop(); moving++; say(was ? "Stopped." : "Nothing to stop."); }},
    invoice: {say: "Where’s my invoice?", hear: /invoice|file|where/, async run() { const w = open("files", "mid"); w.classList.remove("found"); await step(650); w.classList.add("found"); say("Found it, in Downloads."); }},
    lights: {say: () => dark ? "Turn the lights on." : "Turn the lights off.", fast: true, hear: /light|dark|night|bright/, async run() { dark = !dark; screen.classList.toggle("dark", dark); say(dark ? "Lights off." : "Lights on."); }},
    scroll: {say: "Scroll until I say stop.", hear: /scroll/, async run() {
      const pg = $(".pg", browse("X", "full")); await step(300);
      if (env.calm()) { pg.scrollTop += pg.clientHeight * .8; return say("One page down. With animations on, it goes on until you say stop."); }
      gliding = glide(pg); say("Scrolling. Say stop when you’ve had enough."); follow = "stop";
    }},
    close: {say: "Close everything and lock the PC.", hear: /close|lock|bye|good night/, async run() {
      env.tune.stop(); moving++; aside.clear(); rolling++; $$(".job").forEach(j => j.remove());
      for (const a of [...up.keys()]) { close(a); await step(110); }
      tabs = []; await step(380); for (const a of [...up.keys()]) close(a); locked = true; screen.classList.add("locked"); say("Locked. Good night.");
    }},
    yes: {say: "Yes.", fast: true, async run(q) { q ? q(true) : say("Nothing to say yes to."); }},
    no: {say: "No.", fast: true, async run(q) { q ? q(false) : say("All right."); }},
  };
  const ORDER = ["start", "flag", "side", "mum", "phone", "train", "build", "ask", "tune", "lights", "invoice", "scroll", "close"];
  /* The eight beside the key. What stands on the pad can be talked about, and then those sentences are among them. */
  const CHIPS = ["start", "flag", "mum", "train", "phone", "build", "ask", "tune"];
  const chips = () => { const all = [...CHIPS]; if (that !== null) all.splice(5, 2, "second", "sum"); if (pad) all[7] = "shut"; return all; };
  const label = id => { const s = SCENES[id].say; return typeof s === "function" ? s() : s; };
  const next = () => question ? "yes" : follow || ORDER[turn % ORDER.length];

  async function play(id) {
    const sc = SCENES[id]; if (!sc) return;
    const me = ++run, q = question; if (took?.on) { took.w.classList.remove("held2"); took.tilt.to(0); shade.classList.remove("on"); took = null; } question = null; follow = null; busy = true; answer.hidden = true; env.changed();
    try {
      if (pad && !ON_PAD.includes(id)) close("pad");
      if (locked) { locked = false; screen.classList.remove("locked"); Move.roll(clock, "20:14"); await step(380); }
      if (!sc.fast) { say("", "think"); await step(440); }
      await sc.run(q);
      if (ORDER.includes(id)) turn = ORDER.indexOf(id) + 1;
    } catch (e) { if (e !== STOP) { if (me === run) say("That went wrong. Say it again?"); throw e; } } finally { if (me === run) { busy = false; env.changed(); } }
  }
  /* Words of their own: the nearest thing this small PC can do. */
  function match(said) {
    const t = said.toLowerCase().replace(/[’']/g, "").trim();
    if (question && /^(yes|yeah|yep|ok|sure|send|do it)/.test(t)) return "yes";
    if (question && /^(no|nope|dont|stop|leave)/.test(t)) return "no";
    const own = ["shut", "bigger", "flag", "phone", "second", "sum"].find(id => SCENES[id].hear.test(t)); if (own && !(own === "phone" && $(".rows"))) return own;
    if (/show|see it|open it/.test(t)) return follow === "app" ? "app" : "show";
    return ["ask", "stop", "circle", "scroll", "close", "start", "mum", "train", "build", "tune", "invoice", "lights", "side"].find(id => SCENES[id].hear.test(t)) || null;
  }
  cap.addEventListener("click", e => { if (e.target.matches("[data-yes]")) play("yes"); if (e.target.matches("[data-no]")) play("no"); });

  return {
    play, next, label, match, chips,
    get busy() { return busy; },
    hear(text) { say(text ? `“${text}”` : "", "hear"); },
    unsaid() { if (question) say(asked, "ask", question); else { cap.classList.replace("is-hear", "is-rest"); cap.classList.add("away"); } },
    unheard() { say("I didn’t catch that."); },
    cant() { say("That one needs the real Sidekick."); },
    beat(levels) { const w = up.get("music"); if (w) $$(".cover i", w).forEach((e, i) => e.style.setProperty("--h", (.16 + .84 * levels[i]).toFixed(2))); },
    name(n) { name = n; env.changed(); },
    who(w) { who = w; for (const t of threads) if (t.at < t.steps.length) t.by = w; draw(); env.changed(); },
  };
}

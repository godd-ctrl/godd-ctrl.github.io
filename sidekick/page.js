"use strict";
/* Everything below the film. Each part stands by itself; how things move is in motion.js. */
{
const {Spring, roll, words: change, flip, choice, burst, press: works} = Move;
const changes = run => addEventListener("motion", run);                     // they have switched the animations on or off
const near = (el, run, at = .5) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); run(); } }, {threshold: at}).observe(el);
const make = (html, tag = "template") => { const t = document.createElement(tag); t.innerHTML = html; return t.content.firstElementChild; };
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
/* A caption says something: its bars show how it is meant, its words change, and it becomes as wide as they are. */
const tell = (pill, el, text, state = "done", plain) => { pill.className = pill.className.replace(/\bis-\w+/, "is-" + state); Move.caption(pill, el, text, plain); };

/* What is out of sight stands still. */
{ const eye = new IntersectionObserver(l => { for (const e of l) e.target.classList.toggle("unseen", !e.isIntersecting); }, {rootMargin: "60px"}); $$("main>*").forEach(s => eye.observe(s)); }

/* A soft piece follows the pointer from one thing to the next, and goes home to the one that counts. */
function follow(box, sel, home = () => null) {
  const lit = document.createElement("i"); lit.className = "lit"; lit.setAttribute("aria-hidden", "true"); box.prepend(lit); let on = false;
  const draw = () => { lit.style.transform = `translate(${s[0].at.toFixed(1)}px,${s[1].at.toFixed(1)}px)`; lit.style.width = s[2].at.toFixed(1) + "px"; lit.style.height = s[3].at.toFixed(1) + "px"; };
  const s = [0, 0, 0, 0].map(v => new Spring(v, () => draw(), .32, .84, .1));
  const to = el => {
    lit.style.opacity = el ? 1 : 0; if (!el) { on = false; return; }
    const o = box.getBoundingClientRect(), r = el.getBoundingClientRect(); [r.left - o.left, r.top - o.top, r.width, r.height].forEach((v, i) => on ? s[i].to(v) : s[i].set(v)); on = true;
  };
  box.addEventListener("pointerover", e => { const el = e.target.closest(sel); if (el && e.pointerType === "mouse") to(el); }); box.addEventListener("pointerleave", () => to(home()));
  return () => to(home());
}

/* ---- the bar at the top: where one is ---- */
{
  const links = $$("#nav a"), home = follow($("#nav"), "a", () => links.find(a => a.hasAttribute("aria-current"))), here = new Set();
  const eye = new IntersectionObserver(l => { for (const e of l) here[e.isIntersecting ? "add" : "delete"](e.target.id); for (const a of links) a.toggleAttribute("aria-current", here.has(a.hash.slice(1)) && !(a.hash === "#film" && where() < 3)); home(); }, {rootMargin: "-45% 0px -50%"});
  links.forEach(a => eye.observe($(a.hash))); let before = false;
  addEventListener("scroll", () => { const now = here.has("film") && where() >= 3; if (now !== before) { before = now; links[0].toggleAttribute("aria-current", now); home(); } }, {passive: true});
}

/* ---- three speeds ---- Each line fills as long as the thing takes, with a watch beside it. */
const LONG = [200, 1900];
const lanes = $$("#lanes li").slice(0, 2).map((li, i) => ({li, bar: $(".track i", li), watch: $("em b", li), n: 0, time: LONG[i]}));
function lane(l) {
  const me = ++l.n, began = performance.now(), show = m => { l.bar.style.transform = `scaleX(${m})`; roll(l.watch, (m * l.time / 1000).toFixed(1) + " s"); };
  if (calm) { show(1); return; }
  l.li.classList.remove("there"); show(0);
  requestAnimationFrame(function f(t) { if (me !== l.n) return; const m = clamp((t - began) / l.time, 0, 1); show(m); if (m < 1) requestAnimationFrame(f); else l.li.classList.add("there"); });
}
lanes.forEach(l => { $(".line", l.li).onclick = () => lane(l); });
near($("#lanes"), () => lanes.forEach((l, i) => setTimeout(lane, calm ? 0 : 250 + i * 420, l)), .5);

/* ---- the errand ---- The third thing takes its time, so it comes along: when its line leaves at the top, the name in the bar takes it over and says how far it is.
   Where the page is about paying, it is there, and asks. */
const errand = {on: false, up: false, given: false, step: -1, bar: $("#errand .track i"), track: $("#errand .track"), says: $("#errandsays"), mark: $("#mark"), brand: $(".brand"), show: $("#carry")};
const STEPS = [[0, "It’s looking at three sites. Read on, it comes along.", "Looking at three sites", "Looking"], [.42, "It’s comparing the prices.", "Comparing the prices", "Comparing"], [1, "Found one: 10:20 from King’s Cross, £18.00.", "10:20 for £18.00", "Found one"]];
function errandNow() {
  const {step, up, given} = errand, s = STEPS[Math.max(step, 0)], ready = step === 2;
  change(errand.says, s[1]);
  change(errand.mark, up && !given ? s[innerWidth < 560 ? 3 : 2] : "Sidekick"); errand.brand.classList.toggle("busy", up && !given && !ready); $("#carrysays").textContent = up && !given && ready ? s[1] : "";
  const offer = up && !given && ready; if (offer === errand.show.hidden) { errand.show.hidden = !offer; if (offer) Move.from(errand.show, {opacity: 0, scale: ".5"}, .42, .62, 120); $("#bar").classList.toggle("offers", offer); }
}
const above = () => !calm && errand.track.getBoundingClientRect().top < 56;
function errandGo() {
  if (errand.on && !errand.given && errand.step < 2) return;
  Object.assign(errand, {on: true, given: false, step: 0, up: above()}); const began = performance.now(), time = 21000, me = errand.n = (errand.n || 0) + 1; errandNow();
  if (calm) { errand.step = 2; errand.bar.style.transform = "none"; errandNow(); return; }
  requestAnimationFrame(function f(t) {
    if (me !== errand.n) return; const m = errand.step === 2 ? 1 : clamp((t - began) / time, 0, 1), p = m + .035 * Math.sin(m * 24) * (1 - m); errand.bar.style.transform = `scaleX(${clamp(.03 + .97 * p, 0, 1).toFixed(4)})`;
    const step = m >= 1 ? 2 : m >= STEPS[1][0] ? 1 : 0; if (step > errand.step) { errand.step = step; errandNow(); } if (m < 1) requestAnimationFrame(f); else errandNow();
  });
}
$("#errand .line").onclick = errandGo; near($("#errand"), errandGo, .9);
/* A spark flies from the end of the line to the mark in the bar, or back. */
function spark(up) {
  const r = errand.track.getBoundingClientRect(), l = $(".logo", errand.brand).getBoundingClientRect(), a = [r.left + r.width * .5, Math.max(r.top, 50)], b = [l.left + l.width / 2, l.top + l.height / 2], [from, to] = up ? [a, b] : [b, a];
  const s = document.createElement("i"); s.className = "spark"; document.body.append(s);
  s.animate([{transform: `translate(${from[0]}px,${from[1]}px) scale(1,.7)`, opacity: 0}, {transform: `translate(${from[0]}px,${from[1]}px) scale(1.6,.9)`, opacity: 1, offset: .12}, {transform: `translate(${to[0]}px,${to[1]}px) scale(.5,.6)`, opacity: 1}], {duration: 460, easing: "cubic-bezier(.6,0,.2,1)"}).finished.then(() => s.remove());
  if (up) setTimeout(() => $(".logo", errand.brand).animate([{scale: "1"}, {scale: "1.28"}, {scale: "1"}], {duration: 420, easing: "cubic-bezier(.3,0,.2,1)"}), 400);
}
addEventListener("scroll", () => {
  if (!errand.on || errand.given || calm) return; const up = above(); if (up === errand.up) return;
  errand.up = up; spark(up); setTimeout(errandNow, up ? 400 : 0);
}, {passive: true});
changes(() => { if (!errand.on || errand.given) return; errand.up = above(); if (calm) { errand.n++; errand.step = 2; errand.bar.style.transform = "none"; } errandNow(); });
errand.show.onclick = () => { const r = $("#ask").getBoundingClientRect(); scrollTo({top: scrollY + r.top - (innerHeight - r.height) / 2, behavior: calm ? "auto" : "smooth"}); };

/* ---- the evening ---- They ask for an app, watch a film, and two hours later it is there. It can be dragged through, asked back, and what comes out of it can be used. */
const tv = $("#tv"), range = $("#tvtime"), wave = $("#tvwave"), tvpill = $("#tvpill"), tvask = $("#tvask"), board = $$("#tvsteps li");
const EVENING = 137, BEGINS = [0, .12, .34, .68, .96];
let who = "Claude", playing = 0, was = -1, bell = true, answered = false, rolls = false, rest = null;       // rest: where the evening stood when it went out of sight
const LINES = () => [[0, "“Build me an app for my reminders.”", "hear"], [.035, `On it. ${who} is building it. Enjoy the film.`, "done"], [.13, ""], [.34, `${who} asks: should a reminder make a sound?`, "ask"], [.43, bell ? "“Yes, a soft one.”" : "“No, keep it quiet.”", "hear"], [.48, ""], [.96, "Your reminders app is ready. Have a go.", "done"]];
const wire = $$("#wire path");
function wires() {
  const t = tv.getBoundingClientRect(), p = tvpill.getBoundingClientRect(), b = $("#board").getBoundingClientRect(), x = p.left + p.width / 2 - t.left, y = p.bottom - t.top + 4, X = b.left + b.width * .5 - t.left, Y = b.top - t.top - 4, d = `M${x} ${y}C${x} ${y + (Y - y) * .75} ${X} ${Y - (Y - y) * .75} ${X} ${Y}`;
  wire.forEach(w => w.setAttribute("d", d));
}
/* The sound of the film as bars; around the handle they swell. */
const swell = new Spring(0, () => bars5(), .4, .7, .004); let hum = [], shownAt = 0;
function bars5() {
  const w = wave.clientWidth, h = wave.clientHeight, D = Math.min(devicePixelRatio || 1, 2); if (!w) return; if (wave.width !== Math.round(w * D)) { wave.width = Math.round(w * D); wave.height = Math.round(h * D); }
  const g = wave.getContext("2d"), n = Math.floor(w / 6), at = shownAt * w; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = "round"; g.lineWidth = 2.6;
  if (hum.length !== n) hum = Array.from({length: n}, (_, i) => .18 + .82 * Math.abs(Math.sin(i * .37) * .5 + Math.sin(i * .113 + 1) * .34 + Math.sin(i * 1.7) * .22) * (.55 + .45 * Math.sin(i * .041 + 2) ** 2));
  for (let i = 0; i < n; i++) { const x = (i + .5) * w / n, close = Math.exp(-(((x - at) / 34) ** 2)), k = Math.min(hum[i] * 10 * (1 + (.55 + swell.at * .85) * close * 1.5) + 1, h / 2 - 2); g.strokeStyle = x < at ? "#f5f5f7" : "#ffffff4a"; g.beginPath(); g.moveTo(x, h / 2 - k); g.lineTo(x, h / 2 + k); g.stroke(); }
}
range.addEventListener("pointerenter", () => swell.to(1)); range.addEventListener("pointerleave", () => swell.to(0));
new ResizeObserver(() => { bars5(); wires(); }).observe(tv);
function evening(t) {
  const before = was; was = t; range.value = Math.round(t * 1000); tv.style.setProperty("--t", t.toFixed(4)); shownAt = t; bars5();
  const m = Math.round(20 * 60 + 14 + t * EVENING), time = `${m / 60 | 0}:${String(m % 60).padStart(2, "0")}`; roll($("#tvclock"), time); range.setAttribute("aria-valuetext", time);
  let now = 0; BEGINS.forEach((b, i) => { if (t >= b) now = i; });
  board.forEach((li, i) => {
    li.className = i < now || t >= .96 ? "done" : i === now ? "now" : ""; const watch = $("time", li);
    if (watch) { const from = BEGINS[i] * EVENING, mins = Math.round(clamp(t * EVENING - from, 0, (BEGINS[i + 1] - BEGINS[i]) * EVENING)); roll(watch, mins + " min"); }
  });
  let line = LINES()[0]; for (const l of LINES()) if (t >= l[0]) line = l;
  const quiet = !line[1], ask = line[2] === "ask"; tv.classList.toggle("quiet", quiet);
  if (!quiet && Move.text($("#tvwords")) !== line[1] || tvask.hidden === ask) { tvask.hidden = !ask; tell(tvpill, $("#tvwords"), line[1] || Move.text($("#tvwords")), line[2] || "done"); wires(); }
  if (before >= 0 && t > before && t - before < .05) for (const [at, back] of [[.05, false], [.34, true], [.452, false], [.96, true]]) if (before < at && t >= at) Move.beam(wire[1], back);
  tv.classList.toggle("ready", t >= .975); $("#phone").inert = t < .975; $("#tvwho").textContent = t >= .96 ? `${who} has finished` : ask ? `${who} is waiting for you` : `${who} is on it`;
}
function evenings(from = 0) {
  const me = ++playing, time = 17000; let at = from, last = performance.now(), waits = 0; rolls = true; rest = null;
  requestAnimationFrame(function f(t) {
    if (me !== playing) return; const dt = Math.min(t - last, 60); last = t;
    if (at >= .36 && at < .43 && !answered) { waits += dt; if (waits > 3200) reply(true, me); else return requestAnimationFrame(f); }       // the question stands until it is answered, or for three seconds
    at = clamp(at + dt / time, 0, 1); evening(at); if (at < 1) requestAnimationFrame(f); else rolls = false;
  });
}
function reply(yes, me) { bell = yes; answered = true; list(); if (!me) { if (calm) evening(.44); else evenings(.43); } }
$("[data-yes]", tvask).onclick = () => reply(true); $("[data-no]", tvask).onclick = () => reply(false);
const hold = () => { playing++; rolls = false; rest = null; };
changes(() => { if (calm) hold(); });
range.addEventListener("input", () => { hold(); const t = range.value / 1000; evening(t); });
$("#tvagain").onclick = e => { answered = false; if (!calm) e.currentTarget.animate([{rotate: "0deg"}, {rotate: "-360deg"}], Move.curve(.6, .8)); calm ? evening(0) : evenings(0); };
near(tv, () => { if (!calm) evenings(0); }, .5);
new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (rest !== null) evenings(rest); } else if (rolls) { hold(); rest = was; } }).observe(tv);
choice($("#who"), b => { who = b.firstChild.textContent.trim(); pc.who(who); evening(Math.max(was, 0)); });
/* The app that was built. It works. */
const TODO = [["Water the plants", "8:00", true], ["Call Mum", "18:00"], ["Put the bins out", "20:00"], ["Book the dentist", "9:30"], ["Pack for Leeds", "19:00"]], MORE = [["Buy a card for Sam", "17:00"], ["Ring the plumber", "10:15"], ["Return the library books", "16:30"]];
const todo = $("#phonelist"), BELL = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a5 5 0 0 0-5 5v3.5L5.5 16h13L17 12.500V9a5 5 0 0 0-5-5zM10 19a2.200 2.200 0 0 0 4 0"/></svg>`;
function entry([what, at, ok]) {
  const li = make(`<li><button type="button" class="box2">${Move.TICK}</button><span></span><time></time><button type="button" class="grip"></button></li>`), box = $(".box2", li); $("span", li).textContent = li.dataset.name = what; $("time", li).textContent = at; $(".grip", li).setAttribute("aria-label", `Move: ${what}`);
  const set = on => { li.classList.toggle("ok", on); box.setAttribute("aria-label", `${what}, ${on ? "done" : "to do"}`); box.setAttribute("aria-pressed", on); }; box.onclick = () => { set(!li.classList.contains("ok")); if (!$$("li:not(.ok)", todo).length) { const r = todo.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + 40, 18); } }; set(!!ok); return li;
}
function list() { $$("li", todo).forEach(li => { $("svg.bell", li)?.remove(); if (bell) { const b = make(BELL); b.classList.add("bell"); $("time", li).before(b); } }); }
todo.append(...TODO.map(entry)); list(); Move.sort(todo);
$("#phonemore").onclick = () => { const next = MORE.shift(); if (!next) return; const li = entry(next); flip(() => todo.children, () => { todo.prepend(li); list(); if (todo.children.length > 6) todo.lastElementChild.remove(); }, {come: {opacity: 0, scale: ".8", translate: "0 -14px"}}); if (!MORE.length) $("#phonemore").hidden = true; };
evening(0);

/* ---- things to say ---- Three rows that drift, can be pushed, and each says what happens. */
const says = $("#says"), lines = $$("#says > li"), does = $("#saydoes"), ghosts = document.createElement("ul");
let pointed = null, wallx = 0, way = 1, hover = false, insight = false, finger = 0, drifting = false, before = 0, grab = null, speed = 0;
ghosts.className = "says ghosts"; ghosts.setAttribute("aria-hidden", "true"); says.after(ghosts);
lines.forEach(li => li.insertAdjacentHTML("beforeend", `<span class="vh">: ${li.dataset.does}</span>`));
function lay(kind) {
  const show = lines.filter(li => !kind || li.dataset.k === kind), n = Math.min(3, show.length);
  says.replaceChildren(); says.classList.add("drift");
  const rows = Array.from({length: n}, () => { const r = document.createElement("li"), u = document.createElement("ul"); r.className = "r"; r.setAttribute("role", "presentation"); r.append(u); says.append(r); return u; });
  show.forEach((li, i) => rows[i % n].append(li)); wallx = says.scrollLeft = 0; way = 1; speed = 0; drifts();
}
function point(li) { if (li === pointed) return; pointed?.classList.remove("on"); pointed = li; li.classList.add("on"); change(does, li.dataset.does); }
says.addEventListener("pointerover", e => { const li = e.target.closest("li[data-does]"); if (li && !grab?.on) point(li); });
says.addEventListener("click", e => { const li = e.target.closest("li[data-does]"); if (li) point(li); });
says.addEventListener("pointerenter", e => { hover = e.pointerType === "mouse"; }); says.addEventListener("pointerleave", () => { if (hover) { hover = false; drifts(); } });
says.addEventListener("scroll", () => { if (Math.abs(says.scrollLeft - wallx) > 2) wallx = says.scrollLeft; }, {passive: true});
/* A finger scrolls it as it likes; when it has been still for a while the wall goes on. */
says.addEventListener("touchstart", () => { clearTimeout(finger); finger = -1; drifting = false; }, {passive: true});
for (const n of ["touchend", "touchcancel"]) says.addEventListener(n, () => { clearTimeout(finger); finger = setTimeout(() => { finger = 0; drifts(); }, 2400); }, {passive: true});
says.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && !e.button) { grab = {id: e.pointerId, x: e.clientX, at: wallx, on: false, t: e.timeStamp}; speed = 0; } });
addEventListener("pointermove", e => {
  if (grab?.id !== e.pointerId) return; const by = grab.x - e.clientX; if (!grab.on && Math.abs(by) < 5) return; if (!grab.on) { grab.on = true; says.classList.add("grabbed"); }
  const next = clamp(grab.at + by, 0, says.scrollWidth - says.clientWidth), dt = Math.max(e.timeStamp - grab.t, 1); speed = speed * .6 + (next - wallx) / dt * .4; grab.t = e.timeStamp; wallx = says.scrollLeft = next;
}, {passive: true});
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => { if (grab?.id !== e.pointerId) return; if (grab.on) { says.classList.remove("grabbed"); if (e.timeStamp - grab.t > 90) speed = 0; if (speed) way = Math.sign(speed); } grab = null; drifts(); });
choice($("#kinds"), (b, same) => { if (!same) flip(() => $$("li[data-does]", says), () => lay(b.dataset.k), {quick: .55, damp: .84, step: 14, leave: ghosts}); });
/* It only runs while it is seen and there is something to move. */
function drifts() { const go = insight && !calm && !finger && !grab?.on && (!hover || !!speed) && says.scrollWidth - says.clientWidth > 4; if (go && !drifting) { drifting = true; before = performance.now(); requestAnimationFrame(drift); } else if (!go) drifting = false; }
function drift(t) {
  if (!drifting) return; if (calm || grab?.on || hover && !speed) { drifting = false; return; }
  const dt = Math.min(50, t - before), most = says.scrollWidth - says.clientWidth; before = t;
  if (most > 4) {
    if (Math.abs(speed) > .02) speed *= Math.exp(-dt / 480); else speed = 0;                      // a push runs out
    const step = speed ? speed * dt : hover ? 0 : way * dt * .03;
    if (step) { wallx += step; if (wallx >= most) { wallx = most; way = -1; speed *= -.35; } else if (wallx <= 0) { wallx = 0; way = 1; speed *= -.35; } says.scrollLeft = wallx; }
  }
  requestAnimationFrame(drift);
}
new IntersectionObserver(([e]) => { insight = e.isIntersecting; drifts(); }).observe(says); new ResizeObserver(drifts).observe(says); changes(drifts);
lay("");

/* ---- its own screen ---- What is said on the left comes up on the pad, and whatever is said next is meant the way a person would mean it. */
{
  const WANTS = [["Show me the flag of Japan.", "Looking for the flag of Japan", SHEETS.japan, "The flag of Japan.", "And France?", SHEETS.france, "The flag of France."],
    ["What’s the weather this week?", "Looking up the weather", SHEETS.weather(-1), "Dry and bright tomorrow, then rain on Friday.", "Which day is best for a walk?", SHEETS.weather(0), "Wednesday. It stays dry all day.", true],
    ["Show me the cheapest iPhone deal.", "Looking at three shops", SHEETS.phone, `Tin Can, at ${pounds(SHOPS[2][1])} a month.`, "How much is that altogether?", SHEETS.whole(2), `${pounds(SHOPS[2][1] * MONTHS + SHOPS[2][2])} with Tin Can.`],
    ["Show me what I spent this week.", "Adding it up", SHEETS.spent, "£214.60, a third of it on Saturday.", "And without Saturday?", SHEETS.rest, "£142.60."]];
  const list = $("#wants"), stand = $("#stand"), told = $("#told"), words = $("#toldwords"), el = $("#pad"), narrow = matchMedia("(max-width:599px)"); let turn = 0, mine = false; el.hidden = true;
  const shut = () => { turn++; if (Move.calm()) el.hidden = true; else el.animate([{opacity: 1, translate: "0 0"}, {opacity: 0, translate: "12px 0"}], {duration: 160, easing: "ease-in"}).finished.then(() => { el.hidden = true; }, () => {}); tell(told, words, "Closed. Say “show me”, and it’s back."); $("[aria-pressed=true]", list)?.focus({preventScroll: true}); };
  const pad = makePad(el, {links: true, focus: true, closed: shut, most: () => narrow.matches ? 330 : 640}); narrow.addEventListener("change", () => pad.again());
  /* `next`: it is what follows from the sentence before. */
  async function want(i, next) {
    const w = WANTS[i], [say, looks, sheet, answer] = next ? [w[4], "", w[5], w[6]] : w, me = ++turn, rest = async ms => { await wait(calm ? 0 : ms); if (me !== turn) throw turn; };
    flip(() => $$("li", list), () => $$("li", list).forEach((li, k) => { const [a, b] = li.children; a.setAttribute("aria-pressed", k === i && !next); b.setAttribute("aria-pressed", k === i && !!next); b.hidden = k !== i; }), {quick: .5});
    try {
      tell(told, words, `“${say}”`, "hear"); await rest(560); const come = el.hidden; if (come) { el.getAnimations().forEach(a => a.cancel()); el.hidden = false; }
      if (!next) { pad.show(SHEETS.wait(sheet.title, looks)); if (come) Move.from(el, {opacity: 0, translate: "12px 0"}, .4, .95); tell(told, words, looks + ".", "think"); await rest(680); } else { tell(told, words, `“${say}”`, "think"); await rest(420); if (come) Move.from(el, {opacity: 0, translate: "12px 0"}, .4, .95); }
      pad.show(sheet, {same: next && w[7]}); tell(told, words, answer); $("#toldsays").textContent = mine ? answer : "";
    } catch (e) { if (typeof e !== "number") throw e; }
  }
  WANTS.forEach((w, i) => { const li = make(`<li><button type="button" aria-pressed="false">“${w[0]}”</button><button type="button" class="then" aria-pressed="false" hidden>“${w[4]}”</button></li>`); [...li.children].forEach((b, k) => { b.onclick = () => { mine = true; want(i, !!k); }; }); list.append(li); });
  near(stand, () => { if (!mine) want(0); }, .45);
}

/* ---- what it points at ---- A lens over a picture, and Sidekick says what lies under it. Places are in the measures of the picture (1400 x 700). */
const stage = $("#stage"), pane = $("#lens"), seen = $("#seen"), seenwords = $("#seenwords"), poster = $(".poster");
const THINGS = [["sun", 905, 318, 88, 88, "What’s that?", "The sun, a few minutes after it came up."], ["birds", 1022, 168, 78, 44, "What are those?", "Birds, four of them. Too far away to say which."], ["train", 286, 440, 240, 20, "Where’s this going?", "Into the hill. It’s a night train with five coaches."],
  ["bridge", 270, 500, 330, 42, "What do you call this?", "A viaduct. That’s a bridge on arches."], ["hill", 640, 372, 260, 52, "Is that far?", "A few miles, I’d say. It’s paler than the hills in front."], ["dark", 0, 0, 0, 0, "Why is it dark down here?", "The sun is still low, and the hill is in its own shadow."], ["sky", 0, 0, 0, 0, "What colour is this?", "Between blue and violet. Some call it periwinkle."]];
const TITLE = ["title", 0, 0, 0, 0, "Say that in French.", "“Le train de nuit.”"];
let thing = "", asking = 0, touring = 0, toured = false;
const glide = {x: new Spring(0, () => bend(), .3, .74, .05), y: new Spring(0, () => bend(), .3, .74, .05)};
function bend() {                                             // it is a drop: the faster, the longer
  const {x, y} = glide, v = Math.hypot(x.v, y.v), a = Math.atan2(y.v, x.v), s = Math.min(v / 5200, .2);
  pane.style.transform = `translate(${x.at.toFixed(1)}px,${y.at.toFixed(1)}px)` + (s > .004 ? ` rotate(${a.toFixed(3)}rad) scale(${(1 + s).toFixed(3)},${(1 - s * .75).toFixed(3)}) rotate(${(-a).toFixed(3)}rad)` : "");
}
const cover = () => { const w = stage.clientWidth, h = stage.clientHeight, k = Math.max(w / 1400, h / 700); return {w, h, k, x: (w - 1400 * k) / 2, y: (h - 700 * k) / 2}; };
function under(x, y) {
  const s = stage.getBoundingClientRect(), p = poster.getBoundingClientRect(); if (x < p.right - s.left && x > p.left - s.left - 8 && y < p.bottom - s.top && y > p.top - s.top) return TITLE;
  const c = cover(), px = (x - c.x) / c.k, py = (y - c.y) / c.k; return THINGS.find(t => t[3] && Math.abs(px - t[1]) < t[3] && Math.abs(py - t[2]) < t[4]) || THINGS[py > 470 ? 5 : 6];
}
async function look(x, y, wait0 = 150, t = under(x, y)) {
  glide.x.to(x); glide.y.to(y); if (t[0] === thing) return; thing = t[0]; const me = ++asking;
  await wait(calm ? 0 : wait0); if (me !== asking) return; tell(seen, seenwords, `“${t[5]}”`, "hear");
  await wait(calm ? 0 : 620); if (me !== asking) return; tell(seen, seenwords, t[6], "done"); if (toured) $("#seensays").textContent = `${t[5]} ${t[6]}`;
}
const spot = t => { const c = cover(); if (t === TITLE) { const s = stage.getBoundingClientRect(), p = poster.getBoundingClientRect(); return [p.left - s.left + p.width * .62, p.top - s.top + p.height * .42]; } return [clamp(c.x + t[1] * c.k, 60, c.w - 60), c.y + t[2] * c.k]; };
{
  const ALL = [TITLE, ...THINGS.slice(0, 5)], place = () => { $$("#spots button").forEach((b, i) => { const [x, y] = spot(ALL[i]); b.style.left = x + "px"; b.style.top = y + "px"; }); };
  for (const t of ALL) { const b = make(`<button type="button"></button>`); b.setAttribute("aria-label", t[5]); b.onfocus = b.onclick = () => { toured = true; thing = ""; look(...spot(t), 0, t); }; $("#spots").append(b); }
  const at = e => { const s = stage.getBoundingClientRect(); return [e.clientX - s.left, e.clientY - s.top]; };
  stage.addEventListener("pointermove", e => { toured = true; look(...at(e)); }); stage.addEventListener("pointerdown", e => { toured = true; look(...at(e), 0); });
  new ResizeObserver(() => { place(); if (!toured) { const [x, y] = spot(TITLE); glide.x.set(x); glide.y.set(y); } }).observe(stage);
  Move.glass(pane, {edge: 66, strength: 42});
  /* Until somebody takes the lens it goes for a walk by itself. */
  new IntersectionObserver(async ([e]) => {
    const me = ++touring; if (!e.isIntersecting || toured) return; const walk = [TITLE, THINGS[0], THINGS[2], THINGS[1], THINGS[3]];
    for (let i = 0; me === touring && !toured; i++) { const t = walk[i % walk.length]; look(...spot(t), i ? 420 : 100, t); await wait(3600); if (calm) return; }
  }, {threshold: .55}).observe(stage);
}

/* ---- yours ---- Its name: whatever they type, the page says from then on. */
const NAME = /[^\p{L}\p{N} '’-]/gu, field = $("#name"), named = () => field.value.replace(NAME, "").trim().slice(0, 12);
let panel = null;
function rename(from) {
  const n = named() || "Sidekick"; $$("[data-n]").forEach(x => { x.textContent = n; }); pc.name(n); level(shown, true); if (from !== "panel") panel?.name(n);
  tell($("#hail"), $("#hail span:not(.logo)"), `“${n} start.”`, "done", from === "typing"); if (!dawn) tell(startgo, startwords, `“${n} start.”`, "done", true);
}
$("#hail").classList.add("is-done"); field.addEventListener("input", () => rename("typing"));

/* Its look, and where it stands: it can be taken and put somewhere else, and it does what the sentences say. */
const over = $("#over"), wear = $("#wear"), wearwords = $("#wearwords"), lookers = $("#looks");
const held2 = {ax: .5, ay: 1, x: new Spring(0, () => hang(), .42, .74, .05), y: new Spring(0, () => hang(), .42, .74, .05), size: new Spring(1, () => hang(), .5, .6, .001)};
function hang() { const {ax, ay, x, y, size} = held2; wear.style.left = `calc(${ax * 100}% + ${(1 - 2 * ax) * 20}px)`; wear.style.top = `calc(${ay * 100}% + ${(1 - 2 * ay) * 20}px)`; wear.style.transformOrigin = `${ax * 100}% ${ay * 100}%`; wear.style.transform = `translate(calc(${-ax * 100}% + ${x.at.toFixed(1)}px),calc(${-ay * 100}% + ${y.at.toFixed(1)}px)) scale(${size.at.toFixed(3)})`; }
function anchor(ax, ay, vx = 0, vy = 0) { const a = wear.getBoundingClientRect(); Object.assign(held2, {ax, ay}); held2.x.set(0); held2.y.set(0); const b = wear.getBoundingClientRect(); for (const [s, d, v] of [[held2.x, a.left - b.left, vx], [held2.y, a.top - b.top, vy]]) { s.set(d); s.v = v; s.to(0); } }
hang();
const styles = choice(lookers, b => { over.dataset.look = b.textContent.toLowerCase(); });
{
  let d = null;
  wear.addEventListener("pointerdown", e => { if (e.button || d) return; e.preventDefault(); wear.setPointerCapture(e.pointerId); d = {id: e.pointerId, x: e.clientX - held2.x.at, y: e.clientY - held2.y.at, px: e.clientX, py: e.clientY, t: e.timeStamp, vx: 0, vy: 0, far: 0}; });
  wear.addEventListener("pointermove", e => { if (d?.id !== e.pointerId) return; const dt = Math.max(e.timeStamp - d.t, 1) / 1000; d.vx = d.vx * .5 + (e.clientX - d.px) / dt * .5; d.vy = d.vy * .5 + (e.clientY - d.py) / dt * .5; d.far += Math.abs(e.clientX - d.px) + Math.abs(e.clientY - d.py); Object.assign(d, {px: e.clientX, py: e.clientY, t: e.timeStamp}); held2.x.set(e.clientX - d.x); held2.y.set(e.clientY - d.y); });
  const end = e => {
    if (d?.id !== e.pointerId) return; const c = d; d = null; if (c.far < 6) return; if (e.timeStamp - c.t > 80) c.vx = c.vy = 0;
    const o = over.getBoundingClientRect(), r = wear.getBoundingClientRect(), x = r.left + r.width / 2 + c.vx * .12 - o.left, y = r.top + r.height / 2 + c.vy * .12 - o.top, ax = x < o.width * .32 ? 0 : x > o.width * .68 ? 1 : .5, ay = y < o.height * .5 ? 0 : 1;
    anchor(ax, ay, c.vx, c.vy); tell(wear, wearwords, "I’ll stay here.");
  };
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) wear.addEventListener(n, end);
}
$$("#wishes button").forEach(b => { b.onclick = async () => {
  const me = wear.n = (wear.n || 0) + 1; tell(wear, wearwords, b.textContent, "hear"); await wait(calm ? 200 : 900); if (me !== wear.n) return;
  const wish = b.dataset.wish; if (wish === "bigger") { const big = held2.size.goal > 1.2; held2.size.to(big ? 1 : 1.36); tell(wear, wearwords, big ? "Back to normal." : "Bigger."); } else if (wish === "top") { anchor(.5, 0); tell(wear, wearwords, "Up here."); } else { styles.pick(styles.all[4]); over.dataset.look = "subtitles"; anchor(.5, 1); tell(wear, wearwords, "Like this."); }
}; });

/* The morning: programs are put onto two screens, make room for each other, and come at one sentence. */
const startgo = $("#startgo"), startwords = $("#startwords"), start = $("#start"), mons = $$(".mon", start);
const APPS = [["ChatGPT", "M12 4.500a7.500 7.500 0 1 0 3.600 14.100l3.900.900-.900-3.900A7.500 7.500 0 0 0 12 4.500zM9 10.500h6M9 13.500h4"], ["WhatsApp", "M4 6.500A2.500 2.500 0 0 1 6.500 4h11A2.500 2.500 0 0 1 20 6.500v7a2.500 2.500 0 0 1-2.500 2.500H11l-5 4v-4a2 2 0 0 1-2-2z"], ["YouTube", "M6 5.500h12A2.500 2.500 0 0 1 20.500 8v8a2.500 2.500 0 0 1-2.500 2.500H6A2.500 2.500 0 0 1 3.500 16V8A2.500 2.500 0 0 1 6 5.500zM10.300 9.300v5.400l4.500-2.700z"], ["T3 Code", "M6 4.500h12a2.500 2.500 0 0 1 2.500 2.500v10a2.500 2.500 0 0 1-2.500 2.500H6A2.500 2.500 0 0 1 3.500 17V7A2.500 2.500 0 0 1 6 4.500zM7.500 9.500l3 2.500-3 2.500M12.500 15h4"], ["Notes", "M6 3.500h9l3.500 3.500v13.500H6zM9 11h6.500M9 14.500h6.500M9 7.500h3"], ["Email", "M5.500 5.500h13A2 2 0 0 1 20.500 7.500v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zM4 7l8 6 8-6"], ["Music", "M9.500 17.500V5.500l9-2v11.500M9.500 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM18.500 15a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z"]];
const on = [[0, 1], [3]]; let dawn = 0, hand = null;
$("#shelf").append(...APPS.map(() => document.createElement("i")));
const things = APPS.map(([n, d], i) => {
  const el = make(`<button type="button" class="thing">${icon(d)}<b></b></button>`), t = {i, n, el, s: {}, gone: false}; $("b", el).textContent = n; $("#things").append(el);
  const draw = () => { const {x, y, w, h} = t.s; if (!h) return; el.style.transform = `translate(${x.at.toFixed(1)}px,${y.at.toFixed(1)}px)`; el.style.width = Math.max(w.at, 0).toFixed(1) + "px"; el.style.height = Math.max(h.at, 0).toFixed(1) + "px"; };
  for (const k of ["x", "y", "w", "h"]) t.s[k] = new Spring(0, draw, .46, .76, .05); return t;
});
const box = el => { const o = start.getBoundingClientRect(), r = el.getBoundingClientRect(); return {x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height}; };
/* How windows share a screen: one alone, two side by side, a half and two quarters, four quarters. */
function parts(r, n) {
  const p = Math.max(5, r.w * .022), g = p * .8, X = r.x + p, Y = r.y + p, W = r.w - 2 * p, H = r.h - 2 * p, w = (W - g) / 2, h = (H - g) / 2, right = X + w + g, low = Y + h + g;
  return n < 2 ? [{x: X, y: Y, w: W, h: H}] : n === 2 ? [{x: X, y: Y, w, h: H}, {x: right, y: Y, w, h: H}] : n === 3 ? [{x: X, y: Y, w, h: H}, {x: right, y: Y, w, h}, {x: right, y: low, w, h}] : [{x: X, y: Y, w, h}, {x: right, y: Y, w, h}, {x: X, y: low, w, h}, {x: right, y: low, w, h}];
}
const mine = i => on.findIndex(l => l.includes(i));
function arrange(still) {
  const slots = $$("#shelf i"), at = new Map(); on.forEach((l, m) => { const p = parts(box(mons[m]), l.length); l.forEach((i, k) => at.set(i, p[k])); });
  for (const t of things) {
    if (hand?.t === t && hand.on) continue; const m = mine(t.i), r = at.get(t.i) || box(slots[t.i]); t.el.style.borderRadius = m < 0 ? "16px" : "9px"; t.el.setAttribute("aria-label", `${t.n}, ${m < 0 ? "not on a screen" : m ? "on the right screen" : "on the left screen"}`);
    if (t.gone) continue; for (const k in r) still ? t.s[k].set(r[k]) : t.s[k].feel(.46, .76).to(r[k]);
  }
}
const toggle = t => { const m = mine(t.i); if (m < 0) { const l = on[0].length <= on[1].length ? on[0] : on[1]; if (l.length < 4) l.push(t.i); } else on[m].splice(on[m].indexOf(t.i), 1); arrange(); };
for (const t of things) {
  t.el.addEventListener("pointerdown", e => { if (e.button || dawn || hand) return; t.el.setPointerCapture(e.pointerId); hand = {t, id: e.pointerId, on: false, x: e.clientX, y: e.clientY}; });
  t.el.addEventListener("pointermove", e => {
    if (hand?.t !== t || hand.id !== e.pointerId) return; if (!hand.on) { if (Math.hypot(e.clientX - hand.x, e.clientY - hand.y) < 5) return; hand.on = true; t.el.classList.add("held"); hand.tilt = new Spring(0, a => { t.el.style.rotate = a.toFixed(2) + "deg"; }, .3, .6); t.s.w.feel(.3, .8).to(112); t.s.h.feel(.3, .8).to(84); }
    const o = start.getBoundingClientRect(), x = e.clientX - o.left, y = e.clientY - o.top; t.s.x.feel(.13, .95).to(x - 56); t.s.y.feel(.13, .95).to(y - 42); hand.tilt.to(clamp((e.movementX || 0) * .55, -9, 9)); clearTimeout(hand.still); hand.still = setTimeout(() => hand?.tilt?.to(0), 80);
    const m = mons.findIndex(q => { const r = box(q); return x > r.x - 14 && x < r.x + r.w + 14 && y > r.y - 14 && y < r.y + r.h + 14; }), l = on.map(q => q.filter(i => i !== t.i));
    if (m >= 0 && l[m].length < 4) { const p = parts(box(mons[m]), l[m].length + 1); let best = 0, d = 1e9; p.forEach((r, k) => { const far = Math.hypot(r.x + r.w / 2 - x, r.y + r.h / 2 - y); if (far < d) { d = far; best = k; } }); l[m].splice(best, 0, t.i); }
    mons.forEach((q, k) => q.classList.toggle("near", k === m)); if (String(l) !== String(on) || l[0].length !== on[0].length) { on[0] = l[0]; on[1] = l[1]; arrange(); }
  });
  const end = e => { if (hand?.t !== t || hand.id !== e.pointerId) return; const c = hand; hand = null; clearTimeout(c.still); mons.forEach(q => q.classList.remove("near")); if (c.on) { c.tilt.to(0); setTimeout(() => t.el.classList.remove("held"), 260); arrange(); t.quiet = performance.now(); } };
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) t.el.addEventListener(n, end);
  t.el.addEventListener("click", () => { if (performance.now() - (t.quiet || 0) > 250 && !dawn) toggle(t); });
}
startgo.onclick = async () => {
  if (dawn) return; const me = dawn = 1, all = [...on[0], ...on[1]].map(i => things[i]), say = `“${named() || "Sidekick"} start.”`, ms = t => wait(calm ? 0 : t);
  if (!all.length) { tell(startgo, startwords, "Put something on a screen first."); await wait(1900); tell(startgo, startwords, say); dawn = 0; return; }
  tell(startgo, startwords, say, "hear");
  for (const t of all) { const r = box(mons[mine(t.i)]); t.gone = true; t.s.w.to(26); t.s.h.to(8); t.s.x.to(r.x + r.w / 2 - 13); t.s.y.to(r.y + r.h - 14); t.el.animate([{opacity: 1}, {opacity: 0}], {duration: calm ? 0 : 260, delay: calm ? 0 : 120, fill: "forwards"}); }
  await ms(900); tell(startgo, startwords, "Good morning.");
  for (const t of all) { t.gone = false; t.el.getAnimations().forEach(a => a.cancel()); Move.from(t.el, {opacity: 0}, .3, 1); arrange(); await ms(170); }
  await wait(2400); tell(startgo, startwords, `“${named() || "Sidekick"} start.”`); dawn = 0;
};
new ResizeObserver(() => arrange(true)).observe(start);

/* ---- the settings window, live ---- */
if (typeof makePanel === "function") panel = makePanel($("#panel"), {name: "Sidekick", renamed: n => { field.value = n === "Sidekick" ? "" : n; rename("panel"); }, movement: Math.max(0, ["", "on", "off"].indexOf(Motion.get() || "")), moves: n => { Motion.set(["", "on", "off"][n]); settle(); }});       // its switch for animations is the one of this page
changes(() => panel?.movement(Math.max(0, ["", "on", "off"].indexOf(Motion.get() || ""))));

/* ---- the tutorial ---- A bar for each level; every sentence that is said lifts it, and when it is full the next one opens. */
const LEVELS = [["First words", ["“Open Notepad.”", "“Write a shopping list: milk, eggs and coffee.”", "“What’s this?”", "“Set a timer for one minute.”"]],
  ["Make it yours", ["“I’ll call you NAME.”", "“Remember I like tea.”", "“Save this as NAME start.”", "“NAME start.”"]],
  ["Your whole PC", ["“Open YouTube on the left and Notepad on the right.”", "“Turn on dark mode.”", "“Find the last thing I downloaded.”", "“Get me Spotify.”"]],
  ["Errands", ["“What’s in the news today?”", "“Show me the flag of Japan.”", "“Close it.”", "“Find a train from Leeds to London tomorrow, in the background.”", "“Find an umbrella under £15 and put it in my basket.”"]],
  ["Your team", ["“Get me T3 Code.”", "Sign in to the AI you use: Claude, ChatGPT or Gemini. No paid plan needed.", "“Make me a page that counts down to my birthday.”", "“How’s it going?”"]]];
const tubes = $$("#game .bars button"), done = LEVELS.map(() => new Set()), steps = $("#levelsteps");
const fill = tubes.map(b => new Spring(0, v => { $("i", b).style.transform = `translateY(${(clamp(1 - v, 0, 1) * 101.2).toFixed(2)}%)`; }, .62, .52, .001));
let shown = -1, leading = 0;
function level(k, names) {
  if (k < 0) return; const n = named() || "Buddy", text = t => t.replaceAll("NAME", n); if (names) { $$("button>span:first-child", steps).forEach((s, i) => { s.textContent = text(LEVELS[k][1][i]); }); return; }
  const was = shown; shown = k; const [title, all] = LEVELS[k]; tubes.forEach((b, i) => b.setAttribute("aria-pressed", i === k)); change($("#levelname"), title); roll($("#levelno"), `Level ${k + 1} of 5`);
  flip(() => steps.children, () => steps.replaceChildren(...all.map((t, i) => {
    const li = make(`<li><button type="button"><span></span><span class="dot">${Move.TICK}</span></button></li>`), b = $("button", li); $("span", b).textContent = text(t); b.setAttribute("aria-pressed", done[k].has(i)); b.onclick = () => said2(k, i, b); return li;
  })), {come: {opacity: 0, translate: `${k >= was ? 22 : -22}px 0`}, step: 45, quick: .5});
}
function said2(k, i, b) {
  if (done[k].has(i)) return; done[k].add(i); b.setAttribute("aria-pressed", "true"); const all = LEVELS[k][1].length; fill[k].to(done[k].size / all); if (done[k].size < all) return;
  const r = tubes[k].getBoundingClientRect(), me = ++leading; setTimeout(() => { burst(r.left + r.width / 2, r.top + 8, 16); if (!calm) tubes[k].animate([{scale: "1"}, {scale: "1.16 1.05"}, {scale: "1"}], Move.curve(.5, .5)); }, calm ? 0 : 260);
  setTimeout(() => { if (me !== leading) return; const next = done.findIndex((d, i) => d.size < LEVELS[i][1].length); if (next >= 0) return level(next); finale(); }, calm ? 300 : 1150);
}
function finale() {
  change($("#levelname"), "All five bars lit."); change($("#levelno"), "In the app you do it for real, and it takes a cup of tea.");
  const again = make(`<li><button type="button"><span>Once more</span></button></li>`); $("button", again).onclick = () => { done.forEach(d => d.clear()); fill.forEach((f, i) => setTimeout(() => f.to(0), i * 60)); $("#levelno").textContent = "Level 5 of 5"; level(0); };
  flip(() => steps.children, () => steps.replaceChildren(again)); tubes.forEach((b, i) => setTimeout(() => { const r = b.getBoundingClientRect(); burst(r.left + r.width / 2, r.top, 9, 1.2); if (!calm) b.animate([{translate: "0 0"}, {translate: "0 -26px"}, {translate: "0 0"}], Move.curve(.6, .45)); }, calm ? 0 : i * 110));
}
tubes.forEach((b, i) => { b.onclick = () => { leading++; level(i); }; });
level(0); near($("#game"), () => { if (!calm) setTimeout(() => { if (shown === 0 && !done[0].size) $("button", steps).click(); }, 700); }, .5);

/* ---- asking first ---- The card leans towards the pointer. The first yes meets a price that has just gone up: it is not paid, it is asked again. */
const ask = $("#ask"), turn = $("#turn"), yes = $("[data-yes]", ask), no = $("[data-no]", ask), total = $("#total"), why = $("#paywhy");
let raised = false, sure = false;
const lean = {x: new Spring(0, () => tip(), .5, .6, .01), y: new Spring(0, () => tip(), .5, .6, .01), side: new Spring(0, () => tip(), .16, .22, .1)};
function tip() { turn.style.transform = `translateX(${lean.side.at.toFixed(1)}px) rotateX(${lean.x.at.toFixed(2)}deg) rotateY(${lean.y.at.toFixed(2)}deg)`; }
ask.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const r = ask.getBoundingClientRect(); lean.y.to(((e.clientX - r.left) / r.width - .5) * 13); lean.x.to(-((e.clientY - r.top) / r.height - .5) * 11); });
ask.addEventListener("pointerleave", () => { lean.x.to(0); lean.y.to(0); });
const verdict = (a, b) => { $("#verdict").textContent = a; $("#verdict2").textContent = b; $("#paysays").textContent = `${a} ${b}`; ask.classList.add("turned"); setTimeout(() => $("#again").focus({preventScroll: true}), 340); };
yes.onclick = async () => {
  if (sure) return; sure = true; no.disabled = true; const back = await works(yes, wait(calm ? 200 : 1000), raised ? "Paid" : "");
  if (!raised) { raised = true; back(); roll(total, "£21.00"); change(why, "The price has just gone up, so it asks again."); $("#paysays").textContent = "Pay £21.00? The price has just gone up, so it asks again."; if (!calm) { lean.side.v = 420; lean.side.to(0); } }
  else { await wait(calm ? 200 : 750); verdict("Paid once.", "£21.00, and never twice, even if you say it again."); await wait(500); back(); }
  sure = false; no.disabled = false;
};
no.onclick = () => { if (!sure) verdict("Left alone.", "Nothing was paid, and it won’t try another way."); };
$("#again").onclick = () => { raised = false; roll(total, "£18.00"); change(why, "Card ending 5678"); ask.classList.remove("turned"); setTimeout(() => no.focus({preventScroll: true}), 340); };
/* Here the errand arrives: what the bar at the top was saying becomes the question. */
function give() {
  if (!errand.on || errand.given) return; const from = errand.mark.getBoundingClientRect(), text = STEPS[2][2]; errand.step = 2; errand.given = true; errand.n++; errand.bar.style.transform = "none"; errandNow();
  if (calm || !errand.up || ask.classList.contains("turned")) return; ask.classList.add("waiting");
  const fly = document.createElement("div"), said = document.createElement("span"); fly.className = "fly"; said.textContent = text; fly.append(said); document.body.append(fly); said.animate([{opacity: 1}, {opacity: 0}], {duration: 220, delay: 90, fill: "forwards"});
  const s = new Spring(0, m => {
    const a = ask.getBoundingClientRect(), mix = (p, q, k = m) => p + (q - p) * k, w = Math.max(mix(from.width + 32, a.width), 20), h = Math.max(mix(36, a.height), 20); fly.style.width = w + "px"; fly.style.height = h + "px"; fly.style.borderRadius = clamp(mix(18, 28), 8, 40) + "px"; fly.style.transform = `translate(${mix(from.left - 16, a.left)}px,${mix(from.top - 6, a.top) + Math.sin(clamp(m, 0, 1) * Math.PI) * 26}px)`;
    if (m === 1) { ask.classList.remove("waiting"); fly.remove(); Move.from($(".front", ask).firstElementChild, {opacity: 0, translate: "0 10px"}, .4, .9); }
  }, .78, .82, .002); s.to(1);
}
new IntersectionObserver(([e]) => { if (e.isIntersecting) give(); }, {threshold: .3}).observe(ask);

/* ---- facts ---- It wakes when it is held: with the mouse on it, a finger, or the key itself. The bars lean to where the mouse is. */
const deaf = $("#deaf"), ears = $$(".ears i", deaf).map((el, i) => ({i, s: new Spring(20, v => { el.style.height = Math.max(v, el.offsetWidth).toFixed(1) + "px"; }, .3, .6, .1)}));
let ear5 = 0, lean5 = .5;
function hear(yes) {
  yes = yes && !calm; if (deaf.classList.contains("up") === yes) return; deaf.classList.toggle("up", yes); clearInterval(ear5); const rest = ears[0] && $(".ears i", deaf).offsetWidth, most = $(".ears", deaf).clientHeight;
  if (!yes) { ears.forEach(e => e.s.to(rest)); return; }
  const beat = () => { const loud = .45 + .55 * Math.random(); ears.forEach(e => e.s.to(rest + most * [.26, .46, .62, .46, .26][e.i] * loud * (.55 + .8 * Math.exp(-(((e.i / 4 - lean5) / .34) ** 2))) * (.7 + .5 * Math.random()))); }; beat(); ear5 = setInterval(beat, 105);
}
deaf.addEventListener("pointermove", e => { const r = $(".ears", deaf).getBoundingClientRect(); lean5 = clamp((e.clientX - r.left - r.width * .3) / (r.width * .4), 0, 1); });
deaf.addEventListener("pointerenter", () => hear(true)); ["pointerleave", "pointerup", "pointercancel"].forEach(n => deaf.addEventListener(n, e => { if (n === "pointerleave" || e.pointerType !== "mouse") hear(false); }));
addEventListener("keydown", e => { if (e.code === "ControlRight") hear(true); }); addEventListener("keyup", e => { if (e.code === "ControlRight") hear(false); });
addEventListener("blur", () => hear(false)); document.addEventListener("visibilitychange", () => { if (document.hidden) hear(false); }); changes(() => hear(false));
near(deaf, () => { lean5 = .5; setTimeout(() => hear(true), 500); setTimeout(() => { if (!deaf.matches(":hover")) hear(false); }, 2300); }, .25);
if (!calm) { roll($("#exesize"), "0.0 MB"); near($("#exesize"), () => roll($("#exesize"), "5.5 MB", 1), 1); }

/* The line between the PC and Google is a string. It can be plucked, and it makes way for whoever wants to get in between. */
{
  const route = $("#route"), [string, light] = $$("path", route), us = $("#us"), N = 30, y = new Float32Array(N + 1), v = new Float32Array(N + 1); let w = 0, x0 = 0, x1 = 0, busy = false, last = 0, d = null, seenIt = false;
  const at = {x: new Spring(0, () => put(), .5, .62, .05), y: new Spring(0, () => put(), .5, .62, .05)}, LINE = 24;
  const put = () => { us.style.transform = `translate(${at.x.at.toFixed(1)}px,${at.y.at.toFixed(1)}px)`; wake2(); };
  const size = () => { w = route.clientWidth; const [a, b] = $$("b", route); x0 = a.offsetWidth + 10; x1 = w - b.offsetWidth - 10; draw(); };
  const X = i => x0 + (x1 - x0) * i / N;
  function draw() { let p = `M${x0} ${LINE + y[0]}`; for (let i = 1; i < N; i++) { const a = (X(i) + X(i + 1)) / 2, b = LINE + (y[i] + y[i + 1]) / 2; p += `Q${X(i).toFixed(1)} ${(LINE + y[i]).toFixed(1)} ${a.toFixed(1)} ${b.toFixed(1)}`; } p += `L${x1} ${LINE}`; string.setAttribute("d", p); light.setAttribute("d", p); }
  function step(t) {
    const dt = Math.min((t - last) / 1000, .03); last = t; const top = 84 + at.y.at, mid = w / 2 + at.x.at, R = 37 + 12; let move = 0;
    for (let k = 0; k < 4; k++) for (let i = 1; i < N; i++) {
      v[i] += (5200 * (y[i - 1] + y[i + 1] - 2 * y[i]) - 120 * y[i] - 7 * v[i]) * dt / 4; y[i] += v[i] * dt / 4;
      const far = Math.abs(X(i) - mid) / R; if (far < 1) { const roof = top - 12 - LINE - (1 - Math.sqrt(1 - far * far)) * -22, low = Math.min(roof, 0); if (top < LINE + 60 && y[i] > low) { y[i] = low; v[i] = Math.min(v[i], 0); } }
    }
    for (let i = 1; i < N; i++) move += Math.abs(y[i]) + Math.abs(v[i]) * .02; draw(); if (move > .6 || d) requestAnimationFrame(step); else { y.fill(0); v.fill(0); draw(); busy = false; }
  }
  const wake2 = () => { if (!busy && !calm && seenIt) { busy = true; last = performance.now(); requestAnimationFrame(step); } };
  us.addEventListener("pointerdown", e => { if (e.button || d) return; e.preventDefault(); us.setPointerCapture(e.pointerId); us.classList.add("held"); d = {id: e.pointerId, x: e.clientX - at.x.at, y: e.clientY - at.y.at}; wake2(); });
  us.addEventListener("pointermove", e => { if (d?.id !== e.pointerId) return; at.x.set(clamp(e.clientX - d.x, x0 + 44 - w / 2, x1 - 44 - w / 2)); at.y.set(clamp(e.clientY - d.y, -84 - 30, 40)); });
  const end = e => { if (d?.id !== e.pointerId) return; d = null; us.classList.remove("held"); at.x.to(0); at.y.to(0); const hint = $("small", route); change(hint, "No way through. That’s the idea."); }; for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) us.addEventListener(n, end);
  route.addEventListener("pointermove", e => { if (d || e.pointerType !== "mouse") return; const r = route.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; if (Math.abs(py - LINE) < 14 && px > x0 && px < x1) { const i = clamp(Math.round((px - x0) / (x1 - x0) * N), 1, N - 1); v[i] += clamp(e.movementY || 0, -12, 12) * 120; wake2(); } });
  new ResizeObserver(size).observe(route); size(); new IntersectionObserver(([e]) => { seenIt = e.isIntersecting; light.style.animationPlayState = seenIt ? "running" : "paused"; }).observe(route);
}

/* What it has learned can be deleted. Here it comes back. */
{
  const learned = $("#learned"), all = $$("li", learned);
  $$("button", learned).forEach(b => { b.onclick = async () => {
    const li = b.parentElement; flip(all, () => { li.hidden = true; }, {leave: learned, quick: .5, damp: .7}); if (all.some(e => !e.hidden)) { all.find(e => !e.hidden).querySelector("button").focus({preventScroll: true}); return; }
    await wait(1500); flip(all, () => all.forEach(e => { e.hidden = false; }), {step: 70, come: {opacity: 0, scale: ".9", translate: "0 14px"}});
  }; });
}

/* ---- the price ---- By the month or by the day: the digits roll, the words change. */
choice($("#perpick"), (b, same) => { if (same) return; const day = b.textContent.endsWith("day"), cost = $$("#cost>span"); flip(cost.slice(0, 2), () => { roll($("#sum"), day ? "£0.33" : "£9.99"); change($("#per"), day ? "day." : "month."); }, {quick: .5}); });
follow($("#day"), "li");

/* ---- the end ---- The five bars can be played like keys. The mouse has its day off and spends it on them, as on a trampoline. */
{
  const piano = $("#piano"), room = piano.parentElement, mouse = $("#mouse"), low = i => [.3, .52, .74, .52, .3][i], P = $$("i", piano).map((el, i) => ({el, i, x: low(i), v: 0, g: low(i), top: 0, l: 0, w: 0}));
  let going = false, mx = -1, then = 0, H = 1, W = 1, floor = 0, rested = 0, d = null; const m = {x: 0, y: 0, a: .5, vx: 0, vy: 0, w: 0, on: false};
  const measure2 = () => { H = piano.clientHeight; W = room.clientWidth; floor = piano.offsetTop; for (const p of P) { p.l = p.el.offsetLeft; p.w = p.el.offsetWidth; } small = clamp(W / 1100, .66, 1); R = 22 * small; S = 13 * small; I = 1 / (R * R * .62 + S * S); };
  const show = () => { for (const p of P) p.el.style.transform = `translateY(${((1 - clamp(p.x, .04, 1)) * 100).toFixed(2)}%)`; if (m.on) mouse.style.transform = `translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px) rotate(${m.a.toFixed(3)}rad) scale(${small})`; };
  /* The mouse is two balls on a short stick; each of them can touch a bar. */
  let R = 22, S = 13, I = 1, small = 1;
  function hit(px, py, nx, ny, deep, vy) {
    const rx = px - m.x, ry = py - m.y, ux = m.vx - m.w * ry, uy = m.vy + m.w * rx - vy, n = ux * nx + uy * ny; m.x += nx * deep; m.y += ny * deep; if (n >= 0) return;
    const k = rx * ny - ry * nx, j = -(1 + (n < -90 ? .52 : 0)) * n / (1 + k * k * I); m.vx += j * nx; m.vy += j * ny; m.w += j * k * I;
    const tx = -ny, ty = nx, f = clamp(-(ux * tx + uy * ty) * .5, -j * .45, j * .45), q = rx * ty - ry * tx; m.vx += f * tx; m.vy += f * ty; m.w += f * q * I;
  }
  function physics(dt) {
    m.vy += 2300 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.a += m.w * dt; m.w *= Math.exp(-dt * .9); m.vx *= Math.exp(-dt * .25);
    for (const s of [-1, 1]) {
      const px = m.x - Math.sin(m.a) * S * s, py = m.y + Math.cos(m.a) * S * s;
      if (px < R) hit(px - R, py, 1, 0, R - px, 0); if (px > W - R) hit(px + R, py, -1, 0, px - W + R, 0); if (py > floor + H - R + 14) hit(px, py + R, 0, -1, py - floor - H + R - 14, 0);
      for (const p of P) {
        const r = p.w / 2, cx = p.l + r, top = floor + H * (1 - clamp(p.x, .04, 1)), cy = top + r, up = -p.v * H; if (py < cy) { const dx = px - cx, dy = py - cy, far = Math.hypot(dx, dy); if (far < r + R && far) hit(px - dx / far * R, py - dy / far * R, dx / far, dy / far, r + R - far, up); }
        else if (Math.abs(px - cx) < r + R) { const side = Math.sign(px - cx) || 1; hit(px - side * R, py, side, 0, r + R - Math.abs(px - cx), 0); }
      }
    }
  }
  function run(t) {
    const dt = clamp((t - then) / 1000, .001, .03); then = t; let busy = 0;
    for (const p of P) { p.g = mx < 0 ? low(p.i) : clamp(low(p.i) * .55 + .72 * Math.exp(-((mx * 5 - .5 - p.i) ** 2) / .7), .1, .98); if (calm) { p.x = p.g; p.v = 0; } else for (let k = 0; k < 4; k++) { p.v += (190 * (p.g - p.x) - 13 * p.v) * dt / 4; p.x += p.v * dt / 4; } busy += Math.abs(p.g - p.x) + Math.abs(p.v) * .05; }
    if (m.on && !d) { for (let k = 0; k < 4; k++) physics(dt / 4); if (m.y < -500) { m.y = -500; m.vy = 0; } }
    const still = !d && busy < .002 && (!m.on || Math.hypot(m.vx, m.vy) < 14 && Math.abs(m.w) < .3); rested = still ? rested + 1 : 0; show(); if (rested < 30) requestAnimationFrame(run); else going = false;
  }
  const go = () => { rested = 0; if (!going) { going = true; then = performance.now(); requestAnimationFrame(run); } };
  piano.addEventListener("pointermove", e => { mx = e.clientX / innerWidth; go(); }); piano.addEventListener("pointerleave", () => { mx = -1; go(); });
  const drop = () => { m.on = true; mouse.style.visibility = "visible"; Object.assign(m, {x: P[2].l + P[2].w * .62, y: Math.max(-60, floor - H * .2), a: .6, vx: 60, vy: 0, w: 2.4}); if (calm) { for (let k = 0; k < 2400; k++) physics(.004); m.vx = m.vy = m.w = 0; show(); } else go(); };
  mouse.addEventListener("pointerdown", e => { if (e.button || d) return; e.preventDefault(); mouse.setPointerCapture(e.pointerId); const r = room.getBoundingClientRect(); d = {id: e.pointerId, t: e.timeStamp, ox: e.clientX - r.left - m.x, oy: e.clientY - r.top - m.y}; m.vx = m.vy = m.w = 0; go(); });
  mouse.addEventListener("pointermove", e => { if (d?.id !== e.pointerId) return; const r = room.getBoundingClientRect(), x = e.clientX - r.left - d.ox, y = e.clientY - r.top - d.oy, dt = Math.max(e.timeStamp - d.t, 4) / 1000; m.vx = m.vx * .6 + (x - m.x) / dt * .4; m.vy = m.vy * .6 + (y - m.y) / dt * .4; d.t = e.timeStamp; m.x = clamp(x, 30, W - 30); m.y = y; });
  const let5 = e => { if (d?.id !== e.pointerId) return; d = null; m.vx = clamp(m.vx, -1700, 1700); m.vy = clamp(m.vy, -1700, 1700); m.w = clamp(m.vx / 160, -9, 9); go(); }; for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) mouse.addEventListener(n, let5);
  new ResizeObserver(() => { measure2(); if (m.on) go(); else show(); }).observe(room); measure2(); show(); near(piano, drop, .6);
}
}

"use strict";
/* How things move, in one place: springs, things that change their place, digits that roll, words that change, the piece under a choice, lists to sort,
   buttons that work, and glass. All of it is our own and small. The ideas come from Motion, NumberFlow, dnd kit, Animate UI, Magic UI and Liquid Glass.
   On a quiet page (`calm`) everything is at once where it belongs. */
const Move = (() => {
  const root = document.documentElement, calm = () => root.classList.contains("calm"), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const BARS = `<span class="logo" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>`, TICK = `<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="m5.5 12.5 4.2 4.2 8.8-9.4"/></svg>`;

  /* ---- springs ---- `quick`: seconds one swing would take without a brake; `damp`: 1 never goes over, .75 goes over a little. */
  const live = new Set(); let running = false, last = 0;
  function frame(t) {
    const dt = clamp((t - last) / 1000, .001, .034); last = t;
    for (const s of live) if (!s.step(dt)) live.delete(s);
    if (live.size) requestAnimationFrame(frame); else running = false;
  }
  class Spring {
    constructor(at, draw, quick = .4, damp = .8, near = .01) { this.at = this.goal = at; this.v = 0; this.draw = draw; this.near = near; this.feel(quick, damp); }
    feel(quick, damp = this.damp) { const w = 2 * Math.PI / quick; this.damp = damp; this.k = w * w; this.c = 2 * damp * w; return this; }
    to(goal) {
      this.goal = goal; if (calm()) return this.set(goal);
      if (goal !== this.at || this.v) { live.add(this); if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
      return this;
    }
    set(at) { this.at = this.goal = at; this.v = 0; live.delete(this); this.draw(at); return this; }
    stop() { this.v = 0; this.goal = this.at; live.delete(this); return this; }
    step(dt) {
      const n = Math.ceil(dt / .008), h = dt / n;
      for (let i = 0; i < n; i++) { this.v += (this.k * (this.goal - this.at) - this.c * this.v) * h; this.at += this.v * h; }
      const rest = Math.abs(this.goal - this.at) < this.near && Math.abs(this.v) < this.near * 12;
      if (rest) { this.at = this.goal; this.v = 0; }
      this.draw(this.at); return !rest;
    }
  }

  /* The same spring as a curve for the browser's own animations. */
  const curves = new Map(), LINEAR = CSS.supports("transition-timing-function", "linear(0, 1)");
  function curve(quick = .4, damp = .8) {
    const key = quick + "/" + damp; if (curves.has(key)) return curves.get(key);
    const w = 2 * Math.PI / quick, d = Math.min(damp, .995), wd = w * Math.sqrt(1 - d * d), x = t => 1 - Math.exp(-d * w * t) * (Math.cos(wd * t) + d * w / wd * Math.sin(wd * t));
    let end = .1; while (Math.exp(-d * w * end) > .002) end += .02;
    const n = Math.ceil(end * 50), points = Array.from({length: n + 1}, (_, i) => i === n ? 1 : +x(end * i / n).toFixed(4));
    const c = {duration: end * 1000, easing: LINEAR ? `linear(${points.join()})` : "cubic-bezier(.2,1.2,.35,1)"};
    curves.set(key, c); return c;
  }
  const REST = {opacity: 1, translate: "0 0", scale: "1", rotate: "0deg", filter: "blur(0)"};
  /* It comes from somewhere to where it stands. */
  function from(el, start, quick, damp, delay = 0) {
    if (calm()) return null;
    const end = {}; for (const k in start) end[k] = REST[k];
    return el.animate([start, end], {...curve(quick, damp), delay, fill: "backwards"});
  }
  /* It goes, and is taken away. */
  function away(el, end = {opacity: 0, scale: ".9"}, time = 180) {
    if (calm()) { el.remove(); return; }
    el.animate([{}, end], {duration: time, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards"}).finished.then(() => el.remove(), () => el.remove());
  }

  /* ---- places ---- The page changes; whatever stands on it glides from where it was to where it is now. New things come, old ones go. */
  function flip(list, change, {quick = .45, damp = .82, come = {opacity: 0, scale: ".88"}, step = 0, leave = false, size = false} = {}) {
    const all = () => [...(typeof list === "function" ? list() : list)];
    if (calm()) { change(); return; }
    const was = new Map();
    for (const e of all()) { const r = e.getBoundingClientRect(); if (r.width) was.set(e, r); }
    const ghosts = leave ? [...was].map(([e, r]) => [e, r, e.cloneNode(true)]) : [];         // `leave`: where the copies of those that go may stand
    for (const e of was.keys()) e.gliding?.cancel();
    change(); let n = 0; const now = new Set();
    for (const e of all()) {
      const r = e.getBoundingClientRect(); if (!r.width) continue; now.add(e);
      const a = was.get(e); if (!a) { if (come) from(e, come, quick, damp, Math.min(n++ * step, 260)); continue; }
      const x = a.left - r.left, y = a.top - r.top, sx = a.width / r.width, sy = a.height / r.height, sized = size && Math.abs(sx - 1) + Math.abs(sy - 1) > .01;
      if (Math.abs(x) + Math.abs(y) < .5 && !sized) continue;
      const k = {translate: `${x + (sized ? (a.width - r.width) / 2 : 0)}px ${y + (sized ? (a.height - r.height) / 2 : 0)}px`}, z = {translate: "0 0"}; if (sized) { k.scale = `${sx} ${sy}`; z.scale = "1 1"; }
      e.gliding = e.animate([k, z], curve(quick, damp));
    }
    for (const [e, r, copy] of ghosts) {
      if (now.has(e) || r.bottom < -60 || r.top > innerHeight + 60 || r.right < 0 || r.left > innerWidth) continue;
      copy.classList.add("ghost"); copy.setAttribute("aria-hidden", "true"); Object.assign(copy.style, {left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px"});
      leave.append(copy); away(copy, {opacity: 0, scale: ".86"}, 200);
    }
  }

  /* ---- digits ---- They roll like the wheels of a meter; everything between them stands still. */
  const meters = new WeakMap(), HIGH = 1.34;
  const isDigit = c => c >= "0" && c <= "9", meter = el => { const m = meters.get(el); return m && m.box.parentNode === el ? m : null; };          // none if something else has been written there since
  function part(c, size) {
    const el = document.createElement("x-c"), p = {c, el, wheel: isDigit(c)};        // names of their own: no rule of the page is meant for them
    if (!p.wheel) { el.textContent = c; return p; }
    const hold = document.createElement("x-h"), strip = document.createElement("x-s"); el.className = "wheel"; el.append(hold, strip);
    p.turn = (d, way) => {
      const n = p.size, to = +d, now = ((Math.round(p.s.goal) % n) + n) % n; let by = ((to - now) % n + n) % n; if (way < 0 && by) by -= n;
      p.c = d; hold.textContent = d; if (by) p.s.to(Math.round(p.s.goal) + by);
    };
    p.sized = n => { if (p.size === n) return; p.size = n; strip.textContent = [...Array(n).keys(), 0].join("\n"); };
    p.sized(size); hold.textContent = c;
    p.s = new Spring(+c, x => { strip.style.transform = `translateY(${(-((x % p.size + p.size) % p.size) * HIGH).toFixed(3)}em)`; }, .62, .86, .004); p.s.set(+c);
    return p;
  }
  function roll(el, text, way = 0) {
    text = String(text); let m = meter(el);
    const sizes = /^\d\d:\d\d$/.test(text) ? [3, 10, 0, 6, 10] : [];
    if (!m) {
      const read = document.createElement("span"), box = document.createElement("span"); read.className = "vh"; box.className = "digits"; box.setAttribute("aria-hidden", "true");
      const old = el.textContent.trim(); el.replaceChildren(read, box); m = {text: old, parts: [...old].map((c, i) => part(c, sizes[i] || 10)), read, box}; box.append(...m.parts.map(p => p.el)); read.textContent = old; meters.set(el, m); said.delete(el);
    }
    if (m.text === text) return; said.delete(el);
    if (!way) { const n = t => +t.replace(/[^\d.]/g, "") || 0; way = n(text) >= n(m.text) ? 1 : -1; }
    m.text = m.read.textContent = text;
    const A = m.parts, off = text.length - A.length, next = [], fresh = [];
    [...text].forEach((c, i) => {
      const a = A[i - off]; if (a && a.wheel && isDigit(c)) { a.sized(sizes[i] || 10); a.turn(c, way); next.push(a); a.kept = true; }
      else if (a && !a.wheel && a.c === c) { next.push(a); a.kept = true; } else { const p = part(c, sizes[i] || 10); next.push(p); fresh.push(p); }
    });
    for (const a of A) { if (!a.kept) { a.s?.stop(); a.el.remove(); } a.kept = false; }
    m.parts = next; let at = null; for (const p of next) { if (p.el.parentNode !== m.box || p.el.previousSibling !== at) at ? at.after(p.el) : m.box.prepend(p.el); at = p.el; }
    if (!calm()) for (const p of fresh) { const w = p.el.getBoundingClientRect().width; p.el.animate([{width: 0, opacity: 0}, {width: w + "px", opacity: 1}], curve(.4, .95)); }
  }

  const read = el => meter(el)?.text ?? el.textContent;

  /* ---- words ---- Those that stay glide to their new place, new ones come up, old ones go. */
  const said = new WeakMap();
  const text = el => said.get(el) ?? read(el);
  function words(el, next, plain = false) {
    const was = text(el); said.set(el, next); el.classList.add("tx"); if (was === next) return;
    if (plain || calm() || !el.offsetParent) { el.textContent = next; return; }
    const cut = t => t.match(/\S+\s*/g) || [];
    if (!el.querySelector(":scope>.wd")) el.replaceChildren(...cut(was).map(t => Object.assign(document.createElement("span"), {className: "wd", textContent: t})));
    const old = [...el.querySelectorAll(":scope>.wd")].map(e => ({e, t: e.textContent.trim(), x: e.offsetLeft, y: e.offsetTop})), fresh = cut(next).map(t => ({t: t.trim(), full: t}));
    // The longest run of words both have in common, in their order.
    const L = Array.from({length: old.length + 1}, () => new Uint8Array(fresh.length + 1));
    for (let i = old.length - 1; i >= 0; i--) for (let j = fresh.length - 1; j >= 0; j--) L[i][j] = old[i].t === fresh[j].t ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    for (let i = 0, j = 0; i < old.length && j < fresh.length;) if (old[i].t === fresh[j].t) { fresh[j].o = old[i]; old[i].stays = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
    const gone = old.filter(o => !o.stays); el.querySelector(":scope>.gone")?.remove();
    const spans = fresh.map(f => { if (f.o) { f.o.e.textContent = f.full; f.o.e.getAnimations().forEach(a => a.cancel()); return f.o.e; } return Object.assign(document.createElement("span"), {className: "wd", textContent: f.full}); });
    el.replaceChildren(...spans); let n = 0;
    fresh.forEach((f, i) => { const s = spans[i]; if (f.o) { const x = f.o.x - s.offsetLeft, y = f.o.y - s.offsetTop; if (x || y) s.animate([{translate: `${x}px ${y}px`}, {translate: "0 0"}], curve(.42, .85)); } else from(s, {opacity: 0, translate: "0 .42em", filter: "blur(3px)"}, .4, .9, 40 + Math.min(n++ * 24, 160)); });
    if (gone.length) {
      const box = document.createElement("span"); box.className = "gone"; box.setAttribute("aria-hidden", "true");
      for (const g of gone) { const s = document.createElement("span"); s.textContent = g.t; s.style.left = g.x + "px"; s.style.top = g.y + "px"; box.append(s); }
      el.append(box); for (const s of box.children) s.animate([{opacity: 1, translate: "0 0", filter: "blur(0)"}, {opacity: 0, translate: "0 -.38em", filter: "blur(3px)"}], {duration: 150, easing: "ease-in", fill: "forwards"}); setTimeout(() => box.remove(), 160);
    }
  }
  /* A caption: its words change and it becomes as wide as it has to be. */
  function caption(pill, el, next, plain) {
    const before = pill.offsetWidth; words(el, next, plain);
    pill.style.width = "auto"; const after = pill.offsetWidth + 1;
    pill.wide ||= new Spring(before, w => { pill.style.width = w.toFixed(1) + "px"; }, .42, .74, .1);
    if (!before || calm()) { pill.wide.set(after); return; }
    if (!pill.wide.v) pill.wide.at = before;
    pill.style.width = before + "px"; pill.wide.to(after);
  }

  /* ---- one of several ---- The dark piece slides to what was chosen; the words under it turn white exactly where it lies. */
  function choice(box, picked) {
    const all = [...box.querySelectorAll("button")], top = document.createElement("div"); top.className = "chosen"; top.setAttribute("aria-hidden", "true");
    for (const c of box.children) { const e = document.createElement(c.tagName === "BUTTON" ? "b" : c.tagName); e.innerHTML = c.innerHTML; top.append(e); }
    box.append(top); box.classList.add("slides");
    const edge = {}, draw = () => { top.style.clipPath = `inset(${edge.t.at.toFixed(1)}px ${edge.r.at.toFixed(1)}px ${edge.b.at.toFixed(1)}px ${edge.l.at.toFixed(1)}px round 99px)`; };
    for (const k of ["t", "r", "b", "l"]) edge[k] = new Spring(0, () => { if (edge.l) draw(); }, .36, .82, .1);
    const place = still => {
      const b = all.find(x => x.getAttribute("aria-pressed") === "true"), o = box.getBoundingClientRect(); if (!b || !o.width) return;
      const r = b.getBoundingClientRect(), to = {l: r.left - o.left, r: o.right - r.right, t: r.top - o.top, b: o.bottom - r.bottom}, right = to.l > edge.l.goal;
      edge.r.feel(right ? .3 : .44); edge.l.feel(right ? .44 : .3); for (const k in to) still ? edge[k].set(to[k]) : edge[k].to(to[k]);          // the edge in front hurries, the one behind follows
    };
    const pick = (b, still) => { all.forEach(x => x.setAttribute("aria-pressed", x === b)); place(still); };
    all.forEach(b => b.addEventListener("click", () => { if (b.getAttribute("aria-pressed") === "true") return picked?.(b, true); pick(b); picked?.(b, false); }));
    new ResizeObserver(() => place(true)).observe(box); place(true); document.fonts?.ready.then(() => place(true));
    return {pick, all, retext(b, html) { b.innerHTML = html; top.children[[...box.children].indexOf(b)].innerHTML = html; place(true); }};
  }

  /* ---- a list to sort ---- The one that is held comes along and leans into the movement, the others make room, and it settles.
     With the keyboard: space takes the one whose handle has the focus, the arrows move it, space puts it down. */
  function sort(list, done) {
    const rows = () => [...list.children].filter(e => !e.hidden && !e.classList.contains("ghost")), say = document.createElement("span"); say.className = "vh"; say.setAttribute("aria-live", "polite"); list.after(say);
    let d = null;
    list.addEventListener("pointerdown", e => {
      const li = e.target.closest("li"); if (!li || li.parentElement !== list || e.button || d) return;
      const grip = e.target.closest(".grip"); if (!grip && (e.pointerType !== "mouse" || e.target.closest("button,input,a"))) return;
      if (grip) e.preventDefault();
      d = {li, id: e.pointerId, x: e.clientX, y: e.clientY, on: false}; addEventListener("pointermove", move, {passive: false}); addEventListener("pointerup", up); addEventListener("pointercancel", lost);
    });
    const lift = () => {
      const all = rows(); d.on = true; d.all = all; d.from = d.to = all.indexOf(d.li); d.boxes = all.map(e => { const r = e.getBoundingClientRect(); return {top: r.top, mid: r.top + r.height / 2, high: r.height}; });
      d.gap = all.length > 1 ? (d.boxes[1].top - d.boxes[0].top - d.boxes[0].high) : 0; d.scroll = scrollY; d.li.classList.add("held"); list.classList.add("sorting");
      const zoom = (list.getBoundingClientRect().width / list.offsetWidth) || 1; d.zoom = zoom;
      d.tilt = new Spring(0, a => { d && (d.li.style.rotate = a.toFixed(2) + "deg"); }, .3, .7);
      try { list.setPointerCapture(d.id); } catch {}
    };
    const move = e => {
      if (!d || e.pointerId !== d.id) return; const x = e.clientX - d.x, y = e.clientY - d.y;
      if (!d.on) { if (Math.hypot(x, y) < 4) return; lift(); }
      e.preventDefault(); const mine = d.boxes[d.from], mid = mine.mid + y; d.li.style.translate = `${(x * .35 / d.zoom).toFixed(1)}px ${(y / d.zoom).toFixed(1)}px`; d.tilt.to(clamp((e.movementX || 0) * .5 + (e.movementY || 0) * .22, -3.5, 3.5)); clearTimeout(d.still); d.still = setTimeout(() => d?.tilt?.to(0), 90);
      let to = d.from; d.boxes.forEach((b, i) => { if (i < d.from && mid < b.mid + 4) to = Math.min(to, i); if (i > d.from && mid > b.mid - 4) to = Math.max(to, i); });
      d.to = to; const by = (mine.high + d.gap) / d.zoom; d.all.forEach((o, i) => { if (o !== d.li) o.style.translate = i > d.from && i <= to ? `0 ${-by}px` : i < d.from && i >= to ? `0 ${by}px` : "0 0"; });
    };
    const up = e => { if (d?.id === e.pointerId) drop(); }, lost = e => { if (d?.id === e.pointerId) drop(true); };
    const put = (li, to) => { const all = rows().filter(e => e !== li); to >= all.length ? (all.length ? all[all.length - 1].after(li) : list.append(li)) : all[to].before(li); };
    const drop = back => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", lost);
      if (!d) return; const c = d; d = null; clearTimeout(c.still); if (!c.on) return;
      c.tilt.stop(); c.li.style.rotate = ""; list.classList.remove("sorting");
      flip(rows, () => { for (const o of c.all) o.style.translate = ""; c.li.classList.remove("held"); if (!back) put(c.li, c.to); }, {quick: .38, damp: .72});
      list.addEventListener("click", e => { e.stopPropagation(); e.preventDefault(); }, {capture: true, once: true}); setTimeout(() => list.dispatchEvent(new Event("click")), 0);      // letting go is not a click
      if (!back && c.to !== c.from) done?.();
    };
    let taken = null, moves = false;
    list.addEventListener("keydown", e => {
      const g = e.target.closest(".grip"); if (!g) return; const li = g.closest("li"), i = rows().indexOf(li), name = li.dataset.name || li.textContent.trim();
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); taken = taken === li ? null : li; li.classList.toggle("held", taken === li); say.textContent = taken ? `${name}: taken. Up and down move it.` : `${name}: put down in place ${i + 1}.`; }
      else if (e.key === "Escape" && taken) { taken.classList.remove("held"); taken = null; }
      else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && taken === li) { e.preventDefault(); const to = clamp(i + (e.key === "ArrowUp" ? -1 : 1), 0, rows().length - 1); if (to !== i) { moves = true; flip(rows, () => put(li, to)); g.focus({preventScroll: true}); moves = false; li.scrollIntoView({block: "nearest"}); say.textContent = `Place ${to + 1} of ${rows().length}.`; done?.(); } }
    });
    list.addEventListener("focusout", () => { if (moves) return; taken?.classList.remove("held"); taken = null; });
  }

  /* ---- a button that works ---- Its words shrink into the five bars, and come back as what has been done. */
  async function press(b, work, done) {
    if (b.classList.contains("works")) return; const wide = b.offsetWidth, high = b.offsetHeight, was = b.innerHTML; b.classList.add("works"); b.setAttribute("aria-busy", "true");
    b.style.flex = "none"; const w = new Spring(wide, x => { b.style.width = x.toFixed(1) + "px"; }, .4, .78, .1); w.set(wide);
    b.innerHTML = BARS; b.classList.add("is-think"); w.to(high * 1.35); await work;
    b.classList.remove("is-think"); b.removeAttribute("aria-busy");
    if (done) { b.innerHTML = `${TICK}<span>${done}</span>`; b.classList.add("did"); b.style.width = "auto"; const to = Math.max(b.offsetWidth, high); b.style.width = w.at + "px"; w.to(Math.max(to, wide * .7)); }
    return () => { w.stop(); b.innerHTML = was; b.classList.remove("works", "did"); b.style.width = b.style.flex = ""; };
  }

  /* Little bars in the colours of the mark, thrown into the air. */
  function burst(x, y, n = 16, wide = 1) {
    if (calm()) return; const box = document.createElement("div"); box.className = "burst"; box.setAttribute("aria-hidden", "true"); box.style.left = x + "px"; box.style.top = y + "px";
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i"), a = -Math.PI / 2 + (i / (n - 1) - .5) * 2.5 + (Math.random() - .5) * .3, far = (70 + Math.random() * 90) * wide, X = Math.cos(a) * far, Y = Math.sin(a) * far, r = Math.random() * 260 - 130;
      p.dataset.c = i % 5; box.append(p);
      p.animate([{transform: "translate(0,0) rotate(0) scale(.2)", opacity: 1}, {transform: `translate(${X}px,${Y}px) rotate(${r}deg) scale(1)`, opacity: 1, offset: .42, easing: "cubic-bezier(.4,0,.7,.4)"}, {transform: `translate(${X * 1.25}px,${Y + 150 + Math.random() * 60}px) rotate(${r * 2.4}deg) scale(.7)`, opacity: 0}], {duration: 900 + Math.random() * 350, easing: "cubic-bezier(.1,.8,.3,1)", fill: "forwards"});
    }
    document.body.append(box); setTimeout(() => box.remove(), 1400);
  }

  /* A light runs along a line, there or back. */
  function beam(path, back = false, time = 900) {
    if (calm()) return; path.animate(back ? [{strokeDashoffset: -1, opacity: 1}, {strokeDashoffset: .18, opacity: 1}] : [{strokeDashoffset: .18, opacity: 1}, {strokeDashoffset: -1, opacity: 1}], {duration: time, easing: "cubic-bezier(.5,0,.25,1)"});
  }

  /* ---- glass ---- A thick rounded pane: in the middle one looks straight through, towards the edge it bends what lies behind it, as a lens does.
     Chrome and Edge can do that with a map of how far every point is moved; the others get frosted glass. */
  const BENDS = !!navigator.userAgentData || /Chrome\/\d/.test(navigator.userAgent); let panes = 0;
  function lens(w, h, round, edge) {
    const c = document.createElement("canvas"), D = 2, W = c.width = Math.max(2, Math.round(w * D)), H = c.height = Math.max(2, Math.round(h * D)), g = c.getContext("2d"), img = g.createImageData(W, H), px = img.data, R = Math.min(round * D, W / 2, H / 2), E = Math.min(edge * D, H / 2);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = x + .5 - W / 2, Y = y + .5 - H / 2, qx = Math.abs(X) - (W / 2 - R), qy = Math.abs(Y) - (H / 2 - R), out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)), dist = R - out - Math.min(Math.max(qx, qy), 0), i = (y * W + x) * 4; let dx = 0, dy = 0;
      if (dist < E) { const m = (1 - Math.max(dist, 0) / E) ** 2.3, nx = out ? Math.sign(X) * Math.max(qx, 0) / out : qy > qx ? 0 : Math.sign(X), ny = out ? Math.sign(Y) * Math.max(qy, 0) / out : qx > qy ? 0 : Math.sign(Y); dx = -nx * m; dy = -ny * m; }
      px[i] = 128 + dx * 127; px[i + 1] = 128 + dy * 127; px[i + 2] = 128; px[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c.toDataURL();
  }
  function glass(el, {edge = 20, strength = 26, soft = .35, tint = 1.12} = {}) {
    if (!BENDS) { el.classList.add("frost"); return {fit() {}, off() { el.classList.remove("frost"); }}; }
    const id = "pane" + ++panes, NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "panes"); svg.setAttribute("aria-hidden", "true");
    // Red, green and blue are bent a little differently: the thin coloured rim of real glass.
    const pass = (n, by) => `<feDisplacementMap in="soft" in2="map" scale="${(strength * by).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/><feColorMatrix in="d${n}" type="matrix" values="${[0, 1, 2].map(c => [0, 1, 2, 3, 4].map(k => k === c && c === n ? 1 : 0).join(" ")).join(" ")} 0 0 0 1 0" result="c${n}"/>`;
    svg.innerHTML = `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage preserveAspectRatio="none" x="0" y="0" result="map"/><feGaussianBlur in="SourceGraphic" stdDeviation="${soft}" result="soft"/>${pass(0, .94)}${pass(1, 1)}${pass(2, 1.06)}<feBlend in="c0" in2="c1" mode="screen" result="two"/><feBlend in="two" in2="c2" mode="screen"/></filter>`;
    document.body.append(svg); const img = svg.querySelector("feImage"); let w = 0, h = 0, later = 0;
    const draw = () => { w = el.offsetWidth; h = el.offsetHeight; if (!w || !h) return; const r = getComputedStyle(el).borderTopLeftRadius, round = r.endsWith("%") ? parseFloat(r) / 100 * Math.min(w, h) : parseFloat(r) || 0; img.setAttribute("href", lens(w, h, round, edge)); size(); };
    const size = () => { img.setAttribute("width", el.offsetWidth); img.setAttribute("height", el.offsetHeight); };
    const eye = new ResizeObserver(() => { size(); clearTimeout(later); later = setTimeout(draw, w ? 90 : 0); }); eye.observe(el);      // while it grows the old map is stretched, then it gets one that fits
    el.classList.add("bends"); el.style.setProperty("--pane", `url(#${id}) saturate(${tint})`);
    return {fit: draw, off() { eye.disconnect(); clearTimeout(later); svg.remove(); el.classList.remove("bends"); el.style.removeProperty("--pane"); }};
  }

  return {calm, clamp, Spring, curve, from, away, flip, roll, read, words, text, caption, choice, sort, press, burst, beam, glass, BARS, TICK, BENDS};
})();

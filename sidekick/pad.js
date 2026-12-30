"use strict";
/* The pad: the small screen of Sidekick's own, as it stands on a real PC. Its numbers are those of parts/pad/src/view.rs, in points; one point is `--u` here, so it is the same thing at every size.
   A sheet is {title, wide, blocks}. In its words ==this== gets the marker and ((this)) the ring; a row that begins with "*" is the one that counts. The small PC (desk.js) and the part about the pad (page.js) show the same sheets. */
const makePad = (() => {
  const icon = d => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`, make = html => { const t = document.createElement("template"); t.innerHTML = html; return t.content.firstElementChild; };
  const SIGN = {back: "M10.7 2.6 5.3 8l5.4 5.4", next: "M5.3 2.6 10.7 8l-5.4 5.4", copy: "M7 1.700h5.400a1.7 1.7 0 0 1 1.7 1.700v6.500a1.7 1.7 0 0 1-1.7 1.700H7a1.7 1.7 0 0 1-1.7-1.700V3.400A1.7 1.7 0 0 1 7 1.700zM1.9 5.200v6.300a2.8 2.8 0 0 0 2.8 2.800h5.4", save: "M3.6 1.900h7.500l3 3v7.500a1.7 1.7 0 0 1-1.7 1.700H3.600a1.7 1.7 0 0 1-1.7-1.700V3.600a1.7 1.7 0 0 1 1.7-1.700zM5 2v3.300h5V2M4.5 14V9.200h7V14", close: "M2.7 2.700l10.6 10.600M13.3 2.7 2.7 13.3", done: "m2.8 8.6 3.4 3.3 7-7.8"};
  const NAME = {back: "Back", next: "Forward", copy: "Copy", save: "Save", close: "Close"};
  /* In the middle of a sentence a mark gets a little room (`room` in view.rs): `a` before it, `z` behind it. */
  const room = (all, m, at) => (at ? " a" : "") + (at + m.length < all.length ? " z" : "");
  const rich = t => t.replace(/\(\((.+?)\)\)([.,;:!?]?)/g, (m, w, end, at, all) => `<span class="ring${room(all, m, at)}">${w}${end}</span>`).replace(/==(.+?)==/g, (m, w, at, all) => `<mark class="${room(all, m, at).trim()}">${w}</mark>`), bare = t => t.replace(/==|\(\(|\)\)|^\*/g, "");
  const money = (unit, v) => unit + (v % 1 ? v.toFixed(2) : v), number = t => /\d/.test(t) && /^[\d\s.,+−\-£%°()]*$/.test(t);

  /* ---- what can stand on it ---- */
  const BLOCK = {
    picture: ([, svg, words, source, link], o) => `<figure class="b-pic">${svg}<figcaption><span>${words}</span>${o.links ? `<a href="${link}" target="_blank" rel="noopener">${source}</a>` : `<u>${source}</u>`}</figcaption></figure>`,
    big: ([, t]) => `<p class="b-big">${rich(t)}</p>`,
    text: ([, t]) => `<p class="b-text">${rich(t)}</p>`,
    wait: ([, t]) => `<div class="b-wait"><span class="logo">${"<i></i>".repeat(5)}</span><p>${t}</p></div>`,
    table: ([, head, rows]) => {
      const right = head.map((_, i) => rows.some(r => number(bare(r[i])))), cell = (tag, t, i, all) => `<${tag}${right[i] && (tag === "th" || number(bare(t))) ? ` class="n"` : ""}><span>${rich(all ? t.replace("*", "") : t)}</span></${tag}>`;
      return `<table><colgroup>${"<col>".repeat(head.length)}</colgroup><thead><tr>${head.map((t, i) => cell("th", t, i)).join("")}</tr></thead><tbody>${rows.map(r => `<tr${r[0][0] === "*" ? ` class="best"` : ""}>${r.map((t, i) => cell("td", t, i, true)).join("")}</tr>`).join("")}</tbody></table>`;
    },
    /* Bars from zero, the highest in colour: the measures of `chart` in view.rs. */
    bars: ([, unit, points], o) => {
      const W = o.wide - 48, first = 21, floor = 141, high = Math.max(...points.map(p => p[1])), slot = W / points.length, bar = Math.min(slot * .64, 44), nth = slot < 46 ? 2 : 1;
      return `<svg class="b-bars" viewBox="0 0 ${W} 164" role="img" aria-label="${points.map(p => `${p[0]} ${money(unit, p[1])}`).join(", ")}">${points.map(([name, v], i) => {
        const x = slot * (i + .5), h = v / high * (floor - first), top = v === high ? " top" : "";
        return `<g class="bar${top}" data-h="${h.toFixed(1)}"><svg x="${(x - bar / 2).toFixed(2)}" y="${(floor - h).toFixed(2)}" width="${bar.toFixed(2)}" height="${h.toFixed(2)}"><rect width="100%" height="${(h + 6).toFixed(2)}" rx="5"/></svg>${i % nth && !top ? "" : `<text class="v" x="${x}" y="${(floor - h - 6).toFixed(2)}">${money(unit, v)}</text>`}<text x="${x}" y="159">${name}</text></g>`;
      }).join("")}<path d="M0 ${floor}h${W}"/></svg>`;
    },
  };

  /* A ring as if drawn by hand in one go: `ring` in view.rs. */
  function ring(w, h) {
    const rx = w / 2 + 8, ry = h / 2 + 3.5, n = w > 3 * h ? .62 : .85, square = (v, p) => Math.sign(v) * Math.abs(v) ** p; let d = "";
    for (let i = 0; i <= 72; i++) { const t = i / 72, a = -2.45 + t * Math.PI * 2 * 1.06, k = 1 + (t - .5) * .09 + .018 * Math.sin(2 * a + .7) + .012 * Math.sin(3 * a + 2.1); d += `${i ? "L" : "M"}${(w / 2 + rx * k * square(Math.cos(a), n)).toFixed(2)} ${(h / 2 + ry * k * square(Math.sin(a), .9)).toFixed(2)}`; }
    return d;
  }
  /* The picture as a file, large. */
  const file = svg => new Promise((ok, no) => {
    const c = document.createElement("canvas"), img = new Image(), s = svg.cloneNode(true); s.setAttribute("xmlns", "http://www.w3.org/2000/svg"); s.setAttribute("width", c.width = 1200); s.setAttribute("height", c.height = 800);
    img.onload = () => { c.getContext("2d").drawImage(img, 0, 0); c.toBlob(b => b ? ok(b) : no(new Error("no picture"))); }; img.onerror = no; img.src = "data:image/svg+xml," + encodeURIComponent(s.outerHTML);
  });

  /* `links`: its sources can be opened; `focus`: its buttons can be reached with the keyboard; `closed`: what happens then; `sized`: it wants to be so large, in points; `most`: it may not be wider. */
  return function makePad(el, {links = false, focus = false, closed, sized, most = () => 640} = {}) {
    el.innerHTML = `<div class="ph"><span class="logo" aria-hidden="true">${"<i></i>".repeat(5)}</span><b></b>${Object.keys(NAME).map(k => `<button type="button" class="tap" data-p="${k}" aria-label="${NAME[k]}"${focus ? "" : ` tabindex="-1"`}>${icon(SIGN[k])}</button>`).join("")}</div>`;
    const title = el.querySelector("b"), key = k => el.querySelector(`[data-p=${k}]`), sheets = []; let at = -1, body = null, wide = 440, high = 64, scale = 1, moves = 0;
    const broad = sheet => Math.min(Math.round(sheet.wide * scale), most()), unit = () => parseFloat(getComputedStyle(el).fontSize) / 14 || 1;
    function fit() {
      wide = broad(sheets[at]); el.style.setProperty("--pw", wide);
      high = Math.max(64, 44 + Math.ceil(body.offsetHeight / unit())); el.style.setProperty("--ph", high); sized?.(wide, high);
    }
    /* As in view.rs: every column as wide as its words, and what is left is shared out evenly. */
    function columns() {
      for (const t of body.querySelectorAll("table")) {
        const u = unit(), cols = t.querySelectorAll("col"), full = wide - 48, w = [...cols].map((_, i) => Math.max(24, ...[...t.rows].map(r => r.cells[i].firstElementChild.offsetWidth / u + 1))), extra = (full - 16 * (w.length - 1) - w.reduce((a, b) => a + b)) / w.length;
        if (extra < 0) w[w.indexOf(Math.max(...w))] += extra * w.length; else w.forEach((_, i) => { w[i] += extra; });
        w.forEach((v, i) => { cols[i].style.width = ((v + (i < w.length - 1 ? 16 : 0)) / full * 100).toFixed(3) + "%"; }); t.classList.add("laid");
      }
    }
    /* Marker, ring and chart are drawn one after the other, all of them within a second. */
    function draw() {
      const all = [...body.querySelectorAll("mark,.ring,.best,.b-bars")], apart = Math.min(.55 / Math.max(all.length, 1), .25), u = unit();
      all.forEach((e, i) => {
        e.style.setProperty("--d", (i * apart).toFixed(3) + "s"); e.classList.add("drawn");
        if (e.classList.contains("ring") && !e.querySelector("svg")) { const w = e.offsetWidth / u, h = e.offsetHeight / u; e.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 ${w.toFixed(2)} ${h.toFixed(2)}" aria-hidden="true"><path pathLength="1" d="${ring(w, h)}"/></svg>`); }
      });
    }
    function put(sheet, {same = false, later = false} = {}) {
      const old = body; moves++; title.textContent = sheet.title; body = document.createElement("div"); body.className = "pb" + (later ? " later" : ""); wide = broad(sheet); body.innerHTML = sheet.blocks.map(b => BLOCK[b[0]](b, {links, wide})).join("");
      el.append(body); for (const b of body.querySelectorAll(".bar")) b.style.setProperty("--h", b.dataset.h + "px");
      if (old) { if (same || Move.calm()) old.remove(); else { old.classList.add("old"); old.inert = true; Move.away(old, {opacity: 0}, 150); Move.from(body, {opacity: 0}, .4, 1); } }
      key("save").hidden = !sheet.blocks.some(b => b[0] === "picture"); key("back").hidden = key("next").hidden = sheets.length < 2; key("back").disabled = at < 1; key("next").disabled = at > sheets.length - 2;
      el.style.setProperty("--pw", wide); columns(); fit(); if (!later) draw();
    }
    const self = {
      el, get sheet() { return sheets[at]; }, get wide() { return wide; }, get high() { return high; }, get waits() { return !!body?.querySelector(".b-wait"); },
      /* Something new comes onto it. What was only being looked for, or is said to be the same sheet, is replaced. */
      show(sheet, how = {}) { const last = sheets[at]; if (last && (how.same || last.blocks[0][0] === "wait")) sheets.splice(at, 1, sheet); else { sheets.splice(at + 1, 9, sheet); at++; if (sheets.length > 8) { sheets.shift(); at--; } } put(sheet, how); return self; },
      /* A table that fills up row by row, as they are found; `looks` says where it is looking meanwhile. When something comes between, it is all there at once. */
      async fill(sheet, looks, rest) {
        self.show(sheet, {later: true}); const mine = body, rows = [...mine.querySelectorAll("tbody tr")], look = make(`<div class="b-look is-think"><span class="logo">${"<i></i>".repeat(5)}</span><p></p></div>`), tail = [...mine.children].slice([...mine.children].findIndex(e => e.tagName === "TABLE") + 1);
        rows.forEach(r => { r.hidden = true; }); tail.forEach(e => { e.hidden = true; }); mine.append(look);
        try { for (const [i, r] of rows.entries()) { look.lastElementChild.textContent = looks[i]; fit(); await rest(620); r.hidden = false; Move.from(r, {opacity: 0, translate: "0 8px"}, .4, .9); } }
        finally { look.remove(); rows.concat(tail).forEach(r => { r.hidden = false; }); mine.classList.remove("later"); if (body === mine) { fit(); draw(); } }
      },
      turn(by) { if (!sheets[at + by]) return; at += by; put(sheets[at]); },
      size(k) { scale = Move.clamp(scale * k, .8, 1.4); columns(); fit(); },
      again() { if (body && !body.classList.contains("later")) put(sheets[at], {same: true}); },
    };
    async function answer(k, work) { let good = true; try { await work(); } catch { good = false; } const b = key(k), me = b.n = (b.n || 0) + 1; if (good) { b.innerHTML = icon(SIGN.done); b.setAttribute("aria-label", k === "copy" ? "Copied" : "Saved"); setTimeout(() => { if (me === b.n) { b.innerHTML = icon(SIGN[k]); b.setAttribute("aria-label", NAME[k]); } }, 1400); } }
    const picture = () => body.querySelector(".b-pic>svg"), words = () => [self.sheet.title, ...self.sheet.blocks.flatMap(b => b[0] === "table" ? [b[1], ...b[2]].map(r => r.map(bare).join("\t")) : b[0] === "bars" ? b[2].map(p => `${p[0]}\t${money(b[1], p[1])}`) : b[0] === "picture" ? [b[2]] : [bare(b[1])])].join("\n");
    el.addEventListener("click", e => {
      const k = e.target.closest("[data-p]")?.dataset.p; if (!k) return; if (k === "close") closed?.(); if (k === "back") self.turn(-1); if (k === "next") self.turn(1);
      if (k === "copy") answer(k, () => picture() ? navigator.clipboard.write([new ClipboardItem({"image/png": file(picture())})]) : navigator.clipboard.writeText(words()));
      if (k === "save") answer(k, async () => { const url = URL.createObjectURL(await file(picture())), a = document.createElement("a"); a.href = url; a.download = self.sheet.title + ".png"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000); });
    });
    document.fonts?.ready.then(() => { if (body && moves) { columns(); fit(); } });
    return self;
  };
})();

/* What is shown on this page. Shops, prices and spending are made up; both flags are drawn here. */
const FLAG = (name, inside) => ["picture", `<svg viewBox="0 0 900 600" role="img" aria-label="${name}">${inside}</svg>`, name.replace("The flag", "The national flag"), "Wikipedia", `https://en.wikipedia.org/wiki/Flag_of_${name.split(" ").pop()}`];
const SHOPS = [["Larkfone", 54.2, 50], ["Hilltop Mobile", 57.49, 30], ["Tin Can", 48, 80]], pounds = v => "£" + v.toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ","), MONTHS = 36;
const SPENT = [["Mon", 12.5], ["Tue", 31], ["Wed", 8.2], ["Thu", 22.9], ["Fri", 41], ["Sat", 72], ["Sun", 27]];
const DAYS = [["Wednesday", "Dry and bright", "5°", "1°"], ["Thursday", "Cloud", "6°", "3°"], ["Friday", "Rain", "8°", "5°"], ["Saturday", "Rain, then dry", "7°", "4°"], ["Sunday", "Sunny spells", "5°", "0°"]];
const SHEETS = {
  wait: (title, text, wide = 440) => ({title, wide, blocks: [["wait", text]]}),
  japan: {title: "Japan", wide: 440, blocks: [FLAG("The flag of Japan", `<path fill="#fff" d="M0 0h900v600H0z"/><circle cx="450" cy="300" r="180" fill="#bc002d"/>`)]},
  france: {title: "France", wide: 440, blocks: [FLAG("The flag of France", `<path fill="#002654" d="M0 0h301v600H0z"/><path fill="#fff" d="M300 0h301v600H300z"/><path fill="#ce1126" d="M600 0h300v600H600z"/>`)]},
  phone: {title: "iPhone 18 Pro Max", wide: 440, blocks: [["table", ["Shop", "A month", "Upfront"], SHOPS.map(([n, m, up], i) => i === 2 ? ["*" + n, `((${pounds(m)}))`, pounds(up)] : [n, pounds(m), pounds(up)])], ["text", `Example prices, over ${MONTHS} months.`]]},
  whole: i => { const [n, m, up] = SHOPS[i]; return {title: `${n}, altogether`, wide: 440, blocks: [["big", `((${pounds(m * MONTHS + up)}))`], ["text", `${MONTHS} months at ${pounds(m)}, and ${pounds(up)} upfront.`]]}; },
  weather: best => ({title: "Leeds", wide: 440, blocks: [["big", "5°"], ["text", "Dry and bright tomorrow. Take a coat, it feels like ((1°))."], ["table", ["Day", "", "High", "Low"], DAYS.map((d, i) => i === best ? ["*" + d[0], ...d.slice(1)] : d)]]}),
  spent: {title: "What the week cost", wide: 440, blocks: [["text", "You spent ==£214.60==, a third of it on Saturday."], ["bars", "£", SPENT]]},
  rest: {title: "Without Saturday", wide: 440, blocks: [["text", "==£142.60== in six days. Friday was the dearest."], ["bars", "£", SPENT.filter(d => d[0] !== "Sat")]]},
};

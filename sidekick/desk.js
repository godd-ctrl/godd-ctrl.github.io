"use strict";
/* The screen on the desk: a small PC that does what the visitor says. Every window is real HTML, and a scene changes what is there,
   so one thing leads to the next as on a real PC: the train that was found can be shown, and then circled. Nothing here is a film. */
function makeDesk(screen, env) {
  const $ = (q, e = screen) => e.querySelector(q), $$ = (q, e = screen) => [...e.querySelectorAll(q)];
  const wins = $(".wins"), cap = $(".cap"), words = $("#capwords"), answer = $("#capanswer"), jobs = $(".jobs"), clock = $("#clock");
  const make = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const STOP = Symbol("stop"), BARS = "<i></i><i></i><i></i><i></i><i></i>";
  let run = 0, z = 10, question = null, asked = "", follow = null, turn = 0, who = "Claude", name = "Sidekick", dark = false, locked = false, rolling = 0, moving = 0, busy = false, away = 0;
  const step = ms => new Promise((ok, no) => { const me = run; setTimeout(() => me === run ? ok() : no(STOP), env.calm() ? Math.min(ms, 140) : ms); });

  /* ---- the caption: resting dots, listening, a wave while it works, the mark when it is done, amber when a yes counts ---- */
  function say(text, state = "done", ask) {
    clearTimeout(away);
    const before = cap.offsetWidth;
    cap.className = "pill cap is-" + state + (text ? "" : " bare"); words.textContent = text; answer.hidden = !ask;
    if (state !== "hear") { question = ask || null; asked = ask ? text : ""; }
    cap.style.width = "auto"; const after = cap.offsetWidth + 1;
    cap.style.width = before + "px"; void cap.offsetWidth; cap.style.width = after + "px";
    if (state === "done" && !ask) away = setTimeout(() => { if (!busy && !question) cap.classList.add("away"); }, 6500);
  }

  /* ---- windows ---- */
  const WIDE = {full: [1, 1.6, 98, 96.8], left: [1, 1.6, 48.6, 96.8], right: [50.4, 1.6, 48.6, 96.8], back: [1, 1.6, 48.6, 96.8], fore: [50.4, 1.6, 48.6, 96.8], mid: [21, 7, 58, 84], corner: [63, 44, 35.6, 54], tall: [36, 3, 28, 94]};
  const SMALL = {full: [1.5, 1.6, 97, 96.8], left: [1.5, 1.6, 48, 96.8], right: [50.5, 1.6, 48, 96.8], back: [1.5, 1.6, 84, 66], fore: [17, 31, 81.5, 67.4], mid: [5, 6, 90, 86], corner: [34, 40, 64.5, 58.4], tall: [17, 3, 66, 94]};   // a phone: windows lie over each other, as on a small screen
  const slots = () => screen.clientWidth < 560 ? SMALL : WIDE;
  const NAME = {browser: "Browser", notes: "Notes", t3: "T3 Code", chat: "WhatsApp", music: "Music", files: "Downloads", app: "Reminders"};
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
    YouTube: ["youtube.com/watch", "yt", `<div class="vid"><i></i><span><b></b></span><em>3:12 / 10:00</em></div><p class="ttl">Rain on a tin roof, ten minutes</p><p class="by">Quiet Hours · 1.2M views</p><ul class="next"><li><i></i><span>Waves at night<small>8:41</small></span></li><li><i></i><span>A fire in the grate<small>12:05</small></span></li><li><i></i><span>Wind in the pines<small>9:30</small></span></li></ul>`],
    Trains: ["nationalrail.co.uk", "rail", `<p class="ttl">London King’s Cross to Leeds</p><p class="by">Wednesday 30 December, before noon</p><ul class="rows"><li><span>09:15</span><span>2 h 13 min</span><b>£32.00</b></li><li class="best"><span>10:20</span><span>2 h 09 min</span><b>£18.00</b></li><li><span>11:30</span><span>2 h 16 min</span><b>£24.00</b></li></ul>`],
    X: ["x.com/home", "feed", [["Sam Taylor", "Fixed the shed door. Only took three years."], ["The Leeds Gazette", "Snow on the tops tonight. The trains are running."], ["Priya", "Made soup. Told everyone. Nobody asked."], ["Tom at the allotment", "Leeks are in. See you in spring."], ["Five-a-side", "Thursday is on. Bring a light shirt and a dark one."],
      ["Aunt Jo", "Who has my pie dish? I will find out."], ["Quiet Hours", "New video: rain on a tin roof, ten minutes."], ["Mia", "Three days to the holiday. Not counting. Counting."], ["Corner Bakery", "The last mince pies of the year. Then we rest."], ["Dad", "How do I turn this off"],
      ["The Weather", "Tomorrow: dry, bright and cold. A good day for a walk."], ["Sam Taylor", "The shed door has fallen off again."]].map(p => post(...p)).join("")],
  };
  const up = new Map();
  let tabs = [], threads = [["Website", "Working, 12 min", "Claude", ["Read your notes", "Built the first page", "Checking it on a phone"], 2], ["Holiday photos", "Sorted", "Gemini", ["Looked through 412 photos", "Made a folder for each trip"], 2], ["Budget sheet", "Done", "Codex", ["Added up the year"], 1]];
  const dock = (app, on) => $(`.tb [data-app="${app}"]`)?.classList.toggle("on", on);
  function place(w, slot) { const r = slots()[slot]; w.dataset.slot = slot; ["--x", "--y", "--w", "--h"].forEach((k, i) => w.style.setProperty(k, r[i])); w.style.zIndex = ++z; }
  function open(app, slot) {
    let w = up.get(app);
    if (w) { if (slot) place(w, slot); else w.style.zIndex = ++z; return w; }
    w = make(`<div class="w ${app} in"><div class="wt"><b>${NAME[app]}</b><i></i></div><div class="wb">${APP[app]}</div></div>`);
    wins.append(w); up.set(app, w); place(w, slot || "mid"); void w.offsetWidth; w.classList.remove("in"); dock(app, true); screen.classList.add("full");
    if (app === "t3") draw();
    return w;
  }
  function close(app) { const w = up.get(app); if (!w) return; up.delete(app); dock(app, false); w.classList.add("in"); setTimeout(() => w.remove(), 320); screen.classList.toggle("full", up.size > 0); }
  const only = (...keep) => { for (const a of [...up.keys()]) if (!keep.includes(a)) close(a); };
  function browse(on, slot) {
    if (!tabs.includes(on)) tabs.push(on);
    const w = open("browser", slot || up.get("browser")?.dataset.slot || "full"), [url, kind, html] = PAGE[on], pg = $(".pg", w);
    $(".tabs", w).innerHTML = tabs.map(t => t === on ? `<b>${t}</b>` : `<span>${t}</span>`).join("");
    $(".url", w).textContent = url; pg.className = "pg " + kind; pg.innerHTML = html; pg.scrollTop = 0; moving++;
    return w;
  }
  function draw() {                                           // the job in front, and how far it is
    const w = up.get("t3"); if (!w) return;
    const [title, , by, steps, at] = threads[0];
    $(".threads", w).innerHTML = threads.map(([a, b], i) => `<li${i ? "" : ' class="on"'}><b>${a}</b><span>${b}</span></li>`).join("");
    $(".work", w).innerHTML = `<p class="ttl">${title}</p><p class="by">${by}</p><ol class="steps">${steps.map((s, i) => `<li class="${i < at ? "done" : i === at ? "now" : ""}">${s}</li>`).join("")}</ol>`;
  }
  function thread(title, state, at) {
    let t = threads.find(x => x[0] === title);
    if (!t) threads.push(t = [title, state, who, ["Plan it", "Build the list", "Add the reminders", "Test it"], 0]);
    t[1] = state; t[2] = who; t[4] = at; threads = [t, ...threads.filter(x => x !== t)]; draw();
  }
  wins.addEventListener("click", e => e.target.closest(".todo li")?.classList.toggle("ok"));

  /* ---- what goes on in the background stands in the corner until it is ready ---- */
  function job(id, title, note) {
    let j = $(`.job[data-id="${id}"]`);
    if (!j) { j = make(`<div class="job in" data-id="${id}"><span class="logo" aria-hidden="true">${BARS}</span><p><b></b><small></small></p><button type="button" hidden>Show</button></div>`); jobs.append(j); void j.offsetWidth; j.classList.remove("in"); }
    const b = $("button", j), set = t => { $("small", j).textContent = t; };
    $("b", j).textContent = title; set(note); j.classList.add("busy"); b.hidden = true;
    return {note: set, ready(t, then) { j.classList.remove("busy"); set(t); b.hidden = false; b.onclick = () => play(then); }};
  }
  const mins = t => +t.slice(0, 2) * 60 + +t.slice(3);
  function roll(to, ms) {
    const from = mins(clock.textContent), end = mins(to), began = performance.now(), me = ++rolling, show = m => { clock.textContent = `${String(m / 60 | 0).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
    if (env.calm()) return show(end);
    requestAnimationFrame(function f(t) { if (me !== rolling) return; const m = Math.min(1, (t - began) / ms); show(Math.round(from + (end - from) * m)); if (m < 1) requestAnimationFrame(f); });
  }
  function glide(pg) {
    const me = ++moving; let last = performance.now();
    requestAnimationFrame(function f(t) { if (me !== moving || !pg.isConnected) return; pg.scrollTop += Math.min(50, t - last) * .045; last = t; if (pg.scrollTop + pg.clientHeight >= pg.scrollHeight - 1) pg.scrollTop = 0; requestAnimationFrame(f); });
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
      const j = job("train", "Train to Leeds", "Looking at three sites");
      await step(1500); j.note("Comparing the prices"); await step(1500);
      j.ready("10:20 for £18.00", "show"); say("Found one. 10:20 from King’s Cross, £18."); follow = "show";
    }},
    show: {say: "Show me.", hear: /show|see it|open it/, async run() {
      browse("Trains", "full"); await step(420); $(".rows .best")?.classList.add("hit"); say("The cheapest one before noon."); follow = "circle";
    }},
    circle: {say: "Circle the cheapest.", hear: /circle|cheap|price/, async run() {
      if (!$(".rows")) { browse("Trains", "full"); await step(420); }
      const b = $(".rows .best b"); $("svg", b)?.remove(); $(".rows .best").classList.add("hit");
      b.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 100 60" preserveAspectRatio="none"><path pathLength="1" d="M84 13C64 1 20 1 7 24S24 58 52 58 98 46 95 25 66 2 38 6"/></svg>`);
      await step(900); say("Circled, and copied for you to paste.");
    }},
    build: {say: "Build me a reminders app.", hear: /build|\bapp\b|remind|make me/, async run() {
      close("app"); say(`On it. ${who} is building it. Carry on.`);
      const j = job("build", "Reminders app", `${who} is planning it`); thread("Reminders app", "Planning", 0); let at = 0;
      for (const [note, time] of [["building the list", "20:52"], ["adding the reminders", "21:37"], ["testing it", "22:18"]]) { await step(1150); j.note(`${who} is ${note}`); thread("Reminders app", note[0].toUpperCase() + note.slice(1), ++at); roll(time, 900); }
      await step(1250); roll("22:31", 500); j.ready("Ready to look at", "app"); thread("Reminders app", "Ready to look at", 4);
      say("Your reminders app is ready. Want to see it?"); follow = "app";
    }},
    app: {say: "Show me.", async run() { open("app", "tall"); await step(200); say("Here it is. Tick one off."); }},
    tune: {say: "Play something relaxing.", hear: /play|music|song|tune|relax/, async run() { open("music", "corner"); env.tune.play(); say("Playing."); follow = "stop"; }},
    stop: {say: "Stop.", fast: true, hear: /stop|pause|quiet|enough|silence/, async run() { const was = gliding === moving || env.tune.on; env.tune.stop(); moving++; say(was ? "Stopped." : "Nothing to stop."); }},
    invoice: {say: "Where’s my invoice?", hear: /invoice|file|where/, async run() { const w = open("files", "mid"); w.classList.remove("found"); await step(650); w.classList.add("found"); say("Found it, in Downloads."); }},
    lights: {say: () => dark ? "Turn the lights on." : "Turn the lights off.", fast: true, hear: /light|dark|night|bright/, async run() { dark = !dark; screen.classList.toggle("dark", dark); say(dark ? "Lights off." : "Lights on."); }},
    scroll: {say: "Scroll until I say stop.", hear: /scroll/, async run() { const w = browse("X", "full"); await step(300); gliding = glide($(".pg", w)); say("Scrolling. Say stop when you’ve had enough."); follow = "stop"; }},
    close: {say: "Close everything and lock the PC.", hear: /close|lock|bye|good night/, async run() {
      env.tune.stop(); moving++;
      for (const a of [...up.keys()]) { close(a); await step(110); }
      $$(".job").forEach(j => j.remove()); tabs = []; await step(380); locked = true; screen.classList.add("locked"); say("Locked. Good night.");
    }},
    yes: {say: "Yes.", fast: true, async run(q) { q ? q(true) : say("Nothing to say yes to."); }},
    no: {say: "No.", fast: true, async run(q) { q ? q(false) : say("All right."); }},
  };
  const ORDER = ["start", "side", "mum", "train", "build", "tune", "invoice", "lights", "scroll", "close"];
  const label = id => { const s = SCENES[id].say; return typeof s === "function" ? s() : s; };
  const next = () => question ? "yes" : follow || ORDER[turn % ORDER.length];

  async function play(id) {
    const sc = SCENES[id]; if (!sc) return;
    const me = ++run, q = question; question = null; follow = null; busy = true; answer.hidden = true; env.changed();
    try {
      if (locked) { locked = false; screen.classList.remove("locked"); clock.textContent = "20:14"; await step(380); }
      if (!sc.fast) { say("", "think"); await step(440); }
      await sc.run(q);
      if (ORDER.includes(id)) turn = ORDER.indexOf(id) + 1;
    } catch (e) { if (e !== STOP) throw e; }
    if (me === run) { busy = false; env.changed(); }
  }
  /* Words of their own: the nearest thing this small PC can do. */
  function match(said) {
    const t = said.toLowerCase().replace(/[’']/g, "").trim();
    if (question && /^(yes|yeah|yep|ok|sure|send|do it)/.test(t)) return "yes";
    if (question && /^(no|nope|dont|stop|leave)/.test(t)) return "no";
    if (/show|see it|open it/.test(t)) return follow === "app" ? "app" : "show";
    return ["stop", "circle", "scroll", "close", "start", "mum", "train", "build", "tune", "invoice", "lights", "side"].find(id => SCENES[id].hear.test(t)) || null;
  }
  cap.addEventListener("click", e => { if (e.target.matches("[data-yes]")) play("yes"); if (e.target.matches("[data-no]")) play("no"); });

  return {
    play, next, label, match, chips: ORDER.slice(0, 8),
    get busy() { return busy; },
    hear(text) { say(text ? `“${text}”` : "", "hear"); },
    unsaid() { if (question) say(asked, "ask", question); else cap.classList.add("away"); },
    unheard() { say("I didn’t catch that."); },
    cant() { say("That one needs the real Sidekick."); },
    beat(levels) { const w = up.get("music"); if (w) $$(".cover i", w).forEach((e, i) => e.style.setProperty("--h", (.16 + .84 * levels[i]).toFixed(2))); },
    name(n) { name = n; env.changed(); },
    who(w) { who = w; },
  };
}

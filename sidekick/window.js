"use strict";
/* Live settings window of Sidekick: data-driven like parts/panel/src/view.rs, animated with Move from motion.js. */
function makePanel(el, {name = "Sidekick", renamed, moves, movement = 0} = {}) {
  const NS = "http://www.w3.org/2000/svg";
  const ICONS = {
    search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 20.5 20.5",
    home: "M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z",
    tutorial: "M2.5 9.5 12 5l9.5 4.5L12 14 2.5 9.5ZM6.5 11.5v4.5c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4.5M20 10.5v5.5",
    routines: "M13.5 2.5 5.5 13h6l-1.5 8.5L18.5 11h-6l1-8.5Z",
    activity: "M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9M4.5 4.5V9H9M12 8v4.2l2.8 1.8",
    captions: "M3.5 6.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM10.8 10a2.3 2.3 0 1 0 0 4M17.2 10a2.3 2.3 0 1 0 0 4",
    voice: "M9 5.5a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM6 10.5a6 6 0 0 0 12 0M12 16.5V20.5M9 20.5h6",
    memory: "M6 3.5h12a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 6 3.5ZM4.5 8h15M8.5 12h7",
    safety: "M12 3.2 19 6.2v5.3c0 4.5-3 7.8-7 9.3-4-1.5-7-4.8-7-9.3V6.2z",
    general: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM10.4 3.1h3.2L14.6 5.7 17.2 4.6 19.4 6.8 18.3 9.4 20.9 10.4v3.2L18.3 14.6 19.4 17.2 17.2 19.4 14.6 18.3 13.6 20.9h-3.2L9.4 18.3 6.8 19.4 4.6 17.2 5.7 14.6 3.1 13.6v-3.2L5.7 9.4 4.6 6.8 6.8 4.6 9.4 5.7Z",
    account: "M12 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM5 20a7 7 0 0 1 14 0",
    chevron: "m6.5 9.5 5.5 5.5 5.5-5.5", cross: "M6 6 18 18M18 6 6 18", tick: "m5 12.5 4.5 4.5 9.5-10",
    bin: "M5 7h14M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M7 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h5.4a1.5 1.5 0 0 0 1.5-1.4L17 7M10.5 11v5.5M13.5 11v5.5",
    min: "M4 12h16", max: "M4.5 4.5h15v15h-15z", close: "M5 5 19 19M19 5 5 19",
    grip: "M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01",
  };
  const WELLS = [{label: "White", rgb: "#fafbfe"}, {label: "Charcoal", rgb: "#141822"}, {label: "Sky blue", rgb: "#66c4f8"}, {label: "Rainbow", rgb: null}];
  const RB = ["#ff5d73", "#ffb340", "#3ecf8e", "#4c8dff", "#b07cff"], STYLES = ["dark", "light", "glass", "neon", "subtitles"];
  const PLACES = ["Top", "Bottom", "Next to the pointer"], KEYS = ["Right Ctrl", "Right Alt", "F9", "Caps Lock"], AIS = ["Automatic", "Claude Code", "Codex", "Off"];

  const h = (tag, cls, text, attrs) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (tag === "button") e.type = "button";
    if (attrs) for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    return e;
  };
  const ico = (k, cls) => {
    const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    for (const [a, v] of [["viewBox", "0 0 24 24"], ["fill", "none"], ["stroke", "currentColor"], ["stroke-width", k === "grip" ? "2.6" : "1.5"], ["stroke-linecap", "round"], ["stroke-linejoin", "round"], ["aria-hidden", "true"]]) s.setAttribute(a, v);
    if (cls) s.setAttribute("class", cls);
    p.setAttribute("d", ICONS[k]); s.append(p); return s;
  };
  const radioKey = (btns, i, fn) => e => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault(); const n = (i + (e.key === "ArrowRight" ? 1 : -1) + btns.length) % btns.length; fn(n); btns[n].focus();
  };

  /* ---- live state ---- */
  const st = {
    name: String(name || "Sidekick").trim() || "Sidekick", page: 1, closed: false, query: "",
    sw: {log: true, mute: true, full_pc: true, own_ais: true, ask_send: true, autostart: true},
    talkKey: 0, speak: 0, movement, ai: 0, working: {stopped: false, shown: false},
    cap: {style: "dark", place: 0, size: 45, well: 2, colored: false},
    tour: {
      open: 1,
      levels: [
        {title: "First words", steps: [
          {t: "Open something", h: "Hold {key}, say “Open Notepad”, and let go.", done: true},
          {t: "Write without typing", h: "Now say “Write a shopping list: milk, eggs and coffee”.", done: true},
          {t: "Ask about your screen", h: "Point the mouse at anything and ask “What’s this?”", done: true},
          {t: "Set a timer", h: "Say “Set a timer for one minute”.", done: true},
        ]},
        {title: "Make it yours", steps: [
          {t: "Give it a name", h: "Say “I’ll call you Buddy”, or any name you like.", done: true},
          {t: "Teach it something", h: "Say “Remember I like tea”, or anything true about you.", done: true},
          {t: "Build your start", h: "What do you open every morning? Say “When I say {name} start, open my email and YouTube”, with your own things in it.", done: false},
          {t: "Use it", h: "Say “{name} start” to open those apps and sites again.", done: false},
        ]},
        {title: "Your whole PC", steps: [
          {t: "Two things at once", h: "Say “Open YouTube on the left and Notepad on the right”.", done: false},
          {t: "Change a setting", h: "Say “Turn the volume to 30”, or “Turn on dark mode”.", done: false},
          {t: "Find a file", h: "Say “Find the last thing I downloaded”.", done: false},
          {t: "Get an app", h: "Say “Get me Spotify”. Sidekick always asks before installing.", done: false},
        ]},
        {title: "Errands", steps: [
          {t: "Ask the web", h: "Say “What’s in the news today?”", done: false},
          {t: "A screen of its own", h: "Say “Show me the flag of Japan”, or anything you’d like to look at.", done: false},
          {t: "Put it away", h: "That small window is Sidekick’s own pad. Say “Close it”.", done: false},
          {t: "Work in the background", h: "Say “Find a train from Leeds to London tomorrow, in the background”.", done: false},
          {t: "Fill a basket", h: "Say “Find an umbrella under £15 and put it in my basket”.", done: false},
        ]},
        {title: "Your team", steps: [
          {t: "One place for all your AIs", h: "Say “Get me T3 Code” (free), or press Skip for now.", done: false},
          {t: "Connect your first AI", h: "Open T3 Code and sign in to Claude, ChatGPT or Google.", done: false},
          {t: "Give it real work", h: "Say “Make me a page that counts down to my birthday”.", done: false},
          {t: "Check in", h: "Say “How’s it going?”", done: false},
        ]},
      ],
    },
    routines: [
      {id: 1, own: true, name: "", help: "YouTube, WhatsApp and Notes on the right screen", lines: ["Open YouTube", "Open WhatsApp", "Open Notes on the right screen"]},
      {id: 2, name: "Movie time", help: "Lights down, Netflix, full screen, volume 40", lines: ["Lights down", "Open Netflix, full screen", "Volume 40"]},
    ],
    ed: {id: 0, name: "Good night", lines: ["Close everything", "Dark mode on, volume 10"]},
    diaryToday: [
      {id: 9, t: "Open the train timetable for tomorrow morning", h: "It’s open.", time: "14:42"},
      {id: 8, t: "Text Alex I’ll be ten minutes late", h: "Sent.", time: "13:18"},
      {id: 7, t: "Scroll until I tell you to stop", h: "", time: "13:02"},
    ],
    diaryYest: [{id: 5, t: "Play some jazz", h: "It’s playing.", time: "21:10"}],
    mem: {
      notes: [{id: 1, t: "Mum is on WhatsApp", h: ""}, {id: 2, t: "Invoices go in the Tax folder", h: ""}],
      lessons: [{id: 3, t: "Unsend a WhatsApp message", h: "Right-click the message, Delete, Delete for everyone"}],
      ways: [{id: 4, t: "Open Calculator", h: ""}, {id: 5, t: "Open a new tab", h: "Ctrl+T opens a new tab"}, {id: 6, t: "Open YouTube and scroll down", h: "Open youtube.com. Scroll down"}],
    },
  };
  let nextId = 20, undoTimer = 0, undoEl = null, menuEl = null, sheetEl = null, capRef = null, tourRef = null, edRef = null, moveRef = null, closing = false;
  const sub = s => s.replace(/\{name\}/g, st.name).replace(/\{key\}/g, KEYS[st.talkKey]);
  const rName = r => r.own ? `${st.name} start` : r.name;
  const litBars = () => st.tour.levels.map(l => l.steps.filter(s => s.done).length / l.steps.length);
  const litCount = () => litBars().filter(v => v >= 1).length;

  /* ---- page data (mirrors parts/panel/examples/pictures.rs) ---- */
  function pages() {
    const lv = st.tour.levels[st.tour.open], nextIdx = lv.steps.findIndex(s => !s.done);
    return [
      {name: "Home", icon: "home", group: 0, items: [
        {k: "hero", title: `Hold ${KEYS[st.talkKey]} and talk.`, sub: "Let go, and it’s done."},
        {k: "heading", text: "Working on"},
        {k: "list", id: "working", rows: [
          {id: 1, t: "Reminders app", h: st.working.stopped ? "Stopped." : "The list works, now the reminders. 24 minutes.", btns: [st.working.stopped ? "Resume" : "Stop"]},
          {id: 2, t: "Birthday page", h: st.working.shown ? "Opened in your browser." : "It counts down.", btns: ["Show me"]},
        ]},
        {k: "list", id: "today", title: "Today", action: {label: "Show all", go: 3}, empty: "Nothing yet today.", rows: st.diaryToday.map(r => ({id: r.id, t: r.t, h: "", right: r.time}))},
      ]},
      {name: "Tutorial", icon: "tutorial", group: 0, items: [
        {k: "tour"},
        {k: "list", id: "steps", title: `Level ${st.tour.open + 1} · ${lv.title}`, rows: lv.steps.map((s, i) => ({
          id: i + 1, t: s.t, h: i === nextIdx ? sub(s.h) : "", done: s.done ? true : null, tap: i !== nextIdx, btns: i === nextIdx ? ["Skip"] : [],
        }))},
        {k: "gap"},
        {k: "list", id: "levels", rows: st.tour.levels.map((l, i) => i === st.tour.open ? null : {
          id: i + 1, t: `Level ${i + 1} · ${l.title}`, h: "", tap: true,
          done: l.steps.every(s => s.done) ? true : null, right: l.steps.every(s => s.done) ? "" : `${l.steps.filter(s => s.done).length} of ${l.steps.length}`,
        }).filter(Boolean)},
      ]},
      {name: "Routines", icon: "routines", group: 0, items: [
        {k: "list", id: "routines", rows: st.routines.map(r => ({id: r.id, t: rName(r), h: r.help, btns: ["Run", "Edit"]}))},
        {k: "editor"},
      ]},
      {name: "Activity", icon: "activity", group: 0, items: [
        {k: "sw", id: "log", t: "Save activity", h: "What you asked and what happened. Stays on this PC."},
        {k: "btn", id: "open_diary", t: "Full activity", h: "As a text file.", label: "Open"},
        {k: "list", id: "diaryToday", title: "Today", empty: "Nothing yet.", rows: st.diaryToday.map(r => ({id: r.id, t: r.t, h: r.h, right: r.time, bin: true}))},
        {k: "list", id: "diaryYest", title: "Yesterday", empty: "Nothing yet.", rows: st.diaryYest.map(r => ({id: r.id, t: r.t, h: r.h, right: r.time, bin: true}))},
      ]},
      {name: "Captions", icon: "captions", group: 1, items: [
        {k: "sample"}, {k: "heading", text: "Style"}, {k: "styles"},
        {k: "choice", id: "place", t: "Position", h: "Where captions appear.", opts: PLACES, at: st.cap.place},
        {k: "slider", id: "look_size", t: "Size", h: "", val: st.cap.size},
        {k: "heading", text: "Colours"}, {k: "wells", id: "look_text", t: "Text"},
      ]},
      {name: "Voice", icon: "voice", group: 1, items: [
        {k: "choice", id: "talk_key", t: "Talk key", h: "Hold while you talk, then let go.", opts: KEYS, at: st.talkKey},
        {k: "seg", id: "speak", t: "Answers", h: "Or say “Talk to me” or “Captions only”.", opts: ["Captions", "Voice"], at: st.speak},
        {k: "sw", id: "mute", t: "Mute the PC while I talk", h: `So ${st.name} hears you clearly.`},
      ]},
      {name: "Memory", icon: "memory", group: 1, items: [
        {k: "list", id: "notes", title: "What you’ve told me", empty: "Nothing yet.", rows: st.mem.notes.map(r => ({id: r.id, t: r.t, h: r.h, bin: true}))},
        {k: "list", id: "lessons", title: "What you’ve shown me", empty: "Nothing yet.", rows: st.mem.lessons.map(r => ({id: r.id, t: r.t, h: r.h, bin: true}))},
        {k: "list", id: "ways", title: "What has worked", empty: "Nothing yet.", rows: st.mem.ways.map(r => ({id: r.id, t: r.t, h: r.h, bin: true}))},
        {k: "btn", id: "forget_all", t: "", h: "", label: "Forget everything"},
      ]},
      {name: "Safety", icon: "safety", group: 2, items: [
        {k: "sw", id: "full_pc", t: "File access", h: "Finds, reads and changes files when you ask."},
        {k: "sw", id: "own_ais", t: "Your own AIs", h: "Let your installed AIs do big jobs for you."},
        {k: "heading", text: "Asks first"},
        {k: "sw", id: "ask_pay", t: "Before paying", h: "Shows the total and waits for your yes.", fixed: true},
        {k: "sw", id: "ask_delete", t: "Before deleting for good", h: "Files, messages and accounts.", fixed: true},
        {k: "sw", id: "ask_install", t: "Before installing", h: "Shows who made it and any warnings.", fixed: true},
        {k: "sw", id: "ask_send", t: "Before sending", h: "Shows who it’s to and what it says."},
      ]},
      {name: "General", icon: "general", group: 2, items: [
        {k: "sw", id: "autostart", t: "Start with Windows", h: "Ready as soon as you sign in."},
        {k: "seg", id: "movement", t: "Animations", h: "In this window and in the captions.", opts: ["As Windows", "On", "Off"], at: st.movement},
        {k: "field", id: "name", t: "What you call it", h: `Use it in routines, like “${st.name} start”.`, val: st.name, hint: "Sidekick", max: 24},
        {k: "gap"},
        {k: "btn", id: "setup_again", t: "Welcome guide", h: "Set up your mic and talk key again.", label: "Open"},
        {k: "btn", id: "quit", t: `Quit ${st.name}`, h: `Stops ${st.name} until you open it again.`, label: "Quit"},
        {k: "note", text: "Version 1.0"},
      ]},
      {name: "Account", icon: "account", group: 2, items: [
        {k: "btn", id: "manage", t: "Sidekick", h: "£9.99 a month. Next payment on 28 January.", label: "Manage"},
        {k: "meter", t: "Used this month", h: "Plenty left.", part: .45},
        {k: "heading", text: "Your own AIs"},
        {k: "choice", id: "ai", t: "T3 Code", h: "Ready. Gets the big jobs.", opts: AIS, at: st.ai},
        {k: "list", id: "ais", rows: [{id: 1, t: "Claude Code", h: "Signed in."}, {id: 2, t: "Codex", h: "Signed in."}]},
      ]},
    ];
  }

  /* ---- window shell, sidebar & search ---- */
  el.replaceChildren();
  const winBtns = h("div", "p-win"), side = h("aside", "p-side"), main = h("div", "p-main");
  const sWrap = h("div", "p-search"), sInp = h("input", "", null, {type: "search", placeholder: "Search", "aria-label": "Search settings", autocomplete: "off", spellcheck: "false"});
  const sClr = h("button", "p-clr", null, {"aria-label": "Clear search"}); sClr.append(ico("cross"));
  sWrap.append(ico("search", "p-sico"), sInp, sClr);
  const nav = h("nav", "p-nav", null, {role: "tablist", "aria-label": "Settings pages"}), navPill = h("div", "p-pill", null, {"aria-hidden": "true"}), foundBox = h("div", "p-found");
  foundBox.hidden = true; side.append(sWrap, nav, foundBox);
  for (const [k, lbl, cls, fn] of [["min", "Minimise", "", closeWindow], ["max", "Maximise", "", () => Move.from(el, {scale: "1.018"}, .3, .62)], ["close", "Close", "p-close", closeWindow]]) {
    const b = h("button", cls, null, {"aria-label": lbl}); b.append(ico(k)); b.onclick = fn; winBtns.append(b);
  }
  el.append(side, main, winBtns);

  const initPages = pages(), tabBtns = []; nav.append(navPill);
  initPages.forEach((p, i) => {
    const b = h("button", "p-tab" + (i && p.group !== initPages[i - 1].group ? " p-gap" : ""), null, {role: "tab", "aria-selected": i === st.page});
    b.append(ico(p.icon), h("span", "", p.name)); b.onclick = () => openPage(i);
    b.onkeydown = e => {
      const step = (e.key === "ArrowDown" || e.key === "ArrowRight") ? 1 : (e.key === "ArrowUp" || e.key === "ArrowLeft") ? -1 : 0;
      if (!step) return; e.preventDefault(); const n = (i + step + tabBtns.length) % tabBtns.length; openPage(n); tabBtns[n].focus();
    };
    nav.append(b); tabBtns.push(b);
  });
  const navSpr = {
    x: new Move.Spring(0, v => { navPill.style.left = v.toFixed(1) + "px"; }, .24, .82, .1),
    y: new Move.Spring(0, v => { navPill.style.top = v.toFixed(1) + "px"; }, .24, .82, .1),
    w: new Move.Spring(192, v => { navPill.style.width = v.toFixed(1) + "px"; }, .24, .82, .1),
  };
  const placeNav = snap => {
    const b = tabBtns[st.page]; if (!b) return; const fn = snap ? "set" : "to";
    navSpr.x[fn](b.offsetLeft); navSpr.y[fn](b.offsetTop); navSpr.w[fn](b.offsetWidth);
    if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({left: b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior: snap || Move.calm() ? "auto" : "smooth"});      // only the row of icons, never the page
  };
  new ResizeObserver(() => placeNav(true)).observe(nav);

  function renderSearch() {
    const q = st.query.trim().toLowerCase().split(/\s+/).filter(Boolean), on = q.length > 0;
    sWrap.classList.toggle("has", on); nav.hidden = on; foundBox.hidden = !on;
    if (!on) { placeNav(true); return; }
    const all = pages(), match = arr => q.every(w => arr.some(s => s && s.toLowerCase().includes(w))), hits = [];
    all.forEach((p, pi) => {
      let added = 0;
      p.items.forEach((it, ii) => {
        const words = [it.t, it.h, it.text, it.label, ...(it.opts || []), ...(it.rows || []).flatMap(r => [r.t, r.h])];
        if (it.k === "styles") words.push("Style", ...STYLES); if (it.k === "wells") words.push(...WELLS.map(w => w.label)); if (it.k === "editor") words.push("New routine", st.ed.name);
        if (match(words)) { hits.push({pi, ii, icon: p.icon, page: p.name, title: it.t || it.title || it.text || it.label || it.rows?.[0]?.t || p.name}); added++; }
      });
      if (!added && match([p.name])) hits.push({pi, ii: 0, icon: p.icon, page: p.name, title: p.name});
    });
    hits.sort((a, b) => Number(!match([a.title])) - Number(!match([b.title])));
    foundBox.replaceChildren();
    if (!hits.length) { foundBox.append(h("p", "p-found-empty", "Nothing found.")); return; }
    hits.slice(0, 11).forEach(hit => {
      const b = h("button", "p-hit"); b.append(ico(hit.icon), h("span", "p-hit-t", hit.title), h("span", "p-hit-p", hit.page));
      b.onclick = () => { st.query = ""; sInp.value = ""; renderSearch(); openPage(hit.pi, hit.ii); }; foundBox.append(b);
    });
  }
  sInp.oninput = () => { st.query = sInp.value; renderSearch(); };
  sInp.onkeydown = e => { if (e.key === "Enter" && st.query.trim()) { e.preventDefault(); foundBox.querySelector(".p-hit")?.click(); } else if (e.key === "Escape" && st.query) { e.preventDefault(); st.query = ""; sInp.value = ""; renderSearch(); } };
  sClr.onclick = () => { st.query = ""; sInp.value = ""; renderSearch(); sInp.focus(); };

  /* ---- overlays: menu, dialog, undo, close ---- */
  const closeMenu = () => { menuEl?.remove(); menuEl = null; };
  function openMenu(btn, opts, at, pick) {
    closeMenu();
    const veil = h("div", "p-veil"), menu = h("div", "p-menu", null, {role: "listbox"}); let hot = at;
    const rows = opts.map((o, i) => {
      const b = h("button", "p-opt" + (i === hot ? " hot" : ""), null, {role: "option", "aria-selected": i === at});
      b.append(h("span", "", o)); if (i === at) b.append(ico("tick"));
      b.onmouseenter = () => { rows[hot]?.classList.remove("hot"); hot = i; b.classList.add("hot"); };
      b.onclick = () => { closeMenu(); pick(i); btn.focus(); }; menu.append(b); return b;
    });
    const er = el.getBoundingClientRect(), br = btn.getBoundingClientRect();
    veil.append(menu); el.append(veil); menuEl = veil;
    const mw = Math.max(menu.offsetWidth, br.width + 12, 140), mh = menu.offsetHeight;
    menu.style.left = Move.clamp(br.right - er.left - mw + 6, 8, er.width - mw - 8) + "px";
    menu.style.top = Move.clamp(br.top - er.top + br.height / 2 - (6 + at * 32 + 16), 38, er.height - mh - 10) + "px";
    menu.style.minWidth = mw + "px";
    Move.from(menu, {opacity: 0, scale: ".96", translate: "0 -4px"}, .18, .92);
    rows[hot]?.focus();
    veil.onmousedown = e => { if (e.target === veil) { closeMenu(); btn.focus(); } };
    veil.onkeydown = e => {
      if (e.key === "Escape") { e.preventDefault(); closeMenu(); btn.focus(); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); rows[hot]?.classList.remove("hot"); hot = (hot + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length; rows[hot].classList.add("hot"); rows[hot].focus(); }
    };
  }
  function openAsk(title, body, yesLabel, onYes, opener) {
    sheetEl?.remove();
    const veil = h("div", "p-ask-veil"), sheet = h("div", "p-sheet", null, {role: "dialog", "aria-modal": "true"});
    const act = h("div", "p-sheet-act"), no = h("button", "p-btn p-btn-quiet", "Cancel"), yes = h("button", "p-btn p-btn-red", yesLabel);
    const close = () => { veil.remove(); sheetEl = null; opener?.focus(); };
    no.onclick = close; yes.onclick = () => { veil.remove(); sheetEl = null; onYes(); };
    veil.onmousedown = e => { if (e.target === veil) close(); };
    veil.onkeydown = e => { if (e.key === "Escape") { e.preventDefault(); close(); } else if (e.key === "Tab") { e.preventDefault(); (document.activeElement === no ? yes : no).focus(); } };
    act.append(no, yes); sheet.append(h("h3", "p-sheet-t", title), h("p", "p-sheet-b", body), act);
    veil.append(sheet); el.append(veil); sheetEl = veil; Move.from(sheet, {opacity: 0, scale: ".94"}, .2, .9); no.focus();
  }
  function showUndo(label, restore) {
    clearTimeout(undoTimer); undoEl?.remove();
    const bar = h("div", "p-undo", null, {role: "status"}), btn = h("button", "", "Undo");
    btn.onclick = () => { clearTimeout(undoTimer); bar.remove(); undoEl = null; restore(); };
    bar.append(h("span", "", label), btn); el.append(bar); undoEl = bar;
    Move.from(bar, {opacity: 0, translate: "0 12px"}, .22, .85);
    undoTimer = setTimeout(() => { bar.remove(); undoEl = null; }, 4000);
  }
  function closeWindow() {
    if (st.closed || closing) return; closing = true; closeMenu(); sheetEl?.remove(); undoEl?.remove();
    const finish = () => {
      closing = false; st.closed = true; el.classList.add("p-closed"); side.hidden = main.hidden = winBtns.hidden = true;
      const b = h("button", "p-reopen", "Open it again");
      b.onclick = () => { b.remove(); st.closed = false; el.classList.remove("p-closed"); side.hidden = main.hidden = winBtns.hidden = false; placeNav(true); Move.from(el, {opacity: 0, scale: ".94"}, .26, .84); };
      el.append(b); Move.from(b, {opacity: 0, scale: ".92"}, .24, .85); b.focus();
    };
    if (Move.calm()) return finish();
    el.animate([{opacity: 1, scale: "1"}, {opacity: 0, scale: ".92"}], {duration: 180, easing: "cubic-bezier(.4,0,1,1)"}).finished.then(finish, finish);
  }

  /* ---- interactive helpers ---- */
  function updateSample(snap) {
    if (!capRef) return;
    const {sky, pill, txt} = capRef, c = st.cap, w = WELLS[c.well], scale = .72 + (c.size / 100) * .62;
    sky.dataset.look = c.style; pill.classList.toggle("p-rb", c.colored && !w.rgb);
    if (c.colored && w.rgb) { pill.style.color = w.rgb; txt.textContent = "It’s playing."; }
    else if (c.colored && !w.rgb) { pill.style.color = ""; txt.replaceChildren(...[..."It’s playing."].map((ch, i) => { const sp = h("i", "", ch); sp.style.color = RB[i % RB.length]; return sp; })); }
    else { pill.style.color = ""; txt.textContent = "It’s playing."; }
    const ph = pill.offsetHeight || 45, sw = sky.offsetWidth || 604, sh = sky.offsetHeight || 148, fn = snap ? "set" : "to";
    capRef.sx[fn](c.place === 2 ? sw * .58 : sw / 2);
    capRef.sy[fn](c.place === 0 ? 22 + ph / 2 : c.place === 1 ? sh - 22 - ph / 2 : sh * .56);
    capRef.sc[fn](scale);
  }
  function advanceTour(stepIdx) {
    const lv = st.tour.levels[st.tour.open];
    let idx = stepIdx != null && !lv.steps[stepIdx]?.done ? stepIdx : lv.steps.findIndex(s => !s.done);
    if (idx < 0) {
      const next = st.tour.levels.findIndex(l => l.steps.some(s => !s.done));
      if (next >= 0) st.tour.open = next;
      else { st.tour.levels.forEach((l, i) => l.steps.forEach((s, j) => { s.done = i === 0 || (i === 1 && j < 2); })); st.tour.open = 1; }
      return renderPage(false);
    }
    lv.steps[idx].done = true; const filled = lv.steps.every(s => s.done), cur = st.tour.open, parts = litBars();
    if (tourRef) {
      tourRef.spr.forEach((sp, i) => sp.to(parts[i])); Move.roll(tourRef.title, `${litCount()} of 5 bars lit`);
      if (filled) {
        const br = tourRef.bars[cur].getBoundingClientRect(); Move.burst(br.left + br.width / 2, br.top + 4, 16, .85);
        const nxt = st.tour.levels.findIndex((l, i) => i > cur && l.steps.some(s => !s.done)); if (nxt >= 0) st.tour.open = nxt;
      }
    }
    renderTourLists();
  }
  function renderTourLists() {
    if (!tourRef) return; tourRef.lists.replaceChildren();
    pages()[1].items.slice(1).forEach((it, idx) => drawItem(tourRef.lists, it, idx + 1, {card: null}));
  }
  function renderEditor() {
    if (!edRef) return;
    const {head, nInp, ul, act} = edRef;
    head.textContent = st.ed.id ? "Edit routine" : "New routine"; nInp.value = st.ed.name;
    const syncLines = () => { st.ed.lines = [...ul.querySelectorAll("input")].map(i => i.value); };
    edRef.mkLine = val => {
      const li = h("li", "p-line"), inp = h("input", "", null, {type: "text", "aria-label": "Routine step"}); inp.value = val; inp.oninput = syncLines;
      const grip = h("button", "grip", null, {"aria-label": "Reorder line"}), rm = h("button", "p-rm", null, {"aria-label": "Remove line"});
      grip.append(ico("grip")); rm.append(ico("cross"));
      rm.onclick = () => Move.flip(() => [...ul.children], () => { li.remove(); syncLines(); }, {quick: .3, damp: .86});
      li.append(inp, grip, rm); return li;
    };
    ul.replaceChildren(...st.ed.lines.map(edRef.mkLine));
    act.replaceChildren();
    if (st.ed.id) {
      const del = h("button", "p-btn p-ed-del", "Delete");
      del.onclick = () => openAsk(`Delete “${st.ed.name.trim() || "routine"}”?`, "This can’t be undone.", "Delete", () => { st.routines = st.routines.filter(r => r.id !== st.ed.id); st.ed = {id: 0, name: "", lines: []}; renderPage(false); }, del);
      act.append(del);
    }
    const cancel = h("button", "p-btn", "Cancel"), save = h("button", "p-btn p-btn-main", "Save");
    cancel.onclick = () => { st.ed = {id: 0, name: "", lines: []}; renderEditor(); };
    save.onclick = () => {
      const nm = st.ed.name.trim(), ls = st.ed.lines.map(s => s.trim()).filter(Boolean);
      if (!nm && !ls.length) { nInp.focus(); return; }
      const item = {id: st.ed.id || ++nextId, name: nm || "New routine", help: ls.join(", "), lines: ls.length ? ls : [nm || "New routine"]};
      st.routines = [item, ...st.routines.filter(r => r.id !== item.id)]; st.ed = {id: 0, name: "", lines: []}; renderPage(false);
    };
    act.append(cancel, save);
  }

  /* ---- item & row renderer ---- */
  function drawItem(root, it, idx, ctx) {
    const isRow = ["sw", "seg", "choice", "slider", "wells", "meter", "field"].includes(it.k) || (it.k === "btn" && it.t) || (it.k === "list" && !it.title);
    if (!isRow) ctx.card = null;
    const openCard = () => ctx.card || (ctx.card = root.appendChild(h("div", "p-card")));
    const mkRow = (t, help) => {
      const r = h("div", "p-row"), tx = h("div", "p-txt"); r.dataset.item = String(idx);
      if (t) tx.append(h("div", "p-title", t)); if (help) tx.append(h("div", "p-help", help));
      r.append(tx); openCard().append(r); return {r, tx};
    };

    if (it.k === "hero") {
      const d = h("div", "p-hero"), bars = h("div", "p-bars-sm", null, {"aria-hidden": "true"});
      for (let i = 0; i < 5; i++) bars.append(h("i"));
      d.append(bars, h("h1", "p-hero-t", it.title), h("p", "p-hero-s", it.sub)); root.append(d);
    } else if (it.k === "tour") {
      const d = h("div", "p-tour"), box = h("div", "p-tbars"), title = h("h1", "p-tour-t", `${litCount()} of 5 bars lit`), go = h("button", "p-btn p-btn-main p-btn-lg", "Go on");
      go.onclick = () => advanceTour();
      const bars = [], spr = [];
      litBars().forEach(p => {
        const b = h("div", "p-tbar"), fill = h("i"); b.append(fill); box.append(b); bars.push(b);
        spr.push(new Move.Spring(p, v => { fill.style.transform = `translateY(${((1 - Move.clamp(v, 0, 1)) * 100).toFixed(2)}%)`; }, .46, .76, .003).set(p));
      });
      d.append(box, title, go); const lists = h("div", "p-tour-lists"); root.append(d, lists); tourRef = {bars, spr, title, lists};
    } else if (it.k === "heading") {
      const row = h("div", "p-h2-row"); row.append(h("h2", "p-h2", it.text)); root.append(row);
    } else if (it.k === "note") {
      root.append(h("p", "p-note", it.text));
    } else if (it.k === "sw") {
      const {r} = mkRow(it.t, it.h), end = h("div", "p-end");
      if (it.fixed) end.append(h("span", "p-val", "Always"));
      else {
        const sw = h("button", "p-sw", null, {role: "switch", "aria-checked": st.sw[it.id], "aria-label": it.t}), k = h("i"); sw.append(k);
        const s = new Move.Spring(st.sw[it.id] ? 1 : 0, x => {
          const stw = Math.min(Math.abs(s.v) / 13, 1) * 3, c = (a, b) => Math.round(a + (b - a) * Move.clamp(x, 0, 1));
          sw.style.background = `rgb(${c(209, 29)},${c(209, 29)},${c(214, 31)})`;
          k.style.left = (2 + 16 * x - stw / 2).toFixed(2) + "px"; k.style.width = (20 + stw).toFixed(2) + "px";
        }, .26, .7, .002);
        s.set(st.sw[it.id] ? 1 : 0);
        sw.onclick = e => { e.stopPropagation(); const v = (st.sw[it.id] = !st.sw[it.id]); sw.setAttribute("aria-checked", String(v)); s.to(v ? 1 : 0); };
        r.classList.add("p-tap"); r.onclick = () => sw.click(); end.append(sw);
      }
      r.append(end);
    } else if (it.k === "choice") {
      const {r} = mkRow(it.t, it.h), end = h("div", "p-end"), b = h("button", "p-btn p-choice", null, {"aria-haspopup": "listbox"}), lbl = h("span", "", it.opts[it.at]);
      b.append(lbl, ico("chevron"));
      b.onclick = () => openMenu(b, it.opts, it.id === "place" ? st.cap.place : it.id === "talk_key" ? st.talkKey : st.ai, n => {
        lbl.textContent = it.opts[n];
        if (it.id === "place") { st.cap.place = n; updateSample(false); } else if (it.id === "talk_key") st.talkKey = n; else st.ai = n;
      });
      end.append(b); r.append(end);
    } else if (it.k === "seg") {
      const {r} = mkRow(it.t, it.h), end = h("div", "p-end"), seg = h("div", "p-seg", null, {role: "radiogroup", "aria-label": it.t}), thumb = h("div", "p-seg-thumb", null, {"aria-hidden": "true"});
      seg.append(thumb);
      const sx = new Move.Spring(2, v => { thumb.style.left = v.toFixed(1) + "px"; }, .24, .82, .1), sw = new Move.Spring(60, v => { thumb.style.width = v.toFixed(1) + "px"; }, .24, .82, .1);
      const btns = it.opts.map((o, i) => { const b = h("button", "", o, {role: "radio", "aria-checked": i === it.at}); seg.append(b); return b; });
      const pick = (n, snap, told) => { st[it.id] = n; if (!snap && !told && it.id === "movement") moves?.(n); btns.forEach((b, i) => b.setAttribute("aria-checked", String(i === n))); sx[snap ? "set" : "to"](btns[n].offsetLeft); sw[snap ? "set" : "to"](btns[n].offsetWidth); };
      btns.forEach((b, i) => { b.onclick = () => pick(i, false); b.onkeydown = radioKey(btns, i, n => pick(n, false)); });
      if (it.id === "movement") moveRef = pick; new ResizeObserver(() => { if (seg.isConnected) pick(st[it.id], true); }).observe(seg); end.append(seg); r.append(end);
    } else if (it.k === "slider") {
      const {r} = mkRow(it.t, it.h), end = h("div", "p-end"), wrap = h("div", "p-slider-wrap"), pct = h("span", "p-slider-pct", `${it.val} %`);
      const sl = h("div", "p-slider", null, {tabindex: 0, role: "slider", "aria-label": it.t, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": it.val}), tr = h("div", "p-track"), fl = h("i"), kn = h("div", "p-knob");
      tr.append(fl); sl.append(tr, kn); wrap.append(pct, sl); end.append(wrap); r.append(end);
      const sp = new Move.Spring(it.val / 100, v => { const p = Move.clamp(v, 0, 1); fl.style.transform = `scaleX(${p.toFixed(4)})`; kn.style.left = (p * 100).toFixed(2) + "%"; }, .24, .78, .002).set(it.val / 100);
      const setVal = (v, snap) => { v = Math.round(Move.clamp(v, 0, 100)); st.cap.size = v; sl.setAttribute("aria-valuenow", String(v)); pct.textContent = `${v} %`; sp[snap ? "set" : "to"](v / 100); updateSample(snap); };
      let drag = false; const atX = e => ((e.clientX - tr.getBoundingClientRect().left) / tr.offsetWidth) * 100;
      sl.onpointerdown = e => { e.preventDefault(); sl.setPointerCapture(e.pointerId); drag = true; wrap.classList.add("show"); setVal(atX(e), false); };
      sl.onpointermove = e => { if (drag) setVal(atX(e), true); };
      sl.onpointerup = sl.onpointercancel = () => { drag = false; wrap.classList.remove("show"); };
      sl.onfocus = () => wrap.classList.add("show"); sl.onblur = () => { if (!drag) wrap.classList.remove("show"); };
      sl.onkeydown = e => { const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 5 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -5 : 0; if (d) { e.preventDefault(); setVal(st.cap.size + d, false); } };
    } else if (it.k === "sample") {
      const sky = h("div", "p-sky"), pill = h("div", "p-cap"), bars = h("span", "p-cap-bars", null, {"aria-hidden": "true"}), txt = h("span", "p-cap-txt", "It’s playing.");
      for (let i = 0; i < 5; i++) bars.append(h("i")); pill.append(bars, txt); sky.append(pill); root.append(sky);
      let px = 302, py = 44, sc = 1;
      const paint = () => { pill.style.left = px.toFixed(1) + "px"; pill.style.top = py.toFixed(1) + "px"; pill.style.transform = `translate(-50%,-50%) scale(${sc.toFixed(3)})`; };
      capRef = {sky, pill, txt, sx: new Move.Spring(px, v => { px = v; paint(); }, .32, .8, .2), sy: new Move.Spring(py, v => { py = v; paint(); }, .32, .8, .2), sc: new Move.Spring(sc, v => { sc = v; paint(); }, .26, .78, .003)};
      sky.onpointermove = e => { if (st.cap.place !== 2) return; const b = sky.getBoundingClientRect(); capRef.sx.to(Move.clamp(e.clientX - b.left, 90, b.width - 90)); capRef.sy.to(Move.clamp(e.clientY - b.top, 30, b.height - 30)); };
      new ResizeObserver(() => { if (capRef?.sky === sky) updateSample(true); }).observe(sky);
    } else if (it.k === "styles") {
      const grid = h("div", "p-styles", null, {role: "radiogroup", "aria-label": "Style"}); grid.dataset.item = String(idx);
      const btns = STYLES.map(s => { const b = h("button", "p-style", null, {role: "radio", "aria-checked": st.cap.style === s}); b.append(h("span", `p-aa p-aa-${s}`, "Aa"), h("span", "p-style-l", s[0].toUpperCase() + s.slice(1))); grid.append(b); return b; });
      const pick = n => { st.cap.style = STYLES[n]; st.cap.colored = false; btns.forEach((b, i) => b.setAttribute("aria-checked", String(i === n))); updateSample(false); };
      btns.forEach((b, i) => { b.onclick = () => pick(i); b.onkeydown = radioKey(btns, i, pick); }); root.append(grid);
    } else if (it.k === "wells") {
      const {r} = mkRow(it.t, ""), end = h("div", "p-end"), box = h("div", "p-wells", null, {role: "radiogroup", "aria-label": it.t});
      const btns = WELLS.map((w, i) => {
        const b = h("button", "p-well-wrap", null, {role: "radio", "aria-label": w.label, "aria-checked": st.cap.well === i}), dot = h("span", "p-well");
        if (w.rgb) dot.style.background = w.rgb; else RB.forEach(c => { const sl = h("i"); sl.style.background = c; dot.append(sl); });
        b.append(dot); box.append(b); return b;
      });
      const pick = n => { st.cap.well = n; st.cap.colored = true; btns.forEach((b, j) => b.setAttribute("aria-checked", String(j === n))); updateSample(false); };
      btns.forEach((b, i) => { b.onclick = () => pick(i); b.onkeydown = radioKey(btns, i, pick); }); end.append(box); r.append(end);
    } else if (it.k === "meter") {
      const {r} = mkRow(it.t, it.h), end = h("div", "p-end"), tr = h("div", "p-track"), fl = h("i");
      fl.style.width = (it.part * 100) + "%"; tr.append(fl); end.append(tr); r.append(end);
    } else if (it.k === "btn") {
      const b = h("button", "p-btn" + (it.t ? "" : " p-alone"), it.label);
      const act = tx => {
        if (it.id === "quit") closeWindow(); else if (it.id === "setup_again") openPage(1);
        else if (it.id === "forget_all") openAsk("Forget everything?", `Everything ${st.name} remembers will go. This can’t be undone.`, "Forget", () => { st.mem.notes = []; st.mem.lessons = []; st.mem.ways = []; renderPage(false); }, b);
        else if (it.id === "open_diary" && tx) Move.words(tx.querySelector(".p-help"), "Opened diary.txt.");
        else if (it.id === "manage" && tx) Move.words(tx.querySelector(".p-help"), "Manage or cancel any time on your receipt.");
      };
      if (!it.t) { b.onclick = () => act(); root.append(b); } else { const {r, tx} = mkRow(it.t, it.h), end = h("div", "p-end"); b.onclick = () => act(tx); end.append(b); r.append(end); }
    } else if (it.k === "field") {
      const {r, tx} = mkRow(it.t, it.h), end = h("div", "p-end"), inp = h("input", "p-field", null, {type: "text", placeholder: it.hint, maxlength: it.max, "aria-label": it.t});
      inp.value = it.val;
      inp.oninput = () => {
        const next = inp.value.trim() || "Sidekick"; st.name = next;
        const help = tx.querySelector(".p-help"); if (help) help.textContent = `Use it in routines, like “${next} start”.`;
        main.querySelectorAll(".p-row").forEach(rw => { const tt = rw.querySelector(".p-title"); if (tt?.textContent.startsWith("Quit ")) { tt.textContent = `Quit ${next}`; rw.querySelector(".p-help").textContent = `Stops ${next} until you open it again.`; } });
        renamed?.(next);
      };
      end.append(inp); r.append(end);
    } else if (it.k === "list") {
      if (it.title) {
        const hr = h("div", "p-h2-row"); hr.append(h("h2", "p-h2", it.title));
        if (it.action) { const lk = h("button", "p-link", it.action.label); lk.onclick = () => openPage(it.action.go); hr.append(lk); }
        root.append(hr);
      }
      const card = openCard();
      if (!it.rows.length && it.empty) { const rw = h("div", "p-row"), tx = h("div", "p-txt"); tx.append(h("div", "p-help", it.empty)); rw.append(tx); card.append(rw); }
      else it.rows.forEach(row => {
        const r = h("div", "p-row" + (row.tap ? " p-tap" : "") + (row.bin && row.right ? " p-shy" : "")), tx = h("div", "p-txt"), end = h("div", "p-end");
        r.dataset.item = String(idx);
        if (row.tap) {
          r.tabIndex = 0; r.setAttribute("role", "button");
          const act = () => it.id === "steps" ? advanceTour(row.id - 1) : (st.tour.open = row.id - 1, renderTourLists());
          r.onclick = act; r.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } };
        }
        if (row.t) tx.append(h("div", "p-title", row.t)); if (row.h) tx.append(h("div", "p-help", row.h)); r.append(tx);
        (row.btns || []).forEach(lbl => {
          const b = h("button", "p-btn", lbl);
          b.onclick = e => {
            e.stopPropagation();
            if (it.id === "steps" && lbl === "Skip") return advanceTour();
            if (it.id === "working") {
              const help = tx.querySelector(".p-help");
              if (row.id === 1) { st.working.stopped = !st.working.stopped; Move.words(help, st.working.stopped ? "Stopped." : "The list works, now the reminders. 24 minutes."); b.textContent = st.working.stopped ? "Resume" : "Stop"; }
              else { st.working.shown = !st.working.shown; Move.words(help, st.working.shown ? "Opened in your browser." : "It counts down."); }
            } else if (it.id === "routines") {
              const rt = st.routines.find(x => x.id === row.id); if (!rt) return;
              if (lbl === "Run") Move.press(b, new Promise(res => setTimeout(res, 1000)), "Done").then(reset => { if (reset) setTimeout(reset, 1500); });
              else { st.ed = {id: rt.id, name: rName(rt), lines: [...rt.lines]}; renderEditor(); edRef?.nInp?.focus(); }
            }
          };
          end.append(b);
        });
        if (row.right) end.append(h("span", "p-time", row.right));
        if (row.bin) {
          const b = h("button", "p-bin", null, {"aria-label": `Delete ${row.t}`}); b.append(ico("bin"));
          b.onclick = e => {
            e.stopPropagation();
            const arr = it.id === "diaryToday" ? st.diaryToday : it.id === "diaryYest" ? st.diaryYest : st.mem[it.id];
            const at = arr?.findIndex(x => x.id === row.id); if (at == null || at < 0) return;
            const [gone] = arr.splice(at, 1);
            Move.flip(() => [...card.children], () => {
              card.children[at]?.remove();
              if (!arr.length) { const rw = h("div", "p-row"), t2 = h("div", "p-txt"); t2.append(h("div", "p-help", "Nothing yet.")); rw.append(t2); card.append(rw); }
            }, {quick: .32, damp: .86, leave: el});
            showUndo(`Removed “${gone.t}”`, () => { arr.splice(at, 0, gone); if (st.page === 3 || st.page === 6) renderPage(false); });
          };
          end.append(b);
        }
        if (row.done) { const d = h("span", "p-done", null, {"aria-label": "Done"}); d.append(ico("tick")); end.append(d); }
        if (end.childElementCount) r.append(end); card.append(r);
      });
    } else if (it.k === "editor") {
      const hr = h("div", "p-h2-row"), head = h("h2", "p-h2"), card = h("div", "p-ed"); hr.append(head);
      const nInp = h("input", "p-ed-name", null, {type: "text", placeholder: "Good night", "aria-label": "When I say"}); nInp.oninput = () => { st.ed.name = nInp.value; };
      const ul = h("ul", "p-lines"), newRow = h("div", "p-line p-line-new"), newInp = h("input", "", null, {type: "text", placeholder: "Lock the PC in five minutes", "aria-label": "New routine step"}), act = h("div", "p-ed-act");
      newRow.append(newInp);
      newInp.oninput = () => {
        if (!newInp.value) return; const v = newInp.value, pos = newInp.selectionStart, li = edRef.mkLine(v);
        newInp.value = ""; ul.append(li); st.ed.lines = [...ul.querySelectorAll("input")].map(i => i.value);
        const inp = li.querySelector("input"); inp.focus(); inp.setSelectionRange(pos, pos);
      };
      card.append(h("label", "p-ed-lbl", "When I say"), nInp, h("div", "p-ed-lbl", "Do this, one thing on each line"), ul, newRow, act);
      root.append(hr, card); Move.sort(ul, () => { st.ed.lines = [...ul.querySelectorAll("input")].map(i => i.value); }); edRef = {head, nInp, ul, act}; renderEditor();
    }
  }

  /* ---- render current page ---- */
  function renderPage(animate, glowIdx) {
    closeMenu(); capRef = null; tourRef = null; edRef = null; moveRef = null;
    const pg = pages()[st.page], wrap = h("div", "p-page"), ctx = {card: null};
    if (!["hero", "tour"].includes(pg.items[0]?.k)) wrap.append(h("h1", "p-h1", pg.name));
    pg.items.forEach((it, i) => drawItem(tourRef && i > 0 ? tourRef.lists : wrap, it, i, ctx));
    main.replaceChildren(wrap); main.scrollTop = 0;
    if (animate) Move.from(wrap, {opacity: 0, translate: "0 6px"}, .18, .99);
    if (glowIdx != null) {
      const target = wrap.querySelector(`[data-item="${glowIdx}"]`);
      if (target) {
        main.scrollTo({top: target.offsetTop - main.clientHeight / 2, behavior: Move.calm() ? "auto" : "smooth"});
        target.classList.add("p-glow"); requestAnimationFrame(() => requestAnimationFrame(() => target.classList.add("p-glow-fade")));
        setTimeout(() => target.classList.remove("p-glow", "p-glow-fade"), 1200);
      }
    }
  }
  function openPage(idx, glowIdx) {
    const changed = idx !== st.page; st.page = Move.clamp(idx, 0, tabBtns.length - 1);
    tabBtns.forEach((b, i) => b.setAttribute("aria-selected", String(i === st.page)));
    placeNav(false); renderPage(changed || glowIdx != null, glowIdx);
  }

  renderPage(false); requestAnimationFrame(() => placeNav(true)); document.fonts?.ready.then(() => placeNav(true));
  return {
    go(page) {
      const idx = initPages.findIndex(p => p.name.toLowerCase() === String(page || "").trim().toLowerCase());
      if (idx < 0) return; if (st.closed) el.querySelector(".p-reopen")?.click(); openPage(idx);
    },
    movement(n) { if (n === st.movement) return; st.movement = n; moveRef?.(n, false, true); },
    name(text) {
      const next = String(text || "").trim() || "Sidekick"; if (next === st.name) return;
      st.name = next; if (!st.closed) renderPage(false);
    },
  };
}

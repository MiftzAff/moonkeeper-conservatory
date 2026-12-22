// main.js — wiring: canvas clicks, close-up panels, clue journal, HUD.
// v3: a locks-progress tracker under the objective (drawer · safe · dials
// · door, plus the 8-step clue chain as dots), richer close-ups that
// recap their clue as chips/checklists, extra examine flavour, and a
// stats-grid win card teasing Night III.
// The chain itself lives in puzzles.js, the painting in room.js; this file
// only turns clicks into actions and actions into feedback. Every night
// re-rolls its answers from a seed; escaping unlocks Night II, a harder
// re-roll (4-star code, shorter moon) with the best escape kept locally.
import {
  ACTIONS, EXAMINE, ITEMS, DIAL_SYMBOLS, SYMBOL_NAMES, bookText, clusterText,
  grade, has, hintReady, newGame, noteText, objective, roman, tick, useHint,
} from "./puzzles.js";
import { drawRoom, hotspotAt } from "./room.js";
import { sfx, toggleMute } from "./audio.js";
import { shotFromUrl } from "./shots.js";

const $ = (id) => document.getElementById(id);
const canvas = $("room"), ctx = canvas.getContext("2d");
let state = newGame(), hover = null, panelId = null, toastTimer = 0, lastTickSec = -1;
const bestKey = (night) => `moonkeeper-best-night${night}`;
function bestTime(night) {
  try { const v = Number(localStorage.getItem(bestKey(night))); return v > 0 ? v : null; }
  catch { return null; }
}
function saveBest(night, secs) {
  try {
    const prev = bestTime(night);
    if (!prev || secs < prev) localStorage.setItem(bestKey(night), String(Math.floor(secs)));
    return bestTime(night);
  } catch { return null; }
}
const fmtTime = (secs) => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, "0")}`;

function toast(msg) {
  const el = $("toast"); el.textContent = msg; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 3400);
  $("message").textContent = msg;
}
function apply(result) {
  if (!result) return;
  toast(result.message);
  if (result.item) sfx.pickup();
  else if (result.escaped) { sfx.creak(); setTimeout(() => sfx.win(), 350); showWin(); }
  else if (result.ok) sfx.unlock(); else sfx.denied();
  refresh();
}
// Locks tracker: the four locks and the 8-step clue chain, always in HUD.
const locksEl = document.createElement("p");
locksEl.id = "locks";
$("objective").after(locksEl);
function locksHtml() {
  const locks = [[state.drawerOpen, "Drawer"], [state.safeOpen, "Safe"],
                 [state.cabinetOpen, "Dials"], [state.escaped, "Door"]];
  const chain = [state.rugLifted, state.drawerOpen, state.clockOpen, state.starsRead,
                 state.safeOpen, state.cabinetOpen, state.medallionSocketed, state.escaped];
  const open = locks.filter(([o]) => o).length;
  return `<span class="locks-label">LOCKS ${open}/4</span> ` +
    locks.map(([o, n]) => `<span class="lock ${o ? "open" : ""}">${o ? "🔓" : "🔒"} ${n}${o ? " ✓" : ""}</span>`).join(" ") +
    ` <span class="chain" title="Clue chain">${chain.map((d) => d ? "●" : "○").join("")}</span>`;
}
function refresh() {
  $("objective").textContent = objective(state);
  locksEl.innerHTML = locksHtml();
  $("score").textContent = `★ ${state.score}`;
  $("night").textContent = `Night ${state.night === 2 ? "II" : "I"} · seed #${state.seed}`;
  const inv = $("inventory"); inv.innerHTML = "";
  const slots = Math.max(5, state.inventory.length);
  for (let i = 0; i < slots; i++) {
    const item = state.inventory[i], d = document.createElement("div");
    d.className = "slot" + (item ? " filled" : "") + (state.selected === item && item ? " selected" : "");
    d.innerHTML = item ? `<span class="icon">${ITEMS[item].icon}</span>${ITEMS[item].name}` : "empty";
    if (item) d.onclick = () => { state.selected = item; sfx.click(); toast(`${ITEMS[item].name} in hand.`); refresh(); };
    inv.appendChild(d);
  }
  $("hint-btn").disabled = !hintReady(state);
  $("hint-btn").textContent = hintReady(state) ? "Hint ✦" : "Hint";
  $("journal-btn").textContent = `✦ Journal ${state.journal.length ? `(${state.journal.length})` : ""}`;
}
function closePanel() { panelId = null; $("panel").hidden = true; }
function openPanel(id, title, bodyHtml, wire) {
  panelId = id;
  const p = $("panel");
  p.innerHTML = `<button class="close" aria-label="Close">✕</button><h3>${title}</h3>${bodyHtml}`;
  p.hidden = false;
  p.querySelector(".close").onclick = () => { sfx.click(); closePanel(); };
  if (wire) wire(p);
}
const btn = (label, fn) => `<div class="row"><button data-act>${label}</button></div>`;
const FLAVOUR = {
  window: "Rain races the glass; somewhere beyond it, the garden you are locked out of.",
  teapot: "Chamomile, gone cold at dusk. The keeper never did finish a cup.",
  plants: "Moonflowers only open for keepers — or for whoever is locked in with them.",
  owl: "It blinks, slowly, the way librarians do at overdue books.",
  candle: "Beeswax and patience. It has burned through many locked-in nights.",
  letter: "The handwriting leans like it was written in a hurry, at moonrise.",
};
function examinePanel(id, title, extra = "") {
  const r = EXAMINE[id](state);
  openPanel(id, title, `<p>${r.message}</p>
    ${FLAVOUR[id] ? `<p class="flavour">${FLAVOUR[id]}</p>` : ""}${extra}
    <p class="clue">Logged in your journal ✦ — press J any time.</p>`);
  refresh();
}

// ---- clue journal ---------------------------------------------------------
function openJournal() {
  const rows = state.journal.length
    ? state.journal.map((j) =>
        `<li><span class="j-icon">${j.icon}</span><div><b>${j.title}</b><br>${j.text}</div></li>`).join("")
    : `<li><div>Nothing yet. Click anything that catches the moonlight.</div></li>`;
  openPanel("journal", "✦ Clue journal",
    `<p>Night ${state.night === 2 ? "II" : "I"} · seed #${state.seed} — every clue, in plain sight.</p>
     <p class="locks-line">${locksHtml()}</p>
     <ul class="journal">${rows}</ul>`);
}

// ---- close-up panels, one per hotspot -----------------------------------
const PANELS = {
  window: () => examinePanel("window", "🌙 Moon window"),
  teapot: () => examinePanel("teapot", "🫖 Cold teapot"),
  plants: () => examinePanel("plants", "🌿 Moonflowers"),
  owl: () => examinePanel("owl", "🦉 The owl"),
  candle: () => examinePanel("candle", "🕯️ Candle"),
  letter: () => examinePanel("letter", "✉️ Keeper's letter"),
  chart() {
    EXAMINE.chart(state);
    openPanel("chart", "✦ Star chart",
      `<p>${state.solution.clusters.length} clusters, inked by the keeper's own hand, circled twice.</p>
       <div class="chips">${state.solution.clusters.map((n, i) =>
         `<span class="chip">${state.starsRead ? n : "?"}<small>cluster ${i + 1}</small></span>`).join("")}</div>
       <p class="clue">${state.starsRead ? `Counted through the lens: ${clusterText(state.solution)}.`
         : "Too faint to count with the naked eye. A lens would help."}</p>`);
    refresh();
  },
  books() {
    EXAMINE.books(state);
    openPanel("books", "📚 Book spines",
      `<p>Three gilt spines stand proud of the rest, numbered by a careful hand:</p>
       <div class="chips">${state.solution.dialAnswer.map((d, i) =>
         `<span class="chip big">${DIAL_SYMBOLS[d]}<small>spine ${i + 1} · ${SYMBOL_NAMES[d]}</small></span>`).join("")}</div>
       <p class="clue">${bookText(state.solution)}</p>
       <p>An owl supervises. It has seen every keeper try.</p>`);
    refresh();
  },
  rug() {
    if (state.rugLifted) return toast("Just floorboards and old dust now. The cat approves.");
    apply(ACTIONS.liftRug(state));
  },
  desk() {
    openPanel("desk", "🔒 Desk drawer",
      state.drawerOpen
        ? `<p>Open. The keeper's note remains:</p>
           <p class="clue">${noteText(state.solution)}</p>`
        : `<p>A small brass lock on the drawer. ${has(state, "brassKey")
            ? "Your brass key looks exactly its size." : "It wants a small brass key."}</p>
           ${btn(has(state, "brassKey") ? "Unlock with the brass key" : "Try the drawer")}`,
      (p) => { const b = p.querySelector("[data-act]"); if (b) b.onclick = () => { apply(ACTIONS.openDrawer(state)); if (state.drawerOpen) PANELS.desk(); }; });
  },
  clock() {
    const sol = state.solution;
    openPanel("clock", "🕰️ Wall clock",
      `<p>${state.clockOpen ? "Its little compartment hangs open."
          : state.clockWound ? "Wound and ticking. Now set the hands."
          : "Stopped, its winding square bare."}</p>
       <div class="big-readout">${state.clock.hour}:${String(state.clock.minute).padStart(2, "0")}</div>
       <div class="row">
         <button data-h="-1">Hour −</button><button data-h="1">Hour +</button>
         <button data-m="-5">Min −5</button><button data-m="5">Min +5</button>
       </div>
       ${state.clockWound ? "" : btn(has(state, "crank") ? "Fit the crank and wind" : "Wind the clock")}
       <div class="chips">
         <span class="chip">${state.clockWound ? "✓ wound" : "○ unwound"}<small>crank</small></span>
         <span class="chip">${state.drawerOpen ? `${roman(sol.clockTime.hour)}:${roman(sol.clockTime.minute)}` : "? : ?"}<small>the note</small></span>
         <span class="chip">${state.clockOpen ? "✓ open" : "○ shut"}<small>compartment</small></span>
       </div>
       <p class="clue">${state.drawerOpen
         ? `The note said ${roman(sol.clockTime.hour)}:${roman(sol.clockTime.minute)}.`
         : "Somewhere, a note names its time."}</p>`,
      (p) => {
        p.querySelectorAll("[data-h]").forEach((b) => b.onclick = () => {
          sfx.dial(); const h = ((state.clock.hour - 1 + +b.dataset.h + 12) % 12) + 1;
          apply(ACTIONS.setClock(state, h, state.clock.minute)); PANELS.clock();
        });
        p.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => {
          sfx.dial(); const m = (state.clock.minute + +b.dataset.m + 60) % 60;
          apply(ACTIONS.setClock(state, state.clock.hour, m)); PANELS.clock();
        });
        const w = p.querySelector("[data-act]");
        if (w) w.onclick = () => { apply(ACTIONS.windClock(state)); PANELS.clock(); };
      });
  },
  telescope() {
    openPanel("telescope", "🔭 Telescope",
      `<p>${state.lensFitted ? "The moon lens is fitted; the constellation burns clear."
          : has(state, "moonLens") ? "The moon lens would fit its empty ring."
          : "A fine brass telescope, missing its lens, aimed at the chart's stars."}</p>
       ${state.starsRead ? `<p class="clue">Clusters: ${clusterText(state.solution)}</p>` : ""}
       ${btn(state.starsRead ? "Look again" : has(state, "moonLens") || state.lensFitted ? "Fit the lens and look" : "Look through it")}`,
      (p) => p.querySelector("[data-act]").onclick = () => { apply(ACTIONS.useTelescope(state)); PANELS.telescope(); });
  },
  safe() {
    const len = state.solution.clusters.length;
    let code = state.poseCode || ""; // screenshot pose may pre-enter digits
    const read = () => (code + "_".repeat(len)).slice(0, len).split("").join(" ");
    openPanel("safe", "🔐 Keypad safe",
      state.safeOpen ? `<p>Open, on green velvet. The silver key is yours.</p>`
        : `<p>${len === 4 ? "Four" : "Three"} digits. The keeper trusted the sky to remember them.</p>
           <div class="chips">${state.solution.clusters.map((n, i) =>
             `<span class="chip">${state.starsRead ? n : "✦"}<small>cluster ${i + 1}</small></span>`).join("")}
             <span class="chip">${state.wrong}<small>wrong tries</small></span></div>
           <div class="big-readout" id="safe-read">${read()}</div>
           <div class="keypad">${[1,2,3,4,5,6,7,8,9,"C",0,"⏎"].map((k) => `<button data-k="${k}">${k}</button>`).join("")}</div>`,
      (p) => p.querySelectorAll("[data-k]").forEach((b) => b.onclick = () => {
        const k = b.dataset.k; sfx.keypad();
        if (k === "C") code = "";
        else if (k !== "⏎") code = (code + k).slice(0, len);
        if (k !== "C" && (k === "⏎" || code.length === len) && code.length === len) {
          const r = ACTIONS.trySafe(state, code); code = "";
          if (!r.ok) p.classList.remove("shake"), void p.offsetWidth, p.classList.add("shake");
          apply(r); if (state.safeOpen) PANELS.safe();
        }
        const el = p.querySelector("#safe-read");
        if (el) el.textContent = read();
      }));
  },
  cabinet() {
    openPanel("cabinet", "◉ Dial cabinet",
      state.cabinetOpen ? `<p>Open. The medallion's cushion keeps its star-shaped dent.</p>`
        : `<p>Three brass dials, six symbols each. The room shows the order somewhere.</p>
           <div class="chips">${state.solution.dialAnswer.map((d, i) =>
             `<span class="chip big">${DIAL_SYMBOLS[d]}<small>book ${i + 1}</small></span>`).join("")}</div>
           <div class="dials">${state.dials.map((d, i) => `
             <div class="dial"><button data-d="${i}" data-dir="1">▲</button>
             <div class="face">${DIAL_SYMBOLS[d]}</div>
             <button data-d="${i}" data-dir="-1">▼</button><p>dial ${i + 1} · ${SYMBOL_NAMES[d]}</p></div>`).join("")}
           </div>${btn("Try the dial lock")}`,
      (p) => {
        p.querySelectorAll("[data-d]").forEach((b) => b.onclick = () => {
          sfx.dial(); toast(ACTIONS.turnDial(state, +b.dataset.d, +b.dataset.dir).message); PANELS.cabinet();
        });
        const t = p.querySelector("[data-act]");
        if (t) t.onclick = () => {
          const r = ACTIONS.tryCabinet(state);
          if (!r.ok) p.classList.remove("shake"), void p.offsetWidth, p.classList.add("shake");
          apply(r); if (state.cabinetOpen) PANELS.cabinet();
        };
      });
  },
  door() {
    openPanel("door", "🚪 Chained door",
      `<p>A chain, a silver padlock, and a star-shaped socket glowing faintly.</p>
       <ul class="checklist">
         <li class="${state.medallionSocketed ? "done" : ""}">${state.medallionSocketed ? "✓" : "○"} Star medallion ${state.medallionSocketed ? "socketed" : has(state, "starMedallion") ? "in hand" : "— still in the cabinet"}</li>
         <li class="${state.escaped ? "done" : ""}">${state.escaped ? "✓" : "○"} Silver key ${has(state, "silverKey") || state.escaped ? "in hand" : "— still in the safe"}</li>
         <li class="${state.escaped ? "done" : ""}">${state.escaped ? "✓" : "○"} Chain ${state.medallionSocketed ? "hangs slack" : "taut"}</li>
       </ul>
       <p class="clue">${state.medallionSocketed ? "Medallion socketed; the chain hangs slack."
          : "Socket first, then key — the keeper's order."}</p>
       <div class="row">
         <button data-socket>${state.medallionSocketed ? "★ Socketed" : "Socket the star medallion"}</button>
         <button data-unlock>Unlock with the silver key</button>
       </div>`,
      (p) => {
        p.querySelector("[data-socket]").onclick = () => { apply(ACTIONS.socketMedallion(state)); if (!state.escaped) PANELS.door(); };
        p.querySelector("[data-unlock]").onclick = () => { const r = ACTIONS.unlockDoor(state); apply(r); if (!state.escaped) PANELS.door(); else closePanel(); };
      });
  },
};

function showWin() {
  const best = saveBest(state.night, state.elapsed);
  $("overlay").hidden = false;
  $("overlay-card").innerHTML = `
    <p class="eyebrow">THE MOONKEEPER'S CONSERVATORY · NIGHT ${state.night === 2 ? "II" : "I"}</p>
    <h2>Out, under<br>the moon 🌙</h2>
    <div class="stats">
      <span class="chip big">${fmtTime(state.elapsed)}<small>escape time</small></span>
      <span class="chip big">★ ${state.score}<small>score</small></span>
      <span class="chip big">${grade(state)}<small>grade</small></span>
      <span class="chip big">${state.hintsUsed}<small>hints</small></span>
      <span class="chip big">${state.wrong}<small>wrong tries</small></span>
      ${best ? `<span class="chip big">${fmtTime(best)}<small>best · Night ${state.night === 2 ? "II" : "I"}</small></span>` : ""}
    </div>
    <p class="locks-line">${locksHtml()}</p>
    <p class="how">Rug → drawer → clock → telescope → safe → cabinet → door.
       Every clue was in plain sight — and tomorrow night, every answer changes.</p>
    <p class="teaser">🌧️ Night III stirs beyond the glass: five clusters, a five-minute
       moon, rain on the panes… when the keeper returns.</p>
    <div class="row">
      ${state.night === 1 ? `<button id="night2-btn">🌙 Night II — harder</button>` : ""}
      <button id="again-btn">Lock me in again</button>
    </div>`;
  $("again-btn").onclick = () => restart(state.night);
  const n2 = $("night2-btn");
  if (n2) n2.onclick = () => restart(2);
}
function restart(night = 1, seed) {
  state = newGame({ night, seed }); state.started = true;
  $("overlay").hidden = true; closePanel();
  toast(night === 2
    ? "Night II. Four star clusters, a shorter moon — everything re-rolled."
    : "Locked in again. Something glints under the rug…");
  refresh();
}

// ---- input ---------------------------------------------------------------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (1280 / r.width), y: (e.clientY - r.top) * (720 / r.height) };
}
canvas.addEventListener("pointermove", (e) => {
  const { x, y } = canvasPos(e), h = hotspotAt(x, y);
  hover = h ? h.id : null; canvas.style.cursor = h ? "pointer" : "default";
});
canvas.addEventListener("click", (e) => {
  if (!state.started) return;
  const { x, y } = canvasPos(e), h = hotspotAt(x, y);
  if (!h) { closePanel(); return; }
  sfx.click(); PANELS[h.id]();
});
document.querySelector("#overlay-card .eyebrow").textContent =
  "ONE ROOM · THREE LOCKS + A CHAINED DOOR · RAIN ON THE GLASS · EVERY NIGHT RE-ROLLED";
$("start-btn").onclick = () => {
  state.started = true; $("overlay").hidden = true; sfx.unlock();
  toast("Locked in. Click anything that catches the moonlight."); refresh();
};
$("restart-btn").onclick = () => restart(state.night);
$("journal-btn").onclick = () => { sfx.click(); panelId === "journal" ? closePanel() : openJournal(); };
$("mute-btn").onclick = (e) => { e.target.textContent = toggleMute() ? "Sound off" : "Sound on"; };
$("hint-btn").onclick = () => apply(useHint(state));
addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePanel();
  if (e.key === "r" || e.key === "R") restart(state.night);
  if (e.key === "h" || e.key === "H") apply(useHint(state));
  if (e.key === "j" || e.key === "J") panelId === "journal" ? closePanel() : openJournal();
  const n = parseInt(e.key, 10);
  if (n >= 1 && state.inventory[n - 1]) { state.selected = state.inventory[n - 1]; refresh(); }
});

// ---- screenshot poses & main loop ----------------------------------------
const shot = shotFromUrl();
if (shot) {
  state = newGame({ seed: shot.seed, night: shot.night || 1 });
  state.started = true; shot.build(state);
  state.elapsed = shot.elapsed; state.sinceProgress = 30;
  tick(state, 0); $("overlay").hidden = true;
  if (shot.panel) PANELS[shot.panel]();
  if (state.escaped) showWin();
  toast(objective(state));
}
refresh();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  tick(state, shot ? 0 : dt);
  const left = state.secondsLeft;
  $("timer").textContent = `🌙 ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  $("timer").classList.toggle("low", left < 120 && !state.escaped);
  if (state.clockWound && !state.escaped && Math.floor(now / 1000) !== lastTickSec) {
    lastTickSec = Math.floor(now / 1000); if (state.started && !shot) sfx.tick();
  }
  if (hintReady(state) !== !$("hint-btn").disabled) refresh();
  drawRoom(ctx, state, hover, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

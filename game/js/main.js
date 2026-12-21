// main.js — wiring: canvas clicks, close-up panels, inventory, HUD, timer.
// The chain itself lives in puzzles.js, the painting in room.js; this file
// only turns clicks into actions and actions into feedback.
import { ACTIONS, ITEMS, DIAL_SYMBOLS, grade, has, hintReady, newGame, objective, tick, useHint } from "./puzzles.js";
import { drawRoom, hotspotAt } from "./room.js";
import { sfx, toggleMute } from "./audio.js";
import { shotFromUrl } from "./shots.js";

const $ = (id) => document.getElementById(id);
const canvas = $("room"), ctx = canvas.getContext("2d");
let state = newGame(), hover = null, panelId = null, toastTimer = 0, lastTickSec = -1;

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
function refresh() {
  $("objective").textContent = objective(state);
  $("score").textContent = `★ ${state.score}`;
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

// ---- close-up panels, one per hotspot -----------------------------------
const PANELS = {
  window() {
    openPanel("window", "🌙 Moon window",
      `<p>The moon is climbing. When it sets, the keeper returns — and the
       conservatory locks for a year.</p>
       <p class="clue">Bars, glass, and a very smug moon. The way out is the door.</p>`);
  },
  chart() {
    openPanel("chart", "✦ Star chart",
      `<p>Three clusters, inked by the keeper's own hand, circled twice.</p>
       <p class="clue">${state.starsRead ? "Counted through the lens: 4 · 1 · 8." :
         "Too faint to count with the naked eye. A lens would help."}</p>`);
  },
  books() {
    openPanel("books", "📚 Book spines",
      `<p>Three gilt spines stand proud of the rest, numbered by a careful hand:</p>
       <p class="clue">1 · ☾ moon &nbsp; 2 · ♆ sea &nbsp; 3 · ★ star</p>
       <p>An owl supervises. It has seen every keeper try.</p>`);
  },
  rug() {
    if (state.rugLifted) return toast("Just floorboards and old dust now.");
    apply(ACTIONS.liftRug(state));
  },
  desk() {
    openPanel("desk", "🗄️ Desk drawer",
      state.drawerOpen
        ? `<p>Open. The keeper's note remains:</p>
           <p class="clue">“Wind me, then set me where the moon rises — VII:XXV.”</p>`
        : `<p>A small brass lock on the drawer. ${has(state, "brassKey")
            ? "Your brass key looks exactly its size." : "It wants a small brass key."}</p>
           ${btn(has(state, "brassKey") ? "Unlock with the brass key" : "Try the drawer")}`,
      (p) => { const b = p.querySelector("[data-act]"); if (b) b.onclick = () => { apply(ACTIONS.openDrawer(state)); if (state.drawerOpen) PANELS.desk(); }; });
  },
  clock() {
    openPanel("clock", "🕰️ Wall clock",
      `<p>${state.clockOpen ? "Its little compartment hangs open." :
          state.clockWound ? "Wound and ticking. Now set the hands." :
          "Stopped, its winding square bare."}</p>
       <div class="big-readout">${state.clock.hour}:${String(state.clock.minute).padStart(2, "0")}</div>
       <div class="row">
         <button data-h="-1">Hour −</button><button data-h="1">Hour +</button>
         <button data-m="-5">Min −5</button><button data-m="5">Min +5</button>
       </div>
       ${state.clockWound ? "" : btn(has(state, "crank") ? "Fit the crank and wind" : "Wind the clock")}
       <p class="clue">The note said VII:XXV — 7:25.</p>`,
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
       ${btn(state.starsRead ? "Look again" : has(state, "moonLens") || state.lensFitted ? "Fit the lens and look" : "Look through it")}`,
      (p) => p.querySelector("[data-act]").onclick = () => { apply(ACTIONS.useTelescope(state)); PANELS.telescope(); });
  },
  safe() {
    let code = "";
    openPanel("safe", "🔐 Keypad safe",
      state.safeOpen ? `<p>Open, on green velvet. The silver key is yours.</p>`
        : `<p>Three digits. The keeper trusted the sky to remember them.</p>
           <div class="big-readout" id="safe-read">_ _ _</div>
           <div class="keypad">${[1,2,3,4,5,6,7,8,9,"C",0,"⏎"].map((k) => `<button data-k="${k}">${k}</button>`).join("")}</div>`,
      (p) => p.querySelectorAll("[data-k]").forEach((b) => b.onclick = () => {
        const k = b.dataset.k; sfx.keypad();
        if (k === "C") code = "";
        else if (k === "⏎" || code.length === 3) { /* handled below */ }
        else code = (code + k).slice(0, 3);
        if (k !== "C" && (k === "⏎" || code.length === 3) && code.length === 3) {
          const r = ACTIONS.trySafe(state, code); code = "";
          if (!r.ok) p.classList.remove("shake"), void p.offsetWidth, p.classList.add("shake");
          apply(r); if (state.safeOpen) PANELS.safe();
        }
        const read = p.querySelector("#safe-read");
        if (read) read.textContent = (code + "___").slice(0, 3).split("").join(" ");
      }));
  },
  cabinet() {
    openPanel("cabinet", "🗄️ Dial cabinet",
      state.cabinetOpen ? `<p>Open. The medallion's cushion keeps its star-shaped dent.</p>`
        : `<p>Three brass dials, six symbols each. The room shows the order somewhere.</p>
           <div class="dials">${state.dials.map((d, i) => `
             <div class="dial"><button data-d="${i}" data-dir="1">▲</button>
             <div class="face">${DIAL_SYMBOLS[d]}</div>
             <button data-d="${i}" data-dir="-1">▼</button><p>dial ${i + 1}</p></div>`).join("")}
           </div>${btn("Try the dial lock")}`,
      (p) => {
        p.querySelectorAll("[data-d]").forEach((b) => b.onclick = () => {
          sfx.dial(); ACTIONS.turnDial(state, +b.dataset.d, +b.dataset.dir); PANELS.cabinet();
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
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  $("overlay").hidden = false;
  $("overlay-card").innerHTML = `
    <p class="eyebrow">THE MOONKEEPER'S CONSERVATORY</p>
    <h2>Out, under<br>the moon 🌙</h2>
    <p>Escaped in <b>${mins}:${String(secs).padStart(2, "0")}</b> · score <b>★ ${state.score}</b>
       · grade <b>${grade(state)}</b> · hints ${state.hintsUsed} · wrong tries ${state.wrong}</p>
    <p class="how">Rug → drawer → clock → telescope → safe → cabinet → door.
       Every clue was in plain sight.</p>
    <button id="again-btn">Lock me in again</button>`;
  $("again-btn").onclick = restart;
}
function restart() {
  state = newGame(); state.started = true;
  $("overlay").hidden = true; closePanel();
  toast("Locked in again. Something glints under the rug…");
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
$("start-btn").onclick = () => {
  state.started = true; $("overlay").hidden = true; sfx.unlock();
  toast("Locked in. Click anything that catches the moonlight."); refresh();
};
$("restart-btn").onclick = restart;
$("mute-btn").onclick = (e) => { e.target.textContent = toggleMute() ? "Sound off" : "Sound on"; };
$("hint-btn").onclick = () => apply(useHint(state));
addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePanel();
  if (e.key === "r" || e.key === "R") restart();
  if (e.key === "h" || e.key === "H") apply(useHint(state));
  const n = parseInt(e.key, 10);
  if (n >= 1 && state.inventory[n - 1]) { state.selected = state.inventory[n - 1]; refresh(); }
});

// ---- screenshot poses & main loop ----------------------------------------
const shot = shotFromUrl();
if (shot) {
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

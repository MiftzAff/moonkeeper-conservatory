// main.js — clicks, close-up panels, journal, nights, HUD, timer.
// Wires the pure chain (puzzles.js) to the painted room (room.js), the
// close-up panels (panels.js) and procedural audio (audio.js). Seeded
// nights re-roll every answer; escaping unlocks the next night.

import { newGame, act, hintFor, CHAIN, ITEMS, NIGHTS } from "./puzzles.js";
import { paintRoom, hotspotAt, MOTH_PERCHES } from "./room.js";
import * as panels from "./panels.js";
import { playSound, playPianoNote, setMuted, isMuted } from "./audio.js";
import { applyShot } from "./shots.js";

const $ = (id) => document.getElementById(id);
const canvas = $("room"), ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);

let unlocked = Math.min(4, Math.max(1, Number(localStorage.getItem("moonkeeper-unlocked") ?? 1)));
let nightId = Math.min(unlocked, Math.max(1, Number(params.get("night") ?? 1)));
let seed = Number(params.get("seed") ?? (100000 + Math.floor(Math.random() * 899999)));
let game = newGame(seed, nightId);
let started = false, hoverId = null, panelId = null, toastTimer = 0, lastTickSecond = -1;

const EXAMINE = {
  owl: ["🦉 The owl", "It supervises the gilt books and blinks at wrong notes. Its head turns, very slowly, toward whatever you just solved."],
  cat: ["🐱 The cat", "Asleep centre-rug, purring in a key the piano envies. It has never once been locked in. It simply stays."],
  teapot: ["🫖 Teapot", "Still warm. Two cups, one used. The keeper expected company — or an escapee worth tea."],
  plant: ["🌸 Moonflowers", "They open only under moonlight and close at dawn, which makes them the room's second clock."],
  window: ["🌧️ Moon window", "Rain streaks the glass; beyond it, the constellation the telescope was built to count. The moon is setting."],
};

function toast(text) {
  const el = $("toast");
  el.textContent = text; el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3400);
}
function say(text) { $("message").textContent = text; toast(text); }

function locksText() {
  const f = game.flags;
  const lock = (open, name) => `${open ? "✅" : "🔒"} ${name}`;
  return [lock(f.drawerOpen, "drawer"), lock(f.safeOpen, "safe"),
          lock(f.cabinetOpen, "dials"), `${f.escaped ? "🌅" : "⛓️"} door`].join(" · ");
}

function renderHud() {
  $("night").textContent = `${game.roll.night.name} · seed #${game.seed}`;
  $("locks").textContent = locksText();
  $("score").textContent = `★ ${game.score} · 🦋 ${game.moths.size}/5`;
  const left = Math.max(0, game.roll.minutes * 60 - game.elapsed);
  $("timer").textContent = `🌙 ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, "0")}`;
  $("timer").classList.toggle("low", left < 90 && started && !game.flags.escaped);
  const chain = $("chain");
  chain.innerHTML = CHAIN.map((s, i) =>
    `<span class="dot ${i < game.step ? "done" : i === game.step ? "now" : ""}" title="${s.label}"></span>`).join("")
    + `<span class="next">${game.flags.escaped ? "Escaped — dawn over the garden."
        : `Next: ${CHAIN[Math.min(game.step, CHAIN.length - 1)].label}`}</span>`;
  const inv = $("inventory");
  inv.innerHTML = game.inventory.length
    ? game.inventory.map((id, i) => {
        const it = ITEMS[id];
        return `<button class="inv-item ${game.selected === id ? "sel" : ""}" data-item="${id}" title="${it.hint} (${i + 1})">
          <span class="icon">${it.icon}</span>${it.name}</button>`;
      }).join("")
    : `<span class="inv-empty">Empty pockets. The room provides.</span>`;
  inv.querySelectorAll("[data-item]").forEach((b) =>
    b.addEventListener("click", () => selectItem(b.dataset.item)));
}

function selectItem(id) {
  game.selected = game.selected === id ? null : id;
  const it = ITEMS[id];
  say(`${it.icon} ${it.name} — ${it.hint}`);
  playSound("click");
  renderHud();
}

function openPanel(id, html) {
  panelId = id;
  const p = $("panel");
  p.innerHTML = html; p.hidden = false;
  p.querySelector("[data-close]")?.addEventListener("click", closePanel);
  p.querySelectorAll("[data-act]").forEach((b) =>
    b.addEventListener("click", () => panelAction(b.dataset.act)));
  p.querySelectorAll("[data-key]").forEach((b) =>
    b.addEventListener("click", () => keypadPress(b.dataset.key)));
  p.querySelectorAll("[data-note]").forEach((b) =>
    b.addEventListener("click", () => pianoPress(b.dataset.note, b)));
  p.querySelectorAll("[data-dial]").forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.dataset.dial);
      game.dials[i] = (game.dials[i] + 1) % 6;
      playSound("click"); refreshPanel();
    }));
  p.querySelectorAll("[data-clock]").forEach((b) =>
    b.addEventListener("click", () => {
      const s = game.clockShown;
      if (b.dataset.clock === "h+1") s.hour = s.hour % 12 + 1;
      if (b.dataset.clock === "h-1") s.hour = (s.hour + 10) % 12 + 1;
      if (b.dataset.clock === "m+15") s.minute = (s.minute + 15) % 60;
      playSound("tick"); refreshPanel();
    }));
}
function closePanel() { panelId = null; $("panel").hidden = true; }
function refreshPanel() { if (panelId) showPanel(panelId); }

function showPanel(id) {
  const builders = {
    desk: () => panels.drawerPanel(game),
    clock: () => panels.clockPanel(game),
    telescope: () => panels.telescopePanel(game),
    safe: () => panels.safePanel(game),
    piano: () => panels.pianoPanel(game),
    cabinet: () => panels.cabinetPanel(game),
    books: () => panels.booksPanel(game),
    door: () => panels.doorPanel(game),
    journal: () => panels.journalPanel(game),
  };
  if (builders[id]) openPanel(id, builders[id]());
  else if (EXAMINE[id]) openPanel(id, panels.examinePanel(...EXAMINE[id]));
}

function applyResult(result) {
  say(result.message);
  playSound(result.sound, result.note);
  if (!result.ok && result.sound === "buzz") {
    canvas.classList.remove("shake"); void canvas.offsetWidth; canvas.classList.add("shake");
  }
  renderHud();
  if (game.flags.escaped && panelId !== "win") onEscape();
}

function panelAction(action) {
  if (action === "again") { restart(); return; }
  let result;
  if (action === "setClock") result = act(game, "setClock", { ...game.clockShown });
  else if (action === "keypad") { result = act(game, "keypad", game.keypadEntry); if (!result.ok) game.keypadEntry = ""; }
  else if (action === "dials") result = act(game, "dials", [...game.dials]);
  else result = act(game, action);
  applyResult(result);
  if (!game.flags.escaped) refreshPanel();
}

function keypadPress(key) {
  if (key === "C") game.keypadEntry = "";
  else if (key === "⌫") game.keypadEntry = game.keypadEntry.slice(0, -1);
  else if (game.keypadEntry.length < game.roll.clusters.length) game.keypadEntry += key;
  playSound("click");
  refreshPanel(); renderHud();
}

function pianoPress(note, btn) {
  playPianoNote(note);
  btn?.classList.add("lit");
  setTimeout(() => btn?.classList.remove("lit"), 220);
  const result = act(game, "pianoNote", note);
  say(result.message);
  if (result.sound === "chime" || result.sound === "sour") playSound(result.sound);
  renderHud(); refreshPanel();
}

function onEscape() {
  playSound("escape");
  const key = `moonkeeper-best-${game.nightId}`;
  const prev = Number(localStorage.getItem(key) ?? 0);
  if (!prev || game.elapsed < prev) localStorage.setItem(key, String(Math.floor(game.elapsed)));
  if (game.nightId < 4 && unlocked < game.nightId + 1) {
    unlocked = game.nightId + 1;
    localStorage.setItem("moonkeeper-unlocked", String(unlocked));
  }
  openPanel("win", panels.winPanel(game, Number(localStorage.getItem(key))));
  renderNightPicker();
}

function roomClick(x, y) {
  if (!started) return;
  // moon moths first: small, glowing, optional
  for (let i = 0; i < MOTH_PERCHES.length; i++) {
    const p = MOTH_PERCHES[i];
    if (!game.moths.has(i) && Math.hypot(x - p.x, y - p.y) < 34) {
      applyResult(act(game, "moth", i));
      return;
    }
  }
  const h = hotspotAt(x, y);
  if (!h) { closePanel(); return; }
  game.examined.add(h.id);
  playSound(h.id === "owl" ? "owl" : h.id === "cat" ? "purr" : "click");
  if (h.id === "rug") { applyResult(act(game, "rug")); return; }
  if (h.id === "telescope" && game.inventory.includes("lens") && !game.flags.lensFitted) {
    applyResult(act(game, "telescope"));
  }
  showPanel(h.id);
  renderHud();
}

function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / r.width * 1280, y: (ev.clientY - r.top) / r.height * 720 };
}
canvas.addEventListener("click", (ev) => { const p = canvasPos(ev); roomClick(p.x, p.y); });
canvas.addEventListener("mousemove", (ev) => {
  const p = canvasPos(ev);
  const h = started ? hotspotAt(p.x, p.y) : null;
  hoverId = h?.id ?? null;
  canvas.style.cursor = h ? "pointer" : "default";
});

function restart(newSeed = 100000 + Math.floor(Math.random() * 899999)) {
  seed = newSeed;
  game = newGame(seed, nightId);
  started = true; lastTickSecond = -1;
  $("overlay").hidden = true;
  closePanel();
  say(`${game.roll.night.name}, seed #${seed}. ${game.roll.night.blurb} Escape before moonset.`);
  renderHud();
}

function renderNightPicker() {
  $("night-picker").innerHTML = NIGHTS.map((n) =>
    `<button data-night="${n.id}" class="${n.id === nightId ? "sel" : ""}" ${n.id > unlocked ? "disabled" : ""}
      title="${n.blurb}">${n.id > unlocked ? "🔒 " : ""}${n.name} · ${n.minutes}:00</button>`).join("");
  $("night-picker").querySelectorAll("[data-night]").forEach((b) =>
    b.addEventListener("click", () => {
      nightId = Number(b.dataset.night);
      game = newGame(seed, nightId);
      renderNightPicker(); renderHud();
      say(`${game.roll.night.name} — ${game.roll.night.blurb}`);
    }));
}

$("start-btn").addEventListener("click", () => restart(seed));
$("restart-btn").addEventListener("click", () => restart());
$("journal-btn").addEventListener("click", () => { playSound("click"); showPanel("journal"); });
$("hint-btn").addEventListener("click", () => {
  if (!started) return;
  const h = hintFor(game);
  say(h.locked ? h.text : `💡 Hint ${h.tier}/3: ${h.text}`);
  playSound(h.locked ? "buzz" : "moth");
  renderHud();
});
$("mute-btn").addEventListener("click", () => {
  setMuted(!isMuted());
  $("mute-btn").textContent = isMuted() ? "Sound off" : "Sound on";
});

const NOTE_KEYS = { a: "C", s: "D", d: "E", f: "G", g: "A", h: "C′" };
window.addEventListener("keydown", (ev) => {
  const k = ev.key.toLowerCase();
  if (k === "escape") closePanel();
  else if (k === "j") showPanel("journal");
  else if (k === "r" && started) restart();
  else if (k === "m") $("mute-btn").click();
  else if (k === "h" && panelId !== "piano") $("hint-btn").click();
  else if (/^[1-7]$/.test(k) && game.inventory[Number(k) - 1]) selectItem(game.inventory[Number(k) - 1]);
  else if (panelId === "piano" && NOTE_KEYS[k]) pianoPress(NOTE_KEYS[k], null);
  else if (panelId === "safe" && /^[0-9]$/.test(k)) keypadPress(k);
  else if (panelId === "safe" && k === "enter") panelAction("keypad");
  else if (k === " " && !started) { ev.preventDefault(); restart(seed); }
});

// Screenshot poses (?shot=cover|keypad|piano|escape) pin a seed and a
// mid-chain state so screenshots are real renders of the game's own code.
const shot = params.get("shot");
if (shot) {
  const pose = applyShot(shot, (s, n) => { seed = s; nightId = n; game = newGame(s, n); return game; }, act);
  started = true;
  $("overlay").hidden = true;
  if (pose.panel) showPanel(pose.panel);
  if (pose.win) openPanel("win", panels.winPanel(game, Math.floor(game.elapsed)));
  say(pose.message);
}

renderNightPicker();
renderHud();

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (started && !game.flags.escaped && !shot) {
    game.elapsed += dt;
    const left = game.roll.minutes * 60 - game.elapsed;
    if (left <= 0) {
      game.elapsed = game.roll.minutes * 60;
      openPanel("lose", panels.losePanel(game));
      say("🌙 Moonset. The keeper turns a key somewhere in the dark.");
      started = false;
    }
    const sec = Math.floor(game.elapsed);
    if (sec !== lastTickSecond) {
      lastTickSecond = sec;
      if (game.flags.clockWound && sec % 2 === 0) playSound("tick");
      renderHud();
    }
  }
  paintRoom(ctx, now / 1000, game, hoverId);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

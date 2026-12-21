// puzzles.js — the escape chain, pure and testable.
//
// One room, three locks, every answer hidden in plain sight:
//   rug        -> brass key          (something glints under the rug)
//   desk drawer (brass key) -> crank handle + the keeper's note
//   wall clock (crank, set 7:25) -> moon lens   ("when the hands kiss at VII:XXV")
//   telescope (moon lens) -> reads the constellation: 4 · 1 · 8
//   safe keypad 418 -> silver key
//   cabinet dials ☾ ♆ ★ (book spines, left to right) -> star medallion
//   chained door (silver key + medallion in its socket) -> out
// No dead ends: every step is reachable from the start, wrong inputs only
// cost a little score, and a hint unlocks once the room has stalled.

export const ITEMS = {
  brassKey:     { icon: "🗝️", name: "Brass key" },
  crank:        { icon: "⚙️", name: "Crank handle" },
  moonLens:     { icon: "🔭", name: "Moon lens" },
  silverKey:    { icon: "🔑", name: "Silver key" },
  starMedallion:{ icon: "🌟", name: "Star medallion" },
};

export const SAFE_CODE = "418";            // stars in the three telescope clusters
export const CLOCK_TIME = { hour: 7, minute: 25 };
export const DIAL_SYMBOLS = ["☾", "♆", "★", "☀", "♄", "✿"];
export const DIAL_ANSWER = [0, 1, 2];     // ☾ ♆ ★ — the three book spines

export function newGame() {
  return {
    started: false, escaped: false, secondsLeft: 600, elapsed: 0,
    score: 0, hintsUsed: 0, wrong: 0, sinceProgress: 0,
    inventory: [], selected: null,
    rugLifted: false, drawerOpen: false, clockWound: false,
    clock: { hour: 11, minute: 40 }, clockOpen: false,
    lensFitted: false, starsRead: false, safeOpen: false,
    dials: [3, 4, 5], cabinetOpen: false,
    medallionSocketed: false, doorUnlocked: false,
    log: [],
  };
}

export const has = (s, item) => s.inventory.includes(item);

function give(s, item, points) {
  if (!has(s, item)) s.inventory.push(item);
  s.score += points; s.sinceProgress = 0;
  return { ok: true, item, message: `Picked up: ${ITEMS[item].name}` };
}
function fail(s, message) {
  s.wrong += 1; s.sinceProgress = Math.max(s.sinceProgress, 20);
  s.score = Math.max(0, s.score - 5);
  return { ok: false, message };
}
function done(s, message, points = 100) {
  s.score += points; s.sinceProgress = 0;
  return { ok: true, message };
}

// Each action returns { ok, message, item? } and mutates the state.
export const ACTIONS = {
  liftRug(s) {
    if (s.rugLifted) return { ok: true, message: "Just floorboards and old dust now." };
    s.rugLifted = true;
    return give(s, "brassKey", 100);
  },
  openDrawer(s) {
    if (s.drawerOpen) return { ok: true, message: "The drawer holds the keeper's note: “Wind me, then set me where the moon rises — VII:XXV.”" };
    if (!has(s, "brassKey")) return fail(s, "The desk drawer is locked. A small brass lock, a small brass keyhole.");
    s.drawerOpen = true;
    const r = give(s, "crank", 120);
    r.message = "The brass key turns. Inside: a crank handle and a note — “Wind me, then set me where the moon rises — VII:XXV.”";
    return r;
  },
  windClock(s) {
    if (s.clockOpen) return { ok: true, message: "The clock's little door hangs open, empty." };
    if (!has(s, "crank")) return fail(s, "The clock is stopped and its winding square is bare. Something should fit it.");
    if (!s.clockWound) { s.clockWound = true; return done(s, "The crank fits. The clock ticks — now set its hands.", 60); }
    return { ok: true, message: "Tick… tock… Set the hands to the note's time." };
  },
  setClock(s, hour, minute) {
    s.clock = { hour, minute };
    if (!s.clockWound) return fail(s, "The hands move, but nothing answers. Wind it first.");
    if (hour === CLOCK_TIME.hour && minute === CLOCK_TIME.minute) {
      if (!s.clockOpen) { s.clockOpen = true; const r = give(s, "moonLens", 150);
        r.message = "7:25 — a click inside the clock. A compartment opens: the moon lens!"; return r; }
      return { ok: true, message: "7:25, and the moon in the window agrees." };
    }
    return fail(s, `${hour}:${String(minute).padStart(2, "0")} — the clock sighs and keeps ticking.`);
  },
  useTelescope(s) {
    if (!has(s, "moonLens") && !s.lensFitted)
      return fail(s, "The telescope points at the chart's constellation, but its lens is missing.");
    if (!s.lensFitted) { s.lensFitted = true; }
    if (!s.starsRead) { s.starsRead = true;
      return done(s, "Through the moon lens the constellation resolves: clusters of 4, then 1, then 8 stars.", 150); }
    return { ok: true, message: "4 · 1 · 8 — three clusters, bright as a combination." };
  },
  trySafe(s, code) {
    if (s.safeOpen) return { ok: true, message: "The safe stands open, empty but for velvet." };
    if (code === SAFE_CODE) { s.safeOpen = true; const r = give(s, "silverKey", 180);
      r.message = "4-1-8. The safe sighs open: a silver key on green velvet."; return r; }
    return fail(s, "The keypad buzzes red. The stars would know.");
  },
  turnDial(s, index, dir = 1) {
    s.dials[index] = (s.dials[index] + dir + DIAL_SYMBOLS.length) % DIAL_SYMBOLS.length;
    return { ok: true, message: `Dial ${index + 1}: ${DIAL_SYMBOLS[s.dials[index]]}` };
  },
  tryCabinet(s) {
    if (s.cabinetOpen) return { ok: true, message: "The cabinet is open; the medallion's cushion is empty." };
    if (s.dials.every((d, i) => d === DIAL_ANSWER[i])) {
      s.cabinetOpen = true; const r = give(s, "starMedallion", 180);
      r.message = "☾ ♆ ★ — moon, sea, star, as the book spines promised. The star medallion!"; return r;
    }
    return fail(s, "The dials resist. Three symbols, in the order the room shows them.");
  },
  socketMedallion(s) {
    if (s.medallionSocketed) return { ok: true, message: "The medallion sits in the door, glowing faintly." };
    if (!has(s, "starMedallion")) return fail(s, "A star-shaped socket in the door, empty. Something star-shaped belongs there.");
    s.medallionSocketed = true;
    return done(s, "The medallion clicks into the door and the chain slackens.", 80);
  },
  unlockDoor(s) {
    if (s.escaped) return { ok: true, message: "Moonlight, and the garden beyond." };
    if (!s.medallionSocketed) return fail(s, "The chain holds fast — the star socket is still empty.");
    if (!has(s, "silverKey")) return fail(s, "The padlock wants a silver key.");
    s.doorUnlocked = true; s.escaped = true;
    const bonus = Math.max(0, s.secondsLeft) + Math.max(0, 300 - s.hintsUsed * 100);
    s.score += 250 + bonus;
    return { ok: true, escaped: true, message: "Silver key, star medallion, moonlight — you are out!" };
  },
};

// The next objective, in the order the room teaches it.
export function objective(s) {
  if (s.escaped) return "Out — under a keeper's moon.";
  if (!s.rugLifted) return "Something in this room glints. Search it.";
  if (!s.drawerOpen) return "A brass key. A brass lock. The desk, perhaps.";
  if (!s.clockOpen) return "Wind the clock, then set it to the note's time — VII:XXV.";
  if (!s.starsRead) return "Fit the moon lens and read the constellation.";
  if (!s.safeOpen) return "The stars gave three numbers. The safe has a keypad.";
  if (!s.cabinetOpen) return "Three dials, three symbols — the books remember the order.";
  if (!s.medallionSocketed) return "The door has a star-shaped socket.";
  return "Silver key in the padlock. Go.";
}

const HINTS = [
  "Lift the rug's corner — keepers hide keys where feet pass daily.",
  "The brass key fits the desk drawer.",
  "Crank the clock, then set 7:25 — VII:XXV, as the note says.",
  "Fit the moon lens to the telescope and count the star clusters.",
  "Keypad: 4, 1, 8 — the clusters, left to right.",
  "Cabinet dials: ☾ then ♆ then ★, like the three book spines.",
  "Socket the star medallion in the door, then use the silver key.",
];
export function hintFor(s) {
  if (s.escaped) return "You are already out.";
  if (!s.rugLifted) return HINTS[0];
  if (!s.drawerOpen) return HINTS[1];
  if (!s.clockOpen) return HINTS[2];
  if (!s.starsRead) return HINTS[3];
  if (!s.safeOpen) return HINTS[4];
  if (!s.cabinetOpen) return HINTS[5];
  return HINTS[6];
}
// A hint is earned by stalling, not by asking at once.
export const hintReady = (s) => s.started && !s.escaped && s.sinceProgress >= 25;
export function useHint(s) {
  if (!hintReady(s)) return { ok: false, message: "Look a little longer — the room rewards patience." };
  s.hintsUsed += 1; s.sinceProgress = 0; s.score = Math.max(0, s.score - 40);
  return { ok: true, message: hintFor(s) };
}

export function tick(s, dt) {
  if (!s.started) return;
  if (!s.escaped) { s.elapsed += dt; s.sinceProgress += dt; }
  s.secondsLeft = Math.max(0, 600 - Math.floor(s.elapsed));
}
export const grade = (s) =>
  s.score >= 1500 ? "S — Moonkeeper" : s.score >= 1200 ? "A" :
  s.score >= 900 ? "B" : s.score >= 600 ? "C" : "D";

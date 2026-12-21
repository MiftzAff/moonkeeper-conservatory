// puzzles.js — the escape chain, pure and testable, re-rolled every night.
//
// One room, three locks, every answer hidden in plain sight — but the
// answers change each run. A seed rolls the night's solution:
//   rug        -> brass key          (something glints under the rug)
//   desk drawer (brass key) -> crank handle + the keeper's note (roman time)
//   wall clock (crank, set to the note) -> moon lens
//   telescope (moon lens) -> counts the star clusters (the safe code)
//   safe keypad -> silver key
//   cabinet dials (book-spine order) -> star medallion
//   chained door (silver key + medallion in its socket) -> out
// Night II (New Game+ after escaping) rolls a 4-cluster code and a shorter
// moon. No dead ends: wrong inputs only cost a little score, every clue the
// player finds is logged in the journal, and a hint unlocks once the room
// has stalled. Screenshot poses pin a seed, so they stay deterministic.

export const ITEMS = {
  brassKey:     { icon: "🗝️", name: "Brass key" },
  crank:        { icon: "⚙️", name: "Crank handle" },
  moonLens:     { icon: "🔭", name: "Moon lens" },
  silverKey:    { icon: "🔑", name: "Silver key" },
  starMedallion:{ icon: "🌟", name: "Star medallion" },
};
export const DIAL_SYMBOLS = ["☾", "♆", "★", "☀", "♄", "✿"];
export const SYMBOL_NAMES = ["moon", "sea", "star", "sun", "saturn", "flower"];

// mulberry32: tiny deterministic RNG, so a seed always rolls the same night.
export function rngFromSeed(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
function shuffled(rnd, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function roman(n) {
  const table = [[50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [v, s] of table) while (n >= v) { out += s; n -= v; }
  return out || "—";
}

// Roll one night's solution. Clues are derived from the same object the
// locks check, so a clue can never disagree with its lock.
export function makeSolution(seed, night = 1) {
  const rnd = rngFromSeed(seed * 2654435761 + night * 97);
  const hour = pick(rnd, [3, 4, 5, 6, 7, 8, 9, 10]);
  const minute = pick(rnd, [5, 10, 15, 20, 25, 35, 40, 45, 50, 55]);
  const clusters = shuffled(rnd, [1, 2, 3, 4, 5, 6, 7, 8, 9])
    .slice(0, night >= 2 ? 4 : 3);
  const dialAnswer = shuffled(rnd, [0, 1, 2, 3, 4, 5]).slice(0, 3);
  let dialStart = shuffled(rnd, [0, 1, 2, 3, 4, 5]).slice(0, 3);
  if (dialStart.every((d, i) => d === dialAnswer[i]))
    dialStart = dialStart.map((d) => (d + 1) % DIAL_SYMBOLS.length);
  return {
    seed, night,
    clockTime: { hour, minute },
    clusters, safeCode: clusters.join(""),
    dialAnswer, dialStart,
    timeLimit: night >= 2 ? 420 : 600,
  };
}
export const noteText = (sol) =>
  `“Wind me, then set me where the moon rises — ${roman(sol.clockTime.hour)}:${roman(sol.clockTime.minute)}.”`;
export const clockText = (sol) =>
  `${sol.clockTime.hour}:${String(sol.clockTime.minute).padStart(2, "0")}`;
export const clusterText = (sol) => sol.clusters.join(" · ");
export const bookText = (sol) =>
  sol.dialAnswer.map((d, i) => `${i + 1} · ${DIAL_SYMBOLS[d]} ${SYMBOL_NAMES[d]}`).join("   ");

export function newGame(opts = {}) {
  const night = opts.night || 1;
  const seed = opts.seed ?? Math.floor(Math.random() * 900000) + 100000;
  const solution = makeSolution(seed, night);
  return {
    started: false, escaped: false, night, seed, solution,
    timeLimit: solution.timeLimit, secondsLeft: solution.timeLimit, elapsed: 0,
    score: 0, hintsUsed: 0, wrong: 0, sinceProgress: 0,
    inventory: [], selected: null, journal: [],
    rugLifted: false, drawerOpen: false, clockWound: false,
    clock: { hour: 11, minute: 40 }, clockOpen: false,
    lensFitted: false, starsRead: false, safeOpen: false,
    dials: [...solution.dialStart], cabinetOpen: false,
    medallionSocketed: false, doorUnlocked: false,
    examined: {},
  };
}
export const has = (s, item) => s.inventory.includes(item);

// The clue journal: everything found, in the order it was found.
export function logClue(s, id, icon, title, text) {
  if (!s.journal.some((j) => j.id === id)) s.journal.push({ id, icon, title, text });
}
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

// Examine flavor for the room's props. A few carry real clues for the
// journal; the rest reward curiosity (and the owl judges you).
export const EXAMINE = {
  teapot(s) {
    logClue(s, "teapot", "🫖", "Cold teapot",
      "Jasmine, gone cold. The keeper left in a hurry — or expects you to.");
    return { ok: true, message: "Cold jasmine tea. The keeper left in a hurry." };
  },
  plants(s) {
    logClue(s, "plants", "🌿", "Night-blooming plants",
      "Moonflowers, open only after dark. Their petals point at the window.");
    return { ok: true, message: "Moonflowers, open only at night. They lean toward the glass." };
  },
  owl(s) {
    logClue(s, "owl", "🦉", "The owl",
      "It blinks slowly, unimpressed. It has watched every keeper try the dials.");
    return { ok: true, message: "The owl blinks, unimpressed. It knows the dial order." };
  },
  candle(s) {
    logClue(s, "candle", "🕯️", "Candle",
      "Burned halfway. The wax drips toward the desk drawer, as if pointing.");
    return { ok: true, message: "Half-burned. Its wax drips point at the desk drawer." };
  },
  letter(s) {
    logClue(s, "letter", "✉️", "Keeper's letter",
      "“For the next keeper: nothing here is hidden. It is only unnoticed.”");
    return { ok: true, message: "“Nothing here is hidden. It is only unnoticed.”" };
  },
  window(s) {
    logClue(s, "window", "🌙", "Moon window",
      "Bars, glass, and a very smug moon. The way out is the door.");
    return { ok: true, message: "Bars, glass, and a very smug moon. The way out is the door." };
  },
  chart(s) {
    if (s.starsRead)
      logClue(s, "stars", "✦", "Star clusters", `Counted through the lens: ${clusterText(s.solution)}.`);
    return { ok: true, message: s.starsRead
      ? `Counted through the lens: ${clusterText(s.solution)}.`
      : "Three clusters, circled twice — too faint to count without a lens." };
  },
  books(s) {
    logClue(s, "books", "📚", "Book spines", `Gilt spines, numbered: ${bookText(s.solution)}.`);
    return { ok: true, message: `Three gilt spines, numbered: ${bookText(s.solution)}.` };
  },
};

// Each action returns { ok, message, item? } and mutates the state.
export const ACTIONS = {
  liftRug(s) {
    if (s.rugLifted) return { ok: true, message: "Just floorboards and old dust now." };
    s.rugLifted = true;
    logClue(s, "rug", "🗝️", "Under the rug", "A brass key, hidden where feet pass daily.");
    return give(s, "brassKey", 100);
  },
  openDrawer(s) {
    if (s.drawerOpen) return { ok: true, message: `The drawer holds the keeper's note: ${noteText(s.solution)}` };
    if (!has(s, "brassKey")) return fail(s, "The desk drawer is locked. A small brass lock, a small brass keyhole.");
    s.drawerOpen = true;
    logClue(s, "note", "📜", "Keeper's note", noteText(s.solution));
    const r = give(s, "crank", 120);
    r.message = `The brass key turns. Inside: a crank handle and a note — ${noteText(s.solution)}`;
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
    const t = s.solution.clockTime;
    if (hour === t.hour && minute === t.minute) {
      if (!s.clockOpen) { s.clockOpen = true; const r = give(s, "moonLens", 150);
        logClue(s, "lens", "🔭", "Moon lens", "Hidden in the clock, revealed at the note's time.");
        r.message = `${clockText(s.solution)} — a click inside the clock. A compartment opens: the moon lens!`; return r; }
      return { ok: true, message: `${clockText(s.solution)}, and the moon in the window agrees.` };
    }
    return fail(s, `${hour}:${String(minute).padStart(2, "0")} — the clock sighs and keeps ticking.`);
  },
  useTelescope(s) {
    if (!has(s, "moonLens") && !s.lensFitted)
      return fail(s, "The telescope points at the chart's constellation, but its lens is missing.");
    s.lensFitted = true;
    if (!s.starsRead) { s.starsRead = true;
      logClue(s, "stars", "✦", "Star clusters", `Counted through the lens: ${clusterText(s.solution)}.`);
      return done(s, `Through the moon lens the constellation resolves: clusters of ${s.solution.clusters.join(", then ")} stars.`, 150); }
    return { ok: true, message: `${clusterText(s.solution)} — bright as a combination.` };
  },
  trySafe(s, code) {
    if (s.safeOpen) return { ok: true, message: "The safe stands open, empty but for velvet." };
    if (code === s.solution.safeCode) { s.safeOpen = true; const r = give(s, "silverKey", 180);
      r.message = `${s.solution.clusters.join("-")}. The safe sighs open: a silver key on green velvet.`; return r; }
    return fail(s, "The keypad buzzes red. The stars would know.");
  },
  turnDial(s, index, dir = 1) {
    s.dials[index] = (s.dials[index] + dir + DIAL_SYMBOLS.length) % DIAL_SYMBOLS.length;
    return { ok: true, message: `Dial ${index + 1}: ${DIAL_SYMBOLS[s.dials[index]]} ${SYMBOL_NAMES[s.dials[index]]}` };
  },
  tryCabinet(s) {
    if (s.cabinetOpen) return { ok: true, message: "The cabinet is open; the medallion's cushion is empty." };
    if (s.dials.every((d, i) => d === s.solution.dialAnswer[i])) {
      s.cabinetOpen = true; const r = give(s, "starMedallion", 180);
      const syms = s.solution.dialAnswer.map((d) => DIAL_SYMBOLS[d]).join(" ");
      r.message = `${syms} — as the book spines promised. The star medallion!`; return r;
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
    s.score += 250 + bonus + (s.night >= 2 ? 200 : 0);
    return { ok: true, escaped: true, message: "Silver key, star medallion, moonlight — you are out!" };
  },
};

// The next objective, in the order the room teaches it.
export function objective(s) {
  if (s.escaped) return "Out — under a keeper's moon.";
  if (!s.rugLifted) return "Something in this room glints. Search it.";
  if (!s.drawerOpen) return "A brass key. A brass lock. The desk, perhaps.";
  if (!s.clockOpen) return `Wind the clock, then set it to the note's time — ${roman(s.solution.clockTime.hour)}:${roman(s.solution.clockTime.minute)}.`;
  if (!s.starsRead) return "Fit the moon lens and read the constellation.";
  if (!s.safeOpen) return `The stars gave ${s.solution.clusters.length} numbers. The safe has a keypad.`;
  if (!s.cabinetOpen) return "Three dials, three symbols — the books remember the order.";
  if (!s.medallionSocketed) return "The door has a star-shaped socket.";
  return "Silver key in the padlock. Go.";
}

export function hintFor(s) {
  const sol = s.solution;
  if (s.escaped) return "You are already out.";
  if (!s.rugLifted) return "Lift the rug's corner — keepers hide keys where feet pass daily.";
  if (!s.drawerOpen) return "The brass key fits the desk drawer.";
  if (!s.clockOpen) return `Crank the clock, then set ${clockText(sol)} — ${roman(sol.clockTime.hour)}:${roman(sol.clockTime.minute)}, as the note says.`;
  if (!s.starsRead) return "Fit the moon lens to the telescope and count the star clusters.";
  if (!s.safeOpen) return `Keypad: ${sol.clusters.join(", ")} — the clusters, left to right.`;
  if (!s.cabinetOpen) return `Cabinet dials: ${sol.dialAnswer.map((d) => DIAL_SYMBOLS[d]).join(" then ")}, like the three book spines.`;
  return "Socket the star medallion in the door, then use the silver key.";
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
  s.secondsLeft = Math.max(0, s.timeLimit - Math.floor(s.elapsed));
}
export const grade = (s) =>
  s.score >= 1500 ? "S — Moonkeeper" : s.score >= 1200 ? "A" :
  s.score >= 900 ? "B" : s.score >= 600 ? "C" : "D";

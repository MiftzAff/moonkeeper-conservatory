// puzzles.js — the seeded escape chain, pure and testable.
// Every night re-rolls its answers from one seed, and every clue the room
// shows is derived from the same roll, so clue and lock always agree:
//   rug (brass key) -> desk drawer (crank + roman note)
//   -> wind + set the clock (moon lens) -> telescope star clusters
//   -> safe keypad (silver key + melody card) -> piano melody
//   -> cabinet dials in book-spine order (star medallion)
//   -> socket + silver key -> chained door opens.
// Three locks (drawer, safe, cabinet), one chained door, ten chain steps,
// five optional moon moths, four nights of rising difficulty.

export const NIGHTS = [
  { id: 1, name: "Night I", minutes: 10, clusters: 3, melody: 4, bonus: 0,
    blurb: "Three star clusters, a four-note melody, a generous moon." },
  { id: 2, name: "Night II", minutes: 8, clusters: 4, melody: 5, bonus: 300,
    blurb: "Four clusters, five notes, and the moon in a hurry." },
  { id: 3, name: "Night III", minutes: 6, clusters: 5, melody: 6, bonus: 700,
    blurb: "Rain on the panes, five clusters, six notes, six minutes." },
  { id: 4, name: "Night IV — Eclipse", minutes: 5, clusters: 5, melody: 7, bonus: 1200,
    blurb: "The eclipse night: seven notes under a copper moon." },
];

export const DIAL_GLYPHS = [
  { glyph: "☾", name: "Moon", color: "#e8d28a" },
  { glyph: "✦", name: "Star", color: "#9fd8ff" },
  { glyph: "♆", name: "Tide", color: "#7fe0c3" },
  { glyph: "❀", name: "Bloom", color: "#ffb3c8" },
  { glyph: "♞", name: "Knight", color: "#c9a7ff" },
  { glyph: "☀", name: "Sun", color: "#ffb35c" },
];

export const PIANO_NOTES = ["C", "D", "E", "G", "A", "C′"];
export const NOTE_FREQ = { C: 261.63, D: 293.66, E: 329.63, G: 392.0, A: 440.0, "C′": 523.25 };

export const ITEMS = {
  brassKey:   { icon: "🗝️", name: "Brass key",    hint: "Warm from under the rug. It smells of cedar." },
  crank:      { icon: "⚙️", name: "Crank handle", hint: "Fits the clock's winding square." },
  note:       { icon: "📜", name: "Keeper's note", hint: "A time, written the old way." },
  lens:       { icon: "🔭", name: "Moon lens",    hint: "Ground for counting star clusters." },
  silverKey:  { icon: "🔑", name: "Silver key",   hint: "Cold as the safe it slept in." },
  melodyCard: { icon: "🎼", name: "Melody card",  hint: "The keeper's lullaby, in plain notes." },
  medallion:  { icon: "✴️", name: "Star medallion", hint: "Star-shaped. The door socket is star-shaped." },
};

export const CHAIN = [
  { id: "rug",       label: "Something glints under the rug" },
  { id: "drawer",    label: "Open the desk drawer" },
  { id: "clock",     label: "Wind the clock, set the note's time" },
  { id: "telescope", label: "Fit the lens, count the clusters" },
  { id: "safe",      label: "Crack the safe keypad" },
  { id: "piano",     label: "Play the keeper's melody" },
  { id: "cabinet",   label: "Turn the cabinet dials" },
  { id: "door",      label: "Socket, key, and out" },
];

const ROMAN = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
export function toRoman(n) {
  let out = "";
  for (const [v, s] of ROMAN) while (n >= v) { out += s; n -= v; }
  return out;
}

// mulberry32: small, fast, seedable — the same seed always rolls the same night.
export function rngFromSeed(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rollNight(seed, nightId = 1) {
  const night = NIGHTS[nightId - 1] ?? NIGHTS[0];
  const rnd = rngFromSeed(seed * 2654435761 + nightId * 97);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

  const clockHour = 1 + Math.floor(rnd() * 12);          // 1..12
  const clockMinute = pick([0, 15, 30, 45]);
  const clusters = Array.from({ length: night.clusters }, () => 1 + Math.floor(rnd() * 9));
  const safeCode = clusters.join("");
  // Melody: no immediate repeats, so it reads as a tune, not a stutter.
  const melody = [];
  while (melody.length < night.melody) {
    const note = pick(PIANO_NOTES);
    if (melody[melody.length - 1] !== note) melody.push(note);
  }
  // Three gilt book spines, three distinct glyphs: the cabinet dial order.
  const glyphPool = [...DIAL_GLYPHS.keys()];
  const bookOrder = [];
  for (let i = 0; i < 3; i++) bookOrder.push(glyphPool.splice(Math.floor(rnd() * glyphPool.length), 1)[0]);
  // Five moon moths hide at fixed perches; which perch glows first re-rolls.
  const mothOrder = [0, 1, 2, 3, 4].sort(() => rnd() - 0.5);

  return {
    seed, night,
    clockHour, clockMinute,
    clockRoman: `${toRoman(clockHour)}:${clockMinute === 0 ? "—" : toRoman(clockMinute / 15) + " quarters"}`,
    clusters, safeCode, melody, bookOrder, mothOrder,
    minutes: night.minutes, bonus: night.bonus,
  };
}

export function newGame(seed, nightId = 1) {
  const roll = rollNight(seed, nightId);
  return {
    roll, seed, nightId,
    step: 0,                       // index into CHAIN
    inventory: [],                 // item ids, in found order
    selected: null,
    flags: {},                     // rugLifted, drawerOpen, clockWound, clockSet,
                                   // lensFitted, safeOpen, pianoDone, cabinetOpen,
                                   // medallionSocketed, doorUnlocked, escaped
    journal: [],                   // {title, body} clue entries
    moths: new Set(),
    mistakes: 0, hintsUsed: 0, examined: new Set(),
    score: roll.bonus, startedAt: null, elapsed: 0, lastProgressAt: 0,
    pianoProgress: 0, dials: [0, 1, 2], keypadEntry: "",
    clockShown: { hour: 12, minute: 0 },
  };
}

function log(game, title, body) {
  if (!game.journal.some((j) => j.title === title)) game.journal.push({ title, body });
}
function give(game, item) {
  if (!game.inventory.includes(item)) game.inventory.push(item);
}
function advance(game, stepId, points) {
  const idx = CHAIN.findIndex((s) => s.id === stepId);
  if (idx >= game.step) game.step = idx + 1;
  game.score += points;
  game.lastProgressAt = game.elapsed;
}

// Each action returns {ok, message, sound} — main.js renders, audio.js plays.
export function act(game, action, arg) {
  const r = game.roll, f = game.flags;
  const done = (message, sound = "pickup") => ({ ok: true, message, sound });
  const no = (message, sound = "buzz") => { game.mistakes++; game.score = Math.max(0, game.score - 15); return { ok: false, message, sound }; };
  const soft = (message, sound = "click") => ({ ok: false, message, sound });

  switch (action) {
    case "rug":
      if (f.rugLifted) return soft("The rug lies flat now. The cat approves of the warm spot.");
      f.rugLifted = true; give(game, "brassKey"); advance(game, "rug", 100);
      log(game, "Under the rug", "A brass key, hidden where the moonlight pools. The keeper hides things in plain sight.");
      return done("Under the rug: a brass key, still warm. +100");
    case "drawer":
      if (f.drawerOpen) return soft("The drawer stands open: cedar shavings and a spare quill.");
      if (!game.inventory.includes("brassKey")) return soft("Locked. The keyhole is brass, and something in this room must match it.");
      f.drawerOpen = true; give(game, "crank"); give(game, "note"); advance(game, "drawer", 150);
      log(game, "The keeper's note", `“Wind me, then set me to ${r.clockRoman}. — M.” A crank handle lay beside it.`);
      return done(`The brass key turns. Inside: a crank handle and a note — “set me to ${r.clockRoman}”. +150`, "unlock");
    case "windClock":
      if (f.clockWound) return soft("The clock ticks, content. Its pendulum keeps the room's heartbeat.");
      if (!game.inventory.includes("crank")) return soft("The winding square is empty. It wants a crank handle.");
      f.clockWound = true; game.score += 50; game.lastProgressAt = game.elapsed;
      log(game, "The clock, wound", "Wound at last. Now set its hands to the note's time.");
      return done("You wind the clock. It wakes with a shiver of gears. +50", "wind");
    case "setClock": {
      if (!f.clockWound) return soft("The hands won't move on an unwound clock.");
      if (f.clockSet) return soft("The compartment below the clock stands open and empty.");
      game.clockShown = { hour: arg.hour, minute: arg.minute };
      if (arg.hour !== r.clockHour || arg.minute !== r.clockMinute)
        return no(`The clock chimes a flat, wrong note. The keeper's note said ${r.clockRoman}.`);
      f.clockSet = true; give(game, "lens"); advance(game, "clock", 200);
      log(game, "The clock compartment", "At the note's time, a compartment clicked open: a moon lens for the telescope.");
      return done("Chime — a compartment springs open below the clock: the moon lens! +200", "chime");
    }
    case "telescope":
      if (!game.inventory.includes("lens")) return soft("The telescope is lensless. Through the empty tube: only rain on glass.");
      if (f.lensFitted) return soft(`Through the lens, the clusters still count ${r.clusters.join(" · ")}.`);
      f.lensFitted = true; advance(game, "telescope", 200);
      log(game, "Star clusters", `Through the moon lens the constellation resolves into ${r.clusters.length} clusters: ${r.clusters.join(" · ")}. A code, surely.`);
      return done(`The lens clicks home. The constellation resolves: ${r.clusters.join(" · ")} stars. +200`, "chime");
    case "keypad": {
      if (f.safeOpen) return soft("The safe stands open. It smells of silver and old paper.");
      if (arg !== r.safeCode)
        return no(f.lensFitted ? "Buzz. The clusters counted otherwise." : "Buzz. Guessing at a keypad is a poor escape plan — find the clue first.");
      f.safeOpen = true; give(game, "silverKey"); give(game, "melodyCard"); advance(game, "safe", 250);
      log(game, "The melody card", `Inside the safe: a silver key, and a card of music — ${r.melody.join(" ")}. The piano, then.`);
      return done(`Clunk. The safe opens: a silver key and a melody card (${r.melody.join(" ")}). +250`, "unlock");
    }
    case "pianoNote": {
      if (f.pianoDone) return soft("The piano lid stands open, its compartment empty, the tune still in the air.");
      if (!game.inventory.includes("melodyCard"))
        return soft("You pick out a few notes. The owl blinks, unimpressed. A tune must be written down somewhere.");
      if (arg !== r.melody[game.pianoProgress]) {
        game.pianoProgress = 0;
        return no(`A sour note — the melody starts over. The card reads ${r.melody.join(" ")}.`, "sour");
      }
      game.pianoProgress++;
      if (game.pianoProgress < r.melody.length)
        return { ok: true, message: `${arg}… the room holds its breath (${game.pianoProgress}/${r.melody.length}).`, sound: "note", note: arg };
      f.pianoDone = true; advance(game, "piano", 250);
      log(game, "The piano compartment", "The lullaby's last note sprang a compartment in the piano: the cabinet's dials are loose now, and the gilt books name their order.");
      return { ok: true, message: "The lullaby lands — a compartment springs open in the piano and the cabinet dials click loose. +250", sound: "chime" };
    }
    case "books": {
      const names = r.bookOrder.map((i) => `${DIAL_GLYPHS[i].glyph} ${DIAL_GLYPHS[i].name}`).join(" · ");
      log(game, "Three gilt spines", `Under the owl, three books stand proud of the shelf: ${names}. Left to right.`);
      return soft(`Three gilt spines stand proud: ${names}. An order, left to right.`);
    }
    case "dials": {
      if (f.cabinetOpen) return soft("The cabinet stands open, velvet-lined and empty.");
      if (!f.pianoDone) return soft("The dials are stiff as frost — something must loosen them first. Music, perhaps.");
      game.dials = [...arg];
      if (arg.some((d, i) => d !== r.bookOrder[i]))
        return no("The cabinet refuses. The gilt books know the order — have you read their spines?");
      f.cabinetOpen = true; give(game, "medallion"); advance(game, "cabinet", 300);
      log(game, "The star medallion", "On velvet: a star medallion. The door's socket is star-shaped. Coincidence is not the keeper's style.");
      return done("The dials settle — the cabinet opens on a star medallion. +300", "unlock");
    }
    case "socket":
      if (f.medallionSocketed) return soft("The medallion sits in its socket, moonlight crawling over its points.");
      if (!game.inventory.includes("medallion")) return soft("A star-shaped socket, empty. The chain's padlock hangs beneath it, silver.");
      f.medallionSocketed = true; game.score += 100; game.lastProgressAt = game.elapsed;
      return done("The medallion seats with a deep, satisfying clunk. The padlock is the last of it. +100", "clunk");
    case "doorKey":
      if (f.escaped) return soft("The door stands open on the wet garden and the rising moon.");
      if (!f.medallionSocketed) return soft("The silver padlock won't turn while the socket above it stands empty.");
      if (!game.inventory.includes("silverKey")) return soft("Socketed — but the padlock wants its silver key.");
      f.doorUnlocked = true; f.escaped = true; advance(game, "door", 400);
      return done("The silver key turns, the chain sighs to the floor — you are out under the moon!", "escape");
    case "moth": {
      if (game.moths.has(arg)) return soft("Only a smudge of silver dust where a moon moth rested.");
      game.moths.add(arg); game.score += 75;
      if (game.moths.size === 5) log(game, "All five moths", "Five moon moths, five silver wishes. The keeper counts them every dawn.");
      return done(`A moon moth unfolds from the shadows (${game.moths.size}/5). +75`, "moth");
    }
    default:
      return soft("Nothing answers.");
  }
}

// Tiered hints: a nudge, then a pointer, then the answer — only once stalled.
export function hintFor(game) {
  const r = game.roll, f = game.flags;
  const stall = game.elapsed - game.lastProgressAt;
  if (stall < 45 && game.hintsUsed === 0)
    return { locked: true, text: `The room is still talking to you. (Hint unlocks after 45s without progress — ${Math.ceil(45 - stall)}s to go.)` };
  const tiers = !f.rugLifted
    ? ["Something in this room glints where the moonlight pools.", "Look low. The rug's corner is curled, as if lifted often.", "Click the rug, centre of the room: a brass key hides beneath it."]
    : !f.drawerOpen
    ? ["Brass answers brass, somewhere at desk height.", "The desk drawer has a brass keyhole.", "Click the desk drawer — the brass key opens it."]
    : !f.clockWound
    ? ["The clock is silent, and silence is a clue.", "The crank you found fits the clock.", "Open the clock and wind it with the crank handle."]
    : !f.clockSet
    ? ["The keeper left a time, written the old way.", `Roman numerals: ${r.clockRoman}.`, `Set the clock to ${r.clockHour}:${String(r.clockMinute).padStart(2, "0")}.`]
    : !f.lensFitted
    ? ["Something in the room was built for looking up.", "The lens belongs in the telescope by the window.", "Click the telescope to fit the moon lens and count the clusters."]
    : !f.safeOpen
    ? ["Numbers, counted in the sky, open something on the ground.", `The clusters counted ${r.clusters.join(" · ")}.`, `Enter ${r.safeCode} on the safe keypad.`]
    : !f.pianoDone
    ? ["The safe kept music as carefully as silver.", "The melody card names notes. The piano is listening.", `Play ${r.melody.join(" ")} on the piano, in order.`]
    : !f.cabinetOpen
    ? ["Three books stand proud of the shelf, under the owl.", "Their gilt glyphs are an order, left to right.", `Set the cabinet dials to ${r.bookOrder.map((i) => DIAL_GLYPHS[i].name).join(", ")}.`]
    : !f.medallionSocketed
    ? ["Star answers star, on the door itself.", "The medallion fits the door's socket.", "Click the door to socket the star medallion."]
    : ["Silver answers silver, one last time.", "The padlock wants the silver key.", "Click the door once more — and walk out."];
  const tier = Math.min(game.hintsUsed, 2);
  game.hintsUsed++;
  game.score = Math.max(0, game.score - [25, 50, 100][tier]);
  game.lastProgressAt = game.elapsed;
  return { locked: false, tier: tier + 1, text: tiers[tier] };
}

export function gradeFor(game) {
  const timeLeft = Math.max(0, game.roll.minutes * 60 - game.elapsed);
  const total = game.score + Math.round(timeLeft * 2) + (game.hintsUsed === 0 ? 200 : 0)
    + (game.mistakes === 0 ? 150 : 0) + (game.moths.size === 5 ? 150 : 0);
  const grade = total >= 2600 ? "S" : total >= 2200 ? "A" : total >= 1800 ? "B" : total >= 1400 ? "C" : "D";
  return { total, grade, timeLeft };
}

export function achievementsFor(game) {
  const out = [];
  if (game.flags.escaped) out.push("🌙 Moonwalker — escaped the conservatory");
  if (game.hintsUsed === 0 && game.flags.escaped) out.push("🦉 Owl's respect — no hints taken");
  if (game.mistakes === 0 && game.flags.escaped) out.push("✦ Clean hands — not one wrong lock");
  if (game.moths.size === 5) out.push("🦋 Moth keeper — all five moon moths found");
  if (game.flags.escaped && game.elapsed < 180) out.push("⚡ Three-minute moon — escaped in under 3:00");
  if (game.examined.size >= 8) out.push("🔍 Keeper's eye — examined eight corners of the room");
  return out;
}

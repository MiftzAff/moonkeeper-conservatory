// shots.js — screenshot poses for the hand-in.
// ?shot=cover|keypad|piano|escape pins seed #777001 on Night II and plays
// the real chain (through puzzles.act, never by faking flags) up to a
// readable mid-game state, so every screenshot is a genuine render of the
// game's own code showing locks, clues and inventory together.

export const SHOT_SEED = 777001;

function playTo(game, act, upto) {
  const r = game.roll;
  const steps = [
    () => act(game, "rug"),
    () => act(game, "drawer"),
    () => act(game, "windClock"),
    () => act(game, "setClock", { hour: r.clockHour, minute: r.clockMinute }),
    () => act(game, "telescope"),
    () => act(game, "keypad", r.safeCode),
    () => { for (const n of r.melody) act(game, "pianoNote", n); },
    () => act(game, "dials", [...r.bookOrder]),
    () => act(game, "socket"),
    () => act(game, "doorKey"),
  ];
  for (let i = 0; i < upto; i++) steps[i]();
}

export function applyShot(shot, makeGame, act) {
  const game = makeGame(SHOT_SEED, 2); // Night II: 4 clusters, 5-note melody
  game.elapsed = 214;                  // 3:34 in, moon still generous
  game.lastProgressAt = 200;
  switch (shot) {
    case "cover":
      // Mid-chain: drawer + safe open, lens fitted, 6 items carried,
      // two moths found — the whole room and its locks in one frame.
      playTo(game, act, 6);
      act(game, "moth", 0); act(game, "moth", 3);
      game.examined = new Set(["books", "owl", "cat", "window", "desk", "clock"]);
      return { panel: null, message: "🎼 Melody card found — the piano is listening. Two locks down, dials to go." };
    case "keypad":
      playTo(game, act, 5);
      game.keypadEntry = game.roll.safeCode.slice(0, 2);
      return { panel: "safe", message: "🔐 Lock 2: the star clusters counted the code." };
    case "piano":
      playTo(game, act, 6);
      act(game, "pianoNote", game.roll.melody[0]);
      act(game, "pianoNote", game.roll.melody[1]);
      return { panel: "piano", message: "🎹 Play the keeper's lullaby — the cabinet dials will loosen." };
    case "escape":
      playTo(game, act, 10);
      act(game, "moth", 1); act(game, "moth", 2);
      game.elapsed = 286;
      return { panel: null, win: true, message: "🌅 Out under the dawn — chain off, medallion socketed, cat unimpressed." };
    default:
      return { panel: null, message: "Click anything that catches the moonlight." };
  }
}

// shots.js — deterministic screenshot poses: ?shot=cover|keypad|dials|escape
// Each pose pins seed #777001 (clock X:LV, clusters 4·5·7, dials ★ ☾ ♆)
// and parks the room mid-escape with HUD, journal and inventory lit, so the
// screenshots are real renders of the game at its most complete. Normal
// play re-rolls the seed; no pose, no change.
import { ACTIONS, EXAMINE } from "./puzzles.js";

function play(s, steps) { for (const fn of steps) fn(s); return s; }
const toLens = (s) => play(s, [
  (v) => EXAMINE.letter(v), (v) => EXAMINE.books(v),
  (v) => ACTIONS.liftRug(v), (v) => ACTIONS.openDrawer(v),
  (v) => ACTIONS.windClock(v),
  (v) => ACTIONS.setClock(v, v.solution.clockTime.hour, v.solution.clockTime.minute),
]);
const toSafe = (s) => play(toLens(s), [(v) => ACTIONS.useTelescope(v)]);
const toCabinet = (s) => play(toSafe(s), [(v) => ACTIONS.trySafe(v, v.solution.safeCode)]);
const toEscape = (s) => play(toCabinet(s), [
  (v) => { v.dials = [...v.solution.dialAnswer]; ACTIONS.tryCabinet(v); },
  (v) => ACTIONS.socketMedallion(v), (v) => ACTIONS.unlockDoor(v),
]);

export const SHOTS = {
  // Cover: the whole living room in one frame — three locks, chart clue
  // counted (4·5·7), book-spine dial order, owl, cat, journal filling,
  // inventory holding brass key, crank and moon lens.
  cover:  { seed: 777001, panel: null,      elapsed: 148, build: toSafe },
  // Keypad close-up: stars read, safe panel open, first digits entered.
  keypad: { seed: 777001, panel: "safe",    elapsed: 214,
            build: (s) => { toSafe(s); s.poseCode = s.solution.safeCode.slice(0, 2); } },
  // Dial close-up: silver key in inventory, two of three dials correct.
  dials:  { seed: 777001, panel: "cabinet", elapsed: 318,
            build: (s) => { toCabinet(s); const a = s.solution.dialAnswer;
                            s.dials = [a[0], a[1], (a[2] + 2) % 6]; } },
  // Escape: door wide to the moonlit garden, full inventory, final score.
  escape: { seed: 777001, panel: null,      elapsed: 402, build: toEscape },
};
export function shotFromUrl() {
  const name = new URLSearchParams(location.search).get("shot");
  return name && SHOTS[name] ? { name, ...SHOTS[name] } : null;
}

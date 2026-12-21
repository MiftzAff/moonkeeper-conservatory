// shots.js — deterministic screenshot poses: ?shot=cover|keypad|dials|escape
// Each pose parks the room mid-escape with the HUD and inventory lit, so the
// screenshots are real renders of the game at its most complete. No pose,
// no change: normal play from the title card.
import { ACTIONS } from "./puzzles.js";

function play(s, steps) { for (const fn of steps) fn(s); return s; }
const toSafe = (s) => play(s, [
  (v) => ACTIONS.liftRug(v), (v) => ACTIONS.openDrawer(v),
  (v) => ACTIONS.windClock(v), (v) => ACTIONS.setClock(v, 7, 25),
  (v) => ACTIONS.useTelescope(v),
]);
const toCabinet = (s) => play(toSafe(s), [(v) => ACTIONS.trySafe(v, "418")]);
const toEscape = (s) => play(toCabinet(s), [
  (v) => { v.dials = [0, 1, 2]; ACTIONS.tryCabinet(v); },
  (v) => ACTIONS.socketMedallion(v), (v) => ACTIONS.unlockDoor(v),
]);

export const SHOTS = {
  // Cover: the whole room in one frame, three locks, chart clue, inventory
  // already holding the brass key and crank, objective mid-chain.
  cover:  { panel: null,      elapsed: 96,  build: (s) => play(s, [(v) => ACTIONS.liftRug(v), (v) => ACTIONS.openDrawer(v)]) },
  // Keypad close-up: stars read (4·1·8), safe panel open over the room.
  keypad: { panel: "safe",    elapsed: 214, build: toSafe },
  // Dial close-up: silver key in inventory, cabinet dials mid-turn.
  dials:  { panel: "cabinet", elapsed: 318, build: (s) => { toCabinet(s); s.dials = [0, 1, 5]; } },
  // Escape: door wide to the moonlit garden, full inventory, final score.
  escape: { panel: null,      elapsed: 402, build: toEscape },
};
export function shotFromUrl() {
  const name = new URLSearchParams(location.search).get("shot");
  return name && SHOTS[name] ? { name, ...SHOTS[name] } : null;
}

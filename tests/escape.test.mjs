// escape.test.mjs — the full chain, wrong-input paths, and hint gating.
import test from "node:test";
import assert from "node:assert/strict";
import { ACTIONS, hintReady, newGame, objective, useHint } from "../game/js/puzzles.js";
import { hotspotAt } from "../game/js/room.js";

test("win path: rug -> drawer -> clock -> telescope -> safe -> cabinet -> door", () => {
  const s = newGame(); s.started = true;
  assert.equal(ACTIONS.openDrawer(s).ok, false);          // locked first
  assert.ok(ACTIONS.liftRug(s).ok && s.inventory.includes("brassKey"));
  assert.ok(ACTIONS.openDrawer(s).ok && s.inventory.includes("crank"));
  assert.equal(ACTIONS.setClock(s, 7, 25).ok, false);     // must wind first
  assert.ok(ACTIONS.windClock(s).ok);
  assert.equal(ACTIONS.setClock(s, 7, 30).ok, false);     // wrong time
  assert.ok(ACTIONS.setClock(s, 7, 25).ok && s.inventory.includes("moonLens"));
  assert.ok(ACTIONS.useTelescope(s).ok && s.starsRead);
  assert.equal(ACTIONS.trySafe(s, "123").ok, false);      // wrong code
  assert.ok(ACTIONS.trySafe(s, "418").ok && s.inventory.includes("silverKey"));
  assert.equal(ACTIONS.tryCabinet(s).ok, false);          // dials start wrong
  s.dials = [0, 1, 2];
  assert.ok(ACTIONS.tryCabinet(s).ok && s.inventory.includes("starMedallion"));
  assert.equal(ACTIONS.unlockDoor(s).ok, false);          // socket first
  assert.ok(ACTIONS.socketMedallion(s).ok);
  const r = ACTIONS.unlockDoor(s);
  assert.ok(r.ok && r.escaped && s.escaped && s.score > 900);
  assert.match(objective(s), /Out/);
});

test("no dead ends: every lock refuses politely before its key exists", () => {
  const s = newGame(); s.started = true;
  for (const fn of [() => ACTIONS.windClock(s), () => ACTIONS.useTelescope(s),
                    () => ACTIONS.socketMedallion(s), () => ACTIONS.unlockDoor(s)])
    assert.equal(fn().ok, false);
  assert.equal(s.escaped, false);
});

test("hint only once the room has stalled", () => {
  const s = newGame(); s.started = true;
  assert.equal(hintReady(s), false);
  assert.equal(useHint(s).ok, false);
  s.sinceProgress = 30;
  assert.equal(hintReady(s), true);
  assert.match(useHint(s).message, /rug/i);
});

test("hotspots cover the three locks, clue, inventory props and door", () => {
  assert.equal(hotspotAt(566, 490).id, "safe");
  assert.equal(hotspotAt(801, 440).id, "cabinet");
  assert.equal(hotspotAt(1150, 300).id, "door");
  assert.equal(hotspotAt(516, 150).id, "chart");
  assert.equal(hotspotAt(640, 646).id, "rug");
});

// escape.test.mjs — the full chain across seeds, clue/solution agreement,
// Night II, journal, wrong-input paths, and hint gating.
import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTIONS, DIAL_SYMBOLS, EXAMINE, bookText, clusterText, hintFor, hintReady,
  makeSolution, newGame, noteText, objective, roman, useHint,
} from "../game/js/puzzles.js";
import { hotspotAt } from "../game/js/room.js";

function solveChain(s) {
  const sol = s.solution;
  assert.equal(ACTIONS.openDrawer(s).ok, false);          // locked first
  assert.ok(ACTIONS.liftRug(s).ok && s.inventory.includes("brassKey"));
  assert.ok(ACTIONS.openDrawer(s).ok && s.inventory.includes("crank"));
  assert.equal(ACTIONS.setClock(s, sol.clockTime.hour, sol.clockTime.minute).ok, false); // wind first
  assert.ok(ACTIONS.windClock(s).ok);
  const wrongMinute = (sol.clockTime.minute + 5) % 60;
  assert.equal(ACTIONS.setClock(s, sol.clockTime.hour, wrongMinute).ok, false);
  assert.ok(ACTIONS.setClock(s, sol.clockTime.hour, sol.clockTime.minute).ok
    && s.inventory.includes("moonLens"));
  assert.ok(ACTIONS.useTelescope(s).ok && s.starsRead);
  assert.equal(ACTIONS.trySafe(s, "0".repeat(sol.safeCode.length)).ok, false);
  assert.ok(ACTIONS.trySafe(s, sol.safeCode).ok && s.inventory.includes("silverKey"));
  assert.equal(ACTIONS.tryCabinet(s).ok, false);          // dials start wrong
  s.dials = [...sol.dialAnswer];
  assert.ok(ACTIONS.tryCabinet(s).ok && s.inventory.includes("starMedallion"));
  assert.equal(ACTIONS.unlockDoor(s).ok, false);          // socket first
  assert.ok(ACTIONS.socketMedallion(s).ok);
  const r = ACTIONS.unlockDoor(s);
  assert.ok(r.ok && r.escaped && s.escaped && s.score > 900);
  assert.match(objective(s), /Out/);
  return s;
}

test("win path on the screenshot seed: rug -> drawer -> clock -> telescope -> safe -> cabinet -> door", () => {
  const s = newGame({ seed: 777001 }); s.started = true;
  assert.equal(s.solution.safeCode, "457");
  assert.deepEqual(s.solution.dialAnswer, [2, 0, 1]);     // ★ ☾ ♆
  solveChain(s);
});

test("every seed is solvable and its clues agree with its locks", () => {
  for (const seed of [1, 42, 123456, 777001, 900001, 20261221, 555555, 314159]) {
    for (const night of [1, 2]) {
      const s = newGame({ seed, night }); s.started = true;
      const sol = s.solution;
      // note clue names the clock solution in roman numerals
      assert.ok(noteText(sol).includes(`${roman(sol.clockTime.hour)}:${roman(sol.clockTime.minute)}`));
      // cluster clue spells the safe code, digit for digit
      assert.equal(clusterText(sol).replaceAll(" · ", ""), sol.safeCode);
      assert.equal(sol.clusters.length, night === 2 ? 4 : 3);
      assert.equal(new Set(sol.clusters).size, sol.clusters.length);
      // book clue lists the dial answer in order, symbols distinct
      sol.dialAnswer.forEach((d, i) =>
        assert.ok(bookText(sol).includes(`${i + 1} · ${DIAL_SYMBOLS[d]}`)));
      assert.equal(new Set(sol.dialAnswer).size, 3);
      // dials never start already solved
      assert.ok(!s.dials.every((d, i) => d === sol.dialAnswer[i]));
      solveChain(s);
    }
  }
});

test("same seed, same night; different seeds re-roll the answers", () => {
  assert.deepEqual(makeSolution(777001, 1), makeSolution(777001, 1));
  const codes = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => makeSolution(seed, 1).safeCode));
  assert.ok(codes.size > 4, "answers should vary across seeds");
  const n2 = makeSolution(777001, 2);
  assert.equal(n2.safeCode.length, 4);
  assert.equal(n2.timeLimit, 420);
});

test("journal logs clues and examine flavor, once each", () => {
  const s = newGame({ seed: 777001 }); s.started = true;
  EXAMINE.teapot(s); EXAMINE.teapot(s); EXAMINE.owl(s); EXAMINE.books(s);
  ACTIONS.liftRug(s); ACTIONS.openDrawer(s);
  const ids = s.journal.map((j) => j.id);
  assert.deepEqual(ids, ["teapot", "owl", "books", "rug", "note"]);
  assert.match(s.journal.find((j) => j.id === "note").text, /X:LV/);
  assert.match(s.journal.find((j) => j.id === "books").text, /★/);
});

test("no dead ends: every lock refuses politely before its key exists", () => {
  const s = newGame({ seed: 42 }); s.started = true;
  for (const fn of [() => ACTIONS.windClock(s), () => ACTIONS.useTelescope(s),
                    () => ACTIONS.socketMedallion(s), () => ACTIONS.unlockDoor(s)])
    assert.equal(fn().ok, false);
  assert.equal(s.escaped, false);
});

test("hint only once the room has stalled, and it names this night's answer", () => {
  const s = newGame({ seed: 777001 }); s.started = true;
  assert.equal(hintReady(s), false);
  assert.equal(useHint(s).ok, false);
  s.sinceProgress = 30;
  assert.equal(hintReady(s), true);
  assert.match(useHint(s).message, /rug/i);
  s.rugLifted = true; s.drawerOpen = true; s.sinceProgress = 30;
  assert.match(hintFor(s), /10:55/);
});

test("hotspots cover the three locks, clue, props and door", () => {
  assert.equal(hotspotAt(566, 490).id, "safe");
  assert.equal(hotspotAt(801, 440).id, "cabinet");
  assert.equal(hotspotAt(1150, 300).id, "door");
  assert.equal(hotspotAt(516, 150).id, "chart");
  assert.equal(hotspotAt(640, 646).id, "rug");
  assert.equal(hotspotAt(300, 450).id, "teapot");
  assert.equal(hotspotAt(392, 440).id, "candle");
  assert.equal(hotspotAt(972, 100).id, "owl");
  assert.equal(hotspotAt(176, 452).id, "letter");
  assert.equal(hotspotAt(52, 580).id, "plants");
});

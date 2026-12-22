// escape.test.mjs — the full chain across seeds and all four nights,
// clue/solution agreement, hint gating, mistakes, moths and grading.
import { test } from "node:test";
import assert from "node:assert/strict";
import { newGame, act, hintFor, rollNight, gradeFor, achievementsFor, NIGHTS, toRoman } from "../game/js/puzzles.js";

function playFullChain(game) {
  const r = game.roll;
  assert.equal(act(game, "rug").ok, true);
  assert.equal(act(game, "drawer").ok, true);
  assert.equal(act(game, "windClock").ok, true);
  assert.equal(act(game, "setClock", { hour: r.clockHour, minute: r.clockMinute }).ok, true);
  assert.equal(act(game, "telescope").ok, true);
  assert.equal(act(game, "keypad", r.safeCode).ok, true);
  for (const n of r.melody) assert.equal(act(game, "pianoNote", n).ok, true, `note ${n}`);
  assert.equal(act(game, "dials", [...r.bookOrder]).ok, true);
  assert.equal(act(game, "socket").ok, true);
  assert.equal(act(game, "doorKey").ok, true);
}

test("full chain escapes on every night, many seeds", () => {
  for (const night of NIGHTS)
    for (const seed of [1, 42, 777001, 123456, 999999]) {
      const g = newGame(seed, night.id);
      playFullChain(g);
      assert.equal(g.flags.escaped, true);
      assert.equal(g.step, 8);
      assert.equal(g.inventory.length, 7);
    }
});

test("clues always agree with locks", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rollNight(seed, (seed % 4) + 1);
    assert.equal(r.safeCode, r.clusters.join(""));
    assert.equal(r.clusters.length, r.night.clusters);
    assert.equal(r.melody.length, r.night.melody);
    assert.equal(new Set(r.bookOrder).size, 3);
    assert.ok(r.clockHour >= 1 && r.clockHour <= 12);
    assert.ok([0, 15, 30, 45].includes(r.clockMinute));
    assert.ok(r.clockRoman.startsWith(toRoman(r.clockHour)));
    for (let i = 1; i < r.melody.length; i++) assert.notEqual(r.melody[i], r.melody[i - 1]);
  }
});

test("same seed rolls the same night; different seeds differ", () => {
  assert.deepEqual(rollNight(777001, 2), rollNight(777001, 2));
  assert.notDeepEqual(rollNight(1, 1).safeCode + rollNight(1, 1).melody,
                      rollNight(2, 1).safeCode + rollNight(2, 1).melody);
});

test("locks refuse out of order, without dead ends", () => {
  const g = newGame(42, 1);
  assert.equal(act(g, "drawer").ok, false);            // no brass key yet
  assert.equal(act(g, "keypad", "000").ok, false);     // guessing punished
  assert.equal(act(g, "dials", [0, 1, 2]).ok, false); // dials stiff pre-piano
  assert.equal(act(g, "doorKey").ok, false);           // socket empty
  playFullChain(g);                                    // still escapable after mistakes
  assert.equal(g.flags.escaped, true);
  assert.ok(g.mistakes >= 1); // the keypad guess; soft refusals cost nothing
});

test("wrong piano note restarts the melody, right notes advance", () => {
  const g = newGame(777001, 2);
  const r = g.roll;
  act(g, "rug"); act(g, "drawer"); act(g, "windClock");
  act(g, "setClock", { hour: r.clockHour, minute: r.clockMinute });
  act(g, "telescope"); act(g, "keypad", r.safeCode);
  assert.equal(act(g, "pianoNote", r.melody[0]).ok, true);
  const wrong = ["C", "D", "E", "G", "A", "C′"].find((n) => n !== r.melody[1]);
  assert.equal(act(g, "pianoNote", wrong).ok, false);
  assert.equal(g.pianoProgress, 0);
  for (const n of r.melody) act(g, "pianoNote", n);
  assert.equal(g.flags.pianoDone, true);
});

test("journal logs every clue; hints unlock only once stalled, in tiers", () => {
  const g = newGame(9, 1);
  assert.equal(hintFor(g).locked, true);
  g.elapsed = 100; // stalled 100s with no progress
  const h1 = hintFor(g); assert.equal(h1.tier, 1);
  g.elapsed = 200;
  const h2 = hintFor(g); assert.equal(h2.tier, 2);
  g.elapsed = 300;
  const h3 = hintFor(g); assert.equal(h3.tier, 3);
  assert.match(h3.text, /rug/i);
  playFullChain(g);
  assert.ok(g.journal.length >= 6);
  assert.ok(g.journal.some((j) => /clusters/i.test(j.title)));
  assert.ok(g.journal.some((j) => /melody/i.test(j.title)));
});

test("moths, score, grade and achievements", () => {
  const g = newGame(777001, 2);
  for (let i = 0; i < 5; i++) assert.equal(act(g, "moth", i).ok, true);
  assert.equal(act(g, "moth", 0).ok, false); // already found: soft, no double count
  assert.equal(g.moths.size, 5);
  playFullChain(g);
  g.elapsed = 240;
  const { total, grade } = gradeFor(g);
  assert.ok(total > 2000, `total ${total}`);
  assert.ok(["S", "A"].includes(grade), grade);
  const ach = achievementsFor(g);
  assert.ok(ach.some((a) => /Moth keeper/.test(a)));
  assert.ok(ach.some((a) => /Moonwalker/.test(a)));
});

test("nights rise in difficulty", () => {
  assert.ok(NIGHTS[3].minutes < NIGHTS[0].minutes);
  assert.ok(NIGHTS[3].melody > NIGHTS[0].melody);
  assert.ok(NIGHTS[2].clusters > NIGHTS[0].clusters);
});

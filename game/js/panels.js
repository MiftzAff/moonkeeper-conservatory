// panels.js — close-up panels for every lock and clue.
// Each panel recaps its clue in chips, so a player (or a screenshot) always
// shows the lock, the clue that answers it, and the way forward together:
// keypad + star clusters, piano + melody card, dials + gilt book spines,
// clock + roman note, door socket/key/chain checklist, clue journal.

import { DIAL_GLYPHS, PIANO_NOTES, toRoman, gradeFor, achievementsFor } from "./puzzles.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

export function panelShell(title, body) {
  return `<button class="close-x" data-close aria-label="Close panel">✕</button>
    <h3>${title}</h3>${body}`;
}

export function drawerPanel(game) {
  const f = game.flags, r = game.roll;
  if (f.drawerOpen)
    return panelShell("🗄️ Desk drawer — Lock 1 open", `
      <p>Cedar shavings, a spare quill, and the smell of old paper.</p>
      <div class="chips"><span class="chip gold">⚙️ crank handle ✓</span>
      <span class="chip gold">📜 note: “set me to ${esc(r.clockRoman)}”</span></div>
      <p>The clock has been silent too long. Wind it, then set it.</p>`);
  const hasKey = game.inventory.includes("brassKey");
  return panelShell("🗄️ Desk drawer — 🔒 Lock 1", `
    <p>A brass keyhole, polished bright by use. ${hasKey
      ? "Your brass key is warm in your hand."
      : "Something brass in this room must match it — the keeper hides keys in plain sight."}</p>
    <div class="chips"><span class="chip">${hasKey ? "🗝️ brass key in inventory" : "🗝️ brass key: not found yet"}</span></div>
    <button class="act" data-act="drawer" ${hasKey ? "" : "disabled"}>Unlock with the brass key</button>`);
}

export function clockPanel(game) {
  const f = game.flags, r = game.roll;
  const shown = f.clockSet ? { hour: r.clockHour, minute: r.clockMinute } : game.clockShown;
  const face = `${toRoman(shown.hour)} : ${shown.minute === 0 ? "—" : toRoman(shown.minute / 15) + " quarters"}`;
  return panelShell("🕰️ Grandfather clock", `
    <p>${f.clockWound ? "It ticks like a heartbeat. The pendulum keeps the room's time."
      : "Silent. The winding square is empty, the pendulum still."}</p>
    <div class="chips">
      <span class="chip gold">📜 note: “set me to ${esc(r.clockRoman)}”</span>
      <span class="chip">${f.clockWound ? "⚙️ wound ✓" : "⚙️ not wound"}</span>
      <span class="chip">${f.clockSet ? "🔭 moon lens ✓" : "compartment shut"}</span>
    </div>
    <div class="clock-face">${face}<div style="font-size:16px;color:#9fb2d8">${shown.hour}:${String(shown.minute).padStart(2, "0")}</div></div>
    ${!f.clockWound
      ? `<button class="act" data-act="windClock" ${game.inventory.includes("crank") ? "" : "disabled"}>Wind with the crank handle</button>`
      : f.clockSet
        ? `<p class="clue">At ${esc(r.clockRoman)} the compartment sprang open: the moon lens is yours. The telescope is waiting.</p>`
        : `<div>
            <button class="ghost" data-clock="h-1">Hour −</button>
            <button class="ghost" data-clock="h+1">Hour +</button>
            <button class="ghost" data-clock="m+15">Minute +15</button>
          </div>
          <button class="act" data-act="setClock">Set the hands — and listen</button>`}`);
}

export function telescopePanel(game) {
  const f = game.flags, r = game.roll;
  if (!game.inventory.includes("lens"))
    return panelShell("🔭 Telescope", `
      <p>Beautiful brass, aimed at the constellation — but lensless. Through the
      empty tube: only rain on glass.</p>
      <div class="chips"><span class="chip">🔭 moon lens: not found yet</span></div>
      <p class="clue">A lens is hidden somewhere in this room. The clock knows things.</p>`);
  return panelShell("🔭 Telescope — the constellation", `
    <p>${f.lensFitted ? "Through the moon lens, the constellation resolves into bright clusters."
      : "The moon lens clicks home. The sky sharpens."}</p>
    <div class="chips">${r.clusters.map((n, i) =>
      `<span class="chip">✦ cluster ${i + 1}: ${n} stars</span>`).join("")}</div>
    <p class="clue">Counted left to right: <b>${r.clusters.join(" · ")}</b> — a code, surely.
    Something in this room takes numbers.</p>
    ${f.lensFitted ? "" : `<button class="act" data-act="telescope">Count the clusters</button>`}`);
}

export function safePanel(game) {
  const f = game.flags, r = game.roll;
  if (f.safeOpen)
    return panelShell("🔐 Safe — Lock 2 open", `
      <p>Silver and old paper. What slept here is in your pockets now.</p>
      <div class="chips"><span class="chip gold">🔑 silver key ✓</span>
      <span class="chip gold">🎼 melody card: ${r.melody.join(" ")}</span></div>
      <p>The piano is listening for that tune.</p>`);
  const entry = game.keypadEntry.padEnd(r.clusters.length, "•");
  return panelShell("🔐 Safe keypad — 🔒 Lock 2", `
    <p>A ${r.clusters.length}-digit keypad and a brass dial wheel. ${f.lensFitted
      ? "The telescope counted the answer in stars."
      : "Guessing is a poor escape plan — the clue is somewhere in plain sight."}</p>
    ${f.lensFitted ? `<div class="chips">${r.clusters.map((n) =>
      `<span class="chip">✦ ${n}</span>`).join("")}<span class="chip gold">clusters, left to right</span></div>` : ""}
    <div class="keypad-display">${entry}</div>
    <div class="keypad-grid">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-key="${n}">${n}</button>`).join("")}
      <button data-key="C" title="Clear">C</button>
      <button data-key="0">0</button>
      <button data-key="⌫" title="Backspace">⌫</button>
    </div>
    <button class="act" data-act="keypad">Try the code</button>`);
}

export function pianoPanel(game) {
  const f = game.flags, r = game.roll;
  const hasCard = game.inventory.includes("melodyCard");
  const progress = "♪".repeat(game.pianoProgress) + "·".repeat(r.melody.length - game.pianoProgress);
  return panelShell("🎹 Piano — the keeper's lullaby", `
    <p>${f.pianoDone
      ? "The compartment in the piano stands open; the cabinet dials clicked loose at the last note."
      : hasCard
        ? "The melody card from the safe, propped on the stand. Play it true and something in the piano will answer."
        : "Sheet music, but the notes are smudged by rain. A tune must be written down somewhere safer."}</p>
    ${hasCard ? `<div class="chips"><span class="chip gold">🎼 melody card: ${r.melody.join(" ")}</span>
      <span class="chip">${f.pianoDone ? "compartment open ✓" : "compartment shut"}</span></div>
      <p class="melody-progress">${progress}</p>` : ""}
    <div class="piano-row">
      ${PIANO_NOTES.map((n) => `<button class="piano-key" data-note="${n}">${n}</button>`).join("")}
    </div>
    <p style="font-size:14px;color:#9fb2d8">Keys A S D F G H play too. A wrong note restarts the tune.</p>`);
}

export function cabinetPanel(game) {
  const f = game.flags, r = game.roll;
  const spineChips = r.bookOrder.map((i) =>
    `<span class="chip" style="border-color:${DIAL_GLYPHS[i].color};color:${DIAL_GLYPHS[i].color}">${DIAL_GLYPHS[i].glyph} ${DIAL_GLYPHS[i].name}</span>`).join("");
  return panelShell("🗄️ Cabinet dials — 🔒 Lock 3", `
    <p>${f.cabinetOpen
      ? "Velvet-lined and empty now. The star medallion is yours."
      : f.pianoDone
        ? "The lullaby loosened the dials. Three gilt book spines under the owl name their order, left to right."
        : "Three dials, stiff as frost. Something must loosen them first — music, perhaps."}</p>
    <div class="chips"><span class="chip gold">📚 gilt spines:</span>${spineChips}</div>
    <div class="dial-row">
      ${game.dials.map((d, i) => {
        const shown = f.cabinetOpen ? r.bookOrder[i] : d;
        return `<div class="dial">
          <div class="glyph" style="color:${DIAL_GLYPHS[shown].color}">${DIAL_GLYPHS[shown].glyph}</div>
          <div class="gname">${DIAL_GLYPHS[shown].name}</div>
          <button data-dial="${i}" ${f.cabinetOpen || !f.pianoDone ? "disabled" : ""} aria-label="Turn dial ${i + 1}">⟳</button>
        </div>`;
      }).join("")}
    </div>
    ${f.cabinetOpen ? `<p class="clue">✴️ Star medallion claimed. The door's socket is star-shaped.</p>`
      : `<button class="act" data-act="dials" ${f.pianoDone ? "" : "disabled"}>Try the dials</button>`}`);
}

export function booksPanel(game) {
  const r = game.roll;
  return panelShell("📚 Bookshelf — three gilt spines", `
    <p>Under the owl's supervision, three books stand proud of the shelf,
    their gilt glyphs catching the moonlight. Left to right:</p>
    <div class="chips">${r.bookOrder.map((i) =>
      `<span class="chip" style="border-color:${DIAL_GLYPHS[i].color};color:${DIAL_GLYPHS[i].color}">${DIAL_GLYPHS[i].glyph} ${DIAL_GLYPHS[i].name}</span>`).join("")}</div>
    <p class="clue">An order, surely. Something in this room turns in glyphs.</p>
    <button class="act" data-act="books">Note it in the journal</button>`);
}

export function doorPanel(game) {
  const f = game.flags;
  const row = (ok, text) => `<li>${ok ? "✅" : "⬜"} ${text}</li>`;
  return panelShell("🚪 The chained door", `
    <p>Oak, iron bands, a silver chain — and above the padlock, a star-shaped
    socket worn smooth by a medallion seated a thousand times.</p>
    <ul class="checklist">
      ${row(f.medallionSocketed, "✴️ Star medallion socketed")}
      ${row(game.inventory.includes("silverKey"), "🔑 Silver key in hand")}
      ${row(f.escaped, "⛓️ Chain off, door open, dawn")}
    </ul>
    ${f.escaped ? `<p class="clue">🌅 Out. The wet garden, the rising moon, and the cat watching from the rug as if you planned it.</p>`
      : !f.medallionSocketed
        ? `<button class="act" data-act="socket" ${game.inventory.includes("medallion") ? "" : "disabled"}>Socket the star medallion</button>`
        : `<button class="act" data-act="doorKey">Turn the silver key</button>`}`);
}

export function journalPanel(game) {
  const entries = game.journal.length
    ? game.journal.map((j) => `<div class="journal-entry"><b>${esc(j.title)}</b><p>${esc(j.body)}</p></div>`).join("")
    : `<p>No clues yet. The room is full of them — click what catches the moonlight.</p>`;
  return panelShell(`✦ Clue journal — ${game.roll.night.name}, seed #${game.seed}`, `
    ${entries}
    <div class="chips"><span class="chip">🦋 moon moths ${game.moths.size}/5</span>
    <span class="chip">★ score ${game.score}</span>
    <span class="chip">mistakes ${game.mistakes}</span>
    <span class="chip">hints ${game.hintsUsed}</span></div>`);
}

export function examinePanel(title, body) {
  return panelShell(title, `<p>${body}</p>`);
}

export function winPanel(game, best) {
  const { total, grade, timeLeft } = gradeFor(game);
  const mm = String(Math.floor(game.elapsed / 60)), ss = String(Math.floor(game.elapsed % 60)).padStart(2, "0");
  const ach = achievementsFor(game);
  const next = game.nightId < 4
    ? `<p class="clue">🔓 ${["", "Night II", "Night III", "Night IV — Eclipse"][game.nightId]} unlocked: ${["", "four clusters, five notes, eight minutes", "rain on the panes, five clusters, six notes, six minutes", "seven notes under a copper moon, five minutes"][game.nightId]}.</p>`
    : `<p class="clue">🌑 Eclipse escaped. The keeper could not have done it cleaner.</p>`;
  return panelShell("🌅 You escaped the conservatory!", `
    <div class="grade">${grade}</div>
    <div class="stats-grid">
      <div>Escape time<b>${mm}:${ss}</b></div>
      <div>Moon to spare<b>${Math.floor(timeLeft / 60)}:${String(Math.floor(timeLeft % 60)).padStart(2, "0")}</b></div>
      <div>Final score<b>★ ${total}</b></div>
      <div>Best (${game.roll.night.name})<b>${best ? `${Math.floor(best / 60)}:${String(Math.floor(best % 60)).padStart(2, "0")}` : "—"}</b></div>
      <div>Moon moths<b>🦋 ${game.moths.size}/5</b></div>
      <div>Mistakes · hints<b>${game.mistakes} · ${game.hintsUsed}</b></div>
    </div>
    ${ach.length ? `<ul class="achievements">${ach.map((a) => `<li>${a}</li>`).join("")}</ul>` : ""}
    ${next}
    <button class="act" data-act="again">Another night (new seed)</button>`);
}

export function losePanel(game) {
  return panelShell("🌙 Moonset", `
    <p>The moon slips behind the hill, the glasshouse sighs, and somewhere
    the keeper turns a key. The room re-rolls itself for tomorrow night.</p>
    <div class="chips"><span class="chip">chain step ${Math.min(game.step + 1, 8)}/8</span>
    <span class="chip">🦋 moths ${game.moths.size}/5</span>
    <span class="chip">★ ${game.score}</span></div>
    <button class="act" data-act="again">Try the next night</button>`);
}

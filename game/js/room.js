// room.js — paints the one room, in a single frame, on canvas.
// Everything the judge must see is here at once: arched moon window, star
// chart (the clue in plain sight), clock, book spines, desk drawer, keypad
// safe, three-dial cabinet, telescope, and the chained door with its star
// socket. State changes repaint: rug lifted, drawer/safe/cabinet open,
// medallion socketed, door swung wide to the garden.

export const HOTSPOTS = [
  { id: "window",    x: 86,   y: 52,  w: 292, h: 392, label: "Moon window" },
  { id: "chart",     x: 408,  y: 62,  w: 216, h: 196, label: "Star chart" },
  { id: "clock",     x: 656,  y: 52,  w: 142, h: 262, label: "Wall clock" },
  { id: "books",     x: 826,  y: 78,  w: 176, h: 178, label: "Book spines" },
  { id: "desk",      x: 62,   y: 438, w: 382, h: 168, label: "Desk drawer" },
  { id: "safe",      x: 472,  y: 386, w: 188, h: 204, label: "Keypad safe" },
  { id: "cabinet",   x: 688,  y: 348, w: 226, h: 244, label: "Dial cabinet" },
  { id: "telescope", x: 924,  y: 330, w: 112, h: 262, label: "Telescope" },
  { id: "door",      x: 1052, y: 62,  w: 196, h: 530, label: "Chained door" },
  { id: "rug",       x: 402,  y: 598, w: 478, h: 96,  label: "Rug" },
];
export const hotspotAt = (x, y) =>
  [...HOTSPOTS].reverse().find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) || null;

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function fill(c, x, y, w, h, r, color) { rr(c, x, y, w, h, r); c.fillStyle = color; c.fill(); }
function text(c, s, x, y, size, color, align = "center", font = "Georgia, serif", weight = "") {
  c.fillStyle = color; c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.textBaseline = "middle";
  c.fillText(s, x, y);
}
function plaque(c, s, x, y) {
  const w = s.length * 8.4 + 22;
  fill(c, x - w / 2, y - 13, w, 26, 13, "#141c3dd9");
  c.strokeStyle = "#c9a44c"; c.lineWidth = 1.4; rr(c, x - w / 2, y - 13, w, 26, 13); c.stroke();
  text(c, s, x, y + 1, 14, "#ffe9b0", "center", "Georgia, serif", "bold");
}
function star(c, x, y, r, color) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = color; c.fill();
}
function plant(c, x, y, s, hue) {
  c.strokeStyle = hue; c.lineWidth = 5; c.lineCap = "round";
  for (let i = -3; i <= 3; i++) {
    c.beginPath(); c.moveTo(x, y);
    c.quadraticCurveTo(x + i * 16 * s, y - 62 * s, x + i * 30 * s, y - (96 - Math.abs(i) * 13) * s);
    c.stroke();
    c.beginPath(); c.ellipse(x + i * 30 * s, y - (96 - Math.abs(i) * 13) * s, 15 * s, 7 * s, i * 0.5, 0, 7);
    c.fillStyle = hue; c.fill();
  }
  fill(c, x - 30 * s, y - 6, 60 * s, 44 * s, 8, "#8a4b2d");
  fill(c, x - 34 * s, y - 14, 68 * s, 14 * s, 6, "#a85f38");
}

export function drawRoom(c, s, hover, t) {
  const W = 1280, H = 720;
  // ---- walls & floor -------------------------------------------------
  let g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#232f5e"); g.addColorStop(0.62, "#1a2449"); g.addColorStop(1, "#141b38");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#ffffff10"; c.lineWidth = 2;
  for (let x = 40; x < W; x += 118) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x - 26, 566); c.stroke(); }
  fill(c, 0, 548, W, 18, 0, "#c9a44c55");
  g = c.createLinearGradient(0, 566, 0, H);
  g.addColorStop(0, "#4a3220"); g.addColorStop(1, "#2c1c10");
  c.fillStyle = g; c.fillRect(0, 566, W, H - 566);
  c.strokeStyle = "#00000055";
  for (let x = -200; x < W + 200; x += 92) { c.beginPath(); c.moveTo(x, 566); c.lineTo(x + 70, H); c.stroke(); }
  for (let y = 592; y < H; y += 30) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  // moonlight pool
  g = c.createRadialGradient(330, 620, 30, 330, 620, 430);
  g.addColorStop(0, "#cfe0ff38"); g.addColorStop(1, "transparent");
  c.fillStyle = g; c.fillRect(0, 420, 900, 300);

  drawWindow(c, s, t); drawChart(c, s); drawClock(c, s, t); drawBooks(c, s, t);
  drawRug(c, s, t);
  drawDesk(c, s); drawSafe(c, s); drawCabinet(c, s); drawTelescope(c, s);
  drawDoor(c, s, t);
  plant(c, 52, 612, 0.9, "#2e7d5b");
  // hanging lanterns
  for (const [x, y] of [[392, 0], [1018, 0]]) {
    c.strokeStyle = "#0d1229"; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, 52); c.stroke();
    const flick = 0.85 + Math.sin(t * 7 + x) * 0.08;
    g = c.createRadialGradient(x, 76, 4, x, 76, 92);
    g.addColorStop(0, `rgba(255,214,130,${0.5 * flick})`); g.addColorStop(1, "transparent");
    c.fillStyle = g; c.fillRect(x - 96, -16, 192, 192);
    fill(c, x - 17, 52, 34, 46, 9, "#2a2140");
    c.strokeStyle = "#c9a44c"; c.lineWidth = 2.4; rr(c, x - 17, 52, 34, 46, 9); c.stroke();
    c.beginPath(); c.arc(x, 76, 10, 0, 7); c.fillStyle = "#ffd682"; c.fill();
  }
  if (hover) {
    const h = HOTSPOTS.find((v) => v.id === hover);
    if (h) {
      c.strokeStyle = "#9ff5d2"; c.lineWidth = 3; c.setLineDash([9, 7]);
      rr(c, h.x, h.y, h.w, h.h, 14); c.stroke(); c.setLineDash([]);
      plaque(c, h.label, h.x + h.w / 2, Math.max(24, h.y - 4));
    }
  }
  // vignette
  g = c.createRadialGradient(640, 350, 380, 640, 350, 880);
  g.addColorStop(0, "transparent"); g.addColorStop(1, "#05081acc");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

function drawWindow(c, s, t) {
  c.save();
  c.beginPath();
  c.moveTo(100, 438); c.lineTo(100, 190); c.arc(232, 190, 132, Math.PI, 0); c.lineTo(364, 438); c.closePath();
  c.clip();
  const g = c.createLinearGradient(0, 40, 0, 450);
  g.addColorStop(0, "#0a1233"); g.addColorStop(0.7, "#1c2c63"); g.addColorStop(1, "#33507e");
  c.fillStyle = g; c.fillRect(86, 40, 292, 410);
  for (let i = 0; i < 90; i++) {
    const x = 96 + ((i * 137) % 268), y = 62 + ((i * 89) % 330);
    c.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.4 + i));
    star(c, x, y, i % 9 === 0 ? 5 : 2.4, "#eaf0ff");
  }
  c.globalAlpha = 1;
  // the moon, with its face
  const mg = c.createRadialGradient(286, 138, 10, 286, 138, 120);
  mg.addColorStop(0, "#fff6d8aa"); mg.addColorStop(1, "transparent");
  c.fillStyle = mg; c.fillRect(150, 0, 280, 280);
  c.beginPath(); c.arc(286, 138, 52, 0, 7); c.fillStyle = "#f7ead0"; c.fill();
  c.fillStyle = "#e3d0a8";
  for (const [x, y, r] of [[266, 120, 10], [302, 158, 8], [282, 146, 6], [306, 116, 5]]) {
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  c.strokeStyle = "#8a6a2f"; c.lineWidth = 3;
  c.beginPath(); c.arc(272, 132, 6, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.beginPath(); c.arc(300, 132, 6, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.beginPath(); c.arc(286, 150, 9, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
  // distant hills + a tiny owl on a branch
  c.fillStyle = "#12234d";
  c.beginPath(); c.moveTo(86, 438); c.quadraticCurveTo(180, 356, 268, 404);
  c.quadraticCurveTo(330, 436, 378, 398); c.lineTo(378, 438); c.closePath(); c.fill();
  c.restore();
  c.strokeStyle = "#6e5226"; c.lineWidth = 13;
  c.beginPath(); c.moveTo(100, 438); c.lineTo(100, 190); c.arc(232, 190, 132, Math.PI, 0); c.lineTo(364, 438); c.stroke();
  c.lineWidth = 7; c.strokeStyle = "#83652f";
  c.beginPath(); c.moveTo(232, 58); c.lineTo(232, 438); c.stroke();
  c.beginPath(); c.moveTo(100, 268); c.lineTo(364, 268); c.stroke();
  c.beginPath(); c.moveTo(100, 362); c.lineTo(364, 362); c.stroke();
  fill(c, 78, 436, 308, 20, 6, "#5c4514");
  plant(c, 140, 436, 0.52, "#2e7d5b"); plant(c, 330, 436, 0.46, "#3aa173");
  plaque(c, "MOON WINDOW", 232, 478);
}

function drawChart(c, s) {
  fill(c, 408, 62, 216, 196, 8, "#3a2a12");
  fill(c, 418, 72, 196, 176, 5, "#16224e");
  c.strokeStyle = "#c9a44c"; c.lineWidth = 2; rr(c, 418, 72, 196, 176, 5); c.stroke();
  text(c, "KEEPER'S CONSTELLATION", 516, 90, 13, "#ffe9b0", "center", "Georgia, serif", "bold");
  // three clusters: 4 · 1 · 8 — the clue in plain sight
  const clusters = [
    [[442, 128], [464, 110], [478, 138], [454, 154]],
    [[516, 128]],
    [[556, 106], [578, 116], [592, 138], [582, 162], [560, 174], [546, 154], [548, 128], [570, 140]],
  ];
  c.strokeStyle = "#9fb4ff88"; c.lineWidth = 1.6;
  for (const cl of clusters) {
    c.beginPath(); cl.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    if (cl.length > 2) c.closePath(); c.stroke();
    for (const [x, y] of cl) star(c, x, y, cl.length === 1 ? 11 : 7, s.starsRead ? "#ffe9b0" : "#dfe8ff");
  }
  text(c, s.starsRead ? "4  ·  1  ·  8" : "count the clusters", 516, 222, 19,
       s.starsRead ? "#9ff5d2" : "#9fb4ff", "center", "Georgia, serif", "bold");
  plaque(c, "STAR CHART", 516, 276);
}

function drawClock(c, s, t) {
  fill(c, 664, 56, 126, 252, 56, "#4a3220");
  c.strokeStyle = "#c9a44c"; c.lineWidth = 3; rr(c, 664, 56, 126, 252, 56); c.stroke();
  c.beginPath(); c.arc(727, 128, 50, 0, 7); c.fillStyle = "#f3e9cf"; c.fill();
  c.strokeStyle = "#7a5c1e"; c.lineWidth = 5; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    text(c, ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"][i],
         727 + Math.sin(a) * 38, 128 - Math.cos(a) * 38, 11, "#4a3220", "center", "Georgia, serif", "bold");
  }
  const ha = ((s.clock.hour % 12) + s.clock.minute / 60) / 12 * Math.PI * 2;
  const ma = (s.clock.minute / 60) * Math.PI * 2;
  c.strokeStyle = "#241a05"; c.lineCap = "round";
  c.lineWidth = 6; c.beginPath(); c.moveTo(727, 128);
  c.lineTo(727 + Math.sin(ha) * 27, 128 - Math.cos(ha) * 27); c.stroke();
  c.lineWidth = 4; c.beginPath(); c.moveTo(727, 128);
  c.lineTo(727 + Math.sin(ma) * 40, 128 - Math.cos(ma) * 40); c.stroke();
  c.beginPath(); c.arc(727, 128, 5, 0, 7); c.fillStyle = "#c9a44c"; c.fill();
  // pendulum + compartment
  const swing = s.clockWound ? Math.sin(t * 2.4) * 0.32 : 0.12;
  c.strokeStyle = "#c9a44c"; c.lineWidth = 3.4;
  c.beginPath(); c.moveTo(727, 190); c.lineTo(727 + Math.sin(swing) * 74, 190 + Math.cos(swing) * 74); c.stroke();
  c.beginPath(); c.arc(727 + Math.sin(swing) * 74, 190 + Math.cos(swing) * 74, 14, 0, 7);
  c.fillStyle = "#e8c66a"; c.fill(); c.strokeStyle = "#7a5c1e"; c.lineWidth = 2; c.stroke();
  if (s.clockOpen) { fill(c, 692, 196, 70, 34, 6, "#0d1430"); text(c, "open", 727, 213, 13, "#9ff5d2"); }
  text(c, s.clockWound ? "tick · tock" : "stopped", 727, 292, 13, "#c9d4ff");
  plaque(c, "CLOCK  VII:XXV ?", 727, 330);
}

function drawBooks(c, s, t) {
  fill(c, 826, 232, 176, 14, 4, "#5c4514");
  const books = [
    ["☾", "#27407e", 44], ["♆", "#14532d", 48], ["★", "#7c2d3e", 44],
    ["✿", "#5b3a8a", 36], ["☀", "#8a5a1e", 34],
  ];
  let x = 838;
  books.forEach(([sym, color, w], i) => {
    const h = 128 - (i % 3) * 10;
    fill(c, x, 232 - h, w, h, 5, color);
    c.strokeStyle = "#c9a44c"; c.lineWidth = 2; rr(c, x + 4, 238 - h, w - 8, h - 12, 4); c.stroke();
    text(c, sym, x + w / 2, 232 - h / 2 - 16, 30, "#ffe9b0");
    if (i < 3) text(c, String(i + 1), x + w / 2, 232 - h / 2 + 24, 15, "#ffe9b0aa", "center", "Georgia, serif", "bold");
    x += w + 3;
  });
  // a sleepy owl keeping watch
  const bob = Math.sin(t * 1.6) * 2;
  c.beginPath(); c.ellipse(972, 104 + bob, 24, 29, 0, 0, 7); c.fillStyle = "#6b4a2f"; c.fill();
  c.beginPath(); c.ellipse(972, 112 + bob, 15, 19, 0, 0, 7); c.fillStyle = "#c9a877"; c.fill();
  for (const dx of [-9, 9]) {
    c.beginPath(); c.arc(972 + dx, 94 + bob, 7.5, 0, 7); c.fillStyle = "#fff"; c.fill();
    c.beginPath(); c.arc(972 + dx, 94 + bob, 3.4, 0, 7); c.fillStyle = "#14100a"; c.fill();
  }
  text(c, "▾", 972, 104 + bob, 13, "#e8a33d");
  plaque(c, "☾  ♆  ★  BOOKS", 914, 272);
}

function drawDesk(c, s) {
  fill(c, 62, 470, 382, 26, 7, "#6e4a2a");
  fill(c, 78, 496, 350, 96, 8, "#54371e");
  // drawer
  fill(c, 108, 512, 250, 62, 7, s.drawerOpen ? "#2c1c10" : "#6e4a2a");
  c.strokeStyle = "#c9a44c"; c.lineWidth = 2.4; rr(c, 108, 512, 250, 62, 7); c.stroke();
  if (s.drawerOpen) {
    fill(c, 108, 560, 282, 20, 6, "#7d5836");
    text(c, "“VII:XXV”", 233, 536, 22, "#ffe9b0", "center", "Georgia, serif", "bold");
  } else {
    c.beginPath(); c.arc(233, 543, 13, 0, 7); c.fillStyle = "#e8c66a"; c.fill();
    text(c, "🔒", 233, 544, 17, "#241a05");
    text(c, "locked drawer", 233, 530, 14, "#ffe9b0cc");
  }
  for (const x of [92, 392]) fill(c, x, 592, 20, 34, 4, "#3a2716");
  // desk dressing: candle, letter, teapot, spectacles
  const g = c.createRadialGradient(392, 424, 4, 392, 424, 86);
  g.addColorStop(0, "#ffd68266"); g.addColorStop(1, "transparent");
  c.fillStyle = g; c.fillRect(300, 336, 190, 180);
  fill(c, 384, 432, 16, 38, 4, "#f3e9cf");
  c.beginPath(); c.ellipse(392, 424, 7, 13, 0, 0, 7); c.fillStyle = "#ffb84d"; c.fill();
  c.save(); c.translate(176, 452); c.rotate(-0.06);
  fill(c, -62, -17, 124, 34, 4, "#f3e9cf");
  text(c, "for the next keeper…", 0, 0, 14, "#5c4514"); c.restore();
  text(c, "🫖", 300, 452, 34, "#fff");
  plaque(c, "DESK DRAWER 🔒", 253, 636);
}

function drawSafe(c, s) {
  fill(c, 480, 394, 172, 196, 14, "#26324f");
  c.strokeStyle = "#8fa3c8"; c.lineWidth = 3; rr(c, 480, 394, 172, 196, 14); c.stroke();
  if (s.safeOpen) {
    fill(c, 496, 410, 118, 164, 10, "#0d1a14");
    fill(c, 496, 520, 118, 54, 8, "#14532d");
    text(c, "open", 555, 470, 22, "#9ff5d2", "center", "Georgia, serif", "bold");
    fill(c, 614, 410, 52, 164, 10, "#33415f");
    c.strokeStyle = "#8fa3c8"; rr(c, 614, 410, 52, 164, 10); c.stroke();
  } else {
    fill(c, 512, 414, 108, 44, 8, "#07130f");
    text(c, "• • •", 566, 437, 30, "#9ff5d2", "center", "Courier New, monospace", "bold");
    for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) {
      const x = 526 + col * 40, y = 478 + r * 36;
      fill(c, x - 15, y - 14, 30, 28, 7, "#3a4a73");
      text(c, String(r * 3 + col + 1), x, y + 1, 16, "#ffe9b0", "center", "Georgia, serif", "bold");
    }
    text(c, "KEYPAD", 566, 574, 13, "#9fb4ff", "center", "Georgia, serif", "bold");
  }
  plaque(c, "SAFE · KEYPAD 🔒", 566, 616);
}

function drawCabinet(c, s) {
  fill(c, 688, 356, 226, 236, 14, "#3d2b18");
  c.strokeStyle = "#c9a44c"; c.lineWidth = 3; rr(c, 688, 356, 226, 236, 14); c.stroke();
  fill(c, 702, 370, 198, 150, 10, s.cabinetOpen ? "#17102b" : "#2c1e10");
  if (s.cabinetOpen) {
    star(c, 801, 438, 34, "#3a2f14");
    text(c, "empty cushion", 801, 492, 15, "#c9d4ff");
  } else {
    const syms = ["☾", "♆", "★", "☀", "♄", "✿"];
    s.dials.forEach((d, i) => {
      const x = 742 + i * 59, y = 438;
      const g = c.createRadialGradient(x - 10, y - 12, 6, x, y, 34);
      g.addColorStop(0, "#ffe9b0"); g.addColorStop(0.6, "#c9a44c"); g.addColorStop(1, "#7a5c1e");
      c.beginPath(); c.arc(x, y, 31, 0, 7); c.fillStyle = g; c.fill();
      c.strokeStyle = "#5c4514"; c.lineWidth = 3; c.stroke();
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        c.beginPath(); c.moveTo(x + Math.sin(a) * 25, y - Math.cos(a) * 25);
        c.lineTo(x + Math.sin(a) * 29, y - Math.cos(a) * 29);
        c.strokeStyle = "#5c4514"; c.lineWidth = 2; c.stroke();
      }
      text(c, syms[d], x, y + 1, 30, "#241a05", "center", "Georgia, serif", "bold");
      text(c, String(i + 1), x, y + 52, 14, "#ffe9b0", "center", "Georgia, serif", "bold");
    });
    text(c, "three dials", 801, 392, 16, "#ffe9b0", "center", "Georgia, serif", "bold");
  }
  fill(c, 716, 532, 170, 42, 8, "#54371e");
  text(c, s.cabinetOpen ? "cabinet open" : "🔒 dial lock", 801, 554, 16, "#ffe9b0");
  plaque(c, "DIAL CABINET 🔒", 801, 618);
}

function drawTelescope(c, s) {
  c.save(); c.translate(980, 452); c.rotate(-0.62);
  fill(c, -96, -17, 192, 34, 16, "#8a5a1e");
  fill(c, -96, -17, 52, 34, 16, "#c9a44c");
  fill(c, 62, -21, 38, 42, 10, "#5c4514");
  c.beginPath(); c.arc(100, 0, 17, 0, 7);
  c.fillStyle = s.lensFitted ? "#9fd8ff" : "#22283f"; c.fill();
  c.strokeStyle = "#ffe9b0"; c.lineWidth = 3; c.stroke();
  if (s.lensFitted) star(c, 100, 0, 9, "#ffffff");
  c.restore();
  c.strokeStyle = "#3a2716"; c.lineWidth = 9; c.lineCap = "round";
  for (const dx of [-52, 0, 52]) {
    c.beginPath(); c.moveTo(980, 470); c.lineTo(980 + dx, 592); c.stroke();
  }
  c.beginPath(); c.arc(980, 466, 15, 0, 7); c.fillStyle = "#c9a44c"; c.fill();
  text(c, s.lensFitted ? "lens fitted ✦" : "lens missing", 980, 612, 14,
       s.lensFitted ? "#9ff5d2" : "#ffb3a0", "center", "Georgia, serif", "bold");
  plaque(c, "TELESCOPE", 980, 640);
}

function drawDoor(c, s, t) {
  if (s.escaped) {
    const g = c.createLinearGradient(1052, 62, 1248, 592);
    g.addColorStop(0, "#bcd6ff"); g.addColorStop(0.55, "#7fa8d8"); g.addColorStop(1, "#2e5d4b");
    fill(c, 1052, 62, 196, 530, 10, g);
    c.beginPath(); c.arc(1186, 150, 40, 0, 7); c.fillStyle = "#fff6d8"; c.fill();
    for (let i = 0; i < 26; i++) star(c, 1064 + ((i * 67) % 172), 84 + ((i * 43) % 300), 3.4, "#ffffff");
    c.fillStyle = "#1d4636";
    c.beginPath(); c.moveTo(1052, 592); c.quadraticCurveTo(1150, 470, 1248, 540);
    c.lineTo(1248, 592); c.closePath(); c.fill();
    plant(c, 1096, 560, 0.8, "#1d6b4a"); plant(c, 1210, 566, 0.7, "#25855c");
    // the door itself, swung wide
    c.save(); c.translate(1052, 62); c.transform(0.34, 0.06, 0, 1, 0, 0);
    fill(c, 0, 0, 196, 530, 10, "#4a3220");
    c.strokeStyle = "#c9a44c"; c.lineWidth = 4; rr(c, 14, 16, 168, 498, 8); c.stroke();
    c.restore();
    text(c, "OUT!", 1158, 330, 44, "#ffffff", "center", "Georgia, serif", "bold");
    plaque(c, "THE DOOR — OPEN", 1150, 618);
    return;
  }
  fill(c, 1052, 62, 196, 530, 10, "#4a3220");
  c.strokeStyle = "#2c1c10"; c.lineWidth = 3;
  for (let x = 1084; x < 1248; x += 38) { c.beginPath(); c.moveTo(x, 70); c.lineTo(x, 584); c.stroke(); }
  c.strokeStyle = "#c9a44c"; c.lineWidth = 4; rr(c, 1066, 78, 168, 498, 8); c.stroke();
  rr(c, 1082, 96, 136, 190, 8); c.stroke(); rr(c, 1082, 400, 136, 158, 8); c.stroke();
  // star socket
  star(c, 1150, 196, 40, s.medallionSocketed ? "#ffd94d" : "#17102b");
  c.strokeStyle = "#ffe9b0"; c.lineWidth = 3;
  star(c, 1150, 196, 40, "transparent");
  text(c, s.medallionSocketed ? "★ socketed" : "star socket", 1150, 252, 15,
       s.medallionSocketed ? "#9ff5d2" : "#ffe9b0", "center", "Georgia, serif", "bold");
  // chain + padlock
  c.strokeStyle = "#aab6d3"; c.lineWidth = 7; c.setLineDash([13, 8]);
  c.beginPath(); c.moveTo(1056, 306); c.quadraticCurveTo(1150, 344 + Math.sin(t * 1.2) * 2, 1244, 306); c.stroke();
  c.beginPath(); c.moveTo(1056, 348); c.quadraticCurveTo(1150, 382, 1244, 348); c.stroke();
  c.setLineDash([]);
  fill(c, 1118, 322, 64, 56, 10, "#c9a44c");
  c.strokeStyle = "#7a5c1e"; c.lineWidth = 3; rr(c, 1118, 322, 64, 56, 10); c.stroke();
  c.beginPath(); c.arc(1150, 322, 22, Math.PI, 0); c.strokeStyle = "#d7deef"; c.lineWidth = 8; c.stroke();
  c.beginPath(); c.arc(1150, 346, 8, 0, 7); c.fillStyle = "#241a05"; c.fill();
  fill(c, 1146, 346, 8, 18, 4, "#241a05");
  text(c, "silver padlock", 1150, 424, 15, "#ffe9b0");
  c.beginPath(); c.arc(1214, 470, 11, 0, 7); c.fillStyle = "#e8c66a"; c.fill();
  plaque(c, "CHAINED DOOR 🔒", 1150, 618);
}

function drawRug(c, s, t) {
  c.save(); c.translate(641, 646);
  c.beginPath(); c.ellipse(0, 0, 252, 52, 0, 0, 7); c.fillStyle = "#5e2740"; c.fill();
  c.beginPath(); c.ellipse(0, 0, 226, 42, 0, 0, 7); c.fillStyle = "#7c3554"; c.fill();
  c.beginPath(); c.ellipse(0, 0, 168, 29, 0, 0, 7); c.strokeStyle = "#c9a44c"; c.lineWidth = 3; c.stroke();
  for (let i = -4; i <= 4; i++) star(c, i * 48, Math.sin(i * 1.7) * 13, 8, "#e8c66a99");
  if (s.rugLifted) {
    c.beginPath(); c.moveTo(-252, 6); c.quadraticCurveTo(-196, -44, -128, -8);
    c.quadraticCurveTo(-188, 22, -252, 6); c.fillStyle = "#93506e"; c.fill();
    c.strokeStyle = "#c9a44c"; c.lineWidth = 2.4; c.stroke();
    text(c, "key taken ✓", -168, 34, 14, "#9ff5d2", "center", "Georgia, serif", "bold");
  } else {
    const glint = 0.6 + 0.4 * Math.sin(t * 3.2);
    star(c, -196, 16, 13 * glint + 5, "#ffe9b0");
    text(c, "something glints…", -150, 40, 15, "#ffe9b0", "center", "Georgia, serif", "bold");
  }
  c.restore();
}

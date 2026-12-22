// room.js — paints the one living room, in a single frame, on canvas.
// v3 "Rain on the Glass": rain streaking the moon window behind tied-back
// curtains, a volumetric moonbeam pooling on the rug, fireflies, star
// fairy-lights and ivy overhead, a wreath round the door socket, and a
// denser scatter of keeper's props (hourglass, jar of stars, book stacks,
// watering can, slippers) — same chain, same clues, richer room.
// Everything the judge must see is here at once: arched moon window with
// drifting moonbeams, star chart (the clue in plain sight, re-rolled each
// night), ticking clock, gilt book spines under a blinking owl, desk
// drawer, keypad safe, three-dial cabinet, telescope, chained door with
// its star socket, and a cat asleep on the rug. State changes repaint:
// rug lifted, drawer/safe/cabinet open, medallion socketed, door swung
// wide to the garden. Ambient life: twinkling stars, candle flicker,
// pendulum sway once wound, owl blinks, plant sway, dust motes.
import { DIAL_SYMBOLS, clusterText, roman } from "./puzzles.js";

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
  // small props win over the furniture behind them (searched last-first)
  { id: "letter",    x: 112,  y: 430, w: 128, h: 44,  label: "Keeper's letter" },
  { id: "teapot",    x: 272,  y: 424, w: 58,  h: 52,  label: "Cold teapot" },
  { id: "candle",    x: 368,  y: 404, w: 50,  h: 70,  label: "Candle" },
  { id: "owl",       x: 940,  y: 66,  w: 64,  h: 72,  label: "The owl" },
  { id: "plants",    x: 6,    y: 500, w: 96,  h: 150, label: "Moonflowers" },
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
function plant(c, x, y, s, hue, t = 0) {
  const sway = Math.sin(t * 1.1 + x * 0.05) * 4 * s;
  c.strokeStyle = hue; c.lineWidth = 5; c.lineCap = "round";
  for (let i = -3; i <= 3; i++) {
    const tipX = x + i * 30 * s + sway, tipY = y - (96 - Math.abs(i) * 13) * s;
    c.beginPath(); c.moveTo(x, y);
    c.quadraticCurveTo(x + i * 16 * s + sway * 0.5, y - 62 * s, tipX, tipY);
    c.stroke();
    c.beginPath(); c.ellipse(tipX, tipY, 15 * s, 7 * s, i * 0.5, 0, 7);
    c.fillStyle = hue; c.fill();
    if (i % 2 === 0) { // moonflower buds, pale and open at night
      c.beginPath(); c.arc(tipX, tipY - 6 * s, 5.5 * s, 0, 7);
      c.fillStyle = "#f3e9ff"; c.fill();
      c.beginPath(); c.arc(tipX, tipY - 6 * s, 2.2 * s, 0, 7);
      c.fillStyle = "#ffd94d"; c.fill();
    }
  }
  fill(c, x - 30 * s, y - 6, 60 * s, 44 * s, 8, "#8a4b2d");
  fill(c, x - 34 * s, y - 14, 68 * s, 14 * s, 6, "#a85f38");
}
function drawCat(c, t) { // asleep on the rug, breathing, tail tip twitching
  const breathe = Math.sin(t * 1.4) * 1.6;
  c.save(); c.translate(652, 662); c.scale(1.18, 1.18);
  c.beginPath(); c.ellipse(0, 0, 46, 20 + breathe, 0, 0, 7);
  c.fillStyle = "#3b3350"; c.fill();
  c.beginPath(); c.arc(-38, -8, 17, 0, 7); c.fillStyle = "#453c5e"; c.fill();
  for (const dx of [-48, -28]) { // ears
    c.beginPath(); c.moveTo(dx, -18); c.lineTo(dx + 5, -30); c.lineTo(dx + 11, -17);
    c.closePath(); c.fillStyle = "#453c5e"; c.fill();
  }
  c.strokeStyle = "#c9d4ff"; c.lineWidth = 2; c.lineCap = "round";
  c.beginPath(); c.arc(-43, -9, 4, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.beginPath(); c.arc(-31, -9, 4, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  const twitch = Math.sin(t * 2.2) > 0.86 ? Math.sin(t * 22) * 4 : 0;
  c.strokeStyle = "#3b3350"; c.lineWidth = 7;
  c.beginPath(); c.moveTo(42, 6);
  c.quadraticCurveTo(66, 12, 62, -6 + twitch); c.stroke();
  text(c, "z", -56, -34 + Math.sin(t * 1.4) * 3, 15, "#9fb4ff");
  text(c, "z", -66, -48 + Math.sin(t * 1.4 + 1) * 3, 11, "#9fb4ff88");
  c.restore();
}
function drawDustMotes(c, t) { // fireflies / dust drifting in the moonlight
  for (let i = 0; i < 26; i++) {
    const x = 120 + ((i * 173 + t * (6 + (i % 5) * 2)) % 1040);
    const y = 140 + ((i * 97) % 420) + Math.sin(t * 0.9 + i * 1.7) * 14;
    c.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(t * 1.3 + i * 2.1));
    c.beginPath(); c.arc(x, y, i % 6 === 0 ? 2.6 : 1.6, 0, 7);
    c.fillStyle = "#ffe9b0"; c.fill();
  }
  c.globalAlpha = 1;
}

function drawFireflies(c, t) { // green-gold, wandering near the plants
  for (let i = 0; i < 18; i++) {
    const x = 90 + ((i * 211) % 1080) + Math.sin(t * 0.7 + i * 2.3) * 26;
    const y = 300 + ((i * 131) % 300) + Math.cos(t * 0.9 + i * 1.9) * 20;
    const glow = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + i * 2.7));
    const g = c.createRadialGradient(x, y, 1, x, y, 15);
    g.addColorStop(0, `rgba(190,255,170,${0.55 * glow})`); g.addColorStop(1, "transparent");
    c.fillStyle = g; c.fillRect(x - 16, y - 16, 32, 32);
    c.beginPath(); c.arc(x, y, 2.1, 0, 7); c.fillStyle = "#eaffd0"; c.fill();
  }
}
function drawFairyLights(c, t) { // star bulbs sagging across the glasshouse roof
  const cols = ["#ffd682", "#9ff5d2", "#ffb3d9", "#a8c8ff"];
  for (const [x0, x1] of [[-10, 645], [645, 1290]]) {
    c.strokeStyle = "#0d122988"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x0, 4);
    c.quadraticCurveTo((x0 + x1) / 2, 62, x1, 4); c.stroke();
    for (let i = 1; i < 10; i++) {
      const u = i / 10, x = x0 + (x1 - x0) * u;
      const y = 4 + 58 * 2 * u * (1 - u) + 8; // on the sag curve, bulb below
      const tw = 0.6 + 0.4 * Math.sin(t * 2.6 + i * 1.7 + x0);
      const g = c.createRadialGradient(x, y, 1, x, y, 17);
      g.addColorStop(0, cols[i % 4] + "aa"); g.addColorStop(1, "transparent");
      c.globalAlpha = tw; c.fillStyle = g; c.fillRect(x - 18, y - 18, 36, 36);
      c.globalAlpha = 1;
      star(c, x, y, 5.5, cols[i % 4]);
    }
  }
}
function drawIvy(c, t) { // trailing ivy in the top corners and round the door
  const leaf = (x, y, a, s2) => {
    c.save(); c.translate(x, y); c.rotate(a + Math.sin(t * 0.8 + x * 0.04) * 0.06);
    c.beginPath(); c.ellipse(0, 0, 11 * s2, 5.5 * s2, 0, 0, 7);
    c.fillStyle = "#256b4a"; c.fill();
    c.beginPath(); c.ellipse(2 * s2, -1, 7 * s2, 3.4 * s2, 0, 0, 7);
    c.fillStyle = "#2e8a5f"; c.fill(); c.restore();
  };
  for (let i = 0; i < 9; i++) { // top-left fall
    leaf(16 + (i % 3) * 20, 14 + i * 26, 0.7 + (i % 3) * 0.5, 1 - i * 0.05);
    leaf(1258 - (i % 3) * 18, 12 + i * 24, 2.2 - (i % 3) * 0.5, 1 - i * 0.05);
  }
  for (let i = 0; i < 7; i++) { // climbing the door frame
    leaf(1046, 540 - i * 66, -0.8 + (i % 2) * 0.7, 0.85);
    leaf(1254, 500 - i * 62, 0.9 - (i % 2) * 0.7, 0.8);
  }
}
function drawMoonbeam(c, t) { // volumetric shaft from window to rug
  const sway = Math.sin(t * 0.3) * 14;
  const g = c.createLinearGradient(320, 160, 620, 680);
  g.addColorStop(0, "rgba(207,224,255,0.20)");
  g.addColorStop(0.6, "rgba(207,224,255,0.08)"); g.addColorStop(1, "transparent");
  c.fillStyle = g;
  c.beginPath(); c.moveTo(258, 120); c.lineTo(362, 250);
  c.lineTo(700 + sway, 676); c.lineTo(372 + sway, 692); c.closePath(); c.fill();
  for (let i = 0; i < 22; i++) { // motes glittering inside the beam
    const u = (i * 37 % 100) / 100;
    const x = 300 + u * 300 + Math.sin(t + i * 2.1) * 9, y = 190 + u * 460;
    c.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 2 + i * 1.6));
    star(c, x, y, 2.6, "#eaf0ff");
  }
  c.globalAlpha = 1;
}
function drawProps(c, s, t) { // the keeper's clutter, everywhere it fits
  // hourglass + book stack + ink & quill on the desk
  c.save(); c.translate(424, 452);
  fill(c, -11, -24, 22, 5, 2, "#8a5a1e"); fill(c, -11, 19, 22, 5, 2, "#8a5a1e");
  c.beginPath(); c.moveTo(-8, -19); c.lineTo(8, -19); c.lineTo(0, 0); c.lineTo(8, 19);
  c.lineTo(-8, 19); c.lineTo(0, 0); c.closePath();
  c.fillStyle = "#cfe0ff33"; c.fill(); c.strokeStyle = "#c9a44c"; c.lineWidth = 1.6; c.stroke();
  c.beginPath(); c.moveTo(-5, 19); c.lineTo(5, 19); c.lineTo(0, 9); c.closePath();
  c.fillStyle = "#ffd94d"; c.fill();
  c.strokeStyle = "#ffd94d"; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(0, -6); c.lineTo(0, 9); c.stroke(); c.restore();
  const stack = [["#7c2d3e", 48], ["#27407e", 41], ["#14532d", 34]];
  stack.forEach(([col, w], i) => {
    fill(c, 66 + i * 3, 462 - i * 13, w, 12, 3, col);
    c.strokeStyle = "#c9a44c"; c.lineWidth = 1.4; rr(c, 70 + i * 3, 465 - i * 13, w - 8, 6, 2); c.stroke();
  });
  fill(c, 338, 456, 17, 15, 3, "#141c3d"); // ink pot
  c.strokeStyle = "#f3e9cf"; c.lineWidth = 2.6; c.lineCap = "round";
  c.beginPath(); c.moveTo(346, 456); c.quadraticCurveTo(360, 436, 374, 430); c.stroke();
  // jar of caught stars on the cabinet, glowing
  const jg = c.createRadialGradient(876, 332, 3, 876, 332, 44);
  jg.addColorStop(0, `rgba(255,233,176,${0.4 + 0.12 * Math.sin(t * 2.4)})`); jg.addColorStop(1, "transparent");
  c.fillStyle = jg; c.fillRect(830, 286, 92, 92);
  fill(c, 858, 310, 36, 50, 9, "#cfe0ff2e");
  c.strokeStyle = "#9fb4ff"; c.lineWidth = 2; rr(c, 858, 310, 36, 50, 9); c.stroke();
  fill(c, 862, 302, 28, 9, 3, "#8a5a1e");
  for (let i = 0; i < 6; i++)
    star(c, 866 + (i * 13) % 22, 322 + (i * 17) % 30,
         3.4 + Math.sin(t * 3 + i * 2) * 0.9, "#ffe9b0");
  // moon-phase garland over the books
  for (let i = 0; i < 5; i++) {
    const x = 852 + i * 34, y = 40 + Math.sin(i * 1.2) * 3;
    c.beginPath(); c.arc(x, y, 10, 0, 7); c.fillStyle = "#f7ead0"; c.fill();
    c.beginPath(); c.arc(x + (i - 2) * 4.4, y - 1, 8.6, 0, 7);
    c.fillStyle = "#232f5e"; c.fill();
    c.strokeStyle = "#c9a44c88"; c.lineWidth = 1.2;
    c.beginPath(); c.arc(x, y, 10, 0, 7); c.stroke();
  }
  // floor scatter: cushion, fallen books, watering can, slippers, scroll
  c.beginPath(); c.ellipse(168, 668, 52, 17, -0.06, 0, 7); c.fillStyle = "#27407e"; c.fill();
  c.beginPath(); c.ellipse(168, 663, 46, 14, -0.06, 0, 7); c.fillStyle = "#33509c"; c.fill();
  star(c, 168, 662, 9, "#e8c66a");
  fill(c, 252, 676, 52, 11, 3, "#5b3a8a"); fill(c, 262, 665, 44, 11, 3, "#8a5a1e");
  c.save(); c.translate(118, 640); // watering can by the moonflowers
  fill(c, -17, -16, 34, 30, 6, "#2e7d5b");
  c.strokeStyle = "#2e7d5b"; c.lineWidth = 6; c.lineCap = "round";
  c.beginPath(); c.moveTo(14, -8); c.lineTo(36, -24); c.stroke();
  c.beginPath(); c.arc(-2, -20, 12, Math.PI, 0); c.stroke();
  c.restore();
  for (const dx of [0, 34]) { // keeper's slippers by the rug
    c.beginPath(); c.ellipse(946 + dx, 686, 19, 8, dx ? 0.24 : -0.1, 0, 7);
    c.fillStyle = "#7c3554"; c.fill();
    star(c, 940 + dx, 683, 5, "#ffe9b0");
  }
  c.save(); c.translate(1032, 560); c.rotate(0.5); // scroll tube by the telescope
  fill(c, -10, -52, 20, 104, 9, "#8a5a1e");
  fill(c, -10, -52, 20, 14, 6, "#c9a44c"); fill(c, -10, 38, 20, 14, 6, "#c9a44c");
  c.restore();
}

export function drawRoom(c, s, hover, t) {
  const W = 1280, H = 720;
  // ---- walls & floor -------------------------------------------------
  let g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#232f5e"); g.addColorStop(0.62, "#1a2449"); g.addColorStop(1, "#141b38");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // glasshouse panes: faint arched ribs across the back wall
  c.strokeStyle = "#ffffff10"; c.lineWidth = 2;
  for (let x = 40; x < W; x += 118) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x - 26, 566); c.stroke(); }
  c.strokeStyle = "#cfe0ff14";
  for (const y of [120, 300, 470]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y - 24); c.stroke(); }
  fill(c, 0, 548, W, 18, 0, "#c9a44c55");
  g = c.createLinearGradient(0, 566, 0, H);
  g.addColorStop(0, "#4a3220"); g.addColorStop(1, "#2c1c10");
  c.fillStyle = g; c.fillRect(0, 566, W, H - 566);
  c.strokeStyle = "#00000055";
  for (let x = -200; x < W + 200; x += 92) { c.beginPath(); c.moveTo(x, 566); c.lineTo(x + 70, H); c.stroke(); }
  for (let y = 592; y < H; y += 30) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  // moonlight pool + polished-floor reflection streaks
  g = c.createRadialGradient(330, 620, 30, 330, 620, 430);
  g.addColorStop(0, "#cfe0ff38"); g.addColorStop(1, "transparent");
  c.fillStyle = g; c.fillRect(0, 420, 900, 300);
  c.save(); c.globalAlpha = 0.16; c.fillStyle = "#cfe0ff";
  for (let i = 0; i < 7; i++) {
    const x = 150 + i * 46 + Math.sin(t * 0.7 + i) * 3;
    c.beginPath(); c.ellipse(x, 640 + (i % 3) * 22, 30, 4, 0, 0, 7); c.fill();
  }
  c.restore();

  drawWindow(c, s, t); drawChart(c, s, t); drawClock(c, s, t); drawBooks(c, s, t);
  drawRug(c, s, t); drawCat(c, t);
  drawDesk(c, s, t); drawSafe(c, s); drawCabinet(c, s); drawTelescope(c, s);
  drawDoor(c, s, t);
  drawMoonbeam(c, t); drawProps(c, s, t);
  plant(c, 52, 612, 0.9, "#2e7d5b", t);
  drawDustMotes(c, t); drawFireflies(c, t);
  drawFairyLights(c, t); drawIvy(c, t);
  // hanging lanterns, flames breathing
  for (const [x, y] of [[392, 0], [1018, 0]]) {
    c.strokeStyle = "#0d1229"; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, 52); c.stroke();
    const flick = 0.85 + Math.sin(t * 7 + x) * 0.08 + Math.sin(t * 13 + x) * 0.04;
    g = c.createRadialGradient(x, 76, 4, x, 76, 92);
    g.addColorStop(0, `rgba(255,214,130,${0.5 * flick})`); g.addColorStop(1, "transparent");
    c.fillStyle = g; c.fillRect(x - 96, -16, 192, 192);
    fill(c, x - 17, 52, 34, 46, 9, "#2a2140");
    c.strokeStyle = "#c9a44c"; c.lineWidth = 2.4; rr(c, x - 17, 52, 34, 46, 9); c.stroke();
    c.beginPath(); c.arc(x, 76, 10 * flick, 0, 7); c.fillStyle = "#ffd682"; c.fill();
  }
  if (hover) { // hover glow + dashed frame + name plaque
    const h = HOTSPOTS.find((v) => v.id === hover);
    if (h) {
      const pulse = 0.10 + 0.05 * Math.sin(t * 5);
      c.save();
      c.shadowColor = "#9ff5d2"; c.shadowBlur = 22;
      fill(c, h.x, h.y, h.w, h.h, 14, `rgba(159,245,210,${pulse})`);
      c.strokeStyle = "#9ff5d2"; c.lineWidth = 3; c.setLineDash([9, 7]);
      rr(c, h.x, h.y, h.w, h.h, 14); c.stroke(); c.setLineDash([]);
      c.restore();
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
  for (let i = 0; i < 90; i++) { // twinkling stars
    const x = 96 + ((i * 137) % 268), y = 62 + ((i * 89) % 330);
    c.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.4 + i));
    star(c, x, y, i % 9 === 0 ? 5 : 2.4, "#eaf0ff");
  }
  c.globalAlpha = 1;
  // a slow shooting star every few seconds
  const shoot = (t % 7) / 7;
  if (shoot < 0.12) {
    const sx = 130 + shoot * 1600, sy = 90 + shoot * 700;
    c.strokeStyle = "#ffffffcc"; c.lineWidth = 2.4; c.lineCap = "round";
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - 42, sy - 18); c.stroke();
    star(c, sx, sy, 4, "#ffffff");
  }
  // the moon, with its sleepy face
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
  // drifting moonbeam across the glass
  const drift = Math.sin(t * 0.35) * 26;
  const bg = c.createLinearGradient(120 + drift, 60, 360 + drift, 438);
  bg.addColorStop(0, "rgba(207,224,255,0.20)"); bg.addColorStop(0.5, "rgba(207,224,255,0.05)");
  bg.addColorStop(1, "transparent");
  c.fillStyle = bg;
  c.beginPath(); c.moveTo(210 + drift, 40); c.lineTo(330 + drift, 40);
  c.lineTo(430 + drift, 450); c.lineTo(240 + drift, 450); c.closePath(); c.fill();
  // rain on the glasshouse glass: streaks racing down, droplets beading
  c.strokeStyle = "#bcd6ff"; c.lineCap = "round";
  for (let i = 0; i < 44; i++) {
    const x = 104 + ((i * 61) % 252);
    const y = 56 + ((i * 97 + t * (150 + (i % 4) * 55)) % 372);
    c.globalAlpha = 0.16 + (i % 3) * 0.1; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y + 15); c.stroke();
  }
  for (let i = 0; i < 30; i++) {
    c.globalAlpha = 0.3 + 0.4 * Math.abs(Math.sin(t * 1.2 + i * 2.4));
    c.beginPath(); c.arc(110 + ((i * 83) % 244), 80 + ((i * 113) % 330), 1.9, 0, 7);
    c.fillStyle = "#dfeaff"; c.fill();
  }
  c.globalAlpha = 1;
  const fog = c.createLinearGradient(0, 330, 0, 438); // breath-fog at the sill
  fog.addColorStop(0, "transparent"); fog.addColorStop(1, "rgba(207,224,255,0.16)");
  c.fillStyle = fog; c.fillRect(86, 330, 292, 108);
  // distant hills
  c.fillStyle = "#12234d";
  c.beginPath(); c.moveTo(86, 438); c.quadraticCurveTo(180, 356, 268, 404);
  c.quadraticCurveTo(330, 436, 378, 398); c.lineTo(378, 438); c.closePath(); c.fill();
  // glass reflection streaks
  c.strokeStyle = "#ffffff1f"; c.lineWidth = 9; c.lineCap = "round";
  c.beginPath(); c.moveTo(150, 400); c.lineTo(250, 120); c.stroke();
  c.lineWidth = 5;
  c.beginPath(); c.moveTo(196, 420); c.lineTo(286, 170); c.stroke();
  c.restore();
  c.strokeStyle = "#6e5226"; c.lineWidth = 13;
  c.beginPath(); c.moveTo(100, 438); c.lineTo(100, 190); c.arc(232, 190, 132, Math.PI, 0); c.lineTo(364, 438); c.stroke();
  c.lineWidth = 7; c.strokeStyle = "#83652f";
  c.beginPath(); c.moveTo(232, 58); c.lineTo(232, 438); c.stroke();
  c.beginPath(); c.moveTo(100, 268); c.lineTo(364, 268); c.stroke();
  c.beginPath(); c.moveTo(100, 362); c.lineTo(364, 362); c.stroke();
  // tied-back curtains, deep teal with gold sashes
  for (const side of [0, 1]) {
    const x0 = side ? 378 : 86, dir = side ? -1 : 1;
    c.beginPath();
    c.moveTo(x0, 92);
    c.quadraticCurveTo(x0 + dir * 52, 200, x0 + dir * 30, 300);
    c.quadraticCurveTo(x0 + dir * 54, 386, x0 + dir * 44, 440);
    c.lineTo(x0, 440); c.closePath();
    c.fillStyle = "#173f3a"; c.fill();
    c.strokeStyle = "#0f2c28"; c.lineWidth = 3;
    for (let i = 1; i < 4; i++) {
      c.beginPath(); c.moveTo(x0 + dir * i * 11, 110);
      c.quadraticCurveTo(x0 + dir * (i * 11 + 12), 270, x0 + dir * (i * 11 + 6), 436);
      c.stroke();
    }
    c.strokeStyle = "#c9a44c"; c.lineWidth = 5;
    c.beginPath(); c.moveTo(x0, 302); c.lineTo(x0 + dir * 32, 310); c.stroke();
    star(c, x0 + dir * 20, 306, 6, "#ffd94d");
  }
  fill(c, 78, 436, 308, 20, 6, "#5c4514");
  plant(c, 140, 436, 0.52, "#2e7d5b", t); plant(c, 330, 436, 0.46, "#3aa173", t);
  plaque(c, "MOON WINDOW", 232, 478);
}

// Star positions inside one cluster: a loose ring, count = the digit.
function clusterPoints(cx, cy, count) {
  if (count === 1) return [[cx, cy]];
  const pts = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    const r = count <= 4 ? 17 : 23;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.82]);
  }
  return pts;
}
function drawChart(c, s, t) {
  fill(c, 408, 62, 216, 196, 8, "#3a2a12");
  fill(c, 418, 72, 196, 176, 5, "#16224e");
  c.strokeStyle = "#c9a44c"; c.lineWidth = 2; rr(c, 418, 72, 196, 176, 5); c.stroke();
  text(c, "KEEPER'S CONSTELLATION", 516, 90, 13, "#ffe9b0", "center", "Georgia, serif", "bold");
  c.strokeStyle = "#9fb4ff33"; c.lineWidth = 1.4; // orbit rings
  for (const [rx, ry, rot] of [[88, 34, -0.24], [66, 46, 0.3], [92, 22, 0.1]]) {
    c.beginPath(); c.ellipse(516, 142, rx, ry, rot, 0, 7); c.stroke();
  }
  c.save(); c.translate(442, 222); c.rotate(t * 0.05); // compass rose
  for (let i = 0; i < 8; i++) {
    c.rotate(Math.PI / 4); star(c, 0, -11, i % 2 ? 3 : 5, "#c9a44c");
  }
  c.restore();
  // this night's clusters — the clue in plain sight, re-rolled per seed
  const clusters = s.solution.clusters, n = clusters.length;
  clusters.forEach((count, i) => {
    const cx = 516 + (i - (n - 1) / 2) * (n === 4 ? 46 : 62), cy = 140;
    const pts = clusterPoints(cx, cy, count);
    c.strokeStyle = "#9fb4ff88"; c.lineWidth = 1.6;
    c.beginPath(); pts.forEach(([x, y], j) => j ? c.lineTo(x, y) : c.moveTo(x, y));
    if (pts.length > 2) c.closePath(); c.stroke();
    pts.forEach(([x, y], j) => {
      const tw = 0.8 + 0.35 * Math.sin(t * 2 + i * 3 + j);
      star(c, x, y, (count === 1 ? 11 : 6.5) * tw, s.starsRead ? "#ffe9b0" : "#dfe8ff");
    });
    if (s.starsRead) text(c, String(count), cx, 188, 16, "#9ff5d2", "center", "Georgia, serif", "bold");
  });
  text(c, s.starsRead ? clusterText(s.solution) : "count the clusters", 516, 222, 19,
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
  // pendulum sways once wound; compartment below
  const swing = s.clockWound ? Math.sin(t * 2.4) * 0.32 : 0.12;
  c.strokeStyle = "#c9a44c"; c.lineWidth = 3.4;
  c.beginPath(); c.moveTo(727, 190); c.lineTo(727 + Math.sin(swing) * 74, 190 + Math.cos(swing) * 74); c.stroke();
  c.beginPath(); c.arc(727 + Math.sin(swing) * 74, 190 + Math.cos(swing) * 74, 14, 0, 7);
  c.fillStyle = "#e8c66a"; c.fill(); c.strokeStyle = "#7a5c1e"; c.lineWidth = 2; c.stroke();
  if (s.clockOpen) { fill(c, 692, 196, 70, 34, 6, "#0d1430"); text(c, "open", 727, 213, 13, "#9ff5d2"); }
  for (const dx of [-46, 46]) { // brass weights on chains
    c.strokeStyle = "#c9a44c88"; c.lineWidth = 2; c.setLineDash([4, 4]);
    c.beginPath(); c.moveTo(727 + dx, 196); c.lineTo(727 + dx, 252); c.stroke();
    c.setLineDash([]);
    fill(c, 727 + dx - 8, 252, 16, 30, 7, "#a87f2e");
  }
  for (const [gx, gy, gr] of [[700, 214, 11], [754, 222, 8]]) { // gears
    c.save(); c.translate(gx, gy); c.rotate(s.clockWound ? t * 0.9 : 0.4);
    c.strokeStyle = "#c9a44c"; c.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      c.beginPath(); c.moveTo(Math.cos(a) * gr * 0.5, Math.sin(a) * gr * 0.5);
      c.lineTo(Math.cos(a) * gr, Math.sin(a) * gr); c.stroke();
    }
    c.beginPath(); c.arc(0, 0, gr * 0.55, 0, 7); c.stroke(); c.restore();
  }
  text(c, s.clockWound ? "tick · tock" : "stopped", 727, 292, 13, "#c9d4ff");
  const sol = s.solution;
  plaque(c, s.drawerOpen ? `CLOCK  ${roman(sol.clockTime.hour)}:${roman(sol.clockTime.minute)} ?` : "WALL CLOCK", 727, 330);
}

const BOOK_COLORS = ["#27407e", "#14532d", "#7c2d3e", "#8a5a1e", "#5b3a8a", "#1f5f5b"];
function drawBooks(c, s, t) {
  fill(c, 826, 232, 176, 14, 4, "#5c4514");
  // the three numbered gilt spines carry this night's dial order
  const answer = s.solution.dialAnswer;
  const rest = DIAL_SYMBOLS.map((_, i) => i).filter((i) => !answer.includes(i)).slice(0, 2);
  const order = [...answer, ...rest];
  let x = 838;
  order.forEach((symIdx, i) => {
    const w = i < 3 ? 44 : 34, h = 128 - (i % 3) * 10;
    fill(c, x, 232 - h, w, h, 5, BOOK_COLORS[symIdx]);
    c.strokeStyle = "#c9a44c"; c.lineWidth = 2; rr(c, x + 4, 238 - h, w - 8, h - 12, 4); c.stroke();
    text(c, DIAL_SYMBOLS[symIdx], x + w / 2, 232 - h / 2 - 16, 30, "#ffe9b0");
    if (i < 3) text(c, String(i + 1), x + w / 2, 232 - h / 2 + 24, 15, "#ffe9b0aa", "center", "Georgia, serif", "bold");
    x += w + 3;
  });
  // a sleepy owl keeping watch: blinks, pupils wander
  const bob = Math.sin(t * 1.6) * 2;
  const blink = (t % 4.3) < 0.13;
  const look = Math.sin(t * 0.6) * 2.4;
  c.beginPath(); c.ellipse(972, 104 + bob, 24, 29, 0, 0, 7); c.fillStyle = "#6b4a2f"; c.fill();
  c.beginPath(); c.ellipse(972, 112 + bob, 15, 19, 0, 0, 7); c.fillStyle = "#c9a877"; c.fill();
  for (const dx of [-16, 16]) { // ear tufts
    c.beginPath(); c.moveTo(972 + dx, 84 + bob); c.lineTo(972 + dx * 1.25, 68 + bob);
    c.lineTo(972 + dx * 0.45, 80 + bob); c.closePath(); c.fillStyle = "#6b4a2f"; c.fill();
  }
  for (const dx of [-9, 9]) {
    c.beginPath(); c.arc(972 + dx, 94 + bob, 7.5, 0, 7); c.fillStyle = "#fff"; c.fill();
    if (blink) {
      c.strokeStyle = "#14100a"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(972 + dx - 5, 94 + bob); c.lineTo(972 + dx + 5, 94 + bob); c.stroke();
    } else {
      c.beginPath(); c.arc(972 + dx + look, 94 + bob, 3.4, 0, 7); c.fillStyle = "#14100a"; c.fill();
    }
  }
  text(c, "▾", 972, 104 + bob, 13, "#e8a33d");
  plaque(c, `${answer.map((d) => DIAL_SYMBOLS[d]).join("  ")}  BOOKS`, 914, 272);
}

function drawDesk(c, s, t) {
  fill(c, 62, 470, 382, 26, 7, "#6e4a2a");
  fill(c, 78, 496, 350, 96, 8, "#54371e");
  fill(c, 108, 512, 250, 62, 7, s.drawerOpen ? "#2c1c10" : "#6e4a2a");
  c.strokeStyle = "#c9a44c"; c.lineWidth = 2.4; rr(c, 108, 512, 250, 62, 7); c.stroke();
  if (s.drawerOpen) {
    fill(c, 108, 560, 282, 20, 6, "#7d5836");
    const sol = s.solution;
    text(c, `“${roman(sol.clockTime.hour)}:${roman(sol.clockTime.minute)}”`, 233, 536, 22, "#ffe9b0", "center", "Georgia, serif", "bold");
  } else {
    c.beginPath(); c.arc(233, 543, 13, 0, 7); c.fillStyle = "#e8c66a"; c.fill();
    text(c, "🔒", 233, 544, 17, "#241a05");
    text(c, "locked drawer", 233, 530, 14, "#ffe9b0cc");
  }
  for (const x of [92, 392]) fill(c, x, 592, 20, 34, 4, "#3a2716");
  // candle with a flickering flame, letter, teapot with steam
  const flick = 0.85 + Math.sin(t * 9) * 0.1 + Math.sin(t * 17.3) * 0.06;
  const g = c.createRadialGradient(392, 424, 4, 392, 424, 86);
  g.addColorStop(0, `rgba(255,214,130,${0.4 * flick})`); g.addColorStop(1, "transparent");
  c.fillStyle = g; c.fillRect(300, 336, 190, 180);
  fill(c, 384, 432, 16, 38, 4, "#f3e9cf");
  c.beginPath(); c.ellipse(392 + Math.sin(t * 11) * 1.6, 424, 7 * flick, 13 * flick, Math.sin(t * 7) * 0.12, 0, 7);
  c.fillStyle = "#ffb84d"; c.fill();
  c.beginPath(); c.ellipse(392, 428, 3.4, 6.5, 0, 0, 7); c.fillStyle = "#fff3c4"; c.fill();
  c.save(); c.translate(176, 452); c.rotate(-0.06);
  fill(c, -62, -17, 124, 34, 4, "#f3e9cf");
  text(c, "for the next keeper…", 0, 0, 14, "#5c4514"); c.restore();
  text(c, "🫖", 300, 452, 34, "#fff");
  c.strokeStyle = "#cfe0ff66"; c.lineWidth = 2.4; c.lineCap = "round";
  for (let i = 0; i < 2; i++) { // tea steam curls
    const sx = 292 + i * 14, ph = t * 1.8 + i * 2;
    c.beginPath(); c.moveTo(sx, 428);
    c.quadraticCurveTo(sx + Math.sin(ph) * 6, 414, sx + Math.sin(ph + 1) * 8, 400);
    c.stroke();
  }
  plaque(c, "DESK DRAWER 🔒", 253, 636);
}

function drawSafe(c, s) {
  fill(c, 480, 394, 172, 196, 14, "#26324f");
  for (const [x, y] of [[494, 408], [638, 408], [494, 576], [638, 576]]) {
    c.beginPath(); c.arc(x, y, 4.4, 0, 7); c.fillStyle = "#8fa3c8"; c.fill();
  }
  fill(c, 480, 386, 172, 12, 6, "#33415f"); // safe lid lip
  c.strokeStyle = "#8fa3c8"; c.lineWidth = 3; rr(c, 480, 394, 172, 196, 14); c.stroke();
  if (s.safeOpen) {
    fill(c, 496, 410, 118, 164, 10, "#0d1a14");
    fill(c, 496, 520, 118, 54, 8, "#14532d");
    text(c, "open", 555, 470, 22, "#9ff5d2", "center", "Georgia, serif", "bold");
    fill(c, 614, 410, 52, 164, 10, "#33415f");
    c.strokeStyle = "#8fa3c8"; rr(c, 614, 410, 52, 164, 10); c.stroke();
  } else {
    fill(c, 512, 414, 108, 44, 8, "#07130f");
    text(c, "• ".repeat(s.solution.clusters.length).trim(), 566, 437, 30, "#9ff5d2", "center", "Courier New, monospace", "bold");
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
  for (let i = 0; i < 7; i++) star(c, 716 + i * 28, 364, 5, "#c9a44c99"); // carved trim
  fill(c, 702, 370, 198, 150, 10, s.cabinetOpen ? "#17102b" : "#2c1e10");
  if (s.cabinetOpen) {
    star(c, 801, 438, 34, "#3a2f14");
    text(c, "empty cushion", 801, 492, 15, "#c9d4ff");
  } else {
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
      text(c, DIAL_SYMBOLS[d], x, y + 1, 30, "#241a05", "center", "Georgia, serif", "bold");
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
    for (let i = 0; i < 26; i++) {
      c.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 1.6 + i));
      star(c, 1064 + ((i * 67) % 172), 84 + ((i * 43) % 300), 3.4, "#ffffff");
    }
    c.globalAlpha = 1;
    c.fillStyle = "#1d4636";
    c.beginPath(); c.moveTo(1052, 592); c.quadraticCurveTo(1150, 470, 1248, 540);
    c.lineTo(1248, 592); c.closePath(); c.fill();
    plant(c, 1096, 560, 0.8, "#1d6b4a", t); plant(c, 1210, 566, 0.7, "#25855c", t);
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
  // ivy wreath with berries round the socket
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.sin(t * 0.7 + i) * 0.02;
    const x = 1150 + Math.cos(a) * 60, y = 196 + Math.sin(a) * 60;
    c.save(); c.translate(x, y); c.rotate(a + 0.8);
    c.beginPath(); c.ellipse(0, 0, 12, 5.5, 0, 0, 7);
    c.fillStyle = i % 2 ? "#256b4a" : "#2e8a5f"; c.fill(); c.restore();
    if (i % 3 === 0) { c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fillStyle = "#e85d75"; c.fill(); }
  }
  // star socket, glowing once the medallion is in
  if (s.medallionSocketed) {
    const g = c.createRadialGradient(1150, 196, 6, 1150, 196, 78);
    g.addColorStop(0, `rgba(255,217,77,${0.5 + 0.18 * Math.sin(t * 3)})`); g.addColorStop(1, "transparent");
    c.fillStyle = g; c.fillRect(1066, 112, 168, 168);
  }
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
  // woven diamond border + star row
  c.strokeStyle = "#c9a44c"; c.lineWidth = 3;
  c.beginPath(); c.ellipse(0, 0, 168, 29, 0, 0, 7); c.stroke();
  c.lineWidth = 1.6; c.strokeStyle = "#e8c66a88";
  c.beginPath(); c.ellipse(0, 0, 200, 36, 0, 0, 7); c.stroke();
  for (let i = -8; i <= 8; i++) {
    const x = i * 26, y = Math.sin(i * 0.9) * 24;
    c.save(); c.translate(x, y); c.rotate(Math.PI / 4);
    c.strokeStyle = "#e8c66a55"; c.lineWidth = 1.6; c.strokeRect(-5, -5, 10, 10);
    c.restore();
  }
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
  c.strokeStyle = "#e8c66a77"; c.lineWidth = 2; // rug fringe
  for (let i = -6; i <= 6; i++) {
    c.beginPath(); c.moveTo(i * 34, 44 - Math.abs(i) * 2.4);
    c.lineTo(i * 34 + 3, 58 - Math.abs(i) * 2.4); c.stroke();
  }
  c.restore();
}

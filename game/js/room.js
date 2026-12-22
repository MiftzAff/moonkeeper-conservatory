// room.js — paints the one living room in a single frame.
// A moonlit glasshouse conservatory, drawn entirely in code on a 1280×720
// canvas: glass dome, rain-streaked arched window, bookshelf under a
// blinking owl, desk with its locked drawer, grandfather clock, telescope,
// keypad safe, dial cabinet, piano, and the chained star-socket door.
// Everything the chain needs is in plain sight and labelled by its own
// brass plaque; hover glow and a soft glint say "this answers".

export const HOTSPOTS = [
  { id: "books",     x: 36,   y: 150, w: 196, h: 368, label: "Bookshelf — three gilt spines" },
  { id: "desk",      x: 244,  y: 428, w: 236, h: 176, label: "Desk — locked drawer" },
  { id: "clock",     x: 492,  y: 118, w: 100, h: 372, label: "Grandfather clock" },
  { id: "window",    x: 624,  y: 64,  w: 292, h: 392, label: "Moon window — rain on the glass" },
  { id: "telescope", x: 656,  y: 398, w: 228, h: 196, label: "Telescope" },
  { id: "cabinet",   x: 942,  y: 108, w: 158, h: 172, label: "Cabinet — three dials" },
  { id: "safe",      x: 950,  y: 306, w: 128, h: 156, label: "Safe — keypad lock" },
  { id: "piano",     x: 866,  y: 478, w: 282, h: 142, label: "Piano" },
  { id: "door",      x: 1156, y: 104, w: 110, h: 512, label: "Chained door — star socket" },
  { id: "rug",       x: 396,  y: 596, w: 420, h: 104, label: "Rug — something glints" },
  { id: "owl",       x: 96,   y: 84,  w: 76,  h: 72,  label: "The owl" },
  { id: "cat",       x: 560,  y: 600, w: 130, h: 72,  label: "The cat, asleep" },
  { id: "teapot",    x: 286,  y: 386, w: 64,  h: 46,  label: "Teapot, still warm" },
  { id: "plant",     x: 1086, y: 300, w: 66,  h: 170, label: "Moonflowers" },
];

export const MOTH_PERCHES = [
  { x: 660, y: 120 }, { x: 640, y: 66 }, { x: 1120, y: 330 },
  { x: 210, y: 170 }, { x: 1212, y: 150 },
];

const P = {
  wallHi: "#2b3a5e", wallLo: "#141d33", wood: "#5a3d26", woodDark: "#3c2817",
  brass: "#d9a441", brassHi: "#f4d488", silver: "#cfd8e6", ink: "#0d1322",
  teal: "#1d4a4a", plum: "#4a2b4d", cream: "#f2e6c9",
};

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
function plaque(c, x, y, text) {
  c.font = "600 13px Georgia, serif";
  const w = c.measureText(text).width + 18;
  c.fillStyle = "rgba(13,19,34,.82)"; rr(c, x - w / 2, y, w, 22, 6); c.fill();
  c.strokeStyle = P.brass; c.lineWidth = 1; c.stroke();
  c.fillStyle = P.brassHi; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(text, x, y + 12);
}
function glow(c, x, y, r, color, alpha) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
  c.save(); c.globalAlpha = alpha; c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}

function paintShell(c, t, game) {
  c.fillStyle = grad(c, 0, 0, 0, 720, [[0, P.wallHi], [0.62, "#1c2947"], [1, P.wallLo]]);
  c.fillRect(0, 0, 1280, 720);
  // glass dome ribs
  c.strokeStyle = "rgba(159,216,255,.20)"; c.lineWidth = 3;
  for (let i = -4; i <= 4; i++) {
    c.beginPath(); c.moveTo(640 + i * 170, 0);
    c.quadraticCurveTo(640 + i * 90, 120, 640 + i * 150, 210); c.stroke();
  }
  c.beginPath(); c.ellipse(640, 6, 660, 150, 0, 0, Math.PI); c.stroke();
  // stars through the dome
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % 1280, y = (i * 61) % 190;
    c.fillStyle = `rgba(255,246,214,${0.25 + 0.55 * Math.abs(Math.sin(t * 0.7 + i))})`;
    c.fillRect(x, y, 2, 2);
  }
  // wainscot + floor
  c.fillStyle = "#22314f"; c.fillRect(0, 512, 1280, 14);
  c.fillStyle = grad(c, 0, 526, 0, 720, [[0, "#4a3421"], [1, "#2a1c10"]]);
  c.fillRect(0, 526, 1280, 194);
  c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 2;
  for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(i * 110 - 60, 720); c.lineTo(640 + (i - 6.5) * 74, 526); c.stroke(); }
  for (let i = 0; i < 5; i++) { const y = 552 + i * 40; c.beginPath(); c.moveTo(0, y); c.lineTo(1280, y); c.stroke(); }
  // fairy-light garland
  for (let i = 0; i <= 24; i++) {
    const x = 30 + i * 51, y = 44 + Math.sin(i / 24 * Math.PI * 3) * 16 + 22;
    const cols = ["#ffd98a", "#9fd8ff", "#ffb3c8", "#7fe0c3"];
    glow(c, x, y, 17, cols[i % 4], 0.5 + 0.3 * Math.sin(t * 2 + i));
    c.fillStyle = cols[i % 4]; c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fill();
  }
  // chandelier
  c.strokeStyle = P.brass; c.lineWidth = 3;
  c.beginPath(); c.moveTo(640, 0); c.lineTo(640, 52); c.stroke();
  c.beginPath(); c.ellipse(640, 66, 64, 15, 0, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < 6; i++) {
    const x = 640 + Math.cos(i / 6 * Math.PI * 2) * 64, y = 66 + Math.sin(i / 6 * Math.PI * 2) * 15;
    const fl = 0.75 + 0.25 * Math.sin(t * 9 + i * 2.1);
    glow(c, x, y - 12, 30, "#ffca7a", 0.55 * fl);
    c.fillStyle = "#fff3d6"; c.fillRect(x - 2, y - 14, 4, 13);
    c.fillStyle = "#ffb35c"; c.beginPath(); c.ellipse(x, y - 19, 3.4, 6 * fl, 0, 0, 7); c.fill();
  }
}

function paintWindow(c, t, game) {
  const x = 624, y = 64, w = 292, h = 392;
  c.save();
  c.beginPath();
  c.moveTo(x, y + h); c.lineTo(x, y + 130); c.quadraticCurveTo(x + w / 2, y - 46, x + w, y + 130);
  c.lineTo(x + w, y + h); c.closePath(); c.clip();
  const dawn = game.flags.escaped;
  c.fillStyle = grad(c, 0, y, 0, y + h, dawn
    ? [[0, "#7fb2d9"], [0.6, "#f4c98a"], [1, "#ffe9c4"]]
    : [[0, "#0a1430"], [0.65, "#16294f"], [1, "#24406e"]]);
  c.fillRect(x, y - 50, w, h + 60);
  // moon (copper on eclipse night)
  const mx = x + 196, my = y + 104;
  glow(c, mx, my, 120, dawn ? "#fff2cf" : "#cfe4ff", 0.75);
  c.fillStyle = game.nightId === 4 && !dawn ? "#e08a5a" : "#f6ecd2";
  c.beginPath(); c.arc(mx, my, 44, 0, 7); c.fill();
  c.fillStyle = "rgba(160,150,120,.35)";
  for (const [dx, dy, r] of [[-14, -8, 8], [12, 14, 6], [18, -18, 5], [-4, 22, 4]]) {
    c.beginPath(); c.arc(mx + dx, my + dy, r, 0, 7); c.fill();
  }
  // the constellation whose clusters are the safe code
  const roll = game.roll;
  roll.clusters.forEach((count, ci) => {
    const cx = x + 44 + ci * ((w - 80) / Math.max(1, roll.clusters.length - 1 || 1));
    const cy = y + 210 + (ci % 2) * 66;
    c.strokeStyle = "rgba(159,216,255,.45)"; c.lineWidth = 1;
    c.beginPath();
    for (let s = 0; s < count; s++) {
      const sx = cx + Math.cos(s * 2.4 + ci) * 17, sy = cy + Math.sin(s * 2.4 + ci) * 14;
      s ? c.lineTo(sx, sy) : c.moveTo(sx, sy);
    }
    c.stroke();
    for (let s = 0; s < count; s++) {
      const sx = cx + Math.cos(s * 2.4 + ci) * 17, sy = cy + Math.sin(s * 2.4 + ci) * 14;
      glow(c, sx, sy, 10, "#bfe2ff", 0.8);
      c.fillStyle = "#ffffff"; c.beginPath(); c.arc(sx, sy, 2.6, 0, 7); c.fill();
    }
    if (game.flags.lensFitted) {
      c.fillStyle = P.brassHi; c.font = "700 17px Georgia, serif"; c.textAlign = "center";
      c.fillText(String(count), cx, cy + 40);
    }
  });
  // hills + rain streaks on the glass
  c.fillStyle = dawn ? "#5d7a52" : "#0e1c33";
  c.beginPath(); c.moveTo(x, y + h); c.quadraticCurveTo(x + 90, y + h - 84, x + 180, y + h - 40);
  c.quadraticCurveTo(x + 250, y + h - 70, x + w, y + h - 30); c.lineTo(x + w, y + h); c.fill();
  if (!dawn) {
    c.strokeStyle = "rgba(190,220,255,.5)"; c.lineWidth = 1.6;
    for (let i = 0; i < 46; i++) {
      const rx = x + ((i * 67 + t * 130) % w), ry = y + ((i * 113 + t * 340) % h);
      c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 4, ry + 17); c.stroke();
    }
  }
  c.restore();
  // frame + mullions + curtains
  c.strokeStyle = P.woodDark; c.lineWidth = 12;
  c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + 130);
  c.quadraticCurveTo(x + w / 2, y - 46, x + w, y + 130); c.lineTo(x + w, y + h); c.stroke();
  c.lineWidth = 6;
  c.beginPath(); c.moveTo(x + w / 2, y + 26); c.lineTo(x + w / 2, y + h); c.stroke();
  c.beginPath(); c.moveTo(x, y + 230); c.lineTo(x + w, y + 230); c.stroke();
  for (const side of [0, 1]) {
    const cx = side ? x + w - 6 : x + 6;
    c.fillStyle = grad(c, cx - 30, 0, cx + 30, 0, [[0, "#3d2145"], [0.5, "#5e3568"], [1, "#331b3a"]]);
    c.beginPath(); c.moveTo(cx - (side ? 4 : -4), y + 40);
    c.quadraticCurveTo(cx + (side ? -44 : 44), y + 200, cx + (side ? -16 : 16), y + h - 30);
    c.lineTo(cx + (side ? 14 : -14), y + h - 30); c.closePath(); c.fill();
    c.fillStyle = P.brass; c.fillRect(cx + (side ? -26 : 8), y + 268, 18, 8);
  }
  // moonbeam pooling toward the rug
  if (!dawn) {
    c.save(); c.globalAlpha = 0.13 + 0.03 * Math.sin(t * 0.8);
    c.fillStyle = "#cfe4ff";
    c.beginPath(); c.moveTo(x + 150, y + 120); c.lineTo(x + 250, y + 120);
    c.lineTo(760, 660); c.lineTo(480, 660); c.closePath(); c.fill(); c.restore();
  }
}

function paintBooks(c, t, game) {
  const x = 36, y = 150, w = 196, h = 368;
  c.fillStyle = grad(c, x, y, x + w, y, [[0, "#4a2f1b"], [0.5, "#654226"], [1, "#402817"]]);
  rr(c, x, y, w, h, 8); c.fill();
  const cols = ["#7a3b3b", "#2e5e5e", "#71551f", "#3d4a7a", "#5e3568", "#2f5e3a", "#8a5a2b"];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = y + 26 + shelf * 88;
    c.fillStyle = "#2c1c0f"; c.fillRect(x + 10, sy + 62, w - 20, 8);
    let bx = x + 16;
    let i = 0;
    while (bx < x + w - 30) {
      const bw = 13 + ((shelf * 7 + i * 5) % 9), bh = 48 + ((shelf * 3 + i * 7) % 13);
      const gilt = shelf === 1 && i >= 3 && i <= 5;
      c.fillStyle = gilt ? ["#8a6a1f", "#1d4a5e", "#5e2b4d"][i - 3] : cols[(shelf + i) % cols.length];
      rr(c, bx, sy + 62 - bh - (gilt ? 7 : 0), bw, bh + (gilt ? 7 : 0), 2); c.fill();
      c.fillStyle = gilt ? P.brassHi : "rgba(242,230,201,.55)";
      c.fillRect(bx + 2, sy + 62 - bh + 6 - (gilt ? 7 : 0), bw - 4, 3);
      if (gilt) {
        const g = game.roll.bookOrder[i - 3];
        const glyphs = ["☾", "✦", "♆", "❀", "♞", "☀"];
        const gcols = ["#e8d28a", "#9fd8ff", "#7fe0c3", "#ffb3c8", "#c9a7ff", "#ffb35c"];
        glow(c, bx + bw / 2, sy + 34, 16, gcols[g], 0.65);
        c.fillStyle = gcols[g]; c.font = "700 17px Georgia, serif"; c.textAlign = "center";
        c.fillText(glyphs[g], bx + bw / 2, sy + 40);
      }
      bx += bw + 3; i++;
    }
  }
  plaque(c, x + w / 2, y + h + 8, "📚 BOOKSHELF · gilt spines");
  // owl on top, blinking
  const ox = 134, oy = 118, blink = (t % 4.2) > 4.02;
  c.fillStyle = "#6b4a2f"; c.beginPath(); c.ellipse(ox, oy, 30, 34, 0, 0, 7); c.fill();
  c.fillStyle = "#8a6544"; c.beginPath(); c.ellipse(ox, oy + 10, 19, 22, 0, 0, 7); c.fill();
  for (const s of [-1, 1]) {
    c.fillStyle = "#54381f";
    c.beginPath(); c.moveTo(ox + s * 12, oy - 30); c.lineTo(ox + s * 26, oy - 46); c.lineTo(ox + s * 28, oy - 24); c.fill();
    c.fillStyle = "#f6ecd2"; c.beginPath(); c.arc(ox + s * 13, oy - 12, 11, 0, 7); c.fill();
    if (blink) { c.strokeStyle = P.ink; c.lineWidth = 2.4; c.beginPath(); c.moveTo(ox + s * 13 - 8, oy - 12); c.lineTo(ox + s * 13 + 8, oy - 12); c.stroke(); }
    else { c.fillStyle = "#1a1208"; c.beginPath(); c.arc(ox + s * 13, oy - 12, 5.4, 0, 7); c.fill();
           c.fillStyle = "#fff"; c.beginPath(); c.arc(ox + s * 13 + 2, oy - 14, 1.8, 0, 7); c.fill(); }
  }
  c.fillStyle = P.brass; c.beginPath(); c.moveTo(ox - 5, oy - 2); c.lineTo(ox + 5, oy - 2); c.lineTo(ox, oy + 6); c.fill();
}

function paintDesk(c, t, game) {
  const x = 244, y = 428, w = 236, h = 176;
  // teapot + candle + letter on top
  glow(c, x + 150, y - 26, 52, "#ffca7a", 0.5 + 0.14 * Math.sin(t * 8));
  c.fillStyle = "#e8ddc4"; c.fillRect(x + 144, y - 30, 11, 30);
  c.fillStyle = "#ffb35c"; c.beginPath(); c.ellipse(x + 149, y - 37, 4, 8 + Math.sin(t * 11) * 1.6, 0, 0, 7); c.fill();
  c.fillStyle = "#2e5e5e"; c.beginPath(); c.ellipse(x + 58, y - 16, 30, 20, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(x + 84, y - 24); c.lineTo(x + 106, y - 34); c.lineTo(x + 88, y - 10); c.fill();
  c.strokeStyle = "#2e5e5e"; c.lineWidth = 6;
  c.beginPath(); c.arc(x + 30, y - 18, 13, 1.2, 4.6); c.stroke();
  c.fillStyle = P.cream; c.save(); c.translate(x + 196, y - 8); c.rotate(-0.12);
  c.fillRect(-26, -15, 52, 30); c.strokeStyle = "#b09a6a"; c.strokeRect(-26, -15, 52, 30);
  c.fillStyle = "#8a3b3b"; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill(); c.restore();
  // body + drawer (lock 1)
  c.fillStyle = grad(c, x, y, x, y + h, [[0, "#654226"], [1, "#402817"]]);
  rr(c, x, y, w, h, 8); c.fill();
  c.fillStyle = "#7a5230"; rr(c, x - 8, y - 6, w + 16, 16, 6); c.fill();
  const open = game.flags.drawerOpen;
  c.fillStyle = open ? "#241608" : "#54381f";
  rr(c, x + 26, y + 30, w - 52, 66, 6); c.fill();
  c.strokeStyle = P.brass; c.lineWidth = 2; c.stroke();
  if (open) {
    c.fillStyle = "#8a6544"; rr(c, x + 34, y + 78, w - 68, 30, 4); c.fill();
    c.fillStyle = P.cream; c.font = "13px Georgia, serif"; c.textAlign = "center";
    c.fillText("cedar shavings · spare quill", x + w / 2, y + 62);
  } else {
    glow(c, x + w / 2, y + 63, 30, "#ffd98a", 0.45 + 0.2 * Math.sin(t * 2.4));
    c.fillStyle = P.brass; c.beginPath(); c.arc(x + w / 2, y + 58, 11, 0, 7); c.fill();
    c.fillStyle = P.ink; c.beginPath(); c.arc(x + w / 2, y + 56, 4, 0, 7); c.fill();
    c.fillRect(x + w / 2 - 2.4, y + 58, 4.8, 11);
    c.font = "700 15px Georgia, serif"; c.fillStyle = P.brassHi; c.textAlign = "center";
    c.fillText("🔒 LOCK 1", x + w / 2, y + 40);
  }
  c.fillStyle = "#4a2f1b"; rr(c, x + 26, y + 112, w - 52, 48, 6); c.fill();
  c.fillStyle = P.brass; c.beginPath(); c.arc(x + w / 2, y + 136, 6, 0, 7); c.fill();
  plaque(c, x + w / 2, y + h - 26, "🗄️ DESK DRAWER");
}

function paintClock(c, t, game) {
  const x = 492, y = 118, w = 100, h = 372;
  c.fillStyle = grad(c, x, y, x + w, y, [[0, "#402817"], [0.5, "#654226"], [1, "#38240f"]]);
  rr(c, x, y, w, h, 10); c.fill();
  c.beginPath(); c.arc(x + w / 2, y + 62, 52, Math.PI, 0); c.fill();
  c.fillStyle = P.cream; c.beginPath(); c.arc(x + w / 2, y + 70, 42, 0, 7); c.fill();
  c.strokeStyle = P.brass; c.lineWidth = 4; c.stroke();
  const roman = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  c.fillStyle = "#3c2817"; c.font = "700 12px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle";
  roman.forEach((s, i) => {
    const a = i / 12 * Math.PI * 2 - Math.PI / 2;
    c.fillText(s, x + w / 2 + Math.cos(a) * 31, y + 70 + Math.sin(a) * 31);
  });
  const shown = game.flags.clockSet ? { hour: game.roll.clockHour, minute: game.roll.clockMinute } : game.clockShown;
  const ha = (shown.hour % 12 + shown.minute / 60) / 12 * Math.PI * 2 - Math.PI / 2;
  const ma = shown.minute / 60 * Math.PI * 2 - Math.PI / 2;
  c.strokeStyle = P.ink; c.lineCap = "round";
  c.lineWidth = 5; c.beginPath(); c.moveTo(x + w / 2, y + 70);
  c.lineTo(x + w / 2 + Math.cos(ha) * 22, y + 70 + Math.sin(ha) * 22); c.stroke();
  c.lineWidth = 3.4; c.beginPath(); c.moveTo(x + w / 2, y + 70);
  c.lineTo(x + w / 2 + Math.cos(ma) * 33, y + 70 + Math.sin(ma) * 33); c.stroke();
  c.fillStyle = P.brass; c.beginPath(); c.arc(x + w / 2, y + 70, 5, 0, 7); c.fill();
  // pendulum case
  c.fillStyle = "rgba(159,216,255,.13)"; rr(c, x + 16, y + 138, w - 32, 168, 8); c.fill();
  c.strokeStyle = P.brass; c.lineWidth = 2; c.stroke();
  const sway = game.flags.clockWound ? Math.sin(t * 2.2) * 0.34 : 0.05;
  const px = x + w / 2 + Math.sin(sway) * 118, py = y + 150 + Math.cos(sway) * 118;
  c.strokeStyle = P.silver; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x + w / 2, y + 150); c.lineTo(px, py); c.stroke();
  glow(c, px, py, 30, "#ffd98a", 0.5);
  c.fillStyle = P.brass; c.beginPath(); c.arc(px, py, 15, 0, 7); c.fill();
  c.fillStyle = P.brassHi; c.beginPath(); c.arc(px - 4, py - 4, 5, 0, 7); c.fill();
  // compartment (lens) + winding square
  c.fillStyle = game.flags.clockSet ? "#241608" : "#54381f";
  rr(c, x + 16, y + 318, w - 32, 40, 6); c.fill();
  c.strokeStyle = P.brass; c.stroke();
  c.fillStyle = P.brassHi; c.font = "12px Georgia, serif";
  c.fillText(game.flags.clockSet ? "open ✓" : game.flags.clockWound ? "tick… tick…" : "unwound", x + w / 2, y + 339);
  plaque(c, x + w / 2, y + h + 6, "🕰️ CLOCK");
}

function paintTelescope(c, t, game) {
  const x = 656, y = 398;
  c.strokeStyle = "#2c1c0f"; c.lineWidth = 9; c.lineCap = "round";
  for (const [dx, dy] of [[-56, 176], [6, 186], [70, 172]]) {
    c.beginPath(); c.moveTo(x + 96, y + 74); c.lineTo(x + 96 + dx, y + dy); c.stroke();
  }
  c.save(); c.translate(x + 96, y + 66); c.rotate(-0.62);
  const tube = grad(c, 0, -20, 0, 20, [[0, "#8a6a2b"], [0.45, "#d9a441"], [1, "#7a5518"]]);
  c.fillStyle = tube; rr(c, -96, -19, 192, 38, 12); c.fill();
  c.fillStyle = "#5e4212"; rr(c, 66, -23, 34, 46, 8); c.fill();
  if (game.flags.lensFitted) {
    glow(c, 100, 0, 44, "#bfe2ff", 0.85);
    c.fillStyle = "#bfe2ff"; c.beginPath(); c.ellipse(100, 0, 7, 19, 0, 0, 7); c.fill();
  } else {
    c.fillStyle = "#14100a"; c.beginPath(); c.ellipse(100, 0, 7, 19, 0, 0, 7); c.fill();
    c.fillStyle = P.cream; c.font = "700 13px Georgia, serif"; c.textAlign = "center";
    c.fillText("no lens", 40, 4);
  }
  c.fillStyle = "#3c2817"; rr(c, -116, -9, 24, 18, 5); c.fill();
  c.restore();
  if (game.flags.lensFitted) {
    c.fillStyle = P.brassHi; c.font = "700 19px Georgia, serif"; c.textAlign = "center";
    c.fillText(`✦ clusters ${game.roll.clusters.join(" · ")} ✦`, x + 104, y + 30);
  }
  plaque(c, x + 30, y + 150, "🔭 TELESCOPE");
}

function paintCabinetSafe(c, t, game) {
  // cabinet with three dials (lock 3)
  const x = 942, y = 108, w = 158, h = 172;
  c.fillStyle = grad(c, x, y, x + w, y, [[0, "#3d2145"], [0.5, "#5e3568"], [1, "#331b3a"]]);
  rr(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = P.brass; c.lineWidth = 2.4; c.stroke();
  c.fillStyle = P.brassHi; c.font = "700 15px Georgia, serif"; c.textAlign = "center";
  c.fillText(game.flags.cabinetOpen ? "✴️ OPEN" : "🔒 LOCK 3 · DIALS", x + w / 2, y + 28);
  const glyphs = ["☾", "✦", "♆", "❀", "♞", "☀"];
  const gcols = ["#e8d28a", "#9fd8ff", "#7fe0c3", "#ffb3c8", "#c9a7ff", "#ffb35c"];
  for (let i = 0; i < 3; i++) {
    const dx = x + 34 + i * 45, dy = y + 82;
    const shown = game.flags.cabinetOpen ? game.roll.bookOrder[i] : game.dials[i];
    c.fillStyle = "#1c1024"; c.beginPath(); c.arc(dx, dy, 21, 0, 7); c.fill();
    c.strokeStyle = gcols[shown]; c.lineWidth = 3; c.stroke();
    glow(c, dx, dy, 26, gcols[shown], 0.4);
    c.fillStyle = gcols[shown]; c.font = "700 22px Georgia, serif";
    c.fillText(glyphs[shown], dx, dy + 8);
    c.fillStyle = P.cream; c.font = "11px Georgia, serif";
    c.fillText(["Moon", "Star", "Tide", "Bloom", "Knight", "Sun"][shown], dx, dy + 38);
  }
  if (game.flags.cabinetOpen) {
    glow(c, x + w / 2, y + 140, 40, "#ffd98a", 0.8);
    c.font = "30px serif"; c.fillText("✴️", x + w / 2, y + 152);
  } else {
    c.fillStyle = "rgba(242,230,201,.85)"; c.font = "13px Georgia, serif";
    c.fillText(game.flags.pianoDone ? "dials loose — book order?" : "dials stiff as frost", x + w / 2, y + 146);
  }
  
  // safe with keypad (lock 2)
  const sx = 950, sy = 306, sw = 128, sh = 156;
  c.fillStyle = "#2c1c0f"; c.fillRect(sx + 8, sy + sh, 14, 26); c.fillRect(sx + sw - 22, sy + sh, 14, 26);
  c.fillStyle = grad(c, sx, sy, sx + sw, sy + sh, [[0, "#3a465e"], [0.5, "#55637e"], [1, "#2c3549"]]);
  rr(c, sx, sy, sw, sh, 12); c.fill();
  c.strokeStyle = P.silver; c.lineWidth = 2.4; c.stroke();
  if (game.flags.safeOpen) {
    c.fillStyle = "#101623"; rr(c, sx + 14, sy + 16, sw - 28, sh - 32, 8); c.fill();
    glow(c, sx + sw / 2, sy + sh / 2, 60, "#ffd98a", 0.75);
    c.font = "34px serif"; c.textAlign = "center"; c.fillText("🔑🎼", sx + sw / 2, sy + sh / 2 + 12);
    c.fillStyle = P.brassHi; c.font = "700 14px Georgia, serif"; c.fillText("OPEN", sx + sw / 2, sy + 34);
  } else {
    c.fillStyle = P.brassHi; c.font = "700 15px Georgia, serif"; c.textAlign = "center";
    c.fillText("🔒 LOCK 2", sx + sw / 2, sy + 28);
    c.fillStyle = "#101623"; rr(c, sx + 30, sy + 40, sw - 60, 26, 5); c.fill();
    c.fillStyle = "#7fe0c3"; c.font = "700 17px monospace";
    c.fillText(game.keypadEntry.padEnd(game.roll.clusters.length, "•"), sx + sw / 2, sy + 59);
    for (let r2 = 0; r2 < 3; r2++) for (let col = 0; col < 3; col++) {
      const bx = sx + 30 + col * 26, by = sy + 76 + r2 * 24;
      c.fillStyle = "#1c2639"; rr(c, bx, by, 21, 19, 4); c.fill();
      c.strokeStyle = "rgba(207,216,230,.5)"; c.lineWidth = 1; c.stroke();
      c.fillStyle = P.silver; c.font = "700 12px monospace";
      c.fillText(String(r2 * 3 + col + 1), bx + 10.5, by + 14);
    }
    // dial wheel beside keypad
    c.strokeStyle = P.brass; c.lineWidth = 4;
    c.beginPath(); c.arc(sx + sw - 22, sy + 100, 13, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(sx + sw - 22, sy + 87); c.lineTo(sx + sw - 22, sy + 113);
    c.moveTo(sx + sw - 35, sy + 100); c.lineTo(sx + sw - 9, sy + 100); c.stroke();
  }
  plaque(c, sx + sw / 2, sy - 30, "🔐 SAFE · KEYPAD");
}

function paintPiano(c, t, game) {
  const x = 866, y = 478, w = 282, h = 142;
  c.fillStyle = grad(c, x, y, x, y + h, [[0, "#241426"], [1, "#120a16"]]);
  c.beginPath();
  c.moveTo(x, y + h); c.lineTo(x, y + 34); c.quadraticCurveTo(x + w * 0.72, y - 26, x + w, y + 30);
  c.lineTo(x + w, y + h); c.closePath(); c.fill();
  c.strokeStyle = "rgba(217,164,65,.55)"; c.lineWidth = 2; c.stroke();
  // raised lid + sheet music (the melody, in plain sight once found)
  c.fillStyle = "#1c1024";
  c.beginPath(); c.moveTo(x + 30, y + 30); c.lineTo(x + 150, y - 62); c.lineTo(x + 252, y - 40); c.lineTo(x + 190, y + 30); c.closePath(); c.fill();
  c.strokeStyle = P.brass; c.stroke();
  c.fillStyle = P.cream; c.save(); c.translate(x + 138, y + 6); c.rotate(-0.05);
  c.fillRect(-52, -34, 104, 52); c.strokeStyle = "#b09a6a"; c.strokeRect(-52, -34, 104, 52);
  c.strokeStyle = "#8a7a55"; c.lineWidth = 1;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-46, -24 + i * 8); c.lineTo(46, -24 + i * 8); c.stroke(); }
  c.fillStyle = "#241426"; c.font = "700 15px Georgia, serif"; c.textAlign = "center";
  c.fillText(game.inventory.includes("melodyCard") ? game.roll.melody.join(" ") : "♪ ♩ ♪ ♩", 0, 12);
  c.restore();
  // keys
  const kx = x + 22, ky = y + 66, kw = w - 44;
  c.fillStyle = "#f6ecd2"; rr(c, kx, ky, kw, 40, 4); c.fill();
  c.strokeStyle = "#b09a6a"; c.lineWidth = 1;
  for (let i = 1; i < 18; i++) { c.beginPath(); c.moveTo(kx + i * kw / 18, ky); c.lineTo(kx + i * kw / 18, ky + 40); c.stroke(); }
  c.fillStyle = "#14100a";
  for (let i = 0; i < 17; i++) if (![2, 6, 9, 13].includes(i)) c.fillRect(kx + (i + 0.68) * kw / 18, ky, kw / 30, 24);
  if (game.flags.pianoDone) {
    glow(c, x + w / 2, y + 44, 60, "#ffd98a", 0.7);
    c.fillStyle = P.brassHi; c.font = "700 15px Georgia, serif"; c.textAlign = "center";
    c.fillText("♪ compartment open ♪", x + w / 2, y + 50);
  } else if (game.pianoProgress > 0) {
    c.fillStyle = "#7fe0c3"; c.font = "700 16px Georgia, serif"; c.textAlign = "center";
    c.fillText("♪".repeat(game.pianoProgress) + "·".repeat(game.roll.melody.length - game.pianoProgress), x + w / 2, y + 50);
  }
  c.fillStyle = "#0d0712"; c.fillRect(x + 26, y + h - 6, 14, 16); c.fillRect(x + w - 40, y + h - 6, 14, 16);
  plaque(c, x + w / 2, y + h + 16, "🎹 PIANO");
}

function paintDoor(c, t, game) {
  const x = 1156, y = 104, w = 110, h = 512, f = game.flags;
  // berry wreath
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2, wx = x + w / 2 + Math.cos(a) * 34, wy = y + 66 + Math.sin(a) * 34;
    c.fillStyle = i % 3 ? "#2f5e3a" : "#8a3b4d";
    c.beginPath(); c.arc(wx, wy, i % 3 ? 8 : 5, 0, 7); c.fill();
  }
  if (f.escaped) {
    c.fillStyle = grad(c, x, y, x, y + h, [[0, "#f4c98a"], [1, "#7fb2d9"]]);
    rr(c, x, y, w, h, 8); c.fill();
    glow(c, x + w / 2, y + 150, 110, "#fff2cf", 0.95);
    c.fillStyle = "#fff6da"; c.beginPath(); c.arc(x + w / 2, y + 150, 30, 0, 7); c.fill();
    c.fillStyle = "#5d7a52";
    c.beginPath(); c.moveTo(x, y + h); c.quadraticCurveTo(x + w / 2, y + h - 130, x + w, y + h - 60);
    c.lineTo(x + w, y + h); c.fill();
    c.fillStyle = "#3c2817"; c.font = "700 17px Georgia, serif"; c.textAlign = "center";
    c.fillText("DAWN", x + w / 2, y + 250); c.fillText("🌅", x + w / 2, y + 282);
    // door swung open
    c.fillStyle = "#54381f";
    c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w + 26, y + 34); c.lineTo(x + w + 26, y + h - 20); c.lineTo(x + w, y + h); c.fill();
  } else {
    c.fillStyle = grad(c, x, y, x + w, y, [[0, "#4a2f1b"], [0.5, "#654226"], [1, "#3c2817"]]);
    rr(c, x, y, w, h, 8); c.fill();
    c.strokeStyle = "#241608"; c.lineWidth = 3;
    for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + i * w / 4, y + 8); c.lineTo(x + i * w / 4, y + h - 8); c.stroke(); }
    rr(c, x + 12, y + 128, w - 24, 150, 8); c.stroke();
    rr(c, x + 12, y + 330, w - 24, 150, 8); c.stroke();
    // star socket
    const sx = x + w / 2, sy = y + 196;
    if (f.medallionSocketed) glow(c, sx, sy, 58, "#ffd98a", 0.9);
    c.fillStyle = f.medallionSocketed ? P.brass : "#14100a";
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 - Math.PI / 2, rad = i % 2 ? 15 : 34;
      const px = sx + Math.cos(a) * rad, py = sy + Math.sin(a) * rad;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.fill();
    c.strokeStyle = P.brass; c.lineWidth = 2.4; c.stroke();
    c.fillStyle = P.brassHi; c.font = "700 12px Georgia, serif"; c.textAlign = "center";
    c.fillText(f.medallionSocketed ? "✴️ SOCKETED" : "☆ SOCKET", sx, sy + 56);
    // chain + silver padlock
    c.strokeStyle = P.silver; c.lineWidth = 5; c.setLineDash([9, 6]);
    c.beginPath(); c.moveTo(x + 4, y + 286); c.quadraticCurveTo(sx, y + 330, x + w - 4, y + 286); c.stroke();
    c.beginPath(); c.moveTo(x + 4, y + 330); c.quadraticCurveTo(sx, y + 292, x + w - 4, y + 330); c.stroke();
    c.setLineDash([]);
    glow(c, sx, y + 316, 36, "#cfd8e6", 0.55 + 0.18 * Math.sin(t * 2.2));
    c.fillStyle = P.silver; rr(c, sx - 19, y + 304, 38, 34, 7); c.fill();
    c.strokeStyle = P.silver; c.lineWidth = 6;
    c.beginPath(); c.arc(sx, y + 304, 14, Math.PI, 0); c.stroke();
    c.fillStyle = P.ink; c.beginPath(); c.arc(sx, y + 318, 5, 0, 7); c.fill();
    c.fillRect(sx - 2.6, y + 318, 5.2, 12);
    c.fillStyle = P.cream; c.font = "700 13px Georgia, serif";
    c.fillText("⛓️ CHAINED", sx, y + 368);
  }
  plaque(c, x + w / 2, y + h + 6, "🚪 THE DOOR");
}

function paintRugCatPlants(c, t, game) {
  // rug with moon-and-stars pattern; corner curled, key glinting (plain sight)
  const cx = 606, cy = 648;
  c.fillStyle = "#4a2b4d"; c.beginPath(); c.ellipse(cx, cy, 236, 56, 0, 0, 7); c.fill();
  c.strokeStyle = P.brass; c.lineWidth = 3; c.beginPath(); c.ellipse(cx, cy, 222, 49, 0, 0, 7); c.stroke();
  c.strokeStyle = "rgba(159,216,255,.5)"; c.lineWidth = 2;
  c.beginPath(); c.ellipse(cx, cy, 188, 40, 0, 0, 7); c.stroke();
  c.fillStyle = P.brassHi; c.font = "20px serif"; c.textAlign = "center";
  c.fillText("☾ ✦ ☾ ✦ ☾", cx - 90, cy + 7);
  if (!game.flags.rugLifted) {
    const gx = cx - 196, gy = cy - 18;
    glow(c, gx, gy, 34, "#ffd98a", 0.65 + 0.3 * Math.sin(t * 3.2));
    c.font = "26px serif"; c.fillText("🗝️", gx, gy + 9);
    c.fillStyle = "#fff6da"; c.font = "700 13px Georgia, serif";
    c.fillText("✨ glint!", gx + 6, gy - 22);
  }
  // cat asleep centre-rug, breathing, tail flicking
  const breathe = Math.sin(t * 1.6) * 2.2;
  c.fillStyle = "#2c2c38"; c.beginPath(); c.ellipse(622, 640 + breathe * 0.3, 56, 26 + breathe, 0, 0, 7); c.fill();
  c.beginPath(); c.arc(572, 632 + breathe * 0.3, 22, 0, 7); c.fill();
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(572 + s * 14, 616); c.lineTo(572 + s * 20, 598); c.lineTo(572 + s * 4, 610); c.fill();
  }
  c.strokeStyle = "#2c2c38"; c.lineWidth = 9; c.lineCap = "round";
  c.beginPath(); c.moveTo(672, 648);
  c.quadraticCurveTo(706, 640 + Math.sin(t * 1.1) * 7, 700, 618 + Math.sin(t * 1.1 + 1) * 6); c.stroke();
  c.strokeStyle = "#cfd8e6"; c.lineWidth = 2.4;
  for (const s of [-1, 1]) { c.beginPath(); c.arc(572 + s * 9, 630, 5, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
  c.fillStyle = "rgba(207,216,230,.85)"; c.font = "italic 15px Georgia, serif";
  c.fillText("z", 548, 606 + Math.sin(t * 1.6) * 3);
  c.font = "italic 20px Georgia, serif"; c.fillText("z", 536, 588 + Math.sin(t * 1.6 + 1) * 3);
  // moonflower plant right, ivy left
  const px = 1128;
  c.fillStyle = "#7a3b3b"; c.beginPath(); c.moveTo(px - 26, 470); c.lineTo(px + 26, 470);
  c.lineTo(px + 18, 516); c.lineTo(px - 18, 516); c.fill();
  c.strokeStyle = "#2f5e3a"; c.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const sway = Math.sin(t * 0.9 + i) * 5;
    c.beginPath(); c.moveTo(px, 472);
    c.quadraticCurveTo(px + (i - 2.5) * 16, 400, px + (i - 2.5) * 24 + sway, 336 + (i % 3) * 26); c.stroke();
    const fx = px + (i - 2.5) * 24 + sway, fy = 336 + (i % 3) * 26;
    glow(c, fx, fy, 24, "#f6ecd2", 0.55);
    c.fillStyle = "#f6ecd2";
    for (let p = 0; p < 5; p++) {
      const a = p / 5 * Math.PI * 2;
      c.beginPath(); c.ellipse(fx + Math.cos(a) * 8, fy + Math.sin(a) * 8, 7, 4.4, a, 0, 7); c.fill();
    }
    c.fillStyle = P.brass; c.beginPath(); c.arc(fx, fy, 3.6, 0, 7); c.fill();
  }
  // trailing ivy from dome corners
  c.strokeStyle = "#2f5e3a"; c.lineWidth = 3;
  for (const [ix, len] of [[18, 210], [52, 150], [1248, 190]]) {
    c.beginPath(); c.moveTo(ix, 0);
    c.quadraticCurveTo(ix + 16, len / 2, ix - 6, len); c.stroke();
    for (let i = 1; i < 7; i++) {
      const ly = len * i / 7;
      c.fillStyle = i % 2 ? "#35704a" : "#2f5e3a";
      c.beginPath(); c.ellipse(ix + Math.sin(i * 2.2) * 12, ly, 10, 6, i, 0, 7); c.fill();
    }
  }
  // fireflies + dust motes
  for (let i = 0; i < 22; i++) {
    const fx = 120 + ((i * 211 + t * (14 + i % 5 * 4)) % 1040);
    const fy = 180 + ((i * 97) % 420) + Math.sin(t * 1.3 + i * 1.7) * 16;
    glow(c, fx, fy, 13, "#ffe9a8", 0.35 + 0.3 * Math.sin(t * 2.6 + i * 2.4));
    c.fillStyle = "#fff3c4"; c.beginPath(); c.arc(fx, fy, 2.2, 0, 7); c.fill();
  }
  // moon moths at their perches
  MOTH_PERCHES.forEach((p, i) => {
    if (game.moths.has(i)) return;
    const flap = Math.sin(t * 7 + i * 2) * 0.5;
    glow(c, p.x, p.y, 22, "#e8f2ff", 0.55);
    c.fillStyle = "rgba(232,242,255,.92)";
    for (const s of [-1, 1]) {
      c.beginPath(); c.ellipse(p.x + s * 8, p.y - 3, 9, 5.4, s * (0.6 + flap), 0, 7); c.fill();
    }
    c.fillStyle = "#8a9ab5"; c.beginPath(); c.ellipse(p.x, p.y, 3, 7, 0, 0, 7); c.fill();
  });
}

export function paintRoom(c, t, game, hoverId) {
  paintShell(c, t, game);
  paintWindow(c, t, game);
  paintBooks(c, t, game);
  paintClock(c, t, game);
  paintCabinetSafe(c, t, game);
  paintDesk(c, t, game);
  paintTelescope(c, t, game);
  paintPiano(c, t, game);
  paintDoor(c, t, game);
  paintRugCatPlants(c, t, game);
  // vignette
  const v = c.createRadialGradient(640, 360, 420, 640, 360, 860);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(4,6,14,.55)");
  c.fillStyle = v; c.fillRect(0, 0, 1280, 720);
  if (hoverId) {
    const h = HOTSPOTS.find((s) => s.id === hoverId);
    if (h) {
      c.strokeStyle = "rgba(244,212,136,.95)"; c.lineWidth = 3;
      c.setLineDash([10, 7]); rr(c, h.x - 4, h.y - 4, h.w + 8, h.h + 8, 12); c.stroke();
      c.setLineDash([]);
      plaque(c, h.x + h.w / 2, Math.max(6, h.y - 32), h.label);
    }
  }
}

export function hotspotAt(x, y) {
  // smallest containing hotspot wins, so owl/cat/teapot beat their furniture
  let best = null;
  for (const h of HOTSPOTS)
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h)
      if (!best || h.w * h.h < best.w * best.h) best = h;
  return best;
}

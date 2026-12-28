// Advertising wraps for the 'L'. Each covers one 1024 by 192 car side, laid out
// like carSide() in office3d.js. To add one, write a painter and list it in
// designs along with the windows its artwork runs over.
const windowsAt = [[19, 77], [121, 96], [353, 96], [464, 96], [575, 96], [828, 96], [928, 77]];
const doorsAt = [233, 690];
const poly = (c, color, pts) => {
  c.fillStyle = color; c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  c.closePath(); c.fill();
};
const ell = (c, color, x, y, rx, ry, turn = 0) => {
  c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fill();
};
const round = (c, color, x, y, w, h, r) => {
  c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
};
function sprite(c, rows, colors, x, y, p, flip) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (!colors[ch]) return;
    c.fillStyle = colors[ch];
    c.fillRect(x + (flip ? row.length - 1 - i : i) * p, y + j * p, p + 0.4, p + 0.4);
  }));
}

// ---------- Wooper
function wooper(c, x, y, s, tilt = 0) {
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
  const skin = "#8accea", light = "#b4e1f5", dark = "#62a9cf", gill = "#d39ac6", gillDark = "#a86fa3";
  c.lineCap = c.lineJoin = "round";
  // Feathery gills: a stalk from each cheek with paired branches.
  for (const side of [-1, 1])
    for (const [color, w, drop] of [[gillDark, 1, 3.5], [gill, 0, 0]])
      for (const [width, path] of [[13, [[84, -6], [150, -14]]], [9, [[104, -9], [120, -48]]], [9, [[126, -12], [150, -46]]],
        [9, [[104, -7], [124, 28]]], [9, [[128, -10], [154, 18]]]]) {
        c.strokeStyle = color; c.lineWidth = width + w * 3;
        c.beginPath(); path.forEach(([px, py]) => c.lineTo(side * px, py + drop)); c.stroke();
      }
  ell(c, dark, 0, 5, 98, 74); ell(c, skin, 0, 0, 97, 71);
  poly(c, light, [[-72, -34], [-40, -58], [6, -66], [38, -59], [0, -45], [-46, -25]]);
  poly(c, "#76bbdf", [[-82, 32], [-40, 52], [30, 55], [82, 33], [58, 57], [0, 70], [-56, 59]]);
  // Small, wide-set eyes sitting just above the ends of a long, thin smile.
  for (const side of [-1, 1]) {
    ell(c, "#1b2130", side * 47, -8, 7.5, 9); ell(c, "#ffffff", side * 47 - 2, -11.5, 2.7, 3);
  }
  c.strokeStyle = "#27405f"; c.lineWidth = 4.2;
  c.beginPath(); c.moveTo(-52, 13); c.bezierCurveTo(-30, 33, 30, 33, 52, 13); c.stroke();
  c.restore();
}
function waves(c, color, y, rise, step = 64) {
  c.fillStyle = color; c.beginPath(); c.moveTo(0, 192); c.lineTo(0, y);
  for (let x = 0, up = 1; x < 1024; x += step, up = -up) c.quadraticCurveTo(x + step / 2, y - up * rise, x + step, y);
  c.lineTo(1024, 192); c.fill();
}
function wooperCar(c) {
  c.fillStyle = "#fbe3a0"; c.fillRect(0, 0, 1024, 192);
  poly(c, "#fdf0c6", [[0, 0], [1024, 0], [1024, 40], [760, 66], [470, 36], [210, 72], [0, 48]]);
  waves(c, "#5cb3c9", 134, 9);
  wooper(c, 512, 90, 1.06);
  wooper(c, 126, 145, 0.46, -0.05); wooper(c, 898, 145, 0.46, 0.05);
  waves(c, "#3f97b4", 162, 7); waves(c, "#2f7f9e", 178, 5, 128);
  c.strokeStyle = "#c9edf4"; c.lineWidth = 3; c.lineCap = "round";
  for (const [x, y, w] of [[512, 164, 124], [126, 165, 56], [898, 165, 56]]) {
    c.beginPath(); c.ellipse(x, y, w, 7, 0, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  }
  for (const [x, y, r] of [[336, 142, 6], [350, 126, 4], [690, 142, 6], [676, 125, 4]]) ell(c, "#e3f6fa", x, y, r, r);
}

// ---------- Stardew
const chicken = [
  ".........rr...", "........rrrr..", ".......kwwwk..", ".......kwewyy.", "k......kwwwyk.",
  "kk....kwwwrk..", "kwkkkkwwwwrk..", "kwwwwwwwwwwk..", ".kwsssswwwwk..", ".kwwssswwwk...",
  "..kwwwwwwk....", "...kkkkkk.....", "....y..y......", "...yy.yy......"];
const junimo = [
  "......gg.....", ".....gg......", "......k......", "....kkkkk....", "..kkjjjjjkk..", ".kjhhjjjjjjk.",
  ".kjhjjjjjjjk.", "kjjjejjjejjjk", "kjjjejjjejjjk", "kjjjjjjjjjjjk", ".kjjjjjjjjjk.", "..kkjjjjjkk..",
  "....k...k....", "...kk...kk..."];
const plant = [
  "...l.l..", ".l.ll.l.", "..lmml..", ".cccccc.", "cccccccd", "cchcccdd", "cccccddd", ".cdddd.."];
const looks = [
  { sky: ["#8fb4dc", "#b8d2ec", "#dce9f5"], far: "#a9c1d8", hill: "#e8f0f8", grass: "#f4f8fc", soil: "#9fb0c6",
    row: "#8597b0", crop: "#7fd0ee", cropDark: "#4a9fd0", hi: "#d5f3ff", leaf: "#dfeaf4", leafDark: "#a8bfd6", tree: "#3f6f6a", treeDark: "#e6eff6" },
  { sky: ["#79c3ea", "#a5dbf0", "#d8f0ee"], far: "#8fcf9b", hill: "#7cc46a", grass: "#69b553", soil: "#8a5a35",
    row: "#734828", crop: "#f6f1da", cropDark: "#d9cfa2", hi: "#ffffff", leaf: "#5aa845", leafDark: "#3e8436", tree: "#f0a0c0", treeDark: "#d67ea4" },
  { sky: ["#4aa8e4", "#7cc6ee", "#c4e8ee"], far: "#6fb87a", hill: "#5fae4c", grass: "#4f9e3f", soil: "#8a5a35",
    row: "#734828", crop: "#e8483f", cropDark: "#b82f35", hi: "#ff9a86", leaf: "#4c9a3c", leafDark: "#34762e", tree: "#3f8a45", treeDark: "#2d6b38" },
  { sky: ["#e79a58", "#f2bd7c", "#f8dca8"], far: "#c98a4a", hill: "#c99a3c", grass: "#b0862f", soil: "#7a4c2f",
    row: "#643b24", crop: "#f08a24", cropDark: "#c25f18", hi: "#ffc06a", leaf: "#7d9a3a", leafDark: "#5c752c", tree: "#d9602a", treeDark: "#b0431f" },
];
function stardewCar(c, season) {
  const k = looks[season], P = 8;
  const px = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x * P, y * P, w * P, h * P); };
  px(k.sky[0], 0, 0, 128, 6); px(k.sky[1], 0, 6, 128, 5); px(k.sky[2], 0, 11, 128, 13);
  for (const [x, y] of [[6, 2], [40, 3], [92, 1], [116, 4]]) { px("#ffffffcc", x, y, 7, 1); px("#ffffffcc", x + 1, y - 1, 4, 1); }
  for (let i = 0; i < 128; i++) {
    const far = Math.round(9.5 + 1.8 * Math.sin(i * 0.11) + Math.sin(i * 0.29));
    px(k.far, i, far, 1, 24);
    const hill = Math.round(13.5 + 1.6 * Math.sin(i * 0.085 + 2));
    px(k.hill, i, hill, 1, 24);
  }
  px(k.grass, 0, 16, 128, 8);
  for (let i = 0; i < 128; i += 5) px(k.leafDark + "88", i + (i % 3), 16 + (i % 2), 1, 1);
  px(k.soil, 0, 20, 128, 4);
  for (let i = 0; i < 128; i += 2) px(k.row, i, 21, 1, 1);
  px(k.row, 0, 23, 128, 1);
  // Round trees in the season's color, clear of the characters.
  for (const [x, y] of [[262, 88], [700, 84]]) {
    c.fillStyle = "#6b4630"; c.fillRect(x + 32, y + 24, 12, 26);
    for (const [dx, dy, w, h, color] of [[8, -24, 60, 56, k.tree], [0, -14, 76, 36, k.tree], [44, -4, 24, 24, k.treeDark], [16, -18, 16, 10, "#ffffff44"]]) {
      c.fillStyle = color; c.fillRect(x + dx, y + dy, w, h);
    }
  }
  // Barn
  const bx = 832, by = 52;
  poly(c, "#6d2a27", [[bx - 12, by + 34], [bx + 14, by + 6], [bx + 60, by - 12], [bx + 106, by + 6], [bx + 132, by + 34]]);
  round(c, "#b8413a", bx, by + 30, 120, 72, 0);
  for (let i = 0; i < 120; i += 15) { c.fillStyle = "#a03530"; c.fillRect(bx + i, by + 30, 3, 72); }
  c.fillStyle = "#f3e6d0"; c.fillRect(bx + 36, by + 52, 48, 50); c.fillStyle = "#8d3430"; c.fillRect(bx + 41, by + 57, 38, 45);
  c.strokeStyle = "#f3e6d0"; c.lineWidth = 5; c.beginPath(); c.moveTo(bx + 41, by + 57); c.lineTo(bx + 79, by + 102);
  c.moveTo(bx + 79, by + 57); c.lineTo(bx + 41, by + 102); c.stroke();
  c.fillStyle = "#f3e6d0"; c.fillRect(bx + 48, by + 12, 24, 20);
  if (season === 0) poly(c, "#f4f8fc", [[bx - 12, by + 30], [bx + 14, by + 2], [bx + 60, by - 16], [bx + 106, by + 2], [bx + 132, by + 30], [bx + 104, by + 14], [bx + 60, by - 3], [bx + 16, by + 14]]);
  for (let i = 0; i < 11; i++)
    sprite(c, plant, { l: k.leafDark, m: k.leafDark, c: k.crop, d: k.cropDark, h: k.hi }, 14 + i * 94, 138, 5.6);
  sprite(c, chicken, { k: "#3a2430", w: "#fffaf0", s: "#d8d6e4", r: "#d8382f", y: "#f2a82f", e: "#1c1620" }, 96, 40, 8.2);
  const j = (color, hi, x, y, p) => sprite(c, junimo,
    { g: "#58a03c", k: "#2c2440", j: color, h: hi, e: "#1a1428" }, x, y, p);
  j("#5fb858", "#a4e090", 372, 50, 7.4); j("#9a5fd0", "#cfa2f0", 460, 24, 9.2); j("#f0b42e", "#ffe08a", 586, 50, 7.4);
}

// ---------- Divvy
function bike(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const navy = "#12283f", blue = "#3fb1e5", deep = "#2589bd";
  const line = (color, w, ...pts) => {
    c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = "round";
    c.beginPath(); pts.forEach((p) => c.lineTo(...p)); c.stroke();
  };
  for (const wx of [-62, 62]) {
    c.strokeStyle = navy; c.lineWidth = 8; c.beginPath(); c.arc(wx, 0, 40, 0, 7); c.stroke();
    c.lineWidth = 1.6; c.strokeStyle = "#7f93a6";
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; line("#8ea1b2", 1.6, [wx - 37 * Math.cos(a), -37 * Math.sin(a)], [wx + 37 * Math.cos(a), 37 * Math.sin(a)]); }
    ell(c, navy, wx, 0, 6, 6);
  }
  // White rear fender with the double arrow.
  c.fillStyle = "#ffffff"; c.strokeStyle = navy; c.lineWidth = 3; c.beginPath();
  c.arc(-62, 0, 50, Math.PI * 0.98, Math.PI * 1.74); c.lineTo(-62, 0); c.closePath(); c.fill(); c.stroke();
  for (const dx of [0, 14]) line(blue, 7, [-92 + dx, -34], [-82 + dx, -23], [-92 + dx, -12]);
  line(deep, 13, [-62, 2], [-8, 14]); line(deep, 9, [-62, 0], [-22, -40]);
  line(blue, 17, [-28, -48], [-6, 12]); line(blue, 20, [-6, 12], [20, 6], [46, -48]);
  line(blue, 11, [44, -58], [62, 0]); ell(c, navy, -5, 13, 13, 13); ell(c, "#8ea1b2", -5, 13, 5, 5);
  line(navy, 6, [-30, -52], [-33, -64]); round(c, navy, -54, -74, 40, 12, 6);
  line(navy, 6, [44, -58], [40, -78], [22, -84]);
  round(c, navy, 48, -84, 42, 26, 4); round(c, blue, 52, -80, 34, 17, 3);
  c.restore();
}
function divvyCar(c) {
  c.fillStyle = "#41b3e6"; c.fillRect(0, 0, 1024, 192);
  for (let i = -1; i < 9; i++) {
    const x = i * 142 - 30;
    poly(c, i % 2 ? "#38a6d9" : "#58c0ec", [[x, 0], [x + 62, 0], [x + 124, 96], [x + 62, 192], [x, 192], [x + 62, 96]]);
  }
  c.fillStyle = "#f4fbfe"; c.fillRect(0, 180, 1024, 12);
  // One big bike on a pale panel shaped like the arrows.
  poly(c, "#e4f5fc", [[330, 0], [650, 0], [706, 90], [650, 180], [330, 180], [386, 90]]);
  bike(c, 520, 124, 1.14);
  c.textAlign = "center";
  for (const x of [124, 898]) {
    c.font = "italic 900 50px Arial"; c.fillStyle = "#ffffff"; c.fillText("DIVVY", x, 146);
    c.font = "bold 20px Arial"; c.fillStyle = "#0f2740"; c.fillText("bike share", x, 170);
  }
}

// ---------- Claude
const rays = [
  [-41, -84, 17], [14, -84, 15], [57, -67, 17], [83, -15, 13], [83, 16, 15], [65, 56, 10],
  [36, 76, 11], [-8, 86, 15], [-48, 70, 13], [-73, 46, 13], [-90, -3, 11], [-75, -50, 16]];
function burst(c, x, y, s, color) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = color;
  for (const [dx, dy, w] of rays) {
    const len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    const at = (d, o) => [ux * d + nx * o, uy * d + ny * o];
    c.beginPath();
    for (const p of [at(-4, -w * 0.32), at(len * 0.8, -w * 0.56), at(len * 0.95, -w * 0.5), at(len, -w * 0.16),
      at(len, w * 0.2), at(len * 0.94, w * 0.52), at(len * 0.78, w * 0.54), at(-4, w * 0.32)]) c.lineTo(...p);
    c.closePath(); c.fill();
  }
  c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill(); c.restore();
}
function claudeCar(c) {
  c.fillStyle = "#d97757"; c.fillRect(0, 0, 1024, 192);
  // Two quiet tones of the same orange, cut like the low-poly city.
  for (const [color, pts] of [
    ["#e08a6b", [[0, 0], [300, 0], [170, 96], [0, 70]]], ["#cc6a4b", [[0, 192], [0, 132], [170, 96], [330, 192]]],
    ["#e08a6b", [[1024, 0], [742, 0], [866, 92], [1024, 62]]], ["#cc6a4b", [[1024, 192], [1024, 126], [866, 92], [704, 192]]],
  ]) poly(c, color, pts);
  // The mark fills the middle of the car, with the name under the end windows.
  burst(c, 514, 97, 1.04, "#faf4ea");
  c.fillStyle = "#faf4ea"; c.textAlign = "center"; c.font = "600 52px Georgia, 'Times New Roman', serif";
  c.fillText("Claude", 124, 155); c.fillText("Claude", 898, 155);
}

// ---------- Minecraft
function mineCar(c) {
  const P = 12;
  let n = 7;
  const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const one = (color, x, y) => { c.fillStyle = color; c.fillRect(x * P, y * P, P + 0.4, P + 0.4); };
  c.fillStyle = "#7fb2ff"; c.fillRect(0, 0, 1024, 192);
  c.fillStyle = "#a6cbff"; c.fillRect(0, 60, 1024, 60);
  c.fillStyle = "#ffffff"; for (const [x, y, w] of [[240, 12, 132], [264, 0, 72], [648, 24, 120], [672, 12, 60], [-20, 24, 84], [972, 0, 84]]) c.fillRect(x, y, w, 12);
  for (let x = 0; x < 86; x++) for (let y = 9; y < 16; y++) {
    const lip = 10 + (r() > 0.55 ? 1 : 0);
    one(y <= lip ? ["#6cb03c", "#5f9e34", "#7cc24a"][Math.floor(r() * 3)] : ["#8b6040", "#7a5236", "#976a48", "#6c4830"][Math.floor(r() * 4)], x, y);
  }
  // Ore showing through the dirt
  for (const [x, y, color, hi] of [[1, 13, "#4fe3e0", "#c4fffb"], [15, 14, "#fbd84a", "#fff3a8"], [25, 13, "#4fe3e0", "#c4fffb"], [55, 14, "#e04038", "#ff9a8a"], [64, 13, "#fbd84a", "#fff3a8"], [81, 13, "#4fe3e0", "#c4fffb"]])
    for (const [dx, dy, h] of [[0, 0, 1], [1, 0, 0], [2, 1, 1], [0, 1, 0], [3, 0, 0]]) one(h ? hi : color, x + dx, y + dy);
  // Creeper
  const cp = 21, cx = 512 - 4 * cp, cy = 13;
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
    c.fillStyle = ["#58b84a", "#6cc95c", "#4aa33e", "#7dd66c", "#5fae50"][Math.floor(r() * 5)]; c.fillRect(cx + x * cp, cy + y * cp, cp + 0.4, cp + 0.4);
  }
  sprite(c, ["........", "........", ".kk..kk.", ".kk..kk.", "...kk...", "..kkkk..", "..kkkk..", "..k..k.."], { k: "#10180f" }, cx, cy, cp);
  // Pig
  sprite(c, ["pqppppqp", "pppqpppp", "ppppppqp", "kwppppwk", "ppnnnnpp", "ppmnnmpp", "qpnnnnpp", "pppppqpp"],
    { p: "#f2a6a4", q: "#e8928f", n: "#d9797a", m: "#8f3f44", k: "#241418", w: "#ffffff" }, 113, 28, 14);
  // Diamond pickaxe
  sprite(c, [
    "....ddddd....", "...dLmmmhd12.", "....dkkkhm30.", "........1hmk.", ".......120mhd", "......130.dmk",
    ".....130..dmk", "....130...dmk", "...130....dLk", "..130......d.", ".130.........", "130..........", "10..........."],
  { d: "#12594e", k: "#0b3a33", L: "#8ffbea", h: "#3fe0c8", m: "#2bbfa8", 0: "#33240e", 1: "#54401a", 2: "#6e5322", 3: "#96722d" }, 806, 20, 9);
}

// ---------- Risk of Rain 2: the title over the difficulty bar
const blocky = {
  R: [[[0, 1], [0, 0], [1, 0], [1, 0.55], [0, 0.55]], [[0.55, 0.55], [1, 1]]], I: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]], [[0, 1], [1, 1]]],
  S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]], K: [[[0, 0], [0, 1]], [[1, 0], [0.42, 0.5], [0, 0.5]], [[0.42, 0.5], [1, 1]]],
  A: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0, 0.6], [1, 0.6]]], N: [[[0, 1], [0, 0], [1, 1], [1, 0]]], O: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0], [1, 0]]],
  F: [[[1, 0], [0, 0], [0, 1]], [[0, 0.5], [0.8, 0.5]]], 2: [[[0, 0], [1, 0], [1, 0.5], [0, 0.5], [0, 1], [1, 1]]],
};
function blockText(c, text, x, y, w, h, gap, weight, fill, edge) {
  c.lineCap = "square"; c.lineJoin = "miter"; c.miterLimit = 2;
  for (const [color, width] of [[edge, weight + 7], [fill, weight]]) [...text].forEach((ch, i) => {
    c.strokeStyle = color; c.lineWidth = width;
    for (const path of blocky[ch]) { c.beginPath(); for (const [px, py] of path) c.lineTo(x + i * (w + gap) + px * w, y + py * h); c.stroke(); }
  });
}
function riskCar(c) {
  c.fillStyle = "#f3f1ef"; c.fillRect(0, 0, 1024, 192);
  // The red moon and pale teal rocks of the key art
  ell(c, "#f2b6b0", 512, 96, 226, 176); ell(c, "#eca09b", 512, 120, 170, 130);
  for (const [x, y, k] of [[118, 128, 1.2], [246, 134, 0.8], [768, 134, 0.9], [906, 128, 1.25]]) {
    poly(c, "#8fcfd0", [[x - 74 * k, 146], [x - 48 * k, y - 26 * k], [x - 8 * k, y - 48 * k], [x + 30 * k, y - 30 * k], [x + 72 * k, 146]]);
    poly(c, "#1f7f9a", [[x - 8 * k, y - 48 * k], [x + 30 * k, y - 30 * k], [x + 72 * k, 146], [x + 12 * k, 146]]);
  }
  for (const [x, y, k] of [[214, 40, 1], [112, 116, 0.8], [806, 34, 1.05], [990, 112, 0.8], [722, 122, 0.7]]) {
    poly(c, "#f27a6a", [[x - 8 * k, y - 10 * k], [x + 52 * k, y - 44 * k], [x + 10 * k, y + 8 * k]]); ell(c, "#c5230f", x, y, 14 * k, 12 * k); ell(c, "#7a1f10", x - 3 * k, y + 3 * k, 7 * k, 6 * k);
  }
  ell(c, "#4a1d4b", 498, 60, 62, 52); ell(c, "#4a1d4b", 602, 112, 30, 28);
  blockText(c, "RISK", 412, 20, 40, 43, 16, 10, "#eef5fb", "#1f2a44");
  blockText(c, "OF", 394, 98, 17, 24, 13, 6, "#eef5fb", "#1f2a44");
  blockText(c, "RAIN", 464, 84, 40, 43, 16, 10, "#eef5fb", "#1f2a44");
  blockText(c, "2", 644, 22, 32, 40, 0, 11, "#fff3a0", "#1f2a44");
  // The difficulty bar, all the way up
  const steps = [[0, 118, "#58b368", "EASY"], [118, 112, "#a9bf4a", "NORMAL"], [230, 116, "#e2b93d", "HARD"], [346, 112, "#e88b34", "VERY HARD"], [458, 112, "#dd5a33", "INSANE"],
    [570, 116, "#c5303a", "I SEE YOU"], [686, 338, "#7c1531", ""]];
  for (const [x, w, color, label] of steps) {
    c.fillStyle = color; c.fillRect(x, 146, w, 46); c.fillStyle = "#ffffff22"; c.fillRect(x, 146, w, 6); c.fillStyle = "#1a1230"; c.fillRect(x, 146, 3, 46);
    c.fillStyle = "#1c1026"; c.textAlign = "center"; c.font = "900 " + (label.length > 8 ? 17 : 20) + "px Arial"; c.fillText(label, x + w / 2 + 1, 176);
  }
  c.fillStyle = "#1a1230"; c.fillRect(0, 143, 1024, 4);
  c.fillStyle = "#ffe9dc"; c.font = "italic 900 40px Arial"; c.fillText("HAHAHAHA", 854, 184);
}

// ---------- League of Legends: the gold mark on its own
function leagueCar(c) {
  const bg = c.createLinearGradient(0, 0, 0, 192);
  bg.addColorStop(0, "#0a3a5c"); bg.addColorStop(1, "#071a30"); c.fillStyle = bg; c.fillRect(0, 0, 1024, 192);
  const glow = c.createRadialGradient(512, 96, 20, 512, 96, 300);
  glow.addColorStop(0, "#23c4dccc"); glow.addColorStop(0.5, "#127aa466"); glow.addColorStop(1, "#0a3a5c00"); c.fillStyle = glow; c.fillRect(200, 0, 624, 192);
  // A ring open at the lower right, with the L standing through it
  c.strokeStyle = "#8a6526"; c.lineWidth = 15; c.beginPath(); c.arc(512, 98, 73, 0, 7); c.stroke();
  c.strokeStyle = "#d9ae4e"; c.lineWidth = 9; c.beginPath(); c.arc(512, 97, 73, 0, 7); c.stroke();
  const L = [[-46, -86], [6, -86], [-4, -70], [-4, 46], [56, 46], [44, 84], [-48, 84], [-36, 66], [-36, -68]];
  // Cut the ring clear of the letter, then lay the letter in
  c.lineJoin = "miter"; c.strokeStyle = "#0e5677"; c.lineWidth = 17; c.beginPath(); for (const [x, y] of L) c.lineTo(514 + x, 97 + y); c.closePath(); c.stroke();
  poly(c, "#8a6526", L.map(([x, y]) => [517 + x, 100 + y])); poly(c, "#e6bb58", L.map(([x, y]) => [514 + x, 97 + y]));
  poly(c, "#fbe39a", [[478, 29], [489, 29], [489, 143], [478, 163]]);
  for (const y of [0, 183]) { c.fillStyle = "#c8963a"; c.fillRect(0, y, 1024, 9); c.fillStyle = "#7a5518"; c.fillRect(0, y ? 183 : 7, 1024, 2); }
}

function prideCar(c) {
  const stripes = ["#e5363f", "#f58a2c", "#f6d63c", "#2fa85a", "#3b6fd8", "#8a45b8"];
  stripes.forEach((color, i) => { c.fillStyle = color; c.fillRect(0, i * 32, 1024, 33); });
  // A white heart in the middle of the car.
  c.fillStyle = "#fffaf0";
  c.beginPath(); c.moveTo(512, 160); c.lineTo(436, 84); c.lineTo(436, 52); c.lineTo(462, 28);
  c.lineTo(490, 28); c.lineTo(512, 50); c.lineTo(534, 28); c.lineTo(562, 28); c.lineTo(588, 52);
  c.lineTo(588, 84); c.closePath(); c.fill();
}

const designs = {
  stardew: { paint: stardewCar, covered: [121, 353, 464, 575, 828] },
  wooper: { paint: wooperCar, covered: [353, 464, 575] },
  divvy: { paint: divvyCar, covered: [353, 464, 575] },
  claude: { paint: claudeCar, covered: [353, 464, 575] },
  minecraft: { paint: mineCar, covered: [121, 353, 464, 575, 828] },
  risk: { paint: riskCar, covered: [121, 353, 464, 575, 828] },
  league: { paint: leagueCar, covered: [353, 464, 575] },
};
export const liveries = Object.keys(designs);
// Only for its own day, so it stays out of the usual round.
designs.pride = { paint: prideCar, covered: [121, 353, 464, 575, 828] };
// Paint one car side. The wrap runs over some of the windows, as the real
// perforated vinyl does, and the metal shows through everywhere.
export function paintLivery(c, name, season, number) {
  const { paint, covered } = designs[name];
  c.save(); c.beginPath(); c.rect(0, 0, 1024, 192); c.clip();
  paint(c, season);
  for (const [x, w] of windowsAt) {
    if (covered.includes(x)) {
      round(c, "#101a2c1c", x, 23, w, 76, 9);
      c.strokeStyle = "#10182a40"; c.lineWidth = 2; c.beginPath(); c.roundRect(x, 23, w, 76, 9); c.stroke();
      continue;
    }
    round(c, "#242633", x, 23, w, 76, 9); round(c, "#65859d", x + 5, 29, w - 10, 64, 6);
    round(c, "#374653", x + 5, 29, w - 10, 12, 3); round(c, "#2e2e3a", x + 5, 43, w - 10, 4, 0);
    round(c, "#354451", x + 7, 76, w - 14, 16, 2);
  }
  for (const x of doorsAt) {
    c.strokeStyle = "#1a2030aa"; c.lineWidth = 4; c.beginPath(); c.roundRect(x, 12, 106, 170, 8); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(x + 53, 14); c.lineTo(x + 53, 180); c.stroke();
    for (let j = 0; j < 2; j++) {
      const l = x + 9 + j * 49;
      round(c, "#202534", l, 24, 38, 79, 7); round(c, "#526a82", l + 4, 30, 30, 67, 4);
    }
  }
  // Fluting and the roll of the body, shared with the unwrapped cars.
  for (let y = 103; y < 180; y += 9) {
    c.fillStyle = "#141c2e14"; c.fillRect(0, y, 1024, 3); c.fillStyle = "#ffffff16"; c.fillRect(0, y + 3, 1024, 3);
  }
  const roll = c.createLinearGradient(0, 0, 0, 192);
  for (const [at, color] of [[0, "#2a304866"], [0.1, "#ffffff2e"], [0.3, "#ffffff00"], [0.66, "#20284000"], [1, "#1c223c66"]])
    roll.addColorStop(at, color);
  c.fillStyle = roll; c.fillRect(0, 0, 1024, 192);
  c.fillStyle = "#1e2230"; c.font = "bold 18px Arial"; c.textAlign = "left"; c.fillText(String(number), 354, 18);
  c.restore();
}
// What shows after dark: the cabin lights, dimmed where the wrap covers a
// window, over a faint wash of the artwork caught by the lamps on the bridge.
export function paintGlow(c, name, season) {
  const { paint, covered } = designs[name];
  c.fillStyle = "#000"; c.fillRect(0, 0, 1024, 192);
  c.save(); c.beginPath(); c.rect(0, 0, 1024, 192); c.clip();
  paint(c, season);
  c.restore();
  c.fillStyle = "#000000b4"; c.fillRect(0, 0, 1024, 192);
  for (const [x, w] of windowsAt) {
    if (covered.includes(x)) { c.fillStyle = "#ffcb8324"; c.fillRect(x + 5, 29, w - 10, 63); continue; }
    c.fillStyle = "#000"; c.fillRect(x, 23, w, 76);
    c.fillStyle = "#ffcb83"; c.fillRect(x + 5, 47, w - 10, 29);
    c.fillStyle = "#aa8757"; c.fillRect(x + 5, 29, w - 10, 12);
    c.fillStyle = "#775f3d"; c.fillRect(x + 5, 76, w - 10, 16);
  }
  for (const x of doorsAt) for (let j = 0; j < 2; j++) {
    c.fillStyle = "#000"; c.fillRect(x + 9 + j * 49, 24, 38, 79);
    c.fillStyle = "#ffcb83"; c.fillRect(x + 13 + j * 49, 30, 30, 67);
  }
}

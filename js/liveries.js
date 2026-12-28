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
function label(c, text, x, y, font, ink, align = "center") {
  c.fillStyle = ink;
  c.font = font;
  c.textAlign = align;
  c.fillText(text, x, y);
}
function icon(c, path, x, y, size, fill) {
  c.save();
  c.translate(x - size / 2, y - size / 2);
  c.scale(size / 24, size / 24);
  c.fillStyle = fill;
  c.fill(new Path2D(path));
  c.restore();
}
function flag(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const colors = ["#ff4924", "#81d52c", "#2793ff", "#ffdc19"];
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++) {
      const a = i * 43,
        b = j * 41;
      const wave = (t) => -9 * Math.sin((t * Math.PI) / 44);
      const strip = (left, right, top, h, col) => {
        c.beginPath();
        for (let t = left; t <= right; t++) c.lineTo(t, top + wave(t));
        for (let t = right; t >= left; t--) c.lineTo(t, top + h + wave(t));
        c.fillStyle = col;
        c.fill();
      };
      strip(a - 3, a + 43, b - 3, 44, "#111");
      strip(a + 2, a + 38, b + 2, 34, colors[i + j * 2]);
    }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 8; j++) {
      const p = 9 - i * 1.25;
      c.fillStyle = j % 4 === 0 ? "#111" : colors[j < 4 ? 0 : 2];
      c.fillRect(-14 - i * 11, j * 10 + 9 * Math.sin(i * 0.84), p, p);
    }
  c.restore();
}

// Windows 95 Solitaire victory cascade
function windowsCar(c) {
  const rect = (x, y, w, h, col) => round(c, col, x, y, w, h, 0);
  rect(0, 0, 1024, 192, "#008047");
  function card(x, y, v, s) {
    const ink = s === "♥" || s === "♦" ? "#e21828" : "#111429";
    round(c, "#151525", x - 2, y - 2, 78, 104, 6);
    round(c, "#fffef8", x, y, 74, 100, 4);
    label(c, v, x + 12, y + 23, "bold 23px Arial", ink);
    label(c, s, x + 12, y + 42, "19px Arial", ink);
    label(c, s, x + 39, y + 69, "54px Arial", ink);
    c.save();
    c.translate(x + 62, y + 85);
    c.rotate(Math.PI);
    label(c, v, 0, 8, "bold 22px Arial", ink);
    c.restore();
  }
  function bounce(a, b, y, h, v, s, step) {
    for (let i = 0; i <= step; i++) {
      let t = i / step;
      card(Math.round(a + (b - a) * t), Math.round(y - 4 * h * t * (1 - t)), v, s);
    }
  }
  bounce(960, 809, 84, 69, "A", "♣", 15);
  bounce(780, 556, 90, 110, "Q", "♦", 23);
  bounce(554, 376, 83, 61, "K", "♠", 18);
  bounce(284, 139, 104, 88, "J", "♥", 15);
  bounce(127, 54, 94, 37, "J", "♥", 8);
  card(480, 46, "A", "♥");
  card(836, 36, "K", "♣");
  rect(0, 148, 1024, 44, "#ccc");
  rect(0, 148, 1024, 3, "#fff");
  const inset = (x, w, on) => {
    rect(x, 154, w, 34, on ? "#333" : "white");
    rect(x + 2, 156, w - 2, 32, on ? "white" : "#222");
    rect(x + 2, 156, w - 5, 29, on ? "#e1e1e1" : "#c5c5c5");
  };
  inset(6, 117, false);
  flag(c, 26, 161, 0.235);
  label(c, "Start", 83, 180, "bold 25px Arial", "#111");
  inset(134, 172, true);
  label(c, "♥  Solitaire", 218, 180, "bold 23px Arial", "#141427");
  inset(885, 131, true);
  label(c, "9:05 AM", 951, 180, "23px Arial", "#111");
  poly(c, "#111", [
    [655, 115],
    [655, 164],
    [666, 154],
    [675, 173],
    [686, 168],
    [677, 150],
    [695, 150],
  ]);
  poly(c, "white", [
    [658, 122],
    [658, 157],
    [667, 149],
    [676, 169],
    [682, 166],
    [673, 147],
    [687, 147],
  ]);
}
// Discord voice call with a recursive screen share
function discordCar(c) {
  const ink = "#181921",
    white = "#fff",
    green = "#42ed92",
    red = "#ff495c",
    blue = "#5865f2";
  const box = (x, y, w, h, r, col) => round(c, col, x, y, w, h, r);
  const dot = (x, y, r, col) => ell(c, col, x, y, r, r);
  function line(col, w, ...pts) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    pts.forEach((p) => c.lineTo(...p));
    c.stroke();
  }
  box(0, 0, 1024, 192, 0, ink);
  for (const x of [230, 687]) box(x, 0, 112, 192, 0, blue);
  // Discord logo path from Simple Icons v11 (CC0).
  const mark =
    "M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z";
  function avatar(x, col, type, speaking) {
    box(x - 48, 18, 96, 88, 12, speaking ? green : "#383947");
    box(x - 44, 22, 88, 80, 9, "#282934");
    dot(x, 62, 32, col);
    c.save();
    c.translate(x, 62);
    if (type === 0) {
      poly(c, ink, [
        [-24, 5],
        [-22, -21],
        [-7, -13],
        [8, -13],
        [22, -21],
        [24, 5],
      ]);
      ell(c, ink, 0, 5, 24, 17);
      for (const s of [-1, 1]) ell(c, "#ffea70", 10 * s, 2, 4, 6);
      poly(c, "#ff9297", [
        [-4, 10],
        [4, 10],
        [0, 14],
      ]);
    } else if (type === 1) {
      ell(c, "#9cf170", 0, 4, 27, 19);
      for (const s of [-1, 1]) {
        dot(13 * s, -10, 12, "#9cf170");
        dot(13 * s, -10, 8, white);
        dot(13 * s + 2, -10, 4, ink);
      }
      line(ink, 3, [-10, 7], [0, 11], [10, 7]);
    } else if (type === 2) {
      box(-21, -23, 42, 43, 20, white);
      for (const i of [-14, 0, 14]) dot(i, 14, 7, white);
      for (const s of [-1, 1]) ell(c, ink, s * 8, -5, 3, 6);
    } else icon(c, mark, 0, 0, 43, white);
    c.restore();
    if (!speaking) {
      dot(x + 32, 90, 14, ink);
      box(x + 29, 81, 6, 11, 3, white);
      line(white, 2, [x + 26, 89], [x + 28, 94], [x + 36, 94], [x + 38, 89]);
      line(white, 2, [x + 32, 95], [x + 32, 99]);
      line(ink, 5, [x + 24, 97], [x + 40, 81]);
      line(red, 3, [x + 24, 97], [x + 40, 81]);
    }
  }
  avatar(62, "#ffac67", 0, false);
  avatar(168, "#5373ca", 1, true);
  avatar(862, "#a17bea", 2, false);
  avatar(968, blue, 3, false);
  icon(c, mark, 45, 144, 47, white);
  label(c, "Discord", 142, 157, "bold 37px Arial", white);
  // A call tile sharing this same call, down to the little red live badge.
  function share(x, y, s, depth = 0) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    box(0, 0, 322, 117, 10, "#535565");
    box(3, 3, 316, 111, 8, "#8796bc");
    for (let j = 0; j < 14; j++) {
      let h = 12 + ((j * 29) % 34);
      box(4 + 23 * j, 52 - h, 20, h, 0, "#67739a");
    }
    box(3, 88, 316, 24, 3, "#753d47");
    box(3, 87, 316, 6, 0, "#d17b60");
    for (const u of [34, 261]) dot(u, 82, 9, ink);
    box(10, 29, 302, 54, 2, ink);
    box(10, 25, 302, 5, 2, "#d4d8e1");
    for (const u of [80, 215]) {
      box(u, 30, 30, 52, 0, blue);
      for (const a of [3, 16]) box(u + a, 35, 10, 22, 2, "#ffe6a0");
    }
    for (const [i, u] of [29, 59, 263, 293].entries()) {
      dot(u, 48, 12, ["#ffac67", "#9cf170", "#c497ff", blue][i]);
      dot(u - 4, 47, 2, ink);
      dot(u + 4, 47, 2, ink);
    }
    box(17, 66, 47, 9, 4, white);
    box(255, 66, 47, 9, 4, red);
    if (depth < 2) share(114, 34, 0.29, depth + 1);
    box(252, 6, 63, 24, 6, red);
    label(c, "LIVE", 283, 25, "bold 20px Arial", white);
    c.restore();
  }
  share(351, 20, 1);
  label(c, "Tyler is sharing his screen", 512, 165, "bold 23px Arial", white);
  for (const x of [840, 899, 968]) {
    box(x - 26, 119, x === 968 ? 74 : 52, 49, 23, x === 968 ? red : "#383947");
  }
  box(835, 127, 10, 20, 5, white);
  line(white, 3, [830, 140], [832, 148], [840, 151], [848, 148], [850, 140]);
  line(white, 3, [840, 152], [840, 158]);
  box(885, 135, 20, 16, 3, white);
  poly(c, white, [
    [907, 139],
    [914, 134],
    [914, 152],
    [907, 147],
  ]);
  line(white, 7, [963, 148], [965, 141], [978, 138], [991, 141], [993, 148]);
}
// 404: peeling vinyl and a missing image
function missingCar(c) {
  const ink = "#19192a",
    red = "#ff492d",
    paper = "#fff4d9";
  round(c, red, 0, 0, 1024, 192, 0);
  label(c, "404", 116, 140, "1000 108px Arial Black, Arial", ink);
  label(c, "LIVERY NOT FOUND", 115, 171, "bold 21px Consolas", ink);
  for (let i = 0; i < 3; i++)
    poly(c, ink, [
      [351 + i * 33, 119],
      [369 + i * 33, 119],
      [395 + i * 33, 149],
      [369 + i * 33, 178],
      [351 + i * 33, 178],
      [377 + i * 33, 149],
    ]);
  // A weathered tear in the vinyl exposes the missing texture.
  const edge = [
    [644, -5],
    [616, 17],
    [631, 22],
    [595, 37],
    [602, 46],
    [564, 59],
    [575, 68],
    [535, 88],
    [548, 92],
    [517, 118],
    [529, 125],
    [501, 141],
    [509, 149],
    [466, 176],
    [475, 182],
    [449, 198],
  ];
  poly(c, paper, [...edge.map(([x, y]) => [x - 13, y]), [1024, 192], [1024, 0]]);
  c.save();
  c.beginPath();
  [...edge, [1024, 192], [1024, 0]].forEach((p) => c.lineTo(...p));
  c.clip();
  for (let j = 0; j < 10; j++)
    for (let i = 21; i < 49; i++) round(c, (i + j) % 2 ? "#aaaaba" : "#ebeaf0", i * 22, j * 22, 22, 22, 0);
  c.restore();
  // Folded-back scrap, with registration marks and a broken landscape icon.
  poly(c, "#550d2744", [
    [480, 185],
    [507, 93],
    [618, 32],
  ]);
  poly(c, paper, [
    [480, 178],
    [488, 87],
    [611, 30],
  ]);
  poly(c, "#d7bca6", [
    [488, 87],
    [555, 76],
    [611, 30],
  ]);
  c.save();
  c.translate(903, 95);
  c.rotate(0.12);
  round(c, ink, -70, -66, 140, 132, 7);
  round(c, paper, -63, -59, 126, 118, 2);
  ell(c, red, 30, -26, 15, 15);
  poly(c, ink, [
    [-54, 46],
    [-54, 18],
    [-22, -20],
    [13, 19],
    [30, 3],
    [54, 27],
    [54, 46],
  ]);
  poly(c, "#aaaaba", [
    [8, -72],
    [-16, -4],
    [1, 0],
    [-22, 75],
    [20, -11],
    [3, -14],
    [28, -72],
  ]);
  c.restore();
}

const white = "#fff",
  ink = "#171425";
function drawingTools(c) {
  c.lineJoin = "round";
  c.lineCap = "round";
  const shape = (a, f, s, w = 3) => {
    let p = typeof a === "string" ? new Path2D(a) : a;
    if (f) {
      c.fillStyle = f;
      c.fill(p);
    }
    if (s) {
      c.strokeStyle = s;
      c.lineWidth = w;
      c.stroke(p);
    }
  };
  const dot = (x, y, r, f, s, w = 3, b = r) => {
    let p = new Path2D();
    p.ellipse(x, y, r, b, 0, 0, 7);
    shape(p, f, s, w);
  };
  const rect = (x, y, a, b, r, f, s, w) => {
    let p = new Path2D();
    p.roundRect(x, y, a, b, r);
    shape(p, f, s, w);
  };
  const at = (x, y, z, t, fn) => {
    c.save();
    c.translate(x, y);
    c.rotate(t);
    c.scale(z, z);
    fn();
    c.restore();
  };
  const star = (x, y, r, col) =>
    at(x, y, r / 10, 0, () => shape("M0 -13 Q1 -1 9 0 Q1 1 0 13 Q-1 1 -9 0 Q-1 -1 0 -13", col));
  const grad = (...cols) => {
    let g = c.createLinearGradient(0, 0, 0, 192);
    cols.forEach((a, i) => g.addColorStop(i / (cols.length - 1), a));
    rect(0, 0, 1024, 192, 0, g);
  };
  return { shape, dot, rect, at, star, grad };
}
// Club Penguin: tipping the iceberg
function icebergCar(c) {
  const { shape: p, dot: d, rect: r, at, star, grad } = drawingTools(c),
    k = "#093865",
    yellow = "#ffb327";
  grad("#1685e0", "#78d9fc", "#e4faff");
  for (let i = 0; i < 67; i++) d((i * 139) % 1024, (i * 73) % 125, 1 + (i % 3), "#ffffff99");
  for (const [x, y] of [
    [8, 33],
    [270, 68],
    [465, 25],
    [919, 52],
  ])
    at(x, y, 1, 0, () => p("M0 0 Q18 -18 42 -12 Q73 -45 102 -13 Q122 -14 146 0Z", "#daf7ff"));
  p("M0 122L90 78 130 110 194 91 238 113 365 66 432 109 505 84 651 125 903 79 1024 104V160H0Z", "#6cb7eb");
  r(0, 120, 1024, 72, 0, "#1267ba");
  for (let i = 0; i < 55; i++) r((i * 89) % 1024, 125 + ((i * 23) % 65), 9 + (i % 6) * 6, 3, 2, "#4ebbec");
  p("M313 110L433 95 953 128 1028 159 951 190 670 186 445 165 349 143Z", "#40a3dc", k, 4);
  p(
    "M349 124L431 138 459 159 417 151 387 135 384 151 349 141M512 136L686 153 614 159 577 174 553 147 521 146M746 158L941 170 892 185 773 182Z",
    "#8feaff"
  );
  p("M313 110L433 91 956 126 1028 154 929 171 687 155 518 139 394 129Z", "#f6ffff", "#99eaff", 4);
  p("M0 149L158 132 231 150 171 163 0 167Z", "#efffff", "#83d6fa");
  function bird(x, y, z, color, drill = true, flip = false) {
    at(x, y, z, 0, () => {
      if (flip) c.scale(-1, 1);
      d(0, 1, 44, "#3389be66", null, 0, 7);
      for (const a of [-14, 14]) d(a, -4, 17, yellow, k, 3, 7);
      p("M-30 -26Q-55 -4 -45 -34L-26 -67Q-18 -99 9 -91Q34 -86 29 -53Q47 -21 21 -9Q-29 7 -30 -26Z", color, k, 3.6);
      p("M-12 -15Q-25 -43 0 -60Q21 -73 28 -35Q34 -8 -12 -15", "#fff");
      for (const a of [0, 15]) {
        d(a, -67, 9, white, k, 2, 13);
        d(a + 3, -66, 3, k, null, 0, 5);
      }
      p("M0 -54Q11 -65 29 -55Q21 -44 9 -46Z", yellow, "#9d4d12", 2);
      if (drill) {
        p("M-32 -82Q-31 -111 -6 -112Q17 -116 25 -88Z", "#fa3f2f", "#852331", 3);
        p("M-13 -87L-10 -111 -3 -114 4 -89", "#ff8370");
        r(-34, -91, 71, 9, 4, "#ff5440", "#902332", 3);
        r(33, -26, 7, 28, 1, "#53616e", k, 2);
        r(24, -46, 25, 29, 5, "#ffbc1a", k, 3);
        r(16, -49, 42, 8, 3, "#5a7484", k, 3);
        p("M-16 -50Q-14 -24 23 -39Q31 -45 16 -47L-5 -57", color, k, 3);
        p("M24 0L14 -8M45 -2L54 -9", null, "#268ed5", 3);
      } else p("M-24 -53Q-66 -91 -52 -62Q-43 -36 -26 -34", color, k, 4);
    });
  }
  bird(161, 149, 0.92, "#175ac9", false);
  for (const a of [
    [553, 119, 0.69, "#934ac2"],
    [620, 128, 0.83, "#37aa54"],
    [835, 126, 0.88, "#fd7a24"],
    [901, 132, 1, "#e32a4d"],
    [976, 137, 0.85, "#a65aca"],
    [490, 134, 0.69, "#ed4364"],
    [582, 145, 0.77, "#203448"],
    [665, 150, 0.67, "#ffb712"],
    [795, 158, 0.67, "#3176ff"],
    [868, 163, 0.82, "#0bb391"],
    [956, 166, 0.84, "#1861d1"],
  ])
    bird(...a, true, true);
  p("M122 15H201Q224 15 224 37Q224 57 204 57H185L174 71 172 57H122Q103 57 103 36Q103 15 122 15", white, k, 3);
  c.font = "bold 30px Arial";
  c.textAlign = "center";
  c.fillStyle = k;
  c.fillText("TIP IT!", 162, 47);
  for (const [x, y] of [
    [338, 102],
    [469, 73],
    [717, 127],
    [997, 29],
    [368, 156],
  ])
    star(x, y, 9, white);
}
// Castle Crashers: four elemental knights
function knightsCar(c) {
  const { shape: p, dot: d, rect: r, at, star, grad } = drawingTools(c);
  grad("#ed9660", "#ffe6a3", "#bc713c");
  for (let i = 0; i < 20; i++)
    poly(c, "#fff1bf88", [
      [530, 145],
      [i * 76 - 200, 0],
      [i * 76 - 170, 0],
    ]);
  for (const x of [5, 221, 305, 479, 700, 965])
    at(x, 116, 0.9, 0, () => p("M-30 30V-63H-36V-84H-23V-74H-9V-84H5V-74H18V-84H31V-63H24V30Z", "#af6453"));
  p("M0 154L63 122 225 136 360 109 482 139 612 101 760 138 910 119 1024 132V192H0Z", "#733c41");
  for (let i = 0; i < 56; i++) p("M" + ((i * 41) % 1024) + " " + (133 + ((i * 17) % 62)) + "l-45 8 37 1Z", "#ffb44a");
  function knight(x, y, z, t, col, dark, spell) {
    at(x, y, z, t, () => {
      const k = "#140f18",
        s = (a, f, w = 3.6) => p(a, f, k, w),
        metal = "#575460",
        silver = "#cacbd2";
      if (spell === 0) {
        s("M-39 29Q-91 27 -100 -12L-76 -2Q-100 -33 -84 -60Q-80 -39 -62 -35L-63 -55Q-22 -23 -39 29Z", "#ff561b");
        p("M-54 18Q-81 -3 -71 -22L-59 -10 -59 -30Q-40 -15 -54 18", "#ffed43");
      }
      if (spell === 1)
        for (let j = 0; j < 3; j++)
          at(-92 + j * 19, 36 - j * 5, 0.94, -0.46 + j * 0.12, () => {
            s("M-11 4L-10 -36 0 -64 12 -34 10 4Z", "#6acaef");
            p("M0 -61V0H-7L-8 -33Z", "#efffff");
          });
      if (spell === 2)
        for (let j = 0; j < 4; j++) {
          let a = -85 + j * 12,
            b = 12 - j * 15;
          d(a, b, 12 - j, "#93ed37", k, 2.7);
          d(a - 3, b - 4, 3, white);
        }
      if (spell === 3) s("M-103 -56L-62 -30 -80 -29 -41 15 -99 -16 -78 -16Z", "#fff68d", 2.5);
      // Bent legs, segmented gauntlets and oversized boots.
      s(
        "M-17 45L-43 52 -54 43Q-67 44 -65 59L-55 71Q-42 77 -14 62L-8 57M5 48L22 61Q15 78 31 77L54 76Q56 61 39 61L24 42Z",
        metal
      );
      p("M-61 52L-51 62 -39 59M31 66L45 69", null, silver, 3);
      s("M-30 10L-33 53Q-10 63 24 55L22 12Z", "#f7f6e9");
      p("M-30 18L-17 23 -16 54 -30 50Z", "#b5b2b8");
      p("M-11 29H-3V23H5V29H13V36H5V43H-3V36H-11Z", col);
      s("M-32 44Q-8 49 24 43L26 51Q-4 57 -33 52Z", col, 2);
      s("M18 21Q38 14 44 29L33 41 19 36Z", metal);
      at(50, 28, 1, [0.34, 1.05, 0.56, 0.51][spell], () => {
        s("M-7 -6L-10 -63 0 -82 9 -62 7 -6Z", "#f1f3f4", 3);
        p("M0 -78L7 -62 5 -6H0Z", "#838794");
        r(-18, -9, 36, 9, 3, "#8e8992", k, 3);
        d(0, 19, 6, "#cdb165", k, 2);
        d(0, 7, 12, metal, k, 3);
        p("M-7 3L3 5M-7 9L2 11", null, k, 1.6);
      });
      // Round colored helm, notched white face, circular ear hinge.
      at(0, -24, 1, [0.04, -0.05, -0.23, 0.1][spell], () => {
        const helm = "M-45 27L-48 -7Q-50 -44 -11 -49Q35 -55 43 -25L47 24Q45 39 18 41L-24 42Q-43 41 -45 27Z";
        s(helm, col, 4);
        p("M-42 -21Q-37 -43 -5 -45Q-30 -35 -29 -11L-23 37Q-40 40 -42 21Z", dark);
        p("M-29 -34Q-9 -52 21 -40", null, "#ffffff96", 3.4);
        s(
          "M-13 -39L8 -26 28 -43 26 0 45 -6 46 23 28 20 31 39 -9 41 -11 21 -35 30 -29 12 -39 -3 -11 2Z",
          "#fffef3",
          1.7
        );
        p("M-28 21L-12 15 -8 18 -6 37 27 36 28 39 -8 41 -10 20 -30 27Z", "#c9c6c6");
        d(-40, 22, 10, dark, k, 3, 12);
        d(-38, 21, 7, col, k, 1.6, 10);
        if (spell === 1) {
          for (const a of [-8, 31]) {
            d(a, 7, 17, white, k, 2.2);
            d(a + 1, 6, 2, k);
          }
          s("M-8 27L28 25 24 35 -5 34Z", k, 1);
          p("M1 33Q5 27 18 33Z", "#fd837a");
        } else {
          for (const a of [-6, 30]) d(a, 9, 5.8, "#09080b");
          p(spell === 2 ? "M0 31Q10 25 20 31" : "M-2 29L21 28 23 30", null, k, 2);
        }
      });
      s("M-35 20Q-55 20 -56 38L-40 44 -22 29Z", metal);
      at(-41, 42, 0.86, -0.22, () => {
        s("M-26 -20Q1 -30 25 -18L22 12Q18 25 0 33Q-16 26 -23 11Z", col, 3.6);
        p("M-22 -13Q0 -21 20 -14L16 6Q13 18 0 25Q-15 16 -17 6Z", "#fffdf4");
        p("M-5 -16H5V-4H18V5H5V22H-5V5H-18V-4H-5Z", col);
      });
    });
  }
  knight(123, 96, 1.03, -0.12, "#ff8610", "#bb4209", 0);
  knight(431, 100, 0.91, -0.21, "#368bfa", "#164caf", 1);
  knight(601, 90, 0.94, 0.05, "#75d72c", "#308620", 2);
  knight(901, 95, 1.04, -0.06, "#ff2727", "#ac0924", 3);
  for (const x of [297, 724])
    at(x, 143, 0.72, 0, () => {
      d(0, 0, 31, "#fff4d8", ink, 5);
      p("M-17 -8L-4 3M-4 -8L-17 3M6 -8L18 3M18 -8L6 3", null, ink, 5);
      r(-14, 12, 28, 7, 3, ink);
    });
}
// Wizard101: Sunbird and Storm Shark
function spellbookCar(c) {
  const { shape: p, dot: d, rect: r, at, star, grad } = drawingTools(c);
  const gold = "#f5b941",
    cream = "#fff2ab",
    brown = "#532523",
    deep = "#180f28";
  grad("#100e37", "#492779", "#120d31");
  for (let i = 0; i < 117; i++) {
    const x = (i * 79) % 1024,
      y = (i * 47) % 186;
    if (i % 8 === 0) star(x, y, 4 + (i % 6), cream);
    else d(x, y, 1 + (i % 2), "#c5a0ff");
  }
  function txt(t, x, y, size, f = cream, edge = brown) {
    c.font = "bold " + size + "px Georgia";
    c.textAlign = "center";
    c.strokeStyle = edge;
    c.lineWidth = 2.6;
    c.strokeText(t, x, y);
    c.fillStyle = f;
    c.fillText(t, x, y);
  }
  const cols = ["#b92517", "#2577ae", "#6832a5", "#905733", "#144e9e", "#197643", "#363042"];
  function seal(x, y, s, id) {
    at(x, y, s, 0, () => {
      d(0, 0, 21, deep, gold, 2);
      d(0, 0, 18, cols[id], brown, 1);
      if (id === 0)
        p(
          "M-2 15Q-19 11 -9 -6Q-10 3 -6 0Q2 -6 -2 -16Q9 -11 7 0L12 -5Q17 12 4 14Q11 6 3 1Q4 9 -2 9Z",
          "#ff9d0e",
          "#ffe72b",
          1.8
        );
      if (id === 1)
        for (let j = 0; j < 6; j++)
          at(0, 0, 1, (j * Math.PI) / 3, () => p("M0 0V-15M-4 -11L0 -7 4 -11", null, "#bfffff", 2.6));
      if (id === 2) {
        p("M-15 -3Q-16 -9 -10 -9Q-5 -17 2 -11Q10 -13 10 -8Q18 -7 14 -2Z", "#bc6fe8", cream, 1.5);
        p("M-3 -4L-8 6 -2 5 -4 16 9 1 3 2 7 -4Z", "#ffe131");
      }
      if (id === 3) {
        p("M0 -13V13M-11 13H11M-12 -6H12M-12 -6L-17 4H-7ZM12 -6L7 4H17Z", null, cream, 2);
        d(0, -10, 3, cream);
      }
      if (id === 4) {
        p("M0 -15L16 10H-16Z", null, "#ffd235", 3);
        d(0, 3, 9, "#ffdb3e", deep, 1, 4);
        d(0, 3, 3, deep);
      }
      if (id === 5) {
        p("M-9 8Q-15 -5 13 -14Q15 13 -6 11Z", "#9de441", cream, 1.5);
        p("M-13 15L8 -8M-4 5L-4 -3M0 1H7", null, "#285929", 2);
      }
      if (id === 6) {
        p("M-8 5C-24 -20 23 -20 8 5L6 12H-6Z", "#fff9dc");
        for (const a of [-5, 5]) d(a, -2, 3.6, deep);
        p("M-2 6L0 1 2 6Z", deep);
      }
    });
  }
  // Spell card illustrations
  function bird() {
    const shade = c.createLinearGradient(-28, -30, 26, 40);
    shade.addColorStop(0, "#fff376");
    shade.addColorStop(0.5, "#ffdc22");
    shade.addColorStop(1, "#dd690b");
    r(-52, -44, 104, 88, 0, "#a71c12");
    for (let i = 0; i < 7; i++) at(0, 5, 1, i * 0.86, () => p("M0 0L-13 -70 14 -48Z", "#eb3920"));
    const outline = "#65220f";
    p("M20 29Q25 1 45 -24L50 -39 51 31 27 45Z", "#cb7626", outline, 2);
    for (let j = 0; j < 4; j++)
      at(24 + j * 6, 30 - j * 6, 1, 0.37, () => p("M0 0Q-8 -12 -1 -35Q9 -18 0 0Z", "#ffdc66", "#8e4c16", 1));
    p(
      "M-50 48Q-36 10 -14 6L-20 -10 -11 -19 -4 -40 0 -27 9 -52 13 -33 26 -49 20 -25 37 -39Q34 -21 18 -9L11 8Q4 26 18 49H-12Q-12 26 -20 23Q-33 28 -38 48Z",
      shade,
      outline,
      2
    );
    p("M-20 0Q-8 -7 -1 -26L0 -16 15 -38 11 -22 29 -36 18 -11 25 -16 11 7 3 13 -6 7Z", "#ef3015");
    p("M-17 1Q-5 11 10 5L6 13 -8 16Z", "#971910");
    p("M-15 4Q-2 11 8 8L-1 16 0 26 -15 14Z", "#ffaf18", outline, 1.4);
    p("M-16 0Q-1 6 3 12Q-28 10 -39 47L-48 48Q-44 12 -16 0Z", "#ffef4e", outline, 2);
    p("M-43 38Q-32 13 -1 11Q-28 17 -36 45Z", "#d18c22");
    p("M-17 0Q-9 -12 1 -13Q-3 0 -10 2Z", "#fffcd1", outline, 1.6);
    d(-10, -4, 3.8, "#132520");
    d(-9, -5, 1, white);
    p("M-21 -2L4 -19 -3 -11 -15 -3Z", "#f5c51b", outline, 1.2);
    p("M-31 20L-26 16M-1 25L4 34", null, "#ad5721", 1.6);
  }
  function shark() {
    const bg = c.createRadialGradient(-7, 0, 4, -7, 0, 62);
    bg.addColorStop(0, "#faeac0");
    bg.addColorStop(1, "#b89155");
    r(-55, -46, 110, 92, 0, bg);
    for (let i = 0; i < 3; i++) d(-5, 0, 19 + i * 17, null, "#87612540", 3);
    const skin = c.createLinearGradient(0, -30, 5, 24);
    skin.addColorStop(0, "#4c5f91");
    skin.addColorStop(0.48, "#91a7cf");
    skin.addColorStop(0.72, "#748e9a");
    skin.addColorStop(1, "#adb582");
    p("M-50 13Q-42 2 -15 -11Q9 -25 54 -35L55 34Q28 24 14 35L-16 25Q-44 22 -50 13Z", skin, "#211d21", 2);
    p("M-48 14Q-28 19 -7 12Q20 5 35 13L56 19V33Q25 23 13 34L-24 23Z", "#e0dba5");
    p("M-31 22Q9 8 35 14L17 31 -7 26Z", "#301e17", "#282017", 1.5);
    p("M-21 22Q5 13 28 16L9 26Z", "#aa4830");
    for (let i = 0; i < 10; i++) {
      let x = -23 + i * 5.6,
        y = 15 + Math.pow((x - 23) / 18, 2);
      poly(c, "#fff1c0", [
        [x, y],
        [x + 5, y - 1],
        [x + 4, y + 4 + (i % 3)],
      ]);
    }
    for (let i = 0; i < 7; i++) {
      let x = -12 + i * 5.7,
        y = 29 - Math.abs(x - 6) * 0.36;
      poly(c, "#fff4cd", [
        [x, y],
        [x + 4, y],
        [x + 1, y - 5],
      ]);
    }
    p("M-14 0Q-6 -7 1 -6Q-4 4 -14 0Z", white, ink, 1.3);
    d(-6, -3, 2.6, ink);
    p("M-18 0Q-8 -9 4 -10M-42 12L-38 11", null, "#202332", 1.7);
    for (let i = 0; i < 3; i++)
      at(31 + i * 6, -5 - i, 1, -0.12, () => p("M-2 -10Q4 1 0 13L-1 1Z", "#344144", "#273240", 0.7));
    for (const x of [27, 36, 46]) at(x, -4, 0.74, 0.04, () => p("M0 -14L-4 -2 0 -4 -1 11 5 -6 1 -3Z", "#fbf582"));
  }
  function card(x, y, t, id, name, acc, hit, draw) {
    at(x, y, 1, t, () => {
      const col = cols[id];
      r(-60, -82, 120, 164, 6, "#3f1e18", "#120b24", 3);
      r(-57, -79, 114, 158, 4, col, "#e6a844", 2);
      r(-51, -53, 102, 84, 2, id === 0 ? "#df350d" : "#562ba2", brown, 3);
      c.save();
      c.beginPath();
      c.rect(-50, -52, 100, 82);
      c.clip();
      at(0, -10, 1, 0, draw);
      c.restore();
      r(-51, 33, 102, 40, 1, "#f3d699", brown, 2);
      txt(name, 0, -59, id === 0 ? 19 : 16, "#fff469");
      p("M-57 -54H-28L-44 -25Z", "#241b42", gold, 1.5);
      txt("3", -43, -38, 17);
      seal(44, -41, 0.68, id);
      d(-44, 29, 15, "#252448", gold, 1.5);
      txt(acc, -44, 33, 12);
      r(32, 17, 24, 23, 1, "#ffe79d", brown, 2);
      p("M37 35L50 21M38 27L44 33", null, brown, 2.8);
      txt(hit, -10, 59, 18, "#5b251e", "#f3d699");
      seal(37, 53, 0.46, id);
    });
  }
  // Oversized illustrated cards on the ends, smaller medallions along the page edges.
  for (const [x, t] of [
    [44, -0.25],
    [188, 0.21],
    [837, -0.23],
    [977, 0.22],
  ])
    at(x, 111, 0.84, t, () => {
      r(-47, -80, 94, 160, 6, "#792027", gold, 3);
      r(-39, -72, 78, 144, 4, "#412558", cream, 2);
      for (let j = 0; j < 12; j++) at(0, 0, 1, (j * Math.PI) / 6, () => p("M0 -57L10 -25 -10 -25Z", gold));
      d(0, 0, 28, "#2f1851", gold, 3);
      star(0, 0, 19, cream);
    });
  for (const s of [-1, 1]) {
    c.save();
    c.translate(512, 0);
    c.scale(s, 1);
    p("M0 155Q120 19 273 135Q334 193 411 144", null, "#9e54eb", 5);
    p("M0 160Q120 25 273 141Q334 199 411 150", null, "#ffd16c", 2);
    p("M0 129L117 84 162 141 16 174H0Z", "#80262c", "#ffc841", 5);
    p("M0 125Q46 88 112 77L153 135Q60 138 0 161Z", "#c78a45", brown, 3);
    for (let j = 0; j < 3; j++)
      at(-j * 3, -j * 3, 1, 0, () =>
        p("M0 128Q42 86 110 77L151 131Q64 127 0 155Z", j === 2 ? "#fff4b8" : "#ffe1a0", "#b7702a", 1.7)
      );
    for (let j = 0; j < 5; j++) p("M15 " + (123 + j * 5) + "q27 -25 " + (72 + j * 5) + " -37", null, "#99522e", 1.6);
    p("M118 143L139 131 149 147 129 151Z", gold);
    c.restore();
  }
  card(114, 95, -0.09, 0, "Sunbird", "75%", "295-355", bird);
  card(911, 95, 0.09, 2, "Storm Shark", "70%", "375-435", shark);
  for (let i = 0; i < 7; i++) seal(374 + i * 46, 147 + 15 * Math.sin((i * Math.PI) / 6), 0.94, i);
  for (const s of [-1, 1])
    for (let j = 0; j < 6; j++)
      d(512 + s * (192 + j * 17), 157 - 16 * Math.sin(j * 0.56), 6, j % 3 === 0 ? white : "#ffdf4f", "#805126", 1.4);
  spellLight(c, false);
}
function spellLight(c, night) {
  const { shape: p, star, at } = drawingTools(c);
  c.save();
  c.globalCompositeOperation = "lighter";
  const halo = (x, y, r, col) => {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, "#00000000");
    ell(c, g, x, y, r, r);
  };
  halo(512, 105, night ? 81 : 54, night ? "#ff9e3880" : "#ffbf5477");
  for (const x of [114, 911])
    halo(
      x,
      86,
      night ? 89 : 60,
      night ? (x === 114 ? "#ff88264d" : "#9c82ff55") : x === 114 ? "#ff610032" : "#8855ff55"
    );
  c.shadowBlur = night ? 14 : 8;
  c.shadowColor = "#ff9515";
  const spiral = "M512 127C495 101 576 113 566 57C554 1 442 15 463 76C479 123 559 79 529 49C510 32 482 60 507 67";
  p(spiral, null, "#d67310", 9);
  p(spiral, null, "#fff2a4", 3.6);
  for (const [x, y, s] of [
    [437, 49, 12],
    [591, 29, 9],
    [606, 67, 10],
    [453, 91, 6],
    [541, 14, 6],
    [396, 64, 7],
    [528, 107, 6],
    [511, 63, 7],
    [176, 38, 6],
    [846, 74, 6],
  ])
    star(x, y, s, "#ffe8a0");
  if (night) {
    for (let j = 0; j < 7; j++) {
      const x = 374 + j * 46,
        y = 147 + 15 * Math.sin((j * Math.PI) / 6);
      halo(x, y, 20, "#ffdc7455");
    }
    for (const s of [-1, 1]) {
      c.save();
      c.translate(512, 0);
      c.scale(s, 1);
      p("M0 124Q42 78 104 71L143 125Q56 121 0 150Z", "#ffa43439", "#ffd76c", 1.5);
      c.restore();
    }
  }
  c.restore();
}

const designs = {
  hotdog: { covered: windowsAt.map(([x]) => x) },
  ice: { paint: icebergCar, covered: [121, 464, 575, 828, 928] },
  castle: { paint: knightsCar, covered: [19, 121, 353, 464, 575, 828, 928] },
  spiral: { paint: spellbookCar, glow: c => spellLight(c, true), covered: [19, 121, 353, 464, 575, 828, 928] },
  windows: { paint: windowsCar, covered: [121, 353, 464, 575, 828] },
  discord: { paint: discordCar, covered: [19, 121, 353, 464, 575, 828, 928] },
  missing: { paint: missingCar, covered: [19, 121, 464, 575, 828, 928] },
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
export function paintLivery(c, name, season, number, panel) {
  const { paint, covered } = designs[name];
  c.save(); c.beginPath(); c.rect(0, 0, 1024, 192); c.clip();
  (panel ?? paint)(c, season);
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
export function paintGlow(c, name, season, panel) {
  const { paint, covered } = designs[name];
  c.fillStyle = "#000"; c.fillRect(0, 0, 1024, 192);
  c.save(); c.beginPath(); c.rect(0, 0, 1024, 192); c.clip();
  (panel ?? paint)(c, season);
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
  // Add the spell light after dimming the vinyl and painting the cabin.
  designs[name].glow?.(c);
}

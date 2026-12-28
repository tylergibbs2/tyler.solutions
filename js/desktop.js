// The desktop on the old computer: a pixel wallpaper, an icon for each project
// and a small moving preview of whichever one is selected.
const dialog = document.querySelector("dialog");
const section = dialog.querySelector("#projects");
const links = [...section.querySelectorAll("a[data-app]")];
const demo = section.querySelector(".preview canvas");
const clock = section.querySelector("time");
const [coyote, mouse] = ["coyote", "mouse"].map((name) => {
  const image = new Image();
  image.src = "projects/sim/img/" + name + ".png";
  return image;
});

const glyphs = {
  A: "010101111101101", C: "011100100100011", D: "110101101101110", E: "111100110100111",
  G: "011100101101011", H: "101101111101101", I: "111010010010111", L: "100100100100111",
  N: "110101101101101", O: "010101101101010", P: "110101110100100", R: "110101110101101",
  S: "011100010001110", T: "111010010010010", W: "101101111111101",
};
// Everything is drawn on a whole-pixel grid and scaled up without smoothing.
const brush = (c) => (color, x, y, w = 1, h = 1) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const letter = (px, ch, color, x, y, size = 1) => [...glyphs[ch]].forEach((on, i) => {
  if (on === "1") px(color, x + (i % 3) * size, y + Math.floor(i / 3) * size, size, size);
});
const word = (px, text, color, x, y, size = 1) =>
  [...text].forEach((ch, i) => letter(px, ch, color, x + i * 4 * size, y, size));
const ease = (t) => t * t * (3 - 2 * t);
// A character for a poster, 14 wide from the hair down.
function hero(px, x, y, { hair, dark, eyes, look }, blink) {
  if (look === "long") px(dark, x, y + 4, 14, 15);
  if (look === "tails") px(dark, x - 2, y + 4, 3, 11), px(dark, x + 13, y + 4, 3, 11);
  px(hair, x + 1, y + 1, 12, 9);
  if (look === "spiky") for (const [dx, dy] of [[0, 0], [3, -2], [6, -3], [9, -2], [12, 0]]) px(hair, x + dx, y + dy, 2, 4);
  if (look === "ears") for (const dx of [1, 10]) px(hair, x + dx, y - 3, 3, 4), px("#f7b7c0", x + dx + 1, y - 2, 1, 2);
  px("#ffe0c4", x + 2, y + 5, 10, 8);
  px(hair, x + 2, y + 4, 10, 2);
  for (const dx of [2, 5, 8, 11]) px(hair, x + dx, y + 6);
  for (const dx of [3, 9]) {
    if (blink) px("#5a3340", x + dx, y + 10, 2);
    else px(eyes, x + dx, y + 8, 2, 4), px("#ffffff", x + dx, y + 8), px("#231a2c", x + dx + 1, y + 9, 1, 2);
  }
  px("#d9727a", x + 6, y + 12, 2);
  px("#f3a9a0", x + 2, y + 11), px("#f3a9a0", x + 11, y + 11);
}
const cast = [
  { hair: "#f07ba6", dark: "#c9527f", eyes: "#3f8fd0", look: "tails", sky: "#5b4aa8", glow: "#7b68cc", coat: "#f4f0ff" },
  { hair: "#f2c94a", dark: "#c99a24", eyes: "#2f9a6a", look: "spiky", sky: "#d8553f", glow: "#ee7c50", coat: "#2c3c6c" },
  { hair: "#5a6fd8", dark: "#3c4ca6", eyes: "#c8486a", look: "long", sky: "#2f9f9a", glow: "#55c2b4", coat: "#fbe9c8" },
  { hair: "#8a5638", dark: "#643a24", eyes: "#d8952a", look: "ears", sky: "#e8a83c", glow: "#f6c866", coat: "#4a7a58" },
];
const books = ["#c8493f", "#2f8f8a", "#e2aa3c", "#4f6fae", "#7a5a97", "#5d8a4e"];

function bike(px, x, y, color, turn) {
  for (const dx of [0, 13]) {
    for (const [a, b] of [[2, 0], [3, 0], [4, 0], [1, 1], [5, 1], [0, 2], [6, 2], [0, 3], [6, 3],
      [0, 4], [6, 4], [1, 5], [5, 5], [2, 6], [3, 6], [4, 6]]) px("#1d2a3c", x + dx + a, y + b);
    px("#8ea1b2", x + dx + 3 + [1, 0, -1, 0][turn], y + 3 + [0, 1, 0, -1][turn]);
  }
  for (let i = 0; i < 8; i++) px(color, x + 4 + i, y + 3 - (i > 4 ? i - 4 : 0) + (i < 3 ? 0 : 0), 2, 2);
  px(color, x + 6, y - 3, 1, 6);
  px(color, x + 14, y - 4, 2, 7);
  px("#1d2a3c", x + 4, y - 4, 5);
  px("#1d2a3c", x + 12, y - 5, 4);
}

// Each preview is 128 by 72 and takes the time in seconds.
const demos = {
  tsundoku(px, t) {
    // Shows on the go. New episodes turn up on the feed and download in turn.
    px("#333339", 0, 0, 128, 72);
    px("#232328", 0, 0, 20, 72);
    const beat = Math.floor(t * 3) % 4;
    px("#f08a2c", 4, 5, 12, 12);
    px("#ffffff", 6, 13, 2, 2);
    if (beat > 0) px("#ffffff", 6, 10, 3, 1), px("#ffffff", 9, 11, 1, 1), px("#ffffff", 10, 12, 1, 3);
    if (beat > 1) px("#ffffff", 6, 7, 4, 1), px("#ffffff", 10, 8, 2, 1), px("#ffffff", 12, 10, 1, 1), px("#ffffff", 13, 11, 1, 4);
    for (let i = 0; i < 4; i++) px(i ? "#55555e" : "#4a5fd0", 3, 24 + i * 7, i ? 11 - (i % 2) * 3 : 14, i ? 2 : 4);
    const step = t * 0.55, active = Math.floor(step) % 4;
    cast.forEach((who, i) => {
      const x = 23 + i * 26;
      const done = i < active, busy = i === active;
      const got = done ? 1 : busy ? Math.min(1, (step % 1) * 1.35) : 0;
      px("#1b1b20", x, 5, 24, 62);
      px(who.sky, x, 5, 24, 42);
      px(who.glow, x + 3, 13, 18, 26), px(who.glow, x + 6, 10, 12, 32);
      px(who.coat, x + 5, 36, 14, 11), px("#ffe0c4", x + 10, 34, 4, 3);
      hero(px, x + 5, 20 - (busy ? Math.floor(t * 4) % 2 : 0), who, (t + i * 0.9) % 3.1 < 0.18);
      px("#45c08a", x + 13, 7, 9, 4), px("#e6fff2", x + 15, 9, 5);
      px("#f2f0ea", x + 3, 50, 14 - (i % 2) * 3, 2);
      px("#4a4a54", x + 3, 60, 18, 3);
      px(got === 1 ? "#45c08a" : "#4aa0ee", x + 3, 60, 18 * got, 3);
      if (got === 1) for (const [a, b] of [[0, 2], [1, 3], [2, 2], [3, 1], [4, 0]]) px("#45c08a", x + 3 + a, 54 + b, 1, 2);
      else if (busy) for (const [a, b, w] of [[1, 0, 2], [0, 2, 4], [1, 3, 2]])
        px("#4aa0ee", x + 3 + a, 54 + b + (Math.floor(t * 5) % 2), w, a ? 2 - (b > 2) : 1);
    });
  },
  divvy(px, t) {
    px("#d8eef8", 0, 0, 128, 72);
    // The shape of a day: a morning rush and a bigger one after work.
    for (let i = 0; i < 20; i++) {
      const height = 6 + 20 * Math.exp(-((i - 5) ** 2) / 4) + 36 * Math.exp(-((i - 13.5) ** 2) / 9);
      const h = height * ease(Math.max(0, Math.min(1, (t % 9) * 1.4 - i * 0.07)));
      px(i === 13 || i === 14 ? "#e2803c" : "#41a5d8", 5 + i * 6, 56 - h, 4, h);
    }
    px("#33475c", 0, 56, 128, 1);
    px("#8c98a4", 0, 57, 128, 15);
    for (let i = 0; i < 8; i++) px("#f2efe2", ((i * 18 - t * 26) % 144 + 144) % 144 - 10, 68, 8);
    bike(px, 50, 60, "#2589bd", Math.floor(t * 8) % 4);
  },
  wordhunt(px, t) {
    px("#23503f", 0, 0, 128, 72);
    const board = ["TRAI", "SLON", "EWPD", "CHIG"];
    const finds = [["TRAIN", [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]]], ["POLE", [[2, 2], [2, 1], [1, 1], [0, 2]]],
      ["WHIP", [[1, 2], [1, 3], [2, 3], [2, 2]]], ["LOW", [[1, 1], [2, 1], [1, 2]]]];
    const [text, path] = finds[Math.floor(t / 2.6) % finds.length];
    const shown = Math.min(path.length, Math.floor((t % 2.6) * 4) + 1);
    board.forEach((row, y) => [...row].forEach((ch, x) => {
      const on = path.slice(0, shown).some(([a, b]) => a === x && b === y);
      px("#173a2d", 8 + x * 16, 6 + y * 16, 14, 14);
      px(on ? "#ffd257" : "#ecdcb4", 8 + x * 16, 5 + y * 16, 14, 13);
      letter(px, ch, "#3a2c20", 12 + x * 16, 7 + y * 16, 2);
    }));
    for (let i = 1; i < shown; i++)
      for (let k = 0; k <= 8; k++) {
        const [ax, ay] = path[i - 1], [bx, by] = path[i];
        px("#e2553c", 14 + (ax + (bx - ax) * k / 8) * 16, 11 + (ay + (by - ay) * k / 8) * 16, 2, 2);
      }
    word(px, text.slice(0, shown), "#ffd257", 79, 14, 2);
    finds.forEach(([found], i) => i < Math.floor(t / 2.6) % finds.length &&
      word(px, found, "#8fc4a4", 80, 32 + i * 9));
  },
  anagrams(px, t) {
    px("#6a3550", 0, 0, 128, 72);
    for (let i = 0; i < 9; i++) px("#733c58", i * 16, 0, 8, 72);
    const words = ["STONE", "NOTES", "ONSET", "TONES"];
    const at = Math.floor(t / 2), from = words[at % 4], to = words[(at + 1) % 4];
    const move = ease(Math.max(0, Math.min(1, (t % 2) * 1.6 - 1.2)));
    [..."STONE"].forEach((ch) => {
      const a = from.indexOf(ch), b = to.indexOf(ch);
      const x = 9 + (a + (b - a) * move) * 23;
      const y = 26 - Math.sign(b - a) * 15 * Math.sin(Math.PI * move);
      px("#3c1c2e", x, y + 2, 19, 20);
      px("#f3e2b8", x, y, 19, 19);
      letter(px, ch, "#3a2c20", x + 5, y + 2, 3);
    });
    words.forEach((_, i) => px(i === at % 4 ? "#ffd257" : "#9c5d7c", 54 + i * 6, 62, 3, 3));
  },
  battle(px, t) {
    // The storm closes in until one is left.
    const phase = (t % 8) / 8, r = 52 - 40 * ease(Math.min(1, phase * 1.25));
    px("#59448c", 0, 0, 128, 72);
    for (let y = 0; y < 72; y += 2) {
      const half = Math.sqrt(Math.max(0, r * r - (y - 36) ** 2)) * 1.25;
      if (half) px("#c9b6ff", 62 - half, y, half * 2 + 4, 2), px((y >> 2) % 2 ? "#6fb552" : "#68ac4c", 64 - half, y, half * 2, 2);
    }
    for (let i = 0; i < 26; i++) {
      const x = (i * 53 + t * 40) % 140 - 6, y = (i * 37 + t * 70) % 80 - 4;
      if (Math.hypot((x - 64) / 1.25, y - 36) > r) px("#8f7ac4", x, y, 1, 4);
    }
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4, d = i * 4.6;
      if (d > r - 3 || (i && phase > 0.86)) continue;
      const x = 62 + Math.cos(a) * d * 1.2 + Math.sin(t * 2 + i) * 2, y = 30 + Math.sin(a) * d;
      px("#00000033", x - 1, y + 9, 6);
      px(books[i % 6], x, y + 4, 4, 4);
      px("#f0c8a4", x, y + 1, 4, 3);
      px("#5a3a28", x, y, 4, 1);
      if (!i && phase > 0.86) for (const [cx, h] of [[-1, 3], [1, 2], [3, 3], [5, 3]]) px("#ffd23f", x + cx - 1, y - h - 1, 2, h);
    }
  },
  sim(px, t, c) {
    px("#bfe3ea", 0, 0, 128, 40);
    px("#7fb55c", 0, 30, 128, 12);
    for (let i = 0; i < 16; i++) px("#5f9a45", ((i * 9 - t * 30) % 140 + 140) % 140 - 6, 33 + (i % 3) * 3, 2, 2);
    const hop = Math.abs(Math.sin(t * 9)) * 3;
    if (mouse.naturalWidth) c.drawImage(mouse, 84 + Math.round(5 * Math.sin(t * 1.3)), Math.round(18 - hop), 18, 18);
    if (coyote.naturalWidth) c.drawImage(coyote, 26 + Math.round(9 * Math.sin(t * 1.3 + 1)), Math.round(7 - hop / 2), 28, 28);
    px("#1d2733", 0, 42, 128, 30);
    for (let i = 1; i < 4; i++) px("#2b3847", 0, 42 + i * 8, 128);
    // Mice boom, coyotes follow, and round it goes.
    for (let x = 0; x < 128; x++) {
      const p = (x + t * 14) * 0.09;
      px("#e8dcc0", x, 56 - 9 * Math.sin(p) - 2 * Math.sin(2 * p), 1, 2);
      px("#e2803c", x, 60 - 7 * Math.sin(p - 1.3), 1, 2);
    }
  },
  roguelike(px, t) {
    px("#241b2c", 0, 0, 128, 72);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++)
      px((x + y) % 3 ? "#2e2338" : "#352a42", x * 16 - (y % 2) * 8, y * 10, 15, 9);
    px("#5b4a48", 0, 54, 128, 18);
    for (let i = 0; i < 20; i++) px("#6c5a55", (i * 29) % 128, 56 + (i * 7) % 14, 4, 1);
    // A way down to the next floor
    px("#120c18", 102, 58, 18, 10);
    for (let i = 0; i < 4; i++) px("#a8743f", 106, 57 + i * 3, 10);
    px("#c18a4c", 105, 55, 2, 13), px("#c18a4c", 115, 55, 2, 13);
    for (const [x, glow] of [[20, 0], [84, 2]]) {
      px("#7a5230", x, 24, 3, 8);
      px("#ff9d3c", x - 1, 19 + (Math.floor(t * 8 + glow) % 2), 5, 5);
      px("#ffe07a", x, 21, 3, 3);
    }
    const beat = t % 1.6, swing = beat < 0.35;
    const x = 42;
    px("#00000044", x - 1, 63, 12, 2);
    px("#3f5f9a", x + 1, 53, 8, 7), px("#2c3c5c", x + 1, 60, 3, 4), px("#2c3c5c", x + 6, 60, 3, 4);
    px("#f0c8a4", x + 1, 45, 8, 8), px("#6a4128", x, 42, 10, 5), px("#1c1620", x + 7, 48, 1, 2);
    if (swing) for (let i = 0; i < 12; i++) px(i < 3 ? "#8a5a34" : "#dfe8f2", x + 10 + i, 56 - Math.round(i * 0.3), 1, 2);
    else for (let i = 0; i < 12; i++) px(i < 3 ? "#8a5a34" : "#dfe8f2", x + 10 + Math.round(i * 0.45), 54 - i, 2, 1);
    for (const [k, color, dark] of [[0, "#6fd05a", "#469a3a"], [1, "#58b8e8", "#3584b4"]]) {
      const hop = Math.abs(Math.sin(t * 3.9 + k * 1.4)) * 7, hurt = !k && swing;
      const sx = 66 + k * 18 + (hurt ? 4 : 0), y = 56 - hop;
      px("#00000044", sx, 64, 12, 2);
      px(dark, sx, y + 3, 12, 5), px(hurt ? "#ffffff" : color, sx + 1, y, 10, 7);
      px("#1c1620", sx + 3, y + 3, 1, 2), px("#1c1620", sx + 8, y + 3, 1, 2);
    }
    for (let i = 0; i < 4; i++) {
      const color = i < 3 ? "#e8485a" : "#57424e", hx = 5 + i * 9;
      px(color, hx, 5, 3, 3), px(color, hx + 4, 5, 3, 3), px(color, hx, 7, 7, 2), px(color, hx + 1, 9, 5), px(color, hx + 2, 10, 3), px(color, hx + 3, 11);
    }
  },
};

// Icons are 16 by 16.
const icons = {
  tsundoku(px) {
    px("#5b4aa8", 0, 0, 16, 16);
    px("#7b68cc", 2, 2, 12, 12);
    px("#c9527f", 0, 6, 2, 9), px("#c9527f", 14, 6, 2, 9);
    hero(px, 1, 1, { ...cast[0], look: "" }, false);
    px(cast[0].coat, 3, 15, 10, 1);
  },
  divvy(px) {
    px("#f7fbfd", 1, 1, 14, 14);
    [[3, 4], [6, 7], [9, 10], [12, 6]].forEach(([x, h], i) => px(i === 2 ? "#e2803c" : "#3a9fd4", x, 14 - h, 2, h));
    px("#33475c", 1, 14, 14), px("#33475c", 1, 1, 1, 14);
  },
  wordhunt(px) {
    for (let i = 0; i < 9; i++) {
      const x = 1 + (i % 3) * 5, y = 1 + Math.floor(i / 3) * 5;
      px([0, 4, 5].includes(i) ? "#f5b93a" : "#2f7a5c", x, y, 4, 4);
    }
    for (const [x, y] of [[3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 7], [9, 7], [10, 7], [11, 7], [12, 7]]) px("#d8452f", x, y, 1, 1);
  },
  anagrams(px) {
    px("#7d3f5e", 1, 1, 9, 9), px("#f3dfae", 1, 1, 8, 8), letter(px, "A", "#3a2c20", 3, 2);
    px("#7d3f5e", 6, 6, 10, 10), px("#ffd257", 6, 6, 9, 9), letter(px, "N", "#3a2c20", 9, 8);
  },
  battle(px) {
    for (const [x, y, h] of [[1, 4, 8], [4, 7, 5], [6, 3, 9], [9, 3, 9], [11, 7, 5], [13, 4, 8]]) px("#f2b92e", x, y, 2, h);
    px("#f2b92e", 1, 9, 14, 4), px("#c98a1c", 1, 12, 14, 2);
    px("#e2485a", 7, 9, 2, 2), px("#3a9fd4", 3, 9, 2, 2), px("#58b06a", 11, 9, 2, 2);
  },
  sim(px) {
    const colors = { b: "#7d4a22", d: "#573014", t: "#edc094", y: "#f6e04e", n: "#1c1216" };
    [
      "..bb........bb..", ".bbbb......bbbb.", ".bddb......bddb.", ".bddbb....bbddb.",
      "..bdbbbbbbbbdb..", "...bbbbbbbbbb...", "....bbbbbbbb....", "....byybbyyb....",
      "....bynbbnyb....", "...tbbbttbbbt...", ".tttttttttttttt.", "tttttttnnttttttt",
      ".ttttttnnttttttt", "...tttttttttt...", ".....tttttt.....", "......tttt......",
    ].forEach((row, y) => [...row].forEach((k, x) => colors[k] && px(colors[k], x, y)));
  },
  roguelike(px) {
    for (let i = 0; i < 9; i++) px("#dce6f0", 14 - i, 1 + i, 2, 2), px("#8fa2b8", 14 - i, 2 + i, 1, 1);
    for (const [x, y] of [[3, 7], [4, 8], [5, 9], [6, 10], [7, 11]]) px("#d8a83c", x, y, 2, 2);
    px("#7a4a2c", 3, 11, 2, 2), px("#7a4a2c", 1, 13, 2, 2);
  },
};
for (const link of links) {
  const c = link.querySelector("canvas").getContext("2d");
  icons[link.dataset.app](brush(c));
}

// The wallpaper is the view from the window, at 1990s resolution.
{
  const canvas = section.querySelector(".wallpaper");
  const px = brush(canvas.getContext("2d"));
  const { width, height } = canvas;
  const sky = ["#152a52", "#1d3a66", "#275078", "#356a88", "#4d8795", "#74a59f"];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x += 2) {
    const at = (y / height) * 7 + ((x / 2 + y) % 2) * 0.5;
    px(sky[Math.min(5, Math.floor(at))], x, y, 2);
  }
  let state = 77;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) px("#dfeaf2", random() * width, random() * height * 0.4);
  for (const [dy, half] of [[0, 5], [1, 8], [3, 10], [6, 11], [14, 10], [17, 8], [19, 5]])
    px("#f4ecc8", width * 0.84 - half, 18 + dy, half * 2, 20 - dy * 0.9);
  [["#2c5674", 0.42, 40], ["#1f4260", 0.58, 46], ["#142c48", 0.76, 40]].forEach(([color, base, tall], row) => {
    for (let x = -6; x < width;) {
      const w = 10 + random() * 18, h = height * (1 - base) + random() * tall;
      px(color, x, height - h, w, h);
      for (let wy = height - h + 4; wy < height; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4)
        if (random() < 0.1 + row * 0.09) px("#f0c878", wx, wy, 2, 2);
      x += w + random() * 5;
    }
  });
}

let selected = links[0], started = 0, drawn = 0, running = false;
const screen = demo.getContext("2d");
screen.imageSmoothingEnabled = false;
function draw(time) {
  demos[selected.dataset.app](brush(screen), time, screen);
}
function select(link) {
  if (link === selected && link.classList.contains("selected")) return;
  selected.classList.remove("selected");
  selected = link;
  link.classList.add("selected");
  const text = (from, to) => (section.querySelector(to).textContent = link.querySelector(from).textContent);
  text(".name", ".preview h3");
  text(".what", ".preview p");
  section.querySelector(".status b").textContent = link.dataset.kind;
  section.querySelector(".status span").textContent = link.host === location.host
    ? "tyler.solutions" + link.pathname : link.host.replace("www.", "") + link.pathname;
  started = performance.now();
  draw(paused() ? 1.9 : 0);
}
const paused = () => document.body.classList.contains("paused");
function tick(now) {
  running = dialog.open && dialog.dataset.view === "projects" && !document.hidden;
  if (!running) return;
  requestAnimationFrame(tick);
  // Twelve frames a second suits the pixels, and the processor.
  if (now - drawn < 80) return;
  drawn = now;
  clock.textContent = weather.now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (!paused()) draw((now - started) / 1000);
}
function wake() {
  if (!running) requestAnimationFrame(tick);
}
document.addEventListener("inspect", wake);
document.addEventListener("visibilitychange", wake);
for (const link of links) {
  link.addEventListener("pointerenter", () => select(link));
  link.addEventListener("focus", () => select(link));
}
section.addEventListener("keydown", (event) => {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  const at = links.indexOf(document.activeElement);
  if (!step || at < 0) return;
  event.preventDefault();
  links[(at + step + links.length) % links.length].focus();
});
select(selected);

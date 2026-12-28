// The spread left open on the desk: an unfinished to-do list, with a photo strip
// and a sticky note opposite. The writing is part of the page, which is drawn at
// 1024 by 768. The strip and the note are pieces of paper that lie on top of it.
const inkBlue = "#2b3a5c";
let state = 1;
// A fixed sequence, so the page is untidy in the same way every time.
const wobble = (amount) => ((state = (state * 16807) % 2147483647) / 2147483647 - 0.5) * amount;

// Page units: across from the spine, then down from the middle of the page.
// lift is how far the free edge curls up. art is where each piece is drawn on
// the canvas that paintScraps fills.
export const scraps = [
  { x: 0.168, z: -0.225, w: 0.2, h: 0.55, turn: -0.055, lift: 0.012, art: [528, 0, 186, 512] },
  { x: 0.158, z: -0.497, w: 0.13, h: 0.05, turn: 0.05, lift: 0, raise: 0.003, art: [736, 8, 208, 80] },
  { x: 0.335, z: 0.28, w: 0.4, h: 0.4, turn: 0.045, lift: 0.042, art: [0, 0, 512, 512] },
];

function pen(c, width, color, ...points) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x + wobble(3), y + wobble(3));
  c.stroke();
}
function write(c, font, text, x, y, size, color, turn = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.font = "600 " + size + "px " + font;
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  const { width } = c.measureText(text);
  c.restore();
  return width;
}
// Shadows fall toward the reader, longest under an edge that has lifted.
// middle and scale place the page on the canvas being painted.
export function shadeUnder(c, { x, z, w, h, turn, lift }, middle = [512, 384], scale = [697, 680]) {
  for (const [blur, reach, color] of [[5, 0.005, "#4a241299"], [22, lift * 0.8, "#4a241280"]]) {
    c.save();
    c.shadowColor = color;
    c.shadowBlur = (blur * scale[0]) / 697;
    // The shape itself is drawn off the page, and only its shadow lands on it.
    c.shadowOffsetX = 3000;
    c.beginPath();
    for (const [u, v] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      const a = u * w, b = v * h, fall = v > 0 ? reach : 0.002;
      c.lineTo(
        middle[0] + (x + a * Math.cos(turn) - b * Math.sin(turn) + fall * 0.3) * scale[0] - 3000,
        middle[1] + (z + a * Math.sin(turn) + b * Math.cos(turn) + fall) * scale[1],
      );
    }
    c.fill();
    c.restore();
  }
}

export function paintPage(c, font) {
  state = 1;
  // A mug was here.
  c.strokeStyle = "#8a4f2424";
  for (const [r, w, from, to] of [[84, 10, 0.3, 5.7], [80, 4, 0, 7]]) {
    c.lineWidth = w;
    c.beginPath();
    c.ellipse(356, 640, r, r * 0.96, 0.4, from, to);
    c.stroke();
  }
  const title = write(c, font, "to do", 44, 122, 128, inkBlue, -0.03);
  pen(c, 6, inkBlue, [44, 146], [130, 139], [44 + title, 142]);
  [["quit jQuery", true], ["fix 0.1 + 0.2", true], ["start a blog", false]].forEach(([text, done], i) => {
    const y = 254 + i * 100;
    pen(c, 6, inkBlue, [44, y - 40], [86, y - 42], [84, y], [46, y + 1], [44, y - 40]);
    const width = write(c, font, text, 108, y + 4, 80, done ? "#6b7289" : inkBlue, -0.012);
    if (!done) return;
    pen(c, 7, inkBlue, [50, y - 24], [64, y - 6], [98, y - 60]);
    pen(c, 6, inkBlue, [102, y - 16], [102 + width * 0.5, y - 26], [116 + width, y - 21]);
  });
  write(c, font, "(maybe)", 236, 526, 62, inkBlue, -0.05);
  for (const piece of scraps) if (piece.lift) shadeUnder(c, piece);
}

function blank(c, x, color) {
  c.fillStyle = color;
  c.fillRect(x, 0, 512, 512);
}
// The three links, side by side on a canvas 1536 wide.
export function paintNotes(c, font) {
  state = 7;
  blank(c, 0, "#fbdf62");
  write(c, font, "My", 52, 150, 150, inkBlue, -0.03);
  write(c, font, "projects", 44, 292, 150, inkBlue, -0.03);
  // A block arrow, back toward the monitor
  c.fillStyle = inkBlue;
  c.beginPath();
  for (const [x, y] of [[96, 404], [196, 336], [196, 380], [416, 380], [416, 428], [196, 428], [196, 472]])
    c.lineTo(x, y);
  c.fill();

  blank(c, 512, "#b9e08f");
  write(c, font, "GitHub", 566, 182, 158, inkBlue, -0.03);
  // A cat, cut from a few flat pieces
  const cut = (color, ...points) => {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(768 + x, 352 + y);
    c.fill();
  };
  cut(inkBlue, [-104, -112], [-44, -66], [44, -66], [104, -112], [112, 28], [66, 96], [-66, 96], [-112, 28]);
  cut("#b9e08f", [-78, -8], [-44, -26], [44, -26], [78, -8], [78, 34], [46, 66], [-46, 66], [-78, 34]);
  for (const side of [-1, 1])
    cut(inkBlue, [side * 34 - 11, 4], [side * 34 + 11, 4], [side * 34 + 11, 38], [side * 34 - 11, 38]);

  blank(c, 1024, "#93cdee");
  write(c, font, "LinkedIn", 1062, 182, 146, inkBlue, -0.03);
  // Chamfered block with the letters knocked out
  c.fillStyle = inkBlue;
  c.beginPath();
  for (const [x, y] of [[24, 0], [176, 0], [200, 24], [200, 176], [176, 200], [24, 200], [0, 176], [0, 24]])
    c.lineTo(1180 + x, 246 + y);
  c.fill();
  c.fillStyle = "#93cdee";
  c.font = "bold 148px Arial";
  c.fillText("in", 1218, 400);
}

// A print with its white border, 512 by 604, on a canvas that holds two.
export function paintPolaroid(c, photo, slot) {
  c.save();
  c.translate(slot * 512, 0);
  c.fillStyle = "#f6f2e8";
  c.fillRect(0, 0, 512, 604);
  c.fillStyle = "#3a3f4a";
  c.fillRect(32, 32, 448, 448);
  if (photo) c.drawImage(photo, 32, 32, 448, 448);
  c.restore();
}

// A strip of tape stuck over the page's edge, for the way back to be written on.
export function paintTab(c, left, right, top, height, focused) {
  c.save();
  c.beginPath();
  for (const [x, y] of [[left + 5, 0], [right, 0], [right, 1], [left + 2, 1], [left + 7, 0.78],
    [left, 0.55], [left + 6, 0.3]]) c.lineTo(x, top + y * height);
  c.closePath();
  c.shadowColor = "#4a241255";
  c.shadowBlur = 5;
  c.shadowOffsetY = 3;
  c.fillStyle = "#efc27a";
  c.fill();
  c.shadowColor = "transparent";
  if (focused) {
    c.strokeStyle = inkBlue;
    c.lineWidth = 2;
    c.stroke();
  }
  c.restore();
}

export function paintScraps(c, font, [coyote, mouse]) {
  blank(c, 0, "#fbdf62");
  write(c, font, "About", 50, 196, 200, inkBlue, -0.03);
  write(c, font, "me", 56, 366, 200, inkBlue, -0.03);
  pen(c, 15, inkBlue, [268, 314], [350, 316], [446, 304]);
  pen(c, 15, inkBlue, [402, 262], [448, 304], [408, 350]);

  // Photo strip
  c.fillStyle = "#f4f0e6";
  c.fillRect(526, 0, 190, 512);
  [[mouse, "#dcb257", 0], [coyote, "#6b9aa9", 0.12], [mouse, "#c97f68", -0.2]].forEach(([face, backdrop, turn], i) => {
    c.save();
    c.beginPath();
    c.rect(540, 14 + i * 163, 162, 150);
    c.clip();
    c.fillStyle = backdrop;
    c.fillRect(540, 14 + i * 163, 162, 150);
    c.translate(621, 89 + i * 163);
    c.rotate(turn);
    c.imageSmoothingEnabled = false;
    if (face) c.drawImage(face, -68, i === 2 ? -38 : -62, 136, 136);
    // The other one leans into the last frame.
    if (i === 2 && coyote) c.drawImage(coyote, 0, -92, 108, 108);
    c.restore();
  });
  // Masking tape, torn at both ends
  c.fillStyle = "#e3cf9f";
  c.beginPath();
  for (const [x, y] of [[4, 0], [204, 0], [198, 14], [206, 28], [197, 44], [205, 60], [200, 80], [3, 80],
    [10, 62], [1, 46], [9, 30], [2, 14]]) c.lineTo(736 + x, 8 + y);
  c.fill();
}

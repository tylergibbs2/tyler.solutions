// What runs behind the name on the monitor, and in the windows of the towers,
// on Pi Day and Programmer's Day.
const roll = (a, b) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
// Text set straight onto a canvas snaps to whole pixels, which shows when it
// creeps along. So it is written once, on sheets that can slide by any fraction.
function sheet(width, height, write) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d");
  c.textBaseline = "top";
  write(c);
  return canvas;
}

// The digits, by Machin's formula: pi = 16 atan(1/5) - 4 atan(1/239).
function pi(count) {
  const one = 10n ** BigInt(count + 10);
  const atan = (x) => {
    let sum = 0n, term = one / x;
    for (let n = 1n, sign = 1n; term; n += 2n, sign = -sign, term /= x * x) sum += sign * (term / n);
    return sum;
  };
  return String((16n * atan(5n) - 4n * atan(239n)) / 10n ** 10n);
}
let digits = null;
function piRows(c, time) {
  const across = 30, line = 47;
  digits ??= (() => {
    // Whole rows only, so that the end joins the beginning.
    const text = pi(1619), rows = Math.floor(text.length / across);
    return sheet(768, rows * line, (d) => {
      d.font = "bold 36px monospace";
      d.fillStyle = "#4fd6c4";
      for (let row = 0; row < rows; row++) {
        const part = text.slice(row * across, (row + 1) * across);
        d.fillText(row ? part : "3." + part.slice(1, -1), 24, row * line + 5, 724);
      }
    });
  })();
  c.globalAlpha = 0.19;
  const shift = (time * 17) % digits.height;
  c.drawImage(digits, 0, -shift);
  if (digits.height - shift < 468) c.drawImage(digits, 0, digits.height - shift);
}

const signs = "01{}<>=;+*/#$&[]()!?abcdef0123456789";
const wide = 24, tall = 27;
let type = null;
function codeRain(c, time) {
  // Each sign in green, and again below in the pale color of the leading one.
  type ??= sheet(signs.length * wide, tall * 2, (d) => {
    d.font = "bold 24px monospace";
    d.textAlign = "center";
    ["#3fe07a", "#d8ffe2"].forEach((color, row) => {
      d.fillStyle = color;
      [...signs].forEach((sign, i) => d.fillText(sign, (i + 0.5) * wide, row * tall + 2));
    });
  });
  const rows = 468 / tall;
  for (let x = 0; x < 32; x++) {
    const length = 7 + Math.floor(8 * roll(x, 2)), loop = rows + length + 5;
    const run = time * (2.6 + 3 * roll(x, 1)) + loop * roll(x, 3);
    const head = run % loop, pass = Math.floor(run / loop);
    for (let i = 0; i < length; i++) {
      const y = (head - i - 1) * tall;
      if (y < -tall || y > 468) continue;
      const sign = Math.floor(roll(x * 31 + i, pass + 7) * signs.length);
      c.globalAlpha = i ? 0.42 * (1 - i / length) : 0.75;
      c.drawImage(type, sign * wide, i ? 0 : tall, wide, tall, x * wide, y, wide, tall);
    }
  }
}
export const backdrops = { pi: piRows, code: codeRain };

// The same rain, a window to a sign. above is the number of floors over this
// tier, so that a drop runs on down from one to the next. Each window warms up
// as a drop comes to it and dims once it has gone by.
export function rainWindows(c, cols, rows, above, time) {
  c.fillStyle = "#000";
  c.fillRect(0, 0, cols * 8, rows * 10);
  for (let x = 0; x < cols; x++) {
    // Count from the middle, where the tiers line up.
    const column = x - Math.floor(cols / 2) + 40;
    for (let drop = 0; drop < 2; drop++) {
      const length = 6 + 8 * roll(column, 13 + drop), loop = 70;
      const head = (time * (4 + 4 * roll(column, 11 + drop)) + loop * roll(column, 15 + drop)) % loop;
      for (let y = Math.max(0, Math.floor(head - length - above)); y < Math.min(rows, head - above + 1); y++) {
        const past = head - above - y;
        c.globalAlpha = Math.max(0, past < 0 ? 1 + past : 1 - past / length);
        c.fillStyle = past < 1 ? "#b8ffcd" : "#23d765";
        c.fillRect(x * 8, y * 10, 7.5, 9.5);
      }
    }
  }
  c.globalAlpha = 1;
}

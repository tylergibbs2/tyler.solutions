// What runs behind the name on the monitor, and in the windows of the towers,
// on Pi Day and Programmer's Day.
const roll = (a, b) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
// The digits, by Machin's formula: pi = 16 atan(1/5) - 4 atan(1/239).
let digits = "";
function pi(count) {
  const one = 10n ** BigInt(count + 10);
  const atan = (x) => {
    let sum = 0n, term = one / x;
    for (let n = 1n, sign = 1n; term; n += 2n, sign = -sign, term /= x * x) sum += sign * (term / n);
    return sum;
  };
  return String((16n * atan(5n) - 4n * atan(239n)) / 10n ** 10n);
}
function piRows(c, time) {
  digits ||= pi(1600);
  const across = 30, line = 47, rows = Math.ceil(digits.length / across);
  c.font = "bold 36px monospace";
  c.textBaseline = "top";
  const shift = (time * 17) % (rows * line), first = Math.floor(shift / line);
  for (let i = 0; i < 12; i++) {
    const row = (first + i) % rows, y = i * line - (shift % line);
    const text = digits.slice(row * across, (row + 1) * across);
    c.fillStyle = "#4fd6c4";
    c.globalAlpha = 0.19;
    c.fillText(row ? text : "3." + text.slice(1, -1), 24, y, 724);
  }
}
const signs = "01{}<>=;+*/#$&[]()!?abcdef0123456789".split("");
function codeRain(c, time) {
  const wide = 24, tall = 27, columns = 32, rows = 18;
  c.font = "bold 24px monospace";
  c.textBaseline = "top";
  c.textAlign = "center";
  for (let x = 0; x < columns; x++) {
    const pace = 5 + 7 * roll(x, 1), length = 7 + Math.floor(9 * roll(x, 2)), loop = rows + length + 4;
    const run = time * pace + loop * roll(x, 3), head = Math.floor(run % loop), pass = Math.floor(run / loop);
    for (let i = 0; i < length; i++) {
      const y = head - i;
      if (y < 0 || y >= rows) continue;
      c.globalAlpha = i ? 0.42 * (1 - i / length) : 0.8;
      c.fillStyle = i ? "#3fe07a" : "#d8ffe2";
      // A sign stays where it fell, and a few change their minds.
      const change = roll(x, y) < 0.15 ? Math.floor(time * 4) : pass;
      c.fillText(signs[Math.floor(roll(x * 31 + y, change + 7) * signs.length)], (x + 0.5) * wide, y * tall);
    }
  }
}
export const backdrops = { pi: piRows, code: codeRain };

// The same rain, a window to a sign. above is the number of floors over this
// tier, so that a drop runs on down from one to the next.
export function rainWindows(c, cols, rows, above, time) {
  for (let x = 0; x < cols; x++) {
    // Count from the middle, where the tiers line up.
    const column = x - Math.floor(cols / 2) + 40;
    for (let drop = 0; drop < 2; drop++) {
      const pace = 5 + 6 * roll(column, 11 + drop), length = 5 + Math.floor(8 * roll(column, 13 + drop)), loop = 62;
      const head = Math.floor((time * pace + loop * roll(column, 15 + drop)) % loop);
      for (let i = 0; i < length; i++) {
        const y = head - i - above;
        if (y < 0 || y >= rows) continue;
        c.globalAlpha = i ? 0.85 * (1 - i / length) : 1;
        c.fillStyle = i ? "#23d765" : "#d2ffe0";
        c.fillRect(x * 8, y * 10, 7.5, 9.5);
      }
    }
  }
  c.globalAlpha = 1;
}

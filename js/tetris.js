// A falling-block game that plays itself. It knows nothing about the scene:
// call advance(time) and read cells, one color index per square.
const shapes = [
  [[0, 1], [1, 1], [2, 1], [3, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]],
  [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 1], [2, 1]],
  [[2, 0], [0, 1], [1, 1], [2, 1]],
];
// Every distinct turn of each piece, shifted against the top left corner.
const turns = shapes.map((shape) => {
  const found = new Map();
  let cells = shape;
  for (let i = 0; i < 4; i++) {
    const left = Math.min(...cells.map(([x]) => x)), top = Math.min(...cells.map(([, y]) => y));
    cells = cells.map(([x, y]) => [x - left, y - top]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    if (!found.has(cells.join())) found.set(cells.join(), cells);
    cells = cells.map(([x, y]) => [-y, x]);
  }
  return [...found.values()];
});
export const FILLER = 8, FLASH = 9;

export function createGame(cols, rows, seed) {
  let state = (Math.floor(seed * 2147483645) || 1) + 1;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) random();
  const board = new Uint8Array(cols * rows), cells = new Uint8Array(cols * rows);
  // How long to play well, and how keen this player is to save up lines.
  const skilled = 46 + 14 * random(), patience = random();
  let bag = [], piece = null, clock = 0, wait = 0.3, phase = "spawn", full = [], fill = 0;
  const game = { cells, time: 0, lines: 0, cleared: -9, ended: null, over: false, advance };

  const hits = (shape, x, y) => shape.some(([dx, dy]) => {
    const cx = x + dx, cy = y + dy;
    return cx < 0 || cx >= cols || cy >= rows || (cy >= 0 && board[cy * cols + cx]);
  });
  function landing(shape, x) {
    let y = 0;
    while (!hits(shape, x, y + 1)) y++;
    return y;
  }
  function judge(shape, x, y) {
    const trial = board.slice();
    for (const [dx, dy] of shape) trial[(y + dy) * cols + x + dx] = 1;
    const kept = [];
    for (let r = 0; r < rows; r++) {
      const row = trial.subarray(r * cols, (r + 1) * cols);
      if (!row.every(Boolean)) kept.push(row);
    }
    const lines = rows - kept.length;
    let total = 0, holes = 0, rough = 0, last = null, tallest = 0;
    for (let c = 0; c < cols; c++) {
      let height = 0;
      kept.forEach((row, i) => {
        if (row[c]) height ||= kept.length - i;
        else if (height) holes++;
      });
      total += height;
      tallest = Math.max(tallest, height);
      if (last !== null) rough += Math.abs(height - last);
      last = height;
    }
    const reward = tallest > rows * 0.45 ? lines : [0, 0.3, 1.1, 2.2, 5][lines] * (0.5 + patience);
    return 0.76 * reward - 0.085 * total - 0.9 * holes - 0.19 * rough;
  }
  function choose(kind) {
    let best = null;
    const careless = game.time > skilled;
    turns[kind].forEach((shape, turn) => {
      const wide = Math.max(...shape.map(([x]) => x)) + 1;
      for (let x = 0; x <= cols - wide; x++) {
        if (hits(shape, x, 0)) continue;
        const y = landing(shape, x);
        // Late in the game the player loses the thread and piles up the middle.
        const score = careless
          ? -y * 0.5 - Math.abs(x + wide / 2 - cols / 2) * 0.7 + random() * 3
          : judge(shape, x, y) + random() * 0.25;
        if (!best || score > best.score) best = { score, turn, x };
      }
    });
    return best;
  }
  function spawn() {
    if (!bag.length) {
      bag = [0, 1, 2, 3, 4, 5, 6];
      for (let i = 6; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
    }
    const kind = bag.pop();
    const goal = choose(kind);
    const x = Math.floor(cols / 2) - (kind === 1 ? 1 : 2);
    if (!goal || hits(turns[kind][0], x, 0) || game.time > 73) {
      phase = "fill";
      game.ended = game.time;
      piece = null;
      wait = 0.5;
      return;
    }
    piece = { kind, turn: 0, x, y: 0, goal };
    phase = "fall";
  }
  function pace() {
    return 0.062 - 0.024 * Math.min(1, game.time / 50);
  }
  function step() {
    if (phase === "spawn") {
      spawn();
      if (phase === "fall") wait = 0.12;
    } else if (phase === "fall") {
      const { goal, kind } = piece;
      // Turn and slide a square at a time on the way down.
      if (piece.turn !== goal.turn) {
        const next = (piece.turn + 1) % turns[kind].length;
        if (!hits(turns[kind][next], piece.x, piece.y)) piece.turn = next;
      }
      const slide = Math.sign(goal.x - piece.x);
      if (slide && !hits(turns[kind][piece.turn], piece.x + slide, piece.y)) piece.x += slide;
      const settled = piece.turn === goal.turn && piece.x === goal.x;
      const shape = turns[kind][piece.turn];
      if (!hits(shape, piece.x, piece.y + 1)) {
        piece.y++;
        wait = settled ? pace() * 0.75 : pace() * 1.7;
      } else {
        for (const [dx, dy] of shape) board[(piece.y + dy) * cols + piece.x + dx] = kind + 1;
        piece = null;
        full = [];
        for (let r = 0; r < rows; r++)
          if (board.subarray(r * cols, (r + 1) * cols).every(Boolean)) full.push(r);
        if (full.length) {
          game.lines += full.length;
          game.cleared = game.time;
        }
        phase = full.length ? "clear" : "spawn";
        wait = full.length ? 0.42 : 0.09;
      }
    } else if (phase === "clear") {
      for (const r of full) {
        board.copyWithin(cols, 0, r * cols);
        board.fill(0, 0, cols);
      }
      full = [];
      phase = "spawn";
      wait = 0.12;
    } else if (phase === "fill") {
      // Game over: a curtain climbs the board, holds, then lifts away.
      if (fill < rows) board.fill(FILLER, (rows - 1 - fill) * cols, (rows - fill) * cols);
      else if (fill < rows * 2) board.fill(0, (fill - rows) * cols, (fill - rows + 1) * cols);
      else game.over = true;
      wait = ++fill === rows ? 0.7 : 0.045;
    }
  }
  function advance(time) {
    while (!game.over && game.time < time) {
      const slice = Math.min(time - game.time, wait - clock);
      game.time += slice;
      clock += slice;
      if (clock >= wait - 1e-9) {
        clock = 0;
        step();
      }
    }
    cells.set(board);
    if (piece) for (const [dx, dy] of turns[piece.kind][piece.turn])
      cells[(piece.y + dy) * cols + piece.x + dx] = piece.kind + 1;
    // Full rows blink white before they go.
    if (phase === "clear" && Math.floor(clock / 0.07) % 2 === 0)
      for (const r of full) cells.fill(FLASH, r * cols, (r + 1) * cols);
  }
  return game;
}

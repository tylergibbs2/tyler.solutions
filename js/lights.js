// When the office lights go out. The buildings are full from dusk, thin out
// from seven and are nearly empty by midnight. A few windows stay lit all
// night, and the early risers are back before dawn. Each window keeps its own
// hours, worked out from its place, so a reload shows the same city.
// Hours here count from noon, so that a night runs straight through.
const evening = [[0, 7], [0.27, 9], [0.47, 10], [0.66, 11], [0.81, 12], [0.88, 13], [0.915, 14]];
const never = 24;
const noise = (a, b, c) => {
  const n = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return n - Math.floor(n);
};
// Buildings and floors lean early or late, which keeps it from looking evenly
// sprinkled without ever taking out a whole row.
function closes(house, col, row) {
  const at = noise(house + 1, col, row);
  const next = evening.findIndex(([share]) => share > at);
  if (next < 0) return never;
  const [from, early] = evening[next - 1], [to, late] = evening[next];
  const lean = 0.7 * noise(house, 5, 1) + 0.5 * noise(house, row, 9) - 0.6;
  return Math.max(7.02, early + (late - early) * (at - from) / (to - from) + lean);
}
const opens = (house, col, row) => 16.2 + 4 * Math.sqrt(noise(house + 2, row, col));

export function buildLights({ T }) {
  // ---------- The skyline, which shares one large atlas
  // Repainting the atlas means sending all of it again, so its lights never
  // change. A small table holds the hours of every window instead, and the
  // shader compares them with the time.
  const time = { value: 0 };
  function atlas(material, slots, width, height) {
    // Windows are 8 by 10 pixels, and the slots start on even rows.
    const w = width / 8, h = Math.ceil(height / 2);
    const data = new Uint8Array(w * h * 4);
    slots.forEach((slot, house) => {
      const cols = slot.w / 8, rows = slot.h / 10;
      const hours = [];
      for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++)
          hours.push([closes(house, col, row), opens(house, col, row)]
            .map((t) => Math.min(65535, Math.round(t / 24 * 65535))));
      // Cover the gutter too, as the images do.
      for (let y = slot.y / 2 - 4; y < (slot.y + slot.h) / 2 + 4; y++)
        for (let x = slot.x / 8 - 1; x <= slot.x / 8 + cols; x++) {
          const col = Math.max(0, Math.min(cols - 1, x - slot.x / 8));
          const row = Math.max(0, Math.min(rows - 1, Math.floor((y * 2 - slot.y) / 10)));
          const [close, open] = hours[row * cols + col];
          data.set([close >> 8, close & 255, open >> 8, open & 255], (y * w + x) * 4);
        }
    });
    const table = new T.DataTexture(data, w, h);
    table.needsUpdate = true;
    material.customProgramCacheKey = () => "office-hours";
    material.onBeforeCompile = (shader) => {
      shader.uniforms.officeHours = { value: table };
      shader.uniforms.officeTime = time;
      // The far buildings share their walls, so each face is up to half an
      // hour later than the table says.
      shader.vertexShader = "flat out float late;\n" +
        shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
          late = 0.02 * fract(sin(dot(position, vec3(12.99, 7.23, 37.72))) * 437.58);`);
      shader.fragmentShader =
        "flat in float late; uniform highp sampler2D officeHours; uniform float officeTime;\n" +
        shader.fragmentShader.replace("#include <emissivemap_fragment>", `
          #include <emissivemap_fragment>
          vec4 hours = texelFetch(officeHours, ivec2(vEmissiveMapUv.x * ${w}.0,
            (1.0 - vEmissiveMapUv.y) * ${(height / 2).toFixed(1)}), 0) * 255.0;
          float closing = (hours.r * 256.0 + hours.g) / 65535.0 + late;
          float opening = (hours.b * 256.0 + hours.a) / 65535.0 + late;
          if (officeTime >= closing && officeTime < opening) totalEmissiveRadiance = vec3(0.0);`);
    };
  }

  // ---------- The landmarks, which paint their own windows
  const boards = [];
  // base is the canvas a tower restores its windows from, front columns first.
  // refresh asks the tower to show it again, whenever it next can.
  function board(base, cols, stubborn, refresh) {
    const { width, height } = base;
    const full = document.createElement("canvas");
    full.width = width;
    full.height = height;
    const c = full.getContext("2d", { willReadFrequently: true });
    c.drawImage(base, 0, 0);
    const pixels = c.getImageData(0, 0, width, height).data;
    const house = 100 + boards.length;
    const windows = [], late = [];
    for (let row = 0; row < height / 10; row++)
      for (let col = 0; col < width / 8; col++) {
        const at = ((row * 10 + 4) * width + col * 8 + 3) * 4;
        const lit = pixels[at] > 0;
        const kept = row === stubborn && noise(house, col, 77) > 0.12;
        if (!lit && !kept) continue;
        const cell = {
          col, row, on: lit, from: 0,
          close: closes(house, col, row), open: opens(house, col, row),
        };
        if (kept) {
          late.push(cell);
          if (!lit) {
            // Someone working late turns these on as the rest go home.
            cell.from = 7.1 + 1.4 * noise(house, col, 31);
            cell.open = never;
            c.globalAlpha = col < cols ? 1 : 0.46;
            c.fillStyle = "#61351e";
            c.fillRect(col * 8, row * 10 + 1, 7, 7);
            c.fillStyle = noise(house, col, 13) < 0.3 ? "#fff3b9" : "#f8ab60";
            c.fillRect(col * 8 + 1, row * 10 + 2, 5, 5);
          }
        }
        windows.push(cell);
      }
    // Two o'clock: out they go, one after another.
    late.sort((a, b) => noise(house, a.col, 3) - noise(house, b.col, 3));
    late.forEach((cell, i) => {
      cell.close = 14 + (4 + (i + 0.7 * noise(house, i, 4)) * 95 / late.length) / 3600;
    });
    boards.push({ ctx: base.getContext("2d"), full, windows, refresh });
  }

  let shown = -1;
  function update(hour) {
    const now = (hour + 12) % 24;
    if (Math.abs(now - shown) < 0.0001) return;
    shown = now;
    time.value = now / 24;
    for (const { ctx, full, windows, refresh } of boards) {
      let changed = false;
      for (const cell of windows) {
        const on = now >= cell.from && (now < cell.close || now >= cell.open);
        if (on === cell.on) continue;
        cell.on = on;
        changed = true;
        const x = cell.col * 8, y = cell.row * 10;
        ctx.fillStyle = "#000";
        ctx.fillRect(x, y, 8, 10);
        if (on) ctx.drawImage(full, x, y, 8, 10, x, y, 8, 10);
      }
      if (changed) refresh();
    }
  }
  return { atlas, board, update };
}

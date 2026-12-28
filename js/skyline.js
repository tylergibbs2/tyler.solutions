// A few buildings in the city's older styles, to break up the plain blocks.
// They borrow the manner of their period rather than copying a landmark. Walls
// join the skyline's window atlas and trim shares its vertex colors, so they
// add no draws.
export function buildClassics({ T, city, mesh, box, wall }) {
  const ground = 0.2;
  // Stack a windowed block on y and return its top.
  function block(x, y, z, w, h, d, base) {
    wall(city, x, y, z, w, h, d, base, 0.2);
    return y + h;
  }
  const trim = (color, x, y, z, w, h, d) => box(city, color, x, y + h / 2, z, w, h, d);
  function roof(color, x, y, z, w, h, d) {
    const o = mesh(city, new T.CylinderGeometry(0, Math.SQRT1_2, 1, 4, 1), color, x, y + h / 2, z);
    // Turn the vertices, not the object, so the roof can be oblong.
    o.geometry.rotateY(Math.PI / 4);
    o.scale.set(w, h, d);
  }

  // Gothic Revival: a limestone shaft, a narrower crown and corner pinnacles.
  function gothic(x, z) {
    const stone = 0x8d8576;
    let y = block(x, ground, z, 2.25, 5.33, 2, "#6f6a62");
    trim(stone, x, y, z, 2.33, 0.09, 2.08);
    for (const [cx, cz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      trim(stone, x + cx * 1.02, y + 0.09, z + cz * 0.9, 0.2, 0.5, 0.2);
      roof(stone, x + cx * 1.02, y + 0.59, z + cz * 0.9, 0.22, 0.42, 0.22);
    }
    y = block(x, y + 0.09, z, 1.5, 1, 1.25, "#6f6a62");
    trim(stone, x, y, z, 1.58, 0.08, 1.33);
    roof(0x5c6b69, x, y + 0.08, z, 1.45, 0.85, 1.2);
  }
  // Art Deco: symmetrical setbacks under a weathered copper pyramid.
  function deco(x, z) {
    const stone = 0x86807a;
    let y = ground;
    for (const [w, h, d] of [[3, 3.67, 2], [2.25, 1.67, 1.75], [1.5, 1.33, 1.5]]) {
      y = block(x, y, z, w, h, d, "#625f66");
      trim(stone, x, y, z, w + 0.07, 0.07, d + 0.07);
      y += 0.07;
    }
    roof(0x5b8478, x, y, z, 1.4, 1.1, 1.4);
  }
  // Beaux-Arts: a broad cream block, a heavy cornice and a small dome.
  function classical(x, z) {
    const cream = 0xaaa08e;
    let y = block(x, ground, z, 2.75, 4.33, 2, "#857d70");
    trim(cream, x, y, z, 2.95, 0.15, 2.2);
    y = block(x, y + 0.15, z, 1.5, 0.67, 1.25, "#857d70");
    trim(cream, x, y, z, 1.62, 0.1, 1.37);
    mesh(city, new T.CylinderGeometry(0.46, 0.46, 0.24, 10), cream, x, y + 0.22, z);
    mesh(city, new T.SphereGeometry(0.46, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0x66837a,
      x, y + 0.34, z);
    trim(cream, x, y + 0.78, z, 0.09, 0.2, 0.09);
  }
  // Jazz Age: a slim dark tower with a restrained gilded cap.
  function gilded(x, z) {
    const gold = 0xa88545;
    let y = block(x, ground, z, 2, 4.67, 1.75, "#33454a");
    trim(0x55686a, x, y, z, 2.07, 0.07, 1.82);
    y = block(x, y + 0.07, z, 1.25, 2, 1.25, "#33454a");
    trim(gold, x, y, z, 1.32, 0.12, 1.32);
    trim(gold, x, y + 0.12, z, 0.85, 0.3, 0.85);
    roof(gold, x, y + 0.42, z, 0.75, 0.6, 0.75);
  }

  const sites = [
    // Keep the middle plain, so nothing sits on the axis of the river.
    [deco, -20.8, -17.6, 1.55], [gothic, -12.4, -17, 1.2],
    [classical, 15.2, -16.4, 1.5], [gilded, 23.6, -17.6, 1.1],
  ];
  return {
    build() {
      for (const [make, x, z] of sites) make(x, z);
    },
    // Leave the plain blocks out where one of these stands in the same row.
    clear: (x, w) => !sites.some(([, at, , half]) =>
      Math.abs(x - at) < half + w / 2 - 0.2),
  };
}

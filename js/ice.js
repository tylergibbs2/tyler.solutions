// Ice on the river in January and February. Loose slabs drift down with the
// current, and more lies frozen along the walls. The slabs part ahead of the
// water taxi and close up again once it has gone by.
export function buildIce({ T, city, gather, clip, path, shore, chance }) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, clippingPlanes: [clip] });
  material.emissive.set(0x3d4c70);
  // An uneven slab, with a smaller patch of snow raised on it.
  const slab = (corners, patch) => {
    const g = gather(T, material);
    const plate = (color, edge, points, low, high, taper) => {
      const at = [], sides = [];
      points.forEach(([x, z], i) => {
        const [u, w] = points[(i + 1) % points.length];
        const a = [x * taper, high, z * taper], b = [u * taper, high, w * taper];
        const mid = points.reduce(([p, q], [x, z]) => [p + x / points.length, q + z / points.length], [0, 0]);
        at.push([mid[0] * taper, high, mid[1] * taper], b, a);
        sides.push([x, low, z], a, b, [x, low, z], b, [u, low, w]);
      });
      for (const [tint, list] of [[color, at], [edge, sides]]) {
        const part = new T.BufferGeometry();
        part.setAttribute("position", new T.Float32BufferAttribute(list.flat(), 3));
        g.add(part, tint);
      }
    };
    plate(0xc3d8ea, 0x7fa3c2, corners, -0.03, 0.035, 0.96);
    plate(0xf3f8fd, 0xdbe7f2, corners.map(([x, z]) => [x * patch + 0.08, z * patch - 0.06]), 0.035, 0.06, 0.94);
    return g.mesh().geometry;
  };
  const shapes = [
    slab([[1, 0.1], [0.55, 0.8], [-0.3, 0.92], [-0.98, 0.35], [-0.8, -0.55], [0.1, -0.95], [0.8, -0.6]], 0.6),
    slab([[0.95, -0.2], [0.75, 0.6], [-0.1, 0.8], [-0.9, 0.62], [-1, -0.25], [-0.3, -0.85]], 0.52),
  ].map((geometry) => {
    const mesh = new T.InstancedMesh(geometry, material, 90);
    mesh.frustumCulled = mesh.visible = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0, new T.Color());
    city.add(mesh);
    return mesh;
  });
  const smooth = T.MathUtils.smoothstep, clamp = T.MathUtils.clamp;
  const start = -15, long = 38, water = -1.145;
  let floes = [], frozen = [], laid = "", boat = 99, narrow = false;
  function lay() {
    const [west, east] = [shore(-1), shore(1)];
    narrow = innerWidth / innerHeight < 1.05;
    floes = [];
    frozen = [];
    let low = Infinity, high = -Infinity;
    for (let z = -12; z < 20; z += 1) {
      low = Math.min(low, path(z));
      high = Math.max(high, path(z));
    }
    // Large ones first, by the walls, and then smaller ones between them, each
    // where there is room for it. They all drift at one speed, so they stay so.
    for (let i = 0; i < 1100 && floes.length < 96; i++) {
      const big = 1 - i / 1100, r = (narrow ? 0.6 : 1) * (0.17 + 0.62 * big ** 2 * (0.55 + 0.45 * chance()));
      const across = chance() ** 0.8, side = chance() < 0.5 ? -1 : 1;
      const wall = side < 0 ? west : east, x = wall - side * (r + (1 - across) * Math.abs(wall) * 1.05);
      if (big > 0.45 && Math.abs(x) < Math.abs(wall) * 0.45) continue;
      // A phone shows a channel too tight to part, so its middle is kept open.
      if (narrow && x > low - 1.05 - r && x < high + 1.05 + r) continue;
      const z = chance() * long;
      const crowded = floes.some((o) => {
        const dz = Math.abs(o.z - z), gap = Math.min(dz, long - dz);
        return Math.hypot((o.x - x) * 0.72, gap) < (o.r + r) * 1.08 + 0.03;
      });
      if (!crowded) floes.push({ x, z, r, turn: chance() * 6, slim: 0.8 + 0.3 * chance(), beat: chance() * 6, open: 0, side: 0 });
    }
    for (const side of [-1, 1])
      for (let z = 2.5; z < 21;) {
        const r = (narrow ? 0.7 : 1) * (0.3 + 0.3 * chance());
        frozen.push({ x: shore(side) + side * (0.95 - r * 0.72), z: z + r, r, turn: chance() * 6, slim: 0.9 });
        z += r * 1.7 + 0.1 + (chance() < 0.3 ? 0.8 * chance() : 0);
      }
  }
  const at = new T.Object3D(), tint = new T.Color();
  return {
    // boatAt: where the taxi is along the river, or null when it isn't out.
    update(time, dt, still, on, boatAt) {
      for (const mesh of shapes) mesh.visible = on;
      if (!on) return;
      const key = [innerWidth, innerHeight].join();
      if (key !== laid) {
        laid = key;
        lay();
      }
      // Once it is out of sight the gap goes on closing behind it.
      if (boatAt !== null) boat = boatAt;
      else if (boat < 90) boat += 2.6 * dt;
      const counts = [0, 0];
      const put = (i, x, y, z, { r, turn, slim }, bright, roll = 0) => {
        const mesh = shapes[i % 2];
        at.position.set(x, y, z);
        at.rotation.set(roll, turn, roll * 0.7);
        at.scale.set(r * 1.1, 1, r * slim);
        at.updateMatrix();
        mesh.setMatrixAt(counts[i % 2], at.matrix);
        mesh.setColorAt(counts[i % 2]++, tint.setScalar(bright));
      };
      floes.forEach((floe, i) => {
        const z = start + (floe.z + time * 0.13) % long;
        const grown = smooth(z, start, start + 3);
        let { x } = floe, wash = 0;
        if (!narrow) {
          const lane = path(z), ahead = z - boat;
          const want = ahead > 0 ? 1 - smooth(ahead, 2.4, 7.5) : 1 - smooth(-ahead / 2.4, 5, 15);
          if (floe.open < 0.01) floe.side = x < lane ? -1 : 1;
          floe.open += (want - floe.open) * (still ? 1 : 1 - Math.exp(-dt * 2.4));
          // Everything between the boat and the wall closes up a little to let
          // it by, so that nobody is pushed over their neighbor.
          const wall = Math.abs(shore(floe.side) - lane), from = (x - lane) * floe.side, need = 0.78 + floe.r;
          const to = need + Math.max(0, from) * Math.max(0, wall - floe.r - need) / Math.max(0.1, wall - floe.r);
          x = clamp(x + (lane + floe.side * to - x) * floe.open, shore(-1) + floe.r, shore(1) - floe.r);
          wash = floe.open;
        }
        // Dimmer in the shadow of the bridge.
        const bright = 0.42 + 0.58 * smooth(z, 0.4, 3.6);
        put(i, x, water + 0.006 * Math.sin(time * 1.1 + floe.beat) * (1 + 2.5 * wash), z,
          { ...floe, r: floe.r * grown, turn: floe.turn + 0.05 * Math.sin(time * 0.05 + floe.beat) + 0.25 * wash * floe.side },
          bright, 0.012 * (0.4 + 2 * wash) * Math.sin(time * 1.5 + floe.beat));
      });
      frozen.forEach((o, i) => put(i, o.x, water, o.z, o, 0.97));
      shapes.forEach((mesh, i) => {
        mesh.count = counts[i];
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      });
    },
  };
}

// The frog on the windowsill on Leap Day. It sits and breathes, and every so
// often it leaps to another spot.
export function buildFrog({ T, gather, room, cam }) {
  const o = new T.Group(), body = new T.Group();
  const material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const green = 0x5fa845, deep = 0x437f35, pale = 0xcfe0a0;
  const ball = (r) => new T.IcosahedronGeometry(r, 1), lump = (r) => new T.IcosahedronGeometry(r, 0);
  const trunk = gather(T, material);
  trunk.add(ball(0.2), green, 0, 0.19, -0.04, [-0.42, 0.2, 0], [1, 0.74, 1.2]);
  trunk.add(ball(0.165), green, 0, 0.27, 0.12, [-0.1, 0.3, 0], [1.14, 0.68, 0.98]);
  trunk.add(ball(0.13), pale, 0, 0.155, 0.1, [-0.2, 0, 0], [1.1, 0.8, 0.95]);
  trunk.add(new T.BoxGeometry(0.2, 0.01, 0.02), 0x2e5a28, 0, 0.235, 0.268, [0.2, 0, 0]);
  for (const side of [-1, 1]) {
    trunk.add(new T.BoxGeometry(0.075, 0.01, 0.02), 0x2e5a28, side * 0.125, 0.246, 0.236, [0, side * 0.75, side * 0.22]);
    trunk.add(lump(0.075), green, side * 0.095, 0.375, 0.105);
    trunk.add(lump(0.016), 0x2e5a28, side * 0.03, 0.292, 0.272);
    // The arms, and a few darker spots on the back.
    trunk.add(new T.CylinderGeometry(0.032, 0.026, 0.2, 5), green, side * 0.15, 0.1, 0.14, [0.1, 0, side * 0.3]);
    trunk.add(lump(0.05), deep, side * 0.18, 0.018, 0.18, [0, 0.4, 0], [1, 0.34, 1.35]);
    trunk.add(lump(0.04), deep, side * 0.09, 0.325, -0.1, [0.4, 0.4, 0], [1.1, 0.4, 1]);
  }
  trunk.add(lump(0.036), deep, 0.0, 0.35, 0.0, [0.3, 1, 0], [1.1, 0.4, 1]);
  const legs = gather(T, material);
  for (const side of [-1, 1]) {
    legs.add(ball(0.11), green, side * 0.19, 0.115, -0.08, [0.3, side * 0.3, 0], [0.62, 0.92, 1.35]);
    legs.add(lump(0.06), deep, side * 0.225, 0.02, 0.05, [0, side * -0.35, 0], [1.05, 0.33, 2]);
  }
  const gaze = gather(T, new T.MeshBasicMaterial({ vertexColors: true }));
  for (const side of [-1, 1]) {
    gaze.add(lump(0.05), 0xf0c93c, side * 0.11, 0.388, 0.14);
    gaze.add(new T.OctahedronGeometry(0.03, 0), 0x17151e, side * 0.117, 0.392, 0.176, [0, side * 0.3, 0], [1.25, 0.6, 0.7]);
  }
  const throat = gather(T, material);
  throat.add(ball(0.085), 0xdde9b4, 0, 0, 0, [0, 0.3, 0], [1.15, 0.8, 0.8]);
  const [torso, haunches, eyes, pouch] = [trunk, legs, gaze, throat].map((parts) => parts.mesh());
  eyes.geometry.translate(0, -0.388, 0);
  eyes.position.y = 0.388;
  pouch.position.set(0, 0.185, 0.2);
  for (const part of [torso, haunches]) part.castShadow = true;
  body.add(torso, haunches, eyes, pouch);
  o.add(body);
  room.add(o);

  const spot = { x: 0, y: 0, reach: 60 }, sill = 1.262, seen = new T.Vector3();
  let low = 0.2, high = 1.9, from = 1, to = 1, x = null, leap = -1, wait = 2.5, clock = 0, blink = 9, nextBlink = 2;
  function jump() {
    if (leap >= 0) return;
    // Somewhere else, not too near, and never off the end.
    let next;
    do next = low + (high - low) * Math.random(); while (Math.abs(next - x) < (high - low) * 0.28);
    from = x;
    to = next;
    leap = 0;
  }
  document.addEventListener("pointerdown", ({ clientX, clientY }) => {
    if (o.visible && Math.hypot(clientX - spot.x, clientY - spot.y) < spot.reach) jump();
  }, { passive: true });
  return {
    object: o, wide: 0.7, deep: 0.6,
    place(tall, portrait) {
      o.scale.setScalar(tall ? 1.35 : portrait ? 1.1 : 1);
      [low, high] = tall ? [1.15, 2.1] : portrait ? [0.95, 2] : [0.1, 1.95];
      x = Math.max(low, Math.min(high, x ?? (tall ? 1.4 : 1.05)));
      if (leap >= 0) leap = -1;
      o.position.set(x, sill, -1.4);
    },
    update(dt, still) {
      clock += still ? 0 : dt;
      let squash = 1, up = 0, stretch = 0, tilt = 0;
      const way = Math.sign(to - from) || 1;
      if (!still) {
        wait -= dt;
        if (wait < 0 && leap < 0) jump();
      }
      if (leap >= 0) {
        if (!still) leap += dt;
        const ready = 0.28, air = 0.5 + 0.12 * Math.abs(to - from);
        const t = (leap - ready) / air;
        if (t < 0) squash = 1 - 0.3 * Math.sin((leap / ready) * Math.PI / 2);
        else if (t < 1) {
          x = from + (to - from) * t;
          up = (0.34 + 0.2 * Math.abs(to - from)) * 4 * t * (1 - t);
          stretch = Math.sin(Math.PI * Math.min(1, t * 1.25));
          squash = 1 + 0.12 * stretch;
          tilt = -0.75 * (1 - 2 * t);
        } else {
          x = to;
          squash = 1 - 0.26 * Math.exp(-(t - 1) * air * 13) * Math.cos((t - 1) * air * 22);
          if ((t - 1) * air > 0.4) {
            leap = -1;
            wait = 6 + 9 * Math.random();
          }
        }
      }
      // It turns to go, and turns back to look at the room.
      const facing = leap >= 0 && leap < 0.95 ? way * 1.25 : 0.2 * Math.sin(clock * 0.23) - 0.12;
      o.rotation.y += (facing - o.rotation.y) * (still ? 1 : 1 - Math.exp(-dt * 11));
      // Only the body leaves the sill. The shadow stays down there.
      o.position.set(x, sill, -1.4);
      body.position.y = up;
      body.rotation.x = tilt;
      body.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      // The legs trail out behind in the air.
      haunches.scale.set(1, 1 - 0.35 * stretch, 1 + 0.9 * stretch);
      haunches.position.set(0, 0.03 * stretch, -0.13 * stretch);
      const breath = Math.max(0, Math.sin(clock * 5.2)) * (leap < 0 ? 1 : 0);
      pouch.scale.setScalar(0.85 + 0.38 * breath);
      if (clock > nextBlink) {
        blink = 0;
        nextBlink = clock + 2 + 5 * Math.random();
      }
      blink += still ? 0 : dt;
      eyes.scale.y = blink < 0.22 ? Math.max(0.1, Math.abs(1 - blink / 0.11)) : 1;
      seen.set(x, sill + (0.2 + up) * o.scale.x, -1.4);
      room.localToWorld(seen).project(cam);
      spot.x = (seen.x + 1) * innerWidth / 2;
      spot.y = (1 - seen.y) * innerHeight / 2;
      spot.reach = Math.max(40, innerHeight * 0.065);
    },
  };
}

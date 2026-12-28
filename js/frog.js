// The frog on the windowsill on Leap Day. It sits and breathes, and every so
// often it leaps to another spot.
export function buildFrog({ T, gather, room, cam }) {
  const o = new T.Group(), body = new T.Group();
  const material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const green = 0x5fa845, deep = 0x437f35, pale = 0xcfe0a0;
  const lump = (r) => new T.IcosahedronGeometry(r, 0);
  // A few big facets: a wedge for the back, a wide block for the head.
  const trunk = gather(T, material);
  trunk.add(new T.CylinderGeometry(0.13, 0.2, 0.34, 6), green, 0, 0.19, -0.06, [1.05, 0, 0], [1.05, 1, 0.85]);
  trunk.add(new T.CylinderGeometry(0.15, 0.185, 0.15, 6), green, 0, 0.285, 0.1, [0, Math.PI / 6, 0], [1.08, 1, 0.95]);
  trunk.add(new T.BoxGeometry(0.21, 0.014, 0.02), 0x2e5a28, 0, 0.255, 0.255);
  for (const side of [-1, 1]) {
    trunk.add(new T.BoxGeometry(0.09, 0.09, 0.09), green, side * 0.1, 0.385, 0.1);
    trunk.add(new T.BoxGeometry(0.055, 0.2, 0.055), green, side * 0.14, 0.11, 0.16, [0, 0, side * 0.22]);
    trunk.add(new T.BoxGeometry(0.1, 0.03, 0.12), deep, side * 0.165, 0.015, 0.19);
  }
  // Each back leg is a thigh, a shin and a foot, which fold up under it and
  // straighten out behind. Both legs move together, so each part is one mesh,
  // laid along z from the joint it turns on.
  const long = [0.2, 0.2, 0.26];
  const [thighs, shins, feet] = [0, 1, 2].map(() => gather(T, material));
  for (const side of [-1, 1]) {
    thighs.add(lump(0.12), green, side * 0.19, 0, 0.1, [0.3, side * 0.3, 0], [0.7, 0.95, 1.3]);
    shins.add(new T.BoxGeometry(0.05, 0.05, 0.23), green, side * 0.21, 0, 0.1);
    feet.add(new T.BoxGeometry(0.1, 0.03, long[2]), deep, side * 0.22, 0, long[2] / 2 - 0.02, [0, side * 0.2, 0]);
  }
  const gaze = gather(T, new T.MeshBasicMaterial({ vertexColors: true }));
  for (const side of [-1, 1]) {
    gaze.add(new T.BoxGeometry(0.066, 0.06, 0.012), 0xf0c93c, side * 0.1, 0.388, 0.148);
    gaze.add(new T.BoxGeometry(0.046, 0.022, 0.012), 0x17151e, side * 0.1, 0.388, 0.154);
  }
  const throat = gather(T, material);
  throat.add(new T.CylinderGeometry(0.1, 0.07, 0.11, 6), pale, 0, 0, 0, [0, Math.PI / 6, 0]);
  const [torso, eyes, pouch, ...legs] = [trunk, gaze, throat, thighs, shins, feet].map((parts) => parts.mesh());
  // How far each part is turned down from straight ahead, folded and stretched.
  const folded = [-0.25, 2.4, 0], stretched = [2.75, 2.95, 3.05];
  function pose(out) {
    let y = 0.1, z = -0.17;
    legs.forEach((leg, i) => {
      // The thigh leads, and the shin and foot follow it out.
      const t = Math.max(0, Math.min(1, out * 1.4 - i * 0.2));
      const turn = folded[i] + (stretched[i] - folded[i]) * t * t * (3 - 2 * t);
      leg.position.set(0, y, z);
      leg.rotation.x = turn;
      y -= Math.sin(turn) * long[i];
      z += Math.cos(turn) * long[i];
    });
  }
  pose(0);
  eyes.geometry.translate(0, -0.388, 0);
  eyes.position.y = 0.388;
  pouch.position.set(0, 0.17, 0.14);
  for (const part of [torso, ...legs]) part.castShadow = true;
  body.add(torso, eyes, pouch, ...legs);
  o.add(body);
  room.add(o);

  const spot = { x: 0, y: 0, reach: 60 }, sill = 1.262, seen = new T.Vector3();
  let low = 0.2, high = 1.9, from = 1, to = 1, x = null, leap = -1, wait = 2.5, clock = 0, blink = 9, nextBlink = 2;
  let lean = 0, press = 1;
  const ease = (t, a, b) => {
    const n = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return n * n * (3 - 2 * n);
  };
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
          // The legs kick out at once, trail, and come back under it to land.
          stretch = ease(t, 0, 0.3) * (1 - ease(t, 0.5, 0.96));
          squash = 1 + 0.12 * stretch;
          tilt = -0.6 * Math.cos(Math.PI * t);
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
      // Ease between the parts of the jump, so that none of them snaps.
      lean += (tilt - lean) * (still ? 1 : 1 - Math.exp(-dt * 16));
      press += (squash - press) * (still ? 1 : 1 - Math.exp(-dt * 26));
      body.rotation.x = lean;
      body.scale.set(1 / Math.sqrt(press), press, 1 / Math.sqrt(press));
      pose(stretch);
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

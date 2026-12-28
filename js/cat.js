// The black cat that sits on the windowsill on Friday the 13th and watches the
// pointer. One mesh each for the body, the head, the eyes and the tail.
export function buildCat({ T, gather, room, cam }) {
  const o = new T.Group();
  const coat = 0x322e3d, dark = 0x26232f, pale = 0x453f52;
  const material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const ball = (r) => new T.IcosahedronGeometry(r, 1), lump = (r) => new T.IcosahedronGeometry(r, 0);
  const body = gather(T, material);
  body.add(ball(0.27), coat, 0, 0.21, -0.07, [0, 0.3, 0], [1, 0.82, 1]);
  body.add(new T.CylinderGeometry(0.115, 0.22, 0.44, 8), coat, 0, 0.43, -0.01, [0.1, 0, 0]);
  body.add(lump(0.15), pale, 0, 0.47, 0.075, [0.4, 0.2, 0], [0.8, 1.1, 0.7]);
  for (const side of [-1, 1]) {
    body.add(new T.CylinderGeometry(0.05, 0.042, 0.4, 6), coat, side * 0.078, 0.21, 0.155, [-0.08, 0, 0]);
    body.add(lump(0.058), dark, side * 0.08, 0.035, 0.2, [0, 0.4, 0], [1, 0.65, 1.3]);
    body.add(lump(0.13), coat, side * 0.185, 0.13, 0.03, [0, 0.5, 0], [0.75, 1, 1.25]);
    body.add(lump(0.055), dark, side * 0.2, 0.032, 0.17, [0, 0.2, 0], [1, 0.6, 1.5]);
  }
  const trunk = body.mesh();

  const face = gather(T, material);
  face.add(ball(0.17), coat, 0, 0, 0, [0, 0.2, 0], [1.08, 0.9, 0.95]);
  face.add(lump(0.07), pale, 0, -0.055, 0.13, [0.3, 0.6, 0], [1.25, 0.75, 0.9]);
  face.add(lump(0.018), 0xb56f78, 0, -0.022, 0.19);
  for (const side of [-1, 1]) {
    face.add(new T.ConeGeometry(0.078, 0.17, 4), coat, side * 0.105, 0.175, -0.01, [0, 0.5 * side, -0.24 * side], [1, 1, 0.7]);
    face.add(new T.ConeGeometry(0.045, 0.11, 4), 0x7a4a5a, side * 0.104, 0.165, 0.026, [0.1, 0.5 * side, -0.24 * side], [1, 1, 0.5]);
  }
  const head = new T.Group(), skull = face.mesh();
  head.position.set(0, 0.72, 0.05);
  head.rotation.order = "YXZ";
  const gaze = gather(T, new T.MeshBasicMaterial({ vertexColors: true }));
  for (const side of [-1, 1]) {
    gaze.add(new T.OctahedronGeometry(0.043, 0), 0xdfe04e, side * 0.072, 0, 0, [0, side * 0.35, side * 0.25], [1, 0.85, 0.4]);
    gaze.add(new T.OctahedronGeometry(0.03, 0), 0x15131c, side * 0.073, 0, 0.011, [0, side * 0.35, 0], [0.34, 1, 0.4]);
  }
  const eyes = gaze.mesh();
  eyes.position.set(0, 0.018, 0.142);
  head.add(skull, eyes);
  // The tail comes round to the front and hangs over the edge of the sill.
  const joints = 9;
  const tail = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 6),
    new T.MeshLambertMaterial({ color: dark, flatShading: true }), joints);
  tail.frustumCulled = false;
  o.add(trunk, head, tail);
  o.rotation.y = -0.22;
  room.add(o);
  for (const part of [trunk, skull, tail]) part.castShadow = true;

  const spine = new T.CatmullRomCurve3([
    [0.14, 0.07, -0.2], [0.36, 0.05, -0.08], [0.4, 0.045, 0.1], [0.35, 0.02, 0.245], [0.33, -0.12, 0.29], [0.32, -0.3, 0.28],
  ].map((p) => new T.Vector3(...p)));
  const rest = Array.from({ length: joints + 1 }, (_, i) => spine.getPoint(i / joints));
  const points = rest.map((p) => p.clone());
  const at = new T.Matrix4(), turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0),
    along = new T.Vector3(), mid = new T.Vector3(), size = new T.Vector3();
  function swish(time) {
    points.forEach((p, i) => {
      const loose = Math.max(0, i / joints - 0.45) / 0.55;
      p.copy(rest[i]);
      p.x += loose * (0.1 * Math.sin(time * 1.1 - loose * 1.4) + 0.05 * Math.sin(time * 2.7));
      p.y += loose * loose * 0.07 * Math.sin(time * 0.8 + 1);
    });
    for (let i = 0; i < joints; i++) {
      along.subVectors(points[i + 1], points[i]);
      const thick = 0.043 - 0.017 * (i / joints);
      size.set(thick, along.length() * 1.12, thick);
      mid.addVectors(points[i], points[i + 1]).multiplyScalar(0.5);
      turn.setFromUnitVectors(up, along.normalize());
      tail.setMatrixAt(i, at.compose(mid, turn, size));
    }
    tail.instanceMatrix.needsUpdate = true;
  }

  const eye = { x: 0, y: 0 }, pointer = { x: 0, y: 0, last: -99 };
  let clock = 0, yaw = 0, pitch = 0, nextBlink = 2, slow = false, blink = 9, idle = [0, 0], nextIdle = 0;
  const watch = ({ clientX, clientY }) => Object.assign(pointer, { x: clientX, y: clientY, last: clock });
  document.addEventListener("pointermove", watch, { passive: true });
  document.addEventListener("pointerdown", (event) => {
    watch(event);
    // A slow blink for anyone who says hello.
    if (o.visible && Math.hypot(event.clientX - eye.x, event.clientY - eye.y) < eye.reach) {
      blink = 0;
      slow = true;
    }
  }, { passive: true });

  return {
    object: o, wide: 1.05, deep: 0.8,
    place(tall, portrait) {
      o.scale.setScalar(tall ? 1.15 : portrait ? 0.95 : 0.86);
      o.position.set(tall ? 1.42 : portrait ? 1.2 : 1.06, 1.262, -1.4);
      room.updateMatrixWorld();
      const p = head.getWorldPosition(new T.Vector3()).project(cam);
      eye.x = (p.x + 1) * innerWidth / 2;
      eye.y = (1 - p.y) * innerHeight / 2;
      eye.reach = innerHeight * 0.09;
    },
    update(dt, still) {
      clock += still ? 0 : dt;
      let aimX, aimY;
      if (clock - pointer.last < 9) {
        aimX = Math.atan((pointer.x - eye.x) / (innerHeight * 0.3));
        aimY = Math.atan((pointer.y - eye.y) / (innerHeight * 0.55));
      } else {
        // With nothing to watch it looks about the room.
        if (clock > nextIdle) {
          idle = [1.6 * Math.random() - 0.8, 0.5 * Math.random() - 0.1];
          nextIdle = clock + 2 + 4 * Math.random();
        }
        [aimX, aimY] = idle;
      }
      const ease = still ? 1 : 1 - Math.exp(-dt * 7);
      yaw += (T.MathUtils.clamp(aimX - o.rotation.y, -1.15, 1.3) - yaw) * ease;
      pitch += (T.MathUtils.clamp(aimY, -0.45, 0.55) - pitch) * ease;
      head.rotation.set(pitch, yaw, -0.12 * yaw);
      blink += still ? 0 : dt;
      if (clock > nextBlink) {
        blink = 0;
        slow = Math.random() < 0.2;
        nextBlink = clock + 2.5 + 4 * Math.random();
      }
      const span = slow ? 1.1 : 0.2;
      eyes.scale.y = blink < span ? Math.max(0.08, Math.abs(1 - 2 * T.MathUtils.smoothstep(blink / span, 0, 1))) : 1;
      swish(clock);
    },
  };
}

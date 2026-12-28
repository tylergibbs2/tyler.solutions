// A pigeon that very rarely lands on the ledge outside, and knocking on the
// glass. The bird is one skinned mesh of a few faceted pieces, so it takes one
// draw, plus one for the shadow at its feet, and none while it is away.

// Its own rolls, so the seeded city and the glints keep their sequences.
let seed = Date.now() % 2147483646 + 1;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (low, high) => low + random() * (high - low);
const either = () => (random() < 0.5 ? -1 : 1);

// The model is in centimeters. It faces x and stands at the origin.
function model(T) {
  const slate = 0x6f8bb0, belly = 0x7890b4, breast = 0x7079a2, dark = 0x3d5075,
    green = 0x3d7a72, purple = 0x73567f, light = 0x94afd6, bar = 0x2d2f3b,
    flight = 0x4a5b7c, under = 0xaecbee, tail = 0x5f7599, coral = 0xe0604c,
    beak = 0x3b3440, cere = 0xeee7e0, eye = 0xf08a34;
  const positions = [], colors = [], joints = [], weights = [];
  const bones = {}, list = [];
  function bone(name, parent, x, y, z) {
    const b = new T.Bone();
    // Keep the resting place, which the moves are added to.
    b.userData.rest = new T.Vector3(x, y, z);
    b.position.set(x, y, z);
    if (parent) {
      b.position.sub(bones[parent].userData.rest);
      bones[parent].add(b);
    }
    b.userData.id = list.length;
    b.userData.at = b.position.clone();
    list.push(b);
    bones[name] = b;
  }
  const paint = new T.Color(), side = new T.Vector3(), other = new T.Vector3();
  // One facet, wound to face the way it is told.
  function facet(name, a, b, c, color, [ox, oy, oz]) {
    side.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      .cross(other.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]));
    const turned = side.x * ox + side.y * oy + side.z * oz < 0;
    paint.set(color);
    for (const p of turned ? [a, c, b] : [a, b, c]) {
      positions.push(...p);
      colors.push(paint.r, paint.g, paint.b);
      joints.push(bones[name].userData.id, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
  }
  function quad(name, a, b, c, d, color, out) {
    facet(name, a, b, c, color, out);
    facet(name, a, c, d, color, out);
  }
  // Skin rings of [x, y, half height, half width, lean, z] with flat facets.
  function loft(name, rings, sides, color) {
    const points = rings.map(([x, y, r, w, lean = 0, z = 0]) =>
      Array.from({ length: sides }, (_, j) => {
        const a = (j / sides) * Math.PI * 2;
        const up = Math.cos(a) * r;
        return [x - Math.sin(lean) * up, y + Math.cos(lean) * up, z + Math.sin(a) * w];
      }));
    for (let i = 0; i + 1 < rings.length; i++) {
      const [ax, ay, , , , az = 0] = rings[i], [bx, by, , , , bz = 0] = rings[i + 1];
      for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides;
        const p = points[i][j], q = points[i][k], r = points[i + 1][k], s = points[i + 1][j];
        quad(name, p, q, r, s, color(i, j), [
          (p[0] + q[0] + r[0] + s[0]) / 2 - ax - bx,
          (p[1] + q[1] + r[1] + s[1]) / 2 - ay - by,
          (p[2] + q[2] + r[2] + s[2]) / 2 - az - bz]);
      }
    }
    for (const [i, n] of [[0, 1], [rings.length - 1, rings.length - 2]]) {
      const [x, y, , , , z = 0] = rings[i];
      const out = [x - rings[n][0], y - rings[n][1], z - (rings[n][5] ?? 0)];
      for (let j = 1; j + 1 < sides; j++)
        facet(name, points[i][0], points[i][j], points[i][j + 1], color(Math.min(i, n), j), out);
    }
  }

  bone("stand", null, 0, 0, 0);
  bone("body", "stand", 0, 7, 0);
  bone("neck", "body", 5.4, 12, 0);
  bone("head", "neck", 7.8, 18, 0);
  bone("tail", "body", -7.5, 7.8, 0);
  loft("body", [
    [-10, 7.2, 1, 1.5], [-5.5, 8, 3, 3.5, 0.1], [0, 9.1, 4.5, 4.8, 0.2],
    [4.2, 10.9, 4.6, 4.6, 0.45], [6.6, 13, 3.3, 3.3, 0.8],
  ], 7, (i, j) => (i === 3 ? breast : j === 3 || j === 4 ? belly : slate));
  loft("neck", [
    [5.2, 11.6, 3.7, 3.7, 0.95], [7, 14.8, 2.75, 2.75, 1.2], [7.8, 18.3, 1.95, 1.95, 1.35],
  ], 7, (i, j) => (i ? (j % 3 ? green : dark) : [purple, green, purple, breast][j % 4]));
  loft("head", [
    [5.9, 19, 1, 1], [7.4, 19.5, 2.1, 1.9], [9.2, 19.4, 1.8, 1.6], [10.5, 18.9, 0.85, 0.8],
  ], 6, () => dark);
  loft("head", [[10.3, 18.9, 0.75, 0.7], [12.7, 18.1, 0.2, 0.2]], 4, () => beak);
  loft("head", [[9.9, 19.6, 0.5, 0.75], [11.3, 19.2, 0.4, 0.55]], 4, () => cere);
  for (const z of [-1, 1])
    quad("head", [7.9, 19.8, z * 1.98], [8.5, 20.3, z * 1.9], [9.1, 19.8, z * 1.86],
      [8.5, 19.2, z * 1.94], eye, [0, 0, z]);
  loft("tail", [
    [-7, 7.9, 1, 1.9], [-14.6, 6.1, 0.6, 2.2], [-17.6, 5.4, 0.35, 2.4],
  ], 4, (i) => (i ? bar : tail));

  for (const z of [-1, 1]) {
    const name = (part) => part + (z > 0 ? "R" : "L");
    // The folded wing lies along the flank, with its two bars near the back.
    bone(name("fold"), "body", 3, 12, 3 * z);
    const strips = [
      [[5.6, 12.8, 3], [6.2, 11, 4], [5, 8.8, 4]],
      [[-0.3, 13.6, 2.7], [-0.6, 10.6, 5.7], [-1, 7.2, 4.7]],
      [[-2, 13, 2.6], [-2.4, 10, 5.5], [-2.8, 6.9, 4.4]],
      [[-4, 12, 2.4], [-4.4, 9.3, 5], [-4.8, 6.5, 3.9]],
      [[-5.6, 11.2, 2.2], [-6, 8.8, 4.6], [-6.4, 6.3, 3.4]],
      [[-7.6, 10.1, 1.8], [-8, 8.2, 3.7], [-8.3, 6.3, 2.7]],
      [[-14.4, 7.1, 0.7], [-14.7, 6.7, 1.2], [-14.4, 6.2, 0.9]],
    ].map((strip) => strip.map(([x, y, d]) => [x, y, d * z]));
    const shades = [light, bar, light, bar, light, flight];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++)
      quad(name("fold"), strips[i][j], strips[i + 1][j], strips[i + 1][j + 1], strips[i][j + 1],
        shades[i], [0, j ? -0.2 : 0.4, z]);

    // The open wing replaces it in the air: an arm, and a hand of feathers.
    bone(name("arm"), "body", 3, 12, 3 * z);
    bone(name("hand"), name("arm"), 4, 12.4, 14 * z);
    // Both faces of a thin blade. The upper one is painted, the lower one pale.
    const blade = (part, a, b, c, d, color, below) => {
      const [A, B, C, D] = [a, b, c, d].map(([x, y, along]) => [x, y, along * z]);
      quad(part, A, B, C, D, color, [0, 1, 0]);
      quad(part, A, B, C, D, below, [0, -1, 0]);
    };
    const chord = [[0, light], [0.42, light], [0.56, bar], [0.68, light], [0.8, bar], [0.9, light], [1]];
    const across = (t, out) => (out
      ? [5.6 - 11.5 * t, 12.4 + 1.6 * t * (1 - t) - 0.2 * t, 14]
      : [5 - 12.5 * t, 12 + 2.4 * t * (1 - t) - 0.6 * t, 2.4]);
    for (let i = 0; i + 1 < chord.length; i++)
      blade(name("arm"), across(chord[i][0], 0), across(chord[i][0], 1),
        across(chord[i + 1][0], 1), across(chord[i + 1][0], 0), chord[i][1], under);
    // Four broad feathers, darker toward the ends.
    const tips = [[-1.5, 31], [-5.5, 29], [-8.5, 25], [-9.5, 20]];
    tips.forEach(([x, along], i) => {
      const a = across(i / 4, 1), b = across((i + 1) / 4, 1);
      const reach = (p, dx) => [p[0] + (x + dx - p[0]) * 0.55, 12.5, 14 + (along - 14) * 0.55];
      const m = reach(a, 1.5), n = reach(b, -1.3);
      blade(name("hand"), a, m, n, b, light, under);
      blade(name("hand"), m, [x + 1, 12.2, along], [x - 1, 12.2, along - 0.8], n, flight, 0x9aa1ad);
    });

    // One foot a little ahead of the other, so both show from the side.
    const foot = 1.9 * z, hip = 0.6 - 0.9 * z;
    bone(name("leg"), "stand", hip, 5.4, foot);
    loft(name("leg"), [[hip, 5.4, 0.62, 0.62, Math.PI / 2, foot], [hip, 0.2, 0.45, 0.45, Math.PI / 2, foot]],
      4, () => coral);
    for (const turn of [-0.45, 0, 0.45, Math.PI]) {
      const long = turn > 1 ? 1.5 : 3;
      loft(name("leg"), [[hip, 0.4, 0.4, 0.42, 0, foot],
        [hip + Math.cos(turn) * long, 0.15, 0.15, 0.25, 0, foot + Math.sin(turn) * long]], 4, () => coral);
    }
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("skinIndex", new T.Uint16BufferAttribute(joints, 4));
  geometry.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  const bird = new T.SkinnedMesh(geometry,
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  bird.add(bones.stand);
  bird.updateMatrixWorld(true);
  bird.bind(new T.Skeleton(list));
  bird.frustumCulled = bird.visible = false;
  return { bird, bones };
}

// ledge(x) is the height of the ledge there, snow included. busy() is true while
// an object on the desk is open, and fair() when a pigeon would be about.
export function buildPigeon({ T, renderer, world, room, cam, glazing, shadow, ledge, busy, fair, shake, requestDraw }) {
  const smooth = T.MathUtils.smoothstep, lerp = T.MathUtils.lerp;
  const { bird, bones } = model(T);
  // Clicks look past it: it is behind the glass.
  bird.raycast = () => {};
  bird.rotation.order = "YZX";
  bones.head.rotation.order = "YZX";
  shadow.visible = false;
  shadow.renderOrder = -1;
  room.add(bird, shadow);

  // Where it sits, how large it is, and where that is on the screen.
  const spot = { x: 1.1, z: -1.85, size: 0.0215, left: 0, top: 0, tall: 45 };
  let state = "away", clock = 0, wait = between(80, 260), stay = 0, ready = false;
  let facing = 1, turned = 0.25, offset = 0, spooked = false, alarm = 0, near = 0;
  let act = "look", acted = 0, hold = 0, steps = 0, beat = 0;
  const pointer = { x: 0, y: 0, on: false };

  // How it holds itself, and what it is moving toward.
  const rest = {
    yaw: 0, nod: 0, tilt: 0, lean: 0, stretch: 0.94, pitch: 0, sink: 0, puff: 1, fan: 1, open: 0,
  };
  const pose = { ...rest }, goal = { ...rest };
  // The head snaps round. The body is slower.
  const pace = { yaw: 26, nod: 22, tilt: 14, lean: 16, stretch: 11, pitch: 11, sink: 16, puff: 9, fan: 9, open: 12 };
  const wing = { lift: 0, trail: 0, sweep: 0 }, leg = { swing: 0, tuck: 0, step: 0 };

  const wings = [["R", 1], ["L", -1]].map(([side, z]) =>
    ({ z, fold: bones["fold" + side], arm: bones["arm" + side], hand: bones["hand" + side] }));
  function put() {
    const { body, neck, head, tail, legR, legL } = bones;
    body.rotation.z = pose.pitch;
    body.position.y = body.userData.at.y - pose.sink;
    body.scale.set(1, pose.puff, pose.puff);
    neck.rotation.z = -pose.lean;
    neck.scale.y = pose.stretch;
    // Keep the head level whatever the body does.
    head.rotation.set(pose.tilt, pose.yaw, pose.nod + pose.lean - pose.pitch);
    head.scale.y = 1 / pose.stretch;
    tail.scale.z = pose.fan;
    const folded = Math.max(0.001, 1 - smooth(pose.open, 0.1, 0.45));
    const spread = Math.max(0.001, smooth(pose.open, 0.15, 0.75));
    for (const { z, fold, arm, hand } of wings) {
      fold.scale.setScalar(folded);
      arm.scale.setScalar(spread);
      arm.rotation.set(-z * wing.lift, -z * wing.sweep * 0.5, 0);
      hand.rotation.set(-z * wing.trail, -z * wing.sweep, 0);
    }
    legR.scale.y = legL.scale.y = (1 - pose.sink / 5.4) * (1 - 0.4 * leg.tuck);
    const swing = leg.swing - 1.4 * leg.tuck;
    legR.rotation.z = swing + leg.step;
    legL.rotation.z = swing - leg.step;
    // Legs hang from the body in the air and stand on their own otherwise.
    legR.position.y = legL.position.y = legR.userData.at.y - pose.sink;
  }
  const at = new T.Vector3(), ahead = new T.Vector3();
  const path = new T.CubicBezierCurve3(
    new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3());
  const standing = () => (facing > 0 ? 0 : Math.PI) - facing * turned;
  // The short way round from one heading to another.
  const toward = (from, to, by) =>
    from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * by;
  const heading = () => Math.atan2(-ahead.z, ahead.x);
  function flap(phase, high, low) {
    const s = Math.sin(phase);
    wing.lift = lerp(low, high, 0.5 + 0.5 * s);
    // The hand trails the arm and folds back on the way up.
    wing.trail = -0.5 * Math.cos(phase);
    wing.sweep = 0.55 * Math.max(0, Math.cos(phase));
  }
  function shade() {
    const height = bird.position.y - ledge(bird.position.x);
    const dark = state === "away" ? 0 : (1 - height / 0.45) * smooth(bird.position.z, -2.15, -1.95);
    shadow.visible = dark > 0.02;
    if (!shadow.visible) return;
    shadow.position.set(bird.position.x, ledge(bird.position.x) + 0.003, -1.84);
    shadow.scale.set(spot.size * 24, 0.15, 1);
    shadow.material.opacity = 0.9 * dark;
  }
  function land() {
    state = "perch";
    clock = 0;
    offset = beat = steps = alarm = near = 0;
    turned = between(0.12, 0.38);
    stay = between(26, 60);
    act = "settle";
    acted = 0;
    hold = 0.85;
    bird.position.set(spot.x, ledge(spot.x), spot.z);
  }
  function arrive() {
    const side = either();
    facing = -side;
    state = "arrive";
    clock = 0;
    spooked = false;
    path.v0.set(side * 11, 5.6, -9);
    path.v1.set(side * 6, 4.6, -7.5);
    path.v2.set(spot.x + side * 0.75, ledge(spot.x) + 0.45, spot.z - 2);
    path.v3.set(spot.x, ledge(spot.x), spot.z);
    bird.visible = true;
    bird.scale.setScalar(spot.size);
  }
  function leave(fast) {
    if (state !== "perch") return;
    state = "leave";
    clock = 0;
    spooked = fast;
    // Away from the pointer if there is one, otherwise the way it faces.
    const side = fast && pointer.on ? (pointer.x < spot.left ? 1 : -1) : facing;
    const { x, y, z } = bird.position;
    path.v0.set(x, y, z);
    path.v1.set(x + side * 0.35, y + 1, z - 1);
    path.v2.set(x + side * 4, y + (fast ? 2.7 : 2), z - 3.6);
    path.v3.set(side * 11.5, y + (fast ? 5.6 : 4.4), -8.5);
  }

  function choose() {
    acted = 0;
    const roll = random();
    act = roll < 0.66 ? "look" : roll < 0.78 ? "peck" : roll < 0.88 ? "step"
      : roll < 0.94 ? "peer" : "ruffle";
    // It never turns round, so it can only walk so far.
    if (act === "step" && offset * facing > 0.05) act = "look";
    Object.assign(goal, rest);
    if (act === "look") {
      goal.yaw = random() < 0.3 ? between(-0.2, 0.2) : either() * between(0.45, 1.35);
      goal.nod = between(-0.22, 0.14);
      goal.tilt = random() < 0.25 ? either() * 0.22 : 0;
      goal.stretch = between(0.9, 1.04);
      // Mostly quick glances, now and then a long one.
      hold = random() < 0.18 ? between(1.3, 2.6) : between(0.2, 1);
    } else if (act === "peer") {
      goal.yaw = -facing * between(1, 1.3);
      goal.tilt = either() * between(0.4, 0.55);
      goal.nod = -0.25;
      goal.lean = 0.2;
      hold = between(1.3, 2.2);
    } else if (act === "peck") hold = between(0.85, 1.15);
    else if (act === "step") {
      steps = random() < 0.5 ? 1 : 2;
      hold = steps * 0.4;
      beat = offset;
    } else hold = 1.05;
  }
  function perch(dt) {
    clock += dt;
    acted += dt;
    leg.step = leg.swing = leg.tuck = 0;
    if (act === "settle") {
      // Two flaps for balance while it turns side on, then the wings fold.
      const t = acted / hold;
      goal.open = t < 0.42 ? 1 : 0;
      goal.pitch = 0.5 * (1 - smooth(t, 0, 0.45)) - 0.16 * Math.sin(Math.PI * smooth(t, 0.3, 1));
      goal.sink = 1.3 * (1 - smooth(t, 0.05, 0.6));
      goal.fan = t < 0.5 ? 2.6 : 1;
      goal.lean = goal.nod = goal.yaw = 0;
      flap(1.6 + acted * 31, 1.35, 0.75);
      bird.rotation.y = toward(bird.rotation.y, standing(), 1 - Math.exp(-dt * 7));
      if (spooked && t > 0.4) return leave(true);
    } else if (act === "alert") {
      Object.assign(goal, rest);
      goal.stretch = 1.24;
      goal.lean = -0.16;
      goal.pitch = 0.1;
      goal.puff = 0.94;
      goal.sink = -0.35;
      goal.yaw = -facing * 0.95;
      goal.nod = 0.05;
    } else if (act === "peck") {
      const down = smooth(acted, 0, 0.2) * (1 - smooth(acted, hold - 0.28, hold));
      const jab = Math.max(0, Math.sin((acted - 0.16) * 19)) * down;
      goal.pitch = -0.62 * down;
      goal.lean = 1.12 * down + 0.42 * jab;
      goal.nod = -0.75 * down;
    } else if (act === "step") {
      // The head goes first and waits while the body walks up to it.
      const q = Math.min(steps, acted / 0.4), part = q % 1;
      goal.lean = 0.42 * (smooth(part, 0, 0.28) - smooth(part, 0.3, 0.95));
      offset = beat + facing * 0.045 * (Math.floor(q) + smooth(part, 0.2, 0.95)) * (spot.size / 0.0215);
      leg.step = 0.38 * Math.sin(part * Math.PI) * (Math.floor(q) % 2 ? -1 : 1);
    } else if (act === "ruffle") {
      const up = Math.sin(Math.PI * Math.min(1, acted / hold));
      goal.puff = 1 + 0.17 * up;
      goal.fan = 1 + 0.5 * up;
      goal.stretch = 0.94 - 0.12 * up;
    }
    for (const key in pose)
      pose[key] += (goal[key] - pose[key]) * (1 - Math.exp(-dt * pace[key] * (act === "settle" && key === "open" ? 1.4 : 1)));
    bones.body.rotation.x = act === "ruffle"
      ? 0.09 * Math.sin(acted * 48) * Math.sin(Math.PI * Math.min(1, acted / hold)) : 0;
    if (act !== "settle")
      bird.rotation.y = toward(bird.rotation.y, standing(), 1 - Math.exp(-dt * 7));
    bird.position.set(spot.x + offset, ledge(spot.x + offset), spot.z);
    if (act !== "settle") watch(dt);
    if (state !== "perch") return;
    if (alarm <= 0 && acted > hold) {
      if (clock > stay) leave(false);
      else choose();
    }
  }
  // First it freezes and looks. If the pointer keeps coming, or stays, it goes.
  function startle(seconds) {
    if (act !== "alert") {
      act = "alert";
      acted = near = 0;
    }
    alarm = Math.max(alarm, seconds);
  }
  function watch(dt) {
    const away = pointer.on && !busy()
      ? Math.hypot(pointer.x - spot.left, pointer.y - spot.top) / spot.tall : Infinity;
    if (away < 3) {
      startle(1.1);
      near += dt;
      if ((away < 1.7 && acted > 0.2) || near > 2.3) return leave(true);
    }
    if (alarm > 0) {
      alarm -= dt;
      if (alarm <= 0) hold = 0;
    }
  }

  const flightTime = 2.7;
  function glide(dt) {
    clock += dt;
    const t = Math.min(1, clock / flightTime);
    const u = 1 - (1 - t) ** 1.7;
    path.getPoint(u, at);
    path.getTangent(Math.min(u, 0.985), ahead);
    bird.position.copy(at);
    bird.rotation.set(-0.25 * facing * Math.sin(Math.PI * t), heading(), 0);
    // Wings out, a few beats on the way in, then a flare with the feet forward.
    const flare = smooth(t, 0.7, 0.93);
    Object.assign(pose, rest);
    pose.open = 1;
    pose.pitch = lerp(-0.42, 0.62, flare);
    pose.lean = lerp(0.5, 0.1, flare);
    pose.stretch = 1.05;
    pose.fan = lerp(1.3, 3, flare);
    leg.tuck = 1 - smooth(t, 0.6, 0.8);
    leg.swing = 0.6 * flare;
    leg.step = 0;
    const beating = Math.max(1 - smooth(t, 0.3, 0.42), flare);
    flap(clock * 36, lerp(0.3, 1.15, beating), lerp(0.2, lerp(-0.45, 0.15, flare), beating));
    wing.trail *= beating;
    wing.sweep = lerp(0.25, wing.sweep, beating);
    if (t === 1) land();
  }
  function depart(dt) {
    const before = clock;
    clock += dt;
    const crouch = spooked ? 0.11 : 0.26;
    if (clock < crouch) {
      const q = clock / crouch;
      Object.assign(goal, rest);
      goal.sink = 2;
      goal.pitch = -0.2;
      goal.lean = 0.25;
      goal.open = q > 0.45 ? 1 : 0;
      wing.lift = 1.3;
      wing.trail = wing.sweep = 0;
      for (const key in pose) pose[key] += (goal[key] - pose[key]) * (1 - Math.exp(-dt * 24));
      return;
    }
    if (before < crouch) {
      bones.body.rotation.x = leg.step = 0;
      document.dispatchEvent(new CustomEvent("cue", { detail: { name: "wings" } }));
    }
    const t = Math.min(1, (clock - crouch) / (spooked ? 2 : 2.5));
    const u = t ** 1.25;
    path.getPoint(u, at);
    path.getTangent(Math.max(u, 0.02), ahead);
    bird.position.copy(at);
    const was = bird.rotation.y;
    bird.rotation.y = toward(was, heading(), 1 - Math.exp(-dt * 6.5));
    // Bank into the turn.
    const bank = T.MathUtils.clamp((bird.rotation.y - was) / dt * 0.12, -0.5, 0.5);
    bird.rotation.x += (bank - bird.rotation.x) * (1 - Math.exp(-dt * 7.5));
    const level = smooth(t, 0.12, 0.5);
    Object.assign(goal, rest);
    goal.open = 1;
    goal.pitch = lerp(0.42, -0.26, level);
    goal.lean = lerp(0.2, 0.5, level);
    goal.fan = lerp(2.4, 1.2, level);
    goal.stretch = 1.05;
    for (const key in pose) pose[key] += (goal[key] - pose[key]) * (1 - Math.exp(-dt * 16));
    leg.tuck = smooth(t, 0.05, 0.3);
    leg.swing = -0.5 * (1 - leg.tuck);
    // Hard clattering beats at first, easing once it has some speed.
    beat = (before < crouch ? 1.4 : beat) + dt * lerp(spooked ? 58 : 50, 38, level);
    flap(beat, lerp(1.4, 0.95, level), lerp(-0.75, -0.5, level));
    if (t === 1) {
      state = "away";
      bird.visible = shadow.visible = false;
      wait = between(480, 1300);
    }
  }

  // Knocking. Only the bare glass counts, so check that nothing on the desk or
  // around the window is in front of it.
  const ray = new T.Raycaster(), aim = new T.Vector2();
  const shown = (o) => !o || (o.visible && shown(o.parent));
  function onGlass(x, y) {
    ray.setFromCamera(aim.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), cam);
    const first = ray.intersectObject(world, true).find(({ object }) => object === glazing ||
      (![object.material].flat()[0].transparent && shown(object)));
    return first?.object === glazing;
  }
  let knocked = -Infinity, tremble = 0;
  document.addEventListener("click", (event) => {
    if (busy() || event.target.closest?.("button, a, dialog, .controls")) return;
    const now = performance.now();
    if (now - knocked < 380 || !onGlass(event.clientX, event.clientY)) return;
    knocked = now;
    tremble = 0.4;
    document.dispatchEvent(new CustomEvent("knock"));
    document.dispatchEvent(new CustomEvent("cue", { detail: { name: "knock" } }));
    if (state === "arrive" || (state === "perch" && act === "settle")) spooked = true;
    if (state !== "perch" || act === "settle") return;
    const away = Math.hypot(event.clientX - spot.left, event.clientY - spot.top) / spot.tall;
    // Close by, or for the second time, is too much for it.
    if (away < 6 || act === "alert") leave(true);
    else startle(1.8);
  });
  document.addEventListener("pointermove", ({ pointerType, clientX, clientY }) => {
    pointer.on = pointerType !== "touch";
    pointer.x = clientX;
    pointer.y = clientY;
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => (pointer.on = false));
  // There is no hover on a touch screen, so a tap nearby does it.
  document.addEventListener("pointerdown", ({ pointerType, clientX, clientY }) => {
    if (pointerType !== "touch" || busy() || state !== "perch" ||
      document.body.classList.contains("paused")) return;
    if (Math.hypot(clientX - spot.left, clientY - spot.top) > spot.tall * 2.2) return;
    if (act === "settle") spooked = true;
    else leave(true);
  }, { passive: true });

  return {
    // Between the monitor and the lamp, clear of both at every width.
    place(tall, portrait) {
      spot.x = tall ? 1.48 : portrait ? 1.25 : 1.12;
      spot.size = tall ? 0.031 : portrait ? 0.025 : 0.0215;
      spot.z = tall ? -1.88 : -1.85;
      bird.scale.setScalar(spot.size);
      if (state === "perch") bird.position.set(spot.x + offset, ledge(spot.x), spot.z);
      const y = ledge(spot.x);
      const foot = room.localToWorld(at.set(spot.x, y, spot.z)).project(cam).y;
      const top = room.localToWorld(at.set(spot.x, y + spot.size * 21, spot.z)).project(cam);
      spot.left = (top.x + 1) * innerWidth / 2;
      spot.tall = (top.y - foot) * innerHeight / 2;
      spot.top = (1 - top.y) * innerHeight / 2 + spot.tall / 2;
    },
    // Bring it on now, for testing. With motion off it is simply there.
    come() {
      if (state !== "away") return;
      arrive();
      if (document.body.classList.contains("paused")) {
        land();
        act = "look";
        hold = 1;
        Object.assign(pose, rest);
        Object.assign(goal, rest);
        bird.rotation.set(0, standing(), 0);
        leg.swing = leg.tuck = leg.step = 0;
        put();
        shade();
      }
      requestDraw();
    },
    update(dt) {
      if (tremble > 0) {
        tremble = dt ? Math.max(0, tremble - dt) : 0;
        shake.value = 0.022 * (tremble / 0.4) ** 2 * Math.sin(tremble * 75);
      }
      if (!dt) return;
      if (state === "away") {
        // Nothing lands while the desk is in use or a pointer rests by the ledge.
        if (busy()) return;
        wait -= dt;
        if (wait < 8 && !ready) {
          // Have its shader waiting, so it doesn't hold up the frame it arrives.
          ready = true;
          renderer.compileAsync(bird, cam, world);
        }
        if (wait > 0) return;
        if (!fair() || (pointer.on &&
          Math.hypot(pointer.x - spot.left, pointer.y - spot.top) < spot.tall * 4))
          wait = between(12, 40);
        else arrive();
        return;
      }
      if (state === "arrive") glide(dt);
      else if (state === "perch") perch(dt);
      else depart(dt);
      put();
      shade();
    },
  };
}

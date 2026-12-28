// One wind for the whole scene. Now and then a gust crosses the city from one
// side to the other, and the trees, people, rain and leaves all read it here,
// so everything it passes moves together. It only depends on elapsed, the
// scene's own clock, so it stands still whenever the scene does.
// A var, so that modules can also find it on window.
var wind = (() => {
  // A gust rolls in from beyond the banks, in city units and units a second.
  const edge = 24, pace = 11;
  // Its own rolls, different on every visit, so nothing else has to share them.
  const visit = (Date.now() % 9973) / 7;
  const roll = (id, trait) => {
    const n = Math.sin((id + visit) * 127.1 + trait * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const prevailing = roll(0, 1) < 0.5 ? -1 : 1;
  const uniforms = {
    windTime: { value: 0 },
    windStart: { value: 0 },
    windLength: { value: 1 },
    windPush: { value: [0, 0] },
  };
  let gust;
  function plan(id, start) {
    // Mostly from the same side, a little toward or away from the window.
    const side = roll(id, 2) < 0.8 ? prevailing : -prevailing;
    const slant = (roll(id, 3) - 0.5) * 0.9;
    gust = {
      id, start, side,
      length: 3 + 4 * roll(id, 4),
      peak: 0.6 + 0.4 * roll(id, 5),
      x: side * Math.cos(slant),
      z: Math.sin(slant),
    };
  }
  plan(1, 14 + 26 * roll(1, 6));
  function follow(time) {
    while (time > gust.start + gust.length + (2 * edge) / pace)
      plan(gust.id + 1, gust.start + 25 + 45 * roll(gust.id + 1, 6));
    return gust;
  }
  // Seconds since the front went by, negative while it is still on its way.
  function since(time, x) {
    const { start, side } = follow(time);
    return time - start - (Math.max(-edge, Math.min(edge, x * side)) + edge) / pace;
  }
  const ease = (n) => {
    const t = Math.max(0, Math.min(1, n));
    return t * t * (3 - 2 * t);
  };
  // A quick rise, a flutter and a slow fall. The shader below matches this.
  function at(time, x = 0) {
    const age = since(time, x), { length, peak } = gust;
    if (age <= 0 || age >= length) return 0;
    return peak * ease(age / 0.9) * (1 - ease((age / length - 0.3) / 0.7)) *
      (0.88 + 0.08 * Math.cos(age * 4.6) + 0.04 * Math.cos(age * 7.9));
  }
  return {
    at,
    since,
    // The side it mostly comes from, for the whole visit.
    prevailing,
    uniforms,
    get strength() {
      return at(elapsed);
    },
    // Which way it blows across (x) and toward the window (z).
    get direction() {
      return follow(elapsed);
    },
    // Start one now, unless one is already crossing.
    blow() {
      if (follow(elapsed).start > elapsed) plan(gust.id, elapsed);
    },
    // Bring the shader up to date.
    shade(time) {
      const { start, length, peak, x, z } = follow(time);
      // A graphics card loses track of fractions in a large number, so its clock
      // starts over every 1000 seconds. Each beat below fits a whole number of
      // times into that, so nothing jumps.
      const base = Math.floor(time / 1000) * 1000;
      uniforms.windTime.value = time - base;
      uniforms.windStart.value = start - base;
      uniforms.windLength.value = length;
      uniforms.windPush.value[0] = x * peak;
      uniforms.windPush.value[1] = z * peak;
    },
    // Bend whatever has a sway of (its own beat from 0 to 1, how far it gives)
    // from the ground up. The bend only depends on the height and the beat, so
    // parts that touch stay together and the foot stays planted.
    vertexPars: `
      attribute vec2 sway;
      uniform float windTime; uniform float windStart; uniform float windLength;
      uniform vec2 windPush;
      vec2 bend(vec3 at, float ground) {
        if (sway.y <= 0.0) return vec2(0.0);
        float high = max(0.0, at.y - ground);
        float age = windTime - windStart - 0.35 * sway.x
          - (at.x * sign(windPush.x) + ${edge}.0) / ${pace}.0;
        float gust = smoothstep(0.0, 0.9, age) * (1.0 - smoothstep(0.3, 1.0, age / windLength))
          * (0.88 + 0.08 * cos(age * 4.6) + 0.04 * cos(age * 7.9));
        // Rock back and forth about the lean, each tree at its own rate.
        float beat = 6.2832 * sway.x;
        float turn = 6.28318530718 * windTime / 1000.0;
        float rock = sin(turn * floor(541.5 + 207.0 * sway.x) + beat);
        vec2 lean = windPush * gust * (0.8 + 0.3 * rock);
        lean.y += gust * 0.16 * sin(turn * 462.0 + beat * 2.0);
        // Between gusts a faint breeze comes and goes.
        float breeze = 0.07 * pow(max(0.0, sin(turn * 21.0 + at.x * 0.02 * sign(windPush.x))), 2.0);
        lean += breeze * vec2(sign(windPush.x) + rock, 0.6 * sin(turn * 271.0 + beat));
        return sway.y * high * high * lean;
      }
`,
  };
})();

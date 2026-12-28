// The room by ear. Every sound is worked out from scratch, so there are no
// recordings to load, and nothing here is built until the sound is turned on.
// The city plays through `outside`, which dulls near the desk, and things in
// the room through `inside`.
const sounds = (() => {
  // How far ahead clacks and drops are queued, which rides out a slow frame.
  const ahead = 0.2;
  // Where the city's treble ends, at home and close to the desk.
  const open = 18000, dulled = 2000;
  const voices = new Set();
  let context, inside, outside, gate, muffler, noise, kit;
  let quiet, near, clock, clacked, reading, timer;
  let bed, bedLevel, nextDrop, trickle, shower;
  let paper, paperTone, paperLevel;
  let leaf = 0, leafAt = 0, knocked = -1;

  const between = (low, high) => low + (high - low) * Math.random();
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (x, low = 0, high = 1) => Math.max(low, Math.min(high, x));
  const awake = () =>
    soundRequested && context === audio && context?.state === "running" && !document.hidden;
  const live = () => awake() && !document.body.classList.contains("paused");

  // Something hard, struck once: a few tones that die away at their own rates
  // under a short burst of noise. Each mode is [frequency, level, decay].
  function strike(seconds, modes, burst, decay, dull = 0) {
    const { sampleRate } = context;
    const buffer = context.createBuffer(1, Math.ceil(seconds * sampleRate), sampleRate);
    const out = buffer.getChannelData(0);
    // Each tone rings by itself: every sample follows from the two before it.
    for (const [frequency, level, fall] of modes) {
      const turn = 2 * Math.PI * frequency / sampleRate, phase = between(0, 1.2);
      const fade = Math.exp(-1 / (fall * sampleRate));
      const again = 2 * fade * Math.cos(turn), back = fade * fade;
      let before = level * Math.sin(phase - turn) / fade, ring = level * Math.sin(phase);
      for (let i = 0; i < out.length; i++) {
        out[i] += ring;
        const following = again * ring - back * before;
        before = ring;
        ring = following;
      }
    }
    const fade = Math.exp(-1 / (decay * sampleRate));
    let grit = 0, peak = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sampleRate;
      grit += (between(-1, 1) - grit) * (1 - dull);
      out[i] += burst * grit;
      burst *= fade;
      // Ease in over a third of a millisecond, and end on nothing.
      out[i] *= Math.min(1, t * 3000) * Math.min(1, (seconds - t) * 300);
      peak = Math.max(peak, Math.abs(out[i]));
    }
    for (let i = 0; i < out.length; i++) out[i] /= peak;
    return buffer;
  }
  const several = (count, make) => Array.from({ length: count }, (_, i) => make(i));

  function buildKit() {
    const paperGrain = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const out = paperGrain.getChannelData(0);
    // Dry fibers let go in tiny snaps, over a thin hiss of page on page.
    let snap = 0, fall = 0.99;
    for (let i = 0; i < out.length; i++) {
      if (Math.random() < 170 / context.sampleRate) {
        snap = Math.max(snap, Math.random() ** 2.5);
        fall = Math.exp(-1 / (between(0.0008, 0.007) * context.sampleRate));
      }
      snap *= fall;
      out[i] = between(-1, 1) * (0.16 + 0.84 * snap);
    }
    return {
      paper: paperGrain,
      // Small drops tick high on the glass and fat ones land lower.
      drops: several(26, (i) => {
        const size = i / 25;
        const pitch = 4300 * 0.31 ** size * between(0.9, 1.1);
        return strike(0.05 + 0.05 * size, [
          [pitch, 1, 0.004 + 0.009 * size],
          [pitch * between(1.52, 1.75), 0.45, 0.003 + 0.004 * size],
          [pitch * between(2.3, 2.7), 0.2, 0.002],
          [pitch * 0.42, 0.5 * size, 0.012],
        ], 0.7, 0.0012);
      }),
      // The leading wheel of a pair clicks and the one behind lands heavier.
      wheels: [
        several(4, () => strike(0.14, [
          [between(500, 540), 0.8, 0.02], [between(1090, 1180), 0.8, 0.014],
          [between(1850, 2050), 0.45, 0.009], [between(3000, 3300), 0.16, 0.005],
        ], 0.6, 0.004, 0.5)),
        several(4, () => strike(0.18, [
          [between(290, 315), 1, 0.032], [between(720, 780), 0.75, 0.02],
          [between(1380, 1500), 0.4, 0.012], [between(2450, 2650), 0.12, 0.006],
        ], 0.6, 0.006, 0.65)),
      ],
      click: strike(0.05, [[2350, 0.7, 0.004], [3900, 0.5, 0.003], [6100, 0.2, 0.002]], 0.8, 0.0012),
      clack: strike(0.08, [[840, 0.8, 0.009], [1720, 0.8, 0.006], [3150, 0.4, 0.004]], 0.8, 0.002, 0.2),
      // A pane is stiff and held at its edges, so it gives a short, stopped note.
      knuckles: several(3, () => strike(0.2, [
        [between(228, 244), 1, 0.026], [between(520, 560), 0.7, 0.019],
        [between(1180, 1270), 0.34, 0.012], [between(2350, 2600), 0.16, 0.007],
      ], 0.35, 0.003, 0.6)),
      flop: strike(0.2, [[150, 0.3, 0.03]], 1, 0.028, 0.8),
    };
  }

  // Sound left over a moment ago shouldn't be waiting when the visitor returns.
  function hush(at = 0) {
    if (!context) return;
    for (const voice of voices) voice.stop(at);
    voices.clear();
    bed = bedLevel = paper = null;
    timer = null;
    nextDrop = trickle = 0;
  }
  function track(source, ...nodes) {
    voices.add(source);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
      for (const node of nodes) node.disconnect();
    };
    return source;
  }
  function play(buffer, bus, at, level, rate = 1, pan = 0) {
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = level;
    if (pan) {
      const place = context.createStereoPanner();
      place.pan.value = clamp(pan, -1, 1);
      track(source, gain, place).connect(gain).connect(place).connect(bus);
    } else track(source, gain).connect(gain).connect(bus);
    source.start(at);
  }

  function connect(next) {
    hush();
    context = next;
    gate = context.createGain();
    inside = context.createGain();
    outside = context.createGain();
    muffler = context.createBiquadFilter();
    muffler.Q.value = -3;
    muffler.frequency.value = open;
    outside.connect(muffler).connect(gate);
    // Pausing stops the city, not the things on the desk.
    gate.connect(context.destination);
    inside.connect(context.destination);
    quiet = document.body.classList.contains("paused");
    gate.gain.value = quiet ? 0 : 1;
    noise = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = between(-1, 1);
    kit = buildKit();
    near = reading = clock = null;
    clacked = 0;
    shower = 1;
    knocked = -1;
  }

  // Leaning over the desk puts the window behind the visitor's attention.
  function lean(amount) {
    if (amount === near) return;
    const now = context.currentTime;
    // The first setting after the sound comes on has nothing to glide from.
    const glide = near === null ? 0.001 : 0.05;
    near = amount;
    muffler.frequency.setTargetAtTime(open * (dulled / open) ** amount, now, glide);
    outside.gain.setTargetAtTime(1 - 0.32 * amount, now, glide);
  }

  // Drops land one by one, at random moments, in spells that come and go. Two
  // loops of unequal length lie faintly beneath and take hours to line up.
  function rain() {
    const now = context.currentTime;
    const falling = weather.exterior.rain;
    if (!falling) {
      if (bed) {
        bedLevel.gain.setTargetAtTime(0, now, 0.8);
        for (const source of bed) source.stop(now + 5);
        bed = null;
      }
      return;
    }
    const gust = clamp(window.wind?.strength || 0);
    if (!bed) {
      const tone = context.createBiquadFilter();
      bedLevel = context.createGain();
      tone.type = "bandpass";
      tone.frequency.value = 1300;
      tone.Q.value = 0.35;
      bedLevel.gain.value = 0;
      tone.connect(bedLevel).connect(outside);
      bed = [[0.93, 3.71], [0.71, 2.93]].map(([rate, length], i) => {
        const source = context.createBufferSource();
        source.buffer = noise;
        source.loop = true;
        source.loopEnd = length;
        source.playbackRate.value = rate;
        (i ? track(source, tone, bedLevel) : track(source)).connect(tone);
        source.start(now, between(0, 2.9));
        return source;
      });
      nextDrop = now + between(0.05, 0.3);
    }
    bedLevel.gain.setTargetAtTime(0.0004 * (0.75 + 0.25 * shower) * (1 + 0.5 * gust), now, 0.7);
    // After a gap, carry on from now instead of catching up.
    if (nextDrop < now) nextDrop = now + between(0, 0.1);
    while (nextDrop < now + 2 * ahead) {
      const size = Math.random() ** 1.7;
      const level = 0.0017 + 0.0105 * Math.random() ** 3.2 * (0.5 + 0.5 * size);
      play(kit.drops[Math.floor(size * 25.99)], outside, nextDrop,
        level * (1 + 0.25 * gust), between(0.88, 1.13), between(-0.85, 0.85));
      shower = clamp(shower + between(-0.13, 0.13), 0.45, 1.5);
      // Now and then one runs into its neighbors and they fall close together.
      if (!trickle && Math.random() < 0.05) trickle = 2 + Math.floor(Math.random() * 3);
      if (trickle) {
        trickle--;
        nextDrop += between(0.018, 0.07);
      } else
        nextDrop += Math.min(0.9, -Math.log(1 - Math.random()) * 0.125 / (shower * (1 + 0.7 * gust)));
    }
  }
  // The picture holds still while something is being read, but rain keeps on.
  // A silent sound ends every so often to top it up, and stops with the audio.
  function tick() {
    if (timer || !live() || !reading || !weather.exterior.rain) return;
    const mine = timer = context.createBufferSource();
    timer.buffer = kit.flop;
    const release = track(timer).onended;
    timer.onended = () => {
      release();
      // hush() may have let go of this one already.
      if (timer !== mine) return;
      timer = null;
      if (live() && reading) rain();
      tick();
    };
    timer.start();
  }

  // Called on each drawn frame. `amount` is how near the camera is to the desk.
  function update(elapsed, amount, resting) {
    if (!context || context !== audio || context.state !== "running") return;
    const now = context.currentTime;
    const silent = document.body.classList.contains("paused");
    if (silent !== quiet) {
      quiet = silent;
      gate.gain.setTargetAtTime(silent ? 0 : 1, now, 0.02);
      if (silent) hush(now + 0.15);
    }
    if (!live()) return;
    lean(amount);
    // The audio clock moves in steps, so follow it loosely.
    const offset = now - elapsed;
    clock = clock === null || Math.abs(offset - clock) > 0.05
      ? offset : clock + 0.1 * (offset - clock);
    reading = resting;
    rain();
    tick();
  }

  // Wheels over rail joints. The rails are one car long, so every car meets a
  // joint at once and the beat follows from the speed and the axles alone.
  // `place` is how far the train's lead car is past the middle of the view.
  function train(elapsed, place, speed, pitch, axles, length, direction, fade) {
    if (!live() || clock === null) return;
    const until = elapsed + ahead;
    clacked = clamp(clacked, elapsed, until);
    for (let i = 0; i < axles.length; i++) {
      const from = place + (clacked - elapsed) * speed + axles[i];
      for (let joint = Math.floor(from / pitch) + 1; ; joint++) {
        const at = elapsed + (joint * pitch - axles[i] - place) / speed;
        if (at > until) break;
        const nose = place + (at - elapsed) * speed + pitch / 2;
        const tail = nose - length;
        const nearest = clamp(0, tail, nose);
        const level = fade * between(0.75, 1.1) / (1 + (nearest / 13) ** 2);
        if (level < 0.03) continue;
        const middle = clamp((Math.max(tail, -22) + Math.min(nose, 22)) / 2, -22, 22);
        const heavy = i % 2;
        play(pick(kit.wheels[heavy]), outside,
          Math.max(context.currentTime, clock + at + between(-0.003, 0.003)),
          level * (heavy ? 0.0115 : 0.0082), between(0.96, 1.04),
          (direction * 0.8 * middle) / 22);
      }
    }
    clacked = until;
  }

  // A page turning, told how far over it is (0 to 1) as it moves.
  function page(over) {
    const moved = over - leaf, time = performance.now();
    const speed = Math.min(2.4, Math.abs(moved) / Math.max(0.004, (time - leafAt) / 1000));
    leafAt = time;
    leaf = over;
    if (!moved || !live()) return;
    const now = context.currentTime;
    const opening = moved > 0;
    if (!paper) {
      paper = context.createBufferSource();
      paperTone = context.createBiquadFilter();
      paperLevel = context.createGain();
      paper.buffer = kit.paper;
      paper.loop = true;
      paper.playbackRate.value = between(0.85, 1.05);
      paperTone.type = "bandpass";
      paperTone.Q.value = 0.6;
      paperTone.frequency.value = 1800;
      paperLevel.gain.value = 0;
      const mine = track(paper, paperTone, paperLevel);
      const release = paper.onended;
      paper.onended = () => {
        release();
        if (paper === mine) paper = null;
      };
      paper.connect(paperTone).connect(paperLevel).connect(inside);
      paper.start(now, between(0, 1.9));
    }
    // It brightens as the sheet lifts and bends, and fades if it stops moving.
    const bend = Math.sin(Math.PI * over);
    paperTone.frequency.setTargetAtTime((opening ? 1900 : 1500) + 1700 * bend, now, 0.04);
    paperLevel.gain.cancelScheduledValues(now);
    paperLevel.gain.setTargetAtTime((opening ? 0.028 : 0.015) * Math.min(1.1, speed / 1.6), now, 0.03);
    paperLevel.gain.setTargetAtTime(0, now + 0.07, 0.045);
    paper.stop(now + 0.45);
    // The sheet comes to rest on the ones beneath.
    const rest = opening ? 0.94 : 0.06;
    if ((over - rest) * (over - moved - rest) < 0)
      play(kit.flop, inside, now, opening ? 0.012 : 0.0065, between(0.9, 1.1));
  }

  const named = {
    // The spring takes up, then the contact goes over. Off is lower and quicker.
    switch({ on = true }) {
      const now = context.currentTime + 0.002, rate = between(0.97, 1.03);
      play(on ? kit.click : kit.clack, inside, now, on ? 0.009 : 0.015, rate * (on ? 1 : 0.88));
      play(on ? kit.clack : kit.click, inside, now + (on ? 0.058 : 0.037) * between(0.92, 1.08),
        on ? 0.02 : 0.008, rate * (on ? 1.12 : 0.8));
    },
    knock({ pan = 0 }) {
      let at = context.currentTime + 0.002;
      if (knocked >= 0 && at - knocked < 0.5) return;
      knocked = at;
      const count = Math.random() < 0.4 ? 2 : 3;
      for (let i = 0; i < count; i++) {
        play(pick(kit.knuckles), inside, at, 0.026 * between(0.72, 1), between(0.95, 1.05), pan);
        at += between(0.125, 0.175);
      }
    },
    // Wings clap hard on the way up, then thin out as the bird gets away.
    wings({ pan = 0 }) {
      const start = context.currentTime + 0.01, count = 9 + Math.floor(Math.random() * 3);
      const source = context.createBufferSource(), tone = context.createBiquadFilter();
      const beat = context.createGain(), place = context.createStereoPanner();
      const away = pan < 0 ? -1 : 1;
      source.buffer = noise;
      source.loop = true;
      tone.type = "bandpass";
      tone.Q.value = 0.8;
      tone.frequency.setValueAtTime(1250, start);
      tone.frequency.exponentialRampToValueAtTime(520, start + 1.3);
      place.pan.setValueAtTime(clamp(pan, -0.9, 0.9), start);
      place.pan.linearRampToValueAtTime(clamp(pan + 0.5 * away, -0.95, 0.95), start + 1.3);
      beat.gain.setValueAtTime(0, start);
      let at = start;
      for (let i = 0; i < count; i++) {
        const level = 0.042 * 0.8 ** i * between(0.8, 1.1);
        beat.gain.setTargetAtTime(level, at, 0.005);
        beat.gain.setTargetAtTime(level * 0.06, at + 0.018, 0.017);
        at += between(0.088, 0.104) + 0.003 * i;
      }
      beat.gain.setTargetAtTime(0, at, 0.03);
      track(source, tone, beat, place).connect(tone).connect(beat).connect(place).connect(outside);
      source.start(start, between(0, 2));
      source.stop(at + 0.25);
    },
    // Two reeds a hair apart, softened by distance, then the walls answer.
    horn({ pan = 0 }) {
      const start = context.currentTime + 0.02, end = start + 1.15;
      const breath = context.createGain(), far = context.createBiquadFilter();
      const nodes = [breath, far];
      breath.gain.setValueAtTime(0, start);
      breath.gain.setTargetAtTime(0.0085, start, 0.07);
      breath.gain.setTargetAtTime(0, end, 0.09);
      far.frequency.value = 560;
      breath.connect(far);
      for (const [delay, level, side, cutoff] of [
        [0, 1, pan, 900], [0.34, 0.3, pan - 0.6, 480], [0.61, 0.15, pan + 0.7, 360],
      ]) {
        const wait = context.createDelay(1), gain = context.createGain();
        const tone = context.createBiquadFilter(), place = context.createStereoPanner();
        wait.delayTime.value = delay;
        gain.gain.value = level;
        tone.frequency.value = cutoff;
        place.pan.value = clamp(side, -0.9, 0.9);
        far.connect(wait).connect(tone).connect(gain).connect(place).connect(outside);
        nodes.push(wait, tone, gain, place);
      }
      // Keep the reeds, silent by then, until the last echo has gone.
      for (const pitch of [174.6, 176.5]) {
        const reed = context.createOscillator();
        reed.type = "sawtooth";
        reed.frequency.setValueAtTime(pitch * 0.975, start);
        reed.frequency.setTargetAtTime(pitch, start, 0.06);
        reed.frequency.setTargetAtTime(pitch * 0.985, end, 0.12);
        (pitch > 175 ? track(reed, ...nodes) : track(reed)).connect(breath);
        reed.start(start);
        reed.stop(end + 1.6);
      }
    },
  };
  function cue(name, detail = {}) {
    if (Object.hasOwn(named, name) && awake()) named[name](detail);
  }
  document.addEventListener("cue", ({ detail }) => cue(detail?.name, detail || {}));

  return {
    connect, hush, update, train, page, cue,
    get inside() {
      return inside;
    },
    get outside() {
      return outside;
    },
  };
})();

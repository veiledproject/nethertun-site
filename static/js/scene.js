// The valley's depth, its snow and its cable, and the traces beside the
// text below ground. The page is complete without this script.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.getElementById("scene");
  const pen = canvas.getContext("2d");
  const snow = document.getElementById("snow");
  const brush = snow.getContext("2d");
  const rope = document.getElementById("cable");
  const ink = rope.getContext("2d");
  const earth = document.querySelector("main.earth");
  const sky = document.querySelector(".sky");
  const valley = document.querySelector(".valley");

  // How far each layer follows the pointer and the scroll, in pixels and
  // as a share of the scrolled distance.
  const layers = [["far", -7, 0.3], ["mid", -16, 0.15], ["near", -30, 0]].map(([name, reach, lag]) => ({
    parts: [...document.querySelectorAll(`.${name}`)],
    reach,
    lag,
  }));
  // Where the stylesheet can tie the layers to the scroll, it does.
  const tied = CSS.supports("animation-timeline: scroll()");

  // The window, the height of the sky, the depth of the ground, and what
  // of the pictures depends on them.
  let w, h, ground, depth, traces, flakes, unit;
  let measured = "";
  // Where the pointer is, from -1 to 1, and where the view has got to.
  let aim = 0, look = 0;

  // A fixed seed keeps the traces and the snow the same at every visit.
  function random(seed) {
    return () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  const remainder = (value, size) => ((value % size) + size) % size;

  /* The traces below ground. */

  // Each trace runs down a margin, turning only at 45 degrees. `at` is the
  // length of the trace up to each of its points.
  function route(next, left, right) {
    let x = left + next() * (right - left);
    let y = 60 + next() * 300;
    const points = [[x, y]];
    while (y < depth) {
      y += 90 + next() * 320;
      points.push([x, y]);
      const to = left + next() * (right - left);
      y += Math.abs(to - x);
      x = to;
      points.push([x, y]);
    }
    const at = [0];
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      at.push(at[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    return { points, at, length: at.at(-1), start: next() * 700, speed: 60 + next() * 60, gap: 620 + next() * 500 };
  }

  function point({ points, at }, distance) {
    let i = 1;
    while (i < at.length - 1 && at[i] < distance) i++;
    const [a, b] = [points[i - 1], points[i]];
    const t = (distance - at[i - 1]) / (at[i] - at[i - 1] || 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  let bare = true;
  function drawEarth(seconds) {
    const top = ground - scrollY;
    const hidden = !traces.length || top > h;
    if (hidden && bare) return;
    pen.clearRect(0, 0, w, h);
    bare = hidden;
    if (hidden) return;
    for (const trace of traces) {
      pen.strokeStyle = "rgb(142 180 208 / .2)";
      pen.beginPath();
      for (const [x, y] of trace.points) pen.lineTo(x, y + top);
      pen.stroke();
      const [x, y] = trace.points[0];
      pen.fillStyle = "rgb(142 180 208 / .45)";
      pen.fillRect(x - 2.5, y + top - 2.5, 5, 5);
      pen.fillStyle = "#8ec9f0";
      for (let d = (trace.start + seconds * trace.speed) % trace.gap; d < trace.length; d += trace.gap) {
        const [px, along] = point(trace, d);
        const py = along + top;
        if (py < -10 || py > h + 10) continue;
        pen.beginPath();
        pen.moveTo(px, py - 4);
        pen.lineTo(px + 4, py);
        pen.lineTo(px, py + 4);
        pen.lineTo(px - 4, py);
        pen.fill();
      }
    }
  }

  /* The cable. */

  // It hangs in the wind, from the mist at the end of the valley to the
  // port. It is laid out in the space of the valley and seen through its
  // camera, so that its thickness, its speed and its haze all follow from
  // its distance. One unit is some 300 metres: the port lies three
  // kilometres away, the spire eight, and the far end twenty. Each point
  // is a place in the picture, 1440 by 750, and its distance. FRAME is the
  // part of the picture that the cable needs: x, y, width and height.
  const LENS = 1440 / 1.18;
  const PORT = 10;
  const THICK = 0.064;
  const FRAME = [440, 270, 640, 310];
  const line = spline([
    [425, 530, 72], [470, 476, 62], [515, 410, 52], [570, 362, 43], [636, 356, 36],
    [700, 404, 30], [752, 442, 22], [800, 438, 15.5], [848, 412, 11.8], [892, 412, 10],
    [894, 450, 9.6], [874, 486, 9.6], [855, 517, 9.9], [845, 538, 10], [843.5, 551, 10],
  ]);

  // The colour of the air it hangs in, and of the light in the port.
  const AIR = [116, 129, 141];
  const GLOW = [150, 205, 235];
  // Each pass is one tone of a round body: how wide, how far towards the
  // light, and its colour. The last is frost, only where it can lie.
  const BODY = [
    { share: 1, lift: 0, tone: [24, 30, 37] },
    { share: 0.72, lift: 0.12, tone: [38, 46, 54] },
    { share: 0.4, lift: 0.25, tone: [56, 66, 76] },
    { share: 0.24, lift: 0.35, tone: [186, 202, 215], frost: true },
  ];
  // The data in it, ember to the port and ice from it: packets of two
  // spacings each way, and the light of each, wide and dim to narrow and
  // bright.
  const DATA = [
    { speed: 0.3, packets: [[2.3, 0], [3.7, 0.8]], tone: "255 90 60", core: "255 170 125" },
    { speed: -0.26, packets: [[2.9, 1.7], [4.3, 0.4]], tone: "142 201 240", core: "214 238 252" },
  ];
  const SHINE = [[2.6, "tone", 0.07], [0.8, "tone", 0.42], [0.34, "core", 0.48]];
  // Banks of mist that drift over it: start, height, size and thickness.
  const MIST = [[60, 372, 74, 0.6], [235, 398, 52, 0.5], [400, 384, 64, 0.42], [560, 420, 58, 0.5]];

  // The shape of the spire and the ridges, which hide the cable behind them.
  const ridge = new Image();
  ridge.src = "/img/ridge.avif";

  // A smooth line led by the points, from the mist to the port. Each place
  // on it has its distance from the port along the line, and `phase`, its
  // length as seen from here: the waves are longer where it is far away.
  // `flow` lies between the two and spaces the data.
  function spline(points) {
    const STEPS = 10;
    const ends = [points[0], ...points, points.at(-1), points.at(-1)];
    const places = [];
    for (let i = 0; i < ends.length - 3; i++) {
      for (let k = 0; k < STEPS; k++) {
        const t = k / STEPS;
        const shares = [(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3];
        const mix = (of) => shares.reduce((sum, share, n) => sum + share * of(ends[i + n]), 0) / 6;
        const sx = mix((p) => p[0]);
        const sy = mix((p) => p[1]);
        const z = 1 / mix((p) => 1 / p[2]);
        places.push({ sx, sy, x: ((sx - 720) * z) / LENS, y: ((sy - 622.5) * z) / LENS, z });
      }
    }
    let along = 0, phase = 0, flow = 0;
    for (let i = places.length - 1; i >= 0; i--) {
      const a = places[i];
      const b = places[i + 1] || a;
      const seen = (Math.hypot(a.sx - b.sx, a.sy - b.sy) * PORT) / LENS;
      along += Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      phase += seen;
      flow += seen * (a.z / PORT) ** 0.5;
      Object.assign(a, { along, phase, flow });
    }
    return places;
  }

  // Waves run down the cable at some 25 metres a second, and the longest
  // take a minute to pass, as in a real cable of this length. No part
  // moves faster than that: from here, a few pixels a second. The waves
  // die out towards the port, which holds the end. The last stretch also
  // leans from one side of the port to the other and back, in about two
  // minutes.
  function sway(phase, seconds) {
    const wave = (length, period, start) => Math.sin((phase / length + seconds / period) * 2 * Math.PI + start);
    const hold = Math.min(1, phase / 2) ** 1.5 * (0.75 + 0.25 * Math.sin(seconds * 0.071 + phase * 0.3));
    const part = Math.min(1, phase / 3.2);
    const lean = 6.75 * part * (1 - part) ** 2 * (0.34 * Math.cos((seconds / 116) * 2 * Math.PI) - 0.3);
    return [
      lean + hold * (0.25 * wave(4.4, 51, 1) + 0.07 * wave(2.3, 26, 4)),
      hold * (0.29 * wave(3.9, 45, 0) + 0.085 * wave(2.1, 22, 2)),
      hold * 0.5 * wave(4.6, 59, 3),
    ];
  }

  // How brightly the data of one direction shines at a place. True to
  // scale, the far packets would run together into one line, so they lie
  // wider apart with distance.
  function brightness({ speed, packets }, flow, far, seconds) {
    const [first, second] = packets.map(([gap, start]) => {
      const off = remainder(flow + seconds * speed + start, gap) - gap / 2;
      return Math.exp(-((off / 0.14) ** 2));
    });
    return Math.min(1, first + 0.7 * second) * Math.min(1, 8 / far + 0.25);
  }

  // Every place of the cable as it is seen at this moment.
  function view(seconds) {
    const scrolled = Math.min(scrollY, ground);
    const seen = line.map(({ x, y, z, along, phase, flow }) => {
      const [dx, dy, dz] = sway(phase, seconds);
      const far = z + dz;
      const zoom = LENS / far;
      // The layer moves as the port does; the rest moves by its distance.
      const shift = (1 - PORT / far) / unit;
      return {
        x: 720 + (x + dx) * zoom + look * 16 * shift,
        y: 622.5 + (y + dy) * zoom + scrolled * 0.27 * shift,
        width: THICK * zoom,
        along,
        light: DATA.map((way) => brightness(way, flow, far, seconds)),
        haze: 1 - Math.exp(-Math.max(0, far - 3) * 0.05),
        glow: Math.exp(-along * 6) * 0.45,
      };
    });
    seen.forEach((p, i) => {
      const a = seen[Math.max(i - 1, 0)];
      const b = seen[Math.min(i + 1, seen.length - 1)];
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      p.nx = -(b.y - a.y) / length;
      p.ny = (b.x - a.x) / length;
      // The sky lights it from above, a little from the left.
      p.lit = p.nx * -0.35 + p.ny * -0.94;
      // The air is paler towards the ground.
      p.pale = 48 * Math.min(1, Math.max(0, (p.y - 300) / 190));
    });
    return seen;
  }

  // A tone as seen through the air, and in the light of the port.
  function shade(tone, { haze, pale, glow }, alpha) {
    const [r, g, b] = tone.map((v, n) => Math.round((v + (AIR[n] + pale - v) * haze) * (1 - glow) + GLOW[n] * glow));
    return `rgb(${r} ${g} ${b} / ${alpha})`;
  }

  function stroke(x1, y1, x2, y2, width, style) {
    ink.strokeStyle = style;
    ink.lineWidth = width;
    ink.beginPath();
    ink.moveTo(x1, y1);
    ink.lineTo(x2, y2);
    ink.stroke();
  }

  function drawBody(seen) {
    for (const { share, lift, tone, frost } of BODY) {
      ink.lineCap = frost ? "butt" : "round";
      for (let i = 1; i < seen.length; i++) {
        const [a, b] = [seen[i - 1], seen[i]];
        const lies = frost ? Math.min(1, Math.max(0, Math.abs(a.lit) - 0.35) * 1.2) : 1;
        if (!lies) continue;
        const [up, on] = [a.lit * lift * a.width, b.lit * lift * b.width];
        stroke(a.x + a.nx * up, a.y + a.ny * up, b.x + b.nx * on, b.y + b.ny * on, Math.max(a.width * share, 0.35), shade(tone, a, lies));
      }
    }
  }

  // The data shines through the skin, brightest at the core, and lights
  // the air close round the cable a little.
  function drawData(seen) {
    ink.lineCap = "butt";
    DATA.forEach((way, n) => {
      for (const [share, part, strength] of SHINE) {
        for (let i = 1; i < seen.length; i++) {
          const [a, b] = [seen[i - 1], seen[i]];
          const light = a.light[n] * strength;
          if (light < 0.01) continue;
          stroke(a.x, a.y, b.x, b.y, Math.max(a.width * share, 0.5), `rgb(${way[part]} / ${light.toFixed(3)})`);
        }
      }
    });
  }

  // A joint every hundred metres, left out where they would crowd together.
  function drawJoints(seen) {
    const GAP = 0.34;
    let next = Math.floor(seen[0].along / GAP) * GAP;
    for (let i = 1; i < seen.length; i++) {
      const [a, b] = [seen[i - 1], seen[i]];
      for (; next > b.along && next > 0.1; next -= GAP) {
        if (a.width < 2.6) continue;
        const t = (a.along - next) / (a.along - b.along);
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t;
        const [dx, dy] = [a.nx * a.width * 0.56, a.ny * a.width * 0.56];
        stroke(x - dx, y - dy, x + dx, y + dy, a.width * 0.2, shade([15, 19, 24], a, 0.5));
      }
    }
  }

  // Takes away what the air, the light of the port and the ridges hide.
  function hide(seconds) {
    const veil = (gradient, stops, ...area) => {
      for (const [at, alpha] of stops) gradient.addColorStop(at, `rgb(0 0 0 / ${alpha})`);
      ink.fillStyle = gradient;
      ink.fillRect(...area);
    };
    ink.globalCompositeOperation = "destination-out";
    veil(ink.createLinearGradient(480, 0, 830, 0), [[0, 0.62], [0.6, 0.34], [1, 0.05]], ...FRAME);
    veil(ink.createLinearGradient(0, 534, 0, 551), [[0, 0], [1, 1]], 800, 534, 90, 46);
    for (const [start, y, size, thick] of MIST) {
      const x = 400 + ((start + seconds * 3.2) % 660);
      const share = Math.max(0, Math.min(1, (x - 400) / 80, (1060 - x) / 80)) * (x > 800 ? 0.6 : 1);
      const thin = thick * share;
      veil(ink.createRadialGradient(x, y, 0, x, y, size), [[0, thin], [0.45, thin * 0.6], [1, 0]], x - size, y - size, size * 2, size * 2);
    }
    if (ridge.naturalWidth) {
      const [x, y, width, height] = FRAME;
      ink.drawImage(ridge, x + (look * 9) / unit, y + (Math.min(scrollY, ground) * 0.15) / unit, width, height);
    }
    ink.globalCompositeOperation = "source-over";
  }

  function drawCable(seconds) {
    ink.clearRect(...FRAME);
    const seen = view(seconds);
    drawBody(seen);
    drawData(seen);
    drawJoints(seen);
    hide(seconds);
  }

  /* The valley and the snow. */

  function drawSnow(seconds) {
    brush.clearRect(0, 0, w, ground);
    brush.fillStyle = "#fff";
    for (const f of flakes) {
      const x = f.x + seconds * f.v * 0.55 + Math.sin(seconds * 0.6 + f.s) * 10 - look * f.near * 60;
      const y = ((f.y + seconds * f.v) % (ground + 10)) - 5;
      brush.globalAlpha = f.near > 0.3 ? 0.28 : 0.35 + f.near;
      brush.beginPath();
      brush.arc(remainder(x, w), y, f.r, 0, 7);
      brush.fill();
    }
  }

  let due = true;
  function drawSky(seconds) {
    look += (aim - look) * 0.05;
    for (const { parts, reach, lag } of layers) {
      for (const { style } of parts) {
        style.setProperty("--x", (look * reach).toFixed(2));
        if (!tied) style.setProperty("--y", (scrollY * lag).toFixed(1));
      }
    }
    // The cable moves too slowly to need every frame.
    if (due) drawCable(seconds);
    due = !due;
    drawSnow(seconds);
  }

  /* The size of things. */

  function fit(target, context, width, height) {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    target.width = width * ratio;
    target.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    return ratio;
  }

  // The canvas of the cable covers only its part of the picture.
  function hang() {
    const box = rope.parentElement;
    const [x, y, width, height] = FRAME;
    unit = Math.max(box.offsetWidth / 1440, box.offsetHeight / 750);
    const ratio = fit(rope, ink, width * unit, height * unit) * unit;
    ink.setTransform(ratio, 0, 0, ratio, -x * ratio, -y * ratio);
    Object.assign(rope.style, {
      left: `${box.offsetWidth / 2 + (x - 720) * unit}px`,
      top: `${box.offsetHeight + (y - 750) * unit}px`,
      width: `${width * unit}px`,
      height: `${height * unit}px`,
    });
    due = true;
  }

  // Lays everything out for the size of the window, where that changed.
  function measure() {
    const size = [document.documentElement.clientWidth, innerHeight, sky.offsetHeight, earth.offsetHeight, devicePixelRatio];
    if (String(size) === measured) return false;
    measured = String(size);
    [w, h, ground, depth] = size;
    fit(canvas, pen, w, h);
    fit(snow, brush, w, ground);
    hang();
    bare = true;
    const next = random(7);
    const margin = (w - Math.min(1080, w - 48)) / 2 - 18;
    traces = [];
    for (let i = 0; margin > 40 && i < Math.min(5, Math.floor(margin / 30)); i++) {
      traces.push(route(next, 14, margin), route(next, w - margin, w - 14));
    }
    // Near flakes are few, large, fast and soft; far ones many and fine.
    flakes = Array.from({ length: Math.round(Math.min(260, w / 6)) }, () => {
      const near = next() ** 5;
      return { x: next() * w, y: next() * ground, near, r: 0.5 + near * 3.2, v: 18 + near * 95, s: next() * 6 };
    });
    return true;
  }

  /* The clock. */

  let last = 0, frame = 0;

  // Without a graphics processor, every frame is drawn at a cost to the
  // whole machine. So after a second and a half of slow frames the scene
  // holds still. A long gap is a pause of the page, not a slow frame.
  let calm = false, slow = 0, before = 0;
  function watch(time) {
    const gap = time - before;
    before = time;
    if (gap < 250) slow = gap > 26 ? slow + gap : Math.max(0, slow - gap * 2);
    if (slow < 1500) return;
    calm = true;
    document.documentElement.classList.add("calm");
  }

  function tick(time) {
    watch(time);
    if (calm) return;
    frame = requestAnimationFrame(tick);
    // No more than 60 frames a second, on a faster screen too.
    if (time - last < 15) return;
    last = time;
    if (scrollY < ground) drawSky(time / 1000);
    drawEarth(time / 1000);
  }

  function run() {
    cancelAnimationFrame(frame);
    if (still.matches) {
      for (const { parts } of layers) {
        for (const { style } of parts) {
          style.removeProperty("--x");
          style.removeProperty("--y");
        }
      }
      look = 0;
      drawCable(0);
      drawEarth(0);
    } else if (!document.hidden) {
      // Measuring empties the canvases, so draw before the next paint.
      const seconds = performance.now() / 1000;
      drawSky(seconds);
      drawEarth(seconds);
      if (!calm) frame = requestAnimationFrame(tick);
    }
  }

  function resize() {
    if (measure()) run();
  }

  resize();
  new ResizeObserver(resize).observe(document.body);
  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", run);
  still.addEventListener("change", run);
  addEventListener("scroll", () => {
    if (still.matches) drawEarth(0);
    else if (calm) drawEarth(last / 1000);
  }, { passive: true });
  addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") aim = (event.clientX / w) * 2 - 1;
  }, { passive: true });
  if (!still.matches) canvas.animate([{ opacity: 0 }, { opacity: 1 }], 600);

  // What is out of view stands still: its animations cost as much there.
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) target.classList.toggle("away", !isIntersecting);
  });
  for (const part of document.querySelectorAll(".sky, .injector, .roots, .picture")) watcher.observe(part);

  // The valley shows once all of it can be drawn. An image that fails to
  // load doesn't hold back the others.
  const fog = new Image();
  fog.src = "/img/fog.avif";
  ridge.decode().then(() => {
    due = true;
    if (still.matches || calm) drawCable(last / 1000);
  }, () => {});
  Promise.allSettled([...valley.querySelectorAll("img"), fog, ridge].map((image) => image.decode()))
    .then(() => valley.classList.add("ready"));
})();

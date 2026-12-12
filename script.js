// Draws a random swirly background: layered ribbons in blues, aquas and
// off-white on near-black, with thin mustard and magenta accents. They flow across the screen, twist around a few points, and wave
// slowly like a flag. A new composition is generated on every load and click.
//
// Ribbon edges are blurred so each one fades softly into the layers behind
// it. Because of that blur the canvas can be drawn at reduced resolution,
// which keeps the animation smooth.

(function () {
  const canvas = document.getElementById("bg");
  const ctx = canvas.getContext("2d");
  const grain = document.querySelector(".grain");

  const SURFACE = "#0B0C07"; // Black, the page background

  // Wide ribbons. Most of the picture is made of these. Navy and mid blue
  // are listed more than once so they come up more often than the pale
  // shades, which would otherwise dominate against the black.
  const NAVY = "#194170";
  const MID_BLUE = "#67B6CD";
  const BASE = [
    NAVY, NAVY, NAVY,
    MID_BLUE, MID_BLUE,
    "#BDECF0", // Light aqua
    "#DCF6F7", // Pale aqua
    "#E7E1D4", // Off-white
  ];

  // Thin accent ribbons, used sparingly.
  const MUSTARD = "#ECC06A";
  const MAGENTA = "#D43977";
  const ACCENTS = [MUSTARD, MAGENTA];

  // Canvas pixels per CSS pixel. The blur hides the lower resolution.
  const RENDER_SCALE = 0.5;
  // Points along each ribbon edge.
  const STEPS = 160;
  // Flag wave: one full cycle every WAVE_PERIOD seconds.
  const WAVE_PERIOD = 14;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // Colours for each ribbon, back to front: base colours throughout, with
  // one mustard ribbon and one or two magenta ribbons placed at random.
  // Neighbouring ribbons never share a colour.
  function ribbonColors(count) {
    const colors = [];
    for (let i = 0; i < count; i++) {
      let c;
      do c = pick(BASE); while (c === colors[i - 1]);
      colors.push(c);
    }
    // Only inner ribbons get accents: the outermost ones often sit off-screen.
    const slots = [...Array(count - 4).keys()].map((i) => i + 2).sort(() => Math.random() - 0.5);
    colors[slots[0]] = MUSTARD;
    colors[slots[1]] = MAGENTA;
    if (Math.random() < 0.5) colors[slots[2]] = MAGENTA;
    return colors;
  }

  // A smooth random wave: a sum of a few sines with random frequency/phase.
  function makeWave(amplitude) {
    const terms = [];
    for (let i = 0; i < 3; i++) {
      terms.push({
        freq: rand(0.5, 2.2) * (i + 1),
        phase: rand(0, Math.PI * 2),
        amp: amplitude / (i + 1.3),
      });
    }
    return (t) => terms.reduce((y, k) => y + Math.sin(t * k.freq * Math.PI + k.phase) * k.amp, 0);
  }

  // Twirl distortion: rotate each point around a centre by an angle that
  // fades with distance. Several twirls together give the swirly look.
  function makeTwirls(w, h, size) {
    const twirls = [];
    const n = Math.floor(rand(2, 4));
    for (let i = 0; i < n; i++) {
      twirls.push({
        x: rand(w * 0.1, w * 0.9),
        y: rand(h * 0.1, h * 0.9),
        r2: Math.pow(rand(size * 0.25, size * 0.55), 2),
        // Gentle twists, so the ribbons curl but stay mostly horizontal.
        strength: rand(0.5, 1.1) * (Math.random() < 0.5 ? -1 : 1),
      });
    }
    return (x, y) => {
      for (const tw of twirls) {
        const dx = x - tw.x;
        const dy = y - tw.y;
        const a = tw.strength * Math.exp(-(dx * dx + dy * dy) / tw.r2);
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        x = tw.x + dx * cos - dy * sin;
        y = tw.y + dx * sin + dy * cos;
      }
      return [x, y];
    };
  }

  // Random layout for the current window size. Everything that does not
  // move is decided here, once; render() only applies the wave.
  function makeScene() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const size = Math.max(w, h);

    // All ribbons flow left to right, like one current, with a slight tilt.
    const flowAngle = rand(-0.15, 0.15);
    // How far the screen extends across the flow (about its height), so
    // the ribbons are spread over the visible area, not off-screen.
    const across = Math.abs(w * Math.sin(flowAngle)) + Math.abs(h * Math.cos(flowAngle));

    const count = Math.floor(rand(9, 14));
    const colors = ribbonColors(count);
    const ribbons = colors.map((color, r) => {
      const accent = ACCENTS.includes(color);
      return {
        color,
        // Ribbons spread across the screen, back to front.
        offset: (r / (count - 1) - 0.5) * across * 1.2 + rand(-0.05, 0.05) * across,
        // Gentle waviness along each ribbon keeps them mostly horizontal.
        centre: makeWave(size * rand(0.04, 0.1)),
        // Accent ribbons are thinner so they read as highlights.
        thick: makeWave(size * (accent ? 0.008 : 0.03)),
        baseThickness: accent ? size * rand(0.012, 0.03) : size * rand(0.08, 0.17),
        // Thin accents get a light blur so they stay visible as a soft glow.
        blur: size * (accent ? 0.008 : rand(0.02, 0.035)),
        // Each ribbon lags slightly behind the one before, like folds of cloth.
        lag: r * 0.35,
      };
    });

    return {
      w,
      h,
      size,
      cosA: Math.cos(flowAngle),
      sinA: Math.sin(flowAngle),
      twirl: makeTwirls(w, h, size),
      span: size * 1.6, // long enough to run off both edges after rotating
      waveAmp: size * 0.03,
      waveCycles: rand(1.2, 1.8), // wave crests across the screen
      ribbons,
    };
  }

  let scene;

  function resize() {
    canvas.width = Math.ceil(window.innerWidth * RENDER_SCALE);
    canvas.height = Math.ceil(window.innerHeight * RENDER_SCALE);
    ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
    scene = makeScene();
  }

  function render(seconds) {
    const { w, h, size, cosA, sinA, twirl, span, waveAmp, waveCycles } = scene;
    const cx = w / 2;
    const cy = h / 2;
    const phase = (seconds / WAVE_PERIOD) * Math.PI * 2;

    ctx.fillStyle = SURFACE;
    ctx.fillRect(0, 0, w, h);

    // Soft edges: each ribbon is drawn far off-canvas and only its blurred
    // shadow, offset back into view, lands on the page. This works in every
    // browser, unlike ctx.filter. Shadow offset and blur are in canvas
    // pixels, so they are scaled by RENDER_SCALE.
    const away = w + size;
    ctx.shadowOffsetX = away * RENDER_SCALE;

    const top = new Array(STEPS + 1);
    const bottom = new Array(STEPS + 1);

    for (const rb of scene.ribbons) {
      for (let i = 0; i <= STEPS; i++) {
        const t = i / STEPS;
        const u = (t - 0.5) * span;
        // Flag wave: a crest travels along the flow direction, growing from
        // the "pole" side (t = 0) towards the free edge.
        const flag = Math.sin(t * waveCycles * Math.PI * 2 - phase - rb.lag) * waveAmp * (0.35 + 0.65 * t);
        const v = rb.offset + rb.centre(t) + flag;
        const half = Math.max(size * 0.01, rb.baseThickness + rb.thick(t)) / 2;

        // Rotate from flow space into screen space, then twirl.
        top[i] = twirl(cx + u * cosA - (v - half) * sinA, cy + u * sinA + (v - half) * cosA);
        bottom[i] = twirl(cx + u * cosA - (v + half) * sinA, cy + u * sinA + (v + half) * cosA);
      }

      ctx.fillStyle = rb.color;
      ctx.shadowColor = rb.color;
      ctx.shadowBlur = rb.blur * RENDER_SCALE;
      ctx.beginPath();
      ctx.moveTo(top[0][0] - away, top[0][1]);
      for (let i = 1; i <= STEPS; i++) ctx.lineTo(top[i][0] - away, top[i][1]);
      for (let i = STEPS; i >= 0; i--) ctx.lineTo(bottom[i][0] - away, bottom[i][1]);
      ctx.closePath();
      ctx.fill();
    }

    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
  }

  // Film grain: a small noise tile, made once and repeated over the page
  // by CSS, so it costs nothing per frame.
  function makeGrain() {
    const n = 160;
    const tile = document.createElement("canvas");
    tile.width = tile.height = n;
    const tctx = tile.getContext("2d");
    const img = tctx.createImageData(n, n);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() < 0.5 ? 0 : 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = Math.random() * 22;
    }
    tctx.putImageData(img, 0, 0);
    grain.style.backgroundImage = `url(${tile.toDataURL()})`;
  }

  let start = performance.now();

  function frame(now) {
    render((now - start) / 1000);
    if (!reduceMotion.matches) requestAnimationFrame(frame);
  }

  makeGrain();
  resize();
  requestAnimationFrame(frame);

  // Regenerate on resize (debounced) and on click for a fresh composition.
  let t;
  window.addEventListener("resize", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      resize();
      if (reduceMotion.matches) render(0);
    }, 200);
  });
  window.addEventListener("click", () => {
    scene = makeScene();
    if (reduceMotion.matches) render(0);
  });
  reduceMotion.addEventListener("change", () => {
    if (!reduceMotion.matches) {
      start = performance.now();
      requestAnimationFrame(frame);
    }
  });
})();

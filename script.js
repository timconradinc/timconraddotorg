// Draws a random abstract background on every page load.
// Hues in the purple/violet/magenta range (roughly 240°–340°) are excluded.

(function () {
  const canvas = document.getElementById("bg");
  const ctx = canvas.getContext("2d");

  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // Allowed hue band: 340° -> 240° going the long way round (reds, oranges,
  // yellows, greens, teals, blues). Offsets 0..260 are added to 340.
  // Palettes span at most 120°, so red and blue never share one palette
  // (mixing them is what would produce purple).
  const START = 340;
  const BAND = 260;

  // Build a palette of related hues around a random base hue, clamped
  // so no member wanders into the purple range.
  function makePalette(n) {
    const base = rand(0, BAND); // offset within allowed band
    const spread = rand(30, 120);
    const palette = [];
    for (let i = 0; i < n; i++) {
      let offset = base + rand(-spread / 2, spread / 2);
      offset = Math.min(BAND, Math.max(0, offset));
      palette.push((START + offset) % 360);
    }
    return palette;
  }

  const color = (h, s, l, a = 1) => `hsla(${h}, ${s}%, ${l}%, ${a})`;

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const palette = makePalette(5);

    // Background gradient
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, color(palette[0], rand(40, 70), rand(15, 30)));
    g.addColorStop(1, color(palette[1], rand(40, 70), rand(20, 40)));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const size = Math.max(w, h);
    const count = Math.floor(rand(12, 28));

    for (let i = 0; i < count; i++) {
      const hue = pick(palette);
      const fill = color(hue, rand(50, 90), rand(40, 70), rand(0.15, 0.6));
      ctx.fillStyle = fill;
      ctx.strokeStyle = fill;

      const shape = pick(["circle", "blob", "rect", "line", "triangle"]);
      const x = rand(0, w);
      const y = rand(0, h);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand(0, Math.PI * 2));

      switch (shape) {
        case "circle": {
          const r = rand(size * 0.05, size * 0.35);
          const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
          rg.addColorStop(0, fill);
          rg.addColorStop(1, color(hue, 70, 50, 0));
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case "blob": {
          const r = rand(size * 0.05, size * 0.2);
          const pts = Math.floor(rand(5, 9));
          ctx.beginPath();
          for (let p = 0; p <= pts; p++) {
            const a = (p / pts) * Math.PI * 2;
            const rr = r * rand(0.6, 1.3);
            const px = Math.cos(a) * rr;
            const py = Math.sin(a) * rr;
            if (p === 0) ctx.moveTo(px, py);
            else ctx.quadraticCurveTo(px * 1.2, py * 1.2, px, py);
          }
          ctx.closePath();
          ctx.fill();
          break;
        }
        case "rect": {
          const rw = rand(size * 0.05, size * 0.4);
          const rh = rand(size * 0.02, size * 0.2);
          ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
          break;
        }
        case "line": {
          ctx.lineWidth = rand(1, 12);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-size, 0);
          ctx.bezierCurveTo(-size / 3, rand(-200, 200), size / 3, rand(-200, 200), size, 0);
          ctx.stroke();
          break;
        }
        case "triangle": {
          const s = rand(size * 0.05, size * 0.25);
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.87, s / 2);
          ctx.lineTo(-s * 0.87, s / 2);
          ctx.closePath();
          ctx.fill();
          break;
        }
      }
      ctx.restore();
    }

    // Light grain for texture
    const grain = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = grain.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * 18;
      d[i] += n;
      d[i + 1] += n;
      d[i + 2] += n;
    }
    ctx.putImageData(grain, 0, 0);
  }

  draw();

  // Redraw on resize (debounced) and on click for a fresh composition.
  let t;
  window.addEventListener("resize", () => {
    clearTimeout(t);
    t = setTimeout(draw, 200);
  });
  window.addEventListener("click", draw);
})();

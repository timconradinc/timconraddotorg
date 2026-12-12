// Draws a random abstract background on every page load, using the brand
// palette on the dark-mode page surface.
//
// Shapes are drawn fully opaque so colours never blend: a see-through
// Raspberry over Cerulean would mix into a muted purple.

(function () {
  const canvas = document.getElementById("bg");
  const ctx = canvas.getContext("2d");

  const SURFACE = "#04232E"; // dark-mode page background

  // Brand colours, weighted so Sea Green, Marigold and Coral lead,
  // with Cerulean fourth and Raspberry fifth.
  const PALETTE = [
    { hex: "#06D6A0", weight: 5 }, // Sea Green
    { hex: "#FFC145", weight: 4 }, // Marigold
    { hex: "#F78C6B", weight: 4 }, // Coral
    { hex: "#118AB2", weight: 3 }, // Cerulean
    { hex: "#EF476F", weight: 1 }, // Raspberry
  ];
  const TOTAL_WEIGHT = PALETTE.reduce((sum, c) => sum + c.weight, 0);

  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function brandColor() {
    let r = Math.random() * TOTAL_WEIGHT;
    for (const c of PALETTE) {
      if ((r -= c.weight) < 0) return c.hex;
    }
    return PALETTE[0].hex;
  }

  const shapes = {
    circle(size) {
      const r = rand(size * 0.03, size * 0.18);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    },
    ring(size) {
      const r = rand(size * 0.04, size * 0.16);
      ctx.lineWidth = rand(4, 18);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    },
    halfCircle(size) {
      const r = rand(size * 0.04, size * 0.16);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    },
    rect(size) {
      const w = rand(size * 0.05, size * 0.3);
      const h = rand(size * 0.02, size * 0.12);
      const radius = Math.min(w, h) * rand(0, 0.5);
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, radius);
      ctx.fill();
    },
    triangle(size) {
      const s = rand(size * 0.04, size * 0.14);
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.87, s / 2);
      ctx.lineTo(-s * 0.87, s / 2);
      ctx.closePath();
      ctx.fill();
    },
    wave(size) {
      const len = rand(size * 0.15, size * 0.5);
      const amp = rand(10, 40);
      const waves = Math.floor(rand(2, 6));
      ctx.lineWidth = rand(3, 10);
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const t = i / 60;
        const x = -len / 2 + t * len;
        const y = Math.sin(t * waves * Math.PI * 2) * amp;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    },
    dots(size) {
      const cols = Math.floor(rand(3, 7));
      const rows = Math.floor(rand(3, 7));
      const gap = rand(14, 28);
      const r = gap * rand(0.12, 0.25);
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          ctx.beginPath();
          ctx.arc((i - cols / 2) * gap, (j - rows / 2) * gap, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
  };
  const SHAPE_NAMES = Object.keys(shapes);

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = SURFACE;
    ctx.fillRect(0, 0, w, h);

    const size = Math.max(w, h);
    const count = Math.floor(rand(14, 26));

    for (let i = 0; i < count; i++) {
      const c = brandColor();
      ctx.fillStyle = c;
      ctx.strokeStyle = c;

      ctx.save();
      ctx.translate(rand(0, w), rand(0, h));
      ctx.rotate(rand(0, Math.PI * 2));
      shapes[pick(SHAPE_NAMES)](size);
      ctx.restore();
    }

    // Light grain for texture
    const grain = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = grain.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * 14;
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

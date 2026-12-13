"use strict";
// Glowing neon line drawings in the game's green terminal style, drawn on <canvas>:
// one picture per neighbourhood (scene 0..7) and an animated cop (scene "cop").

const C_GREEN = [51, 255, 102];
const C_AMBER = [255, 204, 51];
const C_RED = [255, 95, 95];
const C_CYAN = [95, 230, 255];
const TAU = Math.PI * 2;

function rgba(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a))})`; }
function lighten(c, k = 0.35) { return c.map((v) => Math.round(v + (255 - v) * k)); }

class NeonArt {
  constructor(canvas, scene = 0) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.scene = scene;
    this.intensity = 1;
    this.alignRight = false;
    this.pinBottom = false;
    this.a = 1;
    this.t = 0;
    NeonArt.all.push(this);
  }

  visible() { return this.canvas.offsetParent !== null && this.canvas.clientWidth > 0; }

  draw(t) {
    const cv = this.canvas;
    const dpr = window.devicePixelRatio || 1;
    const cw = cv.clientWidth, ch = cv.clientHeight;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) {
      cv.width = Math.round(cw * dpr);
      cv.height = Math.round(ch * dpr);
    }
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    this.t = t;
    const cop = this.scene === "cop";
    const w = cop ? 300 : 400, h = cop ? 360 : 240;
    const s = Math.min(cw / w, ch / h);
    if (s <= 0) return;
    let ox = (cw - w * s) / 2;
    if (this.alignRight) ox = cw - w * s - 6;
    let oy = ch - h * s;
    if (cop && !this.pinBottom) oy = (ch - h * s) / 2;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const flick = cop && (t % 3.7) < 0.1 ? 0.4 : 1;
    this.a = this.intensity * flick;
    const scenes = [this.docks, this.strip, this.park, this.downtown, this.pier, this.southside, this.eastgate, this.island];
    if (cop) this.cop(); else scenes[this.scene].call(this);
  }

  // ------------------------------------------------------------ helpers
  pts(c) { const p = []; for (let i = 0; i + 1 < c.length; i += 2) p.push([c[i], c[i + 1]]); return p; }

  glow(p, col, w = 2, closed = false, lit = 1) {
    if (p.length < 2) return;
    const ctx = this.ctx;
    const a = this.a * lit;
    const passes = [[5, 0.08, col], [2.4, 0.22, col], [1, 0.95, lighten(col)]];
    for (const [mult, alpha, c] of passes) {
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      if (closed) ctx.closePath();
      ctx.strokeStyle = rgba(c, alpha * a);
      ctx.lineWidth = w * mult;
      ctx.stroke();
    }
  }

  line(c, col = C_GREEN, w = 2, closed = false, lit = 1) { this.glow(this.pts(c), col, w, closed, lit); }
  rect(x, y, rw, rh, col = C_GREEN, w = 2) { this.line([x, y, x + rw, y, x + rw, y + rh, x, y + rh], col, w, true); }

  circle(cx, cy, r, col = C_GREEN, w = 2, a0 = 0, a1 = TAU, lit = 1) {
    const p = [];
    const n = 36;
    for (let i = 0; i <= n; i++) {
      const ang = a0 + (a1 - a0) * i / n;
      p.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
    }
    this.glow(p, col, w, false, lit);
  }

  dot(x, y, r, col = C_GREEN, lit = 1) {
    const ctx = this.ctx, a = this.a * lit;
    ctx.fillStyle = rgba(col, 0.12 * a);
    ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(lighten(col, 0.3), 0.95 * a);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }

  text(s, x, y, fs, col, lit = 1) {
    const ctx = this.ctx, a = this.a * lit;
    ctx.font = `${fs}px Menlo, Monaco, Consolas, "Courier New", monospace`;
    ctx.textBaseline = "alphabetic";
    ctx.lineWidth = 6;
    ctx.strokeStyle = rgba(col, 0.18 * a);
    ctx.strokeText(s, x, y);
    ctx.fillStyle = rgba(lighten(col, 0.3), a);
    ctx.fillText(s, x, y);
  }

  wave(y, amp, speed, col = C_GREEN, x0 = 0, x1 = 400) {
    const p = [];
    for (let x = x0; x <= x1; x += 8) p.push([x, y + Math.sin(x * 0.08 + this.t * speed) * amp]);
    this.glow(p, col, 1.5, false, 0.7);
  }

  star(cx, cy, r, col) {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? r : r * 0.45;
      const ang = -Math.PI / 2 + i * Math.PI / 5;
      p.push([cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr]);
    }
    this.glow(p, col, 1.5, true);
  }

  blink(period, onPart = 0.5, phase = 0) { return ((this.t + phase) % period) < period * onPart ? 1 : 0.15; }

  stars() {
    const pts = [[30, 20], [90, 35], [150, 15], [210, 40], [270, 22], [380, 30], [120, 55], [320, 60]];
    pts.forEach((p, i) => this.dot(p[0], p[1], 1.2, C_GREEN, 0.5 + 0.5 * Math.sin(this.t * 2 + i)));
  }

  // ------------------------------------------------------------ neighbourhoods
  docks() {
    const t = this.t;
    this.stars();
    this.circle(345, 40, 16, C_AMBER, 2);
    this.wave(214, 2.5, 1.5);
    this.wave(228, 2, -1.2);
    this.line([0, 200, 250, 200]);
    for (let x = 10; x < 250; x += 40) this.line([x, 200, x, 222], C_GREEN, 1.5);
    this.line([60, 200, 60, 62]);
    this.line([80, 200, 80, 62]);
    const zig = [];
    for (let k = 0; k < 7; k++) zig.push(k % 2 === 0 ? 60 : 80, 200 - k * 23);
    this.line(zig, C_GREEN, 1.2);
    this.line([30, 62, 210, 62]);
    this.line([30, 62, 70, 38, 210, 62], C_GREEN, 1.5);
    const sway = Math.sin(t * 0.8) * 4;
    this.line([185, 62, 185 + sway, 112], C_GREEN, 1);
    this.rect(170 + sway, 112, 32, 18, C_AMBER, 1.8);
    this.dot(70, 36, 2.2, C_RED, this.blink(1.2));
    this.rect(105, 170, 52, 30, C_AMBER);
    this.rect(160, 170, 52, 30, C_GREEN);
    this.rect(130, 140, 52, 30, C_GREEN);
    for (const box of [[105, 170], [160, 170], [130, 140]]) {
      for (let k = 0; k < 4; k++) {
        const x = box[0] + 10 + k * 11;
        this.line([x, box[1] + 4, x, box[1] + 26], C_GREEN, 0.8, false, 0.5);
      }
    }
    const bob = Math.sin(t * 1.3) * 1.5;
    this.line([262, 205 + bob, 385, 205 + bob, 372, 222 + bob, 274, 222 + bob], C_GREEN, 2, true);
    this.rect(300, 186 + bob, 40, 19, C_GREEN, 1.6);
    this.line([350, 205 + bob, 350, 160 + bob], C_GREEN, 1.4);
    this.dot(350, 158 + bob, 2, C_AMBER, this.blink(2, 0.6));
  }

  strip() {
    this.line([0, 210, 400, 210]);
    for (const r of [[10, 90, 80, 120], [95, 60, 70, 150], [170, 110, 60, 100], [235, 70, 90, 140], [330, 100, 65, 110]]) {
      this.rect(r[0], r[1], r[2], r[3], C_GREEN, 1.6);
    }
    this.text("BAR", 24, 128, 26, C_RED, this.blink(1.6, 0.8));
    this.line([110, 88, 150, 88, 130, 112], C_CYAN, 2, true);
    this.line([130, 112, 130, 134, 118, 134, 142, 134], C_CYAN, 2);
    this.dot(124, 94, 3, C_GREEN);
    this.text("HOTEL", 244, 102, 24, C_AMBER);
    this.text("OPEN", 338, 132, 18, C_RED, this.blink(0.8, 0.6));
    this.text("24H", 342, 152, 18, C_AMBER);
    const lit = Math.floor(this.t * 8) % 8;
    for (let i = 0; i < 8; i++) this.dot(244 + i * 10, 116, 2, C_AMBER, (i % 4) === (lit % 4) ? 1 : 0.2);
    this.line([180, 210, 180, 150, 196, 150], C_GREEN, 1.6);
    this.dot(196, 154, 3, C_AMBER);
    for (let i = 0; i < 3; i++) this.rect(20 + i * 22, 150, 12, 16, C_GREEN, 1);
  }

  park() {
    const t = this.t;
    this.stars();
    this.circle(60, 40, 14, C_AMBER, 2);
    this.wave(216, 2.5, 1);
    this.wave(229, 2, -0.9);
    this.line([0, 200, 400, 200]);
    for (const x of [50, 125, 335]) {
      const r = x !== 125 ? 26 : 32;
      this.line([x, 200, x, 160], C_GREEN, 2.2);
      this.circle(x, 140 - (r - 26), r, C_GREEN, 2);
      this.line([x, 168, x - 10, 155], C_GREEN, 1.2);
    }
    this.line([190, 182, 252, 182], C_AMBER, 2);
    this.line([190, 170, 252, 170], C_AMBER, 2);
    this.line([196, 182, 196, 198], C_AMBER, 1.5);
    this.line([246, 182, 246, 198], C_AMBER, 1.5);
    this.line([285, 200, 285, 130], C_GREEN, 1.8);
    this.circle(285, 124, 7, C_AMBER, 1.8);
    this.dot(285, 124, 3, C_AMBER, 0.8 + 0.2 * Math.sin(t * 3));
    for (let i = 0; i < 5; i++) {
      this.dot(150 + i * 35 + Math.sin(t + i) * 10, 120 + Math.cos(t * 1.3 + i * 2) * 12, 1.3, C_AMBER, 0.5 + 0.5 * Math.sin(t * 3 + i));
    }
  }

  downtown() {
    const t = this.t;
    this.line([0, 210, 400, 210]);
    const b = [[20, 80, 60, 130], [90, 30, 55, 180], [155, 60, 70, 150], [235, 15, 50, 195], [295, 70, 90, 140]];
    b.forEach((r, k) => {
      this.rect(r[0], r[1], r[2], r[3], C_GREEN, 1.6);
      const cols = Math.floor(r[2] / 14), rows = Math.floor(r[3] / 18);
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          if ((i * 73 + j * 151 + k * 37) % 7 < 3) {
            const on = (i * 13 + j * 7 + k + Math.floor(t * 0.5)) % 11 !== 0 ? 1 : 0.15;
            const wx = r[0] + 6 + i * 14, wy = r[1] + 8 + j * 18;
            this.line([wx, wy, wx + 5, wy, wx + 5, wy + 7, wx, wy + 7], (i + j + k) % 5 === 0 ? C_AMBER : C_GREEN, 0.8, true, on);
          }
        }
      }
    });
    this.line([260, 15, 260, -2], C_GREEN, 1.5);
    this.dot(260, -3, 2.5, C_RED, this.blink(1, 0.4));
    const x = (t * 50) % 480 - 40;
    this.line([x, 205, x + 34, 205, x + 34, 197, x + 26, 190, x + 10, 190, x + 4, 197, x, 197], C_CYAN, 1.6, true);
    this.dot(x + 34, 200, 2, C_AMBER);
  }

  pier() {
    const t = this.t;
    this.wave(214, 2.5, 1.4);
    this.wave(228, 2, -1);
    this.line([0, 192, 400, 192]);
    for (let x = 10; x < 400; x += 40) this.line([x, 192, x, 212], C_GREEN, 1.4);
    const cx = 110, cy = 105, r = 72;
    this.line([cx, cy, cx - 42, 192, cx + 42, 192, cx, cy], C_GREEN, 1.6);
    this.circle(cx, cy, r, C_GREEN, 2);
    const rot = t * 0.35;
    for (let i = 0; i < 8; i++) {
      const ang = rot + i * TAU / 8;
      const px = cx + Math.cos(ang) * r, py = cy + Math.sin(ang) * r;
      this.line([cx, cy, px, py], C_GREEN, 0.9, false, 0.6);
      this.circle(px, py + 6, 5, i % 2 === 0 ? C_AMBER : C_RED, 1.4);
    }
    this.dot(cx, cy, 3, C_AMBER);
    const track = [200, 192, 228, 120, 258, 168, 290, 96, 322, 158, 352, 126, 392, 192];
    this.line(track, C_CYAN, 2);
    for (let k = 2; k < track.length - 2; k += 2) this.line([track[k], track[k + 1] + 4, track[k], 192], C_GREEN, 0.9, false, 0.6);
    this.text("ARCADE", 236, 64, 24, C_AMBER, this.blink(1.4, 0.75));
  }

  southside() {
    const t = this.t;
    this.line([0, 210, 400, 210]);
    for (let i = 0; i < 5; i++) {
      const x = 8 + i * 78;
      this.rect(x, 122, 70, 88, C_GREEN, 1.6);
      this.line([x - 4, 122, x + 35, 94, x + 74, 122], C_GREEN, 1.6);
      this.rect(x + 28, 178, 14, 32, C_GREEN, 1.2);
      this.rect(x + 8, 136, 14, 14, (i + Math.floor(t * 0.3)) % 3 === 0 ? C_AMBER : C_GREEN, 1);
      this.rect(x + 48, 136, 14, 14, C_GREEN, 1);
    }
    this.rect(146, 52, 138, 28, C_AMBER, 1.6);
    this.text("PAWN & GUNS", 154, 73, 18, C_RED, this.blink(2.2, 0.85));
    for (let k = 0; k < 3; k++) this.line([168 + k * 14, 80, 168 + k * 14, 92], C_AMBER, 1);
    this.dot(168, 96, 4, C_AMBER);
    this.dot(182, 96, 4, C_AMBER);
    this.dot(196, 96, 4, C_AMBER);
    this.line([300, 130, 330, 150, 300, 170, 330, 190], C_GREEN, 1, false, 0.7);
    this.circle(40, 40, 12, C_AMBER, 1.8);
  }

  eastgate() {
    this.stars();
    this.line([0, 210, 400, 210]);
    this.line([0, 150, 400, 150], C_GREEN, 1.8);
    for (let x = 20; x < 400; x += 60) this.line([x, 150, x, 210], C_GREEN, 1, false, 0.6);
    const tx = (this.t * 70) % 600 - 160;
    for (let c = 0; c < 3; c++) {
      const x = tx + c * 48;
      this.rect(x, 128, 44, 20, C_CYAN, 1.5);
      this.rect(x + 6, 132, 10, 7, C_AMBER, 0.8);
      this.rect(x + 26, 132, 10, 7, C_AMBER, 0.8);
    }
    this.rect(140, 80, 24, 130, C_GREEN, 2);
    this.rect(256, 80, 24, 130, C_GREEN, 2);
    this.circle(210, 92, 58, C_AMBER, 2.2, Math.PI, TAU);
    this.line([140, 92, 280, 92], C_AMBER, 2);
    this.text("EAST GATE", 162, 86, 16, C_GREEN);
    this.rect(10, 120, 60, 90, C_GREEN, 1.4);
    this.rect(320, 100, 70, 110, C_GREEN, 1.4);
  }

  island() {
    const t = this.t, ctx = this.ctx;
    this.stars();
    this.circle(70, 45, 14, C_AMBER, 1.8);
    this.wave(205, 2, 1.2);
    this.wave(218, 2.5, -1);
    this.wave(230, 2, 1.6);
    this.line([140, 202, 180, 182, 230, 172, 290, 176, 340, 190, 370, 202], C_GREEN, 2);
    this.line([232, 174, 241, 92, 259, 92, 268, 174], C_GREEN, 2);
    this.line([236, 140, 264, 140], C_RED, 1.6);
    this.line([239, 115, 261, 115], C_RED, 1.6);
    this.rect(238, 76, 24, 16, C_AMBER, 1.6);
    this.line([234, 76, 250, 62, 266, 76], C_GREEN, 1.6);
    this.dot(250, 84, 3.5, C_AMBER);
    const ang = t * 1.6;
    const reach = Math.cos(ang) * 170;
    const spread = 6 + Math.abs(Math.sin(ang)) * 10;
    ctx.fillStyle = rgba(C_AMBER, 0.13 * this.a);
    ctx.beginPath();
    ctx.moveTo(250, 84); ctx.lineTo(250 + reach, 84 - spread); ctx.lineTo(250 + reach, 84 + spread);
    ctx.closePath(); ctx.fill();
    this.line([20, 205, 40, 188, 62, 192, 80, 205], C_GREEN, 1.6);
    const bx = 60 + Math.sin(t * 0.3) * 30;
    this.line([bx, 178, bx + 30, 178, bx + 25, 186, bx + 5, 186], C_CYAN, 1.4, true);
    this.line([bx + 15, 178, bx + 15, 162, bx + 26, 176], C_CYAN, 1.2);
  }

  // ------------------------------------------------------------ cop
  cop() {
    this.text("HALT!", 178, 34, 34, C_RED, this.blink(0.9, 0.65));
    this.line([108, 84, 116, 48, 184, 48, 192, 84], C_GREEN, 2.4);
    this.line([98, 86, 202, 86], C_GREEN, 3);
    this.star(150, 66, 9, C_AMBER);
    this.circle(150, 116, 36, C_GREEN, 2.4, -0.15, Math.PI + 0.15);
    this.line([114, 112, 114, 96], C_GREEN, 2);
    this.line([186, 112, 186, 96], C_GREEN, 2);
    this.line([124, 98, 144, 106], C_GREEN, 2.2);
    this.line([176, 98, 156, 106], C_GREEN, 2.2);
    this.dot(136, 112, 3.2, C_GREEN);
    this.dot(164, 112, 3.2, C_GREEN);
    this.line([128, 132, 140, 126, 150, 131, 160, 126, 172, 132], C_AMBER, 2.4);
    this.circle(150, 141, 6, C_RED, 2);
    this.line([112, 156, 188, 156, 198, 252, 102, 252], C_GREEN, 2.4, true);
    this.line([135, 156, 150, 174, 165, 156], C_GREEN, 1.8);
    for (const y of [190, 210, 230]) this.dot(150, y, 2.4, C_AMBER);
    this.star(126, 182, 9, C_AMBER);
    this.line([102, 252, 198, 252], C_AMBER, 3);
    this.rect(142, 246, 16, 12, C_AMBER, 1.6);
    this.line([104, 256, 108, 330, 144, 330, 150, 284, 156, 330, 192, 330, 196, 256], C_GREEN, 2.4);
    this.line([98, 340, 106, 330, 146, 330, 146, 340], C_GREEN, 2.2, true);
    this.line([154, 340, 154, 330, 194, 330, 202, 340], C_GREEN, 2.2, true);
    this.line([112, 160, 78, 208, 104, 240], C_GREEN, 2.4);
    // nightstick arm: three neon "tube" positions, one lit at a time
    const frames = [-2.2, -1.55, -0.9];
    const seq = [0, 1, 2, 1];
    const lit = seq[Math.floor(this.t * 6) % 4];
    const elbow = [236, 146];
    this.line([188, 160, elbow[0], elbow[1]], C_GREEN, 2.4);
    frames.forEach((ang, k) => {
      const on = k === lit ? 1 : 0.07;
      const hand = [elbow[0] + Math.cos(ang) * 46, elbow[1] + Math.sin(ang) * 46];
      this.glow([elbow, hand], C_GREEN, 2.4, false, on);
      const sa = ang - 0.55;
      const d = [Math.cos(sa), Math.sin(sa)];
      const tip = [hand[0] + d[0] * 78, hand[1] + d[1] * 78];
      const butt = [hand[0] - d[0] * 14, hand[1] - d[1] * 14];
      this.glow([butt, tip], C_AMBER, 4, false, on);
      this.dot(hand[0], hand[1], 5, C_GREEN, on);
      if (k === lit) {
        const perp = [-Math.sin(sa), Math.cos(sa)];
        for (let m = 0; m < 3; m++) {
          const base = [tip[0] - d[0] * m * 12 + perp[0] * 10, tip[1] - d[1] * m * 12 + perp[1] * 10];
          this.glow([base, [base[0] + perp[0] * 9, base[1] + perp[1] * 9]], C_RED, 1.4, false, 0.8);
        }
      }
    });
  }
}
NeonArt.all = [];

function neonLoop(ms) {
  const t = ms / 1000;
  for (const art of NeonArt.all) if (art.visible()) art.draw(t);
  requestAnimationFrame(neonLoop);
}
requestAnimationFrame(neonLoop);

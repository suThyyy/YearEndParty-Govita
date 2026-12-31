/** Hạt: giọt kính, tia sáng, kim tuyến, vòng sóng. Một canvas 2D dùng chung cho cả cảnh. */
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const BLUES = ['#ffffff', '#d6eefb', '#8ccbf0', '#3f9fe0', '#6fd6cd'];
const RIBBON = ['#f4f8fb', '#b9c7d3', '#8fe0d8', '#36b3a9', '#7dbdea', '#2a6fc0'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function createFx(canvas) {
  const g = canvas.getContext('2d');
  let list = [];
  const add = (n, make) => {
    for (let i = 0; i < n; i += 1) list.push({ age: 0, ...make(i, n) });
    if (list.length > 420) list = list.slice(-420);
  };

  return {
    /** Nước bắn khi chân chạm lụa */
    splash: (x, y, u, power = 1) =>
      add(Math.round(26 * power), () => ({
        kind: 'drop', x: x + rnd(-90, 90) * u, y, vx: rnd(-260, 300) * u * power, vy: rnd(-620, -180) * u * power, grav: 1300 * u, r: rnd(2, 8.5) * u, life: rnd(0.5, 1.05), color: pick(BLUES),
      })),
    /** Vệt sáng bám theo vật đang bay */
    trail: (x, y, u, n = 2) =>
      add(n, () => ({
        kind: 'spark', x: x + rnd(-26, 26) * u, y: y + rnd(-26, 26) * u, vx: rnd(-30, 60) * u, vy: rnd(-30, 50) * u, grav: 40 * u, r: rnd(4, 13) * u, life: rnd(0.4, 1), color: pick(BLUES),
      })),
    /** Hạt sáng bay xoáy về một điểm. side: -1 từ trái, 1 từ phải, 0 từ dưới xoáy lên */
    converge: (x, y, u, side, n = 3) =>
      add(n, () => {
        const life = rnd(0.7, 1.15);
        const a = side ? rnd(-0.7, 0.7) : rnd(0, TAU);
        const sx = side ? x + side * rnd(420, 760) * u : x + Math.cos(a) * rnd(160, 330) * u;
        const sy = side ? y + Math.sin(a) * 420 * u : y + rnd(180, 420) * u;
        return { kind: 'pull', x: sx, y: sy, sx, sy, tx: x + rnd(-150, 150) * u, ty: y + rnd(-130, 130) * u, bend: rnd(60, 200) * u * (side || (Math.random() < 0.5 ? -1 : 1)), vx: 0, vy: 0, grav: 0, r: rnd(3, 10) * u, life, color: pick(BLUES) };
      }),
    ring: (x, y, r, life = 0.7) => add(1, () => ({ kind: 'ring', x, y, vx: 0, vy: 0, grav: 0, r, life })),
    burst: (x, y, u) => {
      add(64, () => {
        const a = rnd(-Math.PI * 0.95, -Math.PI * 0.05);
        const v = rnd(380, 1180) * u;
        return { kind: 'ribbon', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, grav: 760 * u, drag: 1.5, r: rnd(7, 15) * u, spin: rnd(-9, 9), rot: rnd(0, TAU), life: rnd(1.5, 2.8), color: pick(RIBBON) };
      });
      add(30, () => {
        const a = rnd(0, TAU);
        const v = rnd(120, 640) * u;
        return { kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, grav: 0, drag: 2.4, r: rnd(6, 18) * u, life: rnd(0.5, 1.2), color: '#ffffff' };
      });
    },
    clear: () => {
      list = [];
    },
    draw(dt, w, h) {
      const r = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) {
        canvas.width = Math.round(w * r);
        canvas.height = Math.round(h * r);
      }
      g.setTransform(r, 0, 0, r, 0, 0);
      g.clearRect(0, 0, w, h);
      list = list.filter((p) => (p.age += dt) < p.life);
      list.forEach((p) => {
        const k = p.age / p.life;
        const slow = Math.exp(-(p.drag || 0) * dt);
        p.vx *= slow;
        p.vy = p.vy * slow + p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'pull') {
          const e = k * k * (3 - 2 * k);
          const b = Math.sin(k * Math.PI) * p.bend;
          p.x = p.sx + (p.tx - p.sx) * e;
          p.y = p.sy + (p.ty - p.sy) * e + b;
        }
        g.globalAlpha = Math.min(1, (1 - k) * 2.2, p.kind === 'pull' ? k * 6 : 1);
        if (p.kind === 'drop') {
          const s = p.r * (1 - k * 0.5);
          const stretch = Math.min(1.9, 1 + Math.hypot(p.vx, p.vy) / 900);
          g.save();
          g.translate(p.x, p.y);
          g.rotate(Math.atan2(p.vy, p.vx));
          g.scale(stretch, 1 / stretch ** 0.5);
          g.fillStyle = p.color;
          g.beginPath();
          g.arc(0, 0, s, 0, TAU);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,.85)';
          g.beginPath();
          g.arc(s * 0.25, -s * 0.3, s * 0.32, 0, TAU);
          g.fill();
          g.restore();
        } else if (p.kind === 'spark' || p.kind === 'pull') {
          const s = p.r * Math.sin(Math.min(1, k * 1.3 + 0.2) * Math.PI);
          g.fillStyle = p.color;
          g.beginPath();
          for (let i = 0; i < 8; i += 1) {
            const a = (i / 8) * TAU;
            const q = i % 2 ? s * 0.2 : s;
            g.lineTo(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q);
          }
          g.fill();
        } else if (p.kind === 'ribbon') {
          p.rot += p.spin * dt;
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          g.scale(1, Math.cos(p.age * 9 + p.spin));
          g.fillStyle = p.color;
          g.beginPath();
          g.moveTo(-p.r, -p.r * 0.35);
          g.quadraticCurveTo(0, p.r * 0.3, p.r, -p.r * 0.35);
          g.lineTo(p.r, p.r * 0.35);
          g.quadraticCurveTo(0, p.r, -p.r, p.r * 0.35);
          g.fill();
          g.restore();
        } else {
          g.globalAlpha = (1 - k) ** 1.5;
          g.lineWidth = 5 * (1 - k) + 0.5;
          g.strokeStyle = '#fff';
          g.beginPath();
          g.arc(p.x, p.y, p.r * (0.2 + 0.8 * (1 - (1 - k) ** 3)), 0, TAU);
          g.stroke();
        }
      });
      g.globalAlpha = 1;
    },
  };
}

/** Trời sao cho cảnh đêm: dải ngân hà mờ, sao nhấp nháy, vài ngôi sao lớn toả tia trắng */
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export function createSky(canvas) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return null;
  let W = 0;
  let H = 0;
  let still;
  let stars = [];
  let big = [];

  // Ngôi sao toả tia, vẽ sẵn một lần
  const flare = document.createElement('canvas');
  flare.width = flare.height = 128;
  const f = flare.getContext('2d');
  const core = f.createRadialGradient(64, 64, 0, 64, 64, 60);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(0.07, 'rgba(255,255,255,.95)');
  core.addColorStop(0.16, 'rgba(190,225,255,.32)');
  core.addColorStop(0.5, 'rgba(130,190,255,.07)');
  core.addColorStop(1, 'rgba(120,180,255,0)');
  f.fillStyle = core;
  f.fillRect(0, 0, 128, 128);
  [[62, 1.9], [1.9, 62]].forEach(([rx, ry]) => {
    const g = f.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(200,230,255,0)');
    f.save();
    f.translate(64, 64);
    f.scale(rx, ry);
    f.fillStyle = g;
    f.beginPath();
    f.arc(0, 0, 1, 0, 7);
    f.fill();
    f.restore();
  });

  const build = (w, h) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = w;
    H = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = rng(2027);
    const gauss = () => (r() + r() + r()) / 1.5 - 1;
    const tilt = w > h ? -0.34 : -0.95;
    const reach = Math.hypot(w, h);
    // Điểm nằm quanh dải ngân hà vắt chéo trời
    const along = (spread) => {
      const a = (r() - 0.5) * reach;
      const b = gauss() * spread;
      return [w * 0.5 + a * Math.cos(tilt) - b * Math.sin(tilt), h * 0.34 + a * Math.sin(tilt) + b * Math.cos(tilt)];
    };
    still = document.createElement('canvas');
    still.width = canvas.width;
    still.height = canvas.height;
    const c = still.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const band = Math.min(w, h) * 0.2;
    for (let i = 0; i < 46; i += 1) {
      const [x, y] = along(band * 0.55);
      const R = band * (0.5 + r() * 0.9);
      const g = c.createRadialGradient(x, y, 0, x, y, R);
      const tone = r() < 0.6 ? '150,200,255' : '205,232,255';
      g.addColorStop(0, `rgba(${tone},.034)`);
      g.addColorStop(1, `rgba(${tone},0)`);
      c.fillStyle = g;
      c.fillRect(x - R, y - R, R * 2, R * 2);
    }
    const dust = Math.round(Math.min(620, (w * h) / 1500));
    for (let i = 0; i < dust; i += 1) {
      const [x, y] = i % 3 ? along(band * 0.8) : [r() * w, r() * h * 0.9];
      c.fillStyle = `rgba(225,240,255,${0.12 + r() * 0.34})`;
      const d = 0.5 + r() * 0.6;
      c.fillRect(x, y, d, d);
    }
    const n = Math.round(Math.min(150, Math.max(70, (w * h) / 6500)));
    stars = Array.from({ length: n }, () => ({ x: r() * w, y: r() ** 1.35 * h * 0.86, d: 0.6 + r() ** 3 * 1.5, p: r() * 6.28, v: 0.8 + r() * 2.4, a: 0.45 + r() * 0.5 }));
    const m = w > 800 ? 15 : 10;
    big = Array.from({ length: m }, (_, i) => ({ x: ((i + 0.2 + r() * 0.6) / m) * w, y: h * (0.05 + r() * 0.58), d: 15 + r() ** 2 * 30, p: r() * 6.28, v: 0.5 + r() * 0.9 }));
  };

  return {
    draw(time, w, h) {
      if (w !== W || h !== H) build(w, h);
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.drawImage(still, 0, 0, w, h);
      ctx.fillStyle = '#fff';
      stars.forEach((s) => {
        ctx.globalAlpha = s.a * (0.45 + 0.55 * Math.sin(time * s.v + s.p));
        if (ctx.globalAlpha <= 0.02) return;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.d, 0, 7);
        ctx.fill();
      });
      big.forEach((s) => {
        const k = 0.5 + 0.5 * Math.sin(time * s.v + s.p);
        const d = s.d * (0.7 + 0.5 * k);
        ctx.globalAlpha = 0.22 + 0.78 * k * k;
        ctx.drawImage(flare, s.x - d, s.y - d, d * 2, d * 2);
      });
      ctx.globalAlpha = 1;
    },
  };
}

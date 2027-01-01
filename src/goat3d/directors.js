/**
 * Đạo diễn các màn xuất hiện của dê. Mỗi màn có hai kịch bản: wide (màn rộng) và tall (điện thoại).
 * Toạ độ theo đơn vị dê (cao khoảng 1,9): x sang phải, y lên trên, z về phía người xem; (0, 0, 0) là chỗ đứng cuối cùng.
 */
export const INTROS = [
  { id: 'than-ho-menh', name: 'Thần hộ mệnh', wide: 'Dê ánh sáng phi vòng trong đêm rồi thắp sáng cả màn hình', tall: 'Dê ánh sáng phi từ xa lại trong đêm rồi thắp sáng màn hình' },
  { id: 'tren-troi', name: 'Từ trên trời', wide: 'Phi từ trời cao xuống theo đường cong', tall: 'Rơi thẳng từ trên xuống, nhún một cái rồi đứng' },
  { id: 'phi-lai', name: 'Phi nước đại', wide: 'Chạy ngang từ phải vào, nhảy qua dải lụa', tall: 'Chạy dọc từ xa lại gần, nhỏ ra to' },
  { id: 'tu-anh-sang', name: 'Ánh sáng tụ lại', wide: 'Hai luồng sáng hai bên gom thành con dê', tall: 'Luồng sáng xoáy từ dưới lên thành con dê' },
  { id: 'hien-tai', name: 'Hiện sẵn', wide: 'Dê hiện sẵn ở giữa', tall: 'Dê hiện sẵn ở giữa' },
];

// Hướng đứng cuối: quay trái hoặc phải, chếch về phía người xem (điện thoại chếch nhiều hơn cho gọn bề ngang)
const LEFT = -Math.PI + 0.52;
const RIGHT = -0.52;
const LEFT_TALL = -Math.PI + 0.86;
const STRIDE = 2.5; // quãng đường một vòng phi nước đại

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const bump = (t, at, dur) => (t > at && t < at + dur ? Math.sin(((t - at) / dur) * Math.PI) : 0);

/** Đường cong mượt qua các điểm, chia lại theo độ dài để chạy đều chân */
function track(points) {
  const at = (u) => {
    const n = points.length - 1;
    const i = Math.min(n - 1, Math.floor(u * n));
    const f = u * n - i;
    const p = (k) => points[clamp(k, 0, n)];
    return [0, 1, 2].map((c) => {
      const [a, b, d, e] = [p(i - 1)[c], p(i)[c], p(i + 1)[c], p(i + 2)[c]];
      return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f ** 3);
    });
  };
  const N = 160;
  const table = [{ d: 0, p: at(0) }];
  for (let i = 1; i <= N; i += 1) {
    const p = at(i / N);
    const q = table[i - 1];
    table.push({ p, d: q.d + Math.hypot(p[0] - q.p[0], p[1] - q.p[1], p[2] - q.p[2]) });
  }
  const length = table[N].d;
  const find = (d) => {
    let i = 1;
    while (i < N && table[i].d < d) i += 1;
    const a = table[i - 1];
    const b = table[i];
    const f = clamp((d - a.d) / Math.max(1e-5, b.d - a.d));
    return a.p.map((v, c) => mix(v, b.p[c], f));
  };
  return { length, find };
}

/** Góc gần nhất với góc trước, để dê không quay vòng ngược */
const near = (a, ref) => a + Math.round((ref - a) / (Math.PI * 2)) * Math.PI * 2;

/** Chạy hết đường ray trong T giây, hãm dần ở cuối rồi xoay về tư thế đứng */
function runner(points, T, { brake = 1.7, jumps = [], rest = LEFT } = {}) {
  const rail = track(points);
  const ease = (k) => 1 - (1 - k) ** brake;
  return (age) => {
    const k = clamp(age / T);
    const d = rail.length * ease(k);
    const p = rail.find(d);
    const q = rail.find(Math.min(rail.length, d + 0.25));
    const r = rail.find(Math.max(0, d - 0.25));
    const v = [q[0] - r[0], q[1] - r[1], q[2] - r[2]];
    const flat = Math.hypot(v[0], v[2]);
    let yaw = near(Math.atan2(-v[2], v[0]), rest);
    const arrive = smooth(0.80, 1.0, k);
    yaw = mix(yaw, rest, arrive);
    const left = rail.length - d;
    let y = p[1];
    let air = 0;
    jumps.forEach(([at, w, h]) => {
      const u = (k - at) / w;
      if (u > 0 && u < 1) {
        y += h * 4 * u * (1 - u);
        air = Math.max(air, Math.sin(u * Math.PI) ** 0.7);
      }
    });
    return {
      k,
      pos: [p[0], y, p[2]],
      yaw,
      pitch: clamp(Math.atan2(v[1], Math.max(0.05, flat)), -0.6, 0.6) * (1 - arrive) * 0.8,
      phase: -left / STRIDE,
      run: 1 - smooth(0.86, 1.0, k),
      air,
      speed: 1 - k,
      crouch: bump(age, T - 0.12, 0.5) * 0.35,
    };
  };
}

const still = { k: 1, pos: [0, 0, 0], yaw: LEFT, pitch: 0, phase: 0, run: 0, air: 0, speed: 0, crouch: 0 };
const base = { night: 0, form: 1, trail: 0, flash: 0, alpha: 1 };

/* ---------- 1. Thần hộ mệnh ---------- */
function patronus(wide) {
  // Hai lượt: băng ngang trời từ trái sang phải, vòng lại rồi chạy về chỗ đứng
  const T = wide ? 4.0 : 3.9;
  const go = wide
    ? runner([[-7.0, 2.2, -12.5], [-2.2, 1.95, -11], [1.9, 1.45, -9.2], [1.85, 0.6, -5.6], [0.95, 0.05, -2.2], [0, 0, 0]], T, { brake: 1.3 })
    : runner([[-5.2, 3.6, -19], [-1.3, 2.9, -15.5], [1.5, 1.95, -11.5], [1.0, 0.7, -6], [0.42, 0.06, -2], [0, 0, 0]], T, { brake: 1.3, rest: LEFT_TALL });
  return {
    T,
    land: T - 0.05,
    at(age) {
      const s = go(age);
      const dawn = smooth(T - 0.05, T + 0.95, age);
      return { ...base, ...s, night: 1 - dawn, dawn, form: smooth(0, 0.7, age) * 1.1, trail: 1 - smooth(T + 0.1, T + 1.3, age), flash: bump(age, T - 0.08, 0.5) * 0.35, crouch: bump(age, T - 0.2, 0.55) * 0.8 };
    },
  };
}

/* ---------- 2. Từ trên trời ---------- */
function fromSky(wide) {
  if (wide) {
    // Từ góc trái trên trời phi xuống, băng qua sau dòng chữ rồi đáp ở giữa
    const T = 2.9;
    const go = runner([[-6.0, 3.7, -8.6], [-4.3, 3.1, -7], [-2.6, 1.8, -4.5], [-1.25, 0.25, -1.9], [-0.45, 0, -0.5], [0, 0, 0]], T, { brake: 1.3, rest: RIGHT });
    let land = 0;
    while (land < T && go(land).pos[1] > 0.12) land += 0.02;
    return {
      T,
      land,
      right: true,
      at(age) {
        const s = go(age);
        const down = 1 - smooth(land - 0.35, land, age);
        return { ...base, ...s, pos: [s.pos[0], Math.max(0, s.pos[1]), s.pos[2]], air: Math.max(s.air, down * (0.3 + 0.25 * Math.sin(age * 8))), form: smooth(0, 0.45, age) * 1.1, trail: 0.95 * (1 - smooth(land, land + 1.3, age)), crouch: bump(age, land - 0.04, 0.42) * 0.7, flash: bump(age, land - 0.05, 0.35) * 0.2 };
      },
    };
  }
  const FALL = 0.95;
  const HOP = [1.36, 0.6, 0.26];
  return {
    T: 2.2,
    land: FALL,
    at(age) {
      const k = clamp(age / FALL);
      let y = 4.4 * (1 - k * k);
      const u = (age - HOP[0]) / HOP[1];
      const hop = u > 0 && u < 1 ? 4 * u * (1 - u) : 0;
      y += hop * HOP[2];
      const falling = k < 1 ? 1 : 0;
      return {
        ...base,
        ...still,
        k: clamp(age / 2.2),
        pos: [0, y, 0],
        yaw: LEFT_TALL + 0.7 * (1 - smooth(0.2, 2.0, age)),
        pitch: falling * 0.12 * Math.sin(age * 5),
        air: Math.max(falling * smooth(0, 0.2, 1.02 - k), hop * 0.8),
        phase: age * 0.6,
        crouch: Math.max(bump(age, FALL - 0.03, 0.52), bump(age, HOP[0] + HOP[1] - 0.03, 0.4) * 0.5),
        speed: falling,
        trail: falling ? 0.95 : 0.95 * (1 - smooth(FALL, FALL + 0.9, age)),
        flash: bump(age, FALL - 0.04, 0.4) * 0.25,
      };
    },
  };
}

/* ---------- 3. Phi nước đại ---------- */
function gallop(wide) {
  const T = wide ? 3.0 : 3.1;
  const go = wide
    ? runner([[-7.4, 0, -5.2], [-4.6, 0, -4.2], [-2.2, 0, -2.2], [0, 0, 0]], T, { brake: 1.35, rest: RIGHT, jumps: [[0.12, 0.17, 0.95], [0.41, 0.2, 0.75]] })
    : runner([[0, 5.4, -34], [0.9, 3.3, -21], [-0.7, 1.5, -11], [0.25, 0.25, -4], [0.1, 0, 0.9], [0, 0, 0]], T, { brake: 1.4, rest: LEFT_TALL });
  return {
    T,
    land: T - 0.15,
    lands: wide ? [T * 0.29, T * 0.61] : [],
    right: wide,
    at(age) {
      const s = go(age);
      // Bản điện thoại: vượt hẳn lại gần rồi lùi về, nhìn thẳng tới khi dừng
      const yaw = wide ? s.yaw : mix(-Math.PI / 2 + clamp((s.yaw + Math.PI / 2) % Math.PI, -0.35, 0.35) * (1 - smooth(0.6, 0.78, s.k)), LEFT_TALL, smooth(0.78, 1, s.k));
      return { ...base, ...s, yaw, trail: 0.7 * (1 - smooth(T - 0.5, T + 0.5, age)), form: smooth(0, 0.4, age) * 1.1 };
    },
  };
}

/* ---------- 4. Ánh sáng tụ lại ---------- */
function gather(wide) {
  const rest = wide ? LEFT : LEFT_TALL;
  const T = 2.9;
  return {
    T,
    land: 2.35,
    at(age) {
      const up = smooth(0.7, 1.7, age) * (1 - smooth(1.9, 2.4, age));
      return {
        ...base,
        ...still,
        k: clamp(age / T),
        yaw: rest + 0.9 * (1 - smooth(0.2, 2.3, age)),
        pos: [0, up * 0.32, 0],
        pitch: 0.42 * up,
        air: up,
        form: smooth(0.35, 2.1, age) * 1.12,
        crouch: bump(age, 2.3, 0.5) * 0.7,
        trail: smooth(0.2, 0.8, age) * (1 - smooth(2.3, 3.2, age)),
        flash: bump(age, 2.25, 0.45) * 0.3,
        gather: smooth(0, 0.3, age) * (1 - smooth(1.7, 2.1, age)),
        speed: 0.5 * (1 - clamp(age / 2.3)),
      };
    },
  };
}

export function createDirector(id, wide) {
  if (id === 'hien-tai') return { T: 0, land: -1, at: () => ({ ...base, ...still, yaw: wide ? LEFT : LEFT_TALL }) };
  if (id === 'than-ho-menh') return patronus(wide);
  if (id === 'tren-troi') return fromSky(wide);
  if (id === 'phi-lai') return gallop(wide);
  return gather(wide);
}

/** Tư thế nghỉ + phản ứng khi bấm thư (t: giây từ lúc bấm, âm nếu chưa bấm) */
export function reaction(t, wide, right) {
  if (t < 0) return { nod: 0, crouch: 0, leave: 0 };
  const dip = bump(t, 0, 0.36);
  const fling = bump(t, 0.2, 0.62);
  const k = clamp((t - 0.95) / 1.05);
  const go = k * k * (1.4 - 0.4 * k);
  return {
    nod: -30 * dip + 46 * fling + 14 * smooth(0.6, 0.85, t),
    crouch: dip * 0.55 + bump(t, 0.78, 0.34) * 0.8,
    leave: go,
    pos: wide ? [(right ? 9 : -9) * go, 1.1 * Math.sin(Math.min(1, k * 1.5) * Math.PI) ** 2 * 0.5, -1.5 * go] : [-5.2 * go, 0.5 * Math.sin(Math.min(1, k * 1.5) * Math.PI) ** 2, -1.2 * go],
    yaw: right ? 0.12 : -Math.PI - 0.12,
    turn: smooth(0.72, 1.12, t),
    run: smooth(0.92, 1.08, t),
    phase: (go * (wide ? 9 : 5.2)) / STRIDE + 0.35,
    air: bump(t, 0.94, 0.42) * 0.9,
    hidden: k >= 1,
  };
}

export { clamp, mix, smooth, bump };

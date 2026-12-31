/** Khung xương dê 3D: [tên, xương cha, khớp x, y, z]. Mặt quay về +x, chân chạm đất ở y = 0. */
export const BONES = [
  ['root', -1, 0, 0.95, 0],
  ['hips', 0, -0.18, 1, 0],
  ['chest', 0, 0.05, 1, 0],
  ['neck', 2, 0.44, 1.05, 0],
  ['neck2', 3, 0.6, 1.27, 0],
  ['head', 4, 0.75, 1.47, 0],
  ['jaw', 5, 0.84, 1.42, 0],
  ['tail', 1, -0.63, 1.1, 0],
  ['earL', 5, 0.755, 1.545, 0.085],
  ['f1L', 2, 0.36, 0.98, 0.12],
  ['f2L', 9, 0.33, 0.66, 0.125],
  ['f3L', 10, 0.375, 0.37, 0.12],
  ['f4L', 11, 0.375, 0.105, 0.12],
  ['h1L', 1, -0.42, 0.95, 0.11],
  ['h2L', 13, -0.31, 0.64, 0.13],
  ['h3L', 14, -0.545, 0.4, 0.12],
  ['h4L', 15, -0.49, 0.105, 0.12],
  ['earR', 5, 0.755, 1.545, -0.085],
  ['f1R', 2, 0.36, 0.98, -0.12],
  ['f2R', 18, 0.33, 0.66, -0.125],
  ['f3R', 19, 0.375, 0.37, -0.12],
  ['f4R', 20, 0.375, 0.105, -0.12],
  ['h1R', 1, -0.42, 0.95, -0.11],
  ['h2R', 22, -0.31, 0.64, -0.13],
  ['h3R', 23, -0.545, 0.4, -0.12],
  ['h4R', 24, -0.49, 0.105, -0.12],
];

/** Khung xương riêng từng tạo hình: cùng tên và thứ bậc, chỉ khác vị trí khớp */
export function skeletonOf(joints) {
  return joints ? BONES.map(([name, parent], i) => [name, parent, ...joints[i]]) : BONES;
}

export const INDEX = Object.fromEntries(BONES.map(([name], i) => [name, i]));
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const mix = (a, b, k) => a + (b - a) * k;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Nội suy vòng, mượt (Catmull-Rom) qua các mốc [pha, giá trị] */
function cyc(keys, phase) {
  const p = ((phase % 1) + 1) % 1;
  const n = keys.length;
  let i = n - 1;
  for (let k = 0; k < n; k += 1) if (keys[k][0] <= p) i = k;
  const at = (k) => {
    const w = ((k % n) + n) % n;
    return [keys[w][0] + Math.floor(k / n), keys[w][1]];
  };
  const [t1, v1] = at(i);
  const [t2, v2] = at(i + 1);
  const v0 = at(i - 1)[1];
  const v3 = at(i + 2)[1];
  const u = (p - t1) / (t2 - t1);
  return 0.5 * (2 * v1 + (v2 - v0) * u + (2 * v0 - 5 * v1 + 4 * v2 - v3) * u * u + (3 * v1 - v0 - 3 * v2 + v3) * u ** 3);
}

/* Một vòng phi nước đại của từng chân: chạm đất (0) -> đạp lùi -> gập lên -> vươn tới. Góc dương = đưa về trước. */
const FRONT = [
  [[0, 34], [0.14, 8], [0.28, -26], [0.42, -34], [0.6, 4], [0.8, 44]],
  [[0, -4], [0.14, 0], [0.28, 2], [0.42, 22], [0.6, 48], [0.8, 14]],
  [[0, 0], [0.14, 4], [0.28, -8], [0.42, -78], [0.6, -104], [0.8, -26]],
  [[0, 8], [0.14, 26], [0.28, -8], [0.42, -46], [0.6, -40], [0.8, -8]],
];
const HIND = [
  [[0, 40], [0.14, 12], [0.28, -24], [0.42, -30], [0.6, 14], [0.8, 46]],
  [[0, -22], [0.14, -8], [0.28, 8], [0.42, -22], [0.6, -56], [0.8, -42]],
  [[0, 12], [0.14, 8], [0.28, -16], [0.42, 26], [0.6, 58], [0.8, 28]],
  [[0, 6], [0.14, 22], [0.28, -14], [0.42, -46], [0.6, -38], [0.8, -4]],
];
const LEGS = [['h', 'R', 0], ['h', 'L', 0.1], ['f', 'R', 0.46], ['f', 'L', 0.57]];
/* Tư thế bay (đang nhảy/rơi) và khuỵu gối khi chạm đất */
const AIR = { f: [38, 34, -72, -26], h: [-34, -8, 12, -20] };
const CROUCH = { f: [22, -46, 34, -10], h: [30, -50, 34, -14] };

/**
 * t: giây, phase: vòng bước, run/air/crouch: 0..1, nod: gật đầu (độ, dương = ngẩng), turn: quay đầu (độ, dương = sang trái của dê)
 * Trả về góc từng xương [z, y, x] (độ) và độ nâng thân.
 */
export function goatPose3d({ t, phase = 0, run = 0, air = 0, crouch = 0, nod = 0, turn = 0, energy = 1 }, { bend = 1, legs = 1 } = {}) {
  const rest = (1 - run) * (1 - air) * energy;
  const a = {};
  const c = t % 6.4;
  const bump = (at, d) => (c > at && c < at + d ? Math.sin(((c - at) / d) * Math.PI) : 0);
  const paw = (bump(3.4, 0.5) + bump(4.0, 0.5)) * rest * (1 - crouch);
  LEGS.forEach(([kind, side, off]) => {
    const table = kind === 'f' ? FRONT : HIND;
    for (let i = 0; i < 4; i += 1) {
      let z = cyc(table[i], phase + 1 - off) * run;
      z = mix(z, AIR[kind][i] * (side === 'L' ? 1 : 0.72), air);
      z += CROUCH[kind][i] * crouch;
      if (kind === 'f' && side === 'L') z += [22, 26, -78, -30][i] * paw;
      a[`${kind}${i + 1}${side}`] = [z * bend, 0, 0];
    }
  });
  const w = phase * TAU;
  const gather = Math.sin(w - 0.4) * run; // thân co rồi duỗi theo bước
  const breath = Math.sin(t * 2) * rest;
  a.root = [-5.5 * Math.sin(w + 0.5) * run * (1 - air) + 9 * air, 0, 0];
  a.hips = [-9 * gather - 6 * air, 3 * Math.sin(t * 0.7) * rest, 0];
  a.chest = [7 * gather + 4 * air, 0, 0];
  a.neck = [-14 * run + 4 * Math.sin(w + 1.9) * run + 6 * air + breath * 1.2 + nod * 0.35, turn * 0.35, 0];
  a.neck2 = [-6 * run + 4 * Math.sin(w + 1.5) * run + nod * 0.3, turn * 0.35, 0];
  a.head = [12 * run + 3 * Math.sin(w + 1.1) * run - 4 * air + nod * 0.45 + 2 * Math.sin(t * 1.1) * rest, turn * 0.4, 3 * Math.sin(t * 0.8) * rest];
  a.jaw = [-4 * bump(1.9, 1.1) * Math.abs(Math.sin(c * 14)) * rest, 0, 0];
  a.tail = [26 * run + 14 * Math.sin(w * 2) * run + 10 * Math.sin(t * 5) * rest, 22 * Math.sin(t * 6.3) * rest * (0.4 + bump(1, 1.6)), 0];
  const flick = bump(0.9, 0.7) * Math.sin(c * 30) * rest;
  a.earL = [-24 * run, -26 * run + 20 * flick, 10 * flick];
  a.earR = [-24 * run, 26 * run - 12 * flick, 8 * flick];
  return { a, lift: (0.055 * Math.sin(w * 1 - 0.9) + 0.05) * run * (1 - air) - 0.12 * crouch * legs + 0.006 * breath };
}

/** Ma trận 3x4 (theo hàng) cho mọi xương, đã trừ tư thế gốc */
export function boneMatrices(pose, out = new Float32Array(BONES.length * 12), bones = BONES) {
  bones.forEach(([name, parent, hx, hy, hz], i) => {
    const [z, y, x] = pose.a[name] || [0, 0, 0];
    const cz = Math.cos(z * RAD), sz = Math.sin(z * RAD), cy = Math.cos(y * RAD), sy = Math.sin(y * RAD), cx = Math.cos(x * RAD), sx = Math.sin(x * RAD);
    // R = Rz * Ry * Rx
    const r = [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx, sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx, -sy, cy * sx, cy * cx];
    const l = [];
    for (let k = 0; k < 3; k += 1) {
      const o = [hx, hy, hz][k] - (r[k * 3] * hx + r[k * 3 + 1] * hy + r[k * 3 + 2] * hz) + (parent < 0 && k === 1 ? pose.lift : 0);
      l.push(r[k * 3], r[k * 3 + 1], r[k * 3 + 2], o);
    }
    for (let k = 0; k < 3; k += 1) {
      for (let j = 0; j < 4; j += 1) {
        if (parent < 0) out[i * 12 + k * 4 + j] = l[k * 4 + j];
        else {
          const p = parent * 12 + k * 4;
          out[i * 12 + k * 4 + j] = out[p] * l[j] + out[p + 1] * l[4 + j] + out[p + 2] * l[8 + j] + (j === 3 ? out[p + 3] : 0);
        }
      }
    }
  });
  return out;
}

/** Chớp mắt: 0 mở, 1 nhắm. Nhịp không đều, thỉnh thoảng chớp đôi */
export function blinkAt(t) {
  const n = Math.floor(t / 3.1);
  const r = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
  const one = (at) => {
    const u = (t - n * 3.1 - at) / 0.24;
    return u <= 0 || u >= 1 ? 0 : u < 0.36 ? u / 0.36 : u < 0.5 ? 1 : (1 - u) / 0.5;
  };
  const at = 0.5 + r * 1.7;
  return Math.max(one(at), n % 3 === 1 ? one(at + 0.32) : 0);
}

/** Điểm gắn với một xương (toạ độ tư thế gốc) -> toạ độ dê sau khi cử động */
export function bonePoint(mats, name, [x, y, z]) {
  const o = INDEX[name] * 12;
  return [0, 1, 2].map((k) => mats[o + k * 4] * x + mats[o + k * 4 + 1] * y + mats[o + k * 4 + 2] * z + mats[o + k * 4 + 3]);
}
export { clamp, mix };

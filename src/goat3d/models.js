import rigs from './rigs.json';

/**
 * Các tạo hình dê.
 * mesh: lưới trong public/, art: tranh phủ lên lưới, joints: vị trí khớp riêng (bỏ trống = khung gốc),
 * mouth: điểm ngậm thư, limb: chân ngắn thì gập ít hơn, face: đứng nghỉ xoay thêm về phía người xem (radian),
 * letter: cỡ lá thư so với dê lớn.
 */
export const MODELS = {
  jade: { name: 'Ngọc lam', head: 'jade-head.png', mesh: 'jade.bin', art: 'goat-ram-2027-blue.webp', ...rigs.jade },
  suong: { name: 'Sương', head: 'suong-head.png', mesh: 'suong.bin', ...rigs.suong, limb: { bend: 0.8, legs: 0.6 }, face: 0.42, letter: 0.84 },
  bong: { name: 'Bông', head: 'bong-head.png', mesh: 'bong.bin', ...rigs.bong, limb: { bend: 0.68, legs: 0.45 }, face: 0.42, letter: 0.84 },
  original: { name: 'Bản gốc', head: 'goat3d-head.png', mesh: 'goat3d.bin', mouth: [1.075, 1.302, 0] },
  ibex: { name: 'Dê núi', head: 'ibex-head.png', mesh: 'ibex.bin', mouth: [1.125, 1.296, 0] },
};

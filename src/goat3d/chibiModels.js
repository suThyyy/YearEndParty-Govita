import chibi from './chibi';
import marks from './chibiMarks.json';

const base = {
  glow: '#ffffff', wool: '#fdfeff', shadeWool: '#b4d6ef', horn: '#7fa6cf', hornShade: '#3f6da6', ear: '#a9d3f3', hoof: '#4c7bb3',
  line: '#86bce3', iris: '#1d4f96', irisLow: '#5fb4e6', pupil: '#0b1f47', blush: '#cfc6f0', nose: '#5b8fca', mouth: '#3d6ca8', brow: '#7fa6cf',
  scarf: '#3f9ae0', scarfShade: '#1c61b4',
};
const looks = {
  // trắng sương, ngả xanh rất nhẹ
  suong: { eyeSize: [0.070, 0.084], colors: { ...base, high: '#f6fbff', highShade: '#a3cdec', low: '#e4f5fa', lowShade: '#93cbe0' } },
  // xanh trời nhạt, mõm và râu trắng
  bong: { eyeSize: [0.077, 0.089], colors: { ...base, high: '#d9eefc', highShade: '#84bfe8', low: '#d3eefa', lowShade: '#7dbfe2', ear: '#f0f8ff' } },
};
export default Object.fromEntries(Object.entries(looks).map(([id, look]) => [id, chibi({ ...marks[id], ...look })]));

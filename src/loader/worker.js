import { createGrains } from './grains.js';
let g;
onmessage = ({ data: d }) => {
  if (d.canvas) g = createGrains(d.canvas, d, (m) => postMessage(m));
  if ('want' in d) g?.set(d.want);
  if (d.stir) g?.stir(...d.stir);
  if (d.stop) { g?.stop(); close(); }
};

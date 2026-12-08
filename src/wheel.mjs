// 西洋占星星盤（SVG）。上升點固定在左側（9 點鐘），黃道逆時針排列。
import { signShort } from './astrology.mjs';

const elementColor = ['#ffacb0', '#f4c29e', '#f4dc9b', '#a8d3fc'];
const aspectColor = { 合相: '#d3c1ff', 六分相: '#a6dbca', 三分相: '#a6dbca', 四分相: '#f6a0b7', 對分相: '#f6a0b7' };
const n = x => ((x % 360) + 360) % 360;

export function wheelSVG(chart) {
  const size = 360, c = size / 2;
  const asc = chart.asc ? chart.asc.lon : 0;
  const point = (lon, radius) => {
    const a = (180 + lon - asc) * Math.PI / 180;
    return [c + radius * Math.cos(a), c - radius * Math.sin(a)];
  };
  const f = x => x.toFixed(1);
  const parts = [];
  parts.push(`<circle cx="${c}" cy="${c}" r="172" fill="#151322" stroke="#4a3b63"/>`);
  parts.push(`<circle cx="${c}" cy="${c}" r="146" fill="none" stroke="#4a3b63"/>`);
  parts.push(`<circle cx="${c}" cy="${c}" r="70" fill="#1a1528" stroke="#3b3050"/>`);
  for (let i = 0; i < 12; i++) {
    const [x1, y1] = point(i * 30, 146), [x2, y2] = point(i * 30, 172);
    parts.push(`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#4a3b63"/>`);
    const [tx, ty] = point(i * 30 + 15, 159);
    parts.push(`<text x="${f(tx)}" y="${f(ty)}" fill="${elementColor[i % 4]}" font-size="12" font-weight="700">${signShort[i]}</text>`);
  }
  if (chart.cusps) {
    chart.cusps.forEach((cusp, i) => {
      const axis = i % 3 === 0;
      const [x1, y1] = point(cusp, 70), [x2, y2] = point(cusp, 146);
      parts.push(`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${axis ? '#a98be5' : '#3b3050'}" stroke-width="${axis ? 1.6 : 1}"/>`);
      const next = chart.cusps[(i + 1) % 12];
      const [hx, hy] = point(cusp + n(next - cusp) / 2, 80);
      parts.push(`<text x="${f(hx)}" y="${f(hy)}" fill="#9189a8" font-size="9">${i + 1}</text>`);
    });
    for (const [label, lon] of [['ASC', chart.asc.lon], ['MC', chart.mc.lon]]) {
      const [x, y] = point(lon, 184);
      parts.push(`<text x="${f(x)}" y="${f(y)}" fill="#d3c1ff" font-size="8.5" font-weight="700">${label}</text>`);
    }
  }
  // 行星：依黃經排序後推開，避免重疊。
  const placed = chart.planets.map(p => ({ ...p, at: p.lon })).sort((a, b) => a.lon - b.lon);
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < placed.length; i++) {
      const a = placed[i], b = placed[(i + 1) % placed.length];
      const gap = n(b.at - a.at);
      if (gap < 9) { a.at -= (9 - gap) / 2; b.at += (9 - gap) / 2; }
    }
  }
  const byName = Object.fromEntries(chart.planets.map(p => [p.name, p]));
  for (const aspect of chart.aspects) {
    if (aspect.angle === 0) continue;
    const [x1, y1] = point(byName[aspect.a].lon, 68), [x2, y2] = point(byName[aspect.b].lon, 68);
    parts.push(`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${aspectColor[aspect.type]}" stroke-opacity=".55" stroke-width="1"/>`);
  }
  for (const p of placed) {
    const [tx, ty] = point(p.lon, 146), [mx, my] = point(p.lon, 139);
    parts.push(`<line x1="${f(tx)}" y1="${f(ty)}" x2="${f(mx)}" y2="${f(my)}" stroke="#d3c1ff"/>`);
    const [x, y] = point(p.at, 124);
    parts.push(`<circle cx="${f(x)}" cy="${f(y)}" r="9.5" fill="#2b2340" stroke="#6b5590"/>`);
    parts.push(`<text x="${f(x)}" y="${f(y)}" fill="#f6f2ff" font-size="10.5" font-weight="700">${p.short}</text>`);
    if (p.retro) {
      const [rx, ry] = point(p.at, 107);
      parts.push(`<text x="${f(rx)}" y="${f(ry)}" fill="#f6a0b7" font-size="7.5">R</text>`);
    }
  }
  return `<svg class="wheel" viewBox="-16 -16 ${size + 32} ${size + 32}" role="img" aria-label="西洋占星星盤，數據列於下方" text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif">${parts.join('')}</svg>`;
}

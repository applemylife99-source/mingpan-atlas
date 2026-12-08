// 西洋占星（熱帶黃道、Placidus 宮位）與吠陀占星（Lahiri 恆星黃道、整宮制、Vimshottari 大運），
// 以及真太陽時換算。行星位置沿用人類圖的 Astronomy Engine。
import * as A from 'astronomy-engine';

const r = Math.PI / 180;
const norm = x => ((x % 360) + 360) % 360;
export const signs = ['牡羊', '金牛', '雙子', '巨蟹', '獅子', '處女', '天秤', '天蠍', '射手', '摩羯', '水瓶', '雙魚'];
export const signShort = ['羊', '牛', '雙', '蟹', '獅', '處', '秤', '蠍', '射', '摩', '瓶', '魚'];
const signElement = ['火', '土', '風', '水'];
const signMode = ['開創', '固定', '變動'];
export const formatDeg = lon => {
  const within = norm(lon) % 30;
  let deg = Math.floor(within), min = Math.round((within - deg) * 60);
  if (min === 60) { deg += 1; min = 0; }
  return `${deg}°${String(min).padStart(2, '0')}′`;
};
const signOf = lon => Math.floor(norm(lon) / 30);

function trueNode(date) {
  const t = A.MakeTime(date);
  const { x, y, z, vx, vy, vz } = A.RotateState(A.Rotation_EQJ_ECT(t), A.GeoMoonState(t));
  const nx = y * vz - z * vy, ny = z * vx - x * vz;
  return norm(Math.atan2(nx, -ny) / r);
}
const bodies = [
  ['太陽', '日', d => A.SunPosition(d).elon],
  ['月亮', '月', d => A.EclipticGeoMoon(d).lon],
  ['水星', '水', d => A.Ecliptic(A.GeoVector('Mercury', d, true)).elon],
  ['金星', '金', d => A.Ecliptic(A.GeoVector('Venus', d, true)).elon],
  ['火星', '火', d => A.Ecliptic(A.GeoVector('Mars', d, true)).elon],
  ['木星', '木', d => A.Ecliptic(A.GeoVector('Jupiter', d, true)).elon],
  ['土星', '土', d => A.Ecliptic(A.GeoVector('Saturn', d, true)).elon],
  ['天王星', '天', d => A.Ecliptic(A.GeoVector('Uranus', d, true)).elon],
  ['海王星', '海', d => A.Ecliptic(A.GeoVector('Neptune', d, true)).elon],
  ['冥王星', '冥', d => A.Ecliptic(A.GeoVector('Pluto', d, true)).elon],
  ['北交點', '☊', trueNode],
];
function positions(date) {
  const later = new Date(date.getTime() + 3600000);
  return bodies.map(([name, short, fn]) => {
    const lon = norm(fn(date));
    const motion = ((norm(fn(later)) - lon + 540) % 360) - 180;
    return { name, short, lon, retro: name !== '北交點' && motion < 0 };
  });
}

/* ---------- 宮位 ---------- */
function obliquity(date) {
  const T = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000 / 36525;
  return 23.4392911 - 0.0130042 * T;
}
const eclFromRA = (ra, eps) => norm(Math.atan2(Math.sin(ra * r), Math.cos(ra * r) * Math.cos(eps * r)) / r);
function angles(date, place) {
  const eps = obliquity(date);
  const ramc = norm(A.SiderealTime(date) * 15 + place.lon);
  const mc = eclFromRA(ramc, eps);
  const asc = norm(Math.atan2(Math.cos(ramc * r), -(Math.sin(ramc * r) * Math.cos(eps * r) + Math.tan(place.lat * r) * Math.sin(eps * r))) / r);
  return { eps, ramc, mc, asc };
}
function placidus({ eps, ramc, mc, asc }, lat) {
  // 以半弧三分法迭代求第 11、12、2、3 宮宮頭；其餘為對宮。
  function cusp(frac, above) {
    let ra = ramc + (above ? frac * 90 : 180 - frac * 90);
    for (let i = 0; i < 50; i++) {
      const dec = Math.asin(Math.sin(eps * r) * Math.sin(eclFromRA(ra, eps) * r));
      const x = -Math.tan(lat * r) * Math.tan(dec);
      if (Math.abs(x) > 1) return null;
      const dsa = Math.acos(x) / r;
      const next = above ? ramc + frac * dsa : ramc + 180 - frac * (180 - dsa);
      if (Math.abs(next - ra) < 1e-7) { ra = next; break; }
      ra = next;
    }
    return eclFromRA(ra, eps);
  }
  const c11 = cusp(1 / 3, true), c12 = cusp(2 / 3, true), c2 = cusp(2 / 3, false), c3 = cusp(1 / 3, false);
  if ([c11, c12, c2, c3].includes(null)) return null;
  const c = [asc, c2, c3, norm(mc + 180), norm(c11 + 180), norm(c12 + 180), norm(asc + 180), norm(c2 + 180), norm(c3 + 180), mc, c11, c12];
  return c;
}
const wholeSign = asc => Array.from({ length: 12 }, (_, i) => (signOf(asc) + i) * 30 % 360);
function houseOf(lon, cusps) {
  for (let i = 0; i < 12; i++) {
    const start = cusps[i], end = cusps[(i + 1) % 12];
    if (norm(lon - start) < norm(end - start)) return i + 1;
  }
  return 12;
}

/* ---------- 西洋占星 ---------- */
const aspectTypes = [[0, '合相', 8], [60, '六分相', 6], [90, '四分相', 7], [120, '三分相', 8], [180, '對分相', 8]];
export function western(birth, place) {
  const date = new Date(birth.zoned.epochMilliseconds);
  const planets = positions(date);
  let houseSystem = null, cusps = null, axes = null;
  if (place) {
    axes = angles(date, place);
    cusps = placidus(axes, place.lat);
    houseSystem = cusps ? 'Placidus' : '整宮制（高緯度 Placidus 無解）';
    cusps ??= wholeSign(axes.asc);
  }
  for (const p of planets) {
    p.sign = signs[signOf(p.lon)];
    p.degree = formatDeg(p.lon);
    if (cusps) p.house = houseOf(p.lon, cusps);
  }
  const aspects = [];
  const main = planets.filter(p => p.name !== '北交點');
  for (let i = 0; i < main.length; i++) for (let j = i + 1; j < main.length; j++) {
    const sep = Math.abs(((main[j].lon - main[i].lon + 540) % 360) - 180);
    for (const [angle, name, orb] of aspectTypes) {
      const off = Math.abs(sep - angle);
      if (off <= orb) aspects.push({ a: main[i].name, b: main[j].name, type: name, angle, orb: off });
    }
  }
  aspects.sort((x, y) => x.orb - y.orb);
  const ten = planets.slice(0, 10);
  const balance = {
    element: Object.fromEntries(signElement.map((e, i) => [e, ten.filter(p => signOf(p.lon) % 4 === i).length])),
    mode: Object.fromEntries(signMode.map((m, i) => [m, ten.filter(p => signOf(p.lon) % 3 === i).length])),
  };
  const point = lon => ({ lon, sign: signs[signOf(lon)], degree: formatDeg(lon) });
  return { planets, aspects, balance, houseSystem, cusps, hasPlace: !!place,
    asc: axes && point(axes.asc), mc: axes && point(axes.mc),
    sun: planets[0].sign, moon: planets[1].sign, rising: axes ? signs[signOf(axes.asc)] : null };
}

/* ---------- 吠陀占星 ---------- */
export const rashi = ['白羊', '金牛', '雙子', '巨蟹', '獅子', '處女', '天秤', '天蠍', '射手', '摩羯', '水瓶', '雙魚'];
const rashiLord = ['火星', '金星', '水星', '月亮', '太陽', '水星', '金星', '火星', '木星', '土星', '土星', '木星'];
export const nakshatras = [
  ['婁宿', 'Ashwini'], ['胃宿', 'Bharani'], ['昴宿', 'Krittika'], ['畢宿', 'Rohini'], ['觜宿', 'Mrigashira'], ['參宿', 'Ardra'],
  ['井宿', 'Punarvasu'], ['鬼宿', 'Pushya'], ['柳宿', 'Ashlesha'], ['星宿', 'Magha'], ['張宿', 'Purva Phalguni'], ['翼宿', 'Uttara Phalguni'],
  ['軫宿', 'Hasta'], ['角宿', 'Chitra'], ['亢宿', 'Swati'], ['氐宿', 'Vishakha'], ['房宿', 'Anuradha'], ['心宿', 'Jyeshtha'],
  ['尾宿', 'Mula'], ['箕宿', 'Purva Ashadha'], ['斗宿', 'Uttara Ashadha'], ['女宿', 'Shravana'], ['虛宿', 'Dhanishta'], ['危宿', 'Shatabhisha'],
  ['室宿', 'Purva Bhadrapada'], ['壁宿', 'Uttara Bhadrapada'], ['奎宿', 'Revati'],
];
const dashaLords = ['計都', '金星', '太陽', '月亮', '火星', '羅睺', '木星', '土星', '水星'];
const dashaYears = [7, 20, 6, 10, 7, 18, 16, 19, 17];
export function lahiri(date) {
  // Lahiri 歲差：J2000 約 23°51′11″，每年約 50.29″。
  const years = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000 / 365.25;
  return 23.85306 + years * 50.2875 / 3600;
}
const span = 360 / 27;
const nakshatraOf = lon => {
  const index = Math.floor(lon / span);
  return { index, name: nakshatras[index][0], sanskrit: nakshatras[index][1], pada: Math.floor((lon % span) / (span / 4)) + 1 };
};
export function vedic(birth, place) {
  const date = new Date(birth.zoned.epochMilliseconds);
  const ayanamsa = lahiri(date);
  const trop = positions(date);
  const pick = name => trop.find(p => p.name === name);
  const list = [['太陽', '太陽'], ['月亮', '月亮'], ['火星', '火星'], ['水星', '水星'], ['木星', '木星'], ['金星', '金星'], ['土星', '土星'], ['羅睺', '北交點']];
  const grahas = list.map(([name, src]) => ({ name, lon: norm(pick(src).lon - ayanamsa), retro: pick(src).retro }));
  grahas.push({ name: '計都', lon: norm(grahas.at(-1).lon + 180), retro: false });
  const lagna = place ? norm(angles(date, place).asc - ayanamsa) : null;
  const lagnaSign = lagna == null ? signOf(grahas[1].lon) : signOf(lagna);
  for (const g of grahas) {
    g.rashi = rashi[signOf(g.lon)];
    g.degree = formatDeg(g.lon);
    g.nakshatra = nakshatraOf(g.lon);
    g.house = (signOf(g.lon) - lagnaSign + 12) % 12 + 1;
  }
  const moon = grahas[1];
  const n = moon.nakshatra.index, lord = n % 9;
  const elapsed = (moon.lon % span) / span;
  let start = date.getTime() - elapsed * dashaYears[lord] * 365.25 * 86400000;
  const dashas = Array.from({ length: 9 }, (_, i) => {
    const k = (lord + i) % 9;
    const period = { lord: dashaLords[k], years: dashaYears[k], from: new Date(start).toISOString().slice(0, 10) };
    start += dashaYears[k] * 365.25 * 86400000;
    period.to = new Date(start).toISOString().slice(0, 10);
    return period;
  });
  dashas[0].balance = (1 - elapsed) * dashaYears[lord];
  return { ayanamsa, grahas, hasPlace: !!place, lagna: lagna == null ? null : { lon: lagna, rashi: rashi[signOf(lagna)], degree: formatDeg(lagna), nakshatra: nakshatraOf(lagna), lord: rashiLord[signOf(lagna)] },
    referenceSign: rashi[lagnaSign], moonSign: moon.rashi, moonNakshatra: moon.nakshatra, dashas };
}

/* ---------- 真太陽時 ---------- */
// 回傳出生瞬間在出生地的真太陽時（時、分），以及與當地標準時間相差的分鐘數。
export function apparentSolarHours(date, place) {
  const observer = new A.Observer(place.lat, place.lon, 0);
  const ha = A.HourAngle('Sun', date, observer);
  return (ha + 12) % 24;
}

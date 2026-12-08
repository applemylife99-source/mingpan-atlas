// 純算術的命理系統：九星氣學、梅花易數本命卦、瑪雅曆（Dreamspell）、基因天命。
// 不依賴任何套件，方便單獨驗算。

/* ---------- 九星氣學 ---------- */
export const nineStars = ['', '一白水星', '二黑土星', '三碧木星', '四綠木星', '五黃土星', '六白金星', '七赤金星', '八白土星', '九紫火星'];
const starElement = ['', '水', '土', '木', '木', '土', '金', '金', '土', '火'];
const monthBranches = '寅卯辰巳午未申酉戌亥子丑';
// 洛書九宮，畫面以南方在上（日本九星盤慣例）。
export const loShuLayout = [[4, '巽', '東南'], [9, '離', '南'], [2, '坤', '西南'], [3, '震', '東'], [5, '中', '中宮'], [7, '兌', '西'], [8, '艮', '東北'], [1, '坎', '北'], [6, '乾', '西北']];
const wrap9 = n => ((n - 1) % 9 + 9) % 9 + 1;
export function ninestar({ year, month, monthBranch }) {
  // year/month 為國曆；monthBranch 為依節氣分界的月支。立春前屬前一年。
  const solarYear = month <= 2 && (monthBranch === '子' || monthBranch === '丑') ? year - 1 : year;
  const main = wrap9(11 - solarYear % 9);
  const start = [1, 4, 7].includes(main) ? 8 : [3, 6, 9].includes(main) ? 5 : 2;
  const monthStar = wrap9(start - monthBranches.indexOf(monthBranch));
  // 以本命星入中宮飛佈的本命盤。
  const chart = loShuLayout.map(([palace, trigram, direction]) => ({ palace, trigram, direction, star: wrap9(main + palace - 5) }));
  return { solarYear, main, mainName: nineStars[main], element: starElement[main], monthStar, monthName: nineStars[monthStar], monthElement: starElement[monthStar], monthBranch, chart };
}

/* ---------- 梅花易數 ---------- */
// 先天八卦數：乾1 兌2 離3 震4 巽5 坎6 艮7 坤8；爻由下而上，1 為陽。
export const trigrams = {
  1: { name: '乾', image: '天', lines: [1, 1, 1], element: '金' },
  2: { name: '兌', image: '澤', lines: [1, 1, 0], element: '金' },
  3: { name: '離', image: '火', lines: [1, 0, 1], element: '火' },
  4: { name: '震', image: '雷', lines: [1, 0, 0], element: '木' },
  5: { name: '巽', image: '風', lines: [0, 1, 1], element: '木' },
  6: { name: '坎', image: '水', lines: [0, 1, 0], element: '水' },
  7: { name: '艮', image: '山', lines: [0, 0, 1], element: '土' },
  8: { name: '坤', image: '地', lines: [0, 0, 0], element: '土' },
};
// 文王卦序：[卦名, 上卦, 下卦]
const kingWen = [
  ['乾',1,1],['坤',8,8],['屯',6,4],['蒙',7,6],['需',6,1],['訟',1,6],['師',8,6],['比',6,8],
  ['小畜',5,1],['履',1,2],['泰',8,1],['否',1,8],['同人',1,3],['大有',3,1],['謙',8,7],['豫',4,8],
  ['隨',2,4],['蠱',7,5],['臨',8,2],['觀',5,8],['噬嗑',3,4],['賁',7,3],['剝',7,8],['復',8,4],
  ['無妄',1,4],['大畜',7,1],['頤',7,4],['大過',2,5],['坎',6,6],['離',3,3],['咸',2,7],['恆',4,5],
  ['遯',1,7],['大壯',4,1],['晉',3,8],['明夷',8,3],['家人',5,3],['睽',3,2],['蹇',6,7],['解',4,6],
  ['損',7,2],['益',5,4],['夬',2,1],['姤',1,5],['萃',2,8],['升',8,5],['困',2,6],['井',6,5],
  ['革',2,3],['鼎',3,5],['震',4,4],['艮',7,7],['漸',5,7],['歸妹',4,2],['豐',4,3],['旅',3,7],
  ['巽',5,5],['兌',2,2],['渙',5,6],['節',6,2],['中孚',5,2],['小過',4,7],['既濟',6,3],['未濟',3,6],
];
const trigramByLines = lines => Number(Object.keys(trigrams).find(k => trigrams[k].lines.join('') === lines.join('')));
export function hexagram(upper, lower) {
  const index = kingWen.findIndex(([, u, l]) => u === upper && l === lower);
  const [short] = kingWen[index];
  const up = trigrams[upper], low = trigrams[lower];
  const name = upper === lower ? `${up.name}為${up.image}` : `${up.image}${low.image}${short}`;
  return { number: index + 1, short, name, upper, lower, lines: [...low.lines, ...up.lines] };
}
function fromLines(lines) {
  return hexagram(trigramByLines(lines.slice(3, 6)), trigramByLines(lines.slice(0, 3)));
}
const branchNumber = b => '子丑寅卯辰巳午未申酉戌亥'.indexOf(b) + 1;
const mod = (n, m) => n % m || m;
export function meihua({ yearBranch, month, day, timeBranch }) {
  // 年月日時起卦（《梅花易數》）：年支數＋農曆月＋農曆日 → 上卦；再加時支數 → 下卦與動爻。
  const base = branchNumber(yearBranch) + Math.abs(month) + day;
  const total = base + branchNumber(timeBranch);
  const original = hexagram(mod(base, 8), mod(total, 8));
  const moving = mod(total, 6);
  const mutual = fromLines([...original.lines.slice(1, 4), ...original.lines.slice(2, 5)]);
  const changedLines = original.lines.map((x, i) => i === moving - 1 ? 1 - x : x);
  const changed = fromLines(changedLines);
  // 體用：動爻所在之卦為用，另一卦為體。
  const bodyTrigram = moving <= 3 ? original.upper : original.lower;
  const useTrigram = moving <= 3 ? original.lower : original.upper;
  return { base, total, original, mutual, changed, moving, body: trigrams[bodyTrigram], use: trigrams[useTrigram],
    relation: elementRelation(trigrams[bodyTrigram].element, trigrams[useTrigram].element) };
}
const generates = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const controls = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
function elementRelation(body, use) {
  if (body === use) return '體用比和';
  if (generates[use] === body) return '用生體';
  if (generates[body] === use) return '體生用';
  if (controls[body] === use) return '體剋用';
  return '用剋體';
}

/* ---------- 瑪雅曆（Dreamspell 13 月亮曆） ---------- */
export const seals = ['紅龍', '白風', '藍夜', '黃種子', '紅蛇', '白世界橋', '藍手', '黃星星', '紅月', '白狗', '藍猴', '黃人', '紅天行者', '白巫師', '藍鷹', '黃戰士', '紅地球', '白鏡', '藍風暴', '黃太陽'];
export const tones = ['磁性', '月亮', '電力', '自我存在', '超頻', '韻律', '共振', '銀河', '太陽', '行星', '光譜', '水晶', '宇宙'];
const kinName = kin => `${seals[(kin - 1) % 20]}（${tones[(kin - 1) % 13]}之調）`;
function daysWithoutLeapDay(y, m, d) {
  // 自 2012-12-21（Kin 207）起算的天數，不計 2 月 29 日（Dreamspell 規則：2/29 與 2/28 同 Kin）。
  if (m === 2 && d === 29) d = 28;
  const utc = Date.UTC(y, m - 1, d), ref = Date.UTC(2012, 11, 21);
  let days = Math.round((utc - ref) / 86400000);
  const [from, to] = utc >= ref ? [2013, y] : [y, 2012];
  let leaps = 0;
  for (let year = from; year <= to; year++) {
    if (!(year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0))) continue;
    const leap = Date.UTC(year, 1, 29);
    if (leap > Math.min(utc, ref) && leap < Math.max(utc, ref)) leaps++;
  }
  return utc >= ref ? days - leaps : days + leaps;
}
const kinOf = (seal, tone) => { for (let k = 1; k <= 260; k++) if ((k - 1) % 20 === seal && (k - 1) % 13 === tone) return k; };
export function maya(date) {
  const [y, m, d] = date.split('-').map(Number);
  const kin = ((206 + daysWithoutLeapDay(y, m, d)) % 260 + 260) % 260 + 1;
  const s = (kin - 1) % 20, t = (kin - 1) % 13; // s：0=紅龍…19=黃太陽；t：0=磁性…
  const n = s + 1; // 1–20 編號
  const toSeal = x => ((x - 1) % 20 + 20) % 20; // 1–20 編號轉 0–19
  const guideShift = [0, 12, 4, 16, 8][t % 5];
  const oracle = {
    guide: kinOf(toSeal(n + guideShift), t),
    analog: kinOf(toSeal(19 - n), t),
    antipode: kinOf(toSeal(n + 10), t),
    occult: kinOf(toSeal(21 - n), 12 - t),
  };
  const wavespell = kin - t; // 所屬波符的第一個 Kin
  return { kin, seal: seals[s], tone: tones[t], toneNumber: t + 1, name: kinName(kin), color: ['紅', '白', '藍', '黃'][s % 4],
    oracle: Object.fromEntries(Object.entries(oracle).map(([k, v]) => [k, { kin: v, name: kinName(v) }])),
    wavespell: { kin: wavespell, seal: seals[(wavespell - 1) % 20] } };
}

/* ---------- 基因天命 ---------- */
// 依人類圖的行星啟動排出三大序列（啟動、金星、珍珠）。
const spheres = [
  ['activation', '生命志業 Life’s Work', 'personality', '太陽'],
  ['activation', '進化 Evolution', 'personality', '地球'],
  ['activation', '光芒 Radiance', 'design', '太陽'],
  ['activation', '目的 Purpose', 'design', '地球'],
  ['venus', '目的 Purpose', 'design', '地球'],
  ['venus', '吸引 Attraction', 'design', '月亮'],
  ['venus', '智商 IQ', 'personality', '金星'],
  ['venus', '情商 EQ', 'personality', '火星'],
  ['venus', '靈商 SQ', 'design', '金星'],
  ['venus', '核心 Core', 'design', '火星'],
  ['pearl', '天職 Vocation', 'design', '火星'],
  ['pearl', '文化 Culture', 'design', '木星'],
  ['pearl', '珍珠 Pearl', 'personality', '木星'],
  ['pearl', '品牌 Brand', 'personality', '太陽'],
];
export const geneSequences = { activation: '啟動序列', venus: '金星序列', pearl: '珍珠序列' };
export function geneKeys(hd) {
  return spheres.map(([sequence, sphere, side, planet]) => {
    const a = hd[side].find(p => p.name === planet);
    return { sequence, sphere, source: (side === 'design' ? '設計' : '人格') + planet, key: a.gate, line: a.line };
  });
}

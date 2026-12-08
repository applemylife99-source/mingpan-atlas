import { Solar } from 'lunar-javascript';
import { astro } from 'iztro';
import * as A from 'astronomy-engine';
import { Temporal } from '@js-temporal/polyfill';
import { western, vedic, apparentSolarHours } from './astrology.mjs';
import { ninestar, meihua, maya, geneKeys, geneSequences } from './systems.mjs';
import { placeById } from './places.mjs';
export { geneSequences };

export const chartNames = {
  bazi: '八字', ziwei: '紫微斗數', western: '西洋占星', vedic: '吠陀占星', hd: '人類圖',
  gene: '基因天命', number: '生命靈數', ninestar: '九星氣學', meihua: '梅花易數', maya: '瑪雅曆',
};
export const methods = {
  bazi: '年以立春分界、月以十二節分界。日柱於 23:00 換日。日、時柱採出生地標準時間（遇夏令時間先扣除）；選擇出生城市並勾選真太陽時，則改以真太陽時排盤。起運採三日折一年。',
  ziwei: '紫微斗數採 iztro 預設安星與四化，農曆正月初一換年，晚子時以翌日排盤，閏月前十五日按本月、十六日起按次月安命身。時辰採出生地標準時間（遇夏令時間先扣除）；勾選真太陽時則改以真太陽時排盤。',
  hd: '採熱帶黃道、地心星曆及真月交點。設計時刻為太陽黃經比出生時刻早 88° 的時刻。交界附近的閘門或爻線會受出生時間精度與星曆差異影響。',
  western: '熱帶黃道、地心視位置，北交點採真交點。宮位採 Placidus，高緯度無解時改用整宮制；上升與天頂需要出生城市。相位容許度：合、三分、對分 8°，四分 7°，六分 6°。',
  vedic: '恆星黃道，歲差採 Lahiri（J2000 約 23°51′），羅睺採真交點。宮位採整宮制，上升（Lagna）需要出生城市；未選城市時以月亮星座為第一宮。Vimshottari 大運由出生時月亮所在星宿起算，一年以 365.25 日計。',
  gene: '依人類圖的行星閘門與爻線排出：啟動序列（人格太陽、地球，設計太陽、地球）、金星序列（目的＝設計地球、吸引＝設計月亮、智商＝人格金星、情商＝人格火星、靈商＝設計金星、核心＝設計火星）、珍珠序列（天職＝核心、文化＝設計木星、珍珠＝人格木星、品牌＝生命志業）。',
  ninestar: '本命星以立春為年界：(11 − 西元年 mod 9)；月命星依節氣月與本命星所屬組別（一四七寅月起八白、三六九起五黃、二五八起二黑）逆行。本命盤以本命星入中宮順飛，南方在上。',
  meihua: '採《梅花易數》年月日時起卦：農曆年支數＋月＋日除八取上卦，再加時支數除八取下卦、除六取動爻。互卦取二至四爻與三至五爻，變卦為動爻陰陽互換；動爻所在之卦為用、另一卦為體。農曆依出生地標準時間換算，23 時後仍以當日計。',
  maya: '採 Dreamspell（13 月亮曆）卡數：以 2012-12-21 為 Kin 207 推算，2 月 29 日與 2 月 28 日同 Kin。神諭（指引、支持、挑戰、隱藏力量）依 Dreamspell 規則推算。',
  number: '生日八碼直接加總，逐級縮減，生命靈數及相關生日數保留 11、22、33。流年數加總分析年份及出生月日，縮減為 1–9。生日數字盤只計 1–9。',
};
const stems = '甲乙丙丁戊己庚辛壬癸';
const branches = '子丑寅卯辰巳午未申酉戌亥';
const elements = '木火土金水';
const zhiElements = '水土木木土火火土金金土水';
const graphGods = [['比肩','劫財'],['食神','傷官'],['偏財','正財'],['七殺','正官'],['偏印','正印']];
const tc = s => s.replace(/[闰财伤杀纳长冠带临禄绝钗剑蜡杨涧灯墙驿复种动虛]/g, c => ({
  闰:'閏',财:'財',伤:'傷',杀:'殺',纳:'納',长:'長',带:'帶',临:'臨',禄:'祿',绝:'絕',钗:'釵',剑:'劍',蜡:'蠟',杨:'楊',涧:'澗',灯:'燈',墙:'牆',驿:'驛',复:'復',种:'種',动:'動',虛:'虛',冠:'冠',
})[c]);

export function birthInstant({ date, time, zone, later = false }) {
  const wall = Temporal.PlainDateTime.from(date + 'T' + time);
  if (wall.year < 1901 || wall.year > 2099) throw Error('請輸入 1901–2099 年之間的出生日期。');
  if (!zone) throw Error('請選擇出生地時區。');
  const first = wall.toZonedDateTime(zone, { disambiguation: 'earlier' });
  const second = wall.toZonedDateTime(zone, { disambiguation: 'later' });
  if (!first.toPlainDateTime().equals(wall) || !second.toPlainDateTime().equals(wall)) {
    throw Error('這個出生時間落在夏令時間跳過的時段，請確認出生紀錄上的時間。');
  }
  const zoned = later ? second : first;
  // 夏令時間只是行政上把鐘撥快；八字、紫微的時辰要用當地標準時間。
  // 取該年一月與七月較小的 UTC 偏移作為標準時間（南北半球都適用）。
  const standardOffset = [1,7]
    .map(month => Temporal.PlainDate.from({ year:wall.year, month, day:1 }).toZonedDateTime(zone))
    .reduce((a,b) => a.offsetNanoseconds <= b.offsetNanoseconds ? a : b).offset;
  const standard = zoned.withTimeZone(standardOffset).toPlainDateTime();
  return { wall, zoned, standard, chart: standard, dst: !standard.equals(wall), ambiguous: first.epochMilliseconds !== second.epochMilliseconds };
}

export function resolvePlace({ place, lat, lon }) {
  if (!place) return null;
  if (place !== 'custom') return placeById[place] ?? null;
  const la = Number(lat), lo = Number(lon);
  if (lat === '' || lon === '' || !Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 89.9 || Math.abs(lo) > 180) {
    throw Error('請輸入有效的經緯度：緯度 −89.9 至 89.9，經度 −180 至 180。');
  }
  return { name: `自訂（${la}, ${lo}）`, lat: la, lon: lo };
}
// 真太陽時：出生瞬間在出生地的視太陽時。
export function trueSolarTime(birth, place) {
  const lmt = birth.zoned.withTimeZone('UTC').toPlainDateTime().add({ milliseconds: Math.round(place.lon / 15 * 3600000) });
  const lmtHours = lmt.hour + lmt.minute / 60 + lmt.second / 3600;
  const diff = ((apparentSolarHours(new Date(birth.zoned.epochMilliseconds), place) - lmtHours + 12) % 24 + 24) % 24 - 12;
  return lmt.add({ milliseconds: Math.round(diff * 3600000) }).round({ smallestUnit: 'minute' });
}

function asSolar(p) {
  return Solar.fromYmdHms(p.year,p.month,p.day,p.hour,p.minute,p.second);
}
function tenGod(day, stem) {
  const a = stems.indexOf(day), b = stems.indexOf(stem);
  return graphGods[(Math.floor(b / 2) - Math.floor(a / 2) + 5) % 5][(a + b) % 2];
}
function pillarOffset(pillar, direction) {
  return stems[(stems.indexOf(pillar[0]) + direction + 10) % 10] +
    branches[(branches.indexOf(pillar[1]) + direction + 12) % 12];
}
export function bazi(birth, sex) {
  const clock = asSolar(birth.chart).getLunar();
  const terms = asSolar(birth.zoned.withTimeZone('+08:00')).getLunar();
  const local = clock.getEightChar();
  local.setSect(1);
  const termChart = terms.getEightChar();
  const day = local.getDayGan();
  const pillars = ['Year','Month','Day','Time'].map((part,index) => {
    const chart = index < 2 ? termChart : local;
    const pair = chart['get' + part]();
    const hidden = chart['get' + part + 'HideGan']().map(stem => ({ stem, god: tenGod(day,stem) }));
    return {
      name: ['年柱','月柱','日柱','時柱'][index], pair, stem: pair[0], branch: pair[1],
      stemElement: elements[Math.floor(stems.indexOf(pair[0]) / 2)],
      branchElement: zhiElements[branches.indexOf(pair[1])],
      god: index === 2 ? '日主' : tenGod(day,pair[0]), hidden,
      naYin: tc(chart['get' + part + 'NaYin']()),
      phase: index < 2 ? dayPhase(day,pair[1]) : tc(chart['get' + part + 'DiShi']()),
    };
  });
  const forward = (stems.indexOf(pillars[0].stem) % 2 === 0) === (sex === '男');
  const edge = (forward ? terms.getNextJie() : terms.getPrevJie()).getSolar();
  const boundary = Date.parse(edge.toYmdHms().replace(' ','T') + '+08:00');
  const luckDays = Math.floor(Math.abs(boundary - birth.zoned.epochMilliseconds) / 720000);
  const luckYears = Math.floor(luckDays / 360), luckMonths = Math.floor(luckDays % 360 / 30);
  const from = birth.chart.toPlainDate().add({years:luckYears,months:luckMonths,days:luckDays % 30});
  let pair = pillars[1].pair;
  const luck = Array.from({length:8}, (_,index) => {
    pair = pillarOffset(pair,forward ? 1 : -1);
    return { pair, from:from.add({years:index * 10}).toString() };
  });
  const counts = Object.fromEntries([...elements].map(x => [x,0]));
  for (const {stemElement,branchElement} of pillars) {
    counts[stemElement]++;
    counts[branchElement]++;
  }
  return {
    day: day + pillars[2].stemElement, pillars, counts, luck, forward,
    start: `${luckYears} 年 ${luckMonths} 個月 ${luckDays % 30} 天`,
    lunar: tc(clock.getYearInChinese()+'年'+clock.getMonthInChinese()+'月'+clock.getDayInChinese()),
    lunarNumbers: { yearBranch: clock.getYearZhi(), month: clock.getMonth(), day: clock.getDay(), timeBranch: clock.getTimeZhi() },
  };
}
function dayPhase(day, branch) {
  const starting = [11,6,2,9,2,9,5,0,8,3];
  const phase = ['長生','沐浴','冠帶','臨官','帝旺','衰','病','死','墓','絕','胎','養'];
  const index = stems.indexOf(day);
  const difference = branches.indexOf(branch) - starting[index];
  return phase[((index % 2 === 0 ? difference : -difference) + 12) % 12];
}

export function ziwei(birth, sex) {
  const time = birth.chart;
  const date = `${time.year}-${time.month}-${time.day}`;
  const chart = astro.bySolar(date, Math.floor((time.hour + 1) / 2), sex, true, 'zh-TW');
  const palaces = chart.palaces.map(p => ({
    name:p.name === '僕役' ? '交友' : p.name,
    branch:p.earthlyBranch, stem:p.heavenlyStem,
    body:p.isBodyPalace, original:p.isOriginalPalace,
    major:p.majorStars.map(starRecord), minor:p.minorStars.map(starRecord), other:p.adjectiveStars.map(starRecord),
    cycles:[p.changsheng12,p.boshi12,p.jiangqian12,p.suiqian12],
    range:p.decadal.range, luckStem:p.decadal.heavenlyStem, luckBranch:p.decadal.earthlyBranch, ages:p.ages,
  }));
  const mutations = palaces.flatMap(p => [...p.major,...p.minor,...p.other]
    .filter(s => s.mutagen).map(s => ({...s,palace:p.name})));
  return { palaces, mutations, year:chart.chineseDate.split(' ')[0], lunar:tc(chart.lunarDate), time:chart.time, solar:chart.solarDate,
    bureau:chart.fiveElementsClass, life:chart.earthlyBranchOfSoulPalace, body:chart.earthlyBranchOfBodyPalace, soulLord:chart.soul, bodyLord:chart.body };
}
function starRecord({name,brightness,mutagen}) { return {name,brightness,mutagen}; }

const wheel = [41,19,13,49,30,55,37,63,22,36,25,17,21,51,42,3,27,24,2,23,8,20,16,35,45,12,15,52,39,53,62,56,31,33,7,4,29,59,40,64,47,6,46,18,48,57,32,50,28,44,1,43,14,34,9,5,26,11,10,58,38,54,61,60];
export const centers = {
  head: {name:'頭頂',gates:[64,61,63]},
  ajna: {name:'邏輯',gates:[47,24,4,17,43,11]},
  throat: {name:'喉嚨',gates:[62,23,56,35,12,45,33,8,31,20,16]},
  identity: {name:'G 中心',gates:[1,13,25,46,2,15,10,7]},
  ego: {name:'意志力',gates:[21,40,26,51]},
  spleen: {name:'直覺',gates:[48,57,44,50,32,28,18]},
  solar: {name:'情緒',gates:[6,37,22,36,30,55,49]},
  sacral: {name:'薦骨',gates:[34,5,14,29,59,9,3,42,27]},
  root: {name:'根部',gates:[53,60,52,54,38,58,19,39,41]},
};
const allChannels = [
  [64,47],[61,24],[63,4],[17,62],[43,23],[11,56],
  [31,7],[8,1],[33,13],[20,10],[16,48],[20,57],[20,34],[45,21],[12,22],[35,36],
  [10,57],[10,34],[25,51],[15,5],[2,14],[46,29],
  [44,26],[57,34],[50,27],[32,54],[28,38],[18,58],
  [40,37],[6,59],[49,19],[55,39],[30,41],[42,53],[3,60],[9,52],
].map(([first,second]) => ({
  first,second,from:centerOf(first),to:centerOf(second),
}));
function centerOf(gate) { return Object.keys(centers).find(key => centers[key].gates.includes(gate)); }
const planets = {Mercury:'水星',Venus:'金星',Mars:'火星',Jupiter:'木星',Saturn:'土星',Uranus:'天王星',Neptune:'海王星',Pluto:'冥王星'};
const norm = x => ((x % 360) + 360) % 360;
function activation(name, longitude) {
  const position = norm(longitude - 302) / 5.625;
  const index = Math.floor(position);
  return { name, gate:wheel[index], line:Math.floor((position - index) * 6) + 1, longitude:norm(longitude) };
}
function trueNode(date) {
  const t = A.MakeTime(date);
  const {x,y,z,vx,vy,vz} = A.RotateState(A.Rotation_EQJ_ECT(t),A.GeoMoonState(t));
  const nx = y * vz - z * vy, ny = z * vx - x * vz;
  return norm(Math.atan2(nx,-ny) * 180 / Math.PI);
}
function activations(date) {
  const sun = A.SunPosition(date).elon;
  const north = trueNode(date);
  return [
    activation('太陽',sun), activation('地球',sun+180), activation('月亮',A.EclipticGeoMoon(date).lon),
    activation('北交點',north), activation('南交點',north+180),
    ...Object.entries(planets).map(([body,name]) => activation(name,A.Ecliptic(A.GeoVector(body,date,true)).elon)),
  ];
}
const chartTypes = {
  reflect:['反映者','等待一個月亮週期','失望'],
  manifest:['顯示者','行動前先告知','憤怒'],
  generator:['生產者','等待回應','挫敗'],
  manifestGenerator:['顯示生產者','等待回應，行動前告知','挫敗'],
  project:['投射者','等待認可與邀請','苦澀'],
};
export function humanDesign(birth) {
  const moment = new Date(birth.zoned.epochMilliseconds);
  const target = norm(A.SunPosition(moment).elon - 88);
  const start = new Date(moment.getTime() - 100 * 86400000);
  const designTime = A.SearchSunLongitude(target,start,25);
  if (!designTime) throw Error('這筆日期無法定位人類圖設計時刻。');
  const personality = activations(moment), design = activations(designTime.date);
  const gates = [...new Set([...personality,...design].map(x => x.gate))].sort((a,b) => a-b);
  const channels = allChannels.map(c => ({...c, active:gates.includes(c.first) && gates.includes(c.second)}));
  const activeChannels = channels.filter(c => c.active);
  const defined = new Set(activeChannels.flatMap(c => [c.from,c.to]));
  const graph = Object.fromEntries(Object.keys(centers).map(key => [key,[]]));
  for (const {from,to} of activeChannels) {
    graph[from].push(to);
    graph[to].push(from);
  }
  function connected(origin) {
    const visited = new Set([origin]);
    for (const vertex of visited) for (const adjacent of graph[vertex]) visited.add(adjacent);
    return visited;
  }
  const throat = connected('throat');
  const motor = ['ego','solar','sacral','root'].some(c => throat.has(c));
  let typeKey = 'project';
  if (!defined.size) typeKey = 'reflect';
  else if (defined.has('sacral')) typeKey = motor ? 'manifestGenerator' : 'generator';
  else if (motor) typeKey = 'manifest';
  let authority = '環境／心智投射型（無內在權威）';
  if (defined.has('solar')) authority = '情緒型權威';
  else if (defined.has('sacral')) authority = '薦骨型權威';
  else if (defined.has('spleen')) authority = '直覺型權威';
  else if (throat.has('ego')) authority = '意志力顯示型權威';
  else if (defined.has('ego') && connected('ego').has('identity')) authority = '意志力投射型權威';
  else if (throat.has('identity')) authority = '自我投射型權威';
  else if (!defined.size) authority = '月亮週期（無內在權威）';
  const remaining = new Set(defined), groups = [];
  while (remaining.size) {
    const group = [...connected(remaining.values().next().value)];
    groups.push(group);
    group.forEach(vertex => remaining.delete(vertex));
  }
  const [type,strategy,theme] = chartTypes[typeKey];
  return {moment:moment.toISOString(),designMoment:designTime.date.toISOString(),personality,design,gates,channels,activeChannels,
    defined:[...defined],groups,type,strategy,theme,authority,
    definition:['無定義','一分人','二分人','三分人','四分人'][groups.length],
    profile:personality[0].line + '/' + design[0].line,
    cross:`${personality[0].gate}/${personality[1].gate}｜${design[0].gate}/${design[1].gate}`,
  };
}

const keywords = {
  1:'開創與獨立', 2:'合作與感受', 3:'表達與創意', 4:'結構與實踐', 5:'變化與探索',
  6:'照顧與責任', 7:'觀察與求知', 8:'管理與成果', 9:'同理與整合',
  11:'靈感與直覺', 22:'願景與建構', 33:'同理與服務',
};
function sumDigits(number) { return [...String(number)].reduce((a,x) => a + Number(x),0); }
function stepsFor(number, master = true) {
  const steps = [number];
  while (number > 9 && !(master && [11,22,33].includes(number))) {
    number = sumDigits(number);
    steps.push(number);
  }
  return steps;
}
export function numerology(date, year) {
  const [,month,day] = date.split('-').map(Number);
  const digits = [...date.replaceAll('-','')].map(Number);
  const steps = stepsFor(sumDigits(digits.join('')));
  const life = steps.at(-1);
  const personalSteps = stepsFor(sumDigits(String(year)) + sumDigits(month) + sumDigits(day),false);
  const counts = Array.from({length:9},(_,i) => digits.filter(d => d === i+1).length);
  return {life,keyword:keywords[life],steps,digits,counts,year,birthday:stepsFor(day).at(-1),
    attitude:stepsFor(month+day).at(-1), personal:personalSteps.at(-1), personalSteps };
}
export function calculate(input, year) {
  const birth = birthInstant(input);
  const place = resolvePlace(input);
  if (place && input.trueSolar) birth.chart = trueSolarTime(birth, place);
  birth.place = place;
  birth.trueSolar = !!(place && input.trueSolar);
  const baziChart = bazi(birth,input.sex), hd = humanDesign(birth);
  const beijing = birth.zoned.withTimeZone('+08:00');
  const meihuaChart = meihua(baziChart.lunarNumbers);
  return {
    input,birth,bazi:baziChart,ziwei:ziwei(birth,input.sex),
    western:western(birth,place),vedic:vedic(birth,place),hd,gene:geneKeys(hd),
    number:numerology(input.date,year),
    ninestar:ninestar({year:beijing.year,month:beijing.month,monthBranch:baziChart.pillars[1].branch}),
    meihua:{...meihuaChart,lunar:baziChart.lunar,time:baziChart.lunarNumbers.timeBranch},
    maya:maya(input.date),
  };
}

const signOf = lon => ['牡羊','金牛','雙子','巨蟹','獅子','處女','天秤','天蠍','射手','摩羯','水瓶','雙魚'][Math.floor(lon/30)];
const fmt = lon => { const w = lon % 30, d = Math.floor(w), m = Math.round((w-d)*60); return m === 60 ? (d+1)+'°00′' : d+'°'+String(m).padStart(2,'0')+'′'; };
const nineStarShort = n => '一二三四五六七八九'[n-1]+'白黑碧綠黃白赤白紫'[n-1];
const names = keys => keys.map(key => centers[key].name).join('、') || '無';
const astrologyTime = time => time.replace('T',' ').slice(0,16) + ' UTC';
const starLine = stars => stars.map(s => s.name + (s.brightness ? '［'+s.brightness+'］' : '') + (s.mutagen ? '【化'+s.mutagen+'】' : '')).join('、') || '無';
const sections = {
  bazi: c => [
    `農曆：${c.lunar}｜日主：${c.day}`,
    ...c.pillars.map(p => `${p.name} ${p.pair}（${p.stemElement}${p.branchElement}）｜天干十神：${p.god}｜藏干十神：${p.hidden.map(h => h.stem+'／'+h.god).join('、')}｜納音：${p.naYin}｜十二長生：${p.phase}`),
    '八字表層五行次數：'+Object.entries(c.counts).map(([k,v]) => k+v).join('、'),
    `大運${c.forward ? '順排' : '逆排'}，出生後 ${c.start} 起運，交運日期估算如下。`,
    ...c.luck.map(l => `${l.from} 起｜${l.pair}`),
  ],
  ziwei: c => [
    `排盤使用日期：${c.solar}（${c.lunar}）｜${c.time}｜${c.year}年`,
    `命宮：${c.life}｜身宮：${c.body}｜五行局：${c.bureau}｜命主：${c.soulLord}｜身主：${c.bodyLord}`,
    '生年四化：'+c.mutations.map(s => `${s.name}化${s.mutagen}（${s.palace}）`).join('、'),
    ...c.palaces.map(p => `${p.name.endsWith('宮') ? p.name : p.name+'宮'} ${p.stem}${p.branch}${p.body ? '【身宮】' : ''}${p.original ? '【來因宮】' : ''}｜大限 ${p.range.join('–')} 虛歲（${p.luckStem}${p.luckBranch}）\n　主星：${starLine(p.major)}\n　輔星：${starLine(p.minor)}\n　雜曜：${starLine(p.other)}\n　神煞：${p.cycles.join('、')}｜小限：${p.ages.join('、')}`),
  ],
  hd: c => [
    `出生 UTC：${astrologyTime(c.moment)}｜設計時刻：${astrologyTime(c.designMoment)}`,
    `類型：${c.type}｜策略：${c.strategy}｜內在權威：${c.authority}`,
    `人生角色：${c.profile}｜定義：${c.definition}｜非自己主題：${c.theme}`,
    `輪迴交叉閘門（人格太陽／地球｜設計太陽／地球）：${c.cross}`,
    '有定義中心：'+names(c.defined),
    '未定義中心：'+names(Object.keys(centers).filter(key => !c.defined.includes(key))),
    '有定義通道：'+(c.activeChannels.map(x => x.first+'–'+x.second+'（'+names([x.from,x.to])+'）').join('、') || '無'),
    '啟動的閘門：'+c.gates.join('、'),
    '人格啟動（閘門.爻）：'+c.personality.map(p => p.name+' '+p.gate+'.'+p.line).join('、'),
    '設計啟動（閘門.爻）：'+c.design.map(p => p.name+' '+p.gate+'.'+p.line).join('、'),
  ],
  western: c => [
    `太陽：${c.sun}｜月亮：${c.moon}｜上升：${c.rising ?? '未提供出生城市'}${c.houseSystem ? '｜宮位制：'+c.houseSystem : ''}`,
    ...(c.asc ? [`上升點 ${c.asc.sign} ${c.asc.degree}｜天頂 ${c.mc.sign} ${c.mc.degree}`] : []),
    ...c.planets.map(p => `${p.name} ${p.sign} ${p.degree}${p.retro ? '（逆行）' : ''}${p.house ? '｜第 '+p.house+' 宮' : ''}`),
    ...(c.cusps ? ['宮頭：'+c.cusps.map((x,i) => (i+1)+'宮 '+signOf(x)+' '+fmt(x)).join('、')] : []),
    '元素分布：'+Object.entries(c.balance.element).map(([k,v]) => k+v).join('、')+'｜模式分布：'+Object.entries(c.balance.mode).map(([k,v]) => k+v).join('、'),
    '主要相位：'+(c.aspects.map(a => `${a.a}${a.type}${a.b}（容許 ${a.orb.toFixed(1)}°）`).join('、') || '無'),
  ],
  vedic: c => [
    `歲差（Lahiri）：${c.ayanamsa.toFixed(3)}°｜上升（Lagna）：${c.lagna ? c.lagna.rashi+' '+c.lagna.degree+'，'+c.lagna.nakshatra.name+'（'+c.lagna.nakshatra.sanskrit+'）'+c.lagna.nakshatra.pada+' 足，宮主 '+c.lagna.lord : '未提供出生城市，以月亮星座為第一宮'}`,
    `月亮星座：${c.moonSign}｜月亮星宿：${c.moonNakshatra.name}（${c.moonNakshatra.sanskrit}）第 ${c.moonNakshatra.pada} 足`,
    ...c.grahas.map(g => `${g.name} ${g.rashi} ${g.degree}${g.retro ? '（逆行）' : ''}｜${g.nakshatra.name}（${g.nakshatra.sanskrit}）${g.nakshatra.pada} 足｜第 ${g.house} 宮`),
    'Vimshottari 大運：'+c.dashas.map((d,i) => `${d.lord}（${d.from}–${d.to}${i===0 ? '，出生時剩 '+d.balance.toFixed(1)+' 年' : ''}）`).join('、'),
  ],
  gene: c => Object.entries(geneSequences).flatMap(([key,label]) => [
    label+'：'+c.filter(s => s.sequence === key).map(s => `${s.sphere} ${s.key}.${s.line}（${s.source}）`).join('、'),
  ]),
  ninestar: c => [
    `本命星：${c.mainName}（${c.solarYear} 年，立春為界）｜月命星：${c.monthName}（${c.monthBranch}月）`,
    '本命盤（本命星入中宮）：'+c.chart.map(p => `${p.direction}${p.trigram}宮 ${nineStarShort(p.star)}`).join('、'),
  ],
  meihua: c => [
    `起卦：農曆${c.lunar} ${c.time}時｜年支數＋月＋日＝${c.base}，再加時支數＝${c.total}`,
    `本卦：${c.original.name}（第 ${c.original.number} 卦）｜動爻：${['初','二','三','四','五','上'][c.moving-1]}爻`,
    `互卦：${c.mutual.name}｜變卦：${c.changed.name}`,
    `體卦：${c.body.name}（${c.body.element}）｜用卦：${c.use.name}（${c.use.element}）｜${c.relation}`,
  ],
  maya: c => [
    `Kin ${c.kin}：${c.name}｜所屬波符：${c.wavespell.seal}`,
    `指引：${c.oracle.guide.name}｜支持：${c.oracle.analog.name}｜挑戰：${c.oracle.antipode.name}｜隱藏力量：${c.oracle.occult.name}`,
  ],
  number: c => [
    `生命靈數：${c.life}（${c.keyword}）`,
    `計算：${c.digits.join(' + ')} = ${c.steps.join(' → ')}`,
    `生日數：${c.birthday}｜態度數：${c.attitude}｜${c.year} 個人流年數：${c.personal}`,
    '出生數字出現次數：'+c.counts.map((n,i) => `${i+1}×${n}`).join('、'),
  ],
};
export function exportPrompt(result, selected, focus) {
  const {input,birth} = result;
  const keys = selected === 'all' ? Object.keys(chartNames) : [selected];
  const intro = [
    '請用台灣繁體中文解讀以下命盤，把術數視為象徵參考。先摘要，再用盤中具體依據解讀優勢、可能盲點與可驗證的行動建議。',
    ...(keys.length > 1 ? ['先逐一解讀各個系統，再整理重疊的主題與可能相異的觀點。引用每個判斷對應的命盤資料，避免硬把不同系統套成同一個結論。'] : []),
    '請沿用下列排盤資料與規則。若有流派差異或資料不足，請列出不確定處。避免把象徵推論寫成確定會發生的事件。',
    focus.trim() ? '我想優先了解：'+focus.trim() : '',
  ].filter(Boolean);
  const numericalOnly = keys.every(key => key === 'number' || key === 'maya');
  const needsSex = keys.some(key => key === 'bazi' || key === 'ziwei');
  const timeNote = birth.trueSolar
    ? [`八字與紫微以真太陽時 ${birth.chart.toString().replace('T',' ').slice(0,16)} 排盤。`]
    : birth.dst ? [`出生時間為夏令時間，八字與紫微已換算為標準時間 ${birth.standard.toString().replace('T',' ').slice(0,16)}。`] : [];
  const info = [
    input.name ? '稱呼：'+input.name : '',
    `出生日期（國曆）：${input.date}`,
    ...(!numericalOnly ? [
      `出生時間：${input.time}｜出生地時區：${input.zone}（UTC${birth.zoned.offset}）`,
      ...(birth.place ? [`出生地：${birth.place.name}（緯度 ${birth.place.lat}，經度 ${birth.place.lon}）`] : []),
      ...(needsSex ? [`排盤性別：${input.sex}`] : []),
      ...(needsSex ? timeNote : []),
      ...(birth.ambiguous ? [`出生時間遇時鐘回調，採用${input.later ? '第二次' : '第一次'}出現的時間。`] : []),
    ] : []),
  ].filter(Boolean);
  return [...intro,'', '【出生資料】',...info,
    ...keys.flatMap(key => ['', '【'+chartNames[key]+'】',methods[key],...sections[key](result[key])]),
  ].join('\n');
}

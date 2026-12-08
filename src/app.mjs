import { birthInstant, calculate, chartNames, centers, exportPrompt, methods, numerology, geneSequences } from './charts.mjs';
import { places, placeById } from './places.mjs';
import { wheelSVG } from './wheel.mjs';
import { trigrams } from './systems.mjs';
import { drawBodygraph } from './bodygraph.mjs';

const byId = id => document.getElementById(id);
const demo = {date:'1996-04-18',time:'09:30',zone:'Asia/Taipei',sex:'女'};
const form = byId('birth-form');
const dateField = byId('birth-date'), timeField = byId('birth-time'), zoneField = byId('birth-zone');
const dateDisplay = byId('birth-date-display'), timeDisplay = byId('birth-time-display');
const dateFormat = new Intl.DateTimeFormat('zh-TW',{dateStyle:'long',timeZone:'UTC'});
const timeFormat = new Intl.DateTimeFormat('zh-TW',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:'UTC'});
const placeField = byId('birth-place'), coords = byId('custom-coords'), latField = byId('birth-lat'), lonField = byId('birth-lon'), solarField = byId('true-solar');
const repeatedField = byId('repeated-field'), laterField = byId('birth-later'), nameField = byId('birth-name');
const chartArea = byId('chart'), tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const promptField = byId('prompt-text'), scope = byId('export-scope'), focus = byId('focus');
const copySingle = byId('copy-single'), copyAll = byId('copy-all'), topExport = byId('top-export');
const preview = byId('export-preview'), copyHelp = byId('copy-help');
const notice = byId('changed'), formError = byId('form-error');
const today = Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Taipei',year:'numeric'}).format(new Date()));
let year = today, result, active = 'bazi', isDemo = true, dirty = false, toastTimer;
const pinned = {
  'Asia/Taipei':'台灣（台北、高雄等）', 'Asia/Hong_Kong':'香港', 'Asia/Macau':'澳門',
  'Asia/Shanghai':'中國（北京、上海等）', 'Asia/Tokyo':'日本（東京）', 'Asia/Seoul':'韓國（首爾）',
  'Asia/Singapore':'新加坡', 'Asia/Kuala_Lumpur':'馬來西亞（吉隆坡）', 'Asia/Bangkok':'泰國（曼谷）',
  'Asia/Manila':'菲律賓（馬尼拉）', 'Australia/Sydney':'澳洲（雪梨）',
  'America/New_York':'美國（紐約）', 'America/Los_Angeles':'美國（洛杉磯）',
  'Europe/London':'英國（倫敦）', 'Europe/Paris':'法國（巴黎）', UTC:'世界協調時間（UTC）',
};
function optGroup(label, zones) {
  const group = document.createElement('optgroup');
  group.label = label;
  for (const [id,display] of zones) group.append(new Option(display,id));
  zoneField.append(group);
}
optGroup('常用時區',Object.entries(pinned));
const zoneGroups = {};
for (const id of Intl.supportedValuesOf?.('timeZone') ?? []) {
  if (id in pinned) continue;
  const region = id.split('/')[0];
  (zoneGroups[region] ??= []).push([id,id.replaceAll('_',' ')]);
}
for (const [region,zones] of Object.entries(zoneGroups)) optGroup(region,zones);
placeField.append(new Option('不指定',''));
for (const [label,list] of places) {
  const group = document.createElement('optgroup');
  group.label = label;
  for (const p of list) group.append(new Option(p.name,p.name));
  placeField.append(group);
}
placeField.append(new Option('自訂經緯度…','custom'));
function syncPlace() {
  coords.hidden = placeField.value !== 'custom';
  solarField.disabled = !placeField.value;
  if (!placeField.value) solarField.checked = false;
}

function readInput() {
  return { name:nameField.value.trim(), date:dateField.value, time:timeField.value, zone:zoneField.value,
    sex:new FormData(form).get('sex'), later:!repeatedField.hidden && laterField.value === '1',
    place:placeField.value, lat:placeField.value === 'custom' ? latField.value : '', lon:placeField.value === 'custom' ? lonField.value : '',
    trueSolar:!!placeField.value && solarField.checked };
}
function checkAmbiguous() {
  repeatedField.hidden = true;
  if (!dateField.value || !timeField.value) return;
  try { repeatedField.hidden = !birthInstant(readInput()).ambiguous; }
  catch { /* The submit handler shows the error with the relevant chart form. */ }
}
function fillSample() {
  nameField.value = '';
  dateField.value = demo.date;
  timeField.value = demo.time;
  zoneField.value = demo.zone;
  placeField.value = '台北';
  solarField.checked = false;
  syncPlace();
  form.querySelector('[value="女"]').checked = true;
  laterField.value = '0';
  generate(true);
}
function setDirty() {
  syncBirthPickerValues();
  dirty = JSON.stringify(readInput()) !== JSON.stringify(result?.input);
  notice.hidden = !dirty;
  if (dirty) promptField.value = '';
  else updatePrompt();
}
function syncBirthPickerValues() {
  const date = dateField.valueAsDate;
  const time = timeField.valueAsDate;
  dateDisplay.textContent = date ? dateFormat.format(date) : '選擇日期';
  timeDisplay.textContent = time ? timeFormat.format(time) : '選擇時間';
}
function generate(sample = false) {
  try {
    checkAmbiguous();
    result = calculate(readInput(),year);
    isDemo = sample;
    formError.hidden = true;
    formError.textContent = '';
    setDirty();
    render();
  } catch (error) {
    formError.hidden = false;
    formError.textContent = (error instanceof RangeError ? '請檢查出生日期、時間及時區，並重新排盤。' : error.message);
    return false;
  }
  return true;
}

const chip = t => '<span class="chip">' + t + '</span>';
const header = (key,subtitle,tag = '') => `<div class="chart-header"><div><h3>${chartNames[key]}</h3><p class="subtext">${subtitle}</p></div>${tag ? chip(tag) : ''}</div>`;
const starText = s => `${s.name}${s.brightness ? '（'+s.brightness+'）' : ''}${s.mutagen ? ' <b>化'+s.mutagen+'</b>' : ''}`;
const stars = list => list.map(starText).join('、') || '無';
const centerNames = keys => keys.map(key => centers[key].name).join('、') || '無';
function baziView(c) {
  return header('bazi',c.lunar,'日主 '+c.day) +
    '<div class="pillar-grid">'+c.pillars.map((p,i) => `<div class="pillar ${i===2?'day':''}">
    <span class="pillar-name">${p.name}</span><strong class="pair"><span class="el-${p.stemElement}">${p.stem}</span><span class="el-${p.branchElement}">${p.branch}</span></strong>
    <span class="pillar-god">${p.god}</span><div class="pillar-meta"><span>${p.naYin}</span><span>${p.phase}</span><span class="hidden-label">藏干</span><span>${p.hidden.map(h=>h.stem).join(' ')}</span></div></div>`).join('')+
    '</div><div class="elements"><span>表層五行</span>'+Object.entries(c.counts).map(([k,v])=>`<span class="el-${k}">${k} ${v}</span>`).join('')+'</div>'+
    `<details class="chart-extra"><summary>十神與大運</summary>
    <table aria-label="藏干十神"><thead><tr><th scope="col">四柱</th><th scope="col">藏干十神</th></tr></thead>
    <tbody>${c.pillars.map(p => `<tr><th scope="row">${p.name}</th><td>${p.hidden.map(h => h.stem+'・'+h.god).join('、')}</td></tr>`).join('')}</tbody></table>
    <p class="subtext">大運${c.forward?'順':'逆'}排 · 出生後 ${c.start} 起運</p>
    <table aria-label="大運"><thead><tr><th scope="col">大運</th><th scope="col">估算起始日</th></tr></thead>
    <tbody>${c.luck.map(l => `<tr><th scope="row">${l.pair}</th><td>${l.from}</td></tr>`).join('')}</tbody></table></details>`;
}
const palaceOrder = '巳午未申辰　　酉卯　　戌寅丑子亥';
function ziweiView(c) {
  return header('ziwei',c.lunar+'・'+c.time,c.bureau) +
    `<div class="zi-stats">${chip('命宮 '+c.life)}${chip('身宮 '+c.body)}${chip('命主 '+c.soulLord)}${chip('身主 '+c.bodyLord)}</div>
    <div class="zi-grid"><div class="zi-middle"><div class="medal" aria-hidden="true">✧</div><strong>十二宮本命盤</strong><span>點選宮位查看星曜與大限</span></div>
    ${c.palaces.map((p,i) => {
      const index = palaceOrder.indexOf(p.branch);
      return `<button class="zi-cell" type="button" data-palace="${i}" aria-pressed="false" style="grid-area:${Math.floor(index/4)+1}/${index%4+1}">
        <span class="palace-top"><strong>${p.name}${p.body?'・身':''}</strong><small>${p.stem}${p.branch}</small></span>
        <span class="star-list">${p.major.length ? p.major.map(s => s.name+(s.mutagen?' <b>化'+s.mutagen+'</b>':'')).join('<br>') : '無主星'}</span>
        <small>${p.range.join('–')} 虛歲</small>
      </button>`;
    }).join('')}</div>
    <div id="zi-details" class="zi-details" aria-live="polite"></div>
    <p class="subtext">生年四化　${c.mutations.map(p => p.name+'化'+p.mutagen+'（'+p.palace+'）').join('、')}</p>`;
}
function showPalace(i) {
  const p = result.ziwei.palaces[i];
  chartArea.querySelectorAll('[data-palace]').forEach(b => b.setAttribute('aria-pressed',Number(b.dataset.palace) === i));
  byId('zi-details').innerHTML = `<strong>${p.name} · ${p.stem}${p.branch}${p.original?'・來因宮':''}</strong>
    <p>主星　${stars(p.major)}</p><p>輔星　${stars(p.minor)}</p><p>雜曜　${stars(p.other)}</p>
    <p>大限　${p.range.join('–')} 虛歲 · ${p.luckStem}${p.luckBranch}</p><p>神煞　${p.cycles.join('、')}</p>`;
}
function hdView(c) {
  return header('hd','九大能量中心、通道與閘門',c.type) +
    `<div class="hd-stats">${chip(c.authority)}${chip('人生角色 '+c.profile)}${chip(c.definition)}</div>
    <div class="hd-graph"><canvas id="bodygraph" width="648" height="1204" role="img" aria-label="九大能量中心及通道。命盤數據列於下方。"></canvas>
    <div class="hd-info">
      <strong>策略</strong><p>${c.strategy}</p><strong>非自己主題</strong><p>${c.theme}</p>
      <strong>有定義中心</strong><p>${centerNames(c.defined)}</p>
      <strong>有定義通道</strong><p>${c.activeChannels.map(p => p.first+'–'+p.second).join('、') || '無'}</p>
      <strong>輪迴交叉閘門</strong><p>${c.cross}</p>
      <strong>圖例</strong><p><span class="dot person"></span>人格　<span class="dot design"></span>設計<br><span class="dot active"></span>完整通道</p>
    </div></div>
    <details class="chart-extra"><summary>行星與閘門・爻線</summary>
    <p class="subtext">設計時刻　${c.designMoment.replace('T',' ').slice(0,16)} UTC</p>
    <table aria-label="人類圖行星啟動"><thead><tr><th scope="col">行星／交點</th><th scope="col">人格</th><th scope="col">設計</th></tr></thead>
    <tbody>${c.personality.map((p,i) => `<tr><th scope="row">${p.name}</th><td>${p.gate}.${p.line}</td><td>${c.design[i].gate}.${c.design[i].line}</td></tr>`).join('')}</tbody></table></details>`;
}
function numberView(c) {
  return header('number','生日數字盤與個人流年') +
    `<div class="number-main"><div class="number-hero"><span>生命靈數</span><strong>${c.life}</strong><span>${c.keyword}</span>
    <small>${c.digits.join(' + ')} = ${c.steps.join(' → ')}</small></div>
    <div class="number-grid" aria-label="出生數字出現次數">${c.counts.map((n,i) => `<div class="number-cell ${n?'active':''}"><b>${i+1}</b>${n} 次</div>`).join('')}</div></div>
    <div class="number-stats">${chip('生日數 '+c.birthday)}${chip('態度數 '+c.attitude)}${chip(c.year+' 個人流年數 '+c.personal)}</div>
    <details class="chart-extra" id="number-extra"><summary>查看流年算法／切換年份</summary>
    <p class="subtext">將年份和出生月日的各位數字加總，縮減為個位數。${c.personalSteps.join(' → ')}</p>
    <label class="field number-year">分析年份<input type="number" id="number-year" min="1901" max="2099" value="${c.year}"></label></details>`;
}

/* ---------- 新增系統 ---------- */
const deg = p => `${p.sign} ${p.degree}`;
function westernView(c) {
  return header('western',`太陽${c.sun}・月亮${c.moon}・上升${c.rising ?? '（需出生城市）'}`,c.houseSystem ? c.houseSystem.split('（')[0] : '未選城市') +
    `<div class="zi-stats">${chip('太陽 '+c.sun)}${chip('月亮 '+c.moon)}${c.asc ? chip('上升 '+deg(c.asc))+chip('天頂 '+deg(c.mc)) : ''}</div>
    ${c.hasPlace ? '' : '<p class="notice soft">未選擇出生城市：行星星座照常計算，上升、天頂與宮位會略過。</p>'}
    <div class="astro-layout">${wheelSVG(c)}
    <div class="table-scroll"><table aria-label="行星位置"><thead><tr><th scope="col">行星</th><th scope="col">星座度數</th>${c.hasPlace ? '<th scope="col">宮</th>' : ''}</tr></thead>
    <tbody>${c.planets.map(p => `<tr><th scope="row">${p.name}${p.retro ? ' <span class="retro">逆</span>' : ''}</th><td>${deg(p)}</td>${c.hasPlace ? '<td>'+p.house+'</td>' : ''}</tr>`).join('')}</tbody></table></div></div>
    <div class="elements"><span>元素</span>${Object.entries(c.balance.element).map(([k,v]) => `<span>${k} ${v}</span>`).join('')}<span class="gap"></span>${Object.entries(c.balance.mode).map(([k,v]) => `<span>${k} ${v}</span>`).join('')}</div>
    <details class="chart-extra"><summary>相位${c.cusps ? '與宮頭' : ''}</summary>
    <p class="subtext">${c.aspects.map(a => `${a.a}${a.type}${a.b}（${a.orb.toFixed(1)}°）`).join('、') || '無主要相位'}</p>
    ${c.cusps ? `<table aria-label="宮頭"><tbody>${c.cusps.map((x,i) => `<tr><th scope="row">第 ${i+1} 宮</th><td>${['牡羊','金牛','雙子','巨蟹','獅子','處女','天秤','天蠍','射手','摩羯','水瓶','雙魚'][Math.floor(x/30)]} ${Math.floor(x%30)}°${String(Math.round(x%1*60)%60).padStart(2,'0')}′</td></tr>`).join('')}</tbody></table>` : ''}</details>`;
}
const southIndian = ['雙魚','白羊','金牛','雙子','水瓶','','','巨蟹','摩羯','','','獅子','射手','天蠍','天秤','處女'];
function vedicView(c) {
  const today = new Date().toISOString().slice(0,10);
  const lagnaRashi = c.lagna ? c.lagna.rashi : null;
  return header('vedic',`恆星黃道・Lahiri 歲差 ${c.ayanamsa.toFixed(2)}°`,c.lagna ? '上升 '+c.lagna.rashi : '以月亮為命宮') +
    `<div class="zi-stats">${c.lagna ? chip('上升 '+c.lagna.rashi+' '+c.lagna.degree) : ''}${chip('月亮星座 '+c.moonSign)}${chip('月宿 '+c.moonNakshatra.name+' '+c.moonNakshatra.pada+' 足')}</div>
    <div class="zi-grid vedic-grid"><div class="zi-middle"><div class="medal" aria-hidden="true">✶</div><strong>南印度式命盤</strong><span>${lagnaRashi ? '「上」為上升' : '未選出生城市'}</span></div>
    ${southIndian.map((name,i) => name ? `<div class="zi-cell${name === (lagnaRashi ?? c.moonSign) ? ' lagna' : ''}" style="grid-area:${Math.floor(i/4)+1}/${i%4+1}">
      <span class="palace-top"><strong>${name}</strong>${name === lagnaRashi ? '<small>上</small>' : ''}</span>
      <span class="star-list">${c.grahas.filter(g => g.rashi === name).map(g => g.name+(g.retro?'<b>R</b>':'')).join('<br>') || ''}</span></div>` : '').join('')}</div>
    <details class="chart-extra"><summary>行星星宿與 Vimshottari 大運</summary>
    <div class="table-scroll"><table aria-label="吠陀行星"><thead><tr><th scope="col">行星</th><th scope="col">星座</th><th scope="col">星宿</th><th scope="col">宮</th></tr></thead>
    <tbody>${c.grahas.map(g => `<tr><th scope="row">${g.name}</th><td>${g.rashi} ${g.degree}</td><td>${g.nakshatra.name} ${g.nakshatra.pada}</td><td>${g.house}</td></tr>`).join('')}</tbody></table></div>
    <table aria-label="Vimshottari 大運"><thead><tr><th scope="col">大運</th><th scope="col">期間</th></tr></thead>
    <tbody>${c.dashas.map(d => `<tr class="${d.from <= today && today < d.to ? 'current' : ''}"><th scope="row">${d.lord}（${d.years} 年）</th><td>${d.from} – ${d.to}</td></tr>`).join('')}</tbody></table></details>`;
}
function geneView(c) {
  return header('gene','由人類圖行星閘門推出的三大序列',c[0].key+'.'+c[0].line) +
    Object.entries(geneSequences).map(([key,label]) => `<h4 class="seq-title">${label}</h4><div class="gene-grid">${
      c.filter(s => s.sequence === key).map(s => `<div class="gene-cell"><span>${s.sphere.split(' ')[0]}</span><strong>${s.key}<small>.${s.line}</small></strong><small>${s.sphere.split(' ').slice(1).join(' ')}・${s.source}</small></div>`).join('')
    }</div>`).join('') + '<p class="subtext">數字為基因天命 Key 編號與爻線，可貼到 AI 文本讓它解讀陰影、天賦與至高天賦。</p>';
}
const starClass = n => ['','water','earth','wood','wood','earth','metal','metal','earth','fire'][n];
function ninestarView(c) {
  return header('ninestar',`${c.solarYear} 年（立春為界）・${c.monthBranch}月`,c.mainName) +
    `<div class="number-main"><div class="number-hero"><span>本命星</span><strong class="star-${starClass(c.main)}">${'一二三四五六七八九'[c.main-1]}</strong><span>${c.mainName}</span><small>五行屬${c.element}</small></div>
    <div class="nine-grid" aria-label="本命盤，南方在上">${c.chart.map(p => `<div class="nine-cell${p.palace === 5 ? ' center' : ''}"><small>${p.direction}</small><b class="star-${starClass(p.star)}">${'一二三四五六七八九'[p.star-1]}</b><small>${p.trigram}</small></div>`).join('')}</div></div>
    <div class="number-stats">${chip('月命星 '+c.monthName)}${chip('本命五行 '+c.element)}${chip('月命五行 '+c.monthElement)}</div>
    <p class="subtext">本命盤以本命星入中宮飛佈，南方在上。</p>`;
}
const lineNames = ['初','二','三','四','五','上'];
function hexagramView(h,label,moving) {
  return `<figure class="hexagram"><figcaption>${label}</figcaption><div class="hex-lines">${[...h.lines].map((yang,i) => ({yang,i})).reverse()
    .map(({yang,i}) => `<span class="${yang ? 'yang' : 'yin'}${moving === i+1 ? ' moving' : ''}"></span>`).join('')}</div>
    <strong>${h.name}</strong><small>第 ${h.number} 卦・${trigrams[h.upper].name}上${trigrams[h.lower].name}下</small></figure>`;
}
function meihuaView(c) {
  return header('meihua',`農曆${c.lunar} ${c.time}時起卦`,c.original.name) +
    `<div class="hex-row">${hexagramView(c.original,'本卦',c.moving)}${hexagramView(c.mutual,'互卦')}${hexagramView(c.changed,'變卦')}</div>
    <div class="number-stats">${chip(lineNames[c.moving-1]+'爻動')}${chip('體 '+c.body.name+c.body.element)}${chip('用 '+c.use.name+c.use.element)}${chip(c.relation)}</div>
    <p class="subtext">年支數＋月＋日＝${c.base}，除八取上卦；再加時支數＝${c.total}，除八取下卦、除六取動爻。</p>`;
}
const sealColor = name => ({紅:'red',白:'white',藍:'blue',黃:'yellow'})[name[0]];
const kinCell = (label,k,cls) => `<div class="kin-cell ${cls} seal-${sealColor(k.name)}"><small>${label}</small><b>Kin ${k.kin}</b><span>${k.name.replace('（','<br>（')}</span></div>`;
function mayaView(c) {
  const self = {kin:c.kin,name:c.name};
  return header('maya','Dreamspell 13 月亮曆・生日卡',`Kin ${c.kin}`) +
    `<div class="kin-cross">${kinCell('指引',c.oracle.guide,'guide')}${kinCell('挑戰',c.oracle.antipode,'antipode')}${kinCell('主印記',self,'destiny')}${kinCell('支持',c.oracle.analog,'analog')}${kinCell('隱藏力量',c.oracle.occult,'occult')}</div>
    <div class="number-stats">${chip('圖騰 '+c.seal)}${chip('調性 '+c.toneNumber+' '+c.tone)}${chip('波符 '+c.wavespell.seal)}</div>`;
}
const views = {bazi:baziView,ziwei:ziweiView,western:westernView,vedic:vedicView,hd:hdView,gene:geneView,number:numberView,ninestar:ninestarView,meihua:meihuaView,maya:mayaView};
function render() {
  const {input,birth} = result;
  byId('result-meta').textContent = [isDemo ? '範例命盤' : input.name, input.date+' '+input.time, 'UTC'+birth.zoned.offset,
    birth.place ? birth.place.name : '',
    birth.trueSolar ? '真太陽時 '+birth.chart.toString().slice(11,16)
      : birth.dst ? '夏令時間，八字／紫微以標準時間 '+birth.standard.toString().slice(11,16)+' 排盤' : ''].filter(Boolean).join(' · ');
  chartArea.innerHTML = views[active](result[active]);
  if (active === 'ziwei') showPalace(result.ziwei.palaces.findIndex(p => p.name === '命宮'));
  if (active === 'hd') drawBodygraph(byId('bodygraph'),result.hd);
  copySingle.textContent = '複製'+chartNames[active]+'文本';
  updatePrompt();
}
function updatePrompt() {
  if (result && !dirty) promptField.value = exportPrompt(result,scope.value === 'all' ? 'all' : active,focus.value);
}
function notify(message) {
  clearTimeout(toastTimer);
  byId('toast').textContent = message;
  toastTimer = setTimeout(() => { byId('toast').textContent = ''; },3300);
}
async function copyText(selection) {
  if (!ensureResult()) return;
  const content = exportPrompt(result,selection,focus.value);
  const label = selection === 'all' ? '全部' : chartNames[selection];
  copyHelp.hidden = true;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(content);
      notify('已複製'+label+'文本');
      return;
    }
  } catch {
    // In-app browsers may deny clipboard writes. Keep the selected text available.
  }
  scope.value = selection === 'all' ? 'all' : 'single';
  selectPrompt();
  if (tryLegacyCopy()) notify('已複製'+label+'文本');
  else copyHelp.hidden = false;
}
function ensureResult() {
  if (result && !dirty) return true;
  if (form.reportValidity() && generate()) return true;
  notify('請確認出生資料後再匯出文本。');
  if (!formError.hidden) formError.scrollIntoView({block:'nearest'});
  return false;
}
function selectPrompt() {
  preview.open = true;
  updatePrompt();
  promptField.focus();
  promptField.select();
  promptField.setSelectionRange(0,promptField.value.length);
}
function tryLegacyCopy() {
  try { return document.execCommand?.('copy') === true; }
  catch { return false; }
}
function downloadPrompt() {
  if (!ensureResult()) return;
  updatePrompt();
  const url = URL.createObjectURL(new Blob([promptField.value],{type:'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = '命盤研習所-'+(scope.value === 'all' ? '全部命盤' : chartNames[active])+'.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url),60000);
}

form.addEventListener('submit',e => {
  e.preventDefault();
  if (generate() && matchMedia('(max-width:720px)').matches) {
    byId('results-title').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
});
form.addEventListener('input',e => {
  if (e.target === placeField) {
    syncPlace();
    const place = placeById[placeField.value];
    if (place) zoneField.value = place.zone;
  }
  if ([dateField,timeField,zoneField,placeField].includes(e.target)) {
    laterField.value = '0';
    checkAmbiguous();
  }
  formError.hidden = true;
  setDirty();
});
form.addEventListener('change',e => {
  if (e.target === dateField || e.target === timeField) setDirty();
});
window.addEventListener('pageshow',syncBirthPickerValues);
function selectTab(tab) {
  active = tab.dataset.key;
  for (const item of tabs) {
    item.setAttribute('aria-selected',item === tab);
    item.tabIndex = item === tab ? 0 : -1;
  }
  chartArea.setAttribute('aria-labelledby',tab.id);
  tab.scrollIntoView({block:'nearest',inline:'nearest'});
  render();
}
tabs.forEach((tab,i) => {
  tab.addEventListener('click',() => selectTab(tab));
  tab.addEventListener('keydown',e => {
    const count = tabs.length;
    const index = {ArrowRight:(i+1)%count,ArrowLeft:(i+count-1)%count,Home:0,End:count-1}[e.key];
    if (index == null) return;
    e.preventDefault();
    selectTab(tabs[index]);
    tabs[index].focus();
  });
});
chartArea.addEventListener('click',e => {
  const button = e.target.closest('[data-palace]');
  if (button) showPalace(Number(button.dataset.palace));
});
chartArea.addEventListener('change',e => {
  if (e.target.id !== 'number-year') return;
  if (!e.target.value || !e.target.checkValidity()) {
    e.target.reportValidity();
    e.target.value = year;
    return;
  }
  year = Number(e.target.value);
  result.number = numerology(result.input.date,year);
  render();
  byId('number-extra').open = true;
  byId('number-year').focus();
});
const sources = {
  bazi:['lunar-javascript','https://github.com/6tail/lunar-javascript'],
  ziwei:['iztro','https://github.com/SylarLong/iztro'],
  hd:['Astronomy Engine','https://github.com/cosinekitty/astronomy'],
  western:['Astronomy Engine','https://github.com/cosinekitty/astronomy'],
  vedic:['Astronomy Engine','https://github.com/cosinekitty/astronomy'],
};
byId('method-list').innerHTML = Object.entries(methods).map(([key,value]) => {
  const source = sources[key];
  return `<p><strong>${chartNames[key]}</strong>　${value}${source ? ' <a href="'+source[1]+'" target="_blank" rel="noopener noreferrer">'+source[0]+'</a>' : ''}</p>`;
}).join('');
document.querySelector('.top-link').addEventListener('click',() => { byId('methods').open = true; });
byId('example').addEventListener('click',fillSample);
focus.addEventListener('input',updatePrompt);
scope.addEventListener('change',updatePrompt);
byId('select-prompt').addEventListener('click',() => {
  if (ensureResult()) selectPrompt();
});
byId('download-prompt').addEventListener('click',downloadPrompt);
copySingle.addEventListener('click',() => copyText(active));
for (const b of [copyAll,topExport]) b.addEventListener('click',() => copyText('all'));
fillSample();

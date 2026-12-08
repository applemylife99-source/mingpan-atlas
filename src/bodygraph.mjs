import { centers } from './charts.mjs';

const layouts = {
  head:{shape:[[162,11],[131,64],[193,64]],label:[162,40],fill:'#a98be5',gates:[[146,66],[162,66],[178,66]]},
  ajna:{shape:[[127,105],[198,105],[162,161]],label:[162,131],fill:'#a98be5',gates:[[146,104],[162,104],[178,104],[146,144],[162,161],[178,144]]},
  throat:{shape:[[127,199],[198,199],[198,251],[127,251]],label:[162,225],fill:'#b797e5',gates:[[146,198],[162,198],[178,198],[199,212],[199,226],[199,240],[177,252],[161,252],[145,252],[126,236],[126,217]]},
  identity:{shape:[[162,282],[205,324],[162,367],[119,324]],label:[162,325],fill:'#d4b3eb',gates:[[162,283],[182,303],[204,324],[182,347],[162,365],[141,348],[120,324],[142,303]]},
  ego:{shape:[[219,346],[272,325],[262,385]],label:[245,361],labelSize:8.5,fill:'#f3b2c2',gates:[[247,335],[267,355],[258,380],[224,349]]},
  spleen:{shape:[[21,424],[91,453],[21,487]],label:[44,455],fill:'#84c9b7',gates:[[26,426],[44,434],[62,442],[81,450],[68,463],[47,473],[27,483]]},
  solar:{shape:[[303,424],[235,453],[303,487]],label:[281,455],fill:'#eea7bc',gates:[[243,451],[259,443],[276,436],[297,427],[295,484],[276,474],[255,465]]},
  sacral:{shape:[[126,407],[199,407],[199,469],[126,469]],label:[162,438],fill:'#f0a8bf',gates:[[126,417],[145,407],[162,407],[179,407],[199,441],[180,469],[162,469],[144,469],[126,452]]},
  root:{shape:[[124,526],[201,526],[201,586],[124,586]],label:[162,557],fill:'#bc9ae4',gates:[[144,526],[162,526],[180,526],[124,539],[124,557],[124,575],[201,539],[201,557],[201,575]]},
};
const designColor = '#f6a0b7', personalityColor = '#b99af9';
const gateLocations = Object.fromEntries(Object.entries(centers).flatMap(([key,{gates}]) =>
  gates.map((gate,i) => [gate,layouts[key].gates[i]]),
));

export function drawBodygraph(canvas, chart) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const scale = canvas.width / 324;
  ctx.scale(scale,scale);
  const design = new Set(chart.design.map(p => p.gate));
  const personality = new Set(chart.personality.map(p => p.gate));
  function colors(gate) {
    return [personality.has(gate) && personalityColor, design.has(gate) && designColor].filter(Boolean);
  }
  function line(from,to,color,width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
  }
  for (const channel of chart.channels) {
    line(gateLocations[channel.first],gateLocations[channel.second],'#4d415f',2);
  }
  for (const {first,second,active} of chart.channels) {
    const a = gateLocations[first], b = gateLocations[second];
    const middle = [(a[0]+b[0])/2,(a[1]+b[1])/2];
    if (active) line(a,b,'#92d7c4',6);
    for (const [gate,point] of [[first,a],[second,b]]) {
      const fills = colors(gate);
      if (fills.length) line(point,middle,fills[0],3.3);
      if (fills.length > 1) line(point,middle,fills[1],1.2);
    }
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [key,layout] of Object.entries(layouts)) {
    const on = chart.defined.includes(key);
    ctx.beginPath();
    ctx.moveTo(...layout.shape[0]);
    for (const p of layout.shape.slice(1)) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fillStyle = on ? layout.fill : '#242036';
    ctx.strokeStyle = on ? '#ddc9ef' : '#66567e';
    ctx.lineWidth = 1;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = on ? '#21182d' : '#e7dbf4';
    ctx.font = `bold ${layout.labelSize ?? 11}px system-ui,sans-serif`;
    ctx.fillText(centers[key].name,...layout.label);
  }
  for (const [gate,point] of Object.entries(gateLocations)) {
    const fills = colors(Number(gate));
    ctx.beginPath();
    ctx.arc(...point,7.2,0,Math.PI * 2);
    ctx.fillStyle = fills[0] ?? '#20182f';
    ctx.fill();
    ctx.strokeStyle = fills[1] ?? '#625274';
    ctx.lineWidth = fills[1] ? 1.7 : .65;
    ctx.stroke();
    ctx.fillStyle = fills.length ? '#1a1029' : '#d3c5e5';
    ctx.font = 'bold 8.2px system-ui,sans-serif';
    ctx.fillText(gate,point[0],point[1]+.3);
  }
}

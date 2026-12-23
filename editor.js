/* ---------- Gleisplan-Editor ---------- */
'use strict';
const COLS=[0,190,330,470,610,750,1000], LANES=5, LASTCOL=COLS.length-1;
const ED_KEY='weichenwerk.editor';
const SPEEDS=[58,68,78], COUNTS=[6,10,14,18,24];
/* Punktnummer = Spalte*5 + Spur */
const colOf=p=>Math.floor(p/LANES), laneOf=p=>p%LANES, pt=(c,l)=>c*LANES+l;

const example=()=>({edges:[[pt(0,1),pt(1,1)],[pt(1,1),pt(2,1)],[pt(2,1),pt(3,0)],[pt(3,0),pt(4,0)],[pt(4,0),pt(5,0)],[pt(5,0),pt(6,0)],
    [pt(2,1),pt(3,2)],[pt(3,2),pt(4,2)],[pt(4,2),pt(5,2)],[pt(5,2),pt(6,2)]],
  signals:[pt(1,1)], colors:[0,1,2,3,4], road:null, count:2, speed:1, express:false, freight:false, events:false});

const outOf=(ed,p)=>ed.edges.filter(e=>e[0]===p), into=(ed,p)=>ed.edges.filter(e=>e[1]===p);
const pointsOf=ed=>[...new Set(ed.edges.flat())];
const canSignal=(ed,p)=>outOf(ed,p).length===1 && into(ed,p).length>0;

/* liefert die Punkte, an denen der Plan noch nicht stimmt */
function problems(ed){
  if (!ed.edges.length) return {text:'Tippe zwei Punkte an, um ein Gleis von links nach rechts zu legen.', points:[]};
  const bad=[]; let text='';
  for (const p of pointsOf(ed)){
    const c=colOf(p);
    if (c>0 && !into(ed,p).length){ bad.push(p); text='Markierte Gleise beginnen mitten im Plan. Einfahrten liegen ganz links.'; }
    if (c<LASTCOL && !outOf(ed,p).length){ bad.push(p); text='Markierte Gleise enden mitten im Plan. Bahnsteige liegen ganz rechts.'; }
    if (outOf(ed,p).length>3){ bad.push(p); text='Eine Weiche hat höchstens drei Abzweige.'; }
  }
  return {text, points:bad};
}

function mapDef(ed){
  const nodes={}, ends={};
  for (const p of pointsOf(ed)){
    nodes['n'+p]=[COLS[colOf(p)], laneOf(p)];
    if (colOf(p)===LASTCOL) ends['n'+p]=ed.colors[laneOf(p)];
  }
  /* Abzweige von oben nach unten, damit die Weiche immer gleich schaltet */
  const edges=[...ed.edges].sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(([a,b])=>`n${a}-n${b}`).join(' ');
  return {nodes, edges, ends, signals:ed.signals.filter(p=>canSignal(ed,p)).map(p=>'n'+p),
    cross: ed.road===null ? null : (COLS[ed.road]+COLS[ed.road+1])/2};
}
function playDef(ed){
  const d=mapDef(ed);
  return {...d, name:'Eigener Plan', trains:COUNTS[ed.count], speed:SPEEDS[ed.speed], every:[7.5,6,4.8][ed.speed], patience:5.5,
    express:ed.express?.22:0, freight:ed.freight?.22:0,
    events:ed.events ? [['switch',20,9],['snow',42,18],['switch',75,10],['snow',105,18]] : [],
    hint:'Dein eigener Plan. Über „Level“ kommst du zurück ins Menü und in den Editor.'};
}

/* Code: WW1.<Gleise>.<Signale>.<Farben>.<Übergang>.<Einstellungen>.<Prüfzeichen> */
const b36=n=>n.toString(36);
const checksum=s=>b36([...s].reduce((a,c,i)=>(a+c.charCodeAt(0)*(i+1))%1296,0)).padStart(2,'0');
function encodePlan(ed){
  const flags=(ed.express?1:0)|(ed.freight?2:0)|(ed.events?4:0);
  const body=['WW1', ed.edges.map(([a,b])=>b36(a)+b36(b)).join(''), ed.signals.map(b36).join(''), ed.colors.join(''),
    ed.road===null?'-':String(ed.road), `${ed.count}${ed.speed}${flags}`].join('.');
  return body+'.'+checksum(body);
}
/* gibt null zurück, wenn der Code nicht gültig ist */
function decodePlan(code){
  const m=/^(WW1\.((?:[0-9a-y]{2}){1,120})\.([0-9a-y]{0,35})\.([0-4]{5})\.([-0-4])\.([0-4])([0-2])([0-7]))\.([0-9a-z]{2})$/.exec(String(code).replace(/\s+/g,''));
  if (!m || checksum(m[1])!==m[9]) return null;
  const num=c=>parseInt(c,36);
  const edges=m[2].match(/../g).map(s=>[num(s[0]),num(s[1])]);
  if (edges.some(([a,b])=>a>=35 || b>=35 || colOf(b)!==colOf(a)+1)) return null;
  if (new Set(edges.map(String)).size!==edges.length) return null;
  const flags=+m[8];
  const ed={edges, signals:[...m[3]].map(num), colors:[...m[4]].map(Number), road:m[5]==='-'?null:+m[5],
    count:+m[6], speed:+m[7], express:!!(flags&1), freight:!!(flags&2), events:!!(flags&4)};
  return problems(ed).text ? null : ed;
}

let ED=example(), tool='track', from=null, clearArmed=false;
try{
  /* Entwürfe dürfen unfertig sein, deshalb hier keine Planprüfung */
  const d=JSON.parse(localStorage.getItem(ED_KEY));
  if (d && Array.isArray(d.edges) && Array.isArray(d.signals) && Array.isArray(d.colors)) ED=d;
}catch(e){}

function refresh(){
  ED.signals=ED.signals.filter(p=>canSignal(ED,p));
  try{ localStorage.setItem(ED_KEY,JSON.stringify(ED)); }catch(e){}
  const def=mapDef(ED), map=buildMap(def);
  if (!map.nodes.length){ map.minY=0; map.maxY=0; }
  map.minY=0; map.maxY=(LANES-1)*LANE;
  G={mode:'edit', def, map, trains:[], pops:[], events:[], plan:[], waiting:[], snow:0, time:0, score:0, onTime:0, arrived:0, over:null,
    road:def.cross===null?null:{x:def.cross, closed:false, down:0, cars:[]}};
  const p=problems(ED);
  $('hint').textContent=p.text || ({track:'Tippe Start und Ziel an. Gleise führen immer nach rechts.', signal:'Tippe auf einen Punkt im Gleis, um ein Signal zu setzen.',
    color:'Tippe auf einen Bahnsteig, um seine Farbe zu wechseln.', road:'Tippe zwischen zwei Spalten, um dort eine Straße zu bauen.', erase:'Tippe auf ein Gleisstück, um es zu löschen.'})[tool];
  $('edTest').disabled=!!p.text;
}

function syncSettings(){
  $('edTrains').selectedIndex=ED.count; $('edSpeed').selectedIndex=ED.speed;
  $('edExpress').checked=ED.express; $('edFreight').checked=ED.freight; $('edEvents').checked=ED.events;
}
function openEditor(){
  from=null; shown=true; setPause(false);
  $('menu').hidden=true; $('result').hidden=true; $('edbar').hidden=false;
  $('lvName').textContent='Gleisplan-Editor';
  document.querySelectorAll('header .stat,#bPause,#bFast,#bRestart').forEach(e=>e.style.display='none');
  syncSettings(); refresh();
}
function leaveEditor(){
  $('edbar').hidden=true;
  document.querySelectorAll('header .stat,#bPause,#bFast,#bRestart').forEach(e=>e.style.display='');
}

const gridSpot=p=>toScreen(COLS[colOf(p)], laneOf(p)*LANE);
function toWorld(px,py){
  return view.vert ? [(py-view.oy)/view.k, (view.ox-px)/view.k] : [(px-view.ox)/view.k, (py-view.oy)/view.k];
}
function addPath(a,b){
  /* Spurwechsel im ersten Abschnitt, danach geradeaus */
  let prev=a;
  for (let c=colOf(a)+1;c<=colOf(b);c++){
    const next=pt(c,laneOf(b));
    if (!ED.edges.some(e=>e[0]===prev && e[1]===next)){
      if (outOf(ED,prev).length>=3){ G.pops.push({x:COLS[colOf(prev)],y:laneOf(prev)*LANE,text:'Höchstens 3 Abzweige',good:false,t:0}); return false; }
      ED.edges.push([prev,next]);
    }
    prev=next;
  }
  return true;
}
function editorTap(px,py){
  if (tool==='road'){
    const x=toWorld(px,py)[0], gap=COLS.findIndex((c,i)=>i<LASTCOL-1 && x>=c && x<COLS[i+1]);
    if (gap>=0) ED.road = ED.road===gap ? null : gap;
    refresh(); return;
  }
  if (tool==='erase'){
    let best=null, bd=24;
    for (const e of ED.edges){
      const g=G.map.edges.find(x=>x.from.id==='n'+e[0] && x.to.id==='n'+e[1]);
      for (let d=g.len*.15; d<=g.len*.85; d+=8){
        const s=toScreen(...onEdge(g,d)), dist=Math.hypot(px-s[0],py-s[1]);
        if (dist<bd){ bd=dist; best=e; }
      }
    }
    if (best) ED.edges.splice(ED.edges.indexOf(best),1);
    refresh(); return;
  }
  let p=null, bd=30;
  for (let i=0;i<COLS.length*LANES;i++){ const [x,y]=gridSpot(i), d=Math.hypot(px-x,py-y); if (d<bd){ bd=d; p=i; } }
  if (p===null){ from=null; return; }
  if (tool==='signal'){
    if (ED.signals.includes(p)) ED.signals.splice(ED.signals.indexOf(p),1);
    else if (canSignal(ED,p)) ED.signals.push(p);
  } else if (tool==='color'){
    if (colOf(p)===LASTCOL) ED.colors[laneOf(p)]=(ED.colors[laneOf(p)]+1)%COLORS.length;
  } else if (from===null || colOf(p)<colOf(from)) from = colOf(p)<LASTCOL ? p : null;
  else if (colOf(p)===colOf(from)) from = p===from ? null : p;
  else if (addPath(from,p)) from = colOf(p)<LASTCOL ? p : null;
  refresh();
}

function drawEditorOverlay(){
  ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
  const used=new Set(pointsOf(ED)), bad=problems(ED).points;
  for (let i=0;i<COLS.length*LANES;i++){
    const [x,y]=gridSpot(i);
    ctx.beginPath(); ctx.arc(x,y,i===from?10:used.has(i)?3:4,0,7);
    ctx.fillStyle=i===from?theme.accent:theme.muted; ctx.globalAlpha=used.has(i)||i===from?1:.45; ctx.fill(); ctx.globalAlpha=1;
    if (bad.includes(i)){ ctx.beginPath(); ctx.arc(x,y,13,0,7); ctx.strokeStyle='#ff3b3b'; ctx.lineWidth=3; ctx.stroke(); }
  }
  for (const p of G.pops){
    const [x,y]=toScreen(p.x,p.y);
    ctx.fillStyle='#ff3b3b'; ctx.font='700 18px "Barlow Condensed", sans-serif'; ctx.fillText(p.text,x,y-20-p.t*14);
    p.t+=.016;
  }
  G.pops=G.pops.filter(p=>p.t<1.6);
}

document.querySelectorAll('#edTools button').forEach(b=>b.onclick=()=>{
  tool=b.dataset.tool; from=null;
  document.querySelectorAll('#edTools button').forEach(o=>o.setAttribute('aria-pressed',o===b));
  refresh();
});
$('edTrains').onchange=e=>{ ED.count=e.target.selectedIndex; refresh(); };
$('edSpeed').onchange=e=>{ ED.speed=e.target.selectedIndex; refresh(); };
for (const [id,key] of [['edExpress','express'],['edFreight','freight'],['edEvents','events']])
  $(id).onchange=e=>{ ED[key]=e.target.checked; refresh(); };
$('edTest').onclick=()=>{ if (!problems(ED).text) startCustom(playDef(ED)); };
$('edClear').onclick=e=>{
  const b=e.currentTarget;
  if (!clearArmed){ clearArmed=true; b.textContent='Wirklich leeren?'; setTimeout(()=>{ clearArmed=false; b.textContent='Leeren'; },3000); return; }
  clearArmed=false; b.textContent='Leeren'; ED.edges=[]; ED.signals=[]; ED.road=null; from=null; refresh();
};
$('edShare').onclick=()=>{
  const p=problems(ED);
  $('code').value=p.text?'':encodePlan(ED);
  $('codeMsg').textContent=p.text?'Dein Plan ist noch nicht fertig. Laden kannst du trotzdem.':'';
  $('share').hidden=false;
};
$('codeCopy').onclick=()=>{
  const manual=()=>{ $('code').select(); $('codeMsg').textContent='Bitte markierten Code von Hand kopieren.'; };
  if (!$('code').value) return;
  try{ navigator.clipboard.writeText($('code').value).then(()=>$('codeMsg').textContent='Kopiert.',manual); }catch(e){ manual(); }
};
$('codeLoad').onclick=()=>{
  const d=decodePlan($('code').value);
  if (!d){ $('codeMsg').textContent='Dieser Code ist ungültig oder unvollständig. Füge ihn komplett ein, er beginnt mit WW1.'; return; }
  ED=d; from=null; $('share').hidden=true; syncSettings(); refresh();
};
$('codeClose').onclick=()=>{ $('share').hidden=true; };

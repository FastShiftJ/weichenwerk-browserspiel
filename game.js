'use strict';
const COLORS = [
  {name:'Rot', c:'#E5484D'}, {name:'Blau', c:'#3B82F6'}, {name:'Grün', c:'#1F9D68'},
  {name:'Violett', c:'#9361E8'}, {name:'Gelb', c:'#E2B007'}
];
const CAR = 26, GAP = 29, LANE = 100, ROAD = 22;
/* r = Regionalzug, x = Schnellzug, g = Güterzug */
const TYPES = {
  r:{speed:1,    cars:3, acc:150, pts:100, bonus:50, patience:1},
  x:{speed:1.45, cars:3, acc:150, pts:150, bonus:75, patience:.7},
  g:{speed:.7,   cars:5, acc:25,  pts:150, bonus:50, patience:1.5}
};
const SNOW_SPEED = .8, SNOW_ACC = .45;

/* Gleispläne: Knoten [x, Spur], Kanten in Fahrtrichtung. Die Reihenfolge der
   Abzweige eines Knotens ist die Reihenfolge, in der die Weiche schaltet. */
const LEVELS = [
 {name:'Erste Weiche', sub:'1 Einfahrt, 2 Bahnsteige', trains:6, speed:60, every:8.5, patience:5, express:0,
  hint:'Tippe auf den orangen Kreis, um die Weiche zu stellen. Das Signal hält Züge an.',
  nodes:{a:[0,1],s:[200,1],w:[450,1],p0:[1000,0],p1:[1000,2]},
  edges:'a-s s-w w-p0 w-p1', ends:{p0:0,p1:1}, signals:['s']},
 {name:'Dreigleisig', sub:'2 Weichen, 3 Bahnsteige', trains:9, speed:66, every:6.5, patience:5, express:0,
  hint:'Ein Zug ist pünktlich, solange sein Ring nicht leer ist. Jeder Halt kostet Zeit.',
  nodes:{a:[0,1],s:[200,1],w:[420,1],v:[640,1],p0:[1000,0],p1:[1000,1],p2:[1000,2]},
  edges:'a-s s-w w-v w-p0 v-p1 v-p2', ends:{p0:0,p1:1,p2:2}, signals:['s']},
 {name:'Zusammenfluss', sub:'2 Einfahrten, erste Güterzüge', trains:11, speed:66, every:5.8, patience:5, express:0, freight:.25,
  hint:'Güterzüge sind lang, langsam und bremsen spät. Halte am Signal frühzeitig.',
  nodes:{a:[0,0],b:[0,2],s:[200,0],t:[200,2],m:[370,1],w:[470,1],v:[660,1],p0:[1000,0],p1:[1000,1],p2:[1000,2]},
  edges:'a-s b-t s-m t-m m-w w-p0 w-v v-p1 v-p2', ends:{p0:0,p1:1,p2:2}, signals:['s','t']},
 {name:'Bahnübergang', sub:'4 Bahnsteige und eine Straße', trains:13, speed:70, every:5.3, patience:5, express:0, freight:.15, cross:285,
  hint:'Züge fahren nur bei geschlossener Schranke. Tippe auf die Schranke und öffne sie danach wieder.',
  nodes:{a:[0,.5],b:[0,2.5],s:[200,.5],t:[200,2.5],m:[370,1.5],w:[450,1.5],u:[640,.5],d:[640,2.5],
         p0:[1000,0],p1:[1000,1],p2:[1000,2],p3:[1000,3]},
  edges:'a-s b-t s-m t-m m-w w-u w-d u-p0 u-p1 d-p2 d-p3', ends:{p0:0,p1:1,p2:2,p3:3}, signals:['s','t']},
 {name:'Schnellzug', sub:'Eilige Züge mit weißem Dach', trains:14, speed:64, every:5.4, patience:5, express:.3, freight:.15,
  hint:'Schnellzüge verlieren hinter langsamen Zügen Zeit. Lass sie an der Einmündung zuerst fahren.',
  nodes:{a:[0,0],b:[0,2],s:[200,0],t:[200,2],m:[360,1],x:[450,1],w:[560,1],v:[740,1],p0:[1000,0],p1:[1000,1],p2:[1000,2]},
  edges:'a-s b-t s-m t-m m-x x-w w-p0 w-v v-p1 v-p2', ends:{p0:2,p1:0,p2:1}, signals:['s','t','x']},
 {name:'Winterdienst', sub:'3 Einfahrten, Schnee', trains:16, speed:72, every:4.8, patience:5.5, express:.15, freight:.2, events:[['snow',22,22],['snow',66,20]],
  hint:'Bei Schnee fahren Züge langsamer und bremsen viel später.',
  nodes:{a:[0,0],b:[0,1.5],c:[0,3],s:[200,0],t:[200,1.5],r:[200,3],m:[350,.75],n:[500,1.5],w:[580,1.5],
         u:[710,.5],d:[710,2.5],p0:[1000,0],p1:[1000,1],p2:[1000,2],p3:[1000,3]},
  edges:'a-s b-t c-r s-m t-m m-n r-n n-w w-u w-d u-p0 u-p1 d-p2 d-p3', ends:{p0:3,p1:1,p2:0,p3:2}, signals:['s','t','r']},
 {name:'Querverkehr', sub:'Übergang und Weichenstörung', trains:18, speed:72, every:4.4, patience:5.5, express:.15, freight:.2, cross:275, events:[['switch',30,10],['switch',62,10]],
  hint:'Eine gestörte Weiche lässt sich eine Weile nicht stellen. Die Meldung kommt vorher.',
  nodes:{a:[0,0],b:[0,2],c:[0,4],s:[200,0],t:[200,2],r:[200,4],m:[350,1],x:[420,1],w:[500,1],y:[440,4],
         u:[660,0],j:[680,2],v:[740,2],p0:[1000,0],p1:[1000,1],p2:[1000,2],p3:[1000,3],p4:[1000,4]},
  edges:'a-s b-t c-r s-m t-m m-x x-w r-y w-u w-j y-p4 y-j u-p0 u-p1 j-v v-p2 v-p3',
  ends:{p0:0,p1:1,p2:2,p3:3,p4:4}, signals:['s','t','x','r']},
 {name:'Hauptbahnhof', sub:'Alles auf einmal', trains:22, speed:74, every:4.1, patience:6, express:.2, freight:.2, cross:275, events:[['switch',24,9],['snow',48,22],['switch',80,10]],
  hint:'Achte auf die Kreuzung in der Mitte. Die hintere untere Weiche hat drei Stellungen.',
  nodes:{a:[0,0],b:[0,2],c:[0,4],s:[200,0],t:[200,2],r:[200,4],m:[340,1],x:[410,1],w:[490,1],y:[370,4],
         i:[670,1],j:[670,3],u:[730,1],v:[730,3],p0:[1000,0],p1:[1000,1],p2:[1000,2],p3:[1000,3],p4:[1000,4]},
  edges:'a-s b-t c-r s-m t-m m-x x-w r-y w-i w-j y-j y-i i-u j-v u-p0 u-p1 v-p2 v-p3 v-p4',
  ends:{p0:0,p1:1,p2:2,p3:3,p4:4}, signals:['s','t','x','r']}
];

/* ---------- Geometrie ---------- */
function buildMap(def){
  const nodes = {};
  for (const [id,[x,l]] of Object.entries(def.nodes))
    nodes[id] = {id, x, y:l*LANE, out:[], inn:[], sw:0, signal:def.signals.includes(id), red:false, end:def.ends[id]};
  const edges = def.edges.split(' ').map(k => {
    const [f,t] = k.split('-'); const e = {from:nodes[f], to:nodes[t]};
    e.from.out.push(e); e.to.inn.push(e); return e;
  });
  for (const e of edges){
    const {from:A, to:B} = e, dx = B.x-A.x, merge = B.inn.length>1, split = A.out.length>1;
    const L = merge && split ? dx : Math.min(dx,170);
    const c0 = merge && !split ? B.x-L : A.x, c1 = c0+L, mx = (c0+c1)/2;
    const pts = [[A.x,A.y]];
    if (A.y===B.y) pts.push([B.x,B.y]);
    else {
      if (c0>A.x) pts.push([c0,A.y]);
      for (let i=1;i<=60;i++){
        const u=i/60, v=1-u;
        pts.push([v*v*v*c0 + 3*v*v*u*mx + 3*v*u*u*mx + u*u*u*c1,
                  v*v*v*A.y + 3*v*v*u*A.y + 3*v*u*u*B.y + u*u*u*B.y]);
      }
      if (c1<B.x) pts.push([B.x,B.y]);
    }
    const acc=[0];
    for (let i=1;i<pts.length;i++) acc.push(acc[i-1]+Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]));
    e.pts=pts; e.acc=acc; e.len=acc[acc.length-1];
    /* Strecke bis zur Straßenmitte, falls die Kante sie quert */
    e.roadAt=null;
    if (def.cross!=null && A.x<def.cross && B.x>=def.cross){
      const i=pts.findIndex(p=>p[0]>=def.cross), p=pts[i-1], q=pts[i];
      e.roadAt=acc[i-1]+(acc[i]-acc[i-1])*(def.cross-p[0])/(q[0]-p[0]);
    }
  }
  const all = Object.values(nodes);
  return {nodes:all, edges, entries:all.filter(n=>!n.inn.length),
    minY:Math.min(...all.map(n=>n.y)), maxY:Math.max(...all.map(n=>n.y))};
}
function onEdge(e,d){
  if (d<=0) return [e.from.x+d, e.from.y];
  const a=e.acc; let lo=0, hi=a.length-1;
  if (d>=a[hi]) return e.pts[hi];
  while (hi-lo>1){ const m=(lo+hi)>>1; a[m]<=d ? lo=m : hi=m; }
  const t=(d-a[lo])/(a[hi]-a[lo]), p=e.pts[lo], q=e.pts[hi];
  return [p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t];
}
/* Punkt auf dem Fahrweg eines Zuges, s = Strecke ab Einfahrt */
function at(train,s){
  for (let i=train.route.length-1;i>=0;i--)
    if (s>=train.route[i].start || i===0) return onEdge(train.route[i].e, s-train.route[i].start);
}
/* kürzeste Strecke von einem Knoten zum Bahnsteig einer Farbe */
function distTo(node,color){
  if (!node.out.length) return node.end===color ? 0 : Infinity;
  return Math.min(...node.out.map(e=>e.len+distTo(e.to,color)));
}

/* ---------- Spielzustand ---------- */
let G=null, lv=0, paused=false, fast=false;

function rng(seed){ return () => { seed=(seed*1831565813+0x6D2B79F5)>>>0; let t=Math.imul(seed^seed>>>15, seed|1); t^=t+Math.imul(t^t>>>7, t|61); return ((t^t>>>14)>>>0)/4294967296; }; }

/* mode: 'level' | 'endless' | 'custom' */
function newGame(def, mode, seed){
  const map=buildMap(def), rand=rng(seed);
  const g={def, mode, map, rand, plan:[], trains:[], waiting:map.entries.map(()=>[]), time:0, arrived:0, correct:0,
    onTime:0, score:0, max:0, lives:3, over:null, crash:null, pops:[],
    reach:map.entries.map(n => Object.values(def.ends).filter(c=>distTo(n,c)<Infinity)),
    gen:{t:3.5, last:-1, lastAt:map.entries.map(()=>-99), bag:[], count:0},
    road: def.cross!=null ? {x:def.cross, closed:false, down:0, cars:[], spawn:.5, waited:0} : null,
    snow:0, events:(def.events||[]).map(([type,at,dur])=>({type,at,dur})), nextEvent:55};
  if (mode!=='endless') for (let k=0;k<def.trains;k++) planTrain(g);
  g.plan.sort((p,q)=>p.t-q.t);
  return g;
}

function planTrain(g){
  const {def,map,rand,gen}=g, k=gen.count++, endless=g.mode==='endless';
  let en=Math.floor(rand()*map.entries.length);
  if (en===gen.last && rand()<.65) en=(en+1)%map.entries.length;
  const when=Math.max(gen.t, gen.lastAt[en]+4.5);
  let options=gen.bag.filter(c=>g.reach[en].includes(c));
  if (!options.length){ gen.bag=gen.bag.concat(Object.values(def.ends)); options=gen.bag.filter(c=>g.reach[en].includes(c)); }
  const color=options[Math.floor(rand()*options.length)];
  gen.bag.splice(gen.bag.indexOf(color),1);
  const pg=endless ? (k>=4?.18:0) : def.freight||0, px=endless ? (k>=7?.2:0) : def.express||0;
  const u=rand();
  let type = u<px ? 'x' : u<px+pg ? 'g' : 'r';
  if (k<2) type='r';
  /* jede Zugart eines Levels kommt früh mindestens einmal vor */
  if (!endless && k===2 && pg) type='g';
  if (!endless && k===4 && px) type='x';
  const speed=endless ? Math.min(90, def.speed+k*.5) : def.speed;
  const every=endless ? Math.max(3.4, def.every-k*.1) : def.every;
  g.plan.push({t:when, en, color, type, speed});
  g.max+=TYPES[type].pts+TYPES[type].bonus;
  gen.lastAt[en]=when; gen.last=en;
  gen.t=when+every*(.8+rand()*.4);
}

function makeTrain(plan){
  const e=G.map.entries[plan.en].out[0], T=TYPES[plan.type];
  return {color:plan.color, type:plan.type, vmax:plan.speed*T.speed, acc:T.acc, cars:T.cars,
    len:(T.cars-1)*GAP+CAR, v:0, s:0, delay:plan.delay, route:[{e,start:0}], holding:false, done:false,
    dwell:0, alpha:1, passed:new Set()};
}
const vTop = tr => tr.vmax*(G.snow>0?SNOW_SPEED:1);
const accOf = tr => tr.acc*(G.snow>0?SNOW_ACC:1);
const patienceOf = tr => G.def.patience*TYPES[tr.type].patience;

/* Position der Straße auf dem Fahrweg eines Zuges (auch voraus), sonst null */
function roadPos(tr){
  if (!G.road) return null;
  for (const seg of tr.route) if (seg.e.roadAt!=null) return seg.start+seg.e.roadAt;
  const last=tr.route[tr.route.length-1];
  let e=last.e, start=last.start;
  while (e.to.out.length){
    start+=e.len; e=e.to.out[e.to.sw];
    if (e.roadAt!=null) return start+e.roadAt;
  }
  return null;
}

/* Abstand (ab Zugspitze) bis zum nächsten Haltepunkt */
function stopDistance(tr){
  let best=Infinity, idx=tr.route.length-1;
  while (idx>0 && tr.route[idx].start>tr.s) idx--;
  let e=tr.route[idx].e, start=tr.route[idx].start;
  const acc=accOf(tr);
  const cs=roadPos(tr);
  if (cs!==null && G.road.down<1 && tr.s<=cs-ROAD-2) best=Math.max(0,cs-ROAD-6-tr.s);
  for (let hop=0; hop<6 && e; hop++){
    const end=start+e.len, node=e.to;
    /* Abstand halten: immer zu Zügen aus derselben Einfahrt, sonst nur zu gebremsten oder wartenden */
    for (const o of G.trains){
      if (o===tr || (o.route[0].e!==tr.route[0].e && !o.done && o.v>vTop(o)*.98)) continue;
      for (const seg of o.route){
        if (seg.e!==e) continue;
        const tail=o.s-o.len-seg.start, head=o.s-seg.start;
        if (head<0 || tail>e.len) continue;
        const pos=start+tail-22;
        if (start+head>tr.s && pos-tr.s>-12) best=Math.min(best, Math.max(0,pos-tr.s) + o.v*o.v/(2*acc));
      }
    }
    if (node.signal && node.red && !tr.passed.has(node)){
      const d=end-4-tr.s;
      if (d>=-3) best=Math.min(best,Math.max(0,d));
    }
    if (!node.out.length){ best=Math.min(best,Math.max(0,end-18-tr.s)); break; }
    if (best<Infinity || end-tr.s>260) break;
    start=end; e=node.out[node.sw];
  }
  return best;
}

function bodyPoints(tr){
  const out=[], n=Math.ceil((tr.len-8)/13);
  for (let i=0;i<=n;i++) out.push(at(tr,tr.s-4-(tr.len-8)*i/n));
  return out;
}

function pop(x,y,text,good){ G.pops.push({x,y,text,good,t:0}); }

function stepRoad(dt){
  const R=G.road; if (!R) return;
  /* Schranke braucht 2 Sekunden zum Schließen, so lange räumen die Autos */
  R.down = R.closed ? Math.min(1,R.down+dt/2) : Math.max(0,R.down-dt*2);
  const top=G.map.minY-45, bottom=G.map.maxY+45;
  R.spawn-=dt;
  if (R.spawn<=0){
    R.spawn=1.2+Math.random()*1.8;
    const dir=Math.random()<.5?1:-1;
    const y=dir>0?top-110:bottom+110;
    if (R.cars.filter(c=>c.dir===dir && (dir>0?c.y<top:c.y>bottom)).length<4)
      R.cars.push({dir, y, hue:['#8d99a6','#5f6b78','#b6bec7','#46505b'][Math.random()*4|0]});
  }
  let waiting=0;
  for (const c of R.cars){
    const gate=c.dir>0?top-16:bottom+16, before=(gate-c.y)*c.dir>=-2;
    let ny=c.y+c.dir*(R.closed&&!before?260:110)*dt;
    if (R.closed && before && (ny-gate)*c.dir>0) ny=gate;
    for (const o of R.cars) if (o!==c && o.dir===c.dir){
      const gap=(o.y-c.y)*c.dir;
      if (gap>0 && (ny-o.y)*c.dir>-28) ny=o.y-c.dir*28;
    }
    if (R.closed && before && Math.abs(ny-c.y)<.5) waiting++;
    c.y=ny;
  }
  R.cars=R.cars.filter(c=>c.y>top-140 && c.y<bottom+140);
  R.waited = waiting ? R.waited+dt : 0;
  if (R.waited>14){ R.waited=4; G.score=Math.max(0,G.score-50); pop(R.x,G.map.minY,'−50 Stau an der Schranke',false); }
}
function tapRoad(){
  const R=G.road;
  if (!R.closed){ R.closed=true; return; }
  const busy=G.trains.some(t=>{
    const cs=roadPos(t);
    if (cs===null || t.s-t.len>cs+ROAD+2) return false;
    if (t.s>cs-ROAD-2) return true;
    return cs-ROAD-6-t.s < t.v*t.v/(2*accOf(t));
  });
  if (busy){ pop(R.x,G.map.minY,'Zug kommt, Schranke bleibt zu',false); return; }
  R.closed=false;
}

const EVENT_NAMES={snow:'Schnee', switch:'Weichenstörung'};
function stepEvents(dt){
  if (G.mode==='endless' && G.time>=G.nextEvent){
    G.nextEvent=G.time+32+G.rand()*18;
    G.events.push({type:G.rand()<.5?'snow':'switch', at:G.time+4, dur:G.rand()<.5?10:14});
  }
  if (G.snow>0) G.snow=Math.max(0,G.snow-dt);
  for (const n of G.map.nodes) if (n.defect>0) n.defect=Math.max(0,n.defect-dt);
  for (const ev of G.events){
    if (ev.node===undefined && ev.type==='switch' && G.time>=ev.at-4){
      const sw=G.map.nodes.filter(n=>n.out.length>1);
      ev.node=sw.length ? sw[Math.floor(G.rand()*sw.length)] : null;
    }
    if (!ev.done && G.time>=ev.at){
      ev.done=true;
      if (ev.type==='snow') G.snow=ev.dur;
      else if (ev.node) ev.node.defect=ev.dur;
    }
  }
  G.events=G.events.filter(ev=>!ev.done);
}
function bannerText(){
  const parts=[];
  if (G.snow>0) parts.push(`Schnee ${Math.ceil(G.snow)} s`);
  const broken=G.map.nodes.find(n=>n.defect>0);
  if (broken) parts.push(`Weiche gestört ${Math.ceil(broken.defect)} s`);
  const soon=G.events.find(e=>e.at-G.time<=4 && (e.type==='snow'||e.node));
  if (soon) parts.push(`${EVENT_NAMES[soon.type]} in ${Math.ceil(soon.at-G.time)} s`);
  return parts.join(' · ');
}

function step(dt){
  if (!G || G.over || G.mode==='edit') return;
  G.time+=dt;
  stepEvents(dt);
  stepRoad(dt);
  if (G.mode==='endless') while (G.plan.length<3) planTrain(G);
  G.plan.sort((p,q)=>p.t-q.t);
  while (G.plan.length && G.plan[0].t<=G.time){
    const p=G.plan.shift(); G.waiting[p.en].push({...p, delay:0});
  }
  G.waiting.forEach((q,en)=>{
    if (!q.length) return;
    const e=G.map.entries[en].out[0];
    const blocked=G.trains.some(t=>t.route[0].e===e && t.s-t.len<26);
    if (!blocked){ const tr=makeTrain(q.shift()); tr.v=vTop(tr); G.trains.push(tr); }
    q.forEach(w=>w.delay+=dt);
  });
  for (const tr of G.trains){
    if (tr.done){ tr.dwell-=dt; tr.alpha=Math.min(1,Math.max(0,tr.dwell/.5)); continue; }
    const d=stopDistance(tr), acc=accOf(tr), top=vTop(tr);
    const want=Math.min(top, d===Infinity ? top : Math.sqrt(2*acc*d));
    tr.v = want<tr.v ? want : Math.min(want, tr.v+acc*dt);
    let move=tr.v*dt; if (move>d) move=d;
    tr.s+=move;
    tr.delay += dt*(1-Math.min(1,tr.v/top));
    tr.holding = tr.v<top*.25 && d<8;
    let last=tr.route[tr.route.length-1];
    while (tr.s>last.start+last.e.len && last.e.to.out.length){
      const n=last.e.to; tr.passed.add(n);
      tr.route.push({e:n.out[n.sw], start:last.start+last.e.len});
      last=tr.route[tr.route.length-1];
    }
    for (const seg of tr.route) if (tr.s>seg.start+seg.e.len-2) tr.passed.add(seg.e.to);
    if (!last.e.to.out.length && tr.s>=last.start+last.e.len-19) arrive(tr,last.e.to);
  }
  G.trains=G.trains.filter(t=>!t.done || t.dwell>0);
  const bodies=G.trains.map(bodyPoints);
  for (let i=0;i<bodies.length;i++) for (let j=i+1;j<bodies.length;j++)
    for (const p of bodies[i]) for (const q of bodies[j])
      if (Math.hypot(p[0]-q[0],p[1]-q[1])<19){
        G.crash={x:(p[0]+q[0])/2, y:(p[1]+q[1])/2, t:0}; G.over='crash'; return;
      }
  if (G.mode==='endless'){
    if (G.lives<=0) G.over='lives';
    else if (G.waiting.some(q=>q.length>=4)) G.over='jam';
  } else if (G.arrived===G.def.trains && !G.trains.length) G.over='done';
}

function arrive(tr,node){
  tr.done=true; tr.holding=true; tr.v=0; tr.dwell=1.4; G.arrived++;
  let text='Falsches Gleis', good=false;
  if (node.end===tr.color){
    const punctual=tr.delay<=patienceOf(tr), T=TYPES[tr.type];
    G.correct++; if (punctual) G.onTime++;
    const pts=T.pts+(punctual?T.bonus:0); G.score+=pts; good=true;
    text = `+${pts}` + (punctual ? ' pünktlich' : '');
  } else G.lives--;
  pop(node.x-60, node.y, text, good);
}

function starsFor(){
  const r=G.score/G.max;
  return r>=.9?3 : r>=.72?2 : r>=.5?1 : 0;
}

/* Weiche stellen; gesperrt, solange ein Zug darauf steht oder sie gestört ist */
function switchBusy(n){
  return G.trains.some(t=>bodyPoints(t).some(p=>Math.hypot(p[0]-n.x,p[1]-n.y)<24));
}
function tapNode(n){
  if (n.out.length>1){
    if (n.defect>0){ pop(n.x,n.y,'Weiche defekt',false); return; }
    if (switchBusy(n)){ pop(n.x,n.y,'Weiche besetzt',false); return; }
    n.sw=(n.sw+1)%n.out.length;
  } else if (n.signal){
    n.red=!n.red;
    /* wer schon zu nah ist, um noch zu bremsen, fährt durch */
    if (n.red) for (const t of G.trains){
      const seg=t.route.find(g=>g.e.to===n);
      if (seg && seg.start+seg.e.len-4-t.s < t.v*t.v/(2*accOf(t))*.7) t.passed.add(n);
    }
  }
}

/* ---------- Zeichnen ---------- */
const cv=document.getElementById('cv'), ctx=cv.getContext('2d');
let view={k:1,vert:false,ox:0,oy:0,w:0,h:0,dpr:1}, theme={};

function readTheme(){
  const s=getComputedStyle(document.documentElement);
  for (const k of ['bg','panel','ink','muted','line','rail','bed','accent']) theme[k]=s.getPropertyValue('--'+k).trim();
}
function fit(){
  const w=cv.clientWidth, h=cv.clientHeight, dpr=Math.min(2.5,window.devicePixelRatio||1);
  if (cv.width!==Math.round(w*dpr) || cv.height!==Math.round(h*dpr)){ cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr); }
  const minY=G.map.minY-55, maxY=G.map.maxY+55, x0=-25, x1=1025;
  const vert=h>w*1.05;
  const ww=vert?maxY-minY:x1-x0, wh=vert?x1-x0:maxY-minY;
  const k=Math.min(w/ww, h/wh);
  view={k,vert,w,h,dpr,
    ox: vert ? (w-ww*k)/2 + maxY*k : (w-ww*k)/2 - x0*k,
    oy: vert ? (h-wh*k)/2 - x0*k : (h-wh*k)/2 - minY*k};
}
function toScreen(x,y){ return view.vert ? [view.ox-y*view.k, view.oy+x*view.k] : [view.ox+x*view.k, view.oy+y*view.k]; }
function worldTransform(){
  const {k,dpr,ox,oy,vert}=view;
  if (vert) ctx.setTransform(0,k*dpr,-k*dpr,0,ox*dpr,oy*dpr);
  else ctx.setTransform(k*dpr,0,0,k*dpr,ox*dpr,oy*dpr);
}
/* aufrechtes Koordinatensystem an einer Weltposition */
function upright(x,y,fn){ ctx.save(); ctx.translate(x,y); if (view.vert) ctx.rotate(-Math.PI/2); fn(); ctx.restore(); }

function symbol(i,r){
  ctx.beginPath();
  if (i===0) ctx.arc(0,0,r*.85,0,7);
  else if (i===1){ ctx.moveTo(0,-r); ctx.lineTo(r,r*.75); ctx.lineTo(-r,r*.75); }
  else if (i===2) ctx.rect(-r*.8,-r*.8,r*1.6,r*1.6);
  else if (i===3){ ctx.moveTo(0,-r*1.1); ctx.lineTo(r,0); ctx.lineTo(0,r*1.1); ctx.lineTo(-r,0); }
  else for (let k=0;k<10;k++){ const a=k*Math.PI/5-Math.PI/2, q=k%2?r*.5:r*1.15; ctx.lineTo(Math.cos(a)*q,Math.sin(a)*q); }
  ctx.closePath(); ctx.fill();
}
function path(pts){ ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); }
function box(x,y,w,h,r){ ctx.beginPath(); ctx.roundRect(x,y,w,h,r); }

function draw(){
  if (!G) return;
  fit();
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height);
  worldTransform();
  ctx.lineJoin='round'; ctx.lineCap='butt';
  const {map}=G;
  /* Bahnsteige */
  for (const n of map.nodes) if (n.end!==undefined){
    const c=COLORS[n.end].c;
    ctx.fillStyle=c; ctx.globalAlpha=.2; box(860,n.y-27,150,54,8); ctx.fill(); ctx.globalAlpha=1;
    box(860,n.y-31,150,9,3); ctx.fill(); box(860,n.y+22,150,9,3); ctx.fill();
  }
  drawRoad();
  /* Gleise */
  const rails=[...map.edges];
  for (const e of map.entries) rails.push({pts:[[e.x-400,e.y],[e.x,e.y]]});
  for (const e of rails){ path(e.pts); ctx.strokeStyle=theme.bed; ctx.lineWidth=22; ctx.setLineDash([]); ctx.stroke(); }
  for (const e of rails){ path(e.pts); ctx.strokeStyle=theme.rail; ctx.globalAlpha=.45; ctx.lineWidth=17; ctx.setLineDash([3,9]); ctx.stroke(); }
  ctx.globalAlpha=1; ctx.setLineDash([]);
  for (const e of rails){ path(e.pts); ctx.strokeStyle=theme.rail; ctx.lineWidth=5; ctx.stroke(); }
  for (const n of map.nodes) if (n.end!==undefined){
    ctx.fillStyle=theme.ink; box(n.x+2,n.y-13,6,26,2); ctx.fill();
    upright(975,n.y-42,()=>{ ctx.fillStyle=COLORS[n.end].c; symbol(n.end,10); });
  }
  if (G.snow>0){ for (const e of rails){ path(e.pts); ctx.strokeStyle='rgba(255,255,255,.3)'; ctx.lineWidth=13; ctx.stroke(); } }
  /* gestellter Fahrweg an den Weichen */
  for (const n of map.nodes) if (n.out.length>1){
    const e=n.out[n.sw], reach=Math.min(e.len,85), pts=[];
    for (let d=0;d<=reach;d+=5) pts.push(onEdge(e,d));
    path(pts); ctx.strokeStyle=theme.accent; ctx.lineWidth=8; ctx.lineCap='round'; ctx.stroke(); ctx.lineCap='butt';
  }
  /* Züge */
  for (const tr of G.trains) drawTrain(tr);
  drawBarriers();
  /* Weichen */
  for (const n of map.nodes) if (n.out.length>1){
    ctx.beginPath(); ctx.arc(n.x,n.y,15,0,7);
    ctx.fillStyle=theme.panel; ctx.globalAlpha=.88; ctx.fill(); ctx.globalAlpha=1;
    ctx.strokeStyle=theme.accent; ctx.lineWidth=4.5; ctx.stroke();
    const p=onEdge(n.out[n.sw],45), a=Math.atan2(p[1]-n.y,p[0]-n.x);
    ctx.save(); ctx.translate(n.x,n.y); ctx.rotate(a); ctx.fillStyle=theme.accent;
    ctx.beginPath(); ctx.moveTo(9,0); ctx.lineTo(-4,-7); ctx.lineTo(-4,7); ctx.fill(); ctx.restore();
    const soon=G.events.some(ev=>ev.node===n);
    if (n.defect>0 || (soon && Math.floor(G.time*4)%2===0)){
      ctx.beginPath(); ctx.arc(n.x,n.y,21,0,7); ctx.strokeStyle='#ff3b3b'; ctx.lineWidth=4; ctx.setLineDash([8,5]); ctx.stroke(); ctx.setLineDash([]);
      upright(n.x,n.y,()=>{ ctx.fillStyle='#ff3b3b'; box(10,-30,18,18,5); ctx.fill(); ctx.fillStyle='#fff'; ctx.fillRect(17.5,-27,3,8); ctx.fillRect(17.5,-17,3,3); });
    }
  }
  /* Signale */
  for (const n of map.nodes) if (n.signal){
    ctx.strokeStyle=theme.ink; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(n.x,n.y-12); ctx.lineTo(n.x,n.y-24); ctx.stroke();
    upright(n.x,n.y-33,()=>{
      ctx.beginPath(); ctx.arc(0,0,14,0,7); ctx.fillStyle='#14181d'; ctx.fill();
      ctx.strokeStyle=theme.muted; ctx.lineWidth=1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(0,0,8.5,0,7); ctx.fillStyle=n.red?'#ff3b3b':'#2fd27a'; ctx.fill();
      ctx.fillStyle='#fff'; if (n.red){ ctx.fillRect(-5,-1.8,10,3.6); }
    });
    if (n.red){ ctx.fillStyle='#ff3b3b'; ctx.fillRect(n.x-2,n.y-12,4,24); }
  }
  /* Ankündigung an den Einfahrten */
  if (G.mode!=='edit') map.entries.forEach((en,i)=>{
    const next=G.waiting[i][0] || G.plan.find(p=>p.en===i && p.t-G.time<4);
    if (!next) return;
    const extra=G.waiting[i].length;
    upright(en.x+22,en.y+38,()=>{
      const blink=next.t>G.time-.1 && Math.floor(G.time*3)%2===0;
      ctx.fillStyle=theme.panel; box(-19,-14,38,28,8); ctx.fill();
      ctx.strokeStyle=COLORS[next.color].c; ctx.lineWidth=blink?4:2.5; ctx.stroke();
      ctx.fillStyle=COLORS[next.color].c; symbol(next.color,8);
      if (next.type!=='r'){ ctx.fillStyle=theme.ink; ctx.font='700 17px Barlow, sans-serif'; ctx.fillText(next.type==='x'?'»':'G',22,8); }
      if (extra>1){ ctx.fillStyle=theme.ink; ctx.font='700 15px Barlow, sans-serif'; ctx.fillText('×'+extra,22,-6); }
    });
  });
  for (const p of G.pops){
    upright(p.x,p.y,()=>{
      ctx.globalAlpha=Math.max(0,1-p.t/1.6);
      ctx.font='700 22px "Barlow Condensed", sans-serif'; ctx.textAlign='center';
      ctx.lineWidth=5; ctx.strokeStyle=theme.bg; ctx.strokeText(p.text,0,-24-p.t*18);
      ctx.fillStyle=p.good?theme.ink:'#ff3b3b'; ctx.fillText(p.text,0,-24-p.t*18);
    });
    ctx.globalAlpha=1;
  }
  if (G.crash){
    const c=G.crash, r=18+Math.min(1,c.t*2.5)*26;
    ctx.fillStyle=theme.accent; ctx.beginPath();
    for (let k=0;k<18;k++){ const a=k*Math.PI/9, q=k%2?r*.55:r; ctx.lineTo(c.x+Math.cos(a)*q,c.y+Math.sin(a)*q); }
    ctx.fill(); ctx.fillStyle='#ffd27a'; ctx.beginPath(); ctx.arc(c.x,c.y,r*.3,0,7); ctx.fill();
  }
  if (G.snow>0){
    ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
    ctx.fillStyle='rgba(150,185,215,.75)';
    for (let i=0;i<90;i++){
      const x=(i*97.3+Math.sin(G.time+i)*14+view.w)%view.w, y=(i*53.7+G.time*(22+i%5*7))%view.h;
      ctx.beginPath(); ctx.arc(x,y,1.4+i%3*.7,0,7); ctx.fill();
    }
  }
}

function drawTrain(tr){
  ctx.globalAlpha=tr.alpha;
  const col=COLORS[tr.color].c;
  for (let i=tr.cars-1;i>=0;i--){
    /* jeder Wagen sitzt mit zwei Drehgestellen auf dem Gleis */
    const f=at(tr,tr.s-i*GAP-5), r=at(tr,tr.s-i*GAP-CAR+5);
    ctx.save(); ctx.translate((f[0]+r[0])/2,(f[1]+r[1])/2); ctx.rotate(Math.atan2(f[1]-r[1],f[0]-r[0]));
    ctx.fillStyle=col; ctx.strokeStyle=theme.bg; ctx.lineWidth=2;
    if (tr.type==='g' && i>0){
      box(-CAR/2,-11,CAR,22,1); ctx.fillStyle='#4a525c'; ctx.fill(); ctx.stroke();
      ctx.fillStyle=col; ctx.fillRect(-CAR/2+3,-8,CAR-6,16);
      ctx.fillStyle='rgba(0,0,0,.25)'; for (let k=-5;k<=5;k+=5) ctx.fillRect(k-1,-8,2,16);
    } else {
      const nose = i>0 ? 4 : tr.type==='x' ? 13 : tr.type==='g' ? 3 : 11;
      box(-CAR/2,-11,CAR,22,i===0?[4,nose,nose,4]:4); ctx.fill(); ctx.stroke();
      if (tr.type==='x'){ ctx.fillStyle='#fff'; ctx.fillRect(-CAR/2+3,-2.5,CAR-6,5); }
      if (i===0){ ctx.fillStyle='rgba(10,14,20,.75)'; box(5,-7,4,14,2); ctx.fill(); }
    }
    ctx.restore();
  }
  const m=at(tr,tr.s-GAP-CAR/2);
  upright(m[0],m[1],()=>{
    if (tr.type!=='r'){ ctx.beginPath(); ctx.arc(0,0,9,0,7); ctx.fillStyle=col; ctx.fill(); }
    ctx.fillStyle='#fff'; symbol(tr.color,6);
  });
  if (!tr.done){
    const left=Math.max(0,1-tr.delay/patienceOf(tr)), h=at(tr,tr.s-8);
    upright(h[0],h[1],()=>{
      ctx.translate(0,-24);
      ctx.beginPath(); ctx.arc(0,0,8,0,7); ctx.fillStyle=theme.panel; ctx.fill();
      ctx.strokeStyle=theme.line; ctx.lineWidth=3; ctx.stroke();
      if (left>0){ ctx.beginPath(); ctx.arc(0,0,8,-Math.PI/2,-Math.PI/2+left*Math.PI*2); ctx.strokeStyle=theme.accent; ctx.stroke(); }
      else { ctx.fillStyle='#ff3b3b'; ctx.fillRect(-1.5,-5,3,6); ctx.fillRect(-1.5,3,3,3); }
    });
  }
  ctx.globalAlpha=1;
}

function drawRoad(){
  const R=G.road; if (!R) return;
  const top=G.map.minY-55, h=G.map.maxY-G.map.minY+110;
  ctx.fillStyle=theme.line; ctx.fillRect(R.x-ROAD,top-200,ROAD*2,h+400);
  ctx.strokeStyle=theme.panel; ctx.lineWidth=2; ctx.setLineDash([10,10]);
  ctx.beginPath(); ctx.moveTo(R.x,top-200); ctx.lineTo(R.x,top+h+200); ctx.stroke(); ctx.setLineDash([]);
  for (const c of R.cars){
    const x=R.x+(c.dir>0?-11:11);
    ctx.fillStyle=c.hue; box(x-8,c.y-12,16,24,5); ctx.fill();
    ctx.fillStyle='rgba(10,14,20,.55)'; ctx.fillRect(x-6,c.y+c.dir*3-3,12,5);
  }
}
/* Schranken an beiden Straßenenden und zwischen den Gleisen */
function barrierSpots(){
  const out=[G.map.minY-42];
  for (let y=G.map.minY+LANE/2;y<G.map.maxY;y+=LANE) out.push(y);
  out.push(G.map.maxY+42);
  return out;
}
function drawBarriers(){
  const R=G.road; if (!R) return;
  const ys=[G.map.minY-24, G.map.maxY+24];
  ys.forEach((y,i)=>{
    /* offen: Baum am Straßenrand, geschlossen: quer über der Fahrbahn */
    const a=(1-R.down)*(i?1:-1)*Math.PI/2;
    ctx.save(); ctx.translate(R.x-ROAD-3,y); ctx.rotate(a);
    ctx.fillStyle='#fff'; ctx.fillRect(0,-3,ROAD*2+6,6);
    ctx.fillStyle='#e5484d'; for (let k=4;k<ROAD*2;k+=14) ctx.fillRect(k,-3,7,6);
    ctx.restore();
    ctx.beginPath(); ctx.arc(R.x-ROAD-3,y,5,0,7); ctx.fillStyle=theme.ink; ctx.fill();
  });
  const end=G.map.minY-42;
  upright(R.x+ROAD+18,end,()=>{
    ctx.beginPath(); ctx.arc(0,0,14,0,7); ctx.fillStyle=theme.panel; ctx.fill();
    ctx.lineWidth=4; ctx.strokeStyle=R.down>=1?'#2fd27a':R.closed?theme.accent:'#ff3b3b'; ctx.stroke();
    ctx.fillStyle=theme.ink;
    if (R.closed) ctx.fillRect(-7,-2,14,4);
    else { ctx.save(); ctx.rotate(-Math.PI/3); ctx.fillRect(-7,-2,14,4); ctx.restore(); }
  });
}

/* ---------- Oberfläche ---------- */
const $=id=>document.getElementById(id);
const KEY='weichenwerk.v1';
let save={stars:[],best:[]};
try{ const s=JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.stars)) save={stars:s.stars,best:s.best||[],endless:s.endless}; }catch(e){}
function store(){ try{ localStorage.setItem(KEY,JSON.stringify(save)); }catch(e){} }
const starHtml=n=>'<i>'+'★'.repeat(n)+'</i>'+'★'.repeat(3-n);
const unlocked=i=>i===0 || (save.stars[i-1]||0)>0;

function showMenu(){
  if (typeof leaveEditor==='function') leaveEditor();
  $('result').hidden=true; $('share').hidden=true; $('menu').hidden=false;
  const b=$('board'); b.textContent='';
  LEVELS.forEach((l,i)=>{
    const n=save.stars[i]||0, btn=document.createElement('button');
    btn.className='row'; btn.disabled=!unlocked(i);
    btn.innerHTML=`<b>${i+1}</b><span><strong>${l.name}</strong><em>${unlocked(i)?l.sub+(save.best[i]?' · Bestwert '+save.best[i]:''):'Hole einen Stern in Level '+i}</em></span><span class="stars" aria-label="${n} von 3 Sternen">${starHtml(n)}</span>`;
    btn.onclick=()=>start(i); b.appendChild(btn);
  });
  const e=save.endless;
  $('endlessBest').textContent=e ? `Rekord: ${e.score} Punkte, ${e.trains} Züge` : 'Noch kein Rekord';
  const sum=LEVELS.reduce((a,_,i)=>a+(save.stars[i]||0),0);
  $('total').textContent=`${sum} von 24 Sternen. Der Fortschritt bleibt in diesem Browser gespeichert.`;
}

const ENDLESS={...LEVELS[6], name:'Endlos-Modus', speed:64, every:7, patience:6, events:[], trains:Infinity,
  hint:'Falsches Gleis kostet ein Leben. Ende bei Zusammenstoß, drittem Fehler oder vier wartenden Zügen an einer Einfahrt.'};

function run(game, title){
  if (typeof leaveEditor==='function') leaveEditor();
  G=game; setPause(false); shown=false;
  $('menu').hidden=true; $('result').hidden=true; $('share').hidden=true;
  $('lvName').textContent=title;
  $('hint').textContent=G.def.hint||'';
  hud();
}
function start(i){ lv=i; run(newGame(LEVELS[i],'level',i*977+13), `${i+1} · ${LEVELS[i].name}`); }
function startEndless(){ run(newGame(ENDLESS,'endless',Date.now()>>>0), ENDLESS.name); }
function startCustom(def){ run(newGame(def,'custom',777), def.name); }
function restart(){
  if (G.mode==='endless') startEndless();
  else if (G.mode==='custom') startCustom(G.def);
  else if (G.mode==='level') start(lv);
}
function setPause(p){ paused=p; $('bPause').textContent=p?'Weiter':'Pause'; }
function hud(){
  const endless=G.mode==='endless';
  $('lTrains').textContent=endless?'Leben':'Züge';
  $('sTrains').textContent=endless ? '♥'.repeat(Math.max(0,G.lives))||'0' : G.arrived+'/'+G.def.trains;
  $('sOnTime').textContent=G.onTime;
  $('sScore').textContent=G.score;
  const text=$('menu').hidden && G.mode!=='edit' && !G.over ? bannerText() : '';
  $('banner').hidden=!text; if ($('banner').textContent!==text) $('banner').textContent=text;
}
let shown=false;
function finish(){
  shown=true;
  const crash=G.over==='crash', stars=crash?0:starsFor(), level=G.mode==='level';
  let title, text;
  if (G.mode==='endless'){
    const old=save.endless, record=!old || G.score>old.score;
    if (record){ save.endless={score:G.score, trains:G.arrived}; store(); }
    title=record?'Neuer Rekord!':crash?'Zusammenstoß!':G.over==='jam'?'Stau an der Einfahrt':'Keine Leben mehr';
    text=`${G.score} Punkte mit ${G.arrived} Zügen, ${G.onTime} pünktlich.`+(record?'':` Dein Rekord: ${save.endless.score}.`);
  } else {
    if (level && !crash){
      save.stars[lv]=Math.max(save.stars[lv]||0,stars);
      save.best[lv]=Math.max(save.best[lv]||0,G.score); store();
    }
    title=crash?'Zusammenstoß!' : stars===0?'Zu viele Irrfahrten' : level&&lv===7?'Hauptbahnhof gemeistert':level?'Level geschafft':'Plan geschafft';
    text=crash
      ? `Nach ${G.arrived} von ${G.def.trains} Zügen ist Schluss. Halte an engen Stellen einen Zug am Signal zurück.`
      : `${G.correct} von ${G.def.trains} richtig, ${G.onTime} pünktlich, ${G.score} Punkte.` + (stars<3?` Für 3 Sterne brauchst du ${Math.ceil(G.max*.9)} Punkte.`:'');
  }
  $('rTitle').textContent=title; $('rText').textContent=text;
  $('rStars').hidden=G.mode==='endless'; $('rStars').innerHTML=starHtml(stars);
  const next=level && !crash && lv<7 && unlocked(lv+1);
  $('rNext').hidden=!(next || G.mode==='custom');
  $('rNext').textContent=G.mode==='custom'?'Zum Editor':'Nächstes Level';
  $('rRetry').className=$('rNext').hidden?'primary':'';
  $('result').hidden=false;
  ($('rNext').hidden?$('rRetry'):$('rNext')).focus({preventScroll:true});
}

cv.addEventListener('pointerdown',ev=>{
  ev.preventDefault();
  const r=cv.getBoundingClientRect(), px=ev.clientX-r.left, py=ev.clientY-r.top;
  if (!G) return;
  if (G.mode==='edit'){ editorTap(px,py); return; }
  if (G.over || paused) return;
  let best=null, bd=Math.max(28,36*view.k);
  const test=(x,y,fn)=>{ const d=Math.hypot(px-x,py-y); if (d<bd){ bd=d; best=fn; } };
  for (const n of G.map.nodes){
    const spots = n.out.length>1 ? [toScreen(n.x,n.y)] : n.signal ? [toScreen(n.x,n.y-33), toScreen(n.x,n.y)] : [];
    for (const [x,y] of spots) test(x,y,()=>tapNode(n));
  }
  if (G.road){
    test(...toScreen(G.road.x+ROAD+18,G.map.minY-42),tapRoad);
    for (const y of barrierSpots()) test(...toScreen(G.road.x,y),tapRoad);
  }
  if (best) best();
});
$('bPause').onclick=()=>{ if (G && !G.over && G.mode!=='edit') setPause(!paused); };
$('bFast').onclick=()=>{ fast=!fast; $('bFast').setAttribute('aria-pressed',fast); };
$('bRestart').onclick=$('rRetry').onclick=restart;
$('bMenu').onclick=$('rMenu').onclick=()=>{ setPause(true); showMenu(); };
$('rNext').onclick=()=>G.mode==='custom' ? openEditor() : start(lv+1);
$('mEndless').onclick=startEndless;
$('mEditor').onclick=()=>openEditor();
addEventListener('keydown',e=>{
  if (!$('menu').hidden || !$('result').hidden || !$('share').hidden || G.mode==='edit') return;
  if (e.code==='Space'){ e.preventDefault(); $('bPause').click(); }
  else if (e.key==='r' || e.key==='R') restart();
});
document.addEventListener('visibilitychange',()=>{ if (document.hidden && G && !G.over) setPause(true); });

let prev=0;
function frame(now){
  const dt=Math.min(.05,(now-prev)/1000||0); prev=now;
  if (G){
    const running=!paused && $('menu').hidden && G.mode!=='edit';
    if (running){
      const n=fast?4:2;
      for (let i=0;i<n;i++) step(dt*(fast?2:1)/n);
      for (const p of G.pops) p.t+=dt;
      G.pops=G.pops.filter(p=>p.t<1.6);
      if (G.crash) G.crash.t+=dt;
    }
    hud(); readTheme(); draw();
    if (G.mode==='edit') drawEditorOverlay();
    if (paused && !G.over && $('menu').hidden && G.mode!=='edit'){
      ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
      ctx.font='700 34px "Barlow Condensed", sans-serif'; ctx.textAlign='center';
      ctx.lineWidth=8; ctx.strokeStyle=theme.bg; ctx.strokeText('Pause',view.w/2,view.h/2);
      ctx.fillStyle=theme.accent; ctx.fillText('Pause',view.w/2,view.h/2); ctx.textAlign='left';
    }
    if (G.over && !shown && (!G.crash || G.crash.t>1)) finish();
  }
  requestAnimationFrame(frame);
}

function boot(data){
  G=newGame(LEVELS[0],'level',13); showMenu();
  if (data){
    if (data.mode==='edit') openEditor();
    else if (data.mode==='level' && LEVELS[data.lv]){ start(data.lv); setPause(true); }
  }
  requestAnimationFrame(frame);
}
function boot0(){
  window.claude?.hot?.snapshot?.(()=>({lv, mode: $('menu').hidden ? G.mode : null}));
  window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}

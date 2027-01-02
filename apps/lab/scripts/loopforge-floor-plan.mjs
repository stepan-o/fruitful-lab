// Export the canonical factory design in metres. Scale-agnostic: viewBox, fonts and aesthetic
// offsets derive from the geometry bounds, so the same generator serves any reconciled scale.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const app = fileURLToPath(new URL('../', import.meta.url));
const source = path.join(app, 'lib/loopforge/spatial/approved-factory.json');
const board = path.resolve(app, '../../docs/loopforge/game-design');
const publicDir = path.join(app,'public/loopforge-design');
const design = JSON.parse(fs.readFileSync(source));
const bounds = points => {
  const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
  return {x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};
};
const zones = design.zones.map(z=>({...z,rect:bounds(z.polygon)}));
const portals = design.portals.map(p=>{
  const r=bounds(p.span);
  return {...p,rect:r.w?{...r,y:r.y-.25,h:.5}:{...r,x:r.x-.25,w:.5}};
});
const portal=id=>portals.find(p=>p.id===id);
const middle=id=>portal(id).span[0].map((v,i)=>(v+portal(id).span[1][i])/2);
const [exitX,exitY]=portal('staff-entrance').span[0];
const exit={x:exitX,y:exitY,w:portal('staff-entrance').rect.w};
// Union coincident collinear wall runs, then subtract openings once on both sides.
const runs=new Map();
function add([a,b],kind){
  const axis=a[1]===b[1]?0:1, fixed=a[1-axis];
  if(a[1-axis]!==b[1-axis]) throw Error('Expected an orthogonal wall');
  const key=[axis,fixed].join(',');
  if(!runs.has(key))runs.set(key,{axis,fixed,solid:[],open:[]});
  runs.get(key)[kind].push([Math.min(a[axis],b[axis]),Math.max(a[axis],b[axis])]);
}
for(const z of zones)z.polygon.forEach((p,i)=>add([p,z.polygon[(i+1)%z.polygon.length]],'solid'));
design.partitions.forEach(edge=>add(edge,'solid'));
portals.forEach(p=>add(p.span,'open'));
const walls=[];
for(const {axis,fixed,solid,open} of runs.values()){
  const edges=[...new Set([...solid,...open].flat())].sort((a,b)=>a-b);
  for(let i=1;i<edges.length;i++){
    const lo=edges[i-1],hi=edges[i],mid=(lo+hi)/2;
    if(!solid.some(([a,b])=>a<mid&&mid<b)||open.some(([a,b])=>a<mid&&mid<b))continue;
    walls.push(axis===0?{x:lo,y:fixed,w:hi-lo,h:0}:{x:fixed,y:lo,w:0,h:hi-lo});
  }
}
const hall=design.forgeHall||{};
const byId=Object.fromEntries([...design.fixtures,...(hall.installations||[]),...portals].map(q=>[q.id,q.rect]));
if(hall.crane) byId.crane=hall.crane.rect;
const roomObjects=Object.fromEntries(Object.entries(design.roomObjects).map(([id,items])=>[id,items.map(q=>typeof q==='string'?byId[q]:q).filter(Boolean)]));
const yard=middle('staff-entrance'),west=middle('lobby-dispatch'),east=middle('dispatch-security');
const egress=[middle('security-conveyor'),middle('inspection-gate'),[east[0]-7,east[1]],east,west,[yard[0],west[1]+3],[yard[0],yard[1]+3]];
const floor={...design,zones,portals,walls,roomObjects,exit,egress,doorway:portal('security-conveyor').rect,
  reserves:(hall.reserve?[hall.reserve]:[]),aisles:(hall.runs||[]).map(q=>({...q,room:'conveyor'}))};
// Geometry-derived viewBox + a metre scale for fonts/offsets (relative to the historical 240 m frame).
const allPts=[...zones.flatMap(z=>z.polygon),...design.galleries.flatMap(g=>[[g.x,g.y],[g.x+g.w,g.y+g.h]])];
const gb=bounds(allPts);
const M=Math.max(gb.w,gb.h)*0.06;
const vb={x:gb.x-M,y:gb.y-M,w:gb.w+2*M,h:gb.h+2*M};
const u=vb.w/240;                       // aesthetic scale vs the historical frame
const F=n=>+(n*u).toFixed(3);           // scaled font/offset helper
// Review paths derived from the geometry (portal midpoints), not a baked choreography.
const gate=middle('inspection-gate'), apron=[gate[0],(gate[1]+middle('security-conveyor')[1])/2];
const secGate=middle('security-conveyor');
const eastAisle=design.partitions[1][0][0]+7*u, crossY=middle('security-theatre')[1]-7*u;
const staff={};
const southOf={weaving:'lobby',brewery:'security',cortex:'concourse',theatre:'security',conveyor:'security'};
for(const id of ['weaving','brewery','cortex','theatre','conveyor']){
  const opening=middle(southOf[id]+'-'+id);
  const aisleX=id==='weaving'?west[0]:eastAisle;
  staff[id]=id==='conveyor'?[gate,apron,opening,[opening[0],opening[1]+2*u]]:
    [gate,apron,[aisleX,apron[1]],[aisleX,crossY],[opening[0],crossY],opening,
      ...(id==='theatre'?[[opening[0],opening[1]+3*u]]:[middle(id+'-inner'),[opening[0],middle(id+'-inner')[1]-3*u]])];
}
const arrivalRoute=[yard,[yard[0],west[1]],west,[east[0],west[1]],east,[gate[0],east[1]],gate,apron,secGate];
const releaseRoute=[secGate,apron,gate,[gate[0],east[1]],east,west,[yard[0],west[1]],yard];
floor.reviewPaths={staff,arrival:{workers:arrivalRoute,supervisor:arrivalRoute},
  release:Object.fromEntries(['mae','max','lou'].map(id=>[id,releaseRoute]))};
const rect=(r,fill)=>`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${fill}"/>`;
const pathLine=(a,b,color,width)=>`<path d="M${a.join(' ')}L${b.join(' ')}" stroke="${color}" stroke-width="${width}"/>`;
const parts=['<g id="shell">'];
for(const z of zones)parts.push(`<polygon points="${z.polygon.map(p=>p.join(',')).join(' ')}" fill="${z.id==='conveyor'?'#40392e':z.kind==='support'?'#32433c':'#273c35'}"/>`);
for(const r of design.galleries)parts.push(rect(r,'#485445'),pathLine([r.x,r.y+r.h*.55],[r.x+r.w,r.y+r.h*.55],'#a2b099',F(.42)));
const [supply,returnGallery]=design.galleries;
for(const r of design.galleries){
  parts.push(pathLine([r.x,r.y+r.h*.78],[r.x+r.w,r.y+r.h*.78],'#78928b',F(.35)));
  for(let x=r.x+1;x<r.x+r.w;x+=8*u)parts.push(pathLine([x,r.y+.2*u],[x,r.y+r.h-.2*u],'#8d9b84',F(.29)));
}
parts.push(pathLine([supply.x+supply.w-1,returnGallery.y+1],[supply.x+supply.w-1,supply.y+supply.h*.55],'#a2b099',F(.48)));
for(const id of ['weaving','brewery','cortex']){
  const [a,b]=portal(southOf[id]+'-'+id).span;
  const y=middle(id+'-inner')[1];
  for(const [x] of [a,b])parts.push(pathLine([x,y],[x,a[1]],'#bbccba',F(.27)));
}
for(const r of walls)parts.push(pathLine([r.x,r.y],[r.x+r.w,r.y+r.h],'#a6b2a1',F(.48)));
for(const p of portals)parts.push(pathLine(...p.span,p.kind==='freight'?'#d89b7f':'#f0cb85',F(.85)));
for(const q of (hall.runs||[]))parts.push(rect(q.rect,'#5a5544'));
for(const r of [...(hall.installations||[]),...design.fixtures])parts.push(rect(r.rect,'#a48b66'));
for(const [key,rs] of Object.entries(roomObjects))if(/^[WBCGTLPD]/.test(key)&&key!=='L1')for(const r of rs)parts.push(rect(r,'#667b6d'));
parts.push('</g>');
const shell=parts.join('\n');
const labels=zones.map(z=>{
  const [x,y]=z.polygon[0];
  return `<text x="${x+F(2)}" y="${y+F(4.7)}" fill="#eff1dd" font-size="${F(2.65)}">${z.short}</text>`;
}).join('\n');
const sbLen=10, sbX=vb.x+vb.w-sbLen-F(4), sbY=vb.y+vb.h-F(4);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="850" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" role="img" aria-labelledby="planTitle"><title id="planTitle">Canonical factory · Day 1 · north up</title>
<rect x="${vb.x}" y="${vb.y}" width="${vb.w}" height="${vb.h}" fill="#152520"/>${shell}<g font-family="system-ui,sans-serif">${labels}
<text x="${vb.x+F(5)}" y="${vb.y+F(6)}" fill="#e1d5ac" font-size="${F(3)}">FACTORY 01   /   N ↑</text>
<text x="${vb.x+F(8)}" y="${vb.y+vb.h-F(2)}" fill="#c3d0c2" font-size="${F(2.5)}">Gold · staff openings       Copper · freight       Day 1 · Security and Forge</text>
<path d="M${sbX} ${sbY}h${sbLen}m${-sbLen} ${-F(1)}v${F(2)}m${sbLen} ${-F(2)}v${F(2)}" stroke="#e1d5ac" stroke-width="${F(.4)}"/><text x="${sbX+sbLen/2}" y="${sbY+F(4)}" fill="#ded6b4" font-size="${F(2)}" text-anchor="middle">${sbLen} m</text></g></svg>\n`;
const hash=createHash('sha256').update(svg).digest('hex').slice(0,12);
const name=`factory-floor-plan.${hash}.svg`;
const metadata={version:design.version,src:'/loopforge-design/'+name,width:1200,height:850,hallHeight:design.hallHeight,connections:portals.length};
const outputs=[[path.join(board,'day-one-geometry.json'),JSON.stringify(floor)+'\n'],[path.resolve(board,'../maps/factory-floor-plan.svg'),svg],[path.join(publicDir,name),svg],[path.join(board,'factory-floor-plan.json'),JSON.stringify(metadata,null,2)+'\n']];
for(const [file,data] of outputs){
  if(process.argv.includes('--check')){if(fs.readFileSync(file,'utf8')!==data)throw Error('Stale export '+file);}
  else {fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data);}
}
console.log(design.version,name);
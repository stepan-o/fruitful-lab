import {derive, distance, floorClearance, length, plus, rect, sample, TRUCK_TIRE} from '../../../../../docs/loopforge/game-design/level-design-studio/model.mjs';

export const FACTORY = 'approved-factory/day-one-3';
export const COMPACT = 'lattice-forge/compact';
const edgeNames = {N:'north', S:'south', W:'west', E:'east'};
const round = n => Number(n.toFixed(6));
const add = (p, delta) => p.map((x,i) => round(x+delta[i]));
const delta = (a,b) => a.map((x,i) => round(x-b[i]));
const horizontal = d => d.facing[1] !== 0;
export const slideKey = (layout,id) => (layout === FACTORY ? 'factory.' : 'compact.') + id;
const boxDistance = ([x,y],b) => Math.hypot(Math.max(0,b.x-x,x-b.x-b.w),Math.max(0,b.y-y,y-b.y-b.h));
const strip = (a,b,pad=.10) => ({x:Math.min(a[0],b[0])-pad,y:Math.min(a[1],b[1])-pad,
  w:Math.abs(a[0]-b[0])+pad*2,h:Math.abs(a[1]-b[1])+pad*2});

export function pathClearance(path,clear) {
  let least = Infinity;
  path.slice(1).forEach((b,i) => {
    const a = path[i], steps = Math.max(1,Math.ceil(distance(a,b)/.02));
    for (let j=0;j<=steps;j++) {
      const p = a.map((x,k) => x+(b[k]-x)*j/steps);
      least = Math.min(least,clear(p));
    }
  });
  return least;
}

function factoryWalls(factory, open) {
  const edges = [
    ...factory.zones.flatMap(({id,polygon}) => polygon.map((a,i) => ({id,a,b:polygon[(i+1)%polygon.length]}))),
    ...factory.galleries.flatMap(({x,y,w,h}) => {
      const polygon = [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
      return polygon.map((a,i) => ({id:'pipes',a,b:polygon[(i+1)%4]}));
    }),
    ...factory.partitions.map(([a,b]) => ({id:'security',a,b})),
  ];
  return edges.flatMap(({id,a,b}) => {
    const along = a[1]===b[1] ? 0 : 1;
    const lo = Math.min(a[along],b[along]), hi = Math.max(a[along],b[along]);
    const cuts = factory.portals.filter(p => open(p) && p.span.every(p => p[1-along] === a[1-along]))
      .map(({span}) => span.map(p => p[along]).sort((x,y) => x-y)).sort((x,y) => x[0]-y[0]);
    const point = value => along===0 ? [value,a[1]] : [a[0],value];
    const parts = [];
    let start = lo;
    for (const [l,h] of cuts) {
      if (h<=start || l>=hi) continue;
      if (l>start) parts.push({id,a:point(start),b:point(l)});
      start = Math.min(hi,h);
    }
    if (start<hi) parts.push({id,a:point(start),b:point(hi)});
    return parts;
  });
}

function within(point, polygon) {
  let inside = false;
  polygon.forEach(([x,y],i) => {
    const [a,b] = polygon[(i+1)%polygon.length];
    if ((y>point[1]) !== (b>point[1]) && point[0] < x+(a-x)*(point[1]-y)/(b-y)) inside = !inside;
  });
  return inside;
}

function roomPolygon(layout,room,plan,factory) {
  if (layout === FACTORY && room !== 'pipes') return factory.zones.find(z => z.id===room).polygon;
  const r = layout===COMPACT ? plan.rooms[room] : (() => {
    const {x,y,w,h} = factory.galleries[0];
    return {west:x,north:y,east:x+w,south:y+h};
  })();
  return [[r.west,r.north],[r.east,r.north],[r.east,r.south],[r.west,r.south]];
}

export function resolveDevices(source,layout,plan,baseline,geometry) {
  return source.layouts[layout].devices.map(d => {
    const axis = horizontal(d) ? 0 : 1;
    const movement = [0,0];
    movement[axis] = plan.intercomSlides?.[slideKey(layout,d.id)] ?? 0;
    let entry = [0,0];
    if (layout===COMPACT) {
      const room = plan.rooms[d.room], original = baseline.rooms[d.room];
      const edge = edgeNames[d.wall], start = axis===0 ? 'west' : 'north';
      movement[axis] += room[start]-original[start];
      movement[1-axis] = room[edge]-original[edge];
      entry = delta(geometry.aperture[d.approachFrom].p,d.path[0]);
    }
    if ([...movement,...entry].every(n => n===0)) return d;
    const path = d.path.map((p,i) => add(p,i<Math.max(2,d.path.length-3) ? entry : movement));
    return {...d,wallMark:add(d.wallMark,movement),face:add(d.face,movement),
      stand:add(d.stand,movement),approach:add(d.approach,movement),path,metres:round(length(path))};
  });
}

export function fixtureHull(device,fixture) {
  const {face,facing} = device;
  const center = add(face,facing.map(n => n*fixture.caseDepth/2));
  return rect(center,horizontal(device) ? fixture.width : fixture.caseDepth,
    horizontal(device) ? fixture.caseDepth : fixture.width);
}

export function measureLayout(source,layout,plan,baseline,factory,geometry=derive(plan,{truckRun:true})) {
  const devices = resolveDevices(source,layout,plan,baseline,geometry);
  const radius = source.fixture.testedBodyRadius;
  const hulls = devices.map(d => fixtureHull(d,source.fixture));
  const factoryMounts = layout===FACTORY ? factoryWalls(factory,() => true) : [];
  const staticBoxes = layout===FACTORY ? [
    ...factory.fixtures.filter(f => f.kind!=='drain').map(f => f.rect),
    ...factory.forgeHall.installations.map(f => f.rect),
    ...Object.values(factory.roomObjects).flat().filter(f => typeof f==='object'),
  ] : [];
  const {truck,...emptyObjects} = geometry.obj;
  const compactClear = floorClearance({...geometry,obj:emptyObjects});
  const withHulls = clear => p => Math.min(clear(p),...hulls.map(box => boxDistance(p,box)));
  const emptyClear = withHulls(compactClear);

  const measured = devices.map(d => {
    const axis = horizontal(d) ? 0 : 1;
    const at = d.wallMark[axis], fixed = d.wallMark[1-axis];
    const half = source.fixture.width/2;
    const mounts = layout===FACTORY ? factoryMounts : geometry.walls.filter(w => w.edge===edgeNames[d.wall]);
    const mounted = mounts.some(w => w.id===d.room && w.a[1-axis]===fixed && w.b[1-axis]===fixed &&
      at-half>=Math.min(w.a[axis],w.b[axis]) && at+half<=Math.max(w.a[axis],w.b[axis]));
    const region = roomPolygon(layout,d.room,plan,factory);
    const inRoom = p => within(p,region);
    // A locked portal is available only to measure its own conditional approach.
    const portal = factory.portals.find(p => p.id===d.approachFrom);
    const walls = layout===FACTORY ? factoryWalls(factory,p => p.initialAccess==='open' || p.id===d.approachFrom) : [];
    const blockers = walls.map(({a,b}) => strip(a,b)).concat(staticBoxes);
    const clear = layout===COMPACT ? emptyClear : withHulls(p => Math.min(...blockers.map(b => boxDistance(p,b))));
    const clearance = pathClearance(d.path,clear);
    const issues = [];
    if (!mounted) issues.push('The 0.46 m case must fit on a solid wall segment, clear of door openings.');
    if (![d.face,d.stand,d.approach].every(inRoom) || d.path.slice(1).some(p => !inRoom(p)))
      issues.push('The face, stance and approach must stay inside the assigned room.');
    if (clearance<radius-1e-7) issues.push('The walking or turning envelope hits floor geometry.');
    if (distance(d.stand,d.face) > source.fixture.stanceOffsetFromFace+.0001)
      issues.push('The call plate is out of reach.');
    return {...d,clearance,access:layout===COMPACT ? 'floor staging' : portal?.initialAccess,
      inRoom,issues};
  });
  return {devices:measured,hulls,geometry,emptyClear};
}

export function atContact(device,p,heading) {
  return !device.issues.length && device.inRoom(p) && distance(p,device.stand)<=.08 &&
    heading[0]*device.facing[0]+heading[1]*device.facing[1]>=.98;
}

// Intersect a 3D sight segment with solid plan footprints and their heights.
function blocksSight(a,b,{x,y,w,h,z}) {
  let first = 0, last = 1;
  for (const [axis,lo,hi] of [[0,x,x+w],[1,y,y+h],[2,0,z]]) {
    const change = b[axis]-a[axis];
    if (Math.abs(change)<1e-8) {
      if (a[axis]<lo || a[axis]>hi) return false;
    } else {
      const near = (lo-a[axis])/change, far = (hi-a[axis])/change;
      first = Math.max(first,Math.min(near,far));
      last = Math.min(last,Math.max(near,far));
      if (first>last) return false;
    }
  }
  return true;
}

export function stageDayOne(source,layout,plan) {
  const {dayOne,fixture} = source;
  const d = layout.geometry;
  const device = layout.devices.find(item => item.id===dayOne.device);
  const {stiletto,arrival,order,deskDialogue} = dayOne;
  const {inspection,forgeGate,unload} = d.aperture;
  const {intake,truck,wash,bridge} = d.obj;
  const {north,west,east} = plan.rooms.forge;
  const bob = {...dayOne.bob,stand:add([wash.x,wash.y],[wash.w*dayOne.bob.eastFraction,-wash.h/2-dayOne.bob.apronGap])};
  const entry = [plus(stiletto.start,west,north),...stiletto.approach.slice(1,-2).map(p=>plus(p,west,north)),
    device.approach,device.stand];
  const desk = {
    sam:plus(inspection.p,0,-1.05), start:plus(inspection.p,0,-2.35),
    limen:plus(inspection.p,1.75,-1.12), jo:plus(inspection.p,0,-4.5),
    surface:rect(plus(inspection.p,.84,-1.1),.64,1.34),
  };
  desk.card = plus(inspection.p,.84,-1.68);
  const intakeShelf = [intake.x,intake.y-intake.h/2];
  const intakeStop = [intake.x-Math.min(1.40,intake.w*.65),intakeShelf[1]-1.075];
  const orderPath = [plus(device.stand,1.15,1.04),plus(device.stand,-1.25,1.68)];
  const paths = {
    approach:entry, 'desk-approach':[desk.start,desk.sam],
    'walk-boom':[desk.sam,inspection.p], 'walk-door':[inspection.p,forgeGate.p],
    'conveyor-entry':[forgeGate.p,plus(forgeGate.p,0,1.7),orderPath[0]],
    order:orderPath,
    intake:[orderPath[1],plus(orderPath[1],-.25,.31),[intake.x,intakeShelf[1]-.845],intakeStop],
  };
  const issues = [...device.issues];
  if (!entry.every(device.inRoom)) issues.push('The intercom approach must stay inside Conveyor.');
  const radius = fixture.testedBodyRadius, workerRadius = .38;
  const deskClear = p => Math.min(layout.emptyClear(p),boxDistance(p,desk.surface));
  const clearance = Object.fromEntries(Object.entries(paths).map(([key,path]) => [key,pathClearance(path,deskClear)]));
  for (const [key,value] of Object.entries(clearance)) if (value<(key==='approach'?radius:workerRadius)-1e-7)
    issues.push(key+' walk crosses a hull, threshold or rail.');
  const inSecurity = ([x,y]) => {
    const room = plan.rooms.security;
    return x>room.west && x<room.east && y>room.north && y<inspection.fixed;
  };
  if (![desk.start,desk.sam,desk.limen,desk.jo,[desk.surface.x,desk.surface.y],
    [desk.surface.x+desk.surface.w,desk.surface.y+desk.surface.h]].every(inSecurity) ||
    [desk.limen,desk.jo].some(p=>deskClear(p)<workerRadius) ||
    pathClearance(paths['desk-approach'],p=>distance(p,desk.jo))<2*workerRadius)
    issues.push('Security desk and queue need clear space on the unchecked side.');
  if ([...paths['conveyor-entry'].slice(1),...paths.order,...paths.intake].some(([x,y]) =>
    x<=west || x>=east || y<=north || y>=plan.rooms.forge.south))
    issues.push('The pass and Intake approach must stay inside Conveyor.');
  clearance.bob = layout.emptyClear(bob.stand);
  if (clearance.bob<workerRadius || bob.stand[0]<west || bob.stand[1]<=north)
    issues.push('bob’s north Wash stance is blocked.');

  const reverseDistance = arrival.reverseDistanceM;
  const halfTruckWidth = TRUCK_TIRE.across*truck.h+TRUCK_TIRE.width/2;
  const rear = Math.min(-truck.w/2,TRUCK_TIRE.along[0]*truck.w-TRUCK_TIRE.length/2);
  const front = Math.max(truck.w/2,TRUCK_TIRE.along[1]*truck.w+TRUCK_TIRE.length/2);
  const sweep = {x:truck.x+rear-reverseDistance,y:truck.y-halfTruckWidth,
    w:front-rear+reverseDistance,h:2*halfTruckWidth};
  const maxX = sweep.x+sweep.w;
  const obstructs = b => sweep.x<b.x+b.w && maxX>b.x && sweep.y<b.y+b.h && sweep.y+sweep.h>b.y;
  const walls = d.walls.map(({a,b}) => ({...strip(a,b),z:Infinity}));
  const solids = Object.entries(d.obj).filter(([id,o]) => id!=='truck' && o.height>0)
    .map(([,o]) => ({...rect([o.x,o.y],o.w,o.h),z:o.height}));
  if (Math.abs(maxX-unload.fixed)>.001 || Math.abs(truck.y-unload.at)+halfTruckWidth+.10>unload.width/2 ||
      [...walls,...solids,...layout.hulls].some(obstructs))
    issues.push('Truck sweep does not clear the open west shutter and floor.');
  clearance.truckWatcher = boxDistance(device.stand,sweep);
  clearance.truckSam = pathClearance(paths.intake,p=>boxDistance(p,sweep));
  if (clearance.truckWatcher<radius || clearance.truckSam<workerRadius)
    issues.push('The watcher or Intake walk crowds the truck envelope.');

  const sight = [...walls,...solids,...layout.hulls.map(h=>({...h,z:fixture.plateCentreZ+fixture.height/2})),
    {...rect([bridge.x,bridge.y],bridge.w,bridge.h),z:bridge.underside+bridge.slab}];
  const eye = [...device.stand,1.53];
  const clearRay = (a,b) => sight.every(obstacle=>!blocksSight(a,b,obstacle));
  // Try points along the unloading end of the visible bed, from its north edge inward.
  const targets = [-.38,-.25,-.12,0,.12,.25,.38].map(fraction =>
    [truck.x+truck.w*.47,truck.y+truck.h*fraction,Math.min(truck.height,1.62)]);
  const offsets = Array.from({length:63},(_,i)=>-reverseDistance*(1-i/62));
  const truckSight = targets.filter(target=>clearRay(eye,target)).map(target=>({
    eye,target,firstOffsetM:offsets[offsets.findLastIndex(offset=>!clearRay(eye,[target[0]+offset,target[1],target[2]]))+1],
  })).sort((a,b)=>a.firstOffsetM-b.firstOffsetM)[0];
  if (!truckSight || truckSight.firstOffsetM>-.4)
    issues.push('No clear visor-height view of the approaching bed and the dock from the panel.');

  const passLength = length(orderPath);
  const passSamples = Array.from({length:51},(_,i)=>sample(orderPath,passLength*i/50).p);
  const passDistances = passSamples.map(p=>distance(p,device.stand));
  const pass = {from:orderPath[0],to:orderPath[1],distanceM:passDistances[0],
    closestM:Math.min(...passDistances),maxM:Math.max(...passDistances),
    clear:passSamples.every(p=>clearRay(eye,[...p,1.14]))};
  clearance.passing = pathClearance([...paths['conveyor-entry'],...orderPath.slice(1),...paths.intake.slice(1)],
    p=>distance(p,device.stand));
  if (!pass.clear || pass.maxM>order.rangeM || clearance.passing<radius+workerRadius)
    issues.push('sam needs a clear, in-range pass outside STILETTO’s standing envelope.');
  return {device,stiletto:{...stiletto,start:entry[0]},bob,paths,desk,arrival,deskDialogue,order,pass,
    truckSight,reverseDistance,sweep,intakeShelf,inspection:inspection.p,threshold:forgeGate.p,clearance,issues};
}

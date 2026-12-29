import {beltPose, distance, floorClearance, length, plus} from '../../../../../docs/loopforge/game-design/level-design-studio/model.mjs';
import {tuning} from './run-tuning.mjs';

const HUMAN = .38;
const LOADED = .51;
const STRIDE = .32;
export const mix = (a,b,t) => a.map((x,i) => x+(b[i]-x)*Math.min(1,Math.max(0,t)));

function clearSegment(clear,a,b,radius) {
  const steps = Math.max(1,Math.ceil(distance(a,b)/.09));
  for (let n=0;n<=steps;n++) if (clear(mix(a,b,n/steps)) < radius-1e-7) return false;
  return true;
}

export function walkable(d,path,radius = HUMAN) {
  const clear = floorClearance(d);
  return path.slice(1).every((p,i) => clearSegment(clear,path[i],p,radius));
}

class Queue {
  items = [];
  push(entry) {
    const items = this.items;
    let i = items.push(entry)-1;
    while (i > 0) {
      const parent = (i-1)>>1;
      if (items[parent][0] <= entry[0]) break;
      items[i] = items[parent];
      i = parent;
    }
    items[i] = entry;
  }
  pop() {
    const items = this.items;
    const first = items[0], last = items.pop();
    if (items.length) {
      let i = 0;
      while (i*2+1 < items.length) {
        let child = i*2+1;
        if (items[child+1]?.[0] < items[child][0]) child++;
        if (last[0] <= items[child][0]) break;
        items[i] = items[child];
        i = child;
      }
      items[i] = last;
    }
    return first;
  }
}

function router(d) {
  const clear = floorClearance(d);
  const {bridge} = d.obj;
  const crossing = [plus(d.bridgeWalk[1],0,-bridge.northLanding-.55),...d.bridgeWalk,
    plus(d.bridgeWalk.at(-2),0,bridge.southLanding+.55)];
  const bounds = {
    left:Math.min(d.aperture.unload.fixed,d.aperture.theatreDoor.fixed)-.1,
    right:d.aperture.quotaDoor.fixed,
    north:Math.min(d.aperture.forgeGate.fixed-.1,...d.walls.filter(w => w.id === 'theatre').map(w => Math.min(w.a[1],w.b[1]))),
    south:Math.max(...d.walls.map(w => Math.max(w.a[1],w.b[1]))),
  };
  const cols = Math.ceil((bounds.right-bounds.left)/STRIDE)+1;
  const rows = Math.ceil((bounds.south-bounds.north)/STRIDE)+1;
  if (cols*rows > 75000) throw Error('Working floor is too large to measure.');
  const point = id => [bounds.left+(id%cols)*STRIDE,bounds.north+Math.floor(id/cols)*STRIDE];
  const grid = new Map();
  const gridClear = id => {
    if (!grid.has(id)) grid.set(id,clear(point(id)));
    return grid.get(id);
  };
  const cache = new Map();
  function flat(from,to,radius) {
    if (clearSegment(clear,from,to,radius)) return [from,to];
    const key = [from,to,radius].join('|');
    if (cache.has(key)) return cache.get(key);
    const adjacent = p => {
      const x = Math.round((p[0]-bounds.left)/STRIDE);
      const y = Math.round((p[1]-bounds.north)/STRIDE);
      const found = [];
      for (let a=x-2;a<=x+2;a++) for (let b=y-2;b<=y+2;b++) {
        const id = b*cols+a;
        if (a>=0 && a<cols && b>=0 && b<rows && gridClear(id)>=radius &&
            clearSegment(clear,p,point(id),radius)) found.push(id);
      }
      return found;
    };
    const ends = new Set(adjacent(to));
    const frontier = new Queue(), seen = new Map(), parents = new Map();
    if (ends.size) for (const id of adjacent(from)) {
      const cost = distance(from,point(id));
      seen.set(id,cost);
      frontier.push([cost+distance(point(id),to),id,cost]);
    }
    let path = null;
    while (frontier.items.length) {
      const [,id,cost] = frontier.pop();
      if (cost !== seen.get(id)) continue;
      const start = point(id);
      if (ends.has(id)) {
        const raw = [to,start];
        let parent = parents.get(id);
        while (parent !== undefined) {
          raw.push(point(parent));
          parent = parents.get(parent);
        }
        raw.push(from);
        raw.reverse();
        path = [from];
        for (let i=0;i<raw.length-1;) {
          let j = raw.length-1;
          while (j>i+1 && !clearSegment(clear,raw[i],raw[j],radius)) j--;
          path.push(raw[j]);
          i = j;
        }
        break;
      }
      for (const dx of [-1,0,1]) for (const dy of [-1,0,1]) {
        const x = id%cols+dx, next = id+dy*cols+dx;
        const price = cost+Math.hypot(dx,dy)*STRIDE;
        if (x<0 || x>=cols || next<0 || next>=cols*rows || price>=(seen.get(next) ?? Infinity) ||
            gridClear(next)<radius || !clearSegment(clear,start,point(next),radius)) continue;
        seen.set(next,price);
        parents.set(next,id);
        frontier.push([price+distance(point(next),to),next,price]);
      }
    }
    if (path) cache.set([to,from,radius].join('|'),[...path].reverse());
    cache.set(key,path);
    return path;
  }
  function route(from,to,loaded = false,bridgeOnly = false) {
    const radius = loaded ? LOADED : HUMAN;
    const plain = bridgeOnly ? null : flat(from,to,radius);
    if (plain) return {points:plain,bridge:[]};
    const bridgeIndex = crossing.findIndex(p => distance(p,from)<.01);
    const fromNorth = bridgeIndex>=0 ? to[1]>d.belt.entry[1] : from[1]<d.belt.entry[1];
    const walk = fromNorth ? crossing : [...crossing].reverse();
    const connector = (from,to) => {
      const direct = flat(from,to,radius);
      if (direct) return direct;
      for (const delta of [-1,1]) {
        const shoulder = plus(to,delta*(bridge.w/2+.72),0);
        const first = flat(from,shoulder,radius);
        if (first && clearSegment(clear,shoulder,to,radius)) return [...first,to];
      }
      return null;
    };
    const onBridge = walk.findIndex(p => distance(p,from)<.01);
    const a = onBridge>=0 ? [from] : connector(from,walk[0]);
    const b = connector(to,walk.at(-1))?.toReversed();
    if (!a || !b) return null;
    const first = Math.max(0,onBridge);
    const marks = walk.slice(first+1);
    return {points:[...a,...marks,...b.slice(1)],bridge:[a.length,a.length+marks.length-1],
      bridgeOffset:first};
  }
  return {route,clear,crossing};
}

export function motion(path,strength,loaded,bridge) {
  const speed = loaded ? tuning.carry*(.64+.36*strength) : tuning.walk;
  const distances = path.points.slice(1).map((p,i) => distance(p,path.points[i]));
  const height = bridge.underside+bridge.slab;
  const times = distances.map((m,i) => {
    if (!path.bridge.length || i+1<path.bridge[0] || i+1>path.bridge[1]) return m/speed;
    const step = i+1-path.bridge[0]+(path.bridgeOffset??0);
    const sloped = step===2 || step===4;
    return (sloped ? Math.hypot(m,height) : m)/Math.min(speed,tuning.stairs*(loaded ? .80 : 1));
  });
  return {...path,distances,times,metres:length(path.points),seconds:times.reduce((a,b) => a+b,0)};
}

const contact = (o,x,y,side,offset=.66) => ({p:[x,y],foot:[x,o.y+side*(o.h/2+offset)]});
const north = (o,x,y,offset) => contact(o,x,y,-1,offset);
const south = (o,x,y,offset) => contact(o,x,y,1,offset);

export function intakeStacks(intake) {
  return [-1,1].flatMap(side => [-1,1].map(column => {
    const x = intake.x+column*intake.w/4, y = intake.y+side*intake.h/4;
    return (side<0 ? north : south)(intake,x,y,.62);
  }));
}

export function workingFaces({prepA,prepB,wash,discard}) {
  return {
    prep:[north(prepA,prepA.x,prepA.y),south(prepB,prepB.x,prepB.y)],
    washPlaces:[-.20,.055,.32].map(k => north(wash,wash.x+k*wash.w,wash.y-wash.h/2+.43,.65)),
    discardFace:south(discard,discard.x,discard.y),
  };
}

export function truckGeometry(d) {
  const nav = router(d);
  const {intake,ready,discard,rack,truck,bridge} = d.obj;
  const stacks = intakeStacks(intake);
  const {prep,washPlaces,discardFace} = workingFaces(d.obj);
  const shelves = stacks.flatMap(({p,foot},stack) =>
    [0,1].map(tier => ({p,display:plus(p,0,tier ? -.24 : .15),put:foot,take:foot,stack,tier,height:intake.height*(tier ? .83 : .38)})));
  const stock = [-.23,.23].map(k => {
    const x = ready.x+k*ready.w;
    return {...north(ready,x,ready.y),take:south(ready,x,ready.y).foot};
  });
  const discardSeats = [-.29,0,.29].map(x => [discard.x+x*discard.w,discard.y+discard.h*.12]);
  const [sill,y] = d.truckEnd;
  const lane = y-truck.h*.39;
  const bed = [-.09,.10,.29,.48].map(k => [truck.x+k*truck.w-.28,y]);
  const bedFeet = bed.map(p => [p[0],lane]);
  const sillFoot = [sill-.13,lane];
  const clearTruck = [sill+.54,lane];
  const park = [[sill+.57,y-1.82],[sill+1.35,y-2.02]];
  const lineMark = (x,side) => {
    const mark = x-d.belt.start[0];
    const p = [x,d.belt.start[1]];
    return {mark,p,foot:plus(p,0,side*(d.belt.width/2+d.infeed.stanceClearance-.11))};
  };
  const load = lineMark(d.infeed.load[0],-1);
  const dirty = lineMark(d.infeed.dirty,1);
  dirty.last = dirty.mark+Math.sqrt(Math.max(0,tuning.reach**2-distance(dirty.p,dirty.foot)**2));
  const clean = lineMark(d.infeed.clean,1);
  const recovery = [];
  for (const yOffset of [1.75,2.22,2.70]) {
    const mark = d.belt.press - yOffset;
    if (mark <= d.belt.turnEnd+.1) continue;
    const p = beltPose(d.belt,mark).p;
    const foot = plus(p,-1.28,0);
    if (nav.clear(foot)>=LOADED) recovery.push({mark,p,foot});
  }
  recovery.push(lineMark(d.belt.entry[0]-.55,-1),lineMark(bridge.x+bridge.w/2+1.03,-1));
  const slots = d.rackSlots.map(p => ({p,foot:[rack.x+rack.w/2+.85,p[1]]}));
  const firstShelf = nav.route(clearTruck,shelves[0].put,true);
  const workFeet = [...stacks,...prep,discardFace,load,...stock].map(s => s.foot).concat(stock.map(s=>s.take),[clearTruck]);
  const idle = [[5.9,2.0],[6.25,4.65],[5.77,5.68],[3.0,7.30],[3.1,8.50],[.75,7.85]]
    .map(([x,y]) => plus(d.aperture.unload.p,x,y-4.7))
    .filter(p => nav.clear(p)>=HUMAN && workFeet.every(foot => distance(foot,p)>=.85));
  const routes = {
    'truck tray to shelf':firstShelf && {points:[bedFeet[0],sillFoot,...firstShelf.points],bridge:[]},
    'waiting to Prep A':nav.route(shelves[0].take,prep[0].foot,true),
    'waiting to Prep B':nav.route(shelves[7].take,prep[1].foot,true),
    'Prep A to ready':nav.route(prep[0].foot,stock[0].foot,true),
    'Prep B to ready':nav.route(prep[1].foot,stock[0].foot,true),
    'ready to rollers':nav.route(stock[0].take,load.foot,true),
    'dirty pickup to Wash':nav.route(dirty.foot,washPlaces[0].foot,true),
    'Wash to clean re-entry':nav.route(washPlaces[2].foot,clean.foot,true),
    'empty return to dirty pickup':nav.route(clean.foot,dirty.foot),
    'bridge recovery approach':nav.route(dirty.foot,recovery[0].foot,false,true),
    'bridge recovery carry':nav.route(recovery[0].foot,washPlaces[0].foot,true,true),
    'rack to Logistics':{points:d.toLogistics,bridge:[]},
    'rack to Theatre':{points:d.toTheatre,bridge:[]},
    'Theatre to cradle':{points:d.toCradle,bridge:[]},
    'cradle to Logistics':{points:d.conditioned,bridge:[]},
  };
  const vision = floorClearance(d,{vision:true});
  const elevatedVision = floorClearance(d,{vision:'elevated'});
  return {nav,routes,stacks,shelves,prep,stock,washPlaces,discardFace,discardSeats,idle,bed,bedFeet,sillFoot,clearTruck,park,
    load,dirty,clean,recovery,slots,vision,waitSeat:d.waiting,
    canSee:(a,b,elevation=0) => distance(a,b)<=tuning.sight && clearSegment(elevation>1 ? elevatedVision : vision,a,b,.025),
    canHear:(a,b) => distance(a,b)<=tuning.hearing && clearSegment(vision,a,b,.025)};
}

export function checkWorkingFloor(d,g) {
  for (const [name,path] of Object.entries(g.routes)) if (!path) throw Error('No clear route for '+name+'.');
  const paths = [
    ...g.shelves.map(s => ['Shelf loading',g.nav.route(g.clearTruck,s.put,true)]),
    ...g.shelves.flatMap(s => g.prep.map(p => ['Shelf to prep',g.nav.route(s.take,p.foot,true)])),
    ...g.prep.flatMap(p => [
      ['Prep to discard',g.nav.route(p.foot,g.discardFace.foot,true)],
      ...g.stock.map(s => ['Prep to ready',g.nav.route(p.foot,s.foot,true)]),
    ]),
    ...g.stock.map(s => ['Ready rack to rollers',g.nav.route(s.take,g.load.foot,true)]),
    ...g.washPlaces.flatMap(p => [
      ['Dirty pickup to basin',g.nav.route(g.dirty.foot,p.foot,true)],
      ['Basin to clean return',g.nav.route(p.foot,g.clean.foot,true)],
    ]),
  ];
  const issue = paths.find(([,path]) => !path);
  if (issue) throw Error('No clear route for '+issue[0]+'.');
  if ([g.load,g.dirty,g.clean].some(mark => distance(mark.p,mark.foot)>tuning.reach))
    throw Error('The load, dirty pickup or clean return mark is beyond reach.');
  if (g.shelves.some(s => distance(s.p,s.take)>tuning.reach || distance(s.p,s.put)>tuning.reach) ||
      [...g.prep,...g.stock,...g.washPlaces,g.discardFace].some(f => distance(f.p,f.foot)>tuning.reach) ||
      g.stock.some(s => distance(s.p,s.take)>tuning.reach))
    throw Error('A tray is outside its working face reach.');
  if (g.discardSeats.some(p => distance(p,g.discardFace.foot)>tuning.reach))
    throw Error('A waste position is outside the discard working face reach.');
  if (Math.abs(g.clearTruck[1]-d.aperture.unload.at)+LOADED+.10 > d.aperture.unload.width/2)
    throw Error('The loaded truck lane misses the west shutter.');
}

import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {beltPose,conflicts,derive,distance} from './model.mjs';
import {walkable} from './run-geometry.mjs';
import {TruckRun,takes,ticks,tuning,windows} from '../../../../apps/lab/engine/tools/authoring/truck-run.mjs';

const plan = JSON.parse(readFileSync(new URL('./plan.json',import.meta.url)));
const liveFloor = plan => derive(plan,{truckRun:true});
const floor = liveFloor(plan);
const normal = () => new TruckRun(floor);
const events = (r,event,id) => r.events.filter(e => e.event===event && (id===undefined || e.id===id));
const one = (r,event,id) => {
  const found = events(r,event,id);
  assert.equal(found.length,1,event+' '+id);
  return found[0];
};
const close = (a,b) => assert(Math.abs(a-b)<1e-7,a+' vs '+b);

function invariant(run) {
  const {s} = run;
  assert.equal(s.pieces.length,new Set(s.pieces.map(p => p.id)).size);
  const active = Object.values(s.crew);
  assert(active.filter(a => a.job?.type==='unload' || a.bed).length<=2);
  assert(active.filter(a => a.job?.type==='load').length<=1);
  const places = {shelves:'shelf',prep:'prep',ready:'ready',wash:'wash',slots:'rack'};
  const found = new Set();
  const enter = (id,owner) => {
    if (!id) return;
    assert(!found.has(id),'Duplicated physical place for '+id);
    assert.equal(run.piece(id).owner,owner);
    found.add(id);
  };
  for (const [stack] of run.g.stacks.entries()) {
    const bottom = s.shelves[stack*2], top = s.shelves[stack*2+1];
    assert(!top || bottom,'A stack has a gap');
    const reserved = s.reservations['stack:'+stack];
    if (reserved) {
      const actor = s.crew[reserved], slot = actor.job.shelf, piece = run.piece(actor.job.id);
      assert.equal(run.g.shelves[slot].stack,stack);
      assert.equal(piece.claim,reserved);
      if (actor.job.type==='prep') assert.equal(piece.id,top??bottom);
      if (actor.job.type==='unload') assert.equal(slot,stack*2+(bottom ? 1 : 0));
    }
  }
  for (const [where,owner] of Object.entries(places)) s[where].forEach(id => enter(id,owner));
  enter(s.cradle,'cradle');
  enter(s.waiting,'theatre-wait');
  active.forEach(a => enter(a.cargo,a.id));
  for (const [key,id] of Object.entries(s.reservations)) assert(s.crew[id].job?.keys.includes(key),key+' leak');
  const line = s.pieces.filter(p => ['belt','press'].includes(p.owner)).sort((a,b) => a.metres-b.metres);
  for (let i=1;i<line.length;i++) assert(line[i].metres-line[i-1].metres>=tuning.spacing-1e-7);
  for (const p of s.pieces) {
    if (p.claim) assert.equal(s.crew[p.claim].job?.id,p.id);
    if (p.received) assert(p.washed && p.finished);
  }
  const c = run.counts();
  assert.equal(c.discarded,c.looseWaste+c.processedWaste);
  assert.equal(c.tracked,c.delivered+c.inFlight+Object.values(c.losses).reduce((a,b)=>a+b,0));
}

function advance(r,seconds,each=()=>{}) {
  const end = ticks(seconds);
  while (r.tick<end) {
    const before = r.s.on ? null : new Map(r.pieces.filter(p => p.owner==='belt').map(p=>[p.id,p.metres]));
    r.step();
    if (before && !r.s.on) for (const [id,m] of before) if (r.piece(id).owner==='belt') close(r.piece(id).metres,m);
    each(r);
    if (r.tick%10===0) invariant(r);
  }
  return r;
}

function ordinary(trucks,seconds) {
  const r = normal();
  assert.equal(r.s.truck,null);
  assert(r.callTruck());
  assert(!r.callTruck());
  let departures = 0, truckStockAtFull = false, blockedPrep = false, twoPrep = false, saturated = false;
  advance(r,seconds,() => {
    if (r.s.truck?.phase==='departing') {
      departures++;
      assert(!r.callTruck());
      assert(!Object.values(r.actors).some(a=>a.bed));
    }
    if (r.s.truck?.phase==='docked' && r.s.shelves.every(Boolean) &&
      r.s.truck.ids.some(id=>r.piece(id).owner==='truck')) truckStockAtFull = true;
    const prepWorkers = Object.values(r.actors).filter(a=>a.task?.phase==='prep-work');
    if (prepWorkers.length===2) twoPrep = true;
    if (r.s.ready.every(Boolean) && Object.values(r.actors).some(a=>a.job?.phases[0]==='prep-output')) blockedPrep = true;
    if (r.s.ready.every(Boolean) && r.s.shelves.every(Boolean)) saturated = true;
    if (!r.s.truck && r.s.trucks<trucks) assert(r.callTruck());
  });
  assert(departures>0 && twoPrep);
  return {r,truckStockAtFull,blockedPrep,saturated};
}

const two = ordinary(2,245).r;
const stats = two.counts();
assert.equal(stats.admitted,8);
assert.equal(stats.inFlight,0);
assert.equal(stats.delivered,6);
assert.deepEqual(events(two,'gate-call').map(e=>e.time),[0,events(two,'gate-clear')[0].time]);
assert(events(two,'truck-board').length>=8 && events(two,'truck-egress').length>=8);
assert.equal(events(two,'discard').filter(e=>e.cause==='bad-arrival').length,1);
assert.equal(events(two,'discard').filter(e=>e.cause==='botched-prep').length,1);
assert.equal(one(two,'start-contact').actor,'kit');
for (const p of two.pieces.filter(p=>p.received)) {
  const door = events(two,'door-crossing',p.id).find(e=>e.door==='logisticsDoor' && e.loaded);
  const lift = one(two,'slots-clear',p.id), receipt = one(two,'logistics-receipt',p.id);
  assert(lift.tick<door.tick && door.tick<receipt.tick);
  assert.equal(receipt.actor,'ed');
}
assert.equal(two.readable(),ordinary(2,245).r.readable());
assert.deepEqual(two.trace(),ordinary(2,245).r.trace());

function matched(a,b,difference) {
  const left = new TruckRun(floor,a), right = new TruckRun(floor,b);
  const x = left.snapshot(), y = right.snapshot();
  assert.notEqual(x[difference],y[difference]);
  delete x[difference]; delete y[difference];
  assert.deepEqual(x,y);
  return [left,right];
}

const [slow,fast] = matched('dirty-slow','dirty-fast','speed');
for (const r of [slow,fast]) {
  advance(r,windows[r.take]);
  assert(events(r,'bridge-in',1)[0].tick<events(r,'bridge-out',1)[0].tick);
  assert(events(r,'bridge-out',1)[0].tick<events(r,'drive-pass',1)[0].tick);
}
assert.equal(one(slow,'intercept',1).actor,'kit');
assert(one(slow,'wash-ready',1).tick<one(slow,'logistics-receipt',1).tick);
assert(events(slow,'walk-start',1).some(e=>e.actor==='kit' && e.loaded && e.bridge.length));
assert.equal(one(fast,'press-damage',1).actor,'max');
assert.equal(fast.piece(1).loss,'dirty-pressed');
assert.equal(fast.counts().pressDamage,1);
assert(!fast.piece(1).racked);
assert.equal(events(fast,'intercept',1).length,0);
assert(one(fast,'follow-up-walk',1).tick<one(fast,'press-damage',1).tick);

const dirtyStop = advance(new TruckRun(floor,'dirty-stop'),155);
assert.equal(one(dirtyStop,'stop-contact').reason,'observed dirty stock');
assert(one(dirtyStop,'stop-contact').tick<one(dirtyStop,'intercept',1).tick);
assert(one(dirtyStop,'intercept',1).tick<one(dirtyStop,'restart-contact').tick);
assert(one(dirtyStop,'restart-contact').tick<one(dirtyStop,'logistics-receipt',1).tick);

const [early,late] = matched('rack-early','rack-late','pickerAt');
for (const r of [early,late]) {
  assert.equal(r.counts().onRack,3);
  assert.equal(r.counts().delivered,0);
  advance(r,windows[r.take]);
}
assert(one(early,'slots-clear',1).tick<one(early,'slot-seated',4).tick);
assert(one(late,'rack-full-loss',4).tick<one(late,'slots-clear',1).tick);
assert.equal(early.counts().delivered,4);
assert.equal(late.counts().delivered,3);
assert.equal(late.counts().pressDamage,0);
assert.equal(late.piece(4).loss,'rack-full');

const stop = advance(new TruckRun(floor,'rack-stop'),90);
assert.equal(stop.counts().delivered,4);
assert(one(stop,'stop-request').tick<one(stop,'stop-contact').tick);
assert(one(stop,'slots-clear',1).tick<one(stop,'restart-contact').tick);
assert.deepEqual(one(stop,'stop-contact').p,floor.cp.driveControl.foot);
assert.deepEqual(one(stop,'restart-contact').p,floor.cp.driveControl.foot);
const breakdown = advance(new TruckRun(floor,'breakdown'),78);
assert(one(breakdown,'drive-breakdown').tick<one(breakdown,'restart-contact').tick);

const order = advance(new TruckRun(floor,'order'),104);
const heard = one(order,'retrieval-order',1);
assert(heard.heard);
assert.equal(heard.suspect,'jo');
assert.match(heard.cause,/wash worker/);
assert.equal(one(order,'retrieval-response',1).basis,'heard order');
assert.equal(one(order,'intercept',1).actor,heard.recipient);
assert(one(order,'intercept',1).tick<one(order,'logistics-receipt',1).tick);

const blades = advance(new TruckRun(floor,'blades'),104);
assert.equal(one(blades,'blade-cutoff',1).actor,'STILETTO');
assert(!events(blades,'walk-start',1).some(e=>e.actor==='STILETTO' && e.loaded));
assert(events(blades,'custody',1).some(e=>e.from==='cutoff' && e.to==='kit'));
assert(one(blades,'blade-cutoff',1).tick<one(blades,'logistics-receipt',1).tick);

const wash = advance(new TruckRun(floor,'wash'),155);
assert.deepEqual(events(wash,'wash-ready').slice(0,3).map(e=>e.time),[1.4,9,15]);
assert(events(wash,'dirty-past-wash').length>0);
const intake = advance(new TruckRun(floor,'intake'),260);
assert(events(intake,'prep-start').some(e=>e.face===2));
assert(events(intake,'discard').some(e=>e.cause==='bad-arrival') && events(intake,'discard').some(e=>e.cause==='botched-prep'));
const theatre = advance(new TruckRun(floor,'theatre'),340);
assert.equal(theatre.counts().delivered,5);
for (const id of [1,2,3,4]) {
  assert(events(theatre,'door-crossing',id).some(e=>e.door==='theatreDoor' && e.loaded));
  assert(events(theatre,'door-crossing',id).some(e=>e.door==='southDoor' && e.loaded));
  assert(one(theatre,'theatre-receipt',id).tick<one(theatre,'logistics-receipt',id).tick);
}
assert(events(theatre,'cradle-wait').length>=1);
const weekly = new TruckRun(floor,'week2');
assert.equal(weekly.s.truck,null);
weekly.callTruck();
advance(weekly,540,() => { if (!weekly.s.truck && weekly.s.trucks===1) weekly.callTruck(); });
assert.equal(weekly.counts().delivered,6);
assert(events(weekly,'door-crossing').some(e=>e.door==='southDoor' && e.loaded));
assert(events(weekly,'cradle-wait').length>=1);

// Held ready stock stays at its own wash place until a lift. A returning tray waits for a real moving gap.
const gap = new TruckRun(floor,'wash');
const blocker = gap.add('belt',gap.g.clean.p,{metres:gap.g.clean.mark-.50,prep:'sound',washed:true});
gap.s.speed = tuning.speeds[0];
gap.piece(3).due = 1;
gap.actors.bob.p = gap.g.washPlaces[2].foot;
advance(gap,35);
assert(events(gap,'belt-space-wait',3).length);
assert(one(gap,'clean-return',3).tick>events(gap,'belt-space-wait',3)[0].tick);
assert(gap.piece(blocker).metres>=gap.g.clean.mark+tuning.spacing);

// The same live tray sees the dial change next tick, independent of an in-progress prep or wash clock.
const dial = new TruckRun(floor,'wash');
dial.step();
const dialPiece = dial.piece(4), at = dialPiece.metres, due = dial.piece(2).due;
assert(dial.setSpeed(1.45));
assert(!dial.setSpeed(0));
dial.step();
close(dialPiece.metres-at,1.45/20);
assert.equal(dial.piece(2).due,due);
const continuous = new TruckRun(floor,'rack-early');
const moving = continuous.add('belt',[11,10.25],{metres:floor.belt.coupling.x-floor.belt.start[0]-.4,washed:true});
for(let i=0;i<28;i++) {
  const m = continuous.piece(moving).metres;
  continuous.step();
  close(continuous.piece(moving).metres-m,tuning.speed/20);
}
assert.equal(one(continuous,'drive-pass',moving).speed,tuning.speed);

const moved = structuredClone(plan);
moved.objects.wash.x += .22;
moved.infeed.dirtyX += .20;
assert.deepEqual(conflicts(moved),[]);
const varied = advance(new TruckRun(liveFloor(moved),'intake'),35);
assert.notDeepEqual(varied.trace().routes['dirty pickup to Wash'],intake.trace().routes['dirty pickup to Wash']);
assert.notEqual(events(varied,'intercept')[0].time,events(intake,'intercept')[0].time);
const geometry = two.g.routes;
assert(!walkable(floor,geometry['bridge recovery approach'].points));
for (const route of ['dirty pickup to Wash','Wash to clean re-entry','rack to Logistics'])
  assert(walkable(floor,geometry[route].points,.51));
for (const e of two.events.filter(e=>e.event==='walk-start' && !e.bridge.length && !/truck|bed/.test(e.phase))) {
  assert(walkable(floor,e.points,e.loaded?.51:.38),e.actor+' '+e.phase);
}
for (const id of ['bob','sam','ben','lou']) {
  const a = two.trace().workers[id];
  assert(a.loadedMetres>0 && a.liftSeconds>0 && a.exposure>0);
}

// Spread starting marks across 20 arrival offsets and vary the starting pulse.
const catches = [];
for (const speed of tuning.speeds) {
  let eligible = 0;
  const grips = [], lifts = [];
  for (let i=0;i<20;i++) {
    const r = normal(), g = r.g;
    r.s.on = true;
    r.setSpeed(speed);
    for (let pulse=0;pulse<i%4;pulse++) r.step();
    const metres = g.dirty.mark-.15-i*.065;
    const id = r.add('belt',beltPose(floor.belt,metres).p,{metres,prep:'sound'});
    const entersReach = Array.from({length:Math.ceil((g.dirty.last-metres)*20/speed)+1},(_,n) =>
      distance(g.dirty.foot,beltPose(floor.belt,metres+(n+1)*speed/20).p)<=tuning.reach).some(Boolean);
    if (r.free('bob') && r.freePlace('wash')>=0 && entersReach) eligible++;
    advance(r,9);
    const grip = one(r,'intercept-grip',id), lift = one(r,'intercept',id);
    assert(distance(grip.stance,grip.p)<=tuning.reach);
    assert.equal(grip.speed,speed);
    assert.equal(r.speed,speed);
    assert.equal(lift.tick-grip.tick,ticks(tuning.lift/r.actors.bob.strength));
    assert.equal(one(r,'walk-start',id).phase,'carry-to-wash');
    grips.push(grip.time-i%4/20);
    lifts.push(lift.time-i%4/20);
  }
  assert(grips.length/eligible>=.9);
  const span = values => [Math.min(...values),Math.max(...values)].map(x=>Number(x.toFixed(2)));
  catches.push({speed,caught:grips.length,eligible,grip:span(grips),lift:span(lifts)});
}
for (const control of ['late','busy','bay-full','out-of-reach']) {
  const r = normal(), {g} = r;
  r.s.on = true;
  r.setSpeed(1.8);
  const metres = control==='out-of-reach' ? g.dirty.last+.08 : g.dirty.mark-.32;
  const id = r.add('belt',beltPose(floor.belt,metres).p,{metres,prep:'sound'});
  if (control==='late') r.actors.bob.p = g.washPlaces[2].foot;
  if (control==='busy') {
    const cargo = r.add('bob',g.washPlaces[2].p,{prep:'sound',washed:true});
    r.actors.bob.p = g.washPlaces[2].foot;
    r.actors.bob.cargo = cargo;
    r.assign('bob','return',cargo,{},['walk-return','place-return'],['entry:clean']);
  }
  if (control==='bay-full') g.washPlaces.forEach(({p},i) => {
    r.s.wash[i] = r.add('wash',p,{prep:'sound',due:ticks(17)});
  });
  advance(r,5);
  assert.equal(events(r,'intercept-grip',id).length,0,control);
  assert.equal(r.speed,1.8);
  assert(events(r,'bridge-out',id).length,control);
}
for (const waste of events(two,'discard')) {
  const start = one(two,'discard-work-start',waste.id), end = one(two,'discard-processed',waste.id);
  assert(waste.tick<start.tick && start.tick<end.tick);
  assert.equal(end.cause,waste.cause);
  assert.equal(end.actor,start.actor);
  const walk = events(two,'walk-end',waste.id).find(e=>e.phase==='walk-discard');
  assert(walk.metres>0 && walk.tick===start.tick);
  assert.equal(walk.actor,end.actor);
  assert(distance(walk.p,start.p)<=tuning.reach);
  assert.equal(two.piece(waste.id).owner,'discard-processed');
}
assert(events(two,'walk-start').some(e=>e.phase==='idle-walk'));
assert(events(two,'idle-recall').some(e=>events(two,'job-commit').some(j =>
  j.tick===e.tick && j.actor===e.actor && ['unload','prep','load'].includes(j.job))));
console.table(catches);

const warm = normal();
warm.callTruck();
advance(warm,120,() => { if (!warm.s.truck) warm.callTruck(); });
const start = warm.counts();
advance(warm,600,() => { if (!warm.s.truck) warm.callTruck(); });
const end = warm.counts();
const pressure = ordinary(Infinity,600);
assert(pressure.truckStockAtFull && pressure.blockedPrep && pressure.saturated);
assert.deepEqual(pressure.r.trace(),warm.trace());

function summary(run) {
  return {counts:run.counts(),lastReceipt:events(run,'logistics-receipt').at(-1)?.time,
    markers:run.events.filter(e=>/gate-(call|clear)|truck-depart|bridge-out|retrieval|blade-cutoff|intercept(-grip)?$|discard|idle-recall|condition-ready|cradle-wait|slots-clear|rack-full-loss|slot-seated|stop-contact|restart-contact|logistics-receipt|wash-ready|press-damage/.test(e.event)).map(({time,event,id,actor})=>({time,event,id,actor}))};
}
const result = {
  firstBatch:summary(two), warm:{start:120,end:600,minutes:8,opening:start,closing:end,
    finishedPerMinute:(end.finished-start.finished)/8, deliveredPerMinute:(end.delivered-start.delivered)/8,
    calls:events(warm,'gate-call').map(e=>e.time)},
  catches, routes:two.trace().routes, workers:two.trace().workers,
  intake:summary(intake), fastPickup:summary(advance(new TruckRun(floor,'fast-pickup'),12)),
  cases:Object.fromEntries([slow,fast,dirtyStop,early,late,stop,order,blades,wash,theatre].map(r=>[r.take,summary(r)])),
};
if (process.env.LOOPFORGE_MEASUREMENTS) {
  const output = process.env.LOOPFORGE_MEASUREMENTS;
  writeFileSync(output,JSON.stringify(result,null,2)+'\n');
  writeFileSync(output+'.trace.json',JSON.stringify(two.trace(),null,2)+'\n');
  writeFileSync(output+'.trace.txt',two.readable());
}
assert.deepEqual(Object.keys(takes).sort(),Object.keys(windows).sort());
console.log('Simulation assertions passed. Two trucks:',stats);
console.log('Warm 120–600 s:',result.warm);

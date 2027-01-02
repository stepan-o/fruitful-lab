/**
 * Compile LEVEL's approved compact floor and fixed opening choreography.
 * Run from any directory with Node. The rehearsal is a build-time source only.
 */
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {beltPose, derive} from '../../../../docs/loopforge/game-design/level-design-studio/model.mjs';
import {COMPACT, measureLayout, stageDayOne} from './authoring/intercom-layout.mjs';
import {DayOneShift, crew} from './authoring/day-one-shift.mjs';
import {truckGeometry} from './authoring/run-geometry.mjs';

const read = url => JSON.parse(readFileSync(new URL(url, import.meta.url)));
const studio = '../../../../docs/loopforge/game-design/level-design-studio/';
const plan = read(studio+'plan.json');
const intercoms = read(studio+'intercoms.json');
const factory = read('../../lib/loopforge/spatial/approved-factory.json');
const floor = derive(plan,{truckRun:true});
const stage = stageDayOne(intercoms,measureLayout(intercoms,COMPACT,plan,plan,factory,floor),plan);
const g = truckGeometry(floor);
const mm = value => typeof value === 'number' ? Math.round(value*1000) :
  Array.isArray(value) ? value.map(mm) : typeof value === 'object' && value !== null ?
    Object.fromEntries(Object.entries(value).map(([key,part])=>[key,mm(part)])) : value;
const points = rows => rows.map(row=>row.p);
const feet = rows => rows.map(row=>row.foot);
// Render base inlined: the retired content/render-spec.json seed lives here now, so the
// compiler regenerates days-compact-render.json without a stale external file.
const render = {
  coord_system:{units:'WORLD_UNITS',units_per_tile:1000,axis:{x_positive:'EAST',y_positive:'SOUTH'},origin:{x:0,y:0},bounds:{min_x:-28000,min_y:-20000,max_x:47000,max_y:35000}},
  projection:{kind:'TOP_DOWN_2D'},
  z_layer:{meaning:'DRAW_STACK_HINT',stable_across_run:true},
  draw_order:{rooms:['ROOM_ID'],agents:['ROOM_ID','LOCAL_SORT_KEY','AGENT_ID'],items:['ROOM_ID','LOCAL_SORT_KEY','ITEM_ID']},
  local_sort_key:{source:'WORLD_Y',quantization:'Q1E3',direction:'ASC'},
  asset_resolution:{policy:'MANIFEST_OR_PRIMITIVE_FALLBACK',missing_ref_behavior:'DRAW_PRIMITIVE'},
};
render.coord_system.bounds = {min_x:-28000,min_y:-20000,max_x:47000,max_y:35000};
render.layout_id = COMPACT;
render.geometry = mm({
  rooms:plan.rooms, walls:floor.walls.map(({a,b})=>({a,b})),
  fixtures:Object.fromEntries(Object.entries(floor.obj).filter(([,o])=>o.w && o.h).map(([id,{x,y,w,h}])=>[id,{x,y,w,h}])),
  doors:Object.fromEntries(Object.entries(floor.aperture).map(([id,{p,width}])=>[id,{p,width}])),
  staff:floor.staff, desk:stage.desk, truck_sight:stage.truckSight, truck_sweep:stage.sweep,
  controls:Object.fromEntries(Object.entries(floor.cp).map(([id,{foot,working}])=>[id,{foot,working}])),
  belt:Array.from({length:Math.floor(floor.belt.total/.25)+1},(_,i)=>beltPose(floor.belt,i*.25).p).concat([beltPose(floor.belt,floor.belt.total).p]),
  belt_marks:{feed:g.load.mark,dirty:g.dirty.mark,dirtyLast:g.dirty.last,return:g.clean.mark,press:floor.belt.press,step:.25},
  shelves:g.shelves.map(row=>row.take),
  output:floor.rackSlots, intake:g.shelves.map(row=>row.display), prep:points(g.prep),
  wash:points(g.washPlaces), ready:points(g.stock), bed:g.bed, bridge:floor.bridgeWalk,
  supervisor:[floor.obj.supervisor.x,floor.obj.supervisor.y],
  load:g.load.p, dirty:g.dirty.p, clean:g.clean.p, logistics:floor.logisticsSeat,
  routes:Object.fromEntries(Object.entries(g.routes).filter(([name,route])=>route && !/Theatre|cradle/i.test(name)).map(([name,{points}])=>[name,points])),
  contacts:{intake:g.shelves[0].put, prep:feet(g.prep), wash:g.dirty.foot, drive:floor.cp.driveControl.foot,
    press:floor.cp.pressControl.foot, output:feet(g.slots), logistics:floor.logisticsReceive,
    ready:g.stock.map(row=>row.take), readyPut:feet(g.stock), washBays:feet(g.washPlaces), feed:g.load.foot, return:g.clean.foot,
    bed:g.bedFeet, clearTruck:g.clearTruck},
  intercoms:Object.fromEntries(intercoms.layouts[COMPACT].devices.map(({id,face,stand,facing,path})=>[id,{face,stand,facing,path}])),
});

const output = (name, data) => writeFileSync(new URL('../content/'+name,import.meta.url),JSON.stringify(data)+'\n');
const tick = seconds => Math.round(seconds*20);
const actors = [...crew,'LIMEN','STILETTO'];
const owners = {shelf:'intake',rack:'output',delivered:'logistics'};
const run = new DayOneShift(floor,stage);
const marks = {}, cues = [], shots = [], scene = [], holds = [], clocks = [];
// Canvas poses and prop registration supplement the verified custody and stock.
const costume = {angles:{}, card:[], boom:[], die:[], truck:[], hands:{}};
function sample(track, at, values) {
  if (JSON.stringify(track.at(-1)?.slice(1)) !== JSON.stringify(values)) track.push([at,...values]);
}
const stock = Array.from({length:4},()=>[]);
const bodies = Object.fromEntries(actors.map(id=>[id,[]]));
const selected = new Set(['phone-ring','id-check','press-stroke','slot-seated','logistics-receipt','truck-docked','truck-depart','gate-clear','drive-start','drive-stop','door-crossing','shutdown-start','feed-off','presentation-cut']);
let eventIndex=0, previousClock, accepted=0;
function record() {
  const at = run.screenTick;
  const frame = run.projection();
  const shift = frame.tick-at;
  if (previousClock !== shift) clocks.push([at,shift,accepted]);
  previousClock = shift;
  for (const event of run.events.slice(eventIndex)) {
    if (event.event==='speech') {
      cues.push({at:tick(event.presentation),speaker:event.speaker,text:event.line,duration:tick(event.duration),accepted});
    } else if (selected.has(event.event)) {
      scene.push({at:tick(event.presentation),kind:event.event,actor:event.actor??null,unit:event.id??null,accepted});
    }
  }
  eventIndex=run.events.length;
  const camera=run.camera;
  sample(costume.truck,at,[frame.truck ? mm(frame.truck.offset) : 0]);
  sample(costume.card,at,run.card ? [run.card.id,...mm(run.card.p)] : []);
  sample(costume.boom,at,[Math.round(run.inspectionLift*24),run.marks['fifteen-end']!==undefined]);
  const stroke=frame.actors.max.task;
  const progress=stroke?.phase==='press' ? (frame.tick-stroke.start)/(stroke.end-stroke.start) : 0;
  sample(costume.die,at,[Math.round(Math.sin(Math.PI*Math.max(0,Math.min(1,progress)))*6)]);
  if (camera) {
    const targets = camera.targets.flatMap(target => {
      if (typeof target === "function") {
        const at = target();
        const piece = run.pieces.find(p => p.p === at);
        return piece ? [`tray:${piece.id}`] : Array.isArray(at) ? [mm(at)] : [];
      }
      return Array.isArray(target) ? [mm(target)] : typeof target === "string" ? [target] : [];
    });
    const values = [camera.label,targets,Boolean(camera.track),accepted,mm(camera.offset??[0,0])];
    if (JSON.stringify(shots.at(-1)?.slice(1)) !== JSON.stringify(values)) {
      shots.push([at,...values]);
      if (!camera.track) costume.angles[camera.label] = camera.targets.flatMap(target => {
        const point = typeof target === 'string' ? frame.actors[target]?.p : typeof target === 'function' ? target() : target;
        return point ? [mm(point)] : [];
      });
    }
  }
  for (const id of actors) {
    const actor = frame.actors[id];
    if (at%2===0) {
      const task = actor.task;
      const target = task?.kind==='contact' || task?.kind==='blade' || task?.phase==='press' ? task.grip : actor.reach;
      sample(costume.hands[id] ??= [],at,target ? [...mm(target),task?.phase==='press'] : []);
    }
    const track = bodies[id];
    const values = [...mm(actor.p),...mm(actor.heading),run.cards[id]];
    const prior = track.at(-1);
    if ((!prior || at%4===0 || values.at(-1)!==prior.at(-1) || run.ended) &&
        JSON.stringify(prior?.slice(1)) !== JSON.stringify(values)) track.push([at,...values]);
  }
  for (const piece of run.pieces.slice(0,4)) {
    const track = stock[piece.id-1];
    const slot = ['shelf','rack','wash','prep','ready'].includes(piece.owner) ?
      frame[{shelf:'shelves',rack:'slots',wash:'wash',prep:'prep',ready:'ready'}[piece.owner]]?.indexOf(piece.id) ??
      run.s[piece.owner]?.indexOf(piece.id) ?? -1 : -1;
    const values = [owners[piece.owner]??(actors.includes(piece.owner)?'hand':piece.owner),
      actors.includes(piece.owner)?piece.owner:null,slot,
      Boolean(piece.washed),Boolean(piece.finished),Boolean(piece.received),piece.loss??null,
      ...(mm(frame.stock.find(p=>p.id===piece.id)?.point??piece.p))];
    const prior = track.at(-1);
    if (!prior || (at%4===0 && JSON.stringify(prior.slice(1))!==JSON.stringify(values)) ||
      JSON.stringify(prior.slice(1,8))!==JSON.stringify(values.slice(0,7))) track.push([at,...values]);
  }
  if (run.waiting) {
    holds.push([at,run.waiting]);
    assert(run.input(run.waiting));
    accepted++;
    record();
  }
}
record();
while (!run.ended) { run.step(); record(); }
Object.assign(marks,Object.fromEntries(Object.entries(run.marks).map(([k,v])=>[k,tick(v)])));
assert.equal(cues.length,96);
assert.equal(marks.bell,6756);
assert.equal(run.screenTick,7240);
output('days-compact-render.json',render);
output('days-one-score.json',{actors,bodies,stock,marks,cues,shots,holds,scene,clocks});
writeFileSync(new URL('../../lib/loopforge/intro/compact-poses.json',import.meta.url),JSON.stringify(costume)+'\n');
if (process.argv.includes("--compare")) for (const at of [6229,6280,6734]) {
  const take = new DayOneShift(floor,stage);
  while (!take.ended) {
    if(take.waiting) assert(take.input(take.waiting));
    else {
      if (take.screenTick===at) assert(take.input('new-truck'));
      take.step();
    }
  }
  console.log(at, take.review().bellInventory.map(({id,owner})=>[id,owner]),take.s.truck?.phase??'free',
    take.events.filter(e=>e.truck===2 || e.id>=5).filter(e=>['truck-docked','job-commit','custody','job-end','gate-call'].includes(e.event)).
      map(({event,id,tick,presentation,actor,owner,job})=>({event,id,tick,at:Math.round(presentation*20),actor,owner,job})));
}

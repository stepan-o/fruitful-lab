import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {atContact,COMPACT,FACTORY,measureLayout,stageDayOne} from '../../../../apps/lab/engine/tools/authoring/intercom-layout.mjs';
import {DayOneCall} from '../../../../apps/lab/engine/tools/authoring/intercom-rehearsal.mjs';
import {length,readPlan,setRoomEdge} from './model.mjs';
import legacy from './legacy-plan.mjs';

const read = path => JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const source = read('./intercoms.json');
const baseline = read('./plan.json');
const factory = read('../../../../apps/lab/lib/loopforge/spatial/approved-factory.json');
const near = (actual,expected,tolerance=.00051) => assert(Math.abs(actual-expected)<=tolerance,`${actual} vs ${expected}`);
const measure = (id,plan=baseline) => measureLayout(source,id,plan,baseline,factory);
const stage = (plan=baseline) => stageDayOne(source,measure(COMPACT,plan),plan);
const layouts = [measure(FACTORY),measure(COMPACT)];
for (const [i, layout] of layouts.entries()) {
  const key = [FACTORY,COMPACT][i];
  assert.equal(layout.devices.length,i===0 ? 10 : 6);
  assert.equal(new Set(layout.devices.map(d => d.room)).size,layout.devices.length);
  for (const [j,d] of layout.devices.entries()) {
    const {inRoom,issues,clearance,access,...marks} = d;
    assert.deepEqual(marks,source.layouts[key].devices[j]);
    assert.deepEqual(issues,[],d.id);
    near(clearance,d.minimumObstacleDistanceM);
    near(length(d.path),d.metres);
    assert(atContact(d,d.stand,d.facing));
    assert(!atContact(d,d.stand,d.facing.map(n=>-n)));
    assert(!atContact(d,d.approach,d.facing));
    const adjacent = d.wallMark.map((n,k)=>n+.86*d.facing[k]);
    assert(!inRoom(adjacent) && !atContact(d,adjacent,d.facing));
    if (i===0) assert.equal(access,factory.portals.find(p=>p.id===d.approachFrom).initialAccess);
  }
}
assert.deepEqual(layouts[1].devices.map(d=>d.id),layouts[0].devices.slice(0,6).map(d=>d.id));

const shifted = structuredClone(baseline);
shifted.intercomSlides = {'compact.intercom.conveyor':.20,'factory.intercom.theatre':-.15};
assert.deepEqual(readPlan(shifted,baseline),shifted);
const moved = measure(COMPACT,shifted).devices.find(d=>d.id==='intercom.conveyor');
assert.deepEqual(moved.wallMark,[7,0]);
assert.deepEqual(moved.stand,[7,.86]);
assert.deepEqual(moved.approach,[7,1.55]);
assert.deepEqual(moved.path[0],[9.6,0]);
assert.deepEqual(stage(shifted).paths.approach.at(-1),moved.stand);
assert.deepEqual(stage(shifted).truckSight.eye.slice(0,2),moved.stand);
assert.deepEqual(stage(shifted).issues,[]);
assert.deepEqual(measure(FACTORY,shifted).devices.find(d=>d.id==='intercom.theatre').wallMark,[154.75,141.1]);
const editedWall = structuredClone(baseline);
setRoomEdge(editedWall,'forge','north',-.15);
assert.deepEqual(measure(COMPACT,editedWall).devices.find(d=>d.id==='intercom.conveyor').face,[6.8,.09]);
const obstructed = structuredClone(baseline);
obstructed.intercomSlides = {'compact.intercom.conveyor':2.8,'factory.intercom.theatre':5.5};
assert.match(measure(COMPACT,obstructed).devices.find(d=>d.id==='intercom.conveyor').issues[0],/solid wall/);
assert.match(measure(FACTORY,obstructed).devices.find(d=>d.id==='intercom.theatre').issues[0],/solid wall/);
for (const [edit,warning] of [
  [p=>p.doors.inspection.width=.7,/threshold/],
  [p=>p.doors.forgeGate.width=.8,/threshold/],
  [p=>p.doors.unload.width=1.9,/Truck sweep/],
  [p=>p.objects.truck.y=.40,/Truck sweep/],
  [p=>p.objects.prepA.x=6.2,/approach walk/],
  [p=>p.infeed.rollerY=8.6,/approach walk/],
  [p=>p.objects.discard.y=2.5,/walk crosses/],
  [p=>p.objects.discard.height=2.8,/visor-height/],
]) {
  const plan = structuredClone(baseline);
  edit(plan);
  assert.match(stage(plan).issues.join(' '),warning);
}
const older = structuredClone(legacy);
older.objects.drive.y += .3;
const migrated = readPlan(older,baseline);
assert.equal(migrated.objects.drive.y,older.objects.drive.y);
assert.equal(measure(COMPACT,migrated).devices.length,6);

const score = stage();
assert.deepEqual(score.issues,[]);
near(score.clearance.approach,.62);
near(score.clearance.intake,.655);
near(score.clearance.bob,.65);
near(score.clearance.truckSam,1.116);
near(length(score.paths.approach)/1.25,8.543);
assert.deepEqual(score.threshold,[9.6,0]);
assert.deepEqual(score.truckSight.eye,[6.8,.86,1.53]);
near(score.truckSight.firstOffsetM,-6.2);
near(score.pass.distanceM,1.551);
near(score.pass.closestM,1.301);
assert(score.pass.clear && score.pass.maxM<score.order.rangeM);

const run = new DayOneCall(score,layouts[1].geometry);
assert(!run.initiate() && !run.speak() && !run.respond());
assert.equal(run.truck,null);
assert.deepEqual(run.actor.p,[1.8,8.6]);
assert.deepEqual(run.workers.bob.p,[4.558,13.075]);
assert(run.action());
run.advance(10.3);
assert.equal(run.phase,'press');
assert(!run.respond());
run.advance(1);
assert.equal(run.phase,'waiting');
assert.deepEqual(run.actor.p,[6.8,.86]);
assert.deepEqual(run.actor.heading,[0,-1]);
assert.equal(run.dialogue.line,'Operator. Where’s my fucking truck?');
const held = structuredClone(run.actor);
run.advance(600);
assert.deepEqual(run.actor,held);
assert(run.canReply && !run.truck);
run.actor.heading = [0,1];
assert(!run.respond());
run.actor.heading = [0,-1];
run.withdraw();
assert(!run.respond() && !run.call);
run.advance(12);
assert.equal(run.phase,'ready');
assert(run.action());
run.advance(11);
assert(run.respond());
assert(!run.call && !run.respond() && !run.truck);
run.advance(2);
assert.equal(run.phase,'backing');
assert(run.truck.offset<0 && run.truck.visibleFromPanel);
assert.deepEqual(run.actor.p,[6.8,.86]);
run.advance(2.6);
assert.equal(run.phase,'docked');
assert.deepEqual(run.truck,{offset:0,brains:4,state:'docked',visibleFromPanel:true});
assert.equal(run.shot.id,'conveyor-dock');
assert(!run.workers.sam);
run.advance(100);
assert.equal(run.phase,'complete');
assert.deepEqual(run.actor.p,[6.8,.86]);
assert.deepEqual(run.workers.bob.p,[4.558,13.075]);
assert.equal(run.card.custody,'sam');
assert(run.card.stamped);
const events = Object.fromEntries(run.events.map(e=>[e.mark,e]));
near(events.docked.at-events.dispatch.at,4.05);
near(events['desk-approach'].at-events.docked.at,1.8);
near(events['conveyor-entry'].at-events['desk-clearance'].at,9.319);
assert.deepEqual(events['conveyor-entry'].sam,[9.6,0]);
near(events.order.at-events['conveyor-entry'].at,2.169);
assert.equal(events.order.shot,'conveyor-pass');
assert.deepEqual(events.order.truck,events.docked.truck);
assert.equal(run.events.filter(e=>e.mark==='backing').length,1);
run.reset();
assert.equal(run.truck,null);
assert(!run.respond());
assert.equal(run.events.length,1);
console.log('Intercom placements, edited and migrated floors, truck sightline, contact gate and Day 1 cue order passed.');

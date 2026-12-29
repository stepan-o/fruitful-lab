import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {DayOneShift, crew} from '../../../../apps/lab/engine/tools/authoring/day-one-shift.mjs';
import {COMPACT, measureLayout, pathClearance, stageDayOne} from '../../../../apps/lab/engine/tools/authoring/intercom-layout.mjs';
import {derive, distance} from './model.mjs';
import {HZ} from '../../../../apps/lab/engine/tools/authoring/truck-run.mjs';

const read = path => JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const plan = read('./plan.json'), source = read('./intercoms.json');
const factory = read('../../../../apps/lab/lib/loopforge/spatial/approved-factory.json');
const floor = derive(plan,{truckRun:true});
const layout = measureLayout(source,COMPACT,plan,plan,factory,floor);
const score = stageDayOne(source,layout,plan);
const run = new DayOneShift(floor,score);
const stiletto = run.actors.STILETTO;
const desk = score.desk.surface;
const registerClear = ([x,y]) => Math.hypot(Math.max(0,desk.x-x,x-desk.x-desk.w),
  Math.max(0,desk.y-y,y-desk.y-desk.h));
const route = [stiletto.p,...run.stilettoEntrance];
assert(stiletto.p[0]<floor.aperture.lobbyDispatch.fixed);
assert(pathClearance(route,layout.emptyClear)>=.38,'walls, equipment and door jambs');
assert(pathClearance(route,registerClear)>=.38,'register clearance');

while (run.screenTick/HZ<26.75) run.step();
assert(crew.every(id=>!run.moves[id]),'ten workers finish the march before STILETTO follows');
const heldShot = run.camera;
const bob = run.actors.bob.p, limen = run.actors.LIMEN.p;
const queueClear = p => Math.min(...[...crew,'LIMEN'].map(id=>distance(p,run.actors[id].p)));
assert(pathClearance(route,queueClear)>=.76,'aisle clears both body radii');

const checkpoint = new DayOneShift(floor,score,'id-check');
while (run.screenTick<checkpoint.screenTick) run.step();
assert.deepEqual(checkpoint.review(),run.review());
assert.deepEqual(checkpoint.actors,run.actors);
assert.equal(run.screenTick/HZ,29.25);
assert.equal(run.cards.bob,'bob');
assert.equal(run.inspectionLift,0);

while (run.marks['desk-resumes']===undefined) {
  assert.equal(run.camera,heldShot);
  assert.deepEqual(run.actors.bob.p,bob);
  assert.deepEqual(run.actors.LIMEN.p,limen);
  assert.equal(run.clearances.length,0);
  const from = stiletto.p;
  run.step();
  const metres = distance(from,stiletto.p);
  assert(metres<=.1051,'continuous walk along the staff approach');
  if (from[1]<score.inspection[1] && stiletto.p[1]>=score.inspection[1])
    assert.equal(run.inspectionLift,1,'bar is fully raised at the crossing');
  if (run.marks['stiletto-pass']!==undefined) assert.equal(run.cards.bob,'LIMEN');
}
assert.equal(run.inspectionLift,0);
assert(stiletto.p[1]>floor.aperture.forgeGate.fixed);
assert.equal(run.cards.bob,'LIMEN');

while (!run.ended) run.waiting ? run.input(run.waiting) : run.step();
const {marks,events,duration} = run.review();
const speech = events.filter(e=>e.event==='speech');
const request = speech.find(e=>e.line==='Then pass me your ID card.');
const reply = speech.find(e=>e.line==='shut up.');
const near = (actual,expected) => assert(Math.abs(actual-expected)<.0001,`${actual} vs ${expected}`);
near(reply.presentation-request.presentation-request.duration,4);
near(marks['desk-resumes']-reply.presentation,5);
assert.equal(reply.duration,1.1);
assert.equal(speech.length,96);
// Carried score fingerprint with every subsequent cue timed from desk resumption.
const preserved = speech.filter(e=>e!==reply).map(e=>[
  e.speaker,e.line,e.duration,Math.round((e.presentation-(e.presentation>=marks['desk-resumes'] ? marks['desk-resumes'] : 0))*HZ),
]);
assert.equal(createHash('sha256').update(JSON.stringify(preserved)).digest('hex'),
  '2a95ab63c15421b925968b9a6f7700ae3ca1c6b6c0061796703bfd62fc43f847');
assert.equal(marks['yard-cut'],12.5);
assert.equal(duration,362);
assert.deepEqual(events.filter(e=>e.event==='stiletto-entry-crossing').map(e=>[e.door,e.lift,e.presentation]),
  [['inspection',1,36.2],['forgeGate',0,38.35]]);
const clearance = events.find(e=>e.event==='clearance' && e.worker==='bob');
assert.equal(clearance.card,'bob');
assert(clearance.presentation>marks['desk-resumes']);
assert(events.some(e=>e.event==='inspection-opening' && e.actor==='bob' && e.tick>clearance.tick));
assert.equal(run.cards.bob,'bob');
console.log('First ID check route, body clearance, custody, replay, crossings and carried score passed.');

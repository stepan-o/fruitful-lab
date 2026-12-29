import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeSequence, samplePath} from '../day-one-sequence.mjs';
import legacySeed, {previousConveyorFloor, squareStock} from './legacy-plan.mjs';
import {BELT, CARRY, LOAD_RADIUS, ORIGIN, beltPose, carrierFootprint, conflicts, crossingTime, derive, distance,
  frameAt, isStockProposal, length, lineFrame, playScale, readPlan, rehearsal, scenarios, setRoomEdge, turnTimes,
  validate} from './model.mjs';

const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const json = path => JSON.parse(read(path));
const revised = json('./plan.json');
const baseline = previousConveyorFloor(revised);
assert.deepEqual(conflicts(revised,derive(revised,{truckRun:true})),[]);
assert(isStockProposal(baseline,revised));
const canonical = json('../../../../apps/lab/lib/loopforge/spatial/approved-factory.json');
const d = derive(validate(baseline,baseline));
const forge = baseline.rooms.forge;
const oldForge = legacySeed.rooms.forge;
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-8,`${a} vs ${b}`);
const pointNear = (a,b) => near(distance(a,b),0);
assert.deepEqual(canonical.zones.find(z => z.id === 'conveyor').polygon,
  [[forge.west,forge.north],[forge.east,forge.north],[forge.east,forge.south],[forge.west,forge.south]]
    .map(([x,y])=>[x+ORIGIN[0],y+ORIGIN[1]]));
assert.deepEqual(forge,{west:0,north:0,east:20,south:18});
assert.deepEqual(conflicts(baseline),[]);
assert.deepEqual(d.truckEnd,d.aperture.unload.p);
assert(d.intakeEnd[0]>d.aperture.unload.p[0]);
assert.deepEqual(conflicts(baseline,d,{handload:true}),[]);
near(d.headroom,.20);
near(d.obj.wash.x - d.obj.wash.w / 2 - forge.west,.95);
assert(d.obj.wash.y-d.obj.wash.h/2>d.belt.entry[1]+d.belt.width/2);
near(d.eastClearance,2.40);
near(d.southClearance,1.20);
near(d.belt.total,20.06659265358979);
near(d.belt.total/BELT,21.811513753901947);
near(length(d.toLogistics)/CARRY,9.53733333333333);
near(length(d.toTheatre)/CARRY,2.77066666666666);
near(playScale(364,245,3.6,3),.81*Math.min(62,299/5.2,245*.54/4.1));

assert(isStockProposal(legacySeed));
assert(isStockProposal(squareStock));
const personalCompact = structuredClone(squareStock);
personalCompact.objects.intake.y += .01;
assert(!isStockProposal(personalCompact));
const recovered = readPlan(personalCompact,baseline);
assert.deepEqual(recovered.objects.intake,personalCompact.objects.intake);
assert.deepEqual(recovered.rooms,personalCompact.rooms);
assert(conflicts(personalCompact).some(message => message.includes('intersects Exposed Belt drive')));
const legacy = structuredClone(legacySeed);
Object.assign(legacy.objects, {
  wash:{...legacy.objects.wash,x:1.5,y:29},drive:{...legacy.objects.drive,x:25.5,y:29},
  press:{...legacy.objects.press,x:25.5},rack:{...legacy.objects.rack,x:29},
  bridge:{...legacy.objects.bridge,x:11.5,y:29},supervisor:{x:18.6,y:14.1},
  fit:{...legacy.objects.fit,x:32.6,y:16.5},
});
assert(isStockProposal(legacy));
legacy.objects.intake.y += .01;
assert(!isStockProposal(legacy));
const upgraded = readPlan(legacy,baseline);
assert.equal(upgraded.schema,baseline.schema);
assert.deepEqual(upgraded.rooms,legacy.rooms);
for (const [id,object] of Object.entries(legacy.objects)) assert.deepEqual(upgraded.objects[id],object);
assert.deepEqual(upgraded.infeed,baseline.infeed);
assert.deepEqual(readPlan(JSON.parse(JSON.stringify(baseline)),baseline),baseline);
assert.throws(() => readPlan({...baseline,infeed:{...baseline.infeed,mode:'powered'}},baseline));

const {infeed} = d;
assert.deepEqual(infeed.firstRoller,[1.45,10.25]);
assert.deepEqual(d.belt.start,infeed.firstRoller);
assert.deepEqual(infeed.deckEnd,[3,10.25]);
const {belt} = d;
const {bend,coupling} = belt;
assert.deepEqual(belt.straightStart,infeed.deckEnd);
assert(infeed.dirty<infeed.clean && infeed.clean<d.obj.bridge.x);
assert.deepEqual(belt.entry,[12.4,10.25]);
assert.deepEqual(belt.exit,[14.4,8.25]);
assert.deepEqual(bend.center,[12.4,8.25]);
assert.deepEqual(belt.pressFace,[14.4,7.05]);
near(belt.pressLead,1.20);
near(belt.width,1.40);
near(bend.radius,2);
near(bend.radius-belt.width/2,1.30);
near(bend.radius+belt.width/2,2.70);
near(bend.metres,Math.PI);
assert(coupling.attached);
near(coupling.x,11);
near(coupling.beltEdge,10.95);
near(coupling.driveFace,11.15);
near(coupling.gap,.20);
near(coupling.beforeTurn,1.40);
near(d.obj.drive.x-d.obj.drive.w/2-(d.obj.bridge.x+d.obj.bridge.w/2),.975);
near(belt.entry[0]-(d.obj.drive.x+d.obj.drive.w/2),.25);
const turnPoses = [
  {p:belt.entry,heading:[1,0]},
  {p:[12.4+Math.SQRT2,8.25+Math.SQRT2],heading:[Math.SQRT1_2,-Math.SQRT1_2]},
  {p:belt.exit,heading:[0,-1]},
];
for (const [i,expected] of turnPoses.entries()) {
  const m = belt.turnStart + bend.metres * i/2;
  const actual = beltPose(belt,m);
  pointNear(actual.p,expected.p);
  pointNear(actual.heading,expected.heading);
  assert(distance(beltPose(belt,m-1e-5).heading,beltPose(belt,m+1e-5).heading) < .00002);
}
for (const obstacle of [{p:[d.obj.drive.x,d.obj.drive.y],...d.obj.drive},d.cp.driveControl]) {
  for (let m = 0; m <= belt.total; m += .005) {
    const corners = carrierFootprint(beltPose(belt,m));
    assert(Math.max(...corners.map(p=>p[1])) < obstacle.p[1]-obstacle.h/2);
  }
}
near(infeed.deck.y,9.55);
near(infeed.pickup[0],1.91);
near(infeed.pickup[1],5.975);
near(infeed.load[0],2);
near(infeed.load[1],8.85);
near(infeed.faceGap,4.275);
near(length(infeed.carry),Math.hypot(.09,2.875));
assert(baseline.infeed.stanceClearance >= LOAD_RADIUS);
const manual = rehearsal(d,'handload');
assert.equal(manual.actor,'sam');
assert.deepEqual(manual.steps.map(s=>s.manual),['lift','carry','place','advance']);
const [lift,carry,place,advance] = manual.steps;
assert(lift.end-lift.start > 1 && place.end-place.start > 1);
near(carry.end-carry.start,length(infeed.carry)/CARRY);
assert.deepEqual(frameAt(manual,0,d).tray,infeed.trayPickup);
assert.deepEqual(frameAt(manual,advance.start-.01,d).tray,infeed.trayDeposit);
assert.deepEqual(frameAt(manual,advance.start,d).tray,infeed.trayDeposit);
near(frameAt(manual,advance.start+.15,d).tray[1],infeed.trayDeposit[1]+BELT*.15);
near(frameAt(manual,advance.start+.7,d).tray[0],infeed.trayDeposit[0]+BELT*.7-.47);
assert.deepEqual(frameAt(manual,manual.duration,d).tray,[3,10.25]);

for (const id of Object.keys(scenarios)) {
  for (const target of ['quota','muster']) {
    const show = rehearsal(d,id,target);
    for (const [i,step] of show.steps.entries()) {
      const next = show.steps[i+1];
      if (next) {
        assert.deepEqual(step.path.at(-1),next.path[0],id+' keeps continuous actor position');
        assert.equal(step.end,next.start);
      }
      if (step.carry && step.metres) near(step.end-step.start,step.metres/CARRY);
    }
  }
}
const bridge = rehearsal(d,'bridge','quota');
near(bridge.duration,37.16652751423149);
near(bridge.metres,40.014);
assert(d.bridgeOut.some(p => p[1] > d.bridgeWalk.at(-2)[1] + d.obj.bridge.southLanding));
assert.deepEqual(frameAt(bridge,0,d).p,d.cp.pressControl.foot);
near(distance(frameAt(bridge,bridge.duration,d).p,d.cp.pressControl.foot),0);
const traversals = bridge.steps.filter(s=>s.bridge);
assert.equal(traversals.length,2);
assert.deepEqual(traversals[0].path,[...traversals[1].path].reverse());
for (const step of traversals) {
  const t = (step.start+step.end)/2;
  const deck = frameAt(bridge,t,d);
  near(deck.elevation,d.obj.bridge.underside+d.obj.bridge.slab);
  const load = lineFrame(d,bridge,t).loads.find(({p})=>distance(p,deck.p)<1e-8);
  assert(load);
  assert(lineFrame(d,bridge,t+.2).loads.some(({metres})=>Math.abs(metres-load.metres-.2*BELT)<1e-8));
}
for (const [i,t] of turnTimes(belt).entries()) {
  const load = lineFrame(d,bridge,t).loads[0];
  pointNear(load.p,turnPoses[i].p);
  pointNear(load.heading,turnPoses[i].heading);
  pointNear(frameAt(bridge,t,d).turnSubject,load.p);
}
const meet = bridge.steps.find(s=>s.label === 'Confer with kit');
near(distance(meet.path[0],d.cp.driveControl.foot),1.10);
assert.deepEqual(d.cp.driveControl.face,[0,1]);
for (const [which,port] of [['toLogistics','logisticsDoor'],['toTheatre','theatreDoor'],['conditioned','southDoor']]) {
  assert(d[which].some(p=>distance(p,d.aperture[port].p) < 1e-8));
}
assert.deepEqual(rehearsal(d,'occupied','quota').steps.at(-1).path,[d.waiting]);
assert(rehearsal(d,'occupied','quota').steps.at(-1).carry);
const willChallenge = rehearsal(d,'challenge','quota');
const willWork = rehearsal(d,'work','quota');
assert.deepEqual(willChallenge.steps[0],willWork.steps[0]);
assert.equal(willChallenge.duration,willWork.duration);
assert.deepEqual(frameAt(willChallenge,4.5,d).focus,frameAt(willWork,4.5,d).focus);
assert.notDeepEqual(frameAt(willChallenge,4.5,d).p,frameAt(willWork,4.5,d).p);

const edited = structuredClone(baseline);
edited.objects.press.x += .4;
setRoomEdge(edited,'forge','east',20.4);
edited.objects.wash.x += .03;
edited.infeed.loadFromWest += .02;
const shifted = derive(validate(edited,baseline));
near(shifted.cp.pressControl.p[0]-d.cp.pressControl.p[0],.4);
near(shifted.aperture.theatreDoor.fixed-d.aperture.theatreDoor.fixed,.4);
assert.deepEqual(shifted.rackSlots,d.rackSlots);
near(shifted.infeed.firstRoller[0]-d.infeed.firstRoller[0],0);
near(shifted.infeed.load[0]-d.infeed.load[0],.02);
near(shifted.cp.washControl.p[0]-d.cp.washControl.p[0],.03);
assert.deepEqual(rehearsal(shifted,'handload').steps[1].path,shifted.infeed.carry);
const shiftedBridge = rehearsal(shifted,'bridge');
near(distance(frameAt(shiftedBridge,0,shifted).p,shifted.cp.pressControl.foot),0);
near(distance(frameAt(shiftedBridge,shiftedBridge.duration,shifted).p,shifted.cp.pressControl.foot),0);

edited.vertical.loadedCarrier += .3;
edited.doors.logisticsDoor.width = .8;
const warnings = conflicts(edited);
assert(warnings.some(message=>message.includes('bridge clearance')));
assert(warnings.some(message=>message.includes('Direct shipment is obstructed')));
assert.throws(()=>validate({...edited,doors:{}},baseline));

for (const [route, door] of [['toTheatre','theatreDoor'],['toLogistics','logisticsDoor']]) {
  const path = d[route];
  near(path[1][0],forge.east - .1 - d.eastClearance / 2);
  assert.deepEqual(path[3],d.aperture[door].p);
  assert.ok(path.slice(0,3).every(p=>p[0] < forge.east));
  assert.ok(path.slice(4).every(p=>p[0] > forge.east));
}
const tight = structuredClone(baseline);
tight.objects.fit.x = d.toLogistics[1][0];
tight.objects.fit.y = 10;
assert(conflicts(tight).some(message=>message.includes('Direct shipment is obstructed by Body fitting study mark')));
tight.objects.fit.x = 2;
tight.objects.fit.y = 7.7;
assert(conflicts(tight,derive(tight),{handload:true}).some(message=>message.includes('Hand-carry route is obstructed by Body fitting study mark')));
tight.objects.fit.x = 2;
tight.objects.fit.y = 10.3;
assert(conflicts(tight).some(message=>message.includes('First roller deck intersects Body fitting study mark')));
tight.objects.rack.x += 1.1;
tight.objects.bridge.southLanding += .01;
tight.infeed.loadFromWest = .2;
tight.infeed.stanceClearance = .6;
const narrowWarnings = conflicts(tight,derive(tight),{handload:true});
assert(narrowWarnings.some(message=>message.includes('East rack aisle is too narrow')));
assert(narrowWarnings.some(message=>message.includes('South service aisle needs 1.20 m clear')));
assert(narrowWarnings.some(message=>message.includes('full roller deck')));
assert(narrowWarnings.some(message=>message.includes('Hand-load needs clear floor')));
assert(narrowWarnings.some(message=>message.includes('Hand-carry route crosses the moving belt')));
const controlOnLine = structuredClone(baseline);
Object.assign(controlOnLine.controls.intakeControl,{x:10,y:4.5,facing:2});
assert(conflicts(controlOnLine).some(message=>message.includes('Intake control approach overlaps the moving belt')));

const edit = (id,fields) => {
  const plan = structuredClone(baseline);
  Object.assign(plan.objects[id],fields);
  return plan;
};
const blockTurn = edit('fit',{x:13.82,y:9.66,w:.20,h:.20});
assert(conflicts(blockTurn).includes('Powered belt intersects Body fitting study mark'));
const blockCorner = edit('fit',{x:14.362,y:10.212,w:.10,h:.10});
assert.deepEqual(conflicts(blockCorner),['Loaded carrier sweep intersects Body fitting study mark']);
for (const [x,y] of [[12.7,8.55],[14.9,10.75]])
  assert.deepEqual(conflicts(edit('fit',{x,y,w:.20,h:.20})),[]);
assert(conflicts(edit('supervisor',{x:13.82,y:9.66})).some(s=>s.includes('STILETTO stands within reach')));
assert(conflicts(edit('drive',{y:12.6})).some(s=>s.includes('gap for its guarded shaft')));
assert(conflicts(edit('drive',{x:12.4})).some(s=>s.includes('west of the bend')));
assert.deepEqual(conflicts(edit('drive',{x:12.24})),['Loaded carrier sweep intersects Belt drive shaft']);
assert.deepEqual(conflicts(edit('fit',{x:11,y:11.05,w:.10,h:.10})),
  ['Belt drive shaft is obstructed by Body fitting study mark']);
assert(conflicts(edit('press',{y:6.50 - 1e-10})).some(s=>s.includes('straight carrier lead')));
const driveEdit = edit('drive',{x:11.25});
const movedDrive = derive(driveEdit);
assert.deepEqual(conflicts(driveEdit),[]);
near(movedDrive.belt.coupling.x,11.25);
near(movedDrive.belt.total,belt.total);
for (let m = 0; m < belt.total; m += .1) assert.deepEqual(beltPose(movedDrive.belt,m),beltPose(belt,m));
const pressEdit = edit('press',{x:14.55});
assert.deepEqual(conflicts(pressEdit),[]);
const movedPress = derive(pressEdit);
near(movedPress.belt.entry[0],12.55);
near(movedPress.belt.exit[0],14.55);
near(movedPress.belt.coupling.beforeTurn,1.55);
pointNear(lineFrame(movedPress,rehearsal(movedPress,'bridge'),turnTimes(movedPress.belt)[1]).loads[0].p,
  [12.55+Math.SQRT2,8.25+Math.SQRT2]);
const bridgeEdit = edit('bridge',{y:10.15});
assert.deepEqual(conflicts(bridgeEdit),[]);
const movedBridge = derive(bridgeEdit);
const movedWalk = rehearsal(movedBridge,'bridge');
for (const step of movedWalk.steps.filter(s=>s.bridge)) {
  const t = crossingTime(movedBridge.belt,step);
  const crossing = [movedBridge.obj.bridge.x, belt.entry[1]];
  pointNear(frameAt(movedWalk,t,movedBridge).p,crossing);
  assert(lineFrame(movedBridge,movedWalk,t).loads.some(({p})=>distance(p,crossing)<1e-8));
}

// The canonical Day One flow lives in the engine score; the unified app viewer paints it.
const engine = json('../../../../apps/lab/engine/content/days-one-score.json');
const flowFloor = json('../day-one-geometry.json');
assert.equal(engine.actors.length, 12);
assert(engine.cues.some(line => /welcome you to Loopforge/.test(line.text)));
assert(engine.stock.length >= 3);
assert(engine.marks.bell > 0);
assert(engine.bodies.bob.length > 100);
// Every compiled body stays inside the canonical factory bounds once anchored.
const cz = flowFloor.zones.find(z=>z.id==='conveyor').polygon;
const OX = Math.min(...cz.map(p=>p[0])), OY = Math.min(...cz.map(p=>p[1]));
const fx = flowFloor.zones.flatMap(z=>z.polygon.map(p=>p[0]));
const fy = flowFloor.zones.flatMap(z=>z.polygon.map(p=>p[1]));
const [fx0,fx1,fy0,fy1]=[Math.min(...fx),Math.max(...fx),Math.min(...fy),Math.max(...fy)];
for (const id of Object.keys(engine.bodies)) {
  for (const [,x,y] of engine.bodies[id]) {
    const px=x/1000+OX, py=y/1000+OY;
    assert(px>=fx0-15 && px<=fx1+15 && py>=fy0-15 && py<=fy1+15, `${id} outside factory`);
  }
}
console.log('Studio geometry, attached edits, obstruction checks, and the canonical Day One engine score passed.');

import {DayOneCall, direction} from './intercom-rehearsal.mjs';
import {distance, length, plus, sample, WALK} from '../../../../../docs/loopforge/game-design/level-design-studio/model.mjs';
import {TruckRun, HZ, ticks, tuning} from './truck-run.mjs';
import {shiftScore} from './day-one-score.mjs';

export const checkpoints = {
  march: 'March to Security',
  'id-check': 'First Security ID check',
  'first-call': 'First call · west gate empty',
  'first-dock': 'First truck · west shutter',
  'sam-arrival': 'sam approaches STILETTO',
  'medium-call': 'Second call · belt stopped',
  'first-receipt': 'First Logistics receipt',
  'parallel-run': 'Parallel run · #2 Press and #3 Wash',
  'bell-lead-in': 'Bell lead-in',
};
export const crew = ['bob','sam','jo','kit','max','ed','gus','mae','ben','lou'];
export const medium = tuning.speeds[2];

export class DayOneShift extends TruckRun {
  constructor(floor, score, checkpoint = 'march') {
    super(floor);
    if (score.issues.length) throw Error(score.issues.join(' '));
    this.score = score;
    this.s.autoPress = false;
    this.s.speed = tuning.speeds[0];
    this.s.autoProtect = false;
    this.s.receiving = [];
    this.out = [];
    this.clearances = [];
    this.cards = Object.fromEntries(crew.map(id => [id,id]));
    this.marks = {};
    this.screenTick = 0;
    this.workRules = [];
    this.crossings = [];
    this.exitRoutes = {};
    this.captions = [];
    this.moves = {};
    this.entry = [...floor.staff];
    this.entry[0] = plus(this.entry[1],0,30);
    // Keep the unchecked queue on the staff route. The desk mark is the front.
    this.queue = [...this.entry.slice(0,7),[9.6,-7.5],score.desk.sam];
    this.queueLength = length(this.queue);
    this.actors.gus = {...this.actors.ed,id:'gus'};
    this.actors.LIMEN = {id:'LIMEN',p:score.desk.limen,heading:[-1,0]};
    // Stage behind the march inside Lobby. The queue uses the middle of each
    // doorway. The south edge of those same openings feeds the west desk aisle.
    const {lobbyDispatch,inspection} = floor.aperture;
    const aisleX = inspection.at-inspection.width/2+.51;
    const aisleY = lobbyDispatch.at+.77;
    this.actors.STILETTO.p = [this.entry[1][0]+2.16,aisleY];
    this.stilettoEntrance = [[aisleX,aisleY],[aisleX,inspection.fixed],
      [aisleX,-.65],[floor.aperture.forgeGate.at,.65],plus(floor.aperture.forgeGate.p,0,1.1)];
    this.arrived = new Set();
    crew.forEach((id,i) => {
      const at = (crew.length-1-i)*1.05;
      const lane = [0,-.68,.68][i%3];
      Object.assign(this.actors[id],{p:plus(sample(this.queue,at).p,lane,0),queueAt:at});
    });
    this.story = shiftScore(this);
    this.cue = this.story.next().value;
    this.cueStart = 0;
    this.settle();
    if (checkpoint!=='march') {
      for (let i=0; i<120*HZ*8 && !(checkpoint in this.marks); i++) {
        if (this.cue?.input) this.input(this.cue.input);
        else this.step();
      }
      if (!(checkpoint in this.marks)) throw Error('Checkpoint unavailable.');
    }
  }

  get waiting() { return this.cue?.input; }
  get ended() { return this.cue===undefined; }
  get canDispatch() {
    return this.s.receiving.length>0 && this.s.trucks===1 && !this.s.truck && !this.s.bell;
  }

  emit(event,id,detail) {
    super.emit(event,id,{presentation:(this.screenTick ?? 0)/HZ,...detail});
  }

  mark(id) {
    this.marks[id] = this.screenTick/HZ;
    this.emit(id);
  }

  line(speaker, line, seconds, overlap) {
    const duration = seconds ?? Math.max(1.05,line.split(/\s+/).length/3.45+.44);
    this.captions.push({speaker,line,until:this.screenTick+ticks(duration)});
    this.emit('speech',null,{speaker,line,duration:ticks(duration)/HZ});
    return duration-(overlap ?? 0);
  }

  shot(label, ...targets) {
    this.camera = {label,targets};
    this.emit('camera',null,{label});
  }

  track(label, ...targets) {
    this.shot(label,...targets);
    this.camera.track = true;
  }

  when(test, action) {
    this.workRules.push({test,action});
  }

  face(id,to,pose={}) {
    const actor = this.actors[id];
    Object.assign(actor,{heading:direction(actor.p,this.actors[to]?.p ?? to),...pose});
  }

  walk(id, points, pace=WALK, seconds) {
    const path = [this.actors[id].p,...points];
    const metres = length(path);
    const duration = ticks(seconds ?? metres/pace);
    this.moves[id] = {path,metres,start:this.tick,end:this.tick+Math.max(1,duration)};
    this.emit('stage-walk',null,{actor:id,points:path,seconds:duration/HZ});
  }

  routed(id,to,viaBridge=false) {
    const path = this.path(this.actors[id],to,false,viaBridge);
    if (!path) throw Error('No floor route for '+id+' to '+to.join(', '));
    this.assign(id,'stage-walk',null,{path},['walk-intercept']);
  }

  moveQueue(first, grouped = false) {
    const front = crew.indexOf(first);
    crew.slice(front).forEach((id,i) => {
      const from = this.actors[id].queueAt ?? 0;
      const at = this.queueLength-i*1.05;
      if (at<=from) return;
      const points = this.queue.filter((_,i) => {
        const metre = length(this.queue.slice(0,i+1));
        return metre>from && metre<at;
      });
      this.walk(id,[...points,sample(this.queue,at).p],grouped ? 1.65 : WALK);
      this.actors[id].queueAt = at;
    });
  }

  inspect(id,holder='LIMEN',point=this.score.desk.card) {
    this.cards[id] = holder;
    this.card = {id,p:point,holder};
    this.face(id,holder,{lean:.30,bend:id==='sam' ? 1 : .4,reach:this.card.p});
    this.face(holder,id,{reach:this.card.p});
    this.emit('id-check',null,{worker:id,holder});
  }

  offerBobCard() {
    const {bob,LIMEN} = this.actors;
    const from = plus(bob.p,.43,-.68);
    const to = plus(LIMEN.p,-.43,-.74);
    this.card = {id:'bob',p:from,holder:'bob'};
    this.face('bob','LIMEN',{reach:from,lean:.22});
    this.face('LIMEN',from,{reach:to,lean:-.17});
    const end = this.tick+ticks(.45);
    this.cardTransfer = {from,to,start:this.tick,end};
  }

  get inspectionLift() {
    if (this.marks['fifteen-end']!==undefined) return 1;
    const swing = this.inspectionSwing;
    if (!swing) return 0;
    const progress = Math.min(1,(this.tick-swing.start)/ticks(.25));
    return swing.open ? progress : 1-progress;
  }

  swingInspection(open,actor) {
    this.inspectionSwing = {open,start:this.tick};
    this.emit(open ? 'inspection-opening' : 'inspection-closing',null,{actor});
  }

  passInspection(id) {
    this.swingInspection(true,id);
    this.when(()=>this.actors[id].p[1]>=this.score.inspection[1]+.5,
      ()=>this.swingInspection(false,id));
  }

  clear(id,destination) {
    this.cards[id] = id;
    this.card = null;
    this.clearances.push(id);
    this.actors[id].reach = null;
    this.actors[id].bend = this.actors[id].lean = 0;
    this.actors.LIMEN.reach = null;
    this.emit('clearance',null,{worker:id,post:destination,card:id,ordinal:this.clearances.length});
  }

  enterForge(id) {
    const {paths} = this.score;
    this.walk(id,[...paths['walk-boom'].slice(1),...paths['walk-door'].slice(1),
      ...paths['conveyor-entry'].slice(1)]);
  }

  breakForGate(id, lane, crossing, yard) {
    const gate = plus(this.data.aperture.forgeGate.p,lane,0);
    const reader = plus(this.score.inspection,lane,-.12);
    const path = this.path(this.actors[id],plus(gate,0,.55));
    if (!path) throw Error('Checkout route blocked for '+id);
    const full = [...path.points,gate,reader];
    const metres = length(full);
    // The shout catches the end of a stride. A second continuous path resumes
    // from the exact point where that stride ended.
    const pace = metres/(crossing-(this.tick-this.bellTick)/HZ-1.2);
    const covered = Math.min(metres*.69,pace*(3-(this.tick-this.bellTick)/HZ));
    const turn = sample(full,covered).p;
    const before = full.slice(1).filter((_,i) => length(full.slice(0,i+2))<covered);
    this.walk(id,[...before,turn],pace,Math.min(3,crossing)-(this.tick-this.bellTick)/HZ);
    this.emit('departure',null,{actor:id,pace});
    const rest = full.slice(1).filter((_,i) => length(full.slice(0,i+2))>covered);
    this.exitRoutes[id] = {rest,crossing,yard};
  }

  resumeExit(id) {
    const {crossing,rest,yard} = this.exitRoutes[id];
    const remaining = crossing-(this.tick-this.bellTick)/HZ;
    this.walk(id,rest,WALK,remaining);
    this.when(() => !this.moves[id],() => {
      this.out.push(id);
      this.crossings.push({id,p:this.actors[id].p,time:this.screenTick/HZ});
      this.emit('checkout-crossing',null,{actor:id,ordinal:this.crossings.length,p:this.actors[id].p});
      this.walkToYard(id,yard,4.4);
    });
  }

  walkToYard(id,yard,pace) {
    const route = [...this.entry.slice(1,8).reverse(),yard];
    this.walk(id,route,pace);
  }

  startCall(number) {
    const actor = this.actors.STILETTO;
    const score = this.score;
    const path = number===1 ? score.paths.approach :
      this.path(actor,score.device.approach)?.points.concat([score.device.stand]);
    if (!path) throw Error('Conveyor intercom approach is blocked.');
    this.intercom = new DayOneCall({...score, paths:{...score.paths,approach:path}},this.data);
    this.callNumber = number;
    this.intercom.enter(this.intercom.timeline.find(cue => cue.phase==='approach'));
  }

  ring(marker) {
    this.phone = 'ringing';
    this.mark(marker);
    const actor = this.actors.STILETTO;
    this.emit('phone-ring',null,{call:this.callNumber,fixture:this.score.device.id,stance:actor.p,
      facing:actor.heading,contact:this.intercom.present()});
  }

  input(key) {
    if (key==='new-truck') {
      return this.canDispatch && this.callTruck();
    }
    if (key!==this.waiting) return false;
    const actor = this.actors.STILETTO;
    if (!this.intercom.present() || !this.intercom.call) return false;
    if (key==='pickup') {
      this.phone = 'connected';
      this.shot('Conveyor · STILETTO at the highlighted receiver','STILETTO',this.score.device.face);
    }
    if (key==='dispatch') {
      if (!this.intercom.respond() || !this.callTruck()) return false;
      const {arrival,reverseDistance} = this.score;
      const turnUntil = this.tick+ticks(arrival.turnSeconds);
      Object.assign(this.s.truck,{turnUntil,reverseDistance,due:turnUntil+ticks(arrival.reverseSeconds)});
      this.phone = null;
    }
    if (key==='medium') {
      this.setSpeed(medium);
      this.intercom.withdraw();
      actor.reach = null;
      this.intercom = null;
      this.phone = null;
      this.emit('hangup',null,{call:2});
    }
    this.emit('operator-input',null,{key,call:this.callNumber});
    this.advanceCue();
    this.settle();
    return true;
  }

  entryClear(mark, horizon=0) {
    return this.pieces.every(p => p.owner!=='belt' ||
      p.metres>=mark+tuning.spacing || p.metres+(this.on ? this.speed*horizon : 0)<=mark-tuning.spacing);
  }

  callTruck() {
    if (!super.callTruck()) return false;
    if (this.s.trucks===1) for (const id of this.s.truck.ids.slice(0,3))
      Object.assign(this.piece(id),{bad:false,escape:false,prepFault:false});
    return true;
  }

  availableUnload(id,worker) {
    return this.s.truck?.phase==='docked' && this.piece(id)?.owner==='truck' &&
      !this.piece(id).claim && this.free(worker) && this.shelfPlace(true)>=0;
  }

  availablePrep(id,worker) {
    const shelf = this.s.shelves.indexOf(id);
    return this.free(worker) && shelf>=0 && !this.s.prep[0] &&
      !this.s.reservations['prep:0'] && !this.s.reservations['stack:'+this.g.shelves[shelf].stack];
  }

  unload(id,worker) {
    const shelf = this.shelfPlace(true);
    if (shelf<0 || !this.availableUnload(id,worker))
      throw Error('Unavailable unload for #'+id);
    this.assign(worker,'unload',id,{shelf},['approach-truck','board-truck','step-onto-bed','walk-bed',
      'lift-tray','carry-bed','exit-truck','step-off-bed','carry-to-shelf','seat-shelf'],['stack:'+this.g.shelves[shelf].stack]);
  }

  prep(id,worker,slot=0) {
    const shelf = this.s.shelves.indexOf(id);
    this.assign(worker,'prep',id,{shelf,slot},
      ['walk-shelf','lift-shelf','carry-to-prep','seat-prep','prep-work','prep-output'],
      ['prep:'+slot,'stack:'+this.g.shelves[shelf].stack]);
  }

  load(id,worker,hold=false) {
    const ready = this.s.ready.indexOf(id);
    this.assign(worker,'load',id,{ready},['walk-ready','lift-ready','carry-to-load',...(hold ? [] : ['place-load'])],
      ['loader','entry:load']);
  }

  releaseLoad(id,worker) {
    this.assign(worker,'load',id,{},['place-load'],['loader','entry:load']);
  }

  wash(id,slot,manual=false) {
    const p = this.piece(id);
    const actor = this.actors.bob;
    if (this.s.wash[slot] || this.s.reservations['wash:'+slot]) throw Error('Wash bay occupied.');
    const target = manual ? {...this.g.load,foot:plus(this.g.load.p,0,1.29)} : this.g.dirty;
    const path = this.path(actor,target.foot);
    if (!path || !this.recover('bob',p,slot,{target,path},true)) throw Error('No reach for Wash.');
  }

  returnClean(id) {
    this.assign('bob','return',id,{slot:this.s.wash.indexOf(id)},
      ['walk-wash','lift-wash','walk-return','place-return'],['entry:clean']);
  }

  stroke(id) {
    const p = this.piece(id);
    if (!p.washed || p.owner!=='belt' || p.metres<this.data.belt.press || !this.free('max'))
      throw Error('Press requires a washed tray at the die and free operator.');
    this.emit('press-start',id,{actor:'max'});
    this.s.press = id;
    this.transfer(id,'press',p.p,'max');
    this.assign('max','press',id,{},['press']);
  }

  ship(id,worker) {
    const slot = this.s.slots.indexOf(id);
    const seat = plus(this.data.logisticsSeat,0,this.s.receiving.length*.86-.43);
    this.assign(worker,'shipment',id,{slot,seat},['walk-rack','lift-rack','carry-receipt',
      'accept-receipt','return-rack',...(worker==='max' ? ['return-press'] : [])]);
  }

  endTask(actor,task) {
    if (task.phase==='accept-receipt') {
      const p = this.piece(task.id);
      this.s.receiving.push(p.id);
      this.s.lastReceipt = p.id;
      p.received = true;
      this.emit('logistics-receipt',p.id,{actor:actor.id,face:task.grip});
      if (this.s.receiving.length===1) this.mark('first-receipt');
    }
    super.endTask(actor,task);
    if (task.phase==='place-return' && task.id===1) this.mark('first-clean-return');
    if (task.phase==='lift-rack') this.emit('shipment-lift',task.id,{actor:actor.id});
    if (task.phase==='walk-intercept' && actor.id==='kit' && distance(actor.p,this.data.cp.driveControl.foot)<.01)
      this.mark('kit-ready');
  }

  drive(on,reason) {
    if (this.requestDrive(on,reason))
      this.assign('kit','drive',null,{},['walk-drive','drive-contact'],['drive']);
  }

  stageMotion() {
    if (this.cardTransfer) {
      const {from,to,start,end} = this.cardTransfer;
      const progress = (this.tick-start)/(end-start);
      this.card.p = from.map((value,i)=>value+(to[i]-value)*progress);
      this.actors.bob.reach = this.card.p;
      if (this.tick===end) {
        this.cardTransfer = null;
        this.inspect('bob','LIMEN',to);
        Object.assign(this.actors.bob,{reach:null,lean:.08,bend:0});
        this.face('LIMEN',to,{lean:-.17});
      }
    }
    for (const [id,move] of Object.entries(this.moves)) {
      const f = Math.min(1,(this.tick-move.start)/(move.end-move.start));
      const actor = this.actors[id], previous = actor.p;
      Object.assign(actor,sample(move.path,move.metres*f),{move:f<1});
      const gate = this.data.aperture.forgeGate;
      if (id==='STILETTO' && this.marks['desk-resumes']===undefined) {
        for (const aperture of [this.data.aperture.inspection,gate]) {
          if (previous[1]<aperture.fixed && actor.p[1]>=aperture.fixed)
            this.emit('stiletto-entry-crossing',null,{door:aperture.id,p:actor.p,lift:this.inspectionLift});
        }
      }
      if (this.exitRoutes?.[id] && previous[1]>=gate.fixed && actor.p[1]<gate.fixed)
        this.emit('exit-forge-gate',null,{actor:id,p:actor.p});
      if (f===1) delete this.moves[id];
    }
    if (this.intercom) {
      this.intercom.advance(1/HZ);
      const touching = ['press','waiting'].includes(this.intercom.phase);
      Object.assign(this.actors.STILETTO,this.intercom.actor,{reach:touching ? this.score.device.face : null});
    }
  }

  gateWork() {
    this.advanceTruck();
    const truck = this.s.truck;
    if (truck?.phase!=='docked') return;
    const aboard = truck.ids.filter(id => this.piece(id).owner==='truck');
    if (!aboard.length && !Object.values(this.actors).some(actor => actor.bed ||
      actor.job?.type==='unload' && actor.job.phases.includes('step-off-bed'))) {
      Object.assign(truck,{phase:'departing',start:this.tick,due:this.tick+ticks(tuning.depart)});
      this.emit('truck-depart',null,{truck:truck.number});
    } else if (truck.number===2 && !this.s.bell) {
      for (const worker of ['ben','sam','jo']) {
        const third = this.piece(3);
        const scripted = worker==='sam' && third.prep!=='sound' || worker==='jo' && third.metres===undefined;
        if (!this.arrived.has(worker) || this.closing || scripted) continue;
        const id = aboard.find(id => this.availableUnload(id,worker));
        if (id) this.unload(id,worker);
      }
    }
  }

  advanceCue() {
    this.cue = this.story.next().value;
    this.cueStart = this.tick;
  }

  settle() {
    while (!this.ended && !this.cue.input) {
      if (this.cue.cut) {
        const from = this.tick;
        // Every off-camera tick runs the same workers, custody and timers.
        while (!this.cue.until()) {
          if (this.tick-from>=120*HZ) throw Error('Edit did not resolve: '+this.cue.cut);
          this.worldStep();
        }
        if (this.tick>from) this.emit('presentation-cut',null,{label:this.cue.cut,fromTick:from});
      } else if (!(typeof this.cue==='function' ? this.cue() : this.tick-this.cueStart>=ticks(this.cue))) {
        break;
      }
      this.advanceCue();
    }
  }

  step() {
    if (this.waiting || this.ended) return;
    this.screenTick++;
    this.captions = this.captions.filter(line => line.until>this.screenTick);
    this.worldStep();
    this.settle();
  }

  worldStep() {
    this.s.tick++;
    this.stageMotion();
    this.advanceWorkers();
    this.advanceBelt();
    this.timers();
    for (const rule of this.workRules.slice()) {
      if (!rule.test()) continue;
      this.workRules.splice(this.workRules.indexOf(rule),1);
      rule.action();
    }
    this.gateWork();
  }

  projection() {
    const frame = super.projection();
    for (const p of this.pieces.filter(p => p.received && p.id!==this.s.lastReceipt))
      frame.stock.push({...p,point:p.p,heading:[1,0],appearance:'pressed'});
    return frame;
  }

  inventory() {
    return this.pieces.map(({id,owner,truck,prep,washed,finished,received,loss}) =>
      ({id,truck,owner,prep,washed,finished,received,loss}));
  }

  review() {
    const positions = Object.fromEntries(Object.entries(this.actors).map(([id,actor])=>[id,[...actor.p]]));
    return {duration:this.screenTick/HZ, crosses:this.crossings, marks:{...this.marks},cleared:[...this.clearances],cards:{...this.cards},exited:[...this.out],
      positions,supervisorsMoving:['LIMEN','STILETTO'].every(id=>Boolean(this.moves[id])),counts:this.counts(),bellInventory:this.bellInventory,pieces:this.inventory(),events:this.events};
  }
}

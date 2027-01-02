import {beltPose, distance, length, plus} from '../../../../../docs/loopforge/game-design/level-design-studio/model.mjs';
import {checkWorkingFloor, mix, motion, truckGeometry} from './run-geometry.mjs';
import {HZ, ticks, tuning} from './run-tuning.mjs';

export {HZ,ticks,tuning};
export const takes = {
  normal:'Ordinary · week 1',
  week2:'Ordinary · week 2 Theatre scheduled',
  intake:'Intake under pressure',
  'fast-pickup':'Bob · fast pickup',
  wash:'Three staggered washes',
  'dirty-slow':'Dirty past bridge · slow',
  'dirty-fast':'Dirty past bridge · fast',
  'dirty-stop':'Dirty past bridge · drive recovery',
  'order':'STILETTO · audible retrieval order',
  'blades':'STILETTO · blades and recovery',
  'rack-early':'Fourth output · early pickup',
  'rack-late':'Fourth output · late pickup',
  'rack-stop':'Fourth output · walk, stop, clear, restart',
  breakdown:'Drive breakdown and repair',
  theatre:'Week 2 · Theatre scheduled and occupied',
};
export const windows = {
  normal:275,week2:540,intake:260,'fast-pickup':12,wash:155,'dirty-slow':130,'dirty-fast':70,'dirty-stop':155,order:104,blades:104,
  'rack-early':75,'rack-late':75,'rack-stop':90,breakdown:78,theatre:340,
};
const intake = ['sam','ben','mae','jo'];
const isIntake = id => intake.includes(id);
const empty = count => Array(count).fill(null);
const seconds = tick => tick/HZ;
const clone = value => structuredClone(value);
const clamp = n => Math.max(0,Math.min(1,n));
const face = (p,q) => {
  const dist = distance(p,q);
  return dist ? q.map((n,i) => (n-p[i])/dist) : [0,1];
};
const indexOf = (list,id) => list.indexOf(id);
const count = array => array.filter(id => id !== null).length;
const seed = n => {
  let hash = Math.imul(n ^ (n>>>16),0x45d9f3b);
  hash = Math.imul(hash ^ (hash>>>16),0x45d9f3b);
  return ((hash ^ (hash>>>16))>>>0)/4294967296;
};

function initialWorker(id,p) {
  return {id,p,heading:[0,1],strength:tuning.strengths[id],task:null,job:null,cargo:null,bed:false,
    emptyMetres:0,loadedMetres:0,liftSeconds:0,placeSeconds:0,exposure:0,risk:0,handled:0};
}

export class TruckRun {
  constructor(data,take='normal') {
    if (!(take in takes)) throw Error('Unknown rehearsal checkpoint.');
    this.data = data;
    this.g = truckGeometry(data);
    checkWorkingFloor(data,this.g);
    this.take = take;
    const {g} = this;
    this.s = {
      tick:0,speed:tuning.speed,powered:0,on:false,broken:false,driveOrder:null,autoProtect:true,
      trucks:0,truck:null,pieces:[],shelves:empty(8),prep:empty(2),ready:empty(2),wash:empty(3),
      slots:empty(3),press:null,cradle:null,waiting:null,reservations:{},events:[],
      crew:{},week:1,stiletto:'blades',knowledge:{},pickerAt:0,lastReceipt:null,
    };
    const {cp} = data;
    for (const [id,p] of Object.entries({
      sam:g.park[0],ben:g.park[1],mae:g.prep[0].foot,jo:g.stock[0].take,
      bob:g.dirty.foot,kit:cp.driveControl.foot,max:cp.pressControl.foot,
      lou:g.slots[1].foot,ed:plus(data.logisticsReceive,.64,-1.16),STILETTO:plus(g.recovery.at(-1).foot,.55,-.65),
    })) this.s.crew[id] = initialWorker(id,p);
    this.checkpoint(take);
  }

  get tick() { return this.s.tick; }
  get pieces() { return this.s.pieces; }
  get events() { return this.s.events; }
  get actors() { return this.s.crew; }
  get speed() { return this.s.speed; }
  get on() { return this.s.on; }
  get slots() { return this.s.slots; }
  piece(id) { return id ? this.pieces[id-1] : null; }
  snapshot() { return clone(this.s); }
  free(id) { return !this.actors[id].job && !this.actors[id].task && !this.actors[id].cargo; }

  emit(event,id=null,detail={}) {
    this.events.push({tick:this.tick,time:seconds(this.tick),event,...(id ? {id} : {}),...clone(detail)});
  }

  add(owner,p,detail={}) {
    const id = this.pieces.length+1;
    this.pieces.push({id,owner,p,truck:null,tray:null,bad:false,prep:'raw',washed:false,finished:false,
      racked:false,received:false,loss:null,claim:null,cause:null,...detail});
    return id;
  }

  checkpoint(take) {
    if (take === 'normal') return;
    const {s,g,actors,data:d} = this;
    if (['week2','theatre'].includes(take)) {
      s.week = 2;
      actors.theatre = initialWorker('theatre',plus(d.theatreReceive,.54,-1.19));
      if (take==='week2') return;
    }
    s.on = true;
    const belt = (metres,detail={}) => this.add('belt',beltPose(d.belt,metres).p,{metres,prep:'sound',...detail});
    const wash = (i,finish) => {
      const id = this.add('wash',g.washPlaces[i].p,{prep:'sound',due:ticks(finish)});
      s.wash[i] = id;
      return id;
    };
    const rack = () => g.slots.forEach((slot,i) => {
      s.slots[i] = this.add('rack',slot.p,{prep:'sound',washed:true,finished:true,racked:true});
    });
    if (take === 'intake') {
      const waiting = Array.from({length:7},(_,i) => this.add('shelf',g.shelves[i].p,{bad:i===0,prepFault:i===1}));
      waiting.forEach((id,i) => { s.shelves[i] = id; });
      s.ready[0] = this.add('ready',g.stock[0].p,{prep:'sound'});
      this.callTruck();
      s.truck.phase = 'docked';
      const sam = actors.sam;
      sam.bed = true;
      sam.p = g.sillFoot;
      actors.ben.p = g.prep[1].foot;
    } else if (take === 'fast-pickup') {
      s.speed = tuning.speeds.at(-1);
      s.ready[0] = this.add('ready',g.stock[0].p,{prep:'sound'});
    } else if (take === 'wash') {
      wash(0,1.4); wash(1,9); wash(2,15);
      belt(g.dirty.mark-.20);
      belt(g.load.mark);
    } else if (take.startsWith('dirty-') || ['order','blades'].includes(take)) {
      s.stiletto = take.startsWith('dirty-') ? 'observe' : take;
      s.autoProtect = take==='dirty-stop';
      const id = belt(d.belt.bridge-d.obj.bridge.w/2-.32,{cause:'wash worker committed to clean return'});
      wash(0,5.4); wash(1,13.5);
      const cargo = this.add('bob',g.washPlaces[2].p,{prep:'sound',washed:true});
      actors.bob.p = g.washPlaces[2].foot;
      actors.bob.cargo = cargo;
      this.assign('bob','return',cargo,{slot:2,takeAlready:true},['walk-return','place-return']);
      actors.STILETTO.p = plus(g.recovery.at(-1).foot,.55,-.65);
      actors.kit.p = g.nav.crossing.at(-4);
      actors.kit.elevation = d.obj.bridge.underside+d.obj.bridge.slab;
      if (take==='dirty-stop') {
        actors.kit.p = plus([d.obj.drive.x,d.obj.drive.y],d.obj.drive.w/2+.74,0);
        actors.kit.elevation = 0;
        s.speed = 1.15;
      } else if (take.startsWith('dirty-')) {
        // The same observer and previously committed load are present in both takes.
        // The dial is the sole intervention. The kit sighting must come from the moving tray.
        actors.STILETTO.p = plus(g.recovery.at(-1).foot,.55,-.65);
        s.speed = take.endsWith('slow') ? tuning.speeds[0] : tuning.speeds.at(-1);
      } else {
        actors.kit.p = plus(g.recovery.at(-1).foot,1.45,-.77);
        actors.kit.elevation = 0;
        s.speed = .65;
      }
      s.knowledge[id] = {observers:{},order:null,suspect:null};
    } else if (take.startsWith('rack-') || take === 'breakdown' || take === 'theatre') {
      rack();
      if (take.startsWith('rack-')) {
        s.autoProtect = take === 'rack-stop';
        s.pickerAt = ticks(take === 'rack-early' ? 1 : 10);
        actors.lou.p = plus(g.slots[0].foot,.42,-.80);
        actors.kit.p = plus(d.cp.driveControl.foot,3.4,1.7);
      }
      belt(d.belt.press-2.2,{washed:true});
      if (take === 'breakdown') { s.breakdownAt = ticks(2.5); s.autoProtect = false; }
      if (take === 'theatre') {
        s.cradle = this.add('cradle',d.cradleSeat,{prep:'sound',washed:true,finished:true,due:ticks(tuning.conditioning)});
      }
    }
    this.emit('checkpoint',null,{week:s.week});
  }

  callTruck() {
    const {s,g} = this;
    if (s.truck) return false;
    const number = ++s.trucks;
    const ids = g.bed.map((p,i) => {
      const id = this.pieces.length+1;
      const bad = id%tuning.stock.badEvery===tuning.stock.badDetectedResidue;
      return this.add('truck',p,{truck:number,tray:i,bad,escape:bad && id%tuning.stock.escapeEvery===tuning.stock.escapeResidue,prepFault:id%tuning.stock.prepErrorEvery===0});
    });
    s.truck = {number,ids,phase:'approaching',start:this.tick,due:this.tick+ticks(tuning.dock)};
    this.emit('gate-call',null,{truck:number,ids});
    for (const id of intake) {
      const actor = this.actors[id];
      if (actor.job?.type==='idle-round') this.recall(actor);
    }
    return true;
  }

  setSpeed(speed) {
    if (!tuning.speeds.includes(speed) || speed === this.speed) return false;
    this.s.speed = speed;
    this.emit('belt-speed',null,{speed});
    return true;
  }

  requestDrive(on,reason) {
    if (this.s.driveOrder || this.on === on) return false;
    this.s.driveOrder = {on,reason,tick:this.tick};
    this.emit(on ? 'restart-request' : 'stop-request',null,{actor:'kit',reason});
    return true;
  }

  transfer(id,owner,p,actor,detail={}) {
    const piece = this.piece(id), prior = piece.owner;
    Object.assign(piece,{owner,p});
    this.emit('custody',id,{from:prior,to:owner,actor,p,...detail});
  }

  hold(actor,id,detail) {
    actor.cargo = id;
    this.transfer(id,actor.id,actor.p,actor.id,detail);
  }

  place(actor,id,owner,p,detail) {
    actor.cargo = null;
    this.transfer(id,owner,p,actor.id,detail);
  }

  assign(actorId,type,id,detail,phases,keys=[]) {
    const actor = this.actors[actorId];
    if (id) this.piece(id).claim = actorId;
    for (const key of keys) this.s.reservations[key] = actorId;
    actor.job = {type,id,keys,phases:[...phases],...detail};
    this.emit('job-commit',id,{actor:actorId,job:type,reserved:[...keys],from:actor.p,
      ...(detail.target?.mark!==undefined ? {intercept:detail.target.mark,deadline:detail.deadline} : {})});
    this.next(actor);
  }

  finish(actor) {
    const {job} = actor;
    if (job.id && this.piece(job.id).claim === actor.id) this.piece(job.id).claim = null;
    for (const key of job.keys) if (this.s.reservations[key] === actor.id) delete this.s.reservations[key];
    this.emit('job-end',job.id,{actor:actor.id,job:job.type});
    actor.job = null;
  }

  resetPhase(actor,phase) { actor.job.phases.unshift(phase); }

  path(actor,to,loaded=false,bridgeOnly=false) {
    if (actor.p === to || distance(actor.p,to)<.001) return {points:[actor.p,to],bridge:[]};
    return this.g.nav.route(actor.p,to,loaded,bridgeOnly);
  }

  routeTask(actor,phase,path,loaded,doors=[]) {
    if (!path) throw Error('No path for '+actor.id+' · '+phase);
    const walk = motion(path,actor.strength,loaded,this.data.obj.bridge);
    const doorMarks = doors.map(key => ({key,index:path.points.findIndex(p => distance(p,this.data.aperture[key].p)<.01)}));
    actor.task = {phase,start:this.tick,end:this.tick+Math.max(1,ticks(walk.seconds)),walk,doorMarks,id:actor.job.id,loaded};
    this.emit('walk-start',actor.job.id,{actor:actor.id,phase,loaded,metres:walk.metres,
      plannedSeconds:seconds(ticks(walk.seconds)),points:path.points,bridge:path.bridge});
  }

  work(actor,phase,duration,p,kind) {
    if (p) actor.heading = face(actor.p,p);
    actor.task = {phase,start:this.tick,end:this.tick+ticks(duration),grip:p,kind,id:actor.job.id};
    this.emit('work-start',actor.job.id,{actor:actor.id,phase,point:p,stance:actor.p,seconds:seconds(ticks(duration))});
  }

  handle(actor,phase,kind,p) {
    this.work(actor,phase,(kind === 'lift' ? tuning.lift : tuning.place)/actor.strength,p,kind);
  }

  next(actor) {
    const j = actor.job;
    if (!j) return;
    const phase = j.phases.shift();
    if (!phase) { this.finish(actor); return; }
    const {g,s,data:d} = this;
    const p = this.piece(j.id);
    const open = (to,loaded=false) => this.routeTask(actor,phase,this.path(actor,to,loaded),loaded);
    const explicit = (points,loaded=false,doors) =>
      this.routeTask(actor,phase,{points,bridge:[]},loaded,doors);
    const lift = at => this.handle(actor,phase,'lift',at);
    const place = at => this.handle(actor,phase,'place',at);
    switch (phase) {
      case 'approach-truck': open(g.clearTruck); break;
      case 'board-truck': explicit([actor.p,g.sillFoot],false,['unload']); break;
      case 'step-onto-bed': this.work(actor,phase,tuning.board,undefined,'work'); break;
      case 'walk-bed': explicit([actor.p,g.bedFeet[p.tray]]); break;
      case 'lift-tray': lift(p.p); break;
      case 'carry-bed': explicit([actor.p,g.sillFoot],true); break;
      case 'exit-truck': explicit([actor.p,g.clearTruck],Boolean(actor.cargo),['unload']); break;
      case 'step-off-bed': this.work(actor,phase,tuning.board,undefined,'work'); break;
      case 'leave-shutter': open(j.park); break;
      case 'carry-to-shelf': open(g.shelves[j.shelf].put,true); break;
      case 'seat-shelf': place(g.shelves[j.shelf].p); break;
      case 'walk-shelf': open(g.shelves[j.shelf].take); break;
      case 'lift-shelf':
      case 'lift-prep':
      case 'lift-ready':
      case 'lift-wash':
      case 'lift-rack':
      case 'lift-cutoff':
      case 'lift-theatre':
      case 'lift-wait':
      case 'lift-cradle': lift(p.p); break;
      case 'carry-to-prep': open(g.prep[j.slot].foot,true); break;
      case 'seat-prep': place(g.prep[j.slot].p); break;
      case 'prep-work': this.work(actor,phase,tuning.prep,g.prep[j.slot].p,'work'); break;
      case 'prep-output': {
        const ready = this.freePlace('ready');
        const discard = p.prep === 'detected-bad' || p.prep === 'botched';
        if (discard) {
          const worker = this.actors[s.reservations['discard-face']];
          if (worker?.job?.type==='discard-work' && worker.task?.phase==='walk-discard') this.recall(worker);
          if (s.reservations['discard-face']) { this.resetPhase(actor,phase); break; }
          this.reserve(actor,'discard-face');
        } else {
          if (ready<0) { this.resetPhase(actor,phase); break; }
          j.ready = ready;
          this.reserve(actor,'ready',ready);
        }
        j.phases.unshift('lift-prep',discard ? 'carry-to-discard' : 'carry-to-ready',discard ? 'discard' : 'seat-ready');
        this.next(actor);
        break;
      }
      case 'carry-to-discard': open(g.discardFace.foot,true); break;
      case 'discard': {
        const piles = g.discardSeats.map((_,i) => this.pieces.filter(p => p.owner==='discard' && p.pile===i).length);
        j.pile = piles.indexOf(Math.min(...piles));
        place(g.discardSeats[j.pile]);
        break;
      }
      case 'walk-discard': open(g.discardFace.foot); break;
      case 'process-discard':
        this.emit('discard-work-start',p.id,{actor:actor.id,cause:p.loss,p:p.p});
        this.work(actor,phase,tuning.discardWork/actor.strength,p.p,'contact');
        break;
      case 'idle-walk': this.routeTask(actor,phase,j.path,false); break;
      case 'idle-pause': this.work(actor,phase,tuning.idlePause,undefined,'work'); break;
      case 'carry-to-ready': open(g.stock[j.ready].foot,true); break;
      case 'seat-ready': place(g.stock[j.ready].p); break;
      case 'walk-ready': open(g.stock[j.ready].take); break;
      case 'carry-to-load': open(g.load.foot,true); break;
      case 'walk-intercept': this.routeTask(actor,phase,j.path,false); break;
      case 'grip-lift': {
        if (p.owner!=='belt' || p.metres>g.dirty.last || !this.on && distance(actor.p,p.p)>tuning.reach) {
          this.emit('intercept-missed',p.id,{actor:actor.id,point:g.dirty.p,actual:p.metres});
          this.finish(actor);
        } else if (distance(actor.p,p.p)<=tuning.reach) {
          j.gripMark = p.metres;
          this.emit('intercept-grip',p.id,{actor:actor.id,mark:p.metres,p:p.p,stance:actor.p,
            reach:distance(actor.p,p.p),speed:this.speed});
          this.hold(actor,p.id,{contact:p.p,mark:p.metres});
          lift(p.p);
        } else this.resetPhase(actor,phase);
        break;
      }
      case 'intercept': {
        if (p.owner !== 'belt' || p.metres > j.target.mark+.37) {
          this.emit('intercept-missed',j.id,{actor:actor.id,point:j.target.p,actual:p.metres});
          this.finish(actor);
          break;
        }
        const duration = tuning.lift/actor.strength;
        const lead = this.on ? this.speed*duration : 0;
        if (p.metres >= j.target.mark-Math.min(.72,lead+.10) &&
            distance(actor.p,p.p)<=tuning.reach) {
          this.work(actor,phase,duration,p.p,'lift');
        } else this.resetPhase(actor,phase);
        break;
      }
      case 'carry-to-wash':
        this.routeTask(actor,phase,j.returnPath ?? this.path(actor,g.washPlaces[j.slot].foot,true),true); break;
      case 'seat-wash': place(g.washPlaces[j.slot].p); break;
      case 'walk-wash': open(g.washPlaces[j.slot].foot); break;
      case 'walk-cutoff': open(p.cutFoot); break;
      case 'walk-return': open(g.clean.foot,true); break;
      case 'place-load':
      case 'place-return': {
        const mark = phase === 'place-load' ? g.load : g.clean;
        if (this.entryClear(mark.mark,tuning.place/actor.strength)) {
          place(mark.p);
        } else {
          if (!j.blocked) this.emit('belt-space-wait',j.id,{actor:actor.id,mark:mark.mark});
          j.blocked = true;
          this.resetPhase(actor,phase);
        }
        break;
      }
      case 'walk-drive': open(d.cp.driveControl.foot); break;
      case 'drive-contact': this.work(actor,phase,tuning.drive,d.cp.driveControl.working,'contact'); break;
      case 'press': this.work(actor,phase,tuning.press,d.cp.pressControl.working,'contact'); break;
      case 'walk-rack': open(g.slots[j.slot].foot); break;
      case 'return-press': open(d.cp.pressControl.foot); break;
      case 'carry-receipt': {
        const at = s.week === 2 ? d.toTheatre : d.toLogistics;
        explicit([actor.p,...at.slice(1)],true,[s.week === 2 ? 'theatreDoor' : 'logisticsDoor']);
        break;
      }
      case 'handoff': {
        const recipient = this.actors[j.recipient];
        if (recipient.cargo || recipient.job) { this.resetPhase(actor,phase); break; }
        place(mix(actor.p,recipient.p,.54));
        break;
      }
      case 'return-rack': {
        const at = s.week === 2 ? d.toTheatre : d.toLogistics;
        explicit([actor.p,...at.slice(0,-1).reverse()],false,[s.week === 2 ? 'theatreDoor' : 'logisticsDoor']);
        break;
      }
      case 'accept-receipt': place(j.seat ?? d.logisticsSeat); break;
      case 'carry-wait': explicit([actor.p,d.theatreReceive,...d.toWait.slice(1)],true); break;
      case 'seat-wait': place(g.waitSeat); break;
      case 'walk-wait': open(g.waitSeat); break;
      case 'walk-cradle': open(d.cradle); break;
      case 'carry-cradle': {
        if (j.fromWait) open(d.cradle,true);
        else explicit([actor.p,d.theatreReceive,...d.toCradle.slice(1)],true);
        break;
      }
      case 'seat-cradle': place(d.cradleSeat); break;
      case 'carry-conditioned': explicit([actor.p,...d.conditioned.slice(1)],true,['southDoor']); break;
      case 'return-theatre': explicit([actor.p,...d.conditioned.slice(0,-1).reverse(),
        ...[...d.toCradle].reverse().slice(1),j.home],false,['southDoor']); break;
      case 'theatre-home': open(j.home); break;
      case 'order': this.work(actor,phase,.35,j.target,'contact'); break;
      case 'walk-blades': this.routeTask(actor,phase,j.path,false); break;
      case 'cut': {
        if (p.owner !== 'belt' || p.metres>j.target.mark+.40) { this.finish(actor); break; }
        if ((!this.on || p.metres>=j.target.mark-.37) && distance(actor.p,p.p)<=tuning.reach) this.work(actor,phase,.24,p.p,'blade');
        else if (!this.on) this.finish(actor);
        else this.resetPhase(actor,phase);
        break;
      }
    }
  }

  reserve(actor,kind,i) {
    const key = i===undefined ? kind : kind+':'+i;
    this.s.reservations[key] = actor.id;
    actor.job.keys.push(key);
  }

  releaseReservation(actor,key) {
    if (this.s.reservations[key]===actor.id) delete this.s.reservations[key];
    actor.job.keys = actor.job.keys.filter(held => held!==key);
  }

  freePlace(kind) {
    return this.s[kind].findIndex((id,i) => id === null && !this.s.reservations[kind+':'+i]);
  }

  clearPlace(kind,i,id,actor) {
    if (this.s[kind][i] !== id) throw Error('Invalid '+kind+' lift');
    this.s[kind][i] = null;
    this.emit(kind+'-clear',id,{actor:actor.id,slot:i+1,p:actor.p});
  }

  shelfPlace(unloading) {
    const {s,g} = this;
    for (const [stack] of g.stacks.entries()) {
      if (s.reservations['stack:'+stack]) continue;
      const base = stack*2, top = base+1;
      if (unloading && !s.shelves[top]) return s.shelves[base] ? top : base;
      if (!unloading && s.shelves[base]) return s.shelves[top] ? top : base;
    }
    return -1;
  }

  loaderReady(actor) {
    return !actor.bed && (this.free(actor.id) || actor.job?.type==='idle-round' ||
      actor.job?.type==='discard-work' && actor.task?.phase==='walk-discard');
  }

  recall(actor) {
    if (!actor.job) return;
    this.emit('idle-recall',actor.job.id,{actor:actor.id,from:actor.p,job:actor.job.type});
    actor.task = null;
    this.finish(actor);
  }

  idleWork() {
    const {s,g} = this;
    const crew = intake.map(id => this.actors[id]);
    const waste = this.pieces.reduce((top,p) => p.owner==='discard' &&
      (!top || p.discardTick>top.discardTick) ? p : top,null);
    if (waste && !waste.claim && !s.reservations['discard-face']) {
      const worker = crew.filter(a => this.loaderReady(a)).map(a => [a,this.path(a,g.discardFace.foot)])
        .filter(([,path]) => path).sort(([a,pathA],[b,pathB]) =>
          Number(a.id===waste.discardedBy)-Number(b.id===waste.discardedBy) ||
          length(pathA.points)-length(pathB.points))[0]?.[0];
      if (worker) {
        this.recall(worker);
        this.assign(worker.id,'discard-work',waste.id,{},['walk-discard','process-discard'],['discard-face']);
      }
    }
    for (const [i,actor] of crew.entries()) {
      if (actor.bed || !this.free(actor.id) || s.truck?.phase==='approaching') continue;
      const occupied = crew.map(a => a.job?.idleTarget).filter(Boolean);
      const start = (i+(actor.idleRounds??0))%g.idle.length;
      const choices = [...g.idle.slice(start),...g.idle.slice(0,start)];
      for (const destination of choices) {
        if (occupied.includes(destination) || distance(actor.p,destination)<.85) continue;
        const path = this.path(actor,destination);
        if (!path || path.bridge.length) continue;
        actor.idleRounds = (actor.idleRounds??0)+1;
        this.assign(actor.id,'idle-round',null,{path,idleTarget:destination},['idle-walk','idle-pause']);
        break;
      }
    }
  }

  handling(actor,task) {
    if (!['lift','place'].includes(task.kind)) return;
    const duration = seconds(task.end-task.start);
    const field = task.kind === 'lift' ? 'liftSeconds' : 'placeSeconds';
    actor[field] += duration;
    actor.handled++;
    const risk = tuning.risk.liftBase/(actor.strength*actor.strength);
    actor.risk = risk;
    actor.exposure += risk;
    const sample = seed((task.id??0)*573+actor.handled*7883+actor.id.charCodeAt(0)*99991);
    this.emit('handling',task.id,{actor:actor.id,phase:task.phase,seconds:duration,strength:actor.strength,
      immediateRisk:risk,exposure:actor.exposure,incident:sample<risk ? 'handling strain' : null});
  }

  endTask(actor,task) {
    const {s,g,data:d} = this, j = actor.job, id = j.id, p = this.piece(id);
    if (task.walk) this.emit('walk-end',id,{actor:actor.id,phase:task.phase,loaded:task.loaded,
      metres:task.walk.metres,seconds:seconds(this.tick-task.start),p:actor.p,exposure:actor.exposure});
    this.handling(actor,task);
    switch (task.phase) {
      case 'step-onto-bed':
        actor.bed = true; this.emit('truck-board',id,{actor:actor.id,truck:s.truck.number}); break;
      case 'step-off-bed':
        actor.bed = false; this.emit('truck-egress',id,{actor:actor.id,truck:s.truck.number,p:actor.p}); break;
      case 'lift-tray':
      case 'lift-cutoff':
      case 'lift-theatre': this.hold(actor,id); break;
      case 'seat-shelf':
        s.shelves[j.shelf] = id; this.place(actor,id,'shelf',g.shelves[j.shelf].p,{slot:j.shelf+1}); break;
      case 'lift-shelf':
        this.clearPlace('shelves',j.shelf,id,actor); this.hold(actor,id,{slot:j.shelf+1});
        this.releaseReservation(actor,'stack:'+g.shelves[j.shelf].stack); break;
      case 'seat-prep':
        s.prep[j.slot] = id;
        this.place(actor,id,'prep',g.prep[j.slot].p,{face:j.slot+1});
        this.emit('prep-start',id,{actor:actor.id,face:j.slot+1}); break;
      case 'prep-work':
        p.prep = p.bad && !p.escape ? 'detected-bad' : p.prepFault ? 'botched' : 'sound';
        this.emit('prep-finish',id,{actor:actor.id,face:j.slot+1,result:p.prep,arrivedBad:p.bad}); break;
      case 'lift-prep':
        this.clearPlace('prep',j.slot,id,actor); this.hold(actor,id);
        this.releaseReservation(actor,'prep:'+j.slot); break;
      case 'discard': {
        p.pile = j.pile;
        p.discardedBy = actor.id;
        p.discardTick = this.tick;
        this.place(actor,id,'discard',task.grip);
        p.loss = p.prep === 'botched' ? 'botched-prep' : 'bad-arrival';
        this.emit('discard',id,{actor:actor.id,cause:p.loss}); break;
      }
      case 'process-discard':
        this.transfer(id,'discard-processed',p.p,actor.id,{cause:p.loss});
        this.emit('discard-processed',id,{actor:actor.id,cause:p.loss,p:p.p,
          seconds:seconds(task.end-task.start)});
        break;
      case 'grip-lift':
        this.emit('intercept',id,{actor:actor.id,mark:j.gripMark,p:task.grip,cause:p.cause,mode:'grip then lift'});
        break;

      case 'seat-ready':
        s.ready[j.ready] = id; this.place(actor,id,'ready',g.stock[j.ready].p,{slot:j.ready+1}); break;
      case 'lift-ready':
        this.clearPlace('ready',j.ready,id,actor); this.hold(actor,id); break;
      case 'intercept':
        if (p.owner==='belt' && distance(actor.p,p.p)<=tuning.reach && p.metres<=j.target.mark+.45) {
          this.emit('intercept',id,{actor:actor.id,mark:p.metres,p:p.p,cause:p.cause});
          this.hold(actor,id);
        } else {
          this.emit('intercept-missed',id,{actor:actor.id,point:j.target.p,actual:p.metres});
          this.finish(actor);
          return;
        }
        break;
      case 'seat-wash':
        s.wash[j.slot] = id; p.due = this.tick+ticks(tuning.wash);
        this.place(actor,id,'wash',g.washPlaces[j.slot].p,{slot:j.slot+1});
        this.releaseReservation(actor,'wash:'+j.slot);
        this.emit('wash-start',id,{actor:actor.id,slot:j.slot+1,readyAt:seconds(p.due)}); break;
      case 'lift-wash':
        this.clearPlace('wash',j.slot,id,actor); this.hold(actor,id,{slot:j.slot+1}); break;
      case 'place-load':
      case 'place-return': {
        const mark = task.phase === 'place-load' ? g.load : g.clean;
        if (!this.entryClear(mark.mark)) {
          j.blocked = false;
          this.resetPhase(actor,task.phase);
          break;
        }
        this.place(actor,id,'belt',mark.p);
        p.metres = mark.mark;
        this.emit(p.washed ? 'clean-return' : 'dirty-loaded',id,{actor:actor.id,mark:mark.mark,p:mark.p});
        break;
      }
      case 'drive-contact': {
        const order = s.driveOrder;
        s.on = order.on; s.driveOrder = null;
        s.stoppedFor = s.on ? null : {reason:order.reason,tick:this.tick};
        if (s.on) s.broken = false;
        this.emit(s.on ? (order.reason==='first shipment' ? 'start-contact' : 'restart-contact') : 'stop-contact',null,
          {actor:actor.id,reason:order.reason,requestTick:order.tick,p:actor.p,control:d.cp.driveControl.working});
        break;
      }
      case 'press':
        this.emit('press-stroke',id,{actor:actor.id,washed:p.washed});
        if (!p.washed) {
          p.loss = 'dirty-pressed';
          this.transfer(id,'lost',p.p,actor.id);
          this.emit('press-damage',id,{cause:p.cause??'unrecovered dirty carrier',actor:actor.id});
          s.press = null;
        } else {
          p.finished = true;
          this.transfer(id,'belt',p.p,actor.id);
          this.emit('finished',id,{actor:actor.id});
        }
        break;
      case 'lift-rack':
        this.clearPlace('slots',j.slot,id,actor); this.hold(actor,id,{slot:j.slot+1}); break;
      case 'handoff': {
        const recipient = this.actors[j.recipient];
        this.place(actor,id,recipient.id,task.grip,{recipient:recipient.id});
        recipient.cargo = id;
        this.emit('handoff',id,{actor:actor.id,recipient:recipient.id,p:task.grip});
        if (recipient.id==='ed') {
          p.received = true;
          s.lastReceipt = id;
          this.emit('logistics-receipt',id,{actor:recipient.id,from:actor.id,p:task.grip,face:d.logisticsSeat});
          this.assign('ed','receipt',id,{},['accept-receipt']);
        } else this.emit('theatre-receipt',id,{actor:recipient.id,from:actor.id,p:task.grip});
        break;
      }
      case 'accept-receipt':
        this.place(actor,id,'delivered',task.grip); break;
      case 'seat-wait':
        s.waiting = id; this.place(actor,id,'theatre-wait',g.waitSeat); this.emit('cradle-wait',id,{actor:actor.id}); break;
      case 'lift-wait':
        s.waiting = null; this.hold(actor,id); break;
      case 'seat-cradle':
        s.cradle = id; p.due = this.tick+ticks(tuning.conditioning); delete p.conditioned;
        this.place(actor,id,'cradle',d.cradleSeat);
        this.emit('condition-start',id,{actor:actor.id,readyAt:seconds(p.due)}); break;
      case 'lift-cradle':
        s.cradle = null; this.hold(actor,id); this.emit('cradle-clear',id,{actor:actor.id}); break;
      case 'order': {
        const k = s.knowledge[id], subject = this.actors[j.recipient];
        const heard = this.g.canHear(actor.p,subject.p);
        if (heard) k.order = {actor:subject.id,tick:this.tick};
        this.emit('retrieval-order',id,{actor:actor.id,recipient:subject.id,heard,suspect:k.suspect,cause:p.cause});
        break;
      }
      case 'cut':
        if (p.owner==='belt' && distance(actor.p,p.p)<=tuning.reach) {
          const cutoff = mix(j.target.foot,p.p,.36);
          p.cutFoot = j.target.foot;
          this.transfer(id,'cutoff',cutoff,actor.id);
          this.emit('blade-cutoff',id,{actor:actor.id,p:cutoff,suspect:s.knowledge[id].suspect,cause:p.cause});
        }
        break;
    }
    this.next(actor);
  }

  advanceWorkers() {
    for (const actor of Object.values(this.actors)) {
      const task = actor.task;
      if (!task) { this.next(actor); continue; }
      if (task.walk) {
        const {points,times,bridge} = task.walk;
        let progress = clamp((this.tick-task.start)/Math.max(1,task.end-task.start))*task.walk.seconds;
        let i = 0;
        while (i<times.length-1 && progress>=times[i]) { progress-=times[i]; i++; }
        const position = mix(points[i],points[i+1],times[i] ? progress/times[i] : 1);
        const metres = distance(actor.p,position);
        actor.heading = face(points[i],points[i+1]);
        actor.p = position;
        actor.elevation = 0;
        if (bridge.length) {
          const height = this.data.obj.bridge.underside+this.data.obj.bridge.slab;
          const step = i+1-bridge[0]+(task.walk.bridgeOffset??0), ratio = times[i] ? clamp(progress/times[i]) : 1;
          if (step === 2) actor.elevation = height*ratio;
          if (step === 3) actor.elevation = height;
          if (step === 4) actor.elevation = height*(1-ratio);
        }
        actor[task.loaded ? 'loadedMetres' : 'emptyMetres'] += metres;
        if (task.loaded) actor.exposure += metres*tuning.risk.loadedMetreBase/actor.strength;
        for (const door of task.doorMarks) if (!door.seen) {
          const aperture = this.data.aperture[door.key];
          if (door.index>=1 ? i>=door.index : door.key==='unload' &&
              (task.phase==='board-truck' ? position[0]<=aperture.fixed : position[0]>=aperture.fixed)) {
            door.seen = true;
            this.emit('door-crossing',task.id,{actor:actor.id,door:door.key,loaded:task.loaded,p:position});
          }
        }
      }
      if (this.tick >= task.end) {
        actor.task = null;
        this.endTask(actor,task);
      }
    }
  }

  advanceTruck() {
    const {s} = this;
    const truck = s.truck;
    if (!truck) return;
    if (truck.phase === 'approaching' && this.tick>=truck.due) {
      truck.phase = 'docked';
      this.emit('truck-docked',null,{truck:truck.number});
    }
    if (truck.phase === 'departing' && this.tick>=truck.due) {
      this.emit('gate-clear',null,{truck:truck.number});
      s.truck = null;
      return;
    }
  }

  west() {
    this.advanceTruck();
    const {s,g} = this;
    const truck = s.truck;
    if (truck?.phase!=='docked') return;
    const aboard = truck.ids.map(id => this.piece(id)).filter(p => p.owner==='truck');
    const workers = intake.map(id => this.actors[id]);
    const unloading = () => workers.filter(a => a.job?.type==='unload' || a.bed).length;
    if (!aboard.length && !workers.some(a => a.bed || a.job?.type==='unload' &&
        a.job.phases.includes('step-off-bed'))) {
      Object.assign(truck,{phase:'departing',start:this.tick,due:this.tick+ticks(tuning.depart)});
      this.emit('truck-depart',null,{truck:truck.number});
      return;
    }
    for (const actor of workers) {
      if (actor.bed ? !this.free(actor.id) : !this.loaderReady(actor)) continue;
      const shelf = this.shelfPlace(true);
      const stock = aboard.find(p => !p.claim);
      const loyal = ['sam','ben'].includes(actor.id) || !workers.some(a => ['sam','ben'].includes(a.id) && this.loaderReady(a));
      if (stock && shelf>=0 && (actor.bed || loyal && unloading()<2)) {
        this.recall(actor);
        const approach = actor.bed ? [] : ['approach-truck','board-truck','step-onto-bed'];
        this.assign(actor.id,'unload',stock.id,{shelf},[...approach,'walk-bed','lift-tray','carry-bed',
          'exit-truck','step-off-bed','carry-to-shelf','seat-shelf'],['stack:'+g.shelves[shelf].stack]);
      } else if (actor.bed) {
        this.assign(actor.id,'egress',null,{park:g.park[actor.id==='ben'?1:0]},
          ['carry-bed','exit-truck','step-off-bed','leave-shutter']);
      }
    }
  }

  intakeWork() {
    const {s,g} = this;
    const available = order => {
      const id = order.find(id => this.free(id) && !this.actors[id].bed) ??
        order.find(id => this.loaderReady(this.actors[id]));
      if (id) this.recall(this.actors[id]);
      return id;
    };
    const stock = s.ready.findIndex(id => id && !this.piece(id).claim);
    if (stock>=0 && !s.reservations.loader && this.on) {
      const actor = available(['jo','mae','ben','sam']);
      if (actor) this.assign(actor,'load',s.ready[stock],{ready:stock},
        ['walk-ready','lift-ready','carry-to-load','place-load'],['loader','entry:load']);
    }
    for (let slot=0;slot<s.prep.length;slot++) {
      if (s.prep[slot] || s.reservations['prep:'+slot]) continue;
      const shelf = this.shelfPlace(false);
      if (shelf<0) continue;
      const actor = available(slot ? ['ben','mae','sam',...(!s.truck ? ['jo'] : [])] : ['mae','sam','ben','jo']);
      if (actor) this.assign(actor,'prep',s.shelves[shelf],{shelf,slot},
        ['walk-shelf','lift-shelf','carry-to-prep','seat-prep','prep-work','prep-output'],['prep:'+slot,'stack:'+g.shelves[shelf].stack]);
    }
  }

  entryClear(mark,horizon=0) {
    if (!this.on) return false;
    return this.pieces.every(p => p.owner!=='belt' ||
      (p.metres>=mark+tuning.spacing || p.metres+this.speed*horizon<=mark-tuning.spacing));
  }

  advanceBelt() {
    if (!this.on) return;
    const {s,data:d,g} = this;
    s.powered += this.speed/HZ;
    const line = this.pieces.filter(p => p.owner==='belt' || p.owner==='press').sort((a,b) => b.metres-a.metres);
    let limit = d.belt.total;
    for (const p of line) {
      if (p.owner==='press') { limit = p.metres-tuning.spacing; continue; }
      const prior = p.metres, end = p.finished ? d.belt.total : d.belt.press;
      p.metres = Math.max(prior,Math.min(end,limit,prior+this.speed/HZ));
      p.p = beltPose(d.belt,p.metres).p;
      if (prior<=g.dirty.last && p.metres>g.dirty.last && !p.washed) {
        p.cause ??= this.actors.bob.job ? 'wash worker committed to '+this.actors.bob.job.type :
          this.freePlace('wash')<0 ? 'no free wash place' : 'wash intercept unavailable';
        this.emit('dirty-past-wash',p.id,{cause:p.cause,p:p.p});
      }
      if (prior<d.belt.bridge-d.obj.bridge.w/2 && p.metres>=d.belt.bridge-d.obj.bridge.w/2)
        this.emit('bridge-in',p.id,{washed:p.washed,p:p.p});
      if (prior<d.belt.bridge+d.obj.bridge.w/2 && p.metres>=d.belt.bridge+d.obj.bridge.w/2)
        this.emit('bridge-out',p.id,{washed:p.washed,p:p.p});
      const drive = d.belt.coupling.x-d.belt.start[0];
      if (prior<drive && p.metres>=drive) this.emit('drive-pass',p.id,{speed:this.speed,p:p.p});
      limit = p.metres-tuning.spacing;
      if (p.finished && p.metres>=end) {
        const slot = s.slots.indexOf(null);
        s.press = null;
        if (slot<0) {
          p.loss = 'rack-full';
          this.transfer(p.id,'lost',plus([d.obj.press.x,d.obj.rack.y],d.obj.press.w*.33,0),'press');
          this.emit('rack-full-loss',p.id,{slots:[...s.slots],p:p.p});
        } else {
          s.slots[slot] = p.id; p.racked = true;
          this.transfer(p.id,'rack',g.slots[slot].p,'press',{slot:slot+1});
          this.emit('slot-seated',p.id,{slot:slot+1,p:p.p});
        }
      } else if (!p.finished && p.metres>=end && s.press===null && s.autoPress!==false && this.free('max') && distance(this.actors.max.p,d.cp.pressControl.foot)<.05) {
        s.press = p.id;
        this.transfer(p.id,'press',p.p,'max');
        this.assign('max','press',p.id,{},['press']);
      }
    }
  }

  timers() {
    const {s} = this;
    for (const id of s.wash) {
      const p = this.piece(id);
      if (p && !p.washed && this.tick>=p.due) {
        p.washed = true;
        this.emit('wash-ready',id,{slot:s.wash.indexOf(id)+1});
      }
    }
    const cradle = this.piece(s.cradle);
    if (cradle && !cradle.conditioned && this.tick>=cradle.due) {
      cradle.conditioned = true;
      this.emit('condition-ready',cradle.id);
    }
  }

  interceptPlan(actor,p,targets,{bridge=false,blade=false,grip=false}={}) {
    if (p.owner!=='belt') return null;
    if (!this.on && !blade && !grip) {
      const {p:point,heading} = beltPose(this.data.belt,p.metres);
      targets = [-1,1].map(side => ({mark:p.metres,p:point,foot:plus(point,-heading[1]*side*1.29,heading[0]*side*1.29)}));
    }
    for (const target of targets) {
      const limit = grip ? target.last : target.mark+.36;
      if (p.metres>(grip ? limit : target.mark+.30)) continue;
      const path = this.path(actor,target.foot,false,bridge);
      if (!path) continue;
      const walk = motion(path,actor.strength,false,this.data.obj.bridge);
      if (grip && !this.on && distance(target.foot,p.p)>tuning.reach) continue;
      const deadline = this.on ? (limit-p.metres)/this.speed : 1e6;
      const lift = grip ? 0 : blade ? .24 : tuning.lift/actor.strength;
      const arrival = grip ? ticks(walk.seconds)/HZ : walk.seconds;
      if (arrival+lift<=deadline+(grip ? 0 : .025)) return {target,path,deadline:seconds(this.tick)+deadline};
    }
    return null;
  }

  recover(actor,p,slot,plan,grip=false) {
    const returnPath = this.g.nav.route(plan.target.foot,this.g.washPlaces[slot].foot,true,Boolean(plan.path.bridge.length));
    if (!returnPath) return false;
    const approach = grip && distance(this.actors[actor].p,plan.target.foot)<.001 ? [] : ['walk-intercept'];
    this.assign(actor,'recover',p.id,{slot,...plan,returnPath},
      [...approach,grip ? 'grip-lift' : 'intercept','carry-to-wash','seat-wash'],['wash:'+slot]);
    return true;
  }

  washJobs() {
    const {s,g} = this;
    const actor = this.actors.bob;
    if (!this.free('bob')) return;
    const slot = this.freePlace('wash');
    if (slot>=0) {
      const dirty = this.pieces.filter(p => p.owner==='belt' && !p.washed && !p.claim &&
        p.metres>=g.load.mark && p.metres<=g.dirty.last).sort((a,b) => b.metres-a.metres);
      for (const p of dirty) {
        const plan = this.interceptPlan(actor,p,[g.dirty],{grip:true});
        if (plan && this.recover('bob',p,slot,plan,true)) return;
      }
    }
    const ready = s.wash.map(id => this.piece(id)).filter(p => p?.washed && !p.claim).sort((a,b) => a.due-b.due)[0];
    if (ready && this.on && !s.reservations['entry:clean']) {
      this.assign('bob','return',ready.id,{slot:indexOf(s.wash,ready.id)},
        ['walk-wash','lift-wash','walk-return','place-return'],['entry:clean']);
      return;
    }
    if (!ready && actor.p!==g.dirty.foot && distance(actor.p,g.dirty.foot)>.01) {
      const path = this.path(actor,g.dirty.foot);
      if (path) this.assign('bob','return-empty',null,{path},['walk-intercept']);
    }
  }

  observe() {
    const {s,g,data:d} = this;
    const supervisor = this.actors.STILETTO;
    for (const p of this.pieces) {
      if (p.washed || (p.owner!=='belt' && p.owner!=='cutoff')) continue;
      if (p.owner==='belt' && p.metres<d.belt.bridge+d.obj.bridge.w/2-.02) continue;
      const k = s.knowledge[p.id] ??= {observers:{},order:null,suspect:null};
      for (const id of ['STILETTO','kit','bob','lou','max']) {
        const a = this.actors[id];
        if (!k.observers[id] && g.canSee(a.p,p.p,a.elevation)) {
          k.observers[id] = {tick:this.tick,p:a.p,confidence:1};
          if (id==='STILETTO') k.suspect = 'jo';
          this.emit('dirty-sighted',p.id,{actor:id,p:a.p,target:p.p,
            ...(id==='STILETTO' && {suspect:k.suspect,cause:p.cause})});
        }
      }
      if (p.claim) continue;
      const slot = this.freePlace('wash');
      const targets = g.recovery;
      if (s.stiletto==='order' && k.observers.STILETTO && !k.spoke && this.free('STILETTO')) {
        const actor = this.actors.kit;
        if (g.canSee(supervisor.p,actor.p)) {
          k.spoke = true;
          this.assign('STILETTO','order',p.id,{recipient:'kit',target:actor.p},['order']);
          continue;
        }
      }
      if (s.stiletto==='blades' && p.owner==='belt' && k.observers.STILETTO && !k.cutTried && this.free('STILETTO')) {
        const plan = this.interceptPlan(supervisor,p,[...targets].reverse(),{blade:true});
        if (plan) {
          k.cutTried = true;
          this.assign('STILETTO','cutoff',p.id,plan,['walk-blades','cut']);
          continue;
        }
      }
      if (slot<0) continue;
      const responders = ['order','observe'].includes(s.stiletto) ? ['kit'] :
        p.owner==='cutoff' ? ['kit','bob','lou','max'] : ['kit','bob','lou'];
      for (const id of responders) {
        if (!this.free(id) || s.driveOrder && id==='kit') continue;
        const actor = this.actors[id];
        const heard = k.order?.actor===id;
        if (!heard && !k.observers[id] || s.stiletto==='order' && !heard ||
            s.stiletto==='blades' && k.cutTried && p.owner!=='cutoff') continue;
        if (p.owner==='cutoff') {
          if (!this.path(actor,p.cutFoot) || !g.nav.route(p.cutFoot,g.washPlaces[slot].foot,true)) continue;
          this.assign(id,'recover-cutoff',p.id,{slot},['walk-cutoff','lift-cutoff','carry-to-wash','seat-wash',
            ...(id==='max' ? ['return-press'] : [])],['wash:'+slot]);
          break;
        }
        const plan = this.interceptPlan(actor,p,targets);
        if (plan && this.recover(id,p,slot,plan)) {
          this.emit('retrieval-response',p.id,{actor:id,basis:heard ? 'heard order' : 'own sighting'});
          break;
        }
        if (!k.observers[id]?.unreachable && k.observers[id]) {
          k.observers[id].unreachable = true;
          this.emit('intercept-unreachable',p.id,{actor:id,speed:this.speed,p:actor.p});
          if (s.stiletto==='observe' && !s.autoProtect) {
            const inspection = targets[0];
            const path = this.path(actor,inspection.foot);
            if (path) {
              this.assign(id,'inspect-line',null,{path},['walk-intercept']);
              this.emit('follow-up-walk',p.id,{actor:id,point:inspection.foot});
            }
          }
        }
        if (id==='kit' && s.autoProtect && distance(actor.p,d.cp.driveControl.foot)<tuning.sight)
          this.requestDrive(false,'observed dirty stock');
      }
    }
  }

  driveJob() {
    const {s,data:d} = this;
    if (s.breakdownAt === this.tick) {
      s.broken = true; s.on = false; s.repairDue = this.tick+ticks(4.5);
      this.emit('drive-breakdown',null,{p:d.cp.driveControl.working});
    }
    if (!this.on && !s.driveOrder) {
      const reason = s.broken ? this.tick>=s.repairDue && 'repair complete' :
        !s.powered ? s.truck?.phase==='docked' && 'first shipment' :
        s.stoppedFor?.reason==='rack full warning' && count(s.slots)<3 ? 'rack slot cleared' :
        s.stoppedFor?.reason==='observed dirty stock' &&
          (!this.pieces.some(p => p.owner==='belt' && !p.washed && p.metres>d.belt.bridge+d.obj.bridge.w/2) ||
            this.tick-s.stoppedFor.tick>=ticks(tuning.stoppedInspection) &&
              !Object.values(this.actors).some(a => a.job?.type==='recover')) ? 'inspection complete' : null;
      if (reason) this.requestDrive(true,reason);
    }
    if (this.on && s.autoProtect && count(s.slots)===3 &&
        this.pieces.some(p => p.washed && ['belt','press'].includes(p.owner) && p.metres>=d.belt.press-3))
      this.requestDrive(false,'rack full warning');
    if (s.driveOrder && this.free('kit')) {
      this.assign('kit','drive',null,{},['walk-drive','drive-contact'],['drive']);
    }
  }

  downstairs() {
    const {s,data:d} = this;
    const recipient = s.week===1 ? 'ed' : 'theatre';
    const receiver = this.actors[recipient];
    const slot = s.slots.findIndex(id => id && !this.piece(id).claim);
    if (slot>=0 && this.tick>=s.pickerAt && this.free('lou') && !receiver.cargo && !receiver.job &&
        (s.week===1 || !s.waiting) && !s.reservations['receiver:'+recipient]) {
      this.assign('lou','shipment',s.slots[slot],{slot,recipient},
        ['walk-rack','lift-rack','carry-receipt','handoff','return-rack'],['receiver:'+recipient]);
    }
    const a = this.actors.theatre;
    if (!a || a.job) return;
    const home = plus(d.theatreReceive,.54,-1.19);
    if (a.cargo) {
      if (s.cradle) {
        if (!s.waiting) this.assign('theatre','stage',a.cargo,{home},['carry-wait','seat-wait','theatre-home'],['wait']);
      } else this.assign('theatre','condition',a.cargo,{home},
        ['carry-cradle','seat-cradle','theatre-home'],['cradle']);
    } else if (this.piece(s.cradle)?.conditioned && !s.reservations['receiver:ed']) {
      this.assign('theatre','conditioned-shipment',s.cradle,{home,recipient:'ed'},
        ['walk-cradle','lift-cradle','carry-conditioned','handoff','return-theatre'],['receiver:ed']);
    } else if (!s.cradle && s.waiting) {
      this.assign('theatre','condition',s.waiting,{home,fromWait:true},
        ['walk-wait','lift-wait','carry-cradle','seat-cradle','theatre-home'],['cradle','wait']);
    }
  }

  step() {
    this.s.tick++;
    this.advanceWorkers();
    this.driveJob();
    this.advanceBelt();
    this.timers();
    this.west();
    this.intakeWork();
    this.idleWork();
    this.downstairs();
    this.observe();
    this.washJobs();
  }

  counts() {
    const all = this.pieces;
    const n = predicate => all.filter(predicate).length;
    return {
      admitted:n(p => p.truck!==null), tracked:all.length,
      badArrivals:n(p => p.bad), prepSucceeded:n(p => p.prep==='sound'),
      washed:n(p => p.washed), pressed:this.events.filter(e => e.event==='press-stroke').length,
      pressDamage:this.events.filter(e => e.event==='press-damage').length, finished:n(p => p.finished), racked:n(p => p.racked), onRack:count(this.slots),
      delivered:n(p => p.received), discarded:n(p => ['bad-arrival','botched-prep'].includes(p.loss)),
      looseWaste:n(p => p.owner==='discard'), processedWaste:n(p => p.owner==='discard-processed'),
      botched:n(p => ['botched-prep','dirty-pressed','rack-full'].includes(p.loss)),
      losses:Object.fromEntries(['bad-arrival','botched-prep','dirty-pressed','rack-full'].map(k => [k,n(p => p.loss===k)])),
      inFlight:n(p => !p.loss && !p.received),
    };
  }

  projection() {
    const {s,g} = this;
    const t = s.truck, truck = t ? {
      ...t,offset:t.phase==='docked' ? 0 : -(t.reverseDistance ?? this.data.obj.truck.w+.65)*
        (t.phase==='approaching' ? 1-clamp((this.tick-(t.turnUntil ?? t.start))/(t.due-(t.turnUntil ?? t.start))) :
          clamp((this.tick-t.start)/ticks(tuning.depart))),
    } : null;
    const stock = this.pieces.flatMap(p => {
      if (p.owner==='discard-processed' || p.owner==='delivered' && p.id!==s.lastReceipt || p.owner==='lost' &&
          !this.events.some(e => e.id===p.id && ['press-damage','rack-full-loss'].includes(e.event) && this.tick-e.tick<ticks(3))) return [];
      const shelf = p.owner==='shelf' ? g.shelves[s.shelves.indexOf(p.id)] : null;
      let point = shelf?.display ?? (p.owner==='truck' && truck ? plus(p.p,truck.offset,0) : p.p);
      const worker = this.actors[p.owner] ?? this.actors[p.claim];
      const task = worker?.task;
      let heading = p.owner==='belt' ? beltPose(this.data.belt,p.metres).heading : [1,0];
      if (worker?.cargo===p.id || task?.id===p.id && task.kind==='lift') {
        heading = worker.heading;
        const palm = plus(worker.p,heading[0]*.55,-.45+heading[1]*.18-(worker.elevation??0)*.40);
        const phase = task ? clamp((this.tick-task.start)/(task.end-task.start)) : 0;
        point = task?.phase==='grip-lift' ? mix(task.grip,palm,phase) :
          task?.phase==='seat-shelf' ? mix(palm,g.shelves[worker.job.shelf].display,phase) :
          task?.kind==='place' ? mix(palm,task.grip,phase) : worker.cargo===p.id ? palm :
          mix(point,palm,Math.min(.88,phase));
      }
      return [{...p,point,heading,appearance:p.loss && p.owner==='lost' ? 'lost' : p.finished ? 'pressed' : p.washed ? 'washed' : 'raw'}];
    });
    return {tick:this.tick,truck,actors:this.actors,stock,g,on:s.on,speed:s.speed,powered:s.powered,
      counts:this.counts(),shelves:s.shelves,driveOrder:s.driveOrder,week:s.week,slots:s.slots,wash:s.wash,press:s.press,
      recent:this.events.slice(-14)};
  }

  trace() {
    const {g} = this;
    return {
      revision:'compact-intake-north-wash/2026-12-05',fixture:this.take,time:seconds(this.tick),hz:HZ,tuning,counts:this.counts(),
      routes:Object.fromEntries(Object.entries(g.routes).map(([name,path]) => [name,{
        ...path,metres:length(path.points),freeSeconds:motion(path,1,false,this.data.obj.bridge).seconds,
        loadedSeconds:motion(path,1,true,this.data.obj.bridge).seconds,
      }])),
      marks:{dirty:g.dirty,clean:g.clean,load:g.load,bridge:this.data.bridgeWalk,drive:this.data.cp.driveControl,
        seats:{shelves:g.shelves,prep:g.prep,ready:g.stock,wash:g.washPlaces,rack:g.slots,discard:g.discardSeats},
        washValve:this.data.cp.washControl,discardFace:g.discardFace,idle:g.idle},
      workers:Object.fromEntries(Object.entries(this.actors).map(([id,a]) => [id,{
        strength:a.strength,loadedMetres:a.loadedMetres,emptyMetres:a.emptyMetres,liftSeconds:a.liftSeconds,
        placeSeconds:a.placeSeconds,exposure:a.exposure,immediateRisk:a.risk,handled:a.handled,
      }])),
      brains:this.pieces.map(p => ({...p,events:this.events.filter(e => e.id===p.id)})),
      knowledge:this.s.knowledge,events:this.events,
    };
  }

  readable() {
    const fmt = event => event.time.toFixed(2)+' s  '+event.event.replaceAll('-',' ')+
      Object.entries(event).filter(([k]) => !['id','event','time','tick','points'].includes(k))
        .map(([k,v]) => ' · '+k+' '+(typeof v==='object' ? JSON.stringify(v) : v)).join('');
    const stats = this.counts();
    return [
      'Lattice Forge · '+takes[this.take]+' · '+seconds(this.tick).toFixed(2)+' s',
      Object.entries(stats).filter(([,v]) => typeof v==='number').map(([k,v]) => k+' '+v).join(' · '),
      ...this.pieces.flatMap(p => ['', 'Brain '+String(p.id).padStart(2,'0')+' · '+p.owner+
        ' · '+p.prep+(p.bad ? ' · arrived bad' : '')+(p.washed ? ' · washed' : '')+(p.loss ? ' · '+p.loss : ''),
      ...this.events.filter(e => e.id===p.id).map(fmt)]),
      '', 'Gate and drive', ...this.events.filter(e => !e.id).map(fmt),
    ].join('\n')+'\n';
  }
}

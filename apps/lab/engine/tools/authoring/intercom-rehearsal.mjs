import {distance, length, plus, sample, WALK} from '../../../../../docs/loopforge/game-design/level-design-studio/model.mjs';
import {atContact} from './intercom-layout.mjs';

export const cues = {
  ready:'Empty west shutter',
  look:'Rollers, then shutter',
  approach:'Walk to the intercom',
  press:'Forearm press',
  waiting:'Operator hold',
  dispatch:'Operator dispatches',
  watch:'Turn to the west shutter',
  backing:'Truck reverses',
  docked:'Four raw brains at the sill',
  'desk-approach':'sam steps up',
  'desk-question':'Post check',
  'desk-id':'ID changes hands',
  'desk-name':'LIMEN names Tortoise',
  'desk-silence':'sam’s pause',
  'desk-stamp':'Stamp and return',
  'desk-clearance':'Cleared for Intake',
  'walk-boom':'Through inspection',
  'walk-door':'Follow sam to the checked door',
  'conveyor-entry':'sam enters Conveyor',
  order:'STILETTO gives sam the Intake order',
  intake:'Follow sam to the Intake shelf',
  complete:'At the Intake shelf',
  withdraw:'Contact broken',
};

const shots = {
  opening:{id:'conveyor-opening',subject:'STILETTO',room:'Conveyor'},
  panel:{id:'conveyor-intercom',subject:'STILETTO',room:'Conveyor'},
  dock:{id:'conveyor-dock',subject:'STILETTO and truck',room:'Conveyor'},
  desk:{id:'security-desk',subject:'LIMEN and sam',room:'Security'},
  follow:{id:'security-follow',subject:'sam',room:'Security'},
  entry:{id:'conveyor-follow',subject:'sam',room:'Conveyor'},
  pass:{id:'conveyor-pass',subject:'sam and STILETTO',room:'Conveyor'},
  shelf:{id:'conveyor-intake',subject:'sam, truck and Intake shelf',room:'Conveyor'},
};

export const supervisorPace = 1.25;
const clamp = t => Math.max(0,Math.min(1,t));
const mix = (a,b,t) => a.map((n,i)=>n+(b[i]-n)*clamp(t));
export const direction = (a,b) => {
  const metres = distance(a,b);
  return b.map((n,i) => metres ? (n-a[i])/metres : 0);
};
const angle = h => Math.atan2(h[1],h[0]);
const turn = (a,b,t) => {
  const from = angle(a), change = angle(b)-from;
  const rad = from+Math.atan2(Math.sin(change),Math.cos(change))*clamp(t);
  return [Math.cos(rad),Math.sin(rad)];
};
const precision = n => Number(n.toFixed(6));

function scorePlayback(score) {
  const {arrival,deskDialogue,order,paths} = score;
  const hold = (phase,shot,seconds=null) => ({phase,shot:shots[shot],seconds});
  const walk = (phase,shot,pace=WALK) => ({
    ...hold(phase,shot,length(paths[phase])/pace),path:paths[phase],pace,
  });
  const desk = cue => {
    const dialogue = deskDialogue.find(line=>line.cue===cue);
    return {...hold(cue,'desk',dialogue.seconds),dialogue};
  };
  return [
    hold('ready','opening'),hold('look','opening',1.7),walk('approach','panel',supervisorPace),
    hold('press','panel',.55),hold('waiting','panel'),
    hold('watch','dock',arrival.turnSeconds),hold('backing','dock',arrival.reverseSeconds),
    hold('docked','dock',arrival.settleSeconds),walk('desk-approach','desk',1.12),
    desk('desk-question'),desk('desk-id'),desk('desk-name'),desk('desk-silence'),hold('desk-stamp','desk',1.9),
    desk('desk-clearance'),walk('walk-boom','follow'),walk('walk-door','follow'),
    walk('conveyor-entry','entry'),{...walk('order','pass',order.paceMps),dialogue:order},
    walk('intake','shelf'),hold('complete','shelf'),
  ];
}

export class DayOneCall {
  constructor(score,floor) {
    this.score = score;
    this.floor = floor;
    this.timeline = scorePlayback(score);
    this.withdrawal = {phase:'withdraw',shot:shots.panel,path:score.paths.approach.toReversed(),
      pace:supervisorPace,seconds:length(score.paths.approach)/supervisorPace};
    this.reset();
  }

  reset() {
    const {stiletto,bob} = this.score;
    this.actor = {p:stiletto.start,heading:direction(stiletto.start,this.floor.infeed.firstRoller)};
    this.workers = {bob:{p:bob.stand,heading:bob.facing}};
    this.call = null;
    this.spoken = false;
    this.dispatched = false;
    this.truck = null;
    this.card = null;
    this.cleared = false;
    this.elapsed = 0;
    this.events = [];
    this.enter(this.timeline[0]);
  }

  get phase() { return this.cue.phase; }
  get shot() { return this.cue.shot; }
  get moving() { return this.cue.seconds!==null; }
  get dialogue() {
    if (this.phase==='waiting') return {speaker:'STILETTO',line:this.score.stiletto.line};
    return this.cue.dialogue;
  }

  enter(cue) {
    this.cue = cue;
    this.phaseTime = 0;
    if (this.phase==='desk-clearance') this.cleared = true;
    this.pose();
    this.record(this.phase);
  }

  record(mark) {
    this.events.push({mark,at:precision(this.elapsed),shot:this.shot.id,subject:this.shot.subject,
      stiletto:[...this.actor.p],sam:this.workers.sam?.p,truck:this.truck && {...this.truck},
      card:this.card?.custody});
  }

  present() {
    return atContact(this.score.device,this.actor.p,this.actor.heading);
  }

  initiate() {
    if (this.phase!=='approach' || this.call || !this.present()) return false;
    this.call = {device:this.score.device.id,actor:'STILETTO'};
    return true;
  }

  speak() {
    if (this.phase!=='press' || !this.call || !this.present()) return false;
    this.spoken = true;
    return true;
  }

  get canReply() {
    return this.phase==='waiting' && Boolean(this.call && this.spoken && this.present());
  }

  respond() {
    if (!this.canReply) return false;
    this.dispatched = true;
    this.call = null;
    this.record('dispatch');
    this.enter(this.timeline.find(cue=>cue.phase==='watch'));
    return true;
  }

  withdraw() {
    if (this.phase!=='waiting') return false;
    this.call = null;
    this.spoken = false;
    this.enter(this.withdrawal);
    return true;
  }

  action() {
    if (this.score.issues.length || this.phase!=='ready') return false;
    this.enter(this.timeline[1]);
    return true;
  }

  advance(seconds) {
    if (this.call && !this.present()) this.call = null;
    while (seconds>0 && this.moving) {
      const step = Math.min(seconds,this.cue.seconds-this.phaseTime);
      this.phaseTime+=step;
      this.elapsed+=step;
      seconds-=step;
      this.pose();
      if (this.phaseTime+1e-8<this.cue.seconds) break;
      if (this.phase==='approach') {
        this.actor = {p:this.score.device.stand,heading:this.score.device.facing};
        if (!this.initiate()) { this.enter(this.withdrawal); continue; }
      }
      if (this.phase==='press' && !this.speak()) { this.enter(this.withdrawal); continue; }
      this.enter(this.timeline[this.timeline.indexOf(this.cue)+1]);
    }
  }

  pose() {
    const {score,phase,phaseTime:t,cue} = this;
    const {device,desk,arrival} = score;
    const watch = direction(device.stand,score.truckSight?.target.slice(0,2) ?? this.floor.aperture.unload.p);

    if (phase==='ready') {
      this.actor = {p:score.stiletto.start,heading:direction(score.stiletto.start,this.floor.infeed.firstRoller)};
    }
    if (phase==='look') {
      const p = score.stiletto.start;
      const rollers = direction(p,this.floor.infeed.firstRoller);
      const shutter = direction(p,this.floor.aperture.unload.p);
      this.actor.heading = t<1 ? turn(rollers,shutter,(t-.35)/.5) :
        turn(shutter,direction(p,score.paths.approach[1]),(t-1.05)/.65);
    }
    if (phase==='approach' || phase==='withdraw') {
      const metres = t*cue.pace;
      this.actor = {...sample(cue.path,metres),move:t<cue.seconds};
    }
    if (phase==='watch') {
      const target = score.truckSight?.target.slice(0,2) ?? this.floor.aperture.unload.p;
      this.actor.heading = turn(device.facing,direction(device.stand,plus(target,-score.reverseDistance,0)),t/cue.seconds);
    }
    if (phase==='backing' || phase==='docked') {
      const offset = phase==='backing' ? -score.reverseDistance*(1-clamp(t/cue.seconds)) : 0;
      const target = score.truckSight?.target.slice(0,2) ?? this.floor.aperture.unload.p;
      this.actor.heading = direction(device.stand,plus(target,offset,0));
      this.truck = {offset,brains:arrival.rawBrains,state:phase,
        visibleFromPanel:score.truckSight && offset>=score.truckSight.firstOffsetM};
    }

    if (cue.shot===shots.desk) this.poseDesk();
    else if (cue.path && pathsForSam.has(phase)) {
      this.workers.sam = {...sample(cue.path,t*cue.pace),move:t<cue.seconds};
      if (phase==='conveyor-entry') {
        const heading = direction(device.stand,score.pass.from);
        this.actor.heading = turn(watch,heading,(t-cue.seconds+.48)/.48);
      }
      if (phase==='order') this.actor.heading = direction(device.stand,this.workers.sam.p);
      this.card = this.carriedId();
    }
  }

  carriedId() {
    const sam = this.workers.sam;
    return {p:plus(sam.p,.49,-.57),custody:'sam',stamped:true,show:false};
  }

  poseDesk() {
    const {desk} = this.score;
    const {phase,phaseTime:t,cue} = this;
    const stamp = phase==='desk-stamp';
    const turning = stamp ? clamp((t-1.46)/.44) : phase==='desk-clearance' ? 1 : 0;
    const bending = phase==='desk-id' ? clamp(t/.55) : phase==='desk-name' || phase==='desk-silence' ? 1 :
      stamp ? 1-clamp((t-1.25)/.64) : 0;
    const position = phase==='desk-approach' ? sample(cue.path,t*cue.pace).p : desk.sam;
    this.workers.sam = {p:position,heading:phase==='desk-approach'?[0,1]:turn([1,0],[0,1],turning),
      move:phase==='desk-approach' && t<cue.seconds,bend:bending,back:turning};
    this.workers.LIMEN = {p:desk.limen,heading:[-1,0]};
    this.workers.jo = {p:desk.jo,heading:[0,1]};
    const hand = plus(position,.48,-.60+bending*.12);
    const transfer = phase==='desk-id' ? clamp((t-.53)/.95) : stamp ? 1-clamp((t-.85)/.64) :
      ['desk-name','desk-silence'].includes(phase) ? 1 : 0;
    this.card = {p:mix(hand,desk.card,transfer),custody:transfer===0?'sam':transfer===1?'LIMEN':'transfer',
      stamped:phase==='desk-clearance' || (stamp && t>=.5),show:true,
      press:stamp ? Math.max(0,1-Math.abs(t-.5)/.25) : 0};
    if ((phase==='desk-id' && t>=.48 && t<1.48) || (stamp && t>=.85 && t<1.49))
      this.workers.sam.reach = this.card.p;
    if (transfer>0) this.workers.LIMEN.reach = this.card.p;
  }

  snapshot() {
    const sam = this.workers.sam;
    return {phase:this.phase,...this.shot,time:precision(this.elapsed),
      phaseTime:precision(this.phaseTime),actors:{STILETTO:this.actor,...this.workers},
      truck:this.truck && {...this.truck,center:plus([this.floor.obj.truck.x,this.floor.obj.truck.y],this.truck.offset,0)},
      call:this.call,dispatched:this.dispatched,card:this.card,cleared:this.cleared,
      passDistanceM:sam ? distance(this.actor.p,sam.p) : null};
  }
}

const pathsForSam = new Set(['walk-boom','walk-door','conveyor-entry','order','intake']);

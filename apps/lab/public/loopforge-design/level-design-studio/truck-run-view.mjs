import {derive,length,plus,rect} from './model.mjs';
import {box, bridgeArt, cargo, dot, line, polyline, robot, svgGround, text, translate, truckArt} from './drawing.mjs';
import {HZ, TruckRun, takes, tuning, windows} from './truck-run.mjs';

const $ = id => document.getElementById(id);
const name = id => String(id).padStart(2,'0');
const short = s => s.replaceAll('-',' ');
const params = new URLSearchParams(location.search);
const fixture = params.get('fixture');

export function truckRunArt(data,frame,focus,paths,pixels,{rehearsal=false}={}) {
  const {stock,truck,g,actors,tick} = frame;
  const {wash,drive,press,rack,bridge,intake} = data.obj;
  const t = tick/HZ;
  const point = stock.find(p => p.id===focus)?.point;
  const showIds = rehearsal || pixels>13 || Boolean(focus);
  const labels = (p,label) => text(p,label,'truck-floor-label','middle');
  const tags = labels([intake.x-.30,intake.y+intake.h/2+1.43],'INTAKE') +
    labels(plus(g.prep[0].p,1.08,-.68),pixels<13 ? 'A' : 'PREP A') +
    labels(plus(g.prep[1].p,1.08,.93),pixels<13 ? 'B' : 'PREP B') +
    labels([wash.x,wash.y+wash.h/2+.51],'WASH') + labels([drive.x,drive.y+1.12],'DRIVE') +
    labels([press.x,press.y-press.h/2-.44],'PRESS') + labels([rack.x,rack.y+rack.h/2+.62],'RACK') +
    labels(plus(data.logisticsReceive,1.73,1.49),'LOGISTICS') +
    (frame.week===2 ? labels(plus(data.theatreReceive,2.9,-3.05),'THEATRE') : '') +
    labels(plus(g.discardFace.p,0,-.80),'DISCARD '+frame.counts.looseWaste) +
    labels(plus(g.dirty.p,-1.28,.72),'DIRTY →') + labels(plus(g.clean.p,0,-.78),'CLEAN');
  const floor = g.stock.map(s => box(rect(s.p,.70,.56),'truck-rail','rx=".05"')).join('') +
    g.prep.map(s => box(rect(s.p,.87,.57),'truck-rail','rx=".06"')).join('') +
    g.washPlaces.map((s,i) => {
      const piece = stock.find(p => p.id===frame.wash[i]);
      return box(rect(s.p,1.07,.86),piece?.washed ? 'wash-ready' : 'wash-place','rx=".09"') +
        dot(plus(s.p,0,-.48),.105,piece && !piece.washed ? 'wash-timer' : 'truck-rail') +
        (piece && !piece.washed ? line(plus(s.p,-.44,-.44),plus(s.p,.44,-.44),'wash-timer',
          `style="stroke-dasharray:${Math.max(.08,(piece.due-tick)/(HZ*tuning.wash))*.88} .88"`) +
          line(plus(s.p,-.24,-.37),plus(s.p,-.14,.27),'spray') +
          line(plus(s.p,.20,-.37),plus(s.p,.12,.25),'spray') : '');
    }).join('') +
    dot(g.dirty.p,.27,'dirty-mark') + dot(g.clean.p,.27,'clean-mark') + dot(g.load.p,.20,'load-mark') +
    dot(data.cp.washControl.p,.135,frame.wash.some(id => stock.some(p=>p.id===id && !p.washed)) ? 'wash-timer' : 'truck-rail') +
    dot(plus(data.cp.driveControl.p,.25,0),.15,frame.on ? 'truck-live-mark' : 'truck-stop');
  const body = truck ? translate([data.obj.truck.x+truck.offset,data.obj.truck.y],truckArt(data.obj.truck),
    rehearsal ? `data-truck="${truck.number}" data-phase="${truck.phase}"` : '') +
    labels([data.obj.truck.x+truck.offset,data.obj.truck.y+2.05],'TRUCK '+truck.number) :
    line(plus(data.truckEnd,0,-1.40),plus(data.truckEnd,0,1.40),'truck-closed');
  const piles = new Map();
  for (const p of stock) {
    if (p.owner==='discard' && (!piles.has(p.pile) || p.discardTick>piles.get(p.pile).discardTick))
      piles.set(p.pile,p);
  }
  const loads = (above,under=false) => stock.filter(p => {
    if (p.owner==='discard' && piles.get(p.pile).id!==p.id) return false;
    const overlap = p.owner==='belt' && Math.abs(p.point[0]-bridge.x)<bridge.w/2 &&
      Math.abs(p.point[1]-bridge.y)<bridge.h/2;
    const held = actors[p.owner]?.cargo===p.id || actors[p.claim]?.task?.kind==='lift' &&
      actors[p.claim]?.task?.id===p.id;
    return Boolean(held)===above && overlap===under;
  }).sort((a,b) => (frame.shelves.indexOf(a.id)%2)-(frame.shelves.indexOf(b.id)%2)).map(p => {
    const angle = Math.atan2(p.heading[1],p.heading[0])*180/Math.PI;
    const bed = p.owner==='belt' ? box(rect([0,0],.96,1.12),'loaded-rollers','rx=".08"') : '';
    return translate(p.point,`<g transform="rotate(${angle})">${bed}${cargo([0,0],p.appearance,'',p.owner==='shelf' ? .48 : p.owner==='discard' ? .46 : .76)}</g>`+
      (showIds && (p.owner!=='shelf' || rehearsal) ? text([0,-.43],name(p.id),'cargo-id','middle') : '')+
      (p.owner==='lost' ? line([-.46,-.46],[.46,.46],'loss-stroke') + line([-.46,.46],[.46,-.46],'loss-stroke') : ''),
    `data-carrier="${p.id}" data-owner="${p.owner}"`);
  }).join('');
  const stackCounts = g.stacks.map(({p},stack) => {
    const occupied = frame.shelves.slice(stack*2,stack*2+2).filter(Boolean).length;
    return translate(plus(p,.32,.34),dot([0,0],.29,'stack-count-bg')+
      text([0,.17],occupied,'stack-count','middle'),`data-stack="${stack+1}" data-count="${occupied}"`);
  }).join('');
  const marks = [];
  const figures = Object.values(actors).sort((a,b) => a.p[1]-b.p[1]).map(a => {
    const task = a.task;
    const handling = stock.find(p => p.id===a.cargo || p.id===task?.id && task?.kind==='lift');
    const receiver = Object.values(actors).find(worker => worker.task?.phase==='handoff' &&
      worker.job?.recipient===a.id && worker.task.grip);
    const tPoint = task?.grip;
    const blade = task?.kind==='blade';
    const pedal = rehearsal && task?.phase==='press';
    const grip = handling?.point ?? receiver?.task.grip;
    if (tPoint && ['contact','blade'].includes(task.kind)) {
      marks.push(dot(tPoint,blade ? .56 : .22,blade ? 'blade-flash' : 'truck-contact'));
      if (task.phase==='process-discard') {
        marks.push(dot(tPoint,.38+.10*Math.sin(t*17),'waste-work'));
        marks.push(line(plus(tPoint,-.33,.12),plus(tPoint,.29,-.12),'waste-work'));
      }
      if (blade) marks.push(line(plus(a.p,0,-.45),tPoint,'blade-flash'));
    }
    const order = frame.recent.findLast(e => e.event==='retrieval-order' && tick-e.tick<3*HZ && a.id==='STILETTO');
    if (order) marks.push(labels(plus(a.p,.7,-2.22),'KIT, RETRIEVE!'));
    const motion = ['recover','inspect-line','recover-cutoff'].includes(a.job?.type) && a.task?.walk ? dot(a.p,.45,'truck-ring') : '';
    const relative = p => p?.map((x,i) => x-a.p[i]+(i===1 ? (a.elevation??0)*.40 : 0));
    const moving = Boolean(task?.walk || a.move);
    return `<g class="truck-role-${a.id}${a.laugh ? ' shift-laugh' : ''}" data-worker="${a.id}" data-job="${a.job?.type??'idle'}"`+
      (rehearsal ? ` data-moving="${moving}">` : '>')+
      robot(a.id==='theatre' ? 'ben' : a.id,a.p,{heading:a.heading,t,move:moving,
        elevation:a.elevation,label:rehearsal || pixels>11 || ['bob','kit','lou','ed','STILETTO','theatre'].includes(a.id),
        bend:a.bend, back:a.back, poseCarry:Boolean(grip),trayGrip:relative(grip),toolContact:!grip && !pedal && relative(tPoint ?? a.reach),pedalContact:pedal ? relative(tPoint) : null,
        lean:a.lean,grin:a.grin,freeHand:a.freeHand,exactTool:true,
        displayName:a.id==='theatre'?'Theatre tech':a.id})+motion+'</g>';
  }).join('');
  const stroke = actors.max.task?.phase==='press' ? Math.sin(Math.PI*(tick-actors.max.task.start)/
    (actors.max.task.end-actors.max.task.start)) : 0;
  const ram = box(rect([press.x,press.y-.44+stroke*.42],press.w*.24,.45+stroke*.80),'ram','rx=".07"');
  const routeArt = paths ? Object.values(actors).filter(a => a.task?.walk).map(a =>
    polyline(a.task.walk.points,a.task.loaded ? 'route carry' : 'route staff')).join('') : '';
  const under = loads(false,true);
  return {point,markup:body+routeArt+floor+under+(under?translate([bridge.x,bridge.y],bridgeArt(bridge)):'')+
    ram+loads(false)+tags+figures+loads(true)+stackCounts+marks.join('')+(point ? dot(point,.72,'truck-ring') : '')};
}

const namedEvents = {
  'gate-call':'Truck called','truck-docked':'Truck docked','truck-board':'Boards truck',
  'truck-egress':'Clear of truck','truck-depart':'Truck departing','gate-clear':'Gate clear',
  'prep-start':'Prep begins','discard':'Moved to discard','discard-work-start':'Processes waste',
  'discard-processed':'Waste cleared','idle-recall':'Called back to work','intercept-grip':'Grips moving tray','dirty-loaded':'Dirty tray on rollers',
  'dirty-past-wash':'Dirty tray escapes Wash','wash-ready':'Wash place ready','clean-return':'Clean re-entry',
  'bridge-out':'Tray emerges under bridge','dirty-sighted':'Dirty tray spotted','retrieval-order':'Audible retrieval order',
  'retrieval-response':'Worker responds','intercept':'Moving tray lifted','blade-cutoff':'STILETTO cuts tray off line',
  'rack-full-loss':'Fourth cortex lost at full rack','slots-clear':'Physical lift clears rack slot',
  'slot-seated':'Cortex seated on rack','press-damage':'Dirty tray damages Press',
  'drive-breakdown':'Drive breakdown','stop-request':'Crew requests stop','stop-contact':'Worker stops drive at contact',
  'restart-contact':'Worker restarts drive at contact','theatre-receipt':'Theatre custody transfer',
  'cradle-wait':'Occupied cradle, tray waits','condition-ready':'Conditioning complete',
  'logistics-receipt':'Logistics custody transfer',
};

export function truckController(camera) {
  const toolbar = $('truck-toolbar'), controls = $('truck-controls'), pick = $('truck-take');
  const inspector = $('truck-inspector'), select = $('truck-carrier'), play = $('truck-play');
  const speed = $('truck-speed');
  for (const [id,label] of Object.entries(takes)) pick.add(new Option(label,id));
  for (const value of tuning.speeds) speed.add(new Option(value.toFixed(2)+' m/s',value));
  pick.value = fixture in takes ? fixture : 'normal';
  if (pick.value!=='normal') $('truck-review').open = true;
  let run, plan, editedGeometry, drawing, playing=false, live=false, follow=false, paths=false;
  let frame, prior=0, bank=0, known=0;

  function refresh() {
    if (!live || !run) return;
    const p = run.projection();
    $('truck-clock').value = (p.tick/HZ).toFixed(2)+' s · 1×';
    $('truck-drive').value = p.driveOrder ? 'Drive · '+(p.driveOrder.on ? 'starting' : 'stop requested') :
      p.on ? 'Drive · running' : 'Drive · stopped';
    $('truck-drive').dataset.state = p.driveOrder ? 'pending' : p.on ? 'run' : 'stopped';
    $('truck-count').value = 'Rack '+p.counts.onRack+'/3 · '+p.counts.delivered+' received';
    $('truck-call').disabled = Boolean(p.truck);
    speed.value = String(p.speed);
    $('truck-gate').textContent = p.truck ? 'Gate · '+p.truck.phase : 'Gate clear';
    const cue = p.recent.findLast(e => namedEvents[e.event]);
    const caption = cue ? namedEvents[cue.event]+(cue.id ? ' · Brain '+name(cue.id) : '')+
      (cue.actor ? ' · '+cue.actor : '') : p.tick ? 'Crew at work' : p.truck ? 'Truck approaching the west shutter' :
      ['normal','week2'].includes(pick.value) ? 'Call the first truck to begin.' : 'Checkpoint ready. Play at 1× to observe the outcome.';
    if ($('truck-beat').textContent!==caption) $('truck-beat').textContent = caption;
    $('truck-window').textContent = 'Suggested recording window 0–'+windows[run.take]+' s. Reset returns to 0.00 s.';
    const focus = Number(select.value);
    if (!inspector.hidden) inspect(focus);
    const w = camera.clientWidth, h = camera.clientHeight;
    if (!w || !h) return;
    const {data:d} = run;
    const west = Math.min(plan.rooms.forge.west,d.obj.truck.x-d.obj.truck.w/2)-1;
    const east = p.week===2 ? d.aperture.southDoor.p[0]+2.2 : Math.max(plan.rooms.forge.east+3,d.obj.logisticsReceive.x+3.7);
    const north = plan.rooms.forge.north-1.16, south = plan.rooms.forge.south+.45;
    const tracking = follow && p.stock.find(piece => piece.id===focus)?.point;
    const view = tracking ? {x:tracking[0]-5.25,y:tracking[1]-4,w:10.5,h:8} :
      {x:west,y:north,w:east-west,h:south-north};
    const pixels = Math.min(w/view.w,h/view.h);
    camera.setAttribute('viewBox',[view.x,view.y,view.w,view.h].join(' '));
    camera.style.setProperty('--tread-motion',(-p.powered)%.242);
    camera.style.setProperty('--actor-label-size',Math.max(.33,8.5/pixels)+'px');
    camera.style.setProperty('--cargo-label-size',Math.max(.38,9/pixels)+'px');
    camera.style.setProperty('--truck-label',Math.max(.44,8.6/pixels)+'px');
    if (!drawing) {
      const roomy = {x:west-10,y:north-8,w:east-west+20,h:south-north+16};
      camera.innerHTML = '<g>'+svgGround(plan,d,roomy,{play:true,truckTrial:true})+'</g><g></g>';
      drawing = camera.lastElementChild;
    }
    drawing.innerHTML = truckRunArt(d,p,focus,paths,pixels).markup;
    $('camera-width').textContent = (tracking ? 'FOLLOW · ' : 'NORTH UP · ')+pixels.toFixed(0)+' px/m';
  }

  function inspect(focus) {
    while (known<run.pieces.length) {
      known++;
      select.add(new Option('Brain '+name(known),String(known)));
    }
    $('truck-follow').disabled = !focus;
    const piece = run.piece(focus), counts = run.counts();
    $('truck-detail').textContent = piece ? 'Brain '+name(focus)+' · '+piece.owner+' · '+piece.prep+
      (piece.bad ? ' · arrived bad' : '')+(piece.washed ? ' · washed' : '')+(piece.loss ? ' · '+short(piece.loss) : '') :
      counts.admitted+' admitted · '+counts.finished+' finished · '+counts.racked+' ever racked · '+
      counts.delivered+' delivered · '+counts.discarded+' discarded · '+counts.botched+' botched · '+counts.inFlight+' in flight';
    $('truck-walks').textContent = Object.entries(run.g.routes).filter(([k]) =>
      /bridge recovery|dirty pickup|clean re-entry|rack to Logistics/i.test(k)).map(([key,path]) =>
      key+' '+length(path.points).toFixed(2)+' m').join(' · ');
    const events = run.events.filter(e => focus ? e.id===focus || /contact/.test(e.event) : namedEvents[e.event]).slice(-10);
    const list = $('truck-events');
    if (list.dataset.key===(events.at(-1)?.event??'')+'-'+(events.at(-1)?.tick??'')+'-'+focus) return;
    list.dataset.key = (events.at(-1)?.event??'')+'-'+(events.at(-1)?.tick??'')+'-'+focus;
    list.replaceChildren(...events.map(e => {
      const item = document.createElement('li');
      item.textContent = e.time.toFixed(2)+' s · '+(namedEvents[e.event]??short(e.event))+
        (e.id ? ' · '+name(e.id) : '')+(e.actor ? ' · '+e.actor : '')+
        (e.suspect ? ' · suspects '+e.suspect : '')+(e.cause ? ' · '+e.cause : '');
      return item;
    }));
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(frame);
    play.textContent = 'Play at 1×';
  }

  function setFollow(value) {
    follow = value;
    $('truck-follow').setAttribute('aria-pressed',String(value));
    $('truck-follow').textContent = value ? 'Whole floor' : 'Follow brain';
  }

  function reset(next) {
    pause();
    run = next;
    drawing = null;
    camera.replaceChildren();
    select.length = 1;
    select.value = '';
    $('truck-events').dataset.key = '';
    bank = known = 0;
    setFollow(false);
  }

  function tick(now) {
    if (!playing) return;
    bank += Math.max(0,now-prior);
    prior = now;
    let changed = false;
    while (bank>=1000/HZ) { bank-=1000/HZ; run.step(); changed=true; }
    if (changed) refresh();
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (!live || playing) return;
    playing = true;
    prior = performance.now();
    play.textContent = 'Pause';
    frame = requestAnimationFrame(tick);
  }

  function download(asJSON) {
    const data = asJSON ? JSON.stringify(run.trace(),null,2)+'\n' : run.readable();
    const url = URL.createObjectURL(new Blob([data],{type:asJSON?'application/json':'text/plain'}));
    Object.assign(document.createElement('a'),{href:url,download:'forge-'+run.take+'-'+run.tick+(asJSON?'.json':'.txt')}).click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }

  const resetTake = () => { reset(new TruckRun(run.data,pick.value)); refresh(); };
  $('truck-call').addEventListener('click',() => { if (run.callTruck()) start(); refresh(); });
  speed.addEventListener('change',() => { run.setSpeed(Number(speed.value)); refresh(); });
  play.addEventListener('click',() => playing ? pause() : start());
  $('truck-reset').addEventListener('click',resetTake);
  pick.addEventListener('change',resetTake);
  $('truck-inspect').addEventListener('click',() => {
    inspector.hidden = !inspector.hidden;
    $('truck-inspect').setAttribute('aria-expanded',String(!inspector.hidden));
    $('truck-inspect').textContent = inspector.hidden ? 'Inspect' : 'Close inspection';
    refresh();
  });
  select.addEventListener('change',() => { if (!select.value) setFollow(false); refresh(); });
  $('truck-follow').addEventListener('click',() => { setFollow(!follow); refresh(); });
  $('truck-routes').addEventListener('click',event => {
    paths = !paths;
    event.target.setAttribute('aria-pressed',String(paths));
    refresh();
  });
  $('truck-download').addEventListener('click',() => download(true));
  $('truck-readable').addEventListener('click',() => download(false));
  camera.addEventListener('click',event => {
    const marker = event.target.closest('[data-carrier]');
    if (!live || inspector.hidden || !marker) return;
    select.value = marker.dataset.carrier;
    refresh();
  });

  return {
    pause,refresh,
    get geometry() { return editedGeometry; },
    show(nextPlan,data,warnings,reviewed) {
      live = Boolean(nextPlan);
      toolbar.hidden = controls.hidden = !live;
      $('legacy-controls').hidden = live;
      camera.setAttribute('aria-label',live ? 'North-up live view of the Forge and downstream receiving' : 'North-up rehearsal camera');
      if (!live) { pause(); drawing = null; return; }
      let next, issue;
      if (!warnings.length) {
        try { next = new TruckRun(data,pick.value); }
        catch (error) { issue = error.message; }
      }
      plan = next ? nextPlan : reviewed;
      editedGeometry = next?.g;
      reset(next ?? new TruckRun(derive(reviewed,{truckRun:true}),pick.value));
      return issue;
    },
  };
}

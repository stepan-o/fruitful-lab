import {box,cargo,dot,line,polyline,robot,svgGround,text,translate,truckArt} from './drawing.mjs';
import {derive,length,plus,rect,sample} from './model.mjs';
import {COMPACT,FACTORY,fixtureHull,measureLayout,slideKey,stageDayOne} from './intercom-layout.mjs';
import {cues,DayOneCall} from './intercom-rehearsal.mjs';

const $ = id => document.getElementById(id);
const number = n => n.toFixed(2);
const point = p => p.map(number).join(', ');
const bounds = ([x,y,w,h]) => ({x,y,w,h});
const viewBox = (svg,view) => svg.setAttribute('viewBox',Object.values(view).join(' '));
const factoryView = [24.75,35.75,240,170];
const descriptions = {
  ready:'The rollers and west shutter are empty. bob holds the north Wash apron.',
  look:'STILETTO checks the empty rollers and yard.',
  approach:'STILETTO walks around prep to the Conveyor intercom.',
  press:'She plants both feet and presses the plate with her forearm.',
  waiting:'The line stays open until the Operator responds or STILETTO leaves.',
  watch:'Dispatch closes the call. STILETTO turns in place toward the west shutter.',
  backing:'STILETTO watches as the truck reverses toward the sill.',
  docked:'The truck settles at the sill with four raw brains.',
  'desk-approach':'sam steps up to LIMEN’s Security desk.',
  'desk-question':'LIMEN checks sam’s post.',
  'desk-id':'sam bends over the desk, his round back rising as he hands over his ID.',
  'desk-name':'LIMEN holds the ID.',
  'desk-stamp':'LIMEN stamps the entry and returns the card. sam turns toward the gate.',
  'desk-clearance':'LIMEN clears sam for Intake.',
  'walk-boom':'sam walks through the cleared inspection bar.',
  'walk-door':'Follow sam through Security to the Conveyor door.',
  'conveyor-entry':'sam enters Conveyor. STILETTO turns toward him from the wall.',
  order:'sam keeps walking as STILETTO addresses him in person.',
  intake:'Follow sam to the docked truck and the empty Intake shelf.',
  complete:'sam reaches the Intake shelf beside the docked truck.',
  withdraw:'Leaving closes the call. Return to the panel to start a new session.',
};

function elevation(open) {
  return `<svg viewBox="0 0 208 140" role="img" aria-label="Front elevation, speaker grille over broad forearm plate">
    <rect x="19" y="14" width="76" height="99" rx="7" fill="#303833" stroke="#bd925c" stroke-width="2"/>
    <rect x="29" y="25" width="56" height="36" rx="3" fill="#101819" stroke="#5a6559"/>
    <path d="M34 35h46m-46 6h46m-46 6h46m-46 6h46" stroke="#849387" stroke-width="2.5" stroke-dasharray="3 2"/>
    <rect x="45" y="28" width="24" height="3" rx="1.5" class="intercom-light ${open?'open':''}"/>
    <rect x="26" y="70" width="62" height="33" rx="4" fill="#886a44" stroke="#f5be76" stroke-width="2"/>
    <path d="M32 77h50m-50 6h50m-50 6h50m-50 6h50" stroke="#c69c66" stroke-width="2"/>
    <path d="M85 42h19m-16 45h16" stroke="#87958b"/>
    <g fill="#e7eee6" font-size="9.5" font-family="system-ui">
      <text x="109" y="39">Speaker grille</text><text x="109" y="53">${open?'Line open':'On-call light'}</text>
      <text x="109" y="82">Forearm plate</text><text x="109" y="96">1.22 m to centre</text>
      <text x="19" y="130">0.46 m × 0.58 m</text>
    </g>
  </svg>`;
}

function overlay(d,fixture,{detail=false,active=false,open=false,pin=0}={}) {
  const h = fixtureHull(d,fixture);
  const axis = d.facing[0] ? [0,fixture.width/2] : [fixture.width/2,0];
  const end = sign => plus(d.face,axis[0]*sign,axis[1]*sign);
  const traces = polyline(d.path,'route intercom-walk');
  const glyph = box(h,'intercom-case') + line(end(-1),end(1),'intercom-face') +
    dot(d.face,.09,'intercom-light '+(open?'open':''));
  const marks = dot(d.approach,.095,'intercom-approach-mark') + dot(d.stand,.075,'intercom-light open');
  const measure = detail ? dot(d.stand,fixture.testedBodyRadius,'intercom-body-zone') +
    line(d.stand,d.face,'route intercom-walk') + dot(d.approach,.10,'intercom-approach-mark') +
    text(plus(d.approach,.3,.17),'Approach','intercom-label') +
    text(plus(d.stand,.55,.09),'Stance','intercom-label') +
    text(plus(d.face,.52,-.17),'Face','intercom-label') : '';
  const icon = pin ? `<circle class="intercom-dot ${active?'selected':''} ${d.issues.length?'invalid':''}" cx="${d.face[0]}" cy="${d.face[1]}"
    r="${pin}" data-device="${d.id}"><title>${d.id}</title></circle>` : '';
  return `<g data-fixture="${d.id}">${traces}${measure}${marks}${glyph}${icon}</g>`;
}

function leadPose(id,pose,time,{contact,showRadius=false,labelAt}={}) {
  const h = pose.heading;
  const reach = (contact ?? pose.reach)?.map((n,i)=>n-pose.p[i]);
  return `<g data-actor="${id}" data-feet="${pose.p.join(',')}" data-facing="${h.join(',')}" data-pose="${contact?'forearm-press':pose.move?'walk':'planted'}">` +
    (showRadius ? dot(pose.p,.51,'intercom-body-zone') : '') +
    line(pose.p,plus(pose.p,h[0]*.7,h[1]*.7),'direction staff') +
    robot(id,pose.p,{heading:h,t:time,move:pose.move,toolContact:reach,exactTool:true,bend:pose.bend,back:pose.back,labelAt}) + '</g>';
}

export function intercomController({source,factory,baseline,getPlan,apply,saved,undo,save}) {
  const map = $('intercom-map'), camera = $('day-camera');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let mode, measuredPlan, layouts, score, run, details = false, walk, frameId, previous, audio, sound = false, beepNodes = [];
  let painted, dayGround, dayScene, wide = false;
  const layout = () => $('intercom-layout').value;
  const active = () => layouts[layout()].devices.find(d => d.id===$('intercom-room').value);

  function editStatus(message,bad=false) {
    $('intercom-status').textContent = message;
    $('intercom-status').classList.toggle('bad',bad);
  }

  function drawMap() {
    const id = layout(), d = active(), plan = getPlan(), model = layouts[id];
    const rooms = Object.values(plan.rooms);
    const west = Math.min(...rooms.map(r => r.west))-1.3, north = Math.min(...rooms.map(r => r.north))-1.3;
    const compactView = [west,north,Math.max(...rooms.map(r => r.east))-west+1.3,Math.max(...rooms.map(r => r.south))-north+1.3];
    const all = [...d.path,d.wallMark];
    const min = axis => Math.min(...all.map(p => p[axis]));
    const max = axis => Math.max(...all.map(p => p[axis]));
    const view = bounds(details ? [min(0)-1.55,min(1)-2.1,max(0)-min(0)+3.1,max(1)-min(1)+3.35] :
      id===FACTORY ? factoryView : compactView);
    viewBox(map,view);
    const targetWidth = Math.min(map.clientWidth,map.clientHeight*view.w/view.h);
    const pxPerMetre = Math.max(1,targetWidth)/view.w;
    const locked = id===FACTORY ? factory.portals.filter(p => p.initialAccess==='locked')
      .map(p => `<g data-portal="${p.id}" data-access="locked">${line(...p.span,'intercom-locked')}</g>`).join('') : '';
    const ground = id===FACTORY ?
      '<image href="./approved-factory.svg" x="24.75" y="35.75" width="240" height="170"/>' :
      svgGround(plan,model.geometry,view,{campus:!details,truckTrial:true,showRoutes:false,fixtureLayer:true,pixelsPerMetre:pxPerMetre});
    map.innerHTML = ground + locked + (details ? [d] : model.devices).map(item =>
      overlay(item,source.fixture,{detail:details,active:item===d,pin:details?0:6/pxPerMetre})).join('') + '<g id="intercom-walker"/>';
    $('intercom-overview').setAttribute('aria-pressed',String(!details));
    $('intercom-detail').setAttribute('aria-pressed',String(details));
    if (walk) drawWalker();
  }

  function drawWalker() {
    const d = active();
    const moved = walk.time*1.25;
    const metres = length(d.path);
    const arrived = moved>=metres;
    const mark = arrived ? {p:d.stand,heading:d.facing} : sample(d.path,moved);
    $('intercom-walker').innerHTML = leadPose('STILETTO',{...mark,move:!arrived},walk.time,{showRadius:true});
    if (arrived) editStatus('Both feet planted. The usable face is 0.62 m ahead.');
    return arrived;
  }

  function renderInspector() {
    const d = active();
    $('intercom-elevation').innerHTML = elevation(false);
    $('intercom-access').textContent = d.access==='locked' ? 'Locked at shift start. Walk previews the route after clearance.' :
      d.access==='floor staging' ? 'Compact floor marks in local metres.' : 'Approved factory marks in world metres.';
    $('intercom-marks').innerHTML = [
      ['Device',d.id],['Façade',d.wall],['Wall mark',point(d.wallMark)],['Face',point(d.face)],['Stance',point(d.stand)],
      ['Approach',point(d.approach)],['Walk',number(length(d.path))+' m'],['Min. clearance',number(d.clearance)+' m'],
    ].map(([k,v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    $('intercom-slide').value = getPlan().intercomSlides?.[slideKey(layout(),d.id)] ?? 0;
    $('intercom-slide').removeAttribute('aria-invalid');
    $('intercom-walk').disabled = Boolean(d.issues.length);
    const availability = saved();
    $('intercom-save').disabled = !availability.save;
    $('intercom-undo').disabled = !availability.undo;
    editStatus(d.issues.join(' ') || 'Solid wall · open approach · body envelope clear',Boolean(d.issues.length));
  }

  function selectRoom(preferred) {
    const devices = layouts[layout()].devices;
    const selection = $('intercom-room');
    const previousRoom = preferred ?? selection.value;
    selection.innerHTML = devices.map(d => `<option value="${d.id}">${source.roomNames[d.id.split('.')[1]]}</option>`).join('');
    selection.value = devices.some(d => d.id===previousRoom) ? previousRoom : 'intercom.conveyor';
    renderInspector();
    drawMap();
  }

  function framing(state,d,plan,ratio) {
    const {STILETTO:lead,sam,LIMEN} = state.actors;
    const {device,desk,inspection,intakeShelf} = score;
    const {west,east,north,south} = plan.rooms.forge;
    const truck = d.obj.truck;
    let points, span;
    if (wide) {
      points = [[west-truck.w-score.reverseDistance,-1+plan.rooms.security.north],[east+1,south+1]];
      span = 0;
    } else if (state.id==='conveyor-opening') {
      points = [lead.p,d.infeed.firstRoller,d.aperture.unload.p];
      span = 7.5;
    } else if (state.id==='conveyor-intercom') {
      points = state.phase==='press' || state.phase==='waiting' ? [device.face,lead.p] : [lead.p];
      span = 4.8;
    } else if (state.id==='conveyor-dock') {
      points = [device.face,plus(lead.p,.55,0),plus(d.aperture.unload.p,0,1.25),
        [truck.x-truck.w/2,truck.y], [truck.x+(state.truck?.offset ?? 0)+truck.w*.2,truck.y]];
      span = 0;
    } else if (state.id==='security-desk') {
      points = [sam.p,LIMEN.p,desk.card,inspection];
      span = 5.4;
    } else if (state.id==='security-follow') {
      points = [sam.p,plus(sam.p,0,.68)];
      span = 5.7;
    } else if (state.id==='conveyor-follow') {
      points = [sam.p,plus(sam.p,-.55,.7)];
      span = 5.5;
    } else if (state.id==='conveyor-pass') {
      points = [sam.p,lead.p,device.face];
      span = 5.5;
    } else {
      points = [sam.p,plus(intakeShelf,d.obj.intake.w/2,d.obj.intake.h),
        [truck.x-truck.w*(state.phase==='complete'?.5:.30),truck.y],[west,truck.y+truck.h/2]];
      span = 5.7;
    }
    const min = axis => Math.min(...points.map(p=>p[axis]));
    const max = axis => Math.max(...points.map(p=>p[axis]));
    const horizontal = Math.max(span,max(0)-min(0)+(wide?1:2));
    const vertical = max(1)-min(1)+(wide?1:3.55);
    const w = Math.max(horizontal,vertical*ratio);
    const h = w/ratio;
    return {x:(max(0)+min(0)-w)/2,y:(max(1)+min(1)-h)/2-(wide?0:.62),w,h};
  }

  function deskArt(state,d) {
    const {inspection,desk} = score;
    const [x,y] = inspection;
    const half = d.aperture.inspection.width/2;
    const arm = state.cleared ? [[x+half,y],[x+half,y-.80]] : [[x+half,y],[x-half,y]];
    const stage = box(desk.surface,'day-desk','rx=".08" data-desk="security"') +
      text(plus(desk.limen,.2,-2.1),'SECURITY','intercom-label','middle') +
      `<g data-inspection="${state.cleared?'clear':'hold'}">${line(...arm,'day-boom')}${dot([x+half,y],.12,
        'intercom-light '+(state.cleared?'open':''))}</g>`;
    const card = state.card;
    const cardArt = card?.show ? `<g data-id-card="${card.custody}" data-stamped="${card.stamped}">` +
      box(rect(card.p,.31,.20),'day-id','rx=".035"') +
      line(plus(card.p,-.10,-.04),plus(card.p,.10,-.04),'day-id-line') +
      (card.stamped ? dot(plus(card.p,.067,.027),.045,'day-id-stamp') : '') +
      (card.press ? line(plus(desk.card,0,-.55+.45*card.press),plus(desk.card,0,-.28+.25*card.press),'day-stamp') : '') +
      '</g>' : '';
    return {stage,cardArt};
  }

  let drawKey = '';
  function drawDay() {
    if (!run || $('day-one').hidden) return;
    const plan = getPlan(), d = layouts[COMPACT].geometry, state = run.snapshot();
    const {device} = score;
    const vx = camera.clientWidth, vy = camera.clientHeight;
    const view = framing(state,d,plan,vx/Math.max(1,vy) || 1);
    viewBox(camera,view);
    if (!dayGround) {
      camera.innerHTML = '<g>'+svgGround(plan,d,{x:-340,y:-340,w:680,h:680},{play:true,truckTrial:true})+'</g><g></g>';
      [dayGround,dayScene] = camera.children;
    }
    camera.style.setProperty('--actor-label-size',Math.max(.32,12*view.w/Math.max(1,vx))+'px');
    const open = Boolean(state.call);
    const [fx,fy] = device.face;
    const mountY = fy-source.fixture.plateCentreZ-.10;
    const people = Object.entries(state.actors).sort((a,b) => a[1].p[1]-b[1].p[1])
      .map(([id,pose]) => leadPose(id,pose,reducedMotion.matches?0:state.time,
        {
          contact:id==='STILETTO' && state.phase==='press' ? [fx,mountY+.03] : undefined,
          labelAt:id==='STILETTO' && state.phase==='order' ? [-1.15,.40] : undefined,
        })).join('');
    let lorry = '';
    if (state.truck) {
      const {center,offset,brains} = state.truck;
      const truck = d.obj.truck;
      const payload = Array.from({length:brains},(_,i) =>
        `<g data-raw-brain="${i+1}">${cargo(plus(center,truck.w*(.02+i*.126),0),'raw','',.65)}</g>`).join('');
      lorry = `<g data-truck="${state.truck.state}" data-center="${center.join(',')}" data-offset="${offset}"
        data-visible-from-panel="${Boolean(state.truck.visibleFromPanel)}">${translate(center,truckArt(truck))}${payload}</g>`;
    }
    const mountedFace = `<g data-panel-light="${open?'on':'off'}" transform="translate(${fx} ${mountY})">
      <path class="intercom-mount-leader" d="M0 0v${fy-mountY}"/>
      <rect class="intercom-case" x="-.23" y="-.39" width=".46" height=".58" rx=".045"/>
      <path class="intercom-grille" d="M-.15-.3h.3m-.3 .055h.3m-.3 .055h.3"/>
      <rect class="intercom-face" x="-.17" y="-.04" width=".34" height=".14" rx=".02"/>
      <rect class="intercom-light ${open?'open':''}" x="-.09" y="-.35" width=".18" height=".045"/>
    </g>`;
    const shutter = d.aperture.unload;
    const shutterMark = text(plus(shutter.p,-1.65,-shutter.width/2-.24),'WEST SHUTTER · OPEN','intercom-label','middle');
    const shelf = `<g data-intake-shelf="${score.intakeShelf.join(',')}">` +
      text(plus(score.intakeShelf,0,1.37),'INTAKE SHELF','intercom-label','middle') + '</g>';
    const {stage,cardArt} = deskArt(state,d);
    const fixture = box(fixtureHull(device,source.fixture),'intercom-case');
    dayScene.innerHTML = fixture + shutterMark + lorry + shelf + stage + people + mountedFace + cardArt;
    Object.assign(camera.dataset,{phase:state.phase,shot:state.id,subject:state.subject,room:state.room,
      time:state.time,clearance:String(state.cleared),custody:state.card?.custody ?? ''});
    $('day-positions').textContent = [
      'STILETTO ('+point(state.actors.STILETTO.p)+')',
      state.actors.sam && 'sam ('+point(state.actors.sam.p)+')',
      'bob ('+point(state.actors.bob.p)+')',
      state.truck ? 'Truck '+state.truck.state+' ('+point(state.truck.center)+') · '+state.truck.brains+' raw' : 'Truck absent',
      state.phase==='order' && 'Pass '+number(state.passDistanceM)+' m',
    ].filter(Boolean).join(' · ');
    const key = [state.phase,open,Boolean(frameId),run.events.length].join('|');
    if (key===drawKey) return;
    drawKey = key;
    $('day-mark').value = state.room+' · '+state.subject+' / '+cues[state.phase];
    $('day-description').textContent = score.issues.length ? score.issues.join(' ') : descriptions[state.phase] ?? '';
    $('day-description').classList.toggle('bad',Boolean(score.issues.length));
    $('day-reviewed').hidden = !score.issues.length;
    const dialogue = run.dialogue;
    $('day-dialogue').hidden = !dialogue;
    $('day-speaker').textContent = dialogue?.speaker ?? '';
    $('day-line').textContent = dialogue?.line ?? '';
    $('day-reply').disabled = !run.canReply;
    $('day-withdraw').disabled = !run.canReply;
    $('day-action').hidden = state.phase!=='ready';
    $('day-action').disabled = state.phase!=='ready' || Boolean(score.issues.length);
    $('day-pause').textContent = frameId ? 'Pause' : 'Resume';
    $('day-pause').disabled = !run.moving;
    $('day-pause').hidden = !run.moving;
    $('day-reply').classList.toggle('primary',run.canReply);
    $('day-elevation').innerHTML = elevation(open);
    $('day-events').innerHTML = run.events.map(e => `<li>${cues[e.mark]} · ${number(e.at)} s</li>`).join('');
  }

  function beep(from=0) {
    if (!sound || !audio) return;
    for (const at of [0,.51,1.02,1.53,2.04,2.55,3.06]) {
      if (at<from) continue;
      const osc = audio.createOscillator(), gain = audio.createGain();
      const when = audio.currentTime+at-from;
      osc.frequency.value = 680;
      gain.gain.setValueAtTime(.055,when);
      gain.gain.exponentialRampToValueAtTime(.001,when+.18);
      osc.connect(gain).connect(audio.destination);
      osc.start(when);
      osc.stop(when+.19);
      beepNodes.push(osc);
    }
  }
  function stopBeep() {
    for (const node of beepNodes) node.disconnect();
    beepNodes = [];
  }

  function stop() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    previous = 0;
    stopBeep();
  }
  function tick(now) {
    const seconds = previous ? (now-previous)/1000 : 0;
    previous = now;
    if (mode==='day-one') {
      const before = run.phase;
      run.advance(seconds);
      if (before!=='backing' && run.phase==='backing') beep(Math.max(0,run.phaseTime-.05));
      if (!run.moving) stop();
      else frameId = requestAnimationFrame(tick);
      if (!reducedMotion.matches || !frameId || now-painted>115) { drawDay(); painted = now; }
    } else if (walk) {
      walk.time+=seconds;
      if (drawWalker()) stop();
      else frameId = requestAnimationFrame(tick);
    }
  }
  function start() {
    stop();
    painted = -Infinity;
    frameId = requestAnimationFrame(tick);
    drawDay();
  }

  function refresh() {
    if (!mode || mode==='conveyor') return;
    stop();
    walk = null;
    const plan = getPlan();
    if (plan!==measuredPlan) {
      measuredPlan = plan;
      const geometry = derive(plan,{truckRun:true});
      layouts = Object.fromEntries([FACTORY,COMPACT].map(id => [id,measureLayout(source,id,plan,baseline,factory,geometry)]));
      score = stageDayOne(source,layouts[COMPACT],plan);
      run = new DayOneCall(score,geometry);
      dayGround = null;
    }
    if (mode==='intercoms') selectRoom();
    else {
      drawKey = '';
      drawDay();
    }
  }

  $('intercom-layout').addEventListener('change',() => { stop(); walk = null; selectRoom(); });
  $('intercom-room').addEventListener('change',() => { stop(); walk = null; details = true; renderInspector(); drawMap(); });
  map.addEventListener('click',e => {
    const id = e.target.dataset.device;
    if (!id) return;
    details = true; selectRoom(id);
  });
  for (const [id,value] of [['intercom-overview',false],['intercom-detail',true]])
    $(id).addEventListener('click',() => { stop(); walk = null; details = value; drawMap(); });
  $('intercom-walk').addEventListener('click',() => { details = true; walk = {time:0}; drawMap(); start(); });
  $('intercom-form').addEventListener('submit',e => {
    e.preventDefault();
    const plan = structuredClone(getPlan()), d = active();
    const key = slideKey(layout(),d.id);
    const slides = {...plan.intercomSlides};
    const value = $('intercom-slide').valueAsNumber;
    if (value===0) delete slides[key];
    else slides[key] = value;
    if (Object.keys(slides).length) plan.intercomSlides = slides;
    else delete plan.intercomSlides;
    const result = measureLayout(source,layout(),plan,baseline,factory).devices.find(item => item.id===d.id);
    if (result.issues.length) {
      $('intercom-slide').setAttribute('aria-invalid','true');
      editStatus(result.issues.join(' ')+' Previous placement kept.',true);
      return;
    }
    details = true;
    if (apply(plan,'Intercom placement updated.')) editStatus('Placement moved. Save floor to keep this draft.');
    else drawMap();
  });
  $('intercom-save').addEventListener('click',() => { save(); renderInspector(); editStatus($('edit-status').textContent); });
  $('intercom-undo').addEventListener('click',undo);
  $('day-action').addEventListener('click',() => {
    if (!run.action()) return;
    start();
  });
  $('day-reply').addEventListener('click',() => { if (run.respond()) start(); });
  $('day-withdraw').addEventListener('click',() => { if (run.withdraw()) start(); });
  $('day-pause').addEventListener('click',() => {
    if (frameId) { stop(); drawDay(); }
    else {
      start();
      if (run.phase==='backing') beep(run.phaseTime);
    }
  });
  $('day-reset').addEventListener('click',() => { stop(); run.reset(); drawKey = ''; drawDay(); });
  $('day-wide').addEventListener('click',() => {
    wide = !wide;
    $('day-wide').setAttribute('aria-pressed',String(wide));
    $('day-wide').textContent = wide ? 'Follow action' : 'Wide shot';
    drawDay();
  });
  $('day-sound').addEventListener('click',() => {
    sound = !sound;
    if (sound) {
      audio ??= new AudioContext();
      audio.resume();
      if (frameId && run.phase==='backing') beep(run.phaseTime);
    } else stopBeep();
    $('day-sound').setAttribute('aria-pressed',String(sound));
    $('day-sound').textContent = 'Reverse audio '+(sound?'on':'off');
  });
  function download() {
    const placements = Object.fromEntries([FACTORY,COMPACT].map(id => [id, {
      ...source.layouts[id],devices:layouts[id].devices.map(({inRoom,...d}) => d),
    }]));
    const data = {
      schema:'loopforge.level.intercom-handoff/1',base:source.base,units:source.units,
      scope:'LEVEL floor staging for owner review',
      fixture:source.fixture,contact:source.contact,layouts:placements,roomNames:source.roomNames,
      floor:getPlan(),crewRadiusM:.38,
      dayOne:{...source.dayOne,stiletto:{...score.stiletto,approach:score.paths.approach},
        resolvedPaths:score.paths,desk:score.desk,bob:score.bob,inspection:score.inspection,
        threshold:score.threshold,intakeShelf:score.intakeShelf,pass:score.pass,truckSight:score.truckSight,
        truckSweepM:score.sweep,measuredClearancesM:score.clearance,conflicts:score.issues,
        playback:run.timeline,checkpoints:cues},
      handoff:{
        SYSTEMS:'Dispatch requires the open local session and closes it. Reverse and dock precede Security. The nearby order uses the clear walking pass.',
        'SCENE DIRECTOR':'Use the resolved paths, shot subjects, caption holds and continuous Security-to-Intake walk in playback.',
        WRITER:source.dayOne.order.status+' · '+source.dayOne.order.line,
      },
      current:mode==='day-one' ? run.snapshot() : null,
      observed: mode==='day-one' ? run.events : [],
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));
    Object.assign(document.createElement('a'),{href:url,download:'loopforge-intercom-handoff.json'}).click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  for (const id of ['intercom-export','day-export']) $(id).addEventListener('click',download);
  new ResizeObserver(() => {
    if (mode==='intercoms' && !map.closest('[hidden]')) drawMap();
    if (mode==='day-one') drawDay();
  }).observe(map);
  new ResizeObserver(drawDay).observe(camera);
  return {
    show(next) { mode = next; refresh(); },
    refresh,
    pause() { stop(); if (mode==='day-one') drawDay(); },
  };
}

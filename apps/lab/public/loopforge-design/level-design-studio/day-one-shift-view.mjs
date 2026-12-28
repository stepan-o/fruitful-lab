import {box, dot, line, svgCanonicalGround, svgGround, text} from './drawing.mjs';
import {COMPACT, measureLayout, stageDayOne} from './intercom-layout.mjs';
import {derive, plus, rect} from './model.mjs';
import {checkpoints, DayOneShift, medium} from './day-one-shift.mjs';
import {truckRunArt} from './truck-run-view.mjs';
import {HZ} from './truck-run.mjs';

const $ = id => document.getElementById('shift-'+id);
const newLink = (checkpoint = 'march') =>
  '?mode=day-one-shift'+(checkpoint==='march' ? '' : '&checkpoint='+checkpoint);
const time = seconds => {
  const tenths = Math.round(seconds*10);
  return Math.floor(tenths/600)+':'+(tenths%600/10).toFixed(1).padStart(4,'0');
};
const custody = {
  truck:'Truck bed',shelf:'Intake shelf',prep:'Prep',ready:'Ready rack',belt:'Rollers',wash:'Wash bay',
  press:'Press',rack:'Output rack',delivered:'Logistics receiving',discard:'Discard',lost:'Lost',
};
const incoming = 'you have an incoming call from conveyor';
const actions = {
  dispatch: ['call-truck','Send a truck with four raw brains to the west gate.'],
  medium: ['medium','Set the belt speed to Medium.'],
};

export function shiftController({source,factory,baseline,geometry}) {
  const floor = derive(baseline,{truckRun:true});
  const layout = measureLayout(source,COMPACT,baseline,baseline,factory,floor);
  const score = stageDayOne(source,layout,baseline);
  const map = $('camera'), select = $('checkpoint');
  const transport = $('play'), restart = $('restart'), dispatch = $('new-truck');
  const answer = $('answer');
  const layer = document.createElementNS('http://www.w3.org/2000/svg','g');
  const background = document.createElementNS(layer.namespaceURI,'g');
  // One canonical ground for both surfaces: the derived render geometry the overhead rehearsal draws,
  // translated into the shift's study frame. Conveyor linework/fixtures stay on top via bare svgGround.
  const cz = geometry.zones.find(z=>z.id==='conveyor').rect;
  const origin = [cz.x,cz.y];
  const world = {x:-28,y:-32,w:75,h:70};
  background.innerHTML = box(world,'ground') + svgCanonicalGround(geometry,origin,world) +
    svgGround(baseline,floor,world,{play:true,showRoutes:false,truckTrial:true,bare:true});
  const desk = score.desk;
  background.innerHTML += box(desk.surface,'shift-desk','rx=".09"')+
    box(rect(plus(desk.card,0,.8),.42,.32),'shift-ledger','rx=".02"');
  map.append(background,layer);

  for (const [key,label] of Object.entries(checkpoints)) select.add(new Option(label,key));
  let run, playing=false, active=false, frame=0, prior, bank=0, renderedAt=-1, angle;
  let checkpoint = new URLSearchParams(location.search).get('checkpoint');
  select.value = Object.hasOwn(checkpoints,checkpoint) ? checkpoint : 'march';

  function setText(el,value) {
    if (el.textContent!==value) el.textContent = value;
  }

  function view(points,[right,down]=[0,0]) {
    const ratio = (map.clientWidth || 390)/(map.clientHeight || 300);
    const xs = points.map(p=>p[0]), ys = points.map(p=>p[1]);
    const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs)-x, h = Math.max(...ys)-y;
    const width = Math.max(ratio<1.4 ? 7 : 10,w+3.25,(h+4.2)*ratio);
    const height = width/ratio;
    return [x+(w-width)/2+right,y+(h-height)/2-.65+down,width,height];
  }

  function paint() {
    if (!active || !run) return;
    const snapshot = run.projection();
    const camera = run.camera;
    setText($('shot'),camera.label);
    setText($('clock'),time(run.screenTick/HZ));
    setText($('gate'),snapshot.truck ? 'Gate · '+snapshot.truck.phase : 'Gate clear');
    setText($('drive'),snapshot.on ? 'Drive running · '+snapshot.speed.toFixed(2)+' m/s' :
      'Drive stopped'+(snapshot.speed===medium ? ' · Medium set' : ''));
    setText($('tally'),snapshot.counts.delivered+' received · '+snapshot.counts.onRack+' at Output');
    const countdown = run.marks['fifteen-start']!==undefined && run.marks['fifteen-end']===undefined;
    $('deadline').hidden = !countdown;
    if (countdown) setText($('deadline'),'15 s demand');
    const ringing = run.phone==='ringing';
    const showMap = !ringing && !run.ended;
    $('console').hidden = !ringing;
    map.toggleAttribute('hidden',!showMap);
    for (const [key,[id,hint]] of Object.entries(actions)) {
      $(id).hidden = key!==run.waiting;
      $(id).title = hint;
    }
    setText($('help'),actions[run.waiting]?.[1] ?? '');
    dispatch.disabled = !run.canDispatch;
    dispatch.hidden = run.s.trucks!==1 || !run.s.receiving.length || Boolean(run.s.bell);
    answer.title = incoming;
    setText(transport,run.waiting ? 'Waiting for Operator' : run.ended ? 'Play again' :
      playing ? 'Pause' : run.tick ? 'Resume' : 'Play shift');
    transport.disabled = Boolean(run.waiting);
    $('panel').dataset.waiting = run.waiting ?? '';
    $('panel').dataset.ended = String(run.ended);
    const lines = run.captions.map(({speaker,line}) => speaker+'\n'+line).join('\n');
    if (lines!==$('captions').dataset.lines) {
      $('captions').dataset.lines = lines;
      $('captions').classList.toggle('ensemble',run.captions.length>2);
      $('captions').replaceChildren(...run.captions.map(({speaker,line}) => {
        const p = document.createElement('p'), name = document.createElement('strong');
        name.textContent = speaker;
        p.append(name,document.createTextNode(line));
        return p;
      }));
    }
    const inventory = run.pieces.map(piece => {
      const {owner,received,finished,washed,prep} = piece;
      const condition = received || finished ? 'Finished' : washed ? 'Washed' : prep==='sound' ? 'Prepared' : 'Raw';
      return '#'+piece.id+' · '+(custody[owner] ?? 'Carried by '+owner)+' · '+condition;
    });
    if (inventory.join('|')!==$('pieces').dataset.inventory) {
      $('pieces').dataset.inventory = inventory.join('|');
      $('pieces').replaceChildren(...inventory.map(value => {
        const item = document.createElement('li');
        item.textContent = value;
        return item;
      }));
    }

    if (showMap) {
      const width = map.clientWidth, height = map.clientHeight;
      if (camera.track || !angle || angle.camera!==camera || angle.width!==width || angle.height!==height) {
        const points = camera.targets.map(target =>
          typeof target==='string' ? snapshot.actors[target].p : typeof target==='function' ? target() : target);
        angle = {camera,width,height,values:view(points,camera.offset)};
      }
      const framed = angle.values;
      map.setAttribute('viewBox',framed.join(' '));
      const lamp = run.intercom?.call;
      const face = score.device.face;
      const intercom = (lamp ? dot(face,.64,'shift-active-receiver') : '') +
        box(rect(face,.65,.26),'shift-fixture','rx=".05"') +
        dot(plus(face,.2,-.02),.07,lamp ? 'shift-lamp-lit' : 'shift-lamp');
      const boom = floor.aperture.inspection;
      const hinge = plus(boom.p,-boom.width/2,0);
      const lift = run.inspectionLift;
      const barTip = run.marks['fifteen-end']===undefined ?
        plus(hinge,boom.width*Math.cos(lift*Math.PI/2),-.32*lift) : plus(hinge,0,boom.width);
      const bar = line(hinge,barTip,'shift-checkout-bar',`data-lift="${lift}"`);
      const card = run.card ? box(rect(run.card.p,.36,.25),'shift-id',
        `data-card="${run.card.id}" data-holder="${run.card.holder}"`)+
        dot(plus(run.card.p,-.09,0),.053,'shift-id-photo') : '';
      const shutter = !snapshot.truck ?
        line(plus(floor.truckEnd,0,-1.55),plus(floor.truckEnd,0,1.55),'shift-shutter') : '';
      const floorArt = truckRunArt(floor,snapshot,null,false,map.clientWidth/framed[2],{rehearsal:true});
      layer.innerHTML = shutter+intercom+bar+floorArt.markup+card+
        (run.s.feedOff ? text(plus(run.g.load.p,1,-.75),'FEED OFF','truck-floor-label','middle') : '');
    }
  }

  function tick(now) {
    if (!playing || !active) return;
    if (prior===undefined) prior = now;
    bank += Math.min(125,now-prior)*Number($('rate').value);
    prior = now;
    while (bank>=1000/HZ && !run.waiting && !run.ended) {
      bank -= 1000/HZ;
      try {
        run.step();
      } catch (error) {
        stop();
        $('error').textContent = error.message;
        throw error;
      }
    }
    if (run.ended) {
      playing = false;
      $('inventory').open = true;
    }
    if (run.waiting || !playing || now-renderedAt>=1000/28) {
      paint();
      if (run.waiting) (actions[run.waiting] ? $(actions[run.waiting][0]) : answer).focus({preventScroll:true});
      renderedAt = now;
    }
    if (playing && !run.waiting) frame = requestAnimationFrame(tick);
  }

  function stop() {
    playing = false;
    prior = undefined;
    bank = 0;
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function start() {
    if (run.waiting || run.ended) return;
    stop();
    playing = true;
    frame = requestAnimationFrame(tick);
    paint();
  }

  function restore() {
    stop();
    angle = null;
    $('inventory').open = false;
    $('error').textContent = '';
    run = new DayOneShift(floor,score,select.value);
    $('permalink').href = newLink(select.value);
    $('permalink').hidden = false;
    restart.disabled = select.disabled = false;
    paint();
  }

  function act(key) {
    if (!active || !run?.input(key)) return;
    if (key==='new-truck') { paint(); return; }
    if (!run.waiting) {
      start();
      transport.focus({preventScroll:true});
    } else {
      paint();
      $(actions[run.waiting][0]).focus({preventScroll:true});
    }
  }

  select.addEventListener('change',() => {
    history.replaceState(null,'',newLink(select.value));
    restore();
  });
  transport.addEventListener('click',() => {
    if (run.ended) restore();
    if (playing) { stop(); paint(); }
    else start();
  });
  restart.addEventListener('click',restore);
  answer.addEventListener('click',() => act('pickup'));
  for (const [key,[id]] of Object.entries(actions)) {
    $(id).addEventListener('click',event => {
      if (event.detail<=1) act(key);
    });
  }
  dispatch.addEventListener('click',() => act('new-truck'));
  $('export').addEventListener('click',() => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(run.review(),null,2)],{type:'application/json'}));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'day-one-shift-trace.json';
    download.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  });
  new ResizeObserver(paint).observe($('stage'));

  return {
    show(show) {
      active = show;
      if (!show) stop();
      else if (!run) restore();
      else if (select.value!=='march' && !new URLSearchParams(location.search).has('checkpoint')) {
        history.replaceState(null,'',newLink(select.value));
        paint();
      } else paint();
    },
    pause() { stop(); paint(); },
  };
}

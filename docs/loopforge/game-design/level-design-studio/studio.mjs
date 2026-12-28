import {
  BELT, CARRY, ORIGIN, controls, doors, objects, rooms, scenarios, conflicts, crossingTime, derive, distance, frameAt, isStockProposal,
  fieldBounds, length, playScale, readPlan, rehearsal, setRoomEdge, size, turnTimes, validate,
} from './model.mjs';
import {mapOverlay, rehearsalArt, sectionArt, svgGround} from './drawing.mjs';
import {truckController} from './truck-run-view.mjs';
import {motion} from './run-geometry.mjs';
import {tuning} from './run-tuning.mjs';

const $ = id => document.getElementById(id);
const initialStorageKey = 'loopforge.level-design-studio.plan.v1';
const storageKey = 'loopforge.level-design-studio.plan.v4';
const conveyorStorageKey = 'loopforge.level-design-studio.plan.v3';
const previousStorageKey = 'loopforge.level-design-studio.plan.v2';
const copy = value => structuredClone(value);
const f = (n, places = 2) => Number(n.toFixed(places));
const pair = (p, q) => p.map((n, i) => n + q[i]);
const safe = value => String(value).replace(/[&<>"']/g, char =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char]);
const label = name => ({
  w: 'Width', h: 'Depth', height: 'Height', x: 'East (X)', y: 'South (Y)', at: 'Along wall',
  underside: 'Deck underside', slab: 'Deck thickness', northRun: 'North stair run', southRun: 'South stair run',
  northLanding: 'North landing', southLanding: 'South landing', depth: 'Approach depth',
  beltTop: 'Belt top', loadedCarrier: 'Loaded carrier', minimumGap: 'Required gap', facing: 'Working face',
  pickupOffsetX: 'Pickup east of Intake center', deckLength: 'First roller deck length',
  rollerX: 'First rollers east (X)', rollerY: 'Straight south (Y)', dirtyX: 'Dirty pickup east (X)', returnX: 'Clean return east (X)',
  deckWidth: 'Deck width', loadFromWest: 'Load east of first roller edge', stanceClearance: 'Worker setback',
})[name] ?? name[0].toUpperCase() + name.slice(1);
const optionGroup = (name, items) => `<optgroup label="${name}">${items.map(([value,title]) =>
  `<option value="${value}">${title}</option>`).join('')}</optgroup>`;
const liveScenario = 'truck-run';
const states = [[liveScenario,'Intake, Wash and Press'],...Object.entries(scenarios)];
const world = [ORIGIN[0], ORIGIN[1]];
const dimensions = ['west', 'north', 'east', 'south'];

async function launch() {
  if (window !== parent) document.documentElement.classList.add('embedded');
  const response = await fetch(new URL('./plan.json', import.meta.url));
  if (!response.ok) throw Error('The proposal file could not be loaded.');
  const baseline = await response.json();
  const planSvg = $('plan');
  const cameraSvg = $('camera');
  const truck = truckController(cameraSvg);
  const studio = document.querySelector('.studio');
  const fields = $('fields');
  const selection = $('object');
  const play = $('play');
  const seek = $('time');
  let plan = copy(baseline);
  let mode = 'conveyor';
  let intercoms, intercomLoad, shift, shiftLoad;
  let selected = 'objects.press';
  let scenario = liveScenario;
  let editing = false;
  let destination = 'quota';
  let comparison = false;
  let time = 0;
  let data;
  let show;
  let history = [];
  let view;
  let preset = 'fit';
  let gesture;
  let ticking = false;
  let lastClock = 0;
  let requestedFrame = 0;
  let mapMarks;
  let cameraGround;
  let cameraScene;
  let displayedTime = -1;
  let blocked = false;
  let restoreIssue = '';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function status(message, error = false) {
    $('edit-status').textContent = message;
    $('edit-status').classList.toggle('error', error);
  }

  try {
    const saved = localStorage.getItem(storageKey);
    const previous = saved ?? localStorage.getItem(conveyorStorageKey) ?? localStorage.getItem(previousStorageKey) ?? localStorage.getItem(initialStorageKey);
    if (previous && new URLSearchParams(location.search).get('floor')!=='reviewed') {
      const stored = JSON.parse(previous);
      if (isStockProposal(stored,baseline) && stored.schema===baseline.schema) {
        status('The current proposal is open. The previously saved proposal is still in browser storage.');
      } else {
        plan = readPlan(stored, baseline);
        status('Your saved plan is open.');
      }
    }
  } catch {
    restoreIssue = 'Saved plan could not be read. The complete saved JSON remains in this browser.';
    status('Saved plan could not be read. The proposal is open. Import a JSON copy to recover edits.', true);
  }

  const elementOptions = () => [
    optionGroup('Stations and equipment', Object.entries(objects).map(([id,name]) => ['objects.'+id,name])),
    optionGroup('Controls', Object.entries(controls).filter(([id]) => scenario!==liveScenario || id!=='intakeControl').map(([id,[name]]) => ['controls.'+id,name])),
    optionGroup('Doors', Object.entries(doors).map(([id,[name]]) => ['doors.'+id,name])),
    optionGroup('Room bounds', Object.entries(rooms).map(([id,name]) => ['rooms.'+id,name])),
    '<option value="infeed">Hand-load infeed</option>',
    '<option value="vertical">Carrier clearance</option>',
  ];
  let selectionScenario;
  $('scenario').innerHTML = states.map(([id,title]) => `<option value="${id}">${title}</option>`).join('');

  function renderInspector() {
    const [category, id] = selected.split('.');
    const source = id ? plan[category][id] : plan[category];
    selection.value = id ? category + '.' + id : category;
    let p;
    let editable = {...source};
    let suffix = '';
    if (category === 'objects') {
      const o = data.obj[id];
      p = [o.x,o.y];
      editable = {...source, x:o.x, y:o.y};
      if (id === 'truck') suffix = ' · tied to shutter';
    }
    if (category === 'controls') {
      p = data.cp[id].p;
      editable = {...source, x:p[0], y:p[1]};
      suffix = ' · moves with station';
    }
    if (category === 'doors') {
      p = data.aperture[id].p;
      suffix = data.aperture[id].across ? ' · slides east/west' : ' · slides north/south';
    }
    $('coordinates').textContent = category === 'infeed' ?
      'First rollers, moving dirty pickup and downstream clean re-entry use separate marks.' :
      p ? 'World ' + pair(p,world).map(x=>x.toFixed(2)).join(', ') + ' m' + suffix :
        category === 'rooms' ? 'Local boundaries. Shared edges move together.' : 'Vertical metres above the floor.';
    fields.innerHTML = Object.entries(editable).filter(([key]) => key !== 'mode').map(([key,value]) => {
      if (key === 'facing') return `<label>Working face<select name="facing">${['North','East','South','West'].map((name,index) =>
        `<option value="${index}" ${index === value ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`;
      const {min,max} = fieldBounds(key);
      return `<label>${label(key)} (m)<input name="${key}" type="number" inputmode="decimal" step="any" min="${min}" max="${max}" value="${f(value,4)}" required></label>`;
    }).join('');
  }

  function setValue(candidate, pick, key, value) {
    const [category,id] = pick.split('.');
    if (category === 'rooms') setRoomEdge(candidate,id,key,value);
    else if (category === 'controls' && ['x','y'].includes(key)) {
      candidate.controls[id][key] = value - data.obj[controls[id][1]][key];
    } else if (category === 'objects' && id === 'truck' && ['x','y'].includes(key)) {
      const anchor = data.aperture.unload.p;
      candidate.objects[id][key] = value - anchor[key === 'x' ? 0 : 1];
    } else if (id) candidate[category][id][key] = value;
    else candidate[category][key] = value;
  }

  function save(previous, message) {
    history.push(previous);
    if (history.length > 40) history.shift();
    $('undo').disabled = false;
    $('save-floor').disabled = false;
    status(message + ' Save floor to keep this draft in the browser.');
  }

  function persist(message) {
    restoreIssue = '';
    try {
      localStorage.setItem(storageKey, JSON.stringify(plan));
      $('save-floor').disabled = true;
      status(message + ' Saved in this browser.');
    } catch {
      status(message + ' Browser storage is unavailable. Export JSON to keep this plan.', true);
    }
  }

  $('save-floor').addEventListener('click', () => persist('Floor saved.'));

  function apply(candidate, message, keepFields = false) {
    validate(candidate, baseline);
    if (JSON.stringify(candidate) === JSON.stringify(plan)) return false;
    const previous = plan;
    plan = candidate;
    save(previous, message);
    rebuild({keepFields});
    return true;
  }

  fields.addEventListener('change', event => {
    const input = event.target;
    try {
      const value = input.name === 'facing' ? Number(input.value) : input.valueAsNumber;
      if (input.value === '' || !Number.isFinite(value)) throw Error('Enter a valid metre coordinate.');
      const candidate = copy(plan);
      setValue(candidate, selected, input.name, value);
      apply(candidate, label(input.name) + ' updated.', true);
      input.removeAttribute('aria-invalid');
      if (selected.startsWith('rooms.')) status(label(input.name) + ' updated. Shared edges are saved together.');
    } catch (error) {
      input.setAttribute('aria-invalid','true');
      status(error.message + ' Last valid geometry kept. Edit the value or press Escape to restore it.', true);
    }
  });
  fields.addEventListener('submit', event => {
    event.preventDefault();
    if (fields.contains(document.activeElement)) document.activeElement.blur();
  });
  fields.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const name = event.target.name;
      renderInspector();
      fields.elements[name]?.focus();
      status('Value restored.');
    }
  });

  function choose(pick, recenter = false) {
    selected = pick;
    renderInspector();
    if (preset === 'detail') view = homeView(preset);
    else if (recenter) {
      const mark = selectionPoint();
      if (mark && !containsView(mark)) {
        view.x = mark[0] - view.w / 2;
        view.y = mark[1] - view.h / 2;
        preset = '';
      }
    }
    renderMap();
  }
  selection.addEventListener('change', () => choose(selection.value,true));

  $('undo').addEventListener('click', () => {
    if (history.length === 0) return;
    plan = history.pop();
    $('undo').disabled = history.length === 0;
    $('save-floor').disabled = false;
    status('Last plan edit undone.');
    rebuild();
  });
  $('preset').addEventListener('click', () => {
    apply(copy(baseline),'Revised proposal loaded. Undo restores your previous plan.');
    switchScenario(liveScenario);
  });
  $('export').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(plan,null,2) + '\n'], {type:'application/json'}));
    const link = Object.assign(document.createElement('a'), {href:url, download:'loopforge-level-plan.json'});
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
    status('Editable plan exported.');
  });
  $('import').addEventListener('click', () => $('file').click());
  $('file').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      if (file.size > 200000) throw Error('The file exceeds the studio plan size limit.');
      const imported = JSON.parse(await file.text());
      const candidate = readPlan(imported.schema==='loopforge.level.intercom-handoff/1' ? imported.floor : imported,baseline);
      if (!apply(candidate,'Plan imported.')) status('Plan imported.');
      switchScenario(liveScenario);
    } catch (error) {
      status('Import rejected. ' + error.message + '. Last valid plan kept.', true);
    } finally {
      event.target.value = '';
    }
  });

  function selections() {
    const cases = {
      handload: [{line:data.toTheatre,color:'carry'},{line:data.toLogistics,color:'carry'}],
      staff: [{line:data.staff,color:'staff'}],
      bridge: [{line:data.bridgeOut,color:'scene'}],
      intro: [],
      direct: [{line:data.toLogistics,color:'carry'}],
      theatre: [data.toTheatre,data.toCradle,data.conditioned].map(line => ({line,color:'carry'})),
      occupied: [data.toTheatre,data.toWait].map(line => ({line,color:'carry'})),
      challenge: [{line:data.challenge,color:'scene'}],
      work: [{line:data.challenge,color:'alternate'}],
    };
    const base = scenario === 'staff' ? [] : [{line:data.staff,color:'staff'}];
    if (scenario === 'direct' || scenario === 'theatre') {
      base.push({line:destination === 'quota' ? data.toQuota : data.toMuster,color:'carry'});
      base.push({line:destination === 'quota' ? data.toMuster : data.toQuota,color:'alternate'});
    } else if (scenario === 'bridge') {
      base.push({line:data.toTheatre,color:'carry'},{line:data.toLogistics,color:'carry'},
        {line:data.conditioned,color:'alternate'});
    }
    return [...base,...(cases[scenario] ?? [])];
  }

  function contain(bounds) {
    const ratio = planSvg.clientWidth / Math.max(1,planSvg.clientHeight) || 1;
    const w = Math.max(bounds.w, bounds.h * ratio);
    const h = w / ratio;
    return {x:bounds.x+(bounds.w-w)/2, y:bounds.y+(bounds.h-h)/2, w, h};
  }

  function selectionPoint() {
    const [category,id] = selected.split('.');
    if (category === 'doors') return data.aperture[id].p;
    if (category === 'controls') return data.cp[id].p;
    if (category === 'objects') return [data.obj[id].x,data.obj[id].y];
    return null;
  }

  function homeView(id) {
    const {west,north,east,south} = plan.rooms.forge;
    if (id === 'detail') {
      const [x,y] = selectionPoint() ?? data.cp.pressControl.p;
      return contain({x:x-7,y:y-6,w:14,h:12});
    }
    if (id === 'campus') {
      const all = Object.values(plan.rooms);
      const x = Math.min(...all.map(r=>r.west)) - 5;
      const y = Math.min(...all.map(r=>r.north)) - 4;
      return contain({x,y,w:Math.max(...all.map(r=>r.east))-x+8,h:Math.max(...all.map(r=>r.south))-y+5});
    }
    if (id === 'east') {
      const {press,rack,cradle,logisticsReceive,waiting} = data.obj;
      const [southX,southY] = data.aperture.southDoor.p;
      const x = Math.min(press.x-7,rack.x-4,east-3);
      const y = Math.min(press.y,rack.y,data.aperture.theatreDoor.at)-7;
      const bottom = Math.max(southY,logisticsReceive.y,waiting.y)+6;
      return contain({x,y,w:Math.max(east,cradle.x,southX,logisticsReceive.x,waiting.x)-x+5,h:bottom-y});
    }
    if (east-west <= 30) {
      const all = Object.values(plan.rooms);
      const x = Math.min(...all.map(r=>r.west), data.obj.truck.x-data.obj.truck.w/2) - 1.5;
      const y = Math.min(...all.map(r=>r.north)) - 1.1;
      return contain({x,y,w:Math.max(...all.map(r=>r.east))-x+1.5,h:Math.max(...all.map(r=>r.south))-y+1.4});
    }
    const x = Math.min(west-4,data.obj.truck.x-data.obj.truck.w/2-3,data.aperture.staffEntrance.p[0]-4);
    const y = Math.min(north-7,data.aperture.lobbyDispatch.p[1]-7,data.aperture.dispatchSecurity.p[1]-7);
    const right = Math.max(east+8,data.aperture.southDoor.p[0]+4,data.obj.logisticsReceive.x+5,data.obj.cradle.x+5);
    return contain({x,y,w:right-x,h:south-y+6});
  }

  function setView(id) {
    preset = id;
    view = homeView(id);
    renderMap();
  }

  function containsView(p) {
    return p[0] >= view.x + view.w*.05 && p[0] <= view.x + view.w*.95 &&
      p[1] >= view.y + view.h*.05 && p[1] <= view.y + view.h*.95;
  }

  function renderMap() {
    if (!view || !$('editor').offsetWidth) return;
    planSvg.setAttribute('viewBox',[view.x,view.y,view.w,view.h].join(' '));
    planSvg.innerHTML = svgGround(plan,data,view,{selected,route:selections(),campus:preset==='campus',truckTrial:scenario===liveScenario,
      pixelsPerMetre:planSvg.clientWidth/view.w,showRoutes:$('routes').checked,activeActor: scenario === 'handload' ? show.actor : ''}) +
      '<g id="map-actors" pointer-events="none"></g>';
    mapMarks = $('map-actors');
    updateMapActors();
    document.querySelectorAll('[data-view]').forEach(button =>
      button.setAttribute('aria-pressed',String(button.dataset.view === preset)));
    const pixelsPerMetre = planSvg.clientWidth / view.w;
    $('view-note').textContent = view.w > 75 ?
      'Schematic overview · machine symbols may be enlarged. Walls, routes and scale bar are measured.' :
      'Working view · footprints, approaches and routes are drawn to scale.';
    const measure = [1,2,5,10,20,50].findLast(m=>m*pixelsPerMetre<102) ?? 1;
    $('scale-rule').style.width = Math.max(1,measure*pixelsPerMetre) + 'px';
    $('scale-text').textContent = measure + ' m';
  }

  function updateMapActors() {
    if (scenario===liveScenario) {
      const geometry = truck.geometry;
      if (mapMarks && geometry && !gesture && $('routes').checked) {
        const keys = ['ready to rollers','dirty pickup to Wash','Wash to clean re-entry'];
        mapMarks.innerHTML = keys.map((key,i) =>
          '<polyline class="route '+['hand-carry','walk','carry'][i]+'" points="'+
          geometry.routes[key].points.map(p => p.join(',')).join(' ')+'"/>').join('');
      }
      return;
    }
    if (mapMarks) mapMarks.innerHTML = mapOverlay(data,scenario,show,time,$('routes').checked);
  }

  for (const button of document.querySelectorAll('[data-view]')) {
    button.addEventListener('click', () => setView(button.dataset.view));
  }
  $('routes').addEventListener('change',renderMap);

  function worldPoint(x,y) {
    const screen = planSvg.getScreenCTM();
    return new DOMPoint(x,y).matrixTransform(screen.inverse());
  }

  function zoom(multiplier, p) {
    const current = view;
    const next = current.w * multiplier;
    if (next < 5 || next > 460) return;
    const centre = p ?? {x:current.x+current.w/2,y:current.y+current.h/2};
    view = {x:centre.x+(current.x-centre.x)*multiplier,y:centre.y+(current.y-centre.y)*multiplier,
      w:next,h:current.h*multiplier};
    preset = '';
    renderMap();
  }
  for (const button of document.querySelectorAll('[data-zoom]')) {
    button.addEventListener('click', () => zoom(Number(button.dataset.zoom)));
  }
  planSvg.addEventListener('wheel', event => {
    if (!event.ctrlKey && !event.metaKey && !$('pan').matches('[aria-pressed=true]')) return;
    event.preventDefault();
    zoom(event.deltaY > 0 ? 1.12 : .89, worldPoint(event.clientX,event.clientY));
  },{passive:false});
  $('pan').addEventListener('click', () => {
    const active = $('pan').getAttribute('aria-pressed') !== 'true';
    $('pan').setAttribute('aria-pressed', String(active));
    planSvg.classList.toggle('pan',active);
  });

  function translate(candidate, pick, dx, dy) {
    const [category,id,edge] = pick.split('.');
    if (category === 'objects' || category === 'controls') {
      candidate[category][id].x += dx;
      candidate[category][id].y += dy;
    } else if (category === 'doors') {
      candidate.doors[id].at += data.aperture[id].across ? dx : dy;
    } else if (dimensions.includes(edge)) {
      const delta = ['east','west'].includes(edge) ? dx : dy;
      setRoomEdge(candidate,id,edge,candidate.rooms[id][edge] + delta);
    }
  }

  planSvg.addEventListener('pointerdown', event => {
    if (gesture || (event.button !== 0 && event.button !== 1)) return;
    const raw = event.target.closest('[data-pick]')?.dataset.pick;
    const pick = raw?.endsWith('.boom') ? 'doors.inspection' : raw;
    const draggingPan = event.button === 1 || $('pan').matches('[aria-pressed=true]') || (!pick && event.pointerType === 'mouse');
    if (!pick && !draggingPan) return;
    event.preventDefault();
    pause();
    planSvg.focus({preventScroll:true});
    gesture = {pick, draggingPan, x:event.clientX,y:event.clientY,
      original:copy(plan), originalView:{...view}, pointerId:event.pointerId};
    planSvg.setPointerCapture(event.pointerId);
    if (pick && !draggingPan) choose(pick);
    planSvg.classList.add('held');
  });
  planSvg.addEventListener('pointermove', event => {
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const g = gesture;
    if (!g.moved && distance([event.clientX,event.clientY],[g.x,g.y]) < 4) return;
    g.moved = true;
    const dx = (event.clientX-g.x) * g.originalView.w / planSvg.clientWidth;
    const dy = (event.clientY-g.y) * g.originalView.h / planSvg.clientHeight;
    if (g.draggingPan) {
      view.x = g.originalView.x - dx;
      view.y = g.originalView.y - dy;
      preset = '';
      renderMap();
    } else {
      const candidate = copy(g.original);
      translate(candidate,g.pick,f(dx,2),f(dy,2));
      try {
        plan = validate(candidate,baseline);
        data = derive(plan,{truckRun:scenario===liveScenario});
        show = rehearsal(data,scenario === liveScenario ? 'handload' : scenario,destination);
        time = Math.min(time,show.duration);
        renderInspector();
        renderMap();
        g.invalid = false;
      } catch {
        g.invalid = true;
      }
    }
  });
  function endGesture(event, cancelled) {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    const g = gesture;
    gesture = null;
    planSvg.classList.remove('held');
    if (!g.moved || g.draggingPan) return;
    if (cancelled || g.invalid) {
      plan = g.original;
      status('Move cancelled. Last valid geometry kept.',true);
    } else if (JSON.stringify(plan) !== JSON.stringify(g.original)) {
      save(g.original,'Position updated.');
    }
    rebuild();
  }
  planSvg.addEventListener('pointerup', event => endGesture(event,false));
  planSvg.addEventListener('pointercancel', event => endGesture(event,true));
  planSvg.addEventListener('keydown', event => {
    if (event.key === '+' || event.key === '=') { event.preventDefault(); zoom(.77); }
    if (event.key === '-') { event.preventDefault(); zoom(1.3); }
    const direction = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if (!direction) return;
    event.preventDefault();
    const [dx,dy] = direction;
    if (event.shiftKey) {
      preset = '';
      view.x += dx * view.w / 12;
      view.y += dy * view.h / 12;
      renderMap();
    } else {
      try {
        const candidate = copy(plan);
        const keys = selected.split('.');
        const pick = keys[0] === 'rooms' && !keys[2] ? selected + (dx ? '.west' : '.north') : selected;
        translate(candidate,pick,dx*.25,dy*.25);
        apply(candidate,'Nudged by 0.25 m.');
      } catch (error) { status(error.message,true); }
    }
  });

  function renderMeasurements(warnings, truckIssue) {
    const bridge = data.obj.bridge;
    const metrics = [
      ['North landing',bridge.northLanding],['South landing',bridge.southLanding],
      ['North stair run',bridge.northRun],['South stair run',bridge.southRun],
      ['South aisle after landing',data.southClearance],
      ['Width between rails',bridge.w],['Deck underside',bridge.underside],
      ['Belt surface',plan.vertical.beltTop],['Loaded carrier',plan.vertical.loadedCarrier],
      ['Resulting headroom', data.headroom, data.headroom + 1e-8 < plan.vertical.minimumGap ? 'bad' : 'headroom'],
    ];
    $('measures').innerHTML = metrics.map(([key,value,cls]) =>
      `<dt>${key}</dt><dd class="${cls ?? ''}">${value.toFixed(2)} m</dd>`).join('');
    const section = sectionArt(data,plan);
    $('section').setAttribute('viewBox',section.view.join(' '));
    $('section').innerHTML = section.html;
    $('work-faces').innerHTML = Object.entries(data.cp).map(([id,c]) =>
      `<button type="button" data-control="${id}">${controls[id][0]} <span>${c.depth.toFixed(2)} m</span></button>`).join('');
    const run = rehearsal(data,'bridge');
    const route = (path, speed) => `${length(path).toFixed(2)} m · ${(length(path)/speed).toFixed(2)} s`;
    const {infeed,belt} = data;
    const {coupling,bend} = belt;
    const station = p => p.map(n => n.toFixed(2)).join(', ') + ' m';
    const review = [
      ['Intake face to roller lip',`${infeed.faceGap.toFixed(2)} m`],
      ['Pickup stand (X, Y)',station(infeed.pickup)],
      ['Loading stand (X, Y)',station(infeed.load)],
      ['Dirty pickup (X, Y)',station([infeed.dirty,belt.start[1]])],
      ['Clean return (X, Y)',station([infeed.clean,belt.start[1]])],
      ['Rack face to inside east wall',`${data.eastClearance.toFixed(2)} m`],
      ['Powered belt width',`${belt.width.toFixed(2)} m`],
      ['Turn radius · inside / centre / outside',
        [bend.radius-belt.width/2,bend.radius,bend.radius+belt.width/2].map(n=>n.toFixed(2)).join(' / ') + ' m'],
      ['Straight lead into Press',`${belt.pressLead.toFixed(2)} m`],
      ['Drive shaft gap · before turn',`${coupling.gap.toFixed(2)} m · ${coupling.beforeTurn.toFixed(2)} m`],
      ['Bridge headroom · required',`${data.headroom.toFixed(2)} m · ${plan.vertical.minimumGap.toFixed(2)} m`],
      ['Bridge east rail to drive housing',`${(data.obj.drive.x - data.obj.drive.w/2 - bridge.x - bridge.w/2).toFixed(3)} m`],
      ['First roller edge to Output', belt.fits ? `${belt.total.toFixed(2)} m · ${(belt.total/BELT).toFixed(2)} s` : 'Route interrupted'],
      ['Press → bridge → Belt → Press',`${run.metres.toFixed(2)} m · ${run.duration.toFixed(2)} s with stop`],
      ['Carry to Logistics',route(data.toLogistics,CARRY)],
      ['Carry to Theatre',route(data.toTheatre,CARRY)],
      ['Cradle to Logistics',route(data.conditioned,CARRY)],
    ];
    if (scenario===liveScenario && !warnings.length && !truckIssue) {
      for (const [name,path] of Object.entries(truck.geometry.routes)) {
        const metric = motion(path,1,true,data.obj.bridge);
        review.push([name,`${metric.metres.toFixed(2)} m · ${metric.seconds.toFixed(2)} s loaded`]);
      }
      const {intake,prepA,prepB,wash} = data.obj;
      const footprint = o => o.w.toFixed(2)+' × '+o.h.toFixed(2)+' m';
      const gap = o => (o.x-o.w/2-intake.x-intake.w/2).toFixed(2)+' m';
      review.push(['Shelf bank and nearest west opening',footprint(intake)+' · '+data.aperture.unload.width.toFixed(2)+' m gate'],
        ['Prep benches and edge gaps east of shelving',footprint(prepA)+' / '+footprint(prepB)+' · '+gap(prepA)+' / '+gap(prepB)],
        ['Wash and north apron',footprint(wash)+' · '+(wash.y-wash.h/2-data.belt.start[1]-data.belt.width/2).toFixed(2)+' m to belt rail']);
      review.push(['Time per face',`${tuning.prep} s prep · ${tuning.wash} s wash`]);
    }
    $('tradeoffs').innerHTML = review.map(([name,value]) => `<dt>${name}</dt><dd>${value}</dd>`).join('');
    blocked = warnings.length > 0;
    if (blocked) time = 0;
    play.disabled = blocked;
    $('replay').disabled = blocked;
    seek.disabled = blocked;
    $('validation').classList.toggle('bad',blocked || Boolean(truckIssue));
    $('conflict-summary').textContent = warnings.length ? warnings.length + ' layout conflict' + (warnings.length === 1 ? '' : 's') :
      truckIssue ? 'Truck route conflict' : 'Study checks clear';
    $('conflicts').innerHTML = [...warnings,...(truckIssue ? [truckIssue] : [])].map(message=>'<li>'+safe(message)+'</li>').join('');
  }
  $('section-edit').addEventListener('click', () => {
    choose('vertical');
    selection.focus();
  });
  $('work-faces').addEventListener('click', event => {
    const id = event.target.closest('[data-control]')?.dataset.control;
    if (id) {
      choose('controls.'+id);
      setView('detail');
      selection.focus();
    }
  });

  function moments() {
    const points = scenario === 'handload' ? [] : [{name:'Start',t:0}];
    for (const s of show.steps) {
      if (s.manual) points.push({name:s.marker,t:s.manual === 'advance' ?
        s.start + length(data.infeed.advance.slice(0,-1))/BELT : s.manual === 'place' ?
          s.start + (s.end-s.start)*.73 : s.manual === 'carry' ? (s.start+s.end)/2 : s.start});
      else if (s.sample) points.push({name: s.label.includes('upper') ? 'Theatre arrival' :
        s.label.includes('lower') || s.label.includes('south') ? 'Logistics arrival' : 'Allocation arrival',
      t:Math.max(s.start,s.end-1.2)});
      else if (s.handoff) points.push({name:s.label.includes('conditioning') ? 'Cradle seated' :
        s.label.includes('Theatre') ? 'Theatre handoff' : 'Logistics handoff', t:s.start + .94});
      else if (s.bridge) points.push({name:points.some(x=>x.name==='Bridge crossing')?'Return crossing':'Bridge crossing',
        t:crossingTime(data.belt,s)});
      else if (s.matched && s.start > 0) points.push({name:s.start===3?'Decision':'After decision',t:Math.min(s.start+.9,s.end)});
      else if (s.start > 0 && !(s.pickup || s.transfer)) points.push({name:s.label.includes('waiting') ? 'Waiting bay' :
        s.label.includes('conditioning') ? 'Cradle approach' : s.label.includes('kit') ? (s.hold ? 'Meet kit' : 'Approach kit') :
          s.label.includes('working face') ? 'Leave station' :
            s.label.includes('Wait') ? 'Hold' : s.label.includes('Press') ? 'Resume' : 'Return to bridge',t:s.start});
    }
    if (scenario === 'staff') {
      const names = ['Yard entrance','Lobby to Dispatch','Dispatch to Security','Inspection boom','Forge gate'];
      const pointsOnRoute = [1,3,6,8,10];
      for (const [index,point] of pointsOnRoute.entries()) {
        const t = data.staff.slice(1,point+1).reduce((acc,p,i)=>acc+distance(p,data.staff[i]),0)/show.steps[0].speed;
        points.push({name:names[index],t});
      }
    }
    if (scenario === 'bridge' && data.belt.fits) {
      for (const [i,t] of turnTimes(data.belt).entries()) {
        if (t > 0 && t < show.duration) points.push({name:['Turn entry','Mid-turn','Turn exit'][i],t});
      }
      points.sort((a,b) => a.t-b.t);
    }
    points.push({name:'End',t:show.duration});
    $('markers').innerHTML = points.map(({name,t}) =>
      `<button type="button" data-time="${t}" aria-label="${name} at ${f(t,1)} seconds" ${blocked ? 'disabled' : ''}>${name}</button>`).join('');
  }

  function renderRehearsalControls() {
    $('scenario').value = scenario;
    $('destination-wrap').hidden = !['direct','theatre'].includes(scenario);
    $('destination').value = destination;
    comparison = ['challenge','work'].includes(scenario);
    $('compare').hidden = !comparison;
    $('take-a').setAttribute('aria-pressed',String(scenario === 'challenge'));
    $('take-b').setAttribute('aria-pressed',String(scenario === 'work'));
    $('goodwill').textContent = scenario === 'challenge' ? 'Take A · goodwill toward STILETTO is high.' : 'Take B · goodwill toward STILETTO is low.';
    seek.max = show.duration;
    moments();
  }

  function renderCamera() {
    const width = cameraSvg.clientWidth;
    const height = cameraSvg.clientHeight;
    if (width <= 65 || !height) return;
    const frame = frameAt(show,time,data);
    const {rack,supervisor} = data.obj;
    let span = frame.step.matched ?
      [Math.abs(rack.x-supervisor.x)+rack.w/2,Math.abs(rack.y-supervisor.y)+rack.h/2] : [4,3];
    if (frame.turnSubject) span = span.map((n,i) => n + frame.turnBlend *
      Math.max(0,2*Math.abs(frame.turnSubject[i]-frame.focus[i])-n));
    const [spanX,spanY] = span;
    const scale = playScale(width,height,spanX,spanY);
    cameraSvg.style.setProperty('--actor-label-size', Math.max(.32,10/scale)+'px');
    cameraSvg.style.setProperty('--cargo-label-size', Math.max(.41,10/(scale*.64))+'px');
    const w = width / scale;
    const h = height / scale;
    const view = {x:frame.focus[0]-w/2,y:frame.focus[1]-h*.56,w,h};
    const coordinate = [view.x,view.y,w,h].join(' ');
    cameraSvg.setAttribute('viewBox',coordinate);
    const half = Math.max(w,h);
    if (!cameraGround || !cameraScene || !cameraGround.dataset.extent ||
        distance(JSON.parse(cameraGround.dataset.extent),frame.focus) > half/2) {
      const buffered = {x:view.x-half,y:view.y-half,w:w+half*2,h:h+half*2};
      cameraSvg.innerHTML = '<g id="camera-ground" data-extent=\''+JSON.stringify(frame.focus)+'\'>'+
        svgGround(plan,data,buffered,{play:true})+'</g><g id="camera-scene"></g>';
      cameraGround = $('camera-ground');
      cameraScene = $('camera-scene');
    }
    cameraScene.innerHTML = rehearsalArt(data,show,time);
    $('camera-width').textContent = scale.toFixed(0) + ' px/m';
  }

  function paint(force = false) {
    if (!force && displayedTime === time) return;
    displayedTime = time;
    if (scenario === liveScenario) { truck.refresh(); return; }
    const frame = frameAt(show,time,data);
    const offset = ['staff','intro'].includes(scenario) ? 0 : (-time*BELT) % .242;
    for (const svg of [cameraSvg,planSvg]) svg.style.setProperty('--tread-motion',offset);
    renderCamera();
    updateMapActors();
    seek.value = time;
    seek.setAttribute('aria-valuetext',f(time,1) + ' seconds');
    $('clock').value = time.toFixed(1) + ' / ' + show.duration.toFixed(1) + ' s';
    const lengthInfo = show.metres ? ' · ' + show.metres.toFixed(1) + ' m route' : '';
    const rack = comparison ? ' · rack 2/3 in both takes' : '';
    const caption = blocked ? 'Resolve the layout conflicts to rehearse this plan.' : frame.step.label + rack + lengthInfo;
    if ($('beat').textContent !== caption) $('beat').textContent = caption;
  }

  function pause() {
    truck.pause();
    ticking = false;
    cancelAnimationFrame(requestedFrame);
    play.textContent = 'Play';
  }

  function tick(now) {
    if (!ticking) return;
    time = Math.min(show.duration,time+(now-lastClock)/1000);
    lastClock = now;
    if (!reducedMotion.matches || Math.floor(time * 5) !== Math.floor(displayedTime * 5) || time >= show.duration) paint();
    if (time >= show.duration) pause();
    else requestedFrame = requestAnimationFrame(tick);
  }

  function start() {
    if (blocked) return;
    if (time >= show.duration) time = 0;
    ticking = true;
    lastClock = performance.now();
    play.textContent = 'Pause';
    paint(true);
    requestedFrame = requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => ticking ? pause() : start());
  $('replay').addEventListener('click', () => { pause(); time = 0; start(); });
  seek.addEventListener('input', () => { pause(); time = Number(seek.value); paint(true); });
  $('markers').addEventListener('click', event => {
    const marker = event.target.closest('[data-time]');
    if (marker) { pause(); time = Number(marker.dataset.time); paint(true); }
  });

  function switchScenario(id, matched = false) {
    pause();
    scenario = id;
    if (!matched) {
      time = 0;
      if (id === 'direct') destination = 'quota';
      if (id === 'theatre') destination = 'muster';
    }
    rebuild();
    if (id === 'staff') setView('campus');
    if (id === 'bridge' || id === 'handload') setView('fit');
    if (['intro','challenge','work','direct','theatre','occupied'].includes(id)) setView('east');
  }
  $('scenario').addEventListener('change', () => switchScenario($('scenario').value));
  $('take-a').addEventListener('click', () => switchScenario('challenge',true));
  $('take-b').addEventListener('click', () => switchScenario('work',true));
  $('destination').addEventListener('change', () => { destination = $('destination').value; rebuild(); });

  function setEditor() {
    const study = mode==='conveyor';
    $('editor').hidden = !study || !editing;
    $('rehearsals').hidden = !study;
    $('intercoms').hidden = mode!=='intercoms';
    $('day-one').hidden = mode!=='day-one';
    $('shift-panel').hidden = mode!=='day-one-shift';
    const live = scenario === liveScenario;
    studio.classList.toggle('live',study && live);
    studio.classList.toggle('shift-mode',mode==='day-one-shift');
    $('measurements').hidden = live;
    $('checkpoint').hidden = !study || live;
    $('editor-toggle').textContent = editing ? 'Close editor' : 'Edit floor';
    $('editor-toggle').setAttribute('aria-expanded',String(editing));
    if (study && editing && data) {
      view = homeView(preset || 'fit');
      renderMap();
    }
  }
  $('editor-toggle').addEventListener('click',() => {
    editing = !editing;
    setEditor();
    if (editing) selection.focus();
  });
  $('truck-floor-inspect').addEventListener('click',() => {
    editing = true;
    setEditor();
    $('validation').focus();
  });
  $('editor').addEventListener('keydown',event => {
    if (event.key !== 'Escape' || fields.contains(event.target)) return;
    editing = false;
    setEditor();
    $('editor-toggle').focus();
  });

  function rebuild({keepFields = false} = {}) {
    pause();
    data = derive(plan,{truckRun:scenario===liveScenario});
    show = rehearsal(data,scenario === liveScenario ? 'handload' : scenario,destination);
    time = Math.min(time,show.duration);
    if (!view || preset) view = homeView(preset || 'fit');
    if (selectionScenario!==scenario) {
      selection.innerHTML = elementOptions().join('');
      selectionScenario = scenario;
      if (scenario===liveScenario && selected==='controls.intakeControl') selected = 'objects.intake';
    }
    if (!keepFields) renderInspector();
    if (keepFields) {
      const [category,id] = selected.split('.');
      const o = data.obj[id];
      const p = category === 'doors' ? data.aperture[id].p : category === 'controls' ?
        data.cp[id].p : o ? [o.x,o.y] : null;
      if (p) {
        const attached = category === 'controls' ? ' · moves with station' : id === 'truck' ? ' · tied to shutter' : '';
        $('coordinates').textContent = 'World ' + pair(p,world).map(x=>x.toFixed(2)).join(', ') + ' m' + attached;
      }
    }
    const [w,h] = size(plan.rooms.forge);
    $('envelope').textContent = f(w) + ' × ' + f(h) + ' m · North up';
    const live = scenario === liveScenario;
    const warnings = conflicts(plan,data,{handload:scenario==='handload'});
    const truckIssue = truck.show(live ? plan : null,data,warnings,baseline);
    const issue = warnings[0] || truckIssue || restoreIssue;
    $('truck-floor-notice').hidden = !live || !issue;
    $('truck-floor-status').textContent = live && issue ?
      'Rehearsal uses the reviewed floor. Issue on your floor: ' + issue.replace(/\.$/,'') + '.' : '';
    const draftMeasurements = $('draft-measurements');
    draftMeasurements.hidden = !live;
    const measurements = $('tradeoffs');
    if (live && measurements.parentElement !== draftMeasurements) draftMeasurements.append(measurements);
    if (!live && measurements.parentElement === draftMeasurements) $('review-title').after(measurements);
    renderMeasurements(warnings,truckIssue);
    setEditor();
    renderRehearsalControls();
    renderMap();
    cameraGround = null;
    if (mode==='conveyor') paint(true);
    intercoms?.refresh();
  }

  async function switchMode(next, updateUrl) {
    pause();
    mode = next;
    shift?.show(false);
    intercoms?.pause();
    setEditor();
    const modes = [...document.querySelectorAll('[data-mode]')];
    for (const button of modes) button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
    if (updateUrl) {
      const url = new URL(location.href);
      if (mode==='conveyor') url.searchParams.delete('mode');
      else url.searchParams.set('mode',mode);
      if (mode!=='day-one-shift') url.searchParams.delete('checkpoint');
      historyReplace(url);
    }
    if (mode==='conveyor') {
      intercoms?.show(mode);
      paint(true);
      return;
    }
    if (!intercomLoad) {
      const get = async name => {
        const result = await fetch(new URL(name,import.meta.url));
        if (!result.ok) throw Error('Could not load the approved intercom plates.');
        return result.json();
      };
      intercomLoad = Promise.all([import('./intercom-view.mjs'),get('./intercoms.json'),
        get('./approved-factory.json'),get('./day-one-geometry.json')]);
    }
    try {
      const [{intercomController},source,factory,geometry] = await intercomLoad;
      if (mode!==next) return;
      if (mode==='day-one-shift') {
        intercoms?.show(mode);
        shiftLoad ??= import('./day-one-shift-view.mjs');
        const {shiftController} = await shiftLoad;
        if (mode!==next) return;
        shift ??= shiftController({source,factory,baseline,geometry});
        shift.show(true);
        return;
      }
      intercoms ??= intercomController({source,factory,baseline,getPlan:()=>plan,apply,
        saved:()=>({save:!$('save-floor').disabled,undo:!$('undo').disabled}),
        undo:()=>$('undo').click(),save:()=>persist('Floor saved.')});
      intercoms.show(mode);
    } catch (error) {
      intercomLoad = null;
      shiftLoad = null;
      $('shift-error').textContent = error.message;
      for (const id of ['intercom-status','day-description']) $(id).textContent = error.message;
    }
  }

  function historyReplace(url) { window.history.replaceState(null,'',url); }
  for (const button of document.querySelectorAll('[data-mode]')) {
    button.addEventListener('click',() => {
      if (mode!==button.dataset.mode) switchMode(button.dataset.mode,true);
    });
  }

  let lastSize = '';
  new ResizeObserver(() => {
    const current = [planSvg.clientWidth,planSvg.clientHeight,cameraSvg.clientWidth,cameraSvg.clientHeight].join(',');
    if (current === lastSize) return;
    lastSize = current;
    if (mode!=='conveyor') return;
    if (!planSvg.clientWidth) { paint(true); return; }
    if (preset) view = homeView(preset);
    else view = contain(view);
    renderMap();
    paint(true);
  }).observe(studio);
  window.addEventListener('message', event => {
    if (event.origin === location.origin && event.source === parent && event.data === 'level-design:pause') {
      pause();
      intercoms?.pause();
      shift?.pause();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pause();
      intercoms?.pause();
      shift?.pause();
    }
  });
  rebuild();
  const initialMode = new URLSearchParams(location.search).get('mode');
  if (['intercoms','day-one','day-one-shift'].includes(initialMode)) switchMode(initialMode,false);
}

launch().catch(error => {
  $('edit-status').textContent = error.message;
  $('edit-status').classList.add('error');
});

import {intakeStacks, workingFaces} from './run-geometry.mjs';
import {BELT_WIDTH, CARRIER_LENGTH, TRUCK_TIRE, beltPose, controls, distance, frameAt, length, lineFrame, objects, plus, rect, rooms, sample} from './model.mjs';

const fmt = n => Number(n.toFixed(3));
const coord = p => p.map(fmt).join(',');
const path = points => points.map((p, i) => (i ? 'L' : 'M') + coord(p)).join(' ');
const line = (a, b, style, extra = '') => `<path class="${style}" d="${path([a,b])}" ${extra}/>`;
const box = ({x, y, w, h}, style, extra = '') => `<rect class="${style}" x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" ${extra}/>`;
const centered = (w, h, style, extra) => box(rect([0, 0], w, h), style, extra);
const text = (p, copy, style = 'label', align = 'start') =>
  `<text class="${style}" x="${fmt(p[0])}" y="${fmt(p[1])}" text-anchor="${align}">${copy}</text>`;
const dot = (p, r, style) => `<circle class="${style}" cx="${fmt(p[0])}" cy="${fmt(p[1])}" r="${r}"/>`;
const translate = (p, markup, extra = '') => `<g transform="translate(${coord(p)})" ${extra}>${markup}</g>`;
const group = (markup, extra = '') => `<g ${extra}>${markup}</g>`;
const polyline = (points, cls) => `<path class="${cls}" d="${path(points)}"/>`;

function repeated(count, draw) {
  return Array.from({length: count}, (_, i) => draw(i)).join('');
}

function art(id, o, live = false) {
  const {w, h} = o;
  const scale = (x, y) => [x * w, y * h];
  const panel = centered(w, h, 'machine', 'rx=".16"');
  const rail = (x, a, b, cls = 'brass') => line(scale(x, a), scale(x, b), cls);
  if (id === 'truck') {
    return panel + box(rect(scale(-0.34, 0), w * 0.26, h * 0.92), 'cab') +
      line(scale(-0.43, -.34), scale(-0.43, .34), 'glass') +
      line(scale(-.12, -.38), scale(.5, -.38), 'brass') + line(scale(-.12, .38), scale(.5, .38), 'brass') +
      TRUCK_TIRE.along.map(x => [-TRUCK_TIRE.across,TRUCK_TIRE.across]
        .map(y => box(rect(scale(x,y),TRUCK_TIRE.length,TRUCK_TIRE.width),'tire')).join('')).join('') +
      (live ? '' : [-.05, .11, .27, .42].map((x,i) => cargo(scale(x, i % 2 ? -.08 : .08), 'raw')).join(''));
  }
  if (id === 'prepA' || id === 'prepB') {
    return panel + centered(w*.76,h*.73,'inset','rx=".10"') +
      line(scale(-.38,.29),scale(.38,.29),'brass') + dot(scale(-.35,-.18),.10,'bolt');
  }
  if (id === 'ready' || id === 'discard') {
    const tray = panel + centered(w*.92,h*.85,id==='ready' ? 'inset' : 'discard-bin','rx=".08"');
    return id==='ready' ? tray : tray +
      line(scale(-.43,.34),scale(.43,.34),'brass') +
      [-.34,-.17,0,.17,.34].map(x => line(scale(x-.045,-.27),scale(x+.045,-.36),'ink')).join('');
  }
  if (id === 'intake') {
    if (live) return panel + intakeStacks(o).map(({p}) =>
      box(rect(plus(p,-o.x,-o.y),w*.44,h*.43),'stack-seat','rx=".08"')).join('') +
      line(scale(-.49,0),scale(.49,0),'brass') + line(scale(0,-.48),scale(0,.48),'brass') +
      [-.45,.45].flatMap(x => [-.44,.44].map(y => dot(scale(x,y),.088,'bolt'))).join('');
    return panel + centered(w * .96, h * .62, 'inset') +
      [-.37,.37].map(y => line(scale(-.5,y),scale(.5,y),'brass')).join('') +
      [-.39,.38].map(x => [-.34,.34].map(y => dot(scale(x,y), .19, 'bolt')).join('')).join('');
  }
  if (id === 'wash') {
    return panel + centered(w * .85, h * .65, 'basin', 'rx=".3"') +
      line(scale(-.37,-.28),scale(.37,-.28),'pipe') +
      [-.26,0,.26].map(x => rail(x,-.29,-.04,'pipe') + (live ? '' : rail(x, -.035, .25,'spray'))).join('') +
      dot(scale(.42,-.25),.19,'bolt') + line(scale(.38,-.31),scale(.45,-.18),'ink');
  }
  if (id === 'drive') {
    return panel + centered(w * .68, h * .72, 'inset') +
      repeated(6, i => line(scale(-.30,-.31+i*.09),scale(.30,-.31+i*.09),'drive-rib')) +
      [-.24,.24].map(x => dot(scale(x,.21),.31,'gear') + dot(scale(x,.21),.105,'ink-fill')).join('') +
      box(rect(scale(0,-.42),w*.19,h*.16),'column','rx=".04"') +
      line(scale(0,-.5),scale(0,-.37),'brass');
  }
  if (id === 'press') {
    return panel + centered(w * .75, h * .93, 'inset') +
      [-.38,.38].map(x => box(rect(scale(x,0), w * .24,h * .98), 'column', 'rx=".17"') +
        rail(x, -.36, .37) + dot(scale(x,-.35), .095,'bolt')).join('') +
      box(rect(scale(0,-.28),w * .78,h * .22),'column','rx=".14"') +
      (live ? '' : box(rect(scale(0,-.03),w * .25,h * .37),'ram','rx=".08"')) +
      box(rect(scale(0,.13),w * .50,h * .11),'bolt','rx=".08"');
  }
  if (id === 'rack') {
    return panel + repeated(3, i => {
      const y = (i - 1) * h / 3;
      return box(rect([0,y], w * .81, h * .28),'slot','rx=".09"') +
        line([w/2,y-h*.10],[w/2,y+h*.10],'rack-face');
    });
  }
  if (id === 'cradle') {
    return panel + centered(w * .74, h * .78, 'basin', 'rx=".36"') +
      [-.34,.34].map(x => rail(x,-.31,.31) + dot(scale(x,.29),.095,'bolt')).join('');
  }
  if (id === 'waiting' || id === 'muster') {
    return centered(w, h, 'bay', 'rx=".08"') + line(scale(-.16,0),scale(.16,0),'brass') + rail(0,-.21,.21);
  }
  return panel + centered(w * .65, h * .68, 'rest', 'rx=".12"') +
    [-.33,.33].map(x => dot(scale(x, 0), .075, 'bolt')).join('');
}

function bridge(o) {
  const deck = centered(o.w,o.h,'bridge-deck');
  const stairs = (run, sign) => repeated(Math.max(3, Math.ceil(run / .3)), (i) => {
    const spacing = run / Math.max(3, Math.ceil(run / .3));
    const y = sign * (o.h / 2 + (i + .5) * spacing);
    return line([-o.w / 2, y], [o.w / 2,y],'tread');
  }) + line([-o.w / 2, sign * o.h / 2], [-o.w / 2, sign * (o.h / 2 + run)], 'brass') +
       line([o.w / 2, sign * o.h / 2], [o.w / 2, sign * (o.h / 2 + run)], 'brass');
  return deck + stairs(o.northRun, -1) + stairs(o.southRun, 1) +
    box(rect([0,-o.h / 2 - o.northRun - o.northLanding / 2],o.w,o.northLanding),'landing') +
    box(rect([0,o.h / 2 + o.southRun + o.southLanding / 2],o.w,o.southLanding),'landing');
}

const silhouettes = {
  max: {body: .52, head: .37, top: 1.42, jaw: true},
  lou: {body: .35, head: .28, top: 1.31, neck: true},
  bob: {body: .34, head: .29, top: 1.09, eyes: true},
  kit: {body: .39, head: .27, top: 1.15, cap: true},
  sam: {body: .54, head: .32, top: 1.23, cap: true},
  mae: {body: .35, head: .27, top: 1.25, crest: true},
  jo: {body: .36, head: .27, top: 1.14, eyes: true},
  ben: {body: .49, head: .31, top: 1.24, cap: true},
  ed: {body: .39, head: .29, top: 1.15, crest: true},
  gus: {body: .45, head: .31, top: 1.29, jaw: true, crest: true},
  LIMEN: {body: .43, head: .33, top: 1.43, jaw: true, cap: true},
  STILETTO: {body: .52, head: .28, top: 1.62, supervisor: true},
};

function cargo(p, state, id = '', scale = 1) {
  const tray = state === 'raw' ?
    '<path class="cradle-shell" d="M-.59,-.28 H.59 L.59,.37 H-.59Z M-.59,.08 H-.69 M.59,.08 H.69"/>' :
    '<path class="cradle-shell" d="M-.68,-.22 H.68 L.50,.46 H-.50Z"/>';
  return translate(p, group(
    tray +
    `<path class="cortex ${state}" d="${state === 'pressed'
      ? 'M-.34,.17 L-.42,-.05 L-.21,-.29 H.22 L.43,-.06 L.34,.17Z'
      : 'M-.45,.17 Q-.6,-.08 -.38,-.21 Q-.33,-.48 -.11,-.35 Q.08,-.51 .21,-.34 Q.53,-.32 .51,-.05 L.42,.17Z'}"/>` +
    '<path class="fold" d="M-.24,.06 l.1,-.17 .13,.1 .11,-.18 .16,.14"/>' +
    (id ? text([0, -.49],id,'cargo-id','middle') : ''), `transform="scale(${scale})"`));
}

function robot(id, p, {heading = [0, 1], t = 0, move = false, elevation = 0, carry = false, poseCarry = carry,
  label = true, toolContact = null, freeHand = null, pedalContact = null, trayGrip = null, manual = false, lean = 0,
  exactTool = false, displayName = id, bend = 0, back = 0, grin = false, labelAt} = {}) {
  const profile = silhouettes[id];
  const {body, head} = profile;
  const top = profile.top - bend*.27;
  const bias = heading[0] * .11 + lean;
  const bob = move ? Math.sin(t * 12) * .04 : 0;
  const stride = move ? Math.sin(t * 11) * .21 : 0;
  const torso = -top * .61;
  const step = pedalContact ?? [.19 - stride,-.03];
  const hand = trayGrip ?? [heading[0] * .53, torso + .38 + heading[1] * .16];
  const reach = toolContact ? Math.min(1, .35 + (1 + Math.sin(t * 5)) * .4) : 0;
  const arm = exactTool && toolContact ? toolContact : toolContact ?
    [toolContact[0] * reach, torso + .2 + toolContact[1] * reach] : [body*.95,torso+.32];
  const left = poseCarry ? [hand[0]-(manual ? .40 : .24), hand[1]] : freeHand ?? [-body*.95,torso+.34];
  return translate(p, '<ellipse class="shadow" rx=".47" ry=".18"/>' +
    translate([0, -elevation * .4],
      group(
        `<path class="limbs" d="M${lean-body*.33},${torso+.26} L-.25,-.3 L${-.19 + stride},-.03 M${lean+body*.33},${torso+.26} L.25,-.3 L${step[0]},${step[1]}"/>` +
        `<path class="robot-body" d="M${lean-body*.78},${torso-.2} H${lean+body*.78} L${lean+body*.48},${torso+.24} H${lean-body*.48}Z"/>` +
        (bend || back ? `<ellipse class="sam-shell" cx="${lean-.11}" cy="${torso-.14}" rx="${.37+bend*.17}" ry="${.31+bend*.16}"/>` : '') +
        (profile.neck ? line([bias,torso-.10],[bias,-top+.12],'limbs') : '') +
        `<path class="limbs" d="M${lean-body*.76},${torso-.09} L${left} M${lean+body*.76},${torso-.09} L${poseCarry ? hand[0]+(manual ? .40 : .24) : arm[0]},${poseCarry ? hand[1] : arm[1]}"/>` +
        (back>.8 ? '' : box(rect([bias,-top+.09],head * 1.45, profile.jaw ? .42 : .31), 'robot-head', 'rx=".08"')) +
        (profile.jaw ? box(rect([bias+.08,-top+.24],head,.15),'robot-body','rx=".04"') : '') +
        (profile.cap && back<.8 ? line([bias-.29,-top-.02],[bias+.29,-top-.02],'robot-trim') : '') +
        (profile.crest ? line([bias,-top-.06],[bias+.04,-top-.26],'robot-trim') : '') +
        (back>.8 ? '' : profile.eyes ? [-.08,.08].map(x=>dot([bias+x,-top+.10],.048,'eye')).join('') :
          line([bias-head*.42,-top+.09],[bias+head*.42,-top+.09],'visor')) +
        (grin ? `<path class="robot-grin" d="M${bias-.13},${-top+.20} q.13 .10 .26 0"/>` : '') +
        (profile.supervisor ? '<path class="visor" d="M0,-1.54v.13"/>' +
           dot([-body*.87,torso-.17],.15,'shoulder') + dot([body*.87,torso-.17],.15,'shoulder') +
           line([-.57,torso+.33],[-.8,torso+.62],'blade') + line([.57,torso+.33],[.8,torso+.62],'blade') : '')
        , `class="robot ${profile.supervisor ? 'supervisor' : ''}" transform="translate(0,${fmt(bob)})"`) +
      (carry ? cargo(hand,'pressed','C–01',.64) : '') +
      (label ? text(labelAt ?? (manual ? [.52,.15] : [0,.61]),displayName,'actor-label',manual ? 'start' : 'middle') : '')));
}

const labelPositions = {
  truck: [-3,2.65], intake: [-.25,-1.75], wash: [-2.1,2.2], drive: [2.0,2.2], press: [-1,6.1],
  rack: [2.5,-1.8], bridge: [2.1,7.1], theatreReceive: [0,-2], cradle: [1,2.35],
  logisticsReceive: [-.7,1.55], waiting: [1.25,1.05], fit: [-2.3,1.45], muster: [-2.3,-2.15],
};
const short = {
  truck: 'Truck unload', intake: 'Intake', wash: 'Brain Wash', drive: 'Belt drive', press: 'Forge Press',
  rack: 'Output rack', bridge: 'Footbridge', theatreReceive: 'Receiving stand', cradle: 'Cradle',
  waiting: 'Waiting bay', logisticsReceive: 'Receiving stand', fit: 'Fitting study',muster: 'Retained muster',
};

function directions(points, style, ppm, belt = null) {
  const metres = belt ? belt.total : length(points);
  const count = Math.max(1,Math.floor(metres / Math.max(8,82/ppm)));
  const arm = 4.5 / ppm;
  if (metres < arm * 2) return '';
  return repeated(count,i => {
    const m = metres * (i+.66)/(count+.32);
    const mark = belt ? beltPose(belt,m) : sample(points,m);
    const [dx,dy] = mark.heading;
    const [x,y] = mark.p;
    return polyline([[x-arm*dx+arm*.64*dy,y-arm*dy-arm*.64*dx],mark.p,
      [x-arm*dx-arm*.64*dy,y-arm*dy+arm*.64*dx]],'direction '+style);
  });
}

function poweredArt(belt) {
  const parts = belt.groups.flatMap(group => group.parts);
  const track = parts.map(({from,to,radius},i) => {
    const move = !i || distance(parts[i-1].to,from) > 1e-8 ? 'M'+coord(from) : '';
    return move + (radius ? `A${radius},${radius} 0 0 0 ` : 'L') + coord(to);
  }).join(' ');
  const {guard, x, beltEdge, driveFace} = belt.coupling;
  const shaft = guard ? box(guard,'shaft-guard') +
    line([x,beltEdge],[x,driveFace],'shaft') +
    line([guard.x,beltEdge-.045],[guard.x+guard.w,beltEdge-.045],'shaft-roller') : '';
  return `<g style="--belt-width:${belt.width}px">${['outline','bed','treads']
    .map(layer => `<path class="belt-${layer}" d="${track}"/>`).join('')}</g>${shaft}`;
}

export function svgGround(plan, data, view, {play = false, selected = '', route = [], campus = false,
  showRoutes = true, pixelsPerMetre = 10, activeActor = '', truckTrial = false, fixtureLayer = false,
  bare = false} = {}) {
  const {x, y, w, h} = view;
  const grid = play ? 1 : campus ? 5 : 2;
  const bounds = {x, y, w, h};
  const key = play ? 'play' : 'plan';
  const schematic = !play && w > 75;
  const smallMap = !play && pixelsPerMetre < 10;
  const viewScale = (smallMap ? 10 : 12) / (1.35 * pixelsPerMetre);
  const {west,north,east,south} = plan.rooms.forge;
  const southAisle = data.bridgeWalk.at(-2)[1] + data.obj.bridge.southLanding;
  const defs = `<defs><pattern id="${key}-grid" width="${grid}" height="${grid}" patternUnits="userSpaceOnUse">
    <path class="grid-line" d="M${grid},0H0V${grid}"/>
    </pattern><pattern id="${key}-bay" width="0.4" height="0.4" patternUnits="userSpaceOnUse">
    <path class="bay-stripe" d="M-.1,.1 L.1,-.1 M0,.4 L.4,0 M.3,.5 L.5,.3"/></pattern></defs>`;
  const gridBox = box(bounds,'grid-fill',`fill="url(#${key}-grid)"`);
  const action = (name, geometry) => group(geometry, play ? '' :
    `data-pick="${name}" class="pick ${selected === name ? 'selected' : ''}"`);
  const plotLabel = (p, copy, align = 'start') => translate(p,
    group(text([0,0],copy,'label',align),`transform="scale(${viewScale})"`));
  const roomFloors = Object.entries(plan.rooms).map(([id, r]) => {
    const baseline = id === 'forge' ? 'forge-floor' : 'room-floor';
    const boxMark = box({x:r.west,y:r.north,w:r.east-r.west,h:r.south-r.north},baseline) +
      (id === 'security' && plan.rooms.theatre.north > r.north ?
        box({x:r.east,y:r.north,w:plan.rooms.theatre.east-r.east,h:plan.rooms.theatre.north-r.north},baseline) : '');
    return boxMark;
  }).join('');
  const roomNames = Object.entries(plan.rooms).map(([id,r]) => {
    if (id === 'forge' && !campus) return '';
    const left = Math.max(x,r.west);
    const right = Math.min(x+w,r.east);
    const top = Math.max(y,r.north);
    const bottom = Math.min(y+h,r.south);
    const name = rooms[id].toUpperCase();
    const available = (right-left)*pixelsPerMetre;
    if (available < (id === 'dispatch' ? 29 : 44) || (bottom-top)*pixelsPerMetre < 18) return '';
    const labelY = top + 15/pixelsPerMetre;
    const centre = (left+right)/2;
    if (id === 'theatre' && available < 106) {
      return plotLabel([centre,labelY-7/pixelsPerMetre],'BURN-IN','middle') +
        plotLabel([centre,labelY+6/pixelsPerMetre],'THEATRE','middle');
    }
    if (id === 'dispatch' && available < 55) {
      return translate([centre,labelY],group(text([0,0],name,'label','middle'),`transform="scale(${viewScale*.80})"`));
    }
    return plotLabel([centre,labelY],name,'middle');
  }).join('');
  const wallwork = data.walls.map(({id, edge, a, b}) =>
    action('rooms.'+id+'.'+edge,
      line(a,b,edge === 'boom' ? 'gate-fence' : 'wall') + (!play ? line(a,b,'wall-hit') : ''))).join('');
  const ports = Object.values(data.aperture).map(d => {
    const [dx,dy] = d.across ? [d.width / 2,0] : [0,d.width / 2];
    const first = plus(d.p,-dx,-dy);
    const last = plus(d.p,dx,dy);
    const color = ['unload','theatreDoor','logisticsDoor','southDoor','quotaDoor'].includes(d.id) ? 'freight-door' : 'staff-door';
    return action('doors.'+d.id,line(first,last,color) + dot(first,.15,color) + dot(last,.15,color) + (!play ? line(first,last,'wall-hit') : ''));
  }).join('');
  const {deck, firstRoller, deckEnd} = data.infeed;
  const linework = poweredArt(data.belt) +
    action('infeed',box(deck,'roller-deck') + line(firstRoller,deckEnd,'belt-treads',
      `style="stroke-width:${deck.h * .78}"`) +
      line([deck.x,deck.y],[deck.x,deck.y+deck.h],'roller-edge')) +
    (!play && data.belt.fits ? directions(null,'belt',pixelsPerMetre,data.belt) : '');
  const fixtures = Object.entries(data.obj).filter(([id]) => id !== 'supervisor' && (!truckTrial || !play || id !== 'truck')).map(([id,o]) =>
    action('objects.'+id,translate([o.x,o.y],id === 'bridge' ? bridge(o) : art(id,o,truckTrial)))).join('');
  const machineKeys = ['intake','wash','drive','press','rack','theatreReceive','logisticsReceive'];
  const symbols = schematic && !campus ? machineKeys.map(id => {
    const o = data.obj[id];
    const ratio = Math.max(1,13 / (Math.max(o.w,o.h) * pixelsPerMetre));
    const offset = ['theatreReceive','logisticsReceive'].includes(id) ? 2.8 : 0;
    return action('objects.'+id,translate([o.x,o.y],centered(o.w,o.h,'metric-footprint') +
      group(art(id,o),`transform="translate(${offset},0) scale(${ratio})"`)));
  }).join('') : '';
  const panels = Object.entries(data.cp).map(([id,c]) =>
    action('controls.'+id,(!play ? box(c.approach,'approach') : '') +
      box(rect(c.p,c.w,c.h),'control','rx=".11"') + dot(c.working,.105,'contact') + dot(c.foot,.11,'footmark'))).join('');
  const visibleRoutes = showRoutes ? route.map(({line: points, color}) =>
    polyline(points,'route '+color) + directions(points,color,pixelsPerMetre)).join('') : '';
  const names = Object.entries(labelPositions).filter(([id]) => !truckTrial || id!=='intake').filter(([id]) =>
    campus ? ['intake','press','muster'].includes(id) :
      smallMap ? ['truck','intake','wash','drive','press','rack'].includes(id) : true)
    .map(([id,[dx,dy]]) => plotLabel(plus([data.obj[id].x,data.obj[id].y],dx,
      id === 'press' && !schematic ? -2.38 : dy),
      smallMap ? ({truck:'Truck',wash:'Wash',drive:'Belt',press:'Press',rack:'Rack'}[id] ?? short[id]) : short[id],
      id === 'rack' || id === 'bridge' ? 'end' : id === 'press' ? 'middle' : 'start')).join('');
  const landmarks = campus ? plotLabel([-18,8],'Yard') +
    plotLabel(plus(data.aperture.quotaDoor.p,-2,-2.5),'Quota dock →','end') :
    (w > 75 ? plotLabel([(west+east)/2,north+(south-north)*.40],'LATTICE FORGE','middle') +
      plotLabel(plus(data.aperture.forgeGate.p,-2,4),'Checked gate','end') +
      plotLabel([west+(east-west)*.38,(southAisle+south)/2+1],'South service aisle','middle') : '');
  const southDoor = data.aperture.southDoor.p;
  const southDoorLabel = campus || smallMap ? '' : plotLabel(plus(southDoor,0,-.9),'South door ↓','start');
  const aisle = south > southAisle ? box({x:west,y:southAisle,w:east-west,h:south-southAisle},'service-floor') +
    line([west,southAisle],[east,southAisle],'aisle-edge') : '';
  const handRoute = !play && !campus && showRoutes && !truckTrial ?
    polyline(data.infeed.carry,'route hand-carry') + directions(data.infeed.carry,'hand-carry',pixelsPerMetre) +
    dot(data.infeed.pickup,Math.max(.19,2.5/pixelsPerMetre),'hand-mark') +
    dot(data.infeed.load,Math.max(.19,2.5/pixelsPerMetre),'hand-mark') +
    plotLabel(plus(data.infeed.pickup,smallMap ? 1.1 : -.55,(data.infeed.load[1]-data.infeed.pickup[1])*.66),
      'Hand carry',smallMap ? 'start' : 'end') +
    plotLabel(plus(firstRoller,-.25,1.45),'First rollers','end') : '';
  const workingMarks = !play && !campus && truckTrial ? [
    [data.infeed.dirty,'Dirty pickup','dirty-mark'],
    [data.infeed.clean,'Clean return','clean-mark'],
  ].map(([x,label,cls]) => action('infeed',dot([x,data.belt.start[1]],.31,cls)) +
    plotLabel([x,data.belt.start[1]+(cls==='dirty-mark' ? 1.34 : 1.98)],label,'middle')).join('') : '';
  const faces = !play && !campus && truckTrial ? (() => {
    const {prep,washPlaces,discardFace} = workingFaces(data.obj);
    return [...intakeStacks(data.obj.intake),...prep,...washPlaces,discardFace].map(({p,foot}) =>
      line(foot,p,'working-face')+dot(foot,.12,'footmark')).join('');
  })() : '';
  const workNames = !play && !campus && truckTrial ? [
    ['intake','Stack bank',-1.31],['prepA','Prep A',-.59],['prepB','Prep B',.95],
    ['ready','Ready rack',-.84],['discard','Discard',.96],
  ].map(([id,label,offset]) => plotLabel(plus([data.obj[id].x,data.obj[id].y],0,offset),label,'middle')).join('') : '';
  const crew = !play && !campus && !truckTrial ? Object.entries(controls).filter(([,c]) => c[2] !== activeActor).map(([id,c]) =>
    action('controls.'+id, robot(c[2],data.cp[id].foot,{label:w<58}))).join('') +
    action('objects.theatreReceive',robot('jo',plus([data.obj.theatreReceive.x,data.obj.theatreReceive.y],.29,1.28),{label:w<58})) +
    action('objects.logisticsReceive',robot('ben',plus([data.obj.logisticsReceive.x,data.obj.logisticsReceive.y],.3,-1.28),{label:w<58})) : '';
  const supervisors = !play && !campus && !fixtureLayer ? action('objects.supervisor',robot('STILETTO',
    [data.obj.supervisor.x,data.obj.supervisor.y],{label:!schematic})) : '';
  return defs + (bare ? '' : box(bounds,'ground') + roomFloors + aisle) + gridBox +
    (bare ? '' : wallwork + ports) +
    linework + visibleRoutes + fixtures + symbols + panels +
    (bare ? '' : crew + supervisors + handRoute + workingMarks + faces + workNames) +
    (play || bare ? '' : roomNames + names + landmarks + southDoorLabel);

}

// Shared canonical ground: the same zones / walls / portals / galleries / room objects the overhead
// rehearsal draws, in SVG, translated into the caller's frame by `origin`. Both surfaces read one
// derived geometry so the room layout can never drift between them.
export function svgCanonicalGround(geom, origin, view, {pixelsPerMetre = 10} = {}) {
  const [ox,oy] = origin;
  const P = p => [p[0]-ox,p[1]-oy];
  const R = r => ({x:r.x-ox,y:r.y-oy,w:r.w,h:r.h});
  const viewScale = 12/(1.35*pixelsPerMetre);
  const label = (p,copy,align='start') => translate(P(p),
    group(text([0,0],copy,'label',align),`transform="scale(${viewScale})"`));
  const zoneFill = {security:'#273d3e',conveyor:'#413a31',lobby:'#36403a'};
  const floors = geom.zones.map(z => {
    const pts = z.polygon.map(P);
    const d = pts.map((p,i)=>(i?'L':'M')+coord(p)).join(' ')+'Z';
    const fill = zoneFill[z.id] || '#293633';
    return `<path class="room-floor" d="${d}" style="fill:${fill}"/>`;
  }).join('');
  const names = geom.zones.map(z => {
    const r = z.rect;
    return label([r.x+1.2,r.y+2.2],(rooms[z.id]||z.short||z.id).toUpperCase());
  }).join('');
  const galleries = geom.galleries.map(r => box(R(r),'gallery-floor')).join('');
  const reserves = (geom.reserves||[]).map(q => box(R(q.rect),'reserve-floor')).join('');
  const objects = ['L2','L3','D1','D2','D3'].flatMap(id => (geom.roomObjects[id]||[])
    .map(r => box(R(r),'room-object'))).join('');
  const walls = geom.walls.map(r => line(P([r.x,r.y]),P([r.x+r.w,r.y+r.h]),'wall')).join('');
  const portals = geom.portals.map(p => box(R(p.rect),p.initialAccess==='locked' ? 'portal-locked' : 'portal-open')).join('');
  return floors + galleries + reserves + objects + walls + portals + names;
}

function liveLine(data, show, t, view) {
  const {loads, remaining} = lineFrame(data,show,t);
  const bridge = data.obj.bridge;
  const id = view + '-deck-mask';
  const art = loads.map(({p,heading,state}) => translate(p,group(
    centered(CARRIER_LENGTH,BELT_WIDTH,'carrier-bed','rx=".09"') +
    group(cargo([0,0],state,'',.72),'transform="rotate(-90)"'),
    `class="live-carrier" transform="rotate(${fmt(Math.atan2(heading[1],heading[0])*180/Math.PI)})"`))).join('');
  return {remaining, loads: art ? `<mask id="${id}" maskUnits="userSpaceOnUse" x="-400" y="-400" width="800" height="800">
    <rect x="-400" y="-400" width="800" height="800" fill="white"/>
    ${box(rect([bridge.x,bridge.y],bridge.w,bridge.h),'deck-mask')}</mask>
    <g mask="url(#${id})">${art}</g>` : ''};
}

export function mapOverlay(data, scenario, show, time, showRoutes) {
  const frame = frameAt(show,time,data);
  const prominent = showRoutes ? dot(frame.p,.23,'position') : '';
  const {loads, remaining} = liveLine(data,show,time,'plan');
  return data.rackSlots.map((p, i) => i >= remaining || (i === 0 && show.shipment && time >= .75) ?
    '' : cargo(p,'pressed','',.66)).join('') + loads + prominent +
    (frame.tray ? cargo(frame.tray,'raw','',.68) : '');
}

export function rehearsalArt(data, show, t) {
  const f = frameAt(show,t,data);
  const at = id => [data.obj[id].x,data.obj[id].y];
  const {loads, remaining} = liveLine(data,show,t,'camera');
  const {step,elapsed} = f;
  const rack = data.rackSlots.map((p, i) =>
    i >= remaining || (i === 0 && show.shipment) ? '' : cargo(p,'pressed','',.68)).join('');
  const workers = [
    ...Object.entries(controls).filter(([,c]) => c[2] !== show.actor).map(([id,c]) => ({id:c[2], p:data.cp[id].foot})),
    {id:'STILETTO',p:at('supervisor')},
    {id:'jo', p:plus(at('theatreReceive'),.29,1.28)},
    {id:'ben',p:plus(at('logisticsReceive'),.3,-1.28)},
  ];
  const clamp = n => Math.max(0,Math.min(1,n));
  const attachment = step.pickup ? clamp((elapsed-.45)/.72) :
    step.handoff ? Math.max(1-clamp(elapsed/.62),clamp((elapsed-(step.end-step.start-.72))/.72)) :
    step.transfer ? 1-clamp(elapsed/.62) : 1;
  const palm = [f.heading[0] * .53, -silhouettes[show.actor].top*.61 + .38 + f.heading[1]*.16];
  const manualGrip = step.manual === 'carry' || (step.manual === 'lift' && elapsed > .16) ||
    (step.manual === 'place' && elapsed < (step.end - step.start) * .78);
  const carried = manualGrip || step.carry || (step.deposit && attachment > 0);
  let markedCargo = '';
  if (f.tray) {
    markedCargo = cargo(f.tray,'raw','R–01',.70);
  } else if (step.deposit) {
    const inHand = plus(f.p,...palm);
    const p = step.deposit.map((n,i) => n*(1-attachment)+inHand[i]*attachment);
    markedCargo = cargo(p,'pressed','C–01',.70);
  }
  const control = data.cp.pressControl;
  const toolContact = step.working ? control.working.map((n,i) => n-f.p[i]) : null;
  workers.push({id:show.actor,p:f.p,heading:step.working ? control.face.map(n => -n) : f.heading,
    t,move:step.metres > 0,elevation:f.elevation,carry:carried && !step.deposit && !f.tray,poseCarry:carried,toolContact,
    manual: Boolean(f.tray), trayGrip: manualGrip ? f.tray.map((n,i) => n-f.p[i]) : null,
    lean: step.manual === 'lift' ? .63 * clamp((f.p[1]-f.tray[1]-.38)/.5) : 0});
  const focus = step.focus && step.focus !== f.p && !step.matched && !step.manual ?
    dot(step.mark ?? step.focus,.65,'handoff-ring') : '';
  const near = show.shipment && step.focus && distance(f.p,step.focus) < 4.5;
  const receiver = ['theatreReceive','logisticsReceive'].find(id =>
    distance(step.focus ?? f.p,data[id]) < .01 && show.shipment);
  const openGuard = step.matched ? translate(at('press'),
    '<path class="guard" d="M-.8,1.35h1.6m-.8,0l.85,1.05"/>') : '';
  const namedMark = show.id === 'occupied' && step.label.includes('Wait') ? 'Waiting bay' :
    step.label.includes('conditioning') ? 'Conditioning cradle' : step.allocation ?
      (Math.abs(f.p[0]-data.aperture.quotaDoor.p[0]) <= 3 ? 'Quota dock' : 'Retained muster') : '';
  return focus + loads + rack + openGuard +
    (show.id === 'occupied' ? cargo(at('cradle'),'pressed','C–06',.75) : '') +
    workers.sort((a,b) => a.p[1] - b.p[1]).map(worker => robot(worker.id,worker.p,worker)).join('') +
    markedCargo +
    (near && receiver ? text(plus(at(receiver),.55,2.5),'Receiving stand','handoff-label','middle') : '') +
    (near && namedMark ? text(plus(step.mark ?? f.focus,.8,step.mark ? 1.07 : -2.35),
      namedMark,'handoff-label','middle') : '');
}

export function sectionArt(d, plan) {
  const {h, underside, slab, northRun, southRun, northLanding, southLanding} = d.obj.bridge;
  const {beltTop, loadedCarrier} = plan.vertical;
  const deckTop = underside + slab;
  const upper = Math.max(deckTop, beltTop + loadedCarrier) + 1.45;
  const half = h / 2;
  const left = -half - northRun - northLanding;
  const right = half + southRun + southLanding;
  const scale = Math.max(1, (right-left) / 13);
  const m = (p,copy,align) => translate(p,group(text([0,0],copy,'section-label',align),`transform="scale(${scale})"`));
  return {view: [left-1, -upper, right-left+2, upper+1.15], html:
    line([left,0],[right,0],'datum') +
    line([left,0],[-half-northRun,0],'landing-line') + line([half+southRun,0],[right,0],'landing-line') +
    line([-half-northRun,0],[-half,-deckTop],'section-stair') + line([half+southRun,0],[half,-deckTop],'section-stair') +
    box({x:-half,y:-deckTop,w:h,h:slab},'bridge-deck') +
    box({x:-BELT_WIDTH/2,y:-beltTop,w:BELT_WIDTH,h:.25},'belt-section') +
    box({x:-BELT_WIDTH/2,y:-beltTop-loadedCarrier,w:BELT_WIDTH,h:loadedCarrier},'section-carrier') +
    cargo([0,-beltTop-loadedCarrier*.39],'washed','',.72) +
    line([1.64,-underside],[1.64,-beltTop-loadedCarrier],d.headroom < plan.vertical.minimumGap ? 'clear-bad' : 'clear-line') +
    m([0,-deckTop-.4],'DECK UNDERSIDE '+underside.toFixed(2)+' m','middle') +
    m([left+Math.min(northLanding/2,.85),.65],'N '+northLanding.toFixed(2)+' m','middle') +
    m([right-Math.min(southLanding/2,.85),.65],'S '+southLanding.toFixed(2)+' m','middle') +
    m([2.0, -Math.max(underside,beltTop+loadedCarrier)+.19],d.headroom.toFixed(2)+' m clear','start') +
    m([0,.65],'BELT CENTRE','middle')};
}

// The live rehearsal uses the same scale and silhouettes as the plan and historical studies.
export const truckArt = object => art('truck',object,true);
export {box, cargo, dot, line, polyline, robot, text, translate, bridge as bridgeArt};

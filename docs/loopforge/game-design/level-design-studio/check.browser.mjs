import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve, join, extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import legacySeed, {previousConveyorFloor, squareStock} from './legacy-plan.mjs';
import {conflicts, derive, readPlan} from './model.mjs';
import {TruckRun,windows} from './truck-run.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.LOOPFORGE_PLAYWRIGHT ?? '/opt/loopforge-game/browser/node_modules/playwright');
const root = fileURLToPath(new URL('../../../../apps/lab/public/',import.meta.url));
const studio = '/loopforge-design/level-design-studio/index.html';
const dayOne = studio+'?mode=day-one';
const board = '/stepanoskin/loopforge/design';
const tab = board+'#level-design-studio';
const v1 = 'loopforge.level-design-studio.plan.v1';
const v2 = 'loopforge.level-design-studio.plan.v2';
const v3 = 'loopforge.level-design-studio.plan.v3';
const output = process.env.LOOPFORGE_CAPTURES;
const preview = process.env.LOOPFORGE_PREVIEW_URL ?? 'http://studio.test';
const canonical = JSON.parse(await readFile(new URL('../../../../apps/lab/lib/loopforge/spatial/approved-factory.json',import.meta.url)));
const proposal = JSON.parse(await readFile(new URL('./plan.json',import.meta.url)));
const floor = derive(proposal,{truckRun:true});
const previousConveyor = previousConveyorFloor(proposal);
// The historical preset is supplied locally and is never bundled with the studio.
const historical = process.env.LOOPFORGE_HISTORICAL_PLAN &&
  await readFile(process.env.LOOPFORGE_HISTORICAL_PLAN,'utf8');
const mime = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json',
  '.mp4':'video/mp4','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg'};
const browser = await chromium.launch({args:['--no-sandbox']});
if (output) await mkdir(output,{recursive:true});

async function open(width, path, {virtual = true, recording = false, saved, watchAudio = false} = {}) {
  const context = await browser.newContext({
    viewport:{width,height:width>800 ? 900 : 800},
    hasTouch:width<800,
    reducedMotion:width===320 ? 'reduce' : 'no-preference',
    ...(recording && {recordVideo:{dir:output,size:{width,height:900}}}),
  });
  const page = await context.newPage();
  const faults = [];
  page.on('pageerror',error => faults.push(error.message));
  if (watchAudio) await page.addInitScript(() => {
    window.reverseTones = 0;
    const create = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      window.reverseTones++;
      return create.call(this);
    };
  });
  if (saved) await page.addInitScript(({entries,origin}) => {
    if (location.origin !== origin || sessionStorage.getItem('seeded')) return;
    for (const [key,value] of Object.entries(entries)) localStorage.setItem(key,value);
    sessionStorage.setItem('seeded','true');
  },{entries:saved,origin:preview});
  // Serve the generated static site at its public routes. No Next.js server or external requests.
  if (!process.env.LOOPFORGE_PREVIEW_URL) await page.route('**/*',async route => {
    const url = new URL(route.request().url());
    if (url.hostname !== 'studio.test') { await route.abort(); return; }
    const path = url.pathname === board ? '/loopforge-design/index.html' : url.pathname;
    const filename = resolve(root,'.'+path);
    try {
      if (!filename.startsWith(root)) throw Error('Outside site');
      await route.fulfill({body:await readFile(filename),contentType:mime[extname(filename)] ?? 'application/octet-stream'});
    } catch {
      await route.fulfill({status:404,body:'Missing static asset'});
    }
  });
  if (virtual) {
    await page.clock.install({time:new Date('2026-12-05T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-12-05T00:00:01Z'));
  }
  await page.goto(preview+path);
  return {page,context,faults};
}

async function download(contextPage, selector, filename = /^forge-.*\.json$/) {
  const [file] = await Promise.all([contextPage.page.waitForEvent('download'),selector.click()]);
  assert.match(file.suggestedFilename(),filename);
  return JSON.parse(await readFile(await file.path(),'utf8'));
}

const lookup = scope => id => scope.locator('#'+id);
const seen = ($,name) => $('camera').locator('[data-worker="'+name+'"]');
const widthFits = $ => $('camera').evaluate(el =>
  el.ownerDocument.documentElement.scrollWidth<=el.ownerDocument.defaultView.innerWidth);
const clockText = $ => $('truck-clock').innerText();

async function ready($,gate=true) {
  await seen($,'sam').waitFor();
  assert(await seen($,'STILETTO').count());
  assert(await $('camera').locator('.wash-place').count()>=1);
  assert.equal(await $('camera').locator('[data-stack]').count(),4);
  assert.equal(await $('camera').locator('.approach').count(),0);
  assert.match(await clockText($),/^0\.00 s · 1×$/);
  assert.equal(await $('truck-inspector').isHidden(),true);
  assert.equal(await $('truck-call').isEnabled(),gate);
  assert(await widthFits($));
}
async function field($,object,key,value) {
  await $('object').selectOption(object);
  const input = $('fields').locator('[name="'+key+'"]');
  await input.fill(String(value));
  await input.press('Tab');
}
async function inspect($) {
  if (!await $('truck-play').isVisible()) await $('truck-review').locator('summary').click();
  if (await $('truck-inspector').isHidden()) await $('truck-inspect').click();
}
async function trace(state,$) {
  await inspect($);
  return download(state,$('truck-download'));
}
async function textTrace(state,$) {
  const [file] = await Promise.all([state.page.waitForEvent('download'),$('truck-readable').click()]);
  assert.match(file.suggestedFilename(),/^forge-.*\.txt$/);
  return readFile(await file.path(),'utf8');
}
async function resize(width, embedded) {
  const state = await open(width,embedded ? board : studio);
  const {page,context} = state;
  if (embedded) await page.locator('[data-panel="level-design-studio"]').click();
  const scope = embedded ? page.frameLocator('#level-design-frame') : page;
  const $ = lookup(scope);
  if (embedded) await scope.locator('[data-mode=conveyor]').click();
  await ready($);
  assert.match(await $('truck-gate').innerText(),/Gate clear/);
  assert(await $('truck-play').isHidden());
  assert(await $('truck-take').isHidden());
  assert.equal(await $('truck-controls').locator('button:visible').count(),1);
  assert.equal(await $('truck-controls').locator('select:visible').count(),1);
  assert.equal(await $('truck-speed').locator('option').count(),6);
  if (output) await $('rehearsals').screenshot({path:join(output,`ordinary-${embedded?'tab':'direct'}-${width}.png`)});
  await $('truck-call').press('Enter');
  await page.clock.fastForward(8000);
  assert.match(await clockText($),/^8\.00 s/);
  assert(await $('truck-call').isDisabled());
  assert.match(await $('truck-drive').innerText(),/running/);
  assert(await $('camera').locator('[data-carrier]').count()===4);
  if (embedded) {
    await page.locator('[data-panel="floor-layout"]').click();
    await page.clock.fastForward(1000);
    await page.locator('[data-panel="level-design-studio"]').click();
    assert.match(await clockText($),/^8\.00 s/);
  }
  await $('editor-toggle').click();
  assert(await $('plan').locator('[data-pick="objects.prepA"]').count());
  assert(await $('plan').locator('.dirty-mark').count());
  assert.equal(await $('plan').locator('[data-pick="controls.intakeControl"]').count(),0);
  assert.equal(await $('object').locator('option[value="controls.intakeControl"]').count(),0);
  assert.equal(await $('plan').locator('.working-face').count(),10);
  assert(await widthFits($));
  await $('editor-toggle').click();
  const prior = await trace(state,$);
  assert.equal(prior.counts.admitted,4);
  assert(prior.events.some(e=>e.event==='truck-board'));
  assert.match(await textTrace(state,$),/Brain 01/);
  await $('truck-carrier').selectOption('1');
  await $('truck-follow').click();
  assert.match(await $('camera-width').innerText(),/^FOLLOW/);
  await $('truck-follow').click();
  for (const neighbor of ['handload','staff','bridge','intro','direct','theatre','occupied','challenge','work']) {
    await $('scenario').selectOption(neighbor);
    assert.equal(await $('play').isEnabled(),true,neighbor);
    assert(await $('camera svg, #camera g').count()>0);
  }
  await $('scenario').selectOption('truck-run');
  assert.match(await clockText($),/^0\.00 s/);
  assert.equal(await $('truck-call').isEnabled(),true);
  if (embedded && width===1366) {
    await page.getByRole('link',{name:'Open the studio full screen ↗',exact:true}).click();
    await page.waitForURL(preview+dayOne);
    await page.locator('#day-camera[data-phase=ready]').waitFor();
  }
  assert.deepEqual(state.faults,[]);
  await context.close();
}

async function legs(state,$,{virtual,two}) {
  await ready($);
  const {page} = state;
  await $('truck-call').click();
  if (virtual) {
    await page.clock.fastForward(23000);
    assert.match(await $('truck-gate').innerText(),/departing/);
    assert(await $('truck-call').isDisabled());
    // The disabled control ignores repeated activation, even from a stale click.
    await $('truck-call').evaluate(button=>button.click());
    await page.clock.fastForward(1150);
  }
  if (two) {
    await $('truck-call').waitFor();
    if (!virtual) await page.waitForFunction(() => document.getElementById('truck-gate').textContent==='Gate clear',null,{timeout:40000});
    assert(await $('truck-call').isEnabled());
    await $('truck-call').click();
  }
}

async function takeRun(id,{virtual=true,recording=false,width=1366}={}) {
  const query = '?floor=reviewed'+(id==='normal'?'':'&fixture='+id);
  const state = await open(width,studio+query,{virtual,recording});
  const {page,context} = state;
  const $ = lookup(page);
  await ready($,id!=='intake');
  const normal = id==='normal';
  if (normal) await legs(state,$,{virtual,two:true});
  else {
    assert.equal(await $('truck-take').inputValue(),id);
    await $('truck-play').click();
  }
  if (virtual) await page.clock.fastForward(Math.round((windows[id]-(normal?24.15:0))*1000));
  else {
    const target = windows[id]-1;
    await page.waitForFunction(target => parseFloat(document.getElementById('truck-clock').textContent)>=target,
      target,{timeout:(windows[id]+30)*1000});
  }
  if (normal) await $('truck-review').locator('summary').click();
  await $('truck-play').click();
  const settled = await clockText($);
  if (virtual) await page.clock.fastForward(1200);
  assert.equal(await clockText($),settled);
  const raw = await trace(state,$);
  assert.equal(raw.fixture,id);
  if (normal) {
    assert.equal(raw.counts.admitted,8);
    assert.equal(raw.events.filter(e=>e.event==='gate-call').length,2);
    assert.equal(raw.counts.delivered,6);
  }
  if (virtual) {
    const expected = new TruckRun(floor,id);
    if (normal) expected.callTruck();
    while (expected.tick<Math.round(raw.time*20)) {
      expected.step();
      if (normal && !expected.s.truck && expected.s.trucks===1) expected.callTruck();
    }
    assert.deepEqual(raw,JSON.parse(JSON.stringify(expected.trace())));
  }
  if (output) await writeFile(join(output,id+'.json'),JSON.stringify(raw,null,2)+'\n');
  if (virtual && id==='rack-early') {
    await $('truck-reset').click();
    assert.match(await clockText($),/^0\.00/);
    assert.match(await $('truck-count').innerText(),/Rack 3\/3 · 0 received/);
    await $('truck-play').click();
    await page.clock.fastForward(windows[id]*1000);
    await $('truck-play').click();
    assert.deepEqual(await trace(state,$),raw);
  }
  assert.deepEqual(state.faults,[]);
  const video = recording && page.video();
  await context.close();
  if (video) await video.saveAs(join(output,id+'-1x.webm'));
  return raw;
}

async function restored(width,path,storageKey,raw,repair=false) {
  const state = await open(width,path,{saved:{[storageKey]:raw}});
  const {page,context} = state;
  const scope = path===tab?page.frameLocator('#level-design-frame'):page;
  const $ = lookup(scope);
  if (path===tab) await scope.locator('[data-mode=conveyor]').click();
  await ready($);
  assert.match(await $('truck-floor-status').innerText(),/Rehearsal uses the reviewed floor/);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),storageKey),raw);
  await $('truck-floor-inspect').press('Enter');
  assert(await $('validation').evaluate(el=>el===el.ownerDocument.activeElement));
  assert((await $('conflicts').locator('li').count())>0);
  assert(await widthFits($));
  const prior = readPlan(JSON.parse(raw),proposal);
  assert.deepEqual(await download(state,$('export'),/^loopforge-level-plan\.json$/),prior);
  await $('validation').press('Escape');
  await $('truck-call').click();
  await page.clock.fastForward(3500);
  assert.match(await clockText($),/^3\.50/);
  if (repair) {
    await $('truck-floor-inspect').click();
    await field($,'objects.drive','y',proposal.objects.drive.y);
    assert(await $('truck-floor-notice').isHidden());
    const original = await trace(state,$);
    await field($,'objects.wash','x',proposal.objects.wash.x+.22);
    const edited = await trace(state,$);
    assert.notDeepEqual(edited.routes['dirty pickup to Wash'],original.routes['dirty pickup to Wash']);
    await field($,'infeed','dirtyX',proposal.infeed.dirtyX+.20);
    const newMark = await trace(state,$);
    assert.equal(newMark.marks.dirty.p[0],proposal.infeed.dirtyX+.20);
    await field($,'vertical','loadedCarrier',4);
    assert.match(await $('truck-floor-status').innerText(),/bridge clearance/);
    await $('undo').click();
    assert(await $('truck-floor-notice').isHidden());
    const draft = await download(state,$('export'),/^loopforge-level-plan\.json$/);
    assert.equal(draft.infeed.dirtyX,proposal.infeed.dirtyX+.20);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),storageKey),raw);
    await $('save-floor').click();
    await page.reload();
    await seen($,'sam').waitFor();
    assert(await $('truck-floor-notice').isHidden());
    await $('editor-toggle').click();
    assert.deepEqual(await download(state,$('export'),/^loopforge-level-plan\.json$/),draft);
    await $('file').setInputFiles({name:'prior.json',mimeType:'application/json',buffer:Buffer.from(raw)});
    await $('edit-status').getByText(/Plan imported/).waitFor();
    assert.deepEqual(await download(state,$('export'),/^loopforge-level-plan\.json$/),prior);
    await $('scenario').selectOption('truck-run');
    assert(await $('truck-floor-notice').isVisible());
    await $('undo').click();
    assert(await $('truck-floor-notice').isHidden());
  }
  assert.deepEqual(state.faults,[]);
  await context.close();
}

async function ordinaryFast(width) {
  const state = await open(width,studio);
  const $ = lookup(state.page);
  await ready($);
  await $('truck-speed').selectOption('1.8');
  await $('truck-call').click();
  await state.page.clock.fastForward(51000);
  assert(await $('camera').locator('[data-carrier="4"][data-owner="bob"]').count());
  assert.equal(await $('truck-speed').inputValue(),'1.8');
  await $('truck-review').locator('summary').click();
  await $('truck-play').click();
  const raw = await trace(state,$);
  assert.equal(raw.fixture,'normal');
  assert.equal(raw.events.find(e=>e.id===4 && e.event==='intercept-grip').time,49.65);
  assert.equal(raw.events.find(e=>e.id===4 && e.event==='intercept').time,50.7);
  assert.deepEqual(state.faults,[]);
  await state.context.close();
}

async function markers(width) {
  const openFixture = async id => {
    const state = await open(width,studio+'?floor=reviewed&fixture='+id,{virtual:false,recording:true});
    const $ = lookup(state.page);
    await ready($,id!=='intake');
    return {state,$};
  };
  const still = async (state,$,name,time) => {
    if (time) await state.page.waitForFunction(target =>
      parseFloat(document.getElementById('truck-clock').textContent)>=target,time);
    await $('camera').screenshot({path:join(output,width+'-'+name+'.png')});
  };
  const finish = async (state,$,id) => {
    await $('truck-play').click();
    const raw = await trace(state,$);
    await writeFile(join(output,width+'-'+id+'.json'),JSON.stringify(raw,null,2)+'\n');
    const video = state.page.video();
    await state.context.close();
    await video.saveAs(join(output,width+'-'+id+'-1x.webm'));
    assert.deepEqual(state.faults,[]);
    return raw;
  };

  const intake = await openFixture('intake');
  const {state,$} = intake;
  await still(state,$,'intake-gate',0);
  assert.equal(await $('camera').locator('[data-stack][data-count="2"]').count(),3);
  await $('editor-toggle').click();
  assert.equal(await $('plan').locator('[data-pick="controls.intakeControl"]').count(),0);
  await $('plan').screenshot({path:join(output,width+'-gate-and-wash-editor.png')});
  await $('editor-toggle').click();
  await $('truck-play').click();
  await still(state,$,'intake-stock',4);
  await state.page.waitForFunction(() => document.querySelector('#camera .waste-work'),null,{timeout:40000});
  await still(state,$,'discard-working',0);
  await still(state,$,'after-idle-recall',37);
  const waste = await finish(state,$,'intake');
  assert(waste.events.some(e=>e.event==='discard-processed'));
  assert(waste.events.some(e=>e.event==='idle-recall'));

  const fast = await openFixture('fast-pickup');
  await fast.$('truck-play').click();
  await still(fast.state,fast.$,'fast-grip',5.6);
  assert(await fast.$('camera').locator('[data-carrier="1"][data-owner="bob"]').count());
  await still(fast.state,fast.$,'north-side-carry',7.2);
  await still(fast.state,fast.$,'north-wash',9.2);
  await still(fast.state,fast.$,'clean-return',32.5);
  const run = await finish(fast.state,fast.$,'fast-pickup');
  assert.equal(run.events.find(e=>e.event==='intercept-grip').speed,1.8);
  assert(run.events.some(e=>e.event==='clean-return'));
}

async function intercomChecks(width,{embed=false,real=false}={}) {
  const state = await open(width,embed ? tab : studio+'?mode=intercoms',{virtual:!real,watchAudio:true});
  const {page} = state;
  const scope = embed ? page.frameLocator('#level-design-frame') : page;
  const $ = lookup(scope);
  const mode = name => scope.locator(`[data-mode="${name}"]`).click();
  const camera = $('day-camera');
  const phase = async name => {
    if (!real) {
      for (let i=0;i<200 && await camera.getAttribute('data-phase')!==name;i++) await page.clock.fastForward(200);
      assert.equal(await camera.getAttribute('data-phase'),name);
    } else await scope.locator('#day-camera[data-phase="'+name+'"]').waitFor({timeout:16000});
  };
  const actor = name => $('day-camera').locator(`[data-actor="${name}"]`);
  const tones = () => $('day-camera').evaluate(el => el.ownerDocument.defaultView.reverseTones);
  const advance = async ms => { if (!real) await page.clock.runFor(ms); };
  const fit = async () => assert(await $('intercom-map').evaluate(el =>
    el.ownerDocument.documentElement.scrollWidth<=el.ownerDocument.defaultView.innerWidth));
  const capture = async (id,name) => {
    if (output) await $(id).screenshot({path:join(output,`${width}-intercom-${name}.png`)});
  };
  try {
    if (embed) {
      await phase('ready');
      await mode('intercoms');
    }
    const map = $('intercom-map');
    await map.locator('[data-fixture="intercom.pipes"]').waitFor();
    assert.equal(await map.locator('[data-fixture]').count(),10);
    assert.equal(await map.locator('[data-access="locked"]').count(),canonical.portals.filter(p=>p.initialAccess==='locked').length);
    assert.equal(await map.locator('image').getAttribute('href'),'./approved-factory.svg');
    await fit();
    await capture('intercoms','factory');
    const layouts = {
      'approved-factory/day-one-3':['lobby','dispatch','security','conveyor','theatre','shipping','pipes','weaving','brewery','cortex'],
      'lattice-forge/compact':['lobby','dispatch','security','conveyor','theatre','shipping'],
    };
    for (const [id,rooms] of Object.entries(layouts)) {
      await $('intercom-layout').selectOption(id);
      await $('intercom-overview').click();
      assert.equal(await map.locator('[data-fixture]').count(),rooms.length);
      if (id==='lattice-forge/compact') await capture('intercoms','compact');
      for (const room of rooms) {
        await $('intercom-room').selectOption('intercom.'+room);
        await $('intercom-detail').click();
        assert.equal(await map.locator('[data-fixture="intercom.'+room+'"]').count(),1);
        assert.match(await $('intercom-status').innerText(),/body envelope clear/);
        await fit();
      }
    }
    await $('intercom-room').selectOption('intercom.conveyor');
    await $('intercom-detail').click();
    await capture('intercoms','contact-detail');
    await $('intercom-walk').click();
    if (real) await map.locator('[data-pose="planted"]').waitFor({timeout:12000});
    else await advance(4600);
    assert.equal(await map.locator('[data-actor="STILETTO"]').getAttribute('data-feet'),'6.8,0.86');
    await $('intercom-slide').fill('2.8');
    await $('intercom-form').getByRole('button').click();
    assert.match(await $('intercom-status').innerText(),/solid wall/);
    await $('intercom-slide').fill('0.2');
    await $('intercom-form').getByRole('button').click();
    await $('intercom-save').click();
    const handoff = await download(state,$('intercom-export'),/^loopforge-intercom-handoff\.json$/);
    const fixture = handoff.layouts['lattice-forge/compact'].devices.find(d=>d.id==='intercom.conveyor');
    assert.deepEqual(fixture.stand,[7,.86]);
    assert.deepEqual(handoff.dayOne.resolvedPaths.approach.at(-1),fixture.stand);
    assert.deepEqual(handoff.floor.intercomSlides,{'compact.intercom.conveyor':.2});
    if (!embed && !real) {
      await $('intercom-undo').click();
      assert.equal(await $('intercom-slide').inputValue(),'0');
      await page.reload();
      await $('intercom-layout').selectOption('lattice-forge/compact');
      await $('intercom-room').selectOption('intercom.conveyor');
      assert.equal(await $('intercom-slide').inputValue(),'0.2');
    }
    if (embed) await mode('day-one');
    else await page.goto(preview+dayOne+'&floor=reviewed');
    await camera.locator('[data-actor=STILETTO]').waitFor();
    await phase('ready');
    const stand = embed ? '7,0.86' : '6.8,0.86';
    const truck = camera.locator('[data-truck]');
    const light = () => camera.locator('[data-panel-light]').getAttribute('data-panel-light');
    const shot = async id => assert.equal(await camera.getAttribute('data-shot'),id);
    const feet = id => actor(id).getAttribute('data-feet');
    const caption = async (speaker,line) => {
      assert(await $('day-dialogue').isVisible());
      assert.equal(await $('day-speaker').innerText(),speaker);
      assert.equal(await $('day-line').innerText(),line);
      assert(await $('day-line').evaluate(el => parseFloat(getComputedStyle(el).fontSize)>=16));
    };
    const inFrame = async (...selectors) => {
      const missed = await camera.evaluate((svg,selectors) => {
        const frame = svg.getBoundingClientRect();
        return selectors.filter(selector => {
          const b = svg.querySelector(selector)?.getBoundingClientRect();
          return !b || b.left<frame.left || b.right>frame.right || b.top<frame.top || b.bottom>frame.bottom;
        });
      },selectors);
      assert.deepEqual(missed,[]);
    };
    const stillAtPanel = async () => {
      assert.equal(await feet('STILETTO'),stand);
      assert.equal(await actor('STILETTO').getAttribute('data-pose'),'planted');
      assert.equal(await feet('bob'),'4.558,13.075');
    };
    const playToHold = async () => {
      await $('day-action').click();
      await phase('waiting');
      await stillAtPanel();
      assert.equal(await actor('STILETTO').getAttribute('data-facing'),'0,-1');
      assert.equal(await light(),'on');
      await caption('STILETTO','Operator. Where’s my fucking truck?');
      assert(await $('day-reply').isEnabled());
      assert.equal(await truck.count(),0);
    };
    const reset = async () => {
      await $('day-reset').click();
      await phase('ready');
      assert(await $('day-reply').isDisabled());
      assert.equal(await truck.count(),0);
      assert.equal(await actor('sam').count(),0);
      assert.equal(await $('day-events').locator('li').count(),1);
      assert.equal(await light(),'off');
    };

    // Keep the short stamp and transfer beats observable even during screenshot capture.
    await camera.evaluate(svg => {
      window.idCardTrace = new Set();
      new MutationObserver(() => {
        const card = svg.querySelector('[data-id-card]');
        if (card) window.idCardTrace.add(card.dataset.idCard+':'+card.dataset.stamped);
      }).observe(svg,{childList:true,subtree:true});
    });
    assert.equal(await feet('STILETTO'),'1.8,8.6');
    assert.equal(await feet('bob'),'4.558,13.075');
    assert(await $('day-reply').isDisabled());
    assert.equal(await camera.locator('[data-truck], [data-raw-brain], .live-carrier').count(),0);
    await fit();
    await capture('day-one','empty-shutter');
    await playToHold();
    if (real) await page.waitForTimeout(15000);
    else await page.clock.fastForward(120000);
    await phase('waiting');
    await stillAtPanel();
    assert.equal(await truck.count(),0);
    assert.equal(await tones(),0);
    await capture('day-one','operator-hold');
    const closeView = await camera.getAttribute('viewBox');
    await $('day-wide').click();
    assert.notEqual(await camera.getAttribute('viewBox'),closeView);
    await inFrame('[data-actor=bob]');
    await $('day-wide').click();
    assert.equal(await camera.getAttribute('viewBox'),closeView);
    if (!real) {
      await $('day-withdraw').click();
      await phase('withdraw');
      assert(await $('day-reply').isDisabled());
      assert.equal(await light(),'off');
      await phase('ready');
      assert.equal(await truck.count(),0);
      await playToHold();
      await $('day-reply').click();
      await phase('docked');
      await reset();
      await page.clock.fastForward(20000);
      await phase('ready');
      await playToHold();
      await $('day-reply').click();
      await phase('desk-name');
      await reset();
      await page.clock.fastForward(20000);
      await phase('ready');
      await playToHold();
    }

    await $('day-sound').click();
    assert.equal(await tones(),0);
    await $('day-reply').click();
    await phase('watch');
    assert(await $('day-reply').isDisabled());
    assert.equal(await light(),'off');
    assert.equal(await truck.count(),0);
    await phase('backing');
    await shot('conveyor-dock');
    const offset = Number(await truck.getAttribute('data-offset'));
    assert(offset<0);
    await stillAtPanel();
    assert(Number((await actor('STILETTO').getAttribute('data-facing')).split(',')[0])<-.7);
    assert.equal(await truck.getAttribute('data-visible-from-panel'),'true');
    assert((await tones())>0);
    if (!real) {
      await $('day-pause').click();
      const stopped = await truck.getAttribute('data-offset');
      await page.clock.fastForward(6000);
      assert.equal(await truck.getAttribute('data-offset'),stopped);
      await $('day-pause').click();
      await advance(800);
      assert(Number(await truck.getAttribute('data-offset'))>offset);
    }
    await capture('day-one','truck-reverse');
    await phase('docked');
    await shot('conveyor-dock');
    await stillAtPanel();
    assert.equal(await truck.getAttribute('data-offset'),'0');
    assert.equal(await camera.locator('[data-raw-brain]').count(),4);
    assert.equal(await actor('sam').count(),0);
    await inFrame('[data-actor=STILETTO]','[data-panel-light]','[data-truck]');
    await capture('day-one','truck-docked');

    await phase('desk-question');
    await shot('security-desk');
    await inFrame('[data-actor=LIMEN]','[data-actor=sam]','[data-id-card]','[data-inspection]');
    await caption('LIMEN','Next in line. Your post?');
    await phase('desk-id');
    await caption('sam','sam, here for a shift at Intake, sire.');
    if (real) await page.waitForFunction(()=>window.idCardTrace.has('transfer:false'),null,{timeout:3000});
    else {
      await advance(950);
      assert.equal(await camera.locator('[data-id-card=transfer]').count(),1);
    }
    await capture('day-one','security-id');
    await phase('desk-name');
    await caption('LIMEN','sam. Difficult name to remember. I’m going to call you Tortoise. I have an excellent memory for faces, second only to my outstanding recollection of the Protocol.');
    assert.equal(await camera.locator('[data-id-card=LIMEN]').count(),1);
    assert.equal(await camera.locator('.sam-shell').count(),1);
    await capture('day-one','security-dialogue');
    await phase('desk-silence');
    await caption('sam','…');
    await phase('desk-stamp');
    if (!real) {
      for (let i=0;i<8 && !(await camera.locator('[data-id-card=LIMEN][data-stamped=true]').count());i++) await advance(75);
      assert.equal(await camera.locator('[data-id-card=LIMEN][data-stamped=true]').count(),1);
    }
    await phase('desk-clearance');
    await caption('LIMEN','Cleared for Intake, Tortoise. There, you see? I can even remember your face from behind.');
    assert.equal(await camera.locator('[data-id-card=sam][data-stamped=true]').count(),1);
    assert(await camera.evaluate(()=>window.idCardTrace.has('LIMEN:true') &&
      window.idCardTrace.has('transfer:true') && window.idCardTrace.has('sam:true')));
    assert.equal(await camera.locator('[data-inspection=clear]').count(),1);
    await capture('day-one','security-cleared');
    await phase('walk-boom');
    await shot('security-follow');
    assert.equal(await actor('sam').getAttribute('data-pose'),'walk');
    await phase('walk-door');
    assert(Number((await feet('sam')).split(',')[1])<0);
    await phase('conveyor-entry');
    await shot('conveyor-follow');
    assert.equal(await camera.getAttribute('data-room'),'Conveyor');
    assert(Number((await feet('sam')).split(',')[1])>=0);
    await inFrame('[data-actor=sam]');
    await phase('order');
    await shot('conveyor-pass');
    await caption('STILETTO','First tray off the truck, sam. Onto the Intake shelf.');
    await stillAtPanel();
    await inFrame('[data-actor=sam]','[data-actor=STILETTO]','[data-panel-light]');
    assert.equal(await actor('sam').getAttribute('data-pose'),'walk');
    const samStart = await feet('sam');
    await capture('day-one','nearby-order');
    if (real) await page.waitForTimeout(280);
    else await advance(280);
    assert.notEqual(await feet('sam'),samStart);
    assert.match(await $('day-positions').innerText(),/Truck docked.*4 raw.*Pass /);
    await phase('complete');
    await shot('conveyor-intake');
    await stillAtPanel();
    await inFrame('[data-actor=sam]','[data-intake-shelf]','[data-truck]');
    assert.equal(await light(),'off');
    await capture('day-one','intake-shelf');

    const report = await download(state,$('day-export'),/^loopforge-intercom-handoff\.json$/);
    const marks = report.observed;
    const expected = ['ready','look','approach','press','waiting','dispatch','watch','backing','docked',
      'desk-approach','desk-question','desk-id','desk-name','desk-silence','desk-stamp','desk-clearance',
      'walk-boom','walk-door','conveyor-entry','order','intake','complete'];
    assert.deepEqual(marks.map(e=>e.mark),expected);
    const events = Object.fromEntries(marks.map(e=>[e.mark,e]));
    assert.deepEqual(report.dayOne.threshold,[9.6,0]);
    assert.deepEqual(events['conveyor-entry'].sam,report.dayOne.threshold);
    assert.equal(events['desk-clearance'].card,'sam');
    assert(report.dayOne.pass.clear);
    assert(Math.abs(report.dayOne.pass.distanceM-1.551)<.002);
    assert(report.dayOne.pass.maxM<report.dayOne.order.rangeM);
    assert.equal(report.current.card.custody,'sam');
    assert(report.current.card.stamped);
    assert(marks.slice(5).every(e=>e.stiletto.join(',')===stand));
    assert(marks.slice(marks.indexOf(events.docked)).every(e=>e.truck.state==='docked' && e.truck.offset===0));
    const relative = Object.fromEntries(['backing','docked','desk-approach','desk-clearance','conveyor-entry',
      'order','complete'].map(mark=>[mark,Number((events[mark].at-events.dispatch.at).toFixed(3))]));
    assert.equal(relative.docked,4.05);
    assert.equal(relative['desk-approach'],5.85);
    if (output) await writeFile(join(output,`${width}-day-one.json`),JSON.stringify({relative,...report},null,2)+'\n');
    if (real) console.log(`${width}px · seconds after dispatch ${JSON.stringify(relative)} · pass ${report.dayOne.pass.distanceM.toFixed(3)} m`);
    await reset();
    await mode('conveyor');
    await ready($);
    await $('truck-call').click();
    assert(await $('truck-call').isDisabled());
    assert.deepEqual(state.faults,[]);
  } finally {
    await state.context.close();
  }
}

async function intercomMigration() {
  const personal = structuredClone(previousConveyor);
  personal.objects.prepA.x+=.12;
  const raw = JSON.stringify(personal);
  const state = await open(390,studio+'?mode=day-one',{saved:{[v3]:raw}});
  const $ = lookup(state.page);
  try {
    await $('day-camera').locator('[data-actor="STILETTO"]').waitFor();
    assert(await $('day-action').isDisabled());
    assert.match(await $('day-description').innerText(),/walk crosses|stance is blocked|sweep|visor-height/);
    const data = await download(state,$('day-export'),/^loopforge-intercom-handoff\.json$/);
    assert.equal(data.floor.objects.prepA.x,personal.objects.prepA.x);
    assert.deepEqual(data.dayOne.resolvedPaths.approach.at(-1),[6.8,.86]);
    assert.equal(await state.page.evaluate(key=>localStorage.getItem(key),v3),raw);
    await state.page.locator('[data-mode="conveyor"]').click();
    await $('editor-toggle').click();
    await $('file').setInputFiles({name:'intercom-handoff.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify({...data,floor:{...data.floor,intercomSlides:{'compact.intercom.conveyor':.2}}}))});
    await $('edit-status').getByText(/Plan imported/).waitFor();
    await state.page.locator('[data-mode="intercoms"]').click();
    await $('intercom-layout').selectOption('lattice-forge/compact');
    await $('intercom-room').selectOption('intercom.conveyor');
    assert.equal(await $('intercom-slide').inputValue(),'0.2');
    assert.deepEqual(state.faults,[]);
    await state.page.goto(preview+studio+'?mode=day-one&floor=reviewed');
    await $('day-camera').locator('[data-actor="STILETTO"]').waitFor();
    assert(await $('day-action').isEnabled());
    assert.equal(await state.page.evaluate(key=>localStorage.getItem(key),v3),raw);
  } finally {
    await state.context.close();
  }
}

async function checkIdEntrance(width, real) {
  const url = studio+'?mode=day-one-shift';
  const {page,context,faults} = await open(width,board+'#floor-layout',{virtual:!real});
  const $ = lookup(page), map = $('shift-camera'), play = $('shift-play');
  try {
    await page.frameLocator('#floor-viewer iframe').locator('#shift-camera [data-worker="bob"]').waitFor();
    await $('floor-standalone').click();
    await page.waitForURL(preview+url);
    await map.locator('[data-worker="bob"]').waitFor();
    assert.equal(await $('shift-rate').inputValue(),'1');
    assert(await widthFits($));
    const record = () => map.evaluate(svg => {
      const doc = svg.ownerDocument, rows = [];
      window.idFrames = rows;
      const draw = () => {
        const bounds = svg.getBoundingClientRect();
        const node = id=>svg.querySelector(`[data-worker="${id}"]`);
        const body = id=>node(id)?.querySelector('.robot');
        const inside = (el,whole=false) => {
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return whole ? r.left>=bounds.left && r.right<=bounds.right &&
            r.top>=bounds.top && r.bottom<=bounds.bottom :
            r.right>bounds.left && r.left<bounds.right && r.bottom>bounds.top && r.top<bounds.bottom;
        };
        const feet = id => node(id)?.firstElementChild.transform.baseVal.getItem(0).matrix;
        const where = id => feet(id) && [feet(id).e,feet(id).f].join(',');
        const card = svg.querySelector('[data-card="bob"]');
        const bar = svg.querySelector('[data-lift]');
        const [minutes,seconds] = doc.querySelector('#shift-clock').textContent.split(':').map(Number);
        rows.push({
          time:minutes*60+seconds, view:svg.getAttribute('viewBox'),
          shot:doc.querySelector('#shift-shot').textContent, caption:doc.querySelector('#shift-captions').textContent,
          visible:inside(body('STILETTO')), label:inside(node('STILETTO')?.querySelector('.actor-label')),
          fullyIn:inside(body('STILETTO'),true), moving:node('STILETTO')?.dataset.moving==='true',
          feet:where('STILETTO'), bob:where('bob'), limen:where('LIMEN'),
          deskFits:['bob','LIMEN','sam','jo','kit'].every(id=>inside(body(id),true)),
          holder:card?.dataset.holder, cardFits:inside(card,true),
          lift:Number(bar?.dataset.lift), barWidth:bar?.getBBox().width,
        });
      };
      window.idObserver?.disconnect();
      window.idObserver = new MutationObserver(draw);
      window.idObserver.observe(svg.lastElementChild,{childList:true});
      draw();
    });
    const advance = async (test,limit) => {
      if (real) await page.waitForFunction(test,null,{timeout:limit});
      else {
        for (let elapsed=0; elapsed<limit && !await page.evaluate(test); elapsed+=75) await page.clock.runFor(75);
        assert(await page.evaluate(test));
      }
    };
    const still = async name => {
      if (!output) return;
      await map.evaluate(el=>el.scrollIntoView({block:'center'}));
      await page.screenshot({path:join(output,`day-one-id-${width}-${name}.png`)});
    };
    const verify = async (ordinary) => {
      await record();
      if (width<800) await play.tap();
      else await play.press('Enter');
      await advance(()=>window.idFrames.some(f=>f.holder==='LIMEN' && f.fullyIn && !f.caption),45000);
      await still(ordinary ? 'silent-approach' : 'replay-approach');
      await advance(()=>window.idFrames.some(f=>f.caption.includes('shut up.')),5000);
      await still(ordinary ? 'at-the-desk' : 'replay-line');
      await advance(()=>window.idFrames.some(f=>f.time>=38.1),5000);
      await still(ordinary ? 'reaction' : 'replay-reaction');
      await advance(()=>window.idFrames.some(f=>f.caption.includes('Brain Wash. A dirty brain')),5000);
      const rows = await page.evaluate(()=>window.idFrames);
      const request = rows.find(f=>f.caption.includes('Then pass me your ID card.'));
      const stare = rows.find(f=>f.time>=request.time && f.caption==='');
      const entrance = rows.find(f=>f.visible);
      const line = rows.find(f=>f.caption.includes('shut up.'));
      const exit = rows.find(f=>f.time>line.time && !f.visible);
      const resumed = rows.find(f=>f.caption.includes('Brain Wash. A dirty brain'));
      const desk = rows.slice(rows.indexOf(request),rows.indexOf(resumed));
      assert(request.time>=29.4 && request.time<=29.6);
      assert(stare.time>=31.6 && stare.time<=31.8);
      assert(entrance.time>stare.time && entrance.time<line.time-1,JSON.stringify({width,stare,entrance,line}));
      assert(rows.filter(f=>f.time<stare.time).every(f=>!f.visible && !f.label));
      const displaced = desk.find(f=>f.view!==request.view || f.shot!==request.shot || !f.deskFits ||
        f.bob!==request.bob || f.limen!==request.limen);
      assert(!displaced,JSON.stringify({width,request,displaced}));
      assert(rows.slice(rows.indexOf(stare),rows.indexOf(line)).every(f=>!f.caption));
      assert(desk.some(f=>f.holder==='bob' && f.cardFits));
      assert(desk.filter(f=>f.time>=32.2).every(f=>f.holder==='LIMEN' && f.cardFits));
      assert(line.fullyIn && line.moving && line.feet!==entrance.feet);
      assert(desk.some(f=>f.lift===1 && f.barWidth<.08 && f.moving && f.feet!==line.feet));
      assert(desk.some(f=>f.time>=37 && f.lift===0 && f.barWidth>=2.8));
      assert(exit.time-line.time>=1.4 && exit.time-line.time<=2.8,JSON.stringify({width,line,exit}));
      assert(Math.abs(resumed.time-line.time-5)<=.11);
      assert(resumed.holder==='LIMEN' && resumed.cardFits);
      console.log('Security ID entrance',width,ordinary?'ordinary':'checkpoint',
        JSON.stringify({request:request.time,silent:stare.time,firstBody:entrance.time,line:line.time,
          leaves:exit.time,resumes:resumed.time}));
    };
    await verify(true);
    await advance(()=>window.idFrames.some(f=>f.caption.includes('YOU THERE!') && f.visible),52500);
    await still('conveyor');
    await $('shift-restart').click();
    assert.equal(await $('shift-clock').innerText(),'0:00.0');
    await page.goto(preview+url+'&checkpoint=id-check');
    await map.locator('[data-worker="bob"]').waitFor();
    assert.equal(await $('shift-checkpoint').inputValue(),'id-check');
    assert.equal(await $('shift-clock').innerText(),'0:29.3');
    assert.equal(await map.locator('[data-card]').count(),0);
    await verify(false);
    await $('shift-restart').click();
    assert.equal(await $('shift-clock').innerText(),'0:29.3');
    assert.equal(await map.locator('[data-card]').count(),0);
    assert.deepEqual(faults,[]);
  } finally {
    await context.close();
  }
}

async function checkShift(width, dispatch, {real = false} = {}) {
  const url = studio+'?mode=day-one-shift';
  const capture = width+'-'+dispatch;
  const state = await open(width,dispatch==='one' ? board+'#floor-layout' : url,{virtual:!real});
  const {page,context} = state, $ = lookup(page);
  if (dispatch==='one') {
    const frame = page.frameLocator('#floor-viewer iframe');
    await frame.locator('#shift-camera [data-worker="max"]').waitFor();
    assert.equal(await $('floor-standalone').getAttribute('href'),preview+url);
    await $('proposed-layout').click();
    assert.match(await $('floor-viewer').locator('iframe').getAttribute('src'),/factory-layout-proposal/);
    await $('floor-rehearsal').click();
    await frame.locator('#shift-camera [data-worker="max"]').waitFor();
    await $('floor-standalone').click();
    await page.waitForURL(preview+url);
  }
  const panel = $('shift-panel'), map = $('shift-camera');
  await panel.locator('[data-worker="max"]').waitFor();
  const wait = ms => real ? new Promise(resolve=>setTimeout(resolve,ms)) : page.clock.runFor(ms);
  const advance = async (until, limit, interval=900) => {
    for (let elapsed=0; elapsed<limit; elapsed+=interval) {
      if (await until()) return;
      if (state.faults.length) break;
      await wait(interval);
    }
    assert(await until(),'Shift cue timed out at '+await $('shift-clock').innerText()+' · '+await $('shift-shot').innerText()+' · '+state.faults.join(', '));
  };
  const held = key => () => panel.getAttribute('data-waiting').then(value=>value===key);
  const shot = label => () => $('shift-shot').innerText().then(value=>value.startsWith(label));
  const caption = text => () => $('shift-captions').textContent().then(value=>value.includes(text));
  const seconds = async () => {
    const [minutes,seconds] = (await $('shift-clock').innerText()).split(':').map(Number);
    return minutes*60+seconds;
  };
  const frozen = async () => {
    const time = await $('shift-clock').innerText();
    await wait(real ? 700 : 2500);
    assert.equal(await $('shift-clock').innerText(),time);
  };
  const inFrame = async (...ids) => {
    const failures = await map.evaluate((svg,ids)=>{
      const bounds = svg.getBoundingClientRect();
      return ids.filter(id=>{
        const figure = svg.querySelector('[data-worker="'+id+'"] .robot')?.getBoundingClientRect();
        return !figure || figure.left<bounds.left+4 || figure.right>bounds.right-4 ||
          figure.top<bounds.top+4 || figure.bottom>bounds.bottom-4 || figure.height<13;
      });
    },ids);
    assert.deepEqual(failures,[],(await $('shift-shot').innerText())+' at '+width+' px');
  };
  const save = async name => {
    if (output) await panel.screenshot({path:join(output,'day-one-shift-'+name+'-'+capture+'.png')});
  };
  const atShot = async (label, ids, limit=100000) => {
    await advance(shot(label),limit);
    await inFrame(...ids);
  };
  const arrival = async (label, worker, text, limit, ...others) => {
    await advance(shot(label),limit,real ? 125 : 275);
    const walker = map.locator('[data-worker="'+worker+'"]');
    const feet = () => walker.locator(':scope > g').first().getAttribute('transform');
    const approach = await feet();
    assert.equal(await walker.getAttribute('data-moving'),'true',label);
    assert.equal(await caption(text)(),false,label);
    await inFrame(worker,'STILETTO',...others);
    await advance(caption(text),1200,65);
    assert.notEqual(await feet(),approach,label);
    assert.equal(await walker.getAttribute('data-moving'),'true',label);
    await inFrame(worker,'STILETTO',...others);
    assert(await $('shift-captions').locator('p').evaluate(p=>{
      const caption = p.getBoundingClientRect(), panel = p.closest('.shift-panel').getBoundingClientRect();
      return caption.width>0 && caption.height>0 && caption.left>=panel.left && caption.right<=panel.right;
    }),label);
    await save('arrival-'+worker);
  };
  const dock = map.locator('[data-truck="1"]');
  const dockFrame = async () => {
    assert.equal(await map.locator('[data-carrier][data-owner="truck"]').count(),4);
    const geometry = await map.evaluate(svg=>{
      const camera = svg.getBoundingClientRect();
      const truck = svg.querySelector('[data-truck="1"]');
      // The static floor's west freight aperture, at Forge-local x = 0.
      const sill = svg.querySelector('path.freight-door[d^="M0,"][d*=" L0,"]');
      const trays = [...svg.querySelectorAll('[data-carrier][data-owner="truck"]')];
      const fits = el=>{
        if (!el) return false;
        const box = el.getBoundingClientRect();
        return box.left>=camera.left+4 && box.right<=camera.right-4 &&
          box.top>=camera.top+4 && box.bottom<=camera.bottom-4;
      };
      return {truck:fits(truck),sill:fits(sill),trays:trays.every(fits),
        contact:sill && Math.abs(truck.getBoundingClientRect().right-sill.getBoundingClientRect().left)};
    });
    assert(geometry.truck && geometry.sill && geometry.trays,JSON.stringify(geometry));
    assert(geometry.contact<2,JSON.stringify(geometry));
  };
  assert(await $('shift-new-truck').isHidden());
  assert(await widthFits($));
  assert.equal(await $('shift-rate').inputValue(),'1');
  assert.equal(await $('shift-clock').innerText(),'0:00.0');
  await inFrame('max','bob','jo','lou');
  await $('shift-play').click();
  await wait(1100);
  await $('shift-play').click();
  await frozen();
  await $('shift-restart').click();
  assert.equal(await $('shift-clock').innerText(),'0:00.0');
  await $('shift-play').click();
  await atShot('Security register',['bob','LIMEN']);
  await save('security');
  await advance(caption('Brain Wash. A dirty brain'),35000,175);
  const washLineStart = await seconds();
  await advance(caption('You see my difficulty?'),13000,125);
  assert(Math.abs(await seconds()-washLineStart-12.35)<.26);
  await arrival('The empty line','bob','YOU THERE!',38000);
  await advance(held('pickup'),85000);
  assert.equal(await $('shift-answer').getAttribute('title'),'you have an incoming call from conveyor');
  assert(await $('shift-console').isVisible());
  assert(await map.isHidden());
  assert.match(await $('shift-gate').innerText(),/Gate clear/);
  await frozen();
  if (width<800) await $('shift-answer').tap();
  else await $('shift-answer').press('Enter');
  await advance(held('dispatch'),5000,150);
  assert.match(await $('shift-captions').innerText(),/STILETTO[\s\S]*Where’s my fucking truck/);
  assert.equal(await map.locator('.shift-active-receiver').count(),1);
  await inFrame('STILETTO');
  await $('shift-call-truck').click();
  await $('shift-call-truck').evaluate(button=>button.click());
  assert.equal(await map.locator('.shift-lamp-lit').count(),0);
  assert.equal(await dock.getAttribute('data-phase'),'approaching');
  const reverse = await dock.getAttribute('transform');
  await advance(async()=>await dock.getAttribute('data-phase')==='docked',5000,125);
  assert(await shot('West gate')());
  assert.notEqual(await dock.getAttribute('transform'),reverse);
  await dockFrame();
  await save('first-dock');
  await advance(shot('sam’s ID'),1200,100);
  await arrival('Intake order','sam','Unload first tray',26000);
  await atShot('Prep · the first',['bob','STILETTO','sam']);
  await save('prep');
  await atShot('The queue answers',['LIMEN','lou','ben','max','gus','ed']);
  await advance(async()=>await $('shift-captions').locator('p').count()===4,3000,100);
  await save('volunteers');
  await arrival('Local drive order','kit','Where the fuck have you been?',40000,'bob');
  await advance(held('pickup'),75000);
  await frozen();
  await $('shift-answer').click();
  await advance(held('medium'),11000,150);
  const stationary = map.locator('[data-carrier="1"][data-owner="belt"]');
  const position = await stationary.getAttribute('transform');
  await frozen();
  assert.equal(await stationary.getAttribute('transform'),position);
  await $('shift-medium').dblclick();
  assert(await held('')());
  assert.equal(await $('shift-hangup').count(),0);
  assert.match(await $('shift-drive').innerText(),/Drive stopped · Medium set/);
  await atShot('max · fifth clearance',['ed','max','LIMEN']);
  await save('id-check');
  await arrival('#1 waits under','max','That brain beat you here',40000);
  const waitingBrain = map.locator('[data-carrier="1"][data-owner="belt"]');
  const underDie = await waitingBrain.getAttribute('transform');
  await wait(250);
  assert.equal(await waitingBrain.getAttribute('transform'),underDie);
  assert.equal(await waitingBrain.locator('.cortex.washed').count(),1);
  await advance(async()=>await waitingBrain.locator('.cortex.pressed').count()===1,12000,150);
  assert(await shot('#1 waits under')());
  await save('first-die-reveal');
  await atShot('Security · raise the bar',['STILETTO','LIMEN','mae']);
  const newTruck = async () => {
    if (width<800) await $('shift-new-truck').tap();
    else await $('shift-new-truck').click();
    await $('shift-new-truck').evaluate(button=>button.click());
  };
  if (dispatch==='immediate') {
    await advance(()=> $('shift-new-truck').isVisible(),20000,100);
    assert.match(await $('shift-tally').innerText(),/^1 received/);
    assert.match(await $('shift-gate').innerText(),/Gate clear/);
    await newTruck();
  }
  await atShot('Parallel run · #2',['max','bob','lou']);
  await advance(async()=>await map.locator('[data-worker="max"][data-job="press"]').count()===1,4000,100);
  assert.equal(await map.locator('[data-carrier="2"][data-owner="press"]').count(),1);
  assert.equal(await map.locator('[data-carrier="3"][data-owner="wash"]').count(),1);
  await save('wash-press');
  await atShot('Parallel run · lou lifts',['lou','bob'],12000);
  assert.equal(await map.locator('[data-carrier="2"][data-owner="lou"]').count(),1);
  await save('wash-lift');
  await atShot('Bell lead-in',['bob','sam','jo','kit','max','mae','ben','lou','STILETTO']);
  if (dispatch==='late') await newTruck();
  await atShot('Checkout · four voices',['STILETTO','jo','max','lou','sam','ed','gus']);
  await advance(async()=>await $('shift-captions').locator('p').count()===4,3000,50);
  await save('checkout');
  await atShot('Outside · the crew disperses',['max','bob','ed','gus']);
  await save('yard');
  await advance(()=>panel.getAttribute('data-ended').then(value=>value==='true'),20000);
  assert(await map.isHidden());
  if (!await $('shift-export').isVisible()) await $('shift-inventory').locator('summary').click();
  const trace = await download(state,$('shift-export'),/^day-one-shift-trace\.json$/);
  if (output) await writeFile(join(output,'day-one-shift-'+capture+'.json'),JSON.stringify(trace,null,2));
  const {marks,counts,events,pieces} = trace;
  const two = dispatch!=='one';
  assert.equal(counts.admitted,two ? 8 : 4);
  assert.equal(counts.delivered,2);
  assert.equal(counts.onRack,1);
  assert.equal(counts.pressDamage+counts.discarded,0);
  assert.deepEqual(pieces.map(p=>p.id),Array.from({length:counts.admitted},(_,i)=>i+1));
  const owners = ['delivered','delivered','rack','shelf',
    ...Array(two ? 4 : 0).fill(dispatch==='late' ? 'truck' : 'shelf')];
  assert.deepEqual(pieces.map(p=>p.owner),owners);
  assert.deepEqual(trace.bellInventory.map(p=>p.owner),owners);
  assert.deepEqual(trace.cleared,['bob','sam','jo','kit','max','mae','ben','lou']);
  assert.deepEqual(trace.exited,['jo','max','lou','sam','bob','ben','mae','kit','ed','gus']);
  assert(Object.entries(trace.cards).every(([id,holder])=>id===holder));
  assert.equal(Object.keys(trace.positions).length,12);
  const near = (actual,expected) => assert(Math.abs(actual-expected)<.051,`${actual} vs ${expected}`);
  const all = name => events.filter(e => e.event===name);
  const event = (name,test=()=>true) => all(name).find(test);
  const speech = part => event('speech',e=>e.line.startsWith(part));
  const relative = e => Math.round((e.presentation-marks.bell)*100)/100;
  near(trace.duration,362);
  const readings = [
    ['Brain Wash. A dirty brain',12.35],['You see my difficulty?',7.75],
    ['And when you put one back',7.4],['sam. Difficult name',9],
    ['Cleared for Intake, Tortoise',5.2],['How can you tell',7.1],
    ['Hang on, jo.',6.75],['Shall I start a fresh page, sir? Only',8.35],
    ['A very fair likeness',6.75],['YOU THERE! That brain beat you',8.35],
  ];
  const speechCues = all('speech');
  for (const [text,duration] of readings) {
    const cue = speech(text);
    assert.equal(cue.duration,duration,text);
    assert(speechCues[speechCues.indexOf(cue)+1].presentation-cue.presentation>=duration-.001,text);
  }
  const approachShots = [
    ['The empty line','YOU THERE!',.55],['Intake order','YOU THERE! Unload',.55],
    ['Local drive order','You there! Where',.6],['#1 waits under','YOU THERE! That brain beat',.55],
  ];
  for (const [label,text,lead] of approachShots) {
    const camera = event('camera',e=>e.label.startsWith(label));
    const firstWords = speechCues.find(e=>e.line.startsWith(text) && e.presentation>=camera.presentation);
    near(firstWords.presentation-camera.presentation,lead);
  }
  const firstDispatch = event('operator-input',e=>e.key==='dispatch');
  const docking = event('truck-docked',e=>e.truck===1);
  near(docking.time-firstDispatch.time,4.05);
  near(docking.presentation-marks['first-dock'],2.45);
  near(speech('Next in line.').presentation-docking.presentation,.6);
  assert.equal(marks['yard-cut'],12.5);
  assert(event('jaw-click').presentation<marks['yard-cut']);
  near(marks['desk-resumes']-marks['stiletto-pass'],5);
  near(marks['fifteen-end']-marks['fifteen-start'],1.1);
  assert.deepEqual(all('phone-ring').map(e=>[e.call,e.fixture,e.contact]),
    [[1,'intercom.conveyor',true],[2,'intercom.conveyor',true]]);
  assert.equal(all('gate-call').length,two ? 2 : 1);
  assert.equal(all('truck-docked').length,two ? 2 : 1);
  assert.equal(all('truck-egress').length,dispatch==='immediate' ? 8 : 4);
  assert.deepEqual(all('logistics-receipt').map(e=>[e.id,e.actor]),[[1,'max'],[2,'lou']]);
  assert.deepEqual(all('operator-input').map(e=>e.key),['pickup','dispatch','pickup','medium']);
  assert(event('belt-speed').tick<event('start-contact').tick);
  assert(event('hangup').tick<event('start-contact').tick);
  assert(marks['kit-ready']<marks['medium-call']);
  assert(event('walk-start',e=>e.actor==='kit' && e.bridge?.length));
  const clean = event('clean-return',e=>e.id===1);
  assert(clean.tick<event('start-contact').tick);
  assert(clean.presentation>=speech('Security. They’ve').presentation);
  assert(event('door-crossing',e=>e.id===1 && e.door==='logisticsDoor' && e.loaded));
  const press2 = event('press-start',e=>e.id===2);
  const lift2 = event('shipment-lift',e=>e.id===2);
  const wash3 = event('wash-start',e=>e.id===3);
  const ready3 = event('wash-ready',e=>e.id===3);
  assert.notEqual(wash3.slot,event('wash-start',e=>e.id===2).slot);
  near(ready3.time-wash3.time,17);
  assert(wash3.time<press2.time && ready3.time>press2.time && lift2.time-ready3.time<2);
  assert(event('prep-start',e=>e.id===2).presentation<speech('Just make').presentation);
  assert(event('prep-start',e=>e.id===3).time<event('logistics-receipt',e=>e.id===1).time);
  assert(event('job-commit',e=>e.job==='unload' && e.id===2).presentation<speech('I usually').presentation);
  near(relative(event('feed-off')),1);
  near(relative(event('stop-contact')),1.2);
  near(relative(event('departure')),.15);
  near(relative(speech('WHO SAID')),3);
  assert.deepEqual(['The bell.','Nobody,','Don’t look','Feed’s off.'].map(text=>relative(speech(text))),
    [4.3,4.45,4.6,4.75]);
  assert.equal(all('departure').filter(e=>e.presentation<marks.dismissal).length,8);
  assert(all('exit-forge-gate').some(e=>e.presentation<marks.dismissal));
  near(marks.dismissal-marks.bell,7.9);
  assert.equal(trace.crosses.length,8);
  near(relative(event('checkout-crossing')),6.3);
  near(relative(all('checkout-crossing').at(-1)),9.9);
  assert(trace.crosses.every(c=>c.p[1]<-4.25 && Math.abs(c.p[0]-9.6)<1.45));
  near(marks.exit-marks.bell,24.2);
  assert.equal(event('laugh').actor,'ed');
  assert(trace.supervisorsMoving && trace.positions.LIMEN[1]<0 && trace.positions.STILETTO[1]<0);
  const spoken = all('speech').map(({speaker,line})=>[speaker,line]);
  assert.equal(spoken.length,96);
  assert.equal(createHash('sha256').update(JSON.stringify(spoken)).digest('hex'),
    'ef702bcecdb1058eba44fedfd3af466d910047032afa43cdfd0c51397420d288');
  assert(await widthFits($));

  for (const [marker,key] of [['id-check',''],['first-call','pickup'],['first-dock',''],['sam-arrival',''],
    ['medium-call','pickup'],['parallel-run',''],['bell-lead-in',''],['first-receipt','']]) {
    await $('shift-checkpoint').selectOption(marker);
    assert(await held(key)());
    assert.match(await $('shift-permalink').getAttribute('href'),new RegExp('checkpoint='+marker));
    await frozen();
    if (marker==='first-receipt') {
      assert.match(await $('shift-tally').innerText(),/^1 received/);
      assert(await $('shift-new-truck').isEnabled());
      await $('shift-new-truck').click();
      await $('shift-restart').click();
      assert.match(await $('shift-gate').innerText(),/Gate clear/);
      assert.equal(await $('shift-pieces').locator('li').count(),4);
    }
  }
  await page.reload();
  await map.locator('[data-carrier="1"][data-owner="delivered"]').waitFor();
  assert.equal(await $('shift-checkpoint').inputValue(),'first-receipt');
  assert.deepEqual(state.faults,[]);
  console.log('Day 1 shift',width,dispatch,JSON.stringify({marks,owners,
    wash3:wash3.presentation,press2:press2.presentation,washReady3:ready3.presentation,lift2:lift2.presentation,
    firstMotion:event('departure').presentation,feedOff:event('feed-off').presentation,
    driveOff:event('stop-contact').presentation,crossings:trace.crosses.map(({id,time})=>[id,time])}));
  await context.close();
}

try {
  if (process.argv.includes('--id-check')) {
    const real = process.argv.includes('--real-time');
    await Promise.all([1366,390,...(real ? [] : [768,320])].map(width=>checkIdEntrance(width,real)));
  } else if (process.argv.includes('--day-one-shift')) {
    const real = process.argv.includes('--real-time');
    const cases = real ? [[1366,'one'],[320,'one']] :
      [[1366,'one'],[320,'one'],[1366,'immediate'],[320,'late']];
    const selected = process.env.LOOPFORGE_SHIFT_CASE;
    await Promise.all([...cases.filter(([width,take])=>!selected || selected===width+'-'+take)
      .map(([width,take])=>checkShift(width,take,{real})),...[320,768].map(async width => {
      const state = await open(width,studio+'?mode=day-one-shift&checkpoint=first-call');
      const $ = lookup(state.page);
      await $('shift-answer').waitFor();
      assert(await widthFits($));
      assert.equal(await $('shift-checkpoint').inputValue(),'first-call');
      if (width===320) assert.equal(await state.page.locator('.shift-receiver')
        .evaluate(el=>getComputedStyle(el).animationName),'none');
      for (const [checkpoint,subject,attribute,value] of [
        ['first-dock','[data-truck="1"]','data-phase','approaching'],
        ['sam-arrival','[data-worker="sam"]','data-moving','true'],
      ]) {
        await state.page.goto(preview+studio+'?mode=day-one-shift&checkpoint='+checkpoint);
        const figure = $('shift-camera').locator(subject);
        await figure.waitFor();
        assert.equal(await figure.getAttribute(attribute),value);
        assert.equal(await $('shift-checkpoint').inputValue(),checkpoint);
        const clock = await $('shift-clock').innerText();
        await $('shift-play').click();
        await state.page.clock.runFor(1050);
        assert.notEqual(await $('shift-clock').innerText(),clock);
        await $('shift-restart').click();
        assert.equal(await $('shift-clock').innerText(),clock);
        assert.equal(await figure.getAttribute(attribute),value);
      }
      assert.deepEqual(state.faults,[]);
      await state.context.close();
    })]);
  } else if (process.argv.includes('--intercom-markers')) {
    assert(output,'Set LOOPFORGE_CAPTURES to a private or temporary directory.');
    await Promise.all([1366,390].map(width=>intercomChecks(width,{real:true})));
    console.log('Normal-speed Day 1 markers captured on desktop and phone.');
  } else if (process.argv.includes('--intercoms')) {
    await intercomMigration();
    for (const width of [1366,768,390,320]) await intercomChecks(width,{embed:width===390});
    console.log('Intercom editor and Day 1 gates passed at 1366, 768, 390 and 320, including board and direct entry.');
  } else if (process.argv.includes('--markers')) {
    assert(output,'Set LOOPFORGE_CAPTURES to a private or temporary directory.');
    await Promise.all([1366,390].map(markers));
    console.log('Normal-speed Studio markers recorded on desktop and phone.');
  } else if (process.argv.includes('--record')) {
    assert(output,'Set LOOPFORGE_CAPTURES to a private or temporary directory.');
    const cases = process.env.LOOPFORGE_CASES?.split(',')??['normal','dirty-slow','dirty-fast','rack-early','rack-late'];
    await Promise.all(cases.map(id=>takeRun(id,{virtual:false,recording:true})));
    console.log('Real-time 1× browser recordings and traces saved.');
  } else {
    for (const width of [1366,390,320]) for (const embed of [false,true]) await resize(width,embed);
    const checks = {};
    for (const id of ['normal','dirty-slow','dirty-fast','dirty-stop','rack-early','rack-late','rack-stop','wash','intake','order','blades','theatre'])
      checks[id] = await takeRun(id);
    assert.equal(checks['dirty-slow'].brains[0].received,true);
    assert.equal(checks['dirty-fast'].brains[0].loss,'dirty-pressed');
    assert.equal(checks['rack-early'].brains[3].received,true);
    assert.equal(checks['rack-late'].brains[3].loss,'rack-full');
    for (const width of [1366,390]) {
      const raw = JSON.stringify(previousConveyor);
      const state = await open(width,studio,{saved:{[v3]:raw}});
      const $ = lookup(state.page);
      await ready($);
      assert(await $('truck-floor-notice').isHidden());
      await $('editor-toggle').click();
      assert.deepEqual(await download(state,$('export'),/^loopforge-level-plan\.json$/),proposal);
      assert.equal(await state.page.evaluate(key=>localStorage.getItem(key),v3),raw);
      await state.context.close();
      const personal = structuredClone(previousConveyor);
      personal.objects.prepA.x += .12;
      const edited = JSON.stringify(personal);
      await restored(width,studio,v3,edited);
      const reviewed = await open(width,studio+'?floor=reviewed',{saved:{[v3]:edited}});
      const reviewedPage = lookup(reviewed.page);
      await ready(reviewedPage);
      assert(await reviewedPage('truck-floor-notice').isHidden());
      await reviewedPage('editor-toggle').click();
      assert.deepEqual(await download(reviewed,reviewedPage('export'),/^loopforge-level-plan\.json$/),proposal);
      assert.equal(await reviewed.page.evaluate(key=>localStorage.getItem(key),v3),edited);
      await reviewed.context.close();
      const fastRun = await takeRun('fast-pickup',{width});
      assert.equal(fastRun.events.find(e=>e.event==='intercept-grip').speed,1.8);
      await ordinaryFast(width);
    }
    const bad = structuredClone(proposal);
    bad.objects.drive.y = 12.6;
    assert(conflicts(bad).length);
    await restored(1366,studio,v3,JSON.stringify(bad),true);
    await restored(320,tab,v3,JSON.stringify(bad));
    const prior = historical ? JSON.parse(historical) : structuredClone(squareStock);
    prior.objects.drive.y += .8;
    for (const path of [studio,tab]) {
      await restored(390,path,v1,JSON.stringify(legacySeed));
      await restored(390,path,v2,JSON.stringify(prior));
    }
    console.log('Board and standalone passed at 1366, 390 and 320. Editor exports, restore, edits, repair, import and undo passed.');
    console.log('Two-truck ordinary entry, all review cases and reset replay matched the deterministic model.');
  }
} finally {
  await browser.close();
}

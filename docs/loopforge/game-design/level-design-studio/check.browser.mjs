import assert from 'node:assert/strict';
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
const board = '/stepanoskin/loopforge/design';
const tab = board+'#level-design-studio';
const v1 = 'loopforge.level-design-studio.plan.v1';
const v2 = 'loopforge.level-design-studio.plan.v2';
const v3 = 'loopforge.level-design-studio.plan.v3';
const output = process.env.LOOPFORGE_CAPTURES;
const proposal = JSON.parse(await readFile(new URL('./plan.json',import.meta.url)));
const floor = derive(proposal,{truckRun:true});
const previousConveyor = previousConveyorFloor(proposal);
// The historical preset is supplied locally and is never bundled with the studio.
const historical = process.env.LOOPFORGE_HISTORICAL_PLAN &&
  await readFile(process.env.LOOPFORGE_HISTORICAL_PLAN,'utf8');
const mime = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json',
  '.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg'};
const browser = await chromium.launch({args:['--no-sandbox']});
if (output) await mkdir(output,{recursive:true});

async function open(width, path, {virtual = true, recording = false, saved} = {}) {
  const context = await browser.newContext({
    viewport:{width,height:width>800 ? 900 : 800},
    hasTouch:width<800,
    reducedMotion:width===320 ? 'reduce' : 'no-preference',
    ...(recording && {recordVideo:{dir:output,size:{width,height:900}}}),
  });
  const page = await context.newPage();
  const faults = [];
  page.on('pageerror',error => faults.push(error.message));
  if (saved) await page.addInitScript(entries => {
    if (location.hostname !== 'studio.test' || sessionStorage.getItem('seeded')) return;
    for (const [key,value] of Object.entries(entries)) localStorage.setItem(key,value);
    sessionStorage.setItem('seeded','true');
  },saved);
  // Serve the generated static site at its public routes. No Next.js server or external requests.
  await page.route('**/*',async route => {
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
  await page.goto('http://studio.test'+path);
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
  const $ = lookup(embedded ? page.frameLocator('#level-design-frame') : page);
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
    await page.locator('#level-design-studio a[href*="level-design-studio/index.html"]').click();
    await page.waitForURL('**'+studio);
    await seen(lookup(page),'kit').waitFor();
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
  const $ = lookup(path===tab?page.frameLocator('#level-design-frame'):page);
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

try {
  if (process.argv.includes('--markers')) {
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

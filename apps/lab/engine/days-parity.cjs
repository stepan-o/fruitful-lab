// This driver only boots the commissioned profile. No ordinary scenes or saves.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {readFileSync} = require('node:fs');
const {spawn} = require('node:child_process');
const {createInterface} = require('node:readline');
const {join} = require('node:path');

const schema = 'loopforge_days_1_3_1';
const run = '9c54a160-f7a0-4213-90ae-3cb2e11b3101';
const pins = {run,profile:'days-1-3',schema_version:schema,preset:'days-1-3/v1',content:'days-1-3/v1',seed:1};
const canonical = value => {
  if (Array.isArray(value)) return '['+value.map(canonical).join(',')+']';
  if (!value || typeof value!=='object') return JSON.stringify(value);
  return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
};
const hash = value => createHash('sha256').update(value).digest('hex');
const digest = value => hash(canonical(value));
const score = JSON.parse(readFileSync(join(__dirname,'content/days-one-score.json')));
const referencePath = process.env.LOOPFORGE_DAYS_REFERENCE;
const reference = referencePath && (() => {
  const bytes = readFileSync(referencePath);
  assert.equal(hash(bytes),"6367ee9c7c9057435035a7bbae41619ff46b1618d288c502aa5ca0f5492b2fd0");
  return JSON.parse(bytes);
})();
const subscription = {stream:'LIVE',channels:['WORLD','AGENTS','ITEMS','EVENTS'],diff_policy:'DIFF_ONLY',
  snapshot_policy:'ON_JOIN',compression:'NONE'};
const hello = {viewer_name:'days-parity',viewer_version:'1',supported_schema_versions:[schema],
  supports:{diff_stream:true,full_snapshot:true,replay_seek:true}};

function native() {
  const path = join(process.env.CARGO_TARGET_DIR||join(__dirname,'target'),'release','loopforge');
  const child = spawn(path,[],{stdio:['pipe','pipe','inherit']});
  const lines = createInterface({input:child.stdout})[Symbol.asyncIterator]();
  return {
    close:()=>child.kill(),
    send:async(op,value)=>{
      child.stdin.write(JSON.stringify({op,value})+'\n');
      const response = await lines.next();
      assert(!response.done,'Native kernel exited');
      return JSON.parse(response.value);
    },
  };
}
async function wasm() {
  const file = join(__dirname,'../public/loopforge-engine/kernel.wasm');
  const {instance:{exports:e}} = await WebAssembly.instantiate(readFileSync(file),{});
  return (op,value)=>{
    const input = Buffer.from(JSON.stringify(value));
    const ptr = e.input(input.length);
    new Uint8Array(e.memory.buffer,ptr,input.length).set(input);
    const len = e.exchange(op);
    return JSON.parse(Buffer.from(e.memory.buffer,e.output(),len).toString());
  };
}

class Driver {
  constructor(n,w) {
    this.native=n;this.wasm=w;this.seq=0;this.tick=0;this.state=null;this.stepHash=null;
    this.events=new Map();this.cues=[];this.commands=[];this.frames=0;
  }
  async host(op,value) {
    const left=await this.native.send(op,value);
    const right=this.wasm(op,value);
    assert.deepEqual(left,right,`native/Wasm divergence at ${this.tick} on host op ${op}`);
    return left;
  }
  async request(op,value) {
    const reply=await this.host(op,value);
    assert(!reply.error,reply.error);
    return reply.value;
  }
  async wire(msg_type,payload) {
    return this.request(1,{kvp_version:'0.1',msg_type,msg_id:
      '97f0638e-03af-4d9f-810d-'+(++this.seq).toString(16).padStart(12,'0'),sent_at_ms:0,payload});
  }
  frame(event) {
    const p=event.payload;
    assert.equal(p.schema_version,schema);
    if (event.msg_type==='FULL_SNAPSHOT') {
      this.state=p.state;
      this.tick=p.tick;
    } else {
      assert.equal(event.msg_type,'FRAME_DIFF');
      assert.equal(p.from_tick,this.tick);
      assert.equal(p.to_tick,this.tick+1);
      assert.equal(p.prev_step_hash,this.stepHash);
      let priorRemove=null;
      for (const change of p.ops) {
        assert(change.path.length);
        const path=change.path.slice(0,-1);
        const owner=path.reduce((obj,k)=>obj[k],this.state);
        const key=change.path.at(-1);
        if (change.op==='SET') owner[key]=change.value;
        else {
          assert.equal(change.op,'REMOVE');
          assert(Object.hasOwn(owner,key));
          if (Array.isArray(owner)) {
            const keyPath=JSON.stringify(path);
            if (priorRemove?.path===keyPath) assert(key<priorRemove.key);
            priorRemove={path:keyPath,key};
            owner.splice(key,1);
          } else delete owner[key];
        }
      }
      this.tick=p.to_tick;
    }
    assert.equal(digest(this.state),p.step_hash,`frame digest at ${this.tick}`);
    this.stepHash=p.step_hash;
    this.frames++;
    for (const e of this.state.events) if (!this.events.has(e.event_id)) {
      const observed=structuredClone(e);
      this.events.set(e.event_id,observed);
      if (observed.kind==='cue.presented') this.cues.push(observed);
    }
  }
  async join() {
    const output=await this.wire('SUBSCRIBE',subscription);
    assert.equal(output[0].msg_type,'SUBSCRIBED');
    this.frame(output[1]);
    await this.request(3,{tick:this.tick,hash:this.stepHash});
  }
  async boot(save) {
    assert.deepEqual(await this.request(6,{...pins,save}),pins);
    const record=(await this.wire('VIEWER_HELLO',hello))[0];
    assert.equal(record.msg_type,'KERNEL_HELLO');
    const p=record.payload;
    assert.equal(p.schema_version,schema);
    assert.equal(p.run_id,run);
    assert.equal(p.seed,1);
    assert.equal(p.tick_rate_hz,20);
    this.anchors=p;
    assert.deepEqual(p.render_spec.coord_system.bounds,{min_x:-28000,min_y:-20000,max_x:47000,max_y:35000});
    await this.join();
    if (!save) {
      assert.equal(this.tick,0);
      assert.equal(this.state.world.phase,'intro');
    }
  }
  opportunity(action) {return this.state.world.opportunities.find(o=>o.action===action);}
  async command(action, extras={}, retry=false) {
    const o=this.opportunity(action);
    assert(o,`${action} unavailable at tick ${this.tick}: ${JSON.stringify(this.state.world.opportunities)}`);
    const p={client_cmd_id:`order-${this.seq+1}-${action}`,tick_target:this.tick+1,
      cmd:{type:'WORLD_NUDGE',payload:{action,day:o.day,room:o.room,opportunity_id:o.id,...extras}}};
    this.commands.push({p,bookmark:{tick:this.tick,hash:this.stepHash}});
    const reply=await this.wire('INPUT_COMMAND',p);
    assert.equal(reply[0].msg_type,'COMMAND_ACCEPTED',JSON.stringify(reply[0]));
    this.frame(reply[1]);
    if (retry) {
      const duplicate=await this.wire('INPUT_COMMAND',p);
      assert.deepEqual(duplicate,[reply[0]]);
      const conflict=await this.wire('INPUT_COMMAND',{...p,tick_target:this.tick+1});
      assert.equal(conflict[0].payload.reason,'ID_CONFLICT');
    }
  }
  async play() {await this.wire('VIEW_CONTROL',{hint:'PLAY'});}
  async advance(ticks=5) {
    const replies=await this.request(2,ticks*50);
    replies.forEach(e=>this.frame(e));
    return replies.length;
  }
  async until(condition, limit=13000) {
    const start=this.tick;
    while (!condition(this.state.world)) {
      const n=await this.advance();
      assert(n && this.tick-start<limit,`Stall at ${this.tick} ${JSON.stringify(this.state.world)}`);
    }
  }
  async seek(bookmark,head) {
    assert.equal((await this.wire('REPLAY_BEGIN',{run_id:run,start_tick:0,end_tick:head+1,delivery:'ARTIFACTS'}))[0].msg_type,'REPLAY_READY');
    const [ready]=await this.wire('REPLAY_SEEK',{tick:bookmark.tick,policy:'SNAPSHOT_THEN_DIFFS'});
    assert.equal(ready.msg_type,'REPLAY_READY');
    const pointer=ready.payload;
    const text=await this.request(4,pointer.artifacts_manifest_url);
    assert.equal(hash(text),pointer.manifest_sha256);
    const m=JSON.parse(text);
    const {render_spec,...anchors}=this.anchors;
    assert.deepEqual(m.render_spec,render_spec);
    assert.deepEqual(m.run_anchors,anchors);
    const base=pointer.artifacts_manifest_url.replace(/[^/]+$/,'');
    const verify=async ref=>{
      const data=await this.request(4,base+ref.rel_path);
      assert.equal(hash(data),m.integrity.records_sha256[ref.id]);
      this.frame(JSON.parse(data));
    };
    await verify(m.snapshots[m.available_start_tick]);
    while (this.tick<bookmark.tick) await verify(m.diffs.diffs_by_from_tick[this.tick]);
    assert.equal(this.stepHash,bookmark.hash);
    assert.equal(m.step_hash,bookmark.hash);
    await this.join();
    assert.equal(this.stepHash,bookmark.hash);
  }
}
const at = seconds => Math.round(seconds*20);
async function opening(d, extra) {
  await d.play();
  let optional=extra;
  const approved=reference && Object.values(reference.truck_cases).find(t=>t.dispatch_at_presentation_tick===(extra??null));
  let sawBoundary=false;
  const inventory=(state,boundary)=>{
    const location={delivered:"logistics",rack:"output",shelf:"intake",truck:"truck"};
    const expected=approved[boundary+"_inventory"].map(x=>[x.id,location[x.owner]]);
    assert.deepEqual(state.items.filter(x=>x.kind!=="card").map(x=>[x.id,x.location]),expected);
    assert.equal(state.world.truck.phase,approved["gate_at_"+boundary]);
  };
  while (d.state.world.phase==='intro') {
    const w=d.state.world,o=w.opportunities[0];
    if (approved && w.presentation_tick===approved.bell_tick) {inventory(d.state,"bell");sawBoundary=true;}
    if (optional===w.presentation_tick) {
      await d.command('dispatch',{load:4},true);
      optional=undefined;
    } else if (o && !o.id.endsWith('optional')) {
      const args={pickup:{},dispatch:{load:4},request_speed:{speed:'medium'}};
      await d.command(o.action,args[o.action]);
    } else {
      const targets=[optional,approved?.bell_tick].filter(t=>t!==undefined && t>w.presentation_tick);
      const amount=Math.min(5,...targets.map(t=>t-w.presentation_tick));
      assert(await d.advance(amount),`Opening stalled at ${w.presentation_tick}`);
    }
  }
  assert.equal(d.state.world.presentation_tick,7240);
  if (approved) {assert(sawBoundary);inventory(d.state,"blackout");}
  assert.equal(d.cues.length,96);
  for (let i=0;i<96;i++) {
    const e=d.cues[i],x=score.cues[i];
    assert.deepEqual([e.cue_id,e.speaker_label,e.presentation_tick,e.duration_ticks,hash(e.text)],
      [`d1.${String(i+1).padStart(3,'0')}`,x.speaker,x.at,x.duration,hash(x.text)]);
    if (reference) {
      const expected=reference.cues[i];
      assert.deepEqual([e.cue_id,e.speaker_label,e.presentation_tick,e.duration_ticks,hash(e.text)],
        [expected.cue_id,expected.speaker_label,expected.presentation_tick,expected.duration_ticks,expected.text_sha256]);
    }
  }
  const units=d.state.items.filter(i=>i.kind!=='card');
  const optionalStock=extra===at(311.45)?['intake','intake','intake','intake']:
    extra===at(314)?['intake','intake','intake','truck']:extra===at(336.7)?Array(4).fill('truck'):[];
  assert.deepEqual(units.map(i=>i.location),['logistics','logistics','output','intake',...optionalStock]);
  assert.equal(d.state.world.truck.phase,optionalStock.includes('truck')?'docked':'free');
  assert.equal(d.state.world.bells[0].clean_total,3);
  assert(d.state.items.filter(i=>i.kind==='card').every(i=>i.owner_id===i.holder_id));
  console.log('Opening',extra??'none',d.tick,d.stepHash,units.map(i=>[i.number,i.location]));
}
async function work(d, posting, ruling) {
  const next=day=>d.command('next_morning',{to_day:day});
  const appoint=async security=>{
    await d.command('ack_quota');
    const o=d.opportunity('appoint');
    const bad={client_cmd_id:'bad-room-'+d.tick,tick_target:d.tick+1,cmd:{type:'WORLD_NUDGE',
      payload:{action:'appoint',day:o.day,room:'security',opportunity_id:o.id,security}}};
    assert.equal((await d.wire('INPUT_COMMAND',bad))[0].msg_type,'COMMAND_REJECTED');
    await d.command('appoint',{security},true);
  };
  await next(2);
  assert.deepEqual(d.state.world.quota,{clean_total:3,shifts_left:6,target:60});
  const morning={tick:d.tick,hash:d.stepHash};
  await appoint(posting);
  if (posting==='LIMEN') {
    const early=process.argv.includes("--early-high");
    if (early) {
      await d.until(()=>!!d.opportunity("request_speed"),2000);
      await d.command("request_speed",{speed:"high"});
    }
    await d.until(()=>!!d.opportunity('pickup'),5000);
    assert.equal(d.state.world.quota.clean_total,4);
    assert.equal(d.state.agents.find(a=>a.id==='max').room,'logistics');
    await d.command('pickup');
    await d.until(()=>!!d.opportunity('rule'),250);
    await d.command('rule',{choice:ruling},true);
    if (!early) {
      await d.until(w=>w.speed.actual==='medium',1000);
      await d.command('request_speed',{speed:'high'});
    }
    await d.until(w=>w.speed.actual==='high',1200);
  } else {
    await d.until(w=>w.nicknames.includes('Tortoise'),2000);
    await d.command('ring');
    await d.until(()=>!!d.opportunity('inspect'),1000);
    await d.command('inspect',{post:'wash'});
    await d.until(()=>!!d.opportunity('ring'),1500);
    await d.command('ring');
    await d.until(()=>!!d.opportunity('reassign'),1000);
    await d.command('reassign',{nickname:'Tortoise',post:'wash'});
    await d.until(()=>d.state.agents.find(a=>a.id==='sam').post==='wash',1850);
  }
  await d.until(w=>w.phase==='checkout',6100);
  const d2bell={tick:d.tick,hash:d.stepHash};
  if (d.opportunity('checkout_rule')) await d.command('checkout_rule',{choice:'check_id'});
  await d.until(()=>!!d.opportunity('next_morning'),1000);
  await next(3);
  await appoint(posting);
  if (process.argv.includes("--day3-truck")) {
    await d.until(w=>w.shift_tick>=80 && !!d.opportunity("dispatch"),260);
    await d.command("dispatch",{load:4});
  }
  await d.until(w=>w.phase==='complete',6300);
  assert.deepEqual(d.state.world.bells.map(b=>b.day),[1,2,3]);
  assert.equal(await d.advance(),0);
  console.log(posting,ruling,d.tick,d.stepHash,'bell reports',JSON.stringify(d.state.world.bells));
  console.log('Selected events',JSON.stringify([...d.events.values()].filter(e=>
    ['call.ringing','card.checked','card.returned','reader.ready','drive.switched','reassign.arrived'].includes(e.kind))));
  const save=await d.request(5,null);
  const damaged={...save,head:save.head+1};
  assert((await d.host(6,{...pins,save:damaged})).error);
  await d.boot(save);
  assert.equal(d.stepHash,save.step_hash);
  await d.seek(d2bell,save.head);
  await d.seek(morning,save.head);
  await d.play();
  await d.until(w=>w.phase==='complete',13500);
  assert.equal(d.stepHash,save.step_hash);
  console.log('Verified restore, replay artifacts and unchanged branch',d.frames,'frames');
  await d.seek(morning,save.head);
  const beforeBranch=await d.request(5,null);
  assert.equal(beforeBranch.head,save.head);
  await appoint(posting==="LIMEN" ? "STILETTO" : "LIMEN");
  const branch=await d.request(5,null);
  assert.equal(branch.head,morning.tick+2);
  assert(branch.head<save.head);
  const original=new Driver(native(),await wasm());
  try {
    await original.boot(save);
    assert.equal(original.stepHash,save.step_hash);
  } finally {original.native.close();}
  console.log('Verified changed appointment on a separate copy');
}
async function main() {
  const take=process.argv[2]??'314';
  const extra=take==='none'?undefined:at(Number(take));
  const n=native();
  try {
    const d=new Driver(n,await wasm());
    assert((await d.host(6,{...pins,schema_version:'loopforge_campaign_1',save:null})).error);
    assert.deepEqual(await d.request(6,{...pins,save:null}),pins);
    assert.equal((await d.wire('VIEWER_HELLO',{...hello,supported_schema_versions:['loopforge_campaign_1']}))[0].msg_type,'ERROR');
    await d.boot(null);
    const originalHash=d.stepHash;
    const recovered=await d.wire("DESYNC_REPORT",{tick:0,issue:"EXTERNAL_HASH_MISMATCH"});
    assert.equal(recovered[0].msg_type,"DESYNC_CONFIRMED");
    d.frame(recovered[1]);
    assert.equal(d.stepHash,originalHash);
    await d.request(3,{tick:d.tick,hash:d.stepHash});
    await opening(d,extra);
    if (process.argv[3]) await work(d,process.argv[3],process.argv[4]??'protocol_important');
    console.log('Verified',d.frames,'native/Wasm frames');
  } finally {n.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

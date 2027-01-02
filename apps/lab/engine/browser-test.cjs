// Cold hydration, ordinary entry, dev pause, existing save and in-place resume.
const assert = require("node:assert/strict");
const {readFile} = require("node:fs/promises");
const {join} = require("node:path");
const {ordinaryEntry, canonicalPlayback} = require("./days-browser.cjs");

async function earlierJournal() {
  const bytes = await readFile(join(__dirname,"../public/loopforge-engine/kernel.wasm"));
  const {instance} = await WebAssembly.instantiate(bytes);
  const wasm = instance.exports;
  function exchange(op,value) {
    const encoded = Buffer.from(JSON.stringify(value));
    const input = wasm.input(encoded.length);
    new Uint8Array(wasm.memory.buffer,input,encoded.length).set(encoded);
    const length = wasm.exchange(op);
    const result = JSON.parse(Buffer.from(wasm.memory.buffer,wasm.output(),length).toString());
    assert.equal(result.error,undefined);
    return result.value;
  }
  // Boot the commissioned days episode (op 6); the ordinary op-0 boot was retired.
  exchange(6,{run:"96fa2a2f-80d2-4294-9352-dd6dd1c13f95",profile:"days-1-3",
    schema_version:"loopforge_days_1_3_1",preset:"days-1-3/v1",content:"days-1-3/v1",seed:1,save:null});
  return JSON.stringify(exchange(5,null));
}

earlierJournal().then(earlierSave => ordinaryEntry({width:390,full:false,earlierSave}))
  .then(async report => console.log(JSON.stringify({ordinary: report, canonical: await canonicalPlayback()})))
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  });

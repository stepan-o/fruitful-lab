import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function makeVerifier(env, send) {
  const run = env.BLOOM_SHOP_CAMPAIGN_QA_RUN;
  assert.match(run || "", /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  const prod = env.BLOOM_SHOP_GA_MEASUREMENT_ID, qa = env.BLOOM_SHOP_QA_GA_MEASUREMENT_ID;
  assert.match(prod || "", /^G-[A-Z0-9]+$/);
  const counted = Boolean(qa);
  if (counted) { assert.match(qa, /^G-[A-Z0-9]+$/); assert.notEqual(qa, prod); assert(env.BLOOM_SHOP_QA_GA_API_SECRET); }
  assert(env.BLOOM_SHOP_GA_API_SECRET && env.BLOOM_SHOP_PINTEREST_TOKEN);
  assert.match(env.BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID || "", /^\d+$/);
  const calls = { google:0, pinterest:0, qa:0 }, clientId = "729155012.1870001200";
  async function google(path,id,secret,payload) {
    const url = new URL(path,"https://www.google-analytics.com");
    // Never send a synthetic purchase into the production revenue property.
    if (path === "/mp/collect") assert(id === qa && id !== prod);
    url.searchParams.set("measurement_id",id); url.searchParams.set("api_secret",secret);
    const r = await send(url,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)});
    assert(r.ok, "Google did not accept verification");
    if (path.startsWith("/debug")) {
      const {validationMessages} = await r.json();
      if (validationMessages?.length) console.error("GA validation fields", validationMessages.map(x=>[x.fieldPath,x.validationCode]));
      assert.deepEqual(validationMessages, []);
    }
  }
  async function measure(target, options) {
    const body = JSON.parse(options.body);
    if (target.hostname === "www.google-analytics.com") {
      const e = body.events[0]; assert.equal(e.name,"purchase"); assert.equal(e.params.transaction_id,run);
      assert.equal(e.params.value,10.53); assert.equal(e.params.currency,"USD"); assert.equal(e.params.tax,0);
      await google("/debug/mp/collect",prod,env.BLOOM_SHOP_GA_API_SECRET,{...body,validation_behavior:"ENFORCE_RECOMMENDATIONS"});
      calls.google++;
      if (counted) {
        e.params.debug_mode = 1;
        await google("/mp/collect",qa,env.BLOOM_SHOP_QA_GA_API_SECRET,body); calls.qa++;
      }
      return new Response(null,{status:204});
    }
    assert.equal(target.hostname,"api.pinterest.com");
    const p = body.data[0]; assert.equal(p.event_id,run); assert.equal(p.custom_data.value,"10.53"); assert.equal(p.custom_data.currency,"USD");
    assert.equal(p.user_data.em[0],createHash("sha256").update("buyer@example.com").digest("hex"));
    const r = await send("https://api.pinterest.com/v5/ad_accounts/"+env.BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID+"/events?test=true",{
      method:"POST",headers:{authorization:"Bearer "+env.BLOOM_SHOP_PINTEREST_TOKEN,"content-type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
    if (!r.ok) console.error("Pinterest test response status",r.status);
    assert(r.ok); const result = await r.json();
    assert.equal(result.num_events_received,1); assert.equal(result.num_events_processed,1);
    calls.pinterest++; return Response.json({num_events_received:1,num_events_processed:1});
  }
  return {orderId:run,clientId,measure,verify() {
    assert.deepEqual(calls,{google:1,pinterest:1,qa:counted?1:0});
    console.log("Shop verification",JSON.stringify({orderId:run,usd:"10.53",duplicateWebhooks:2,googleValidated:calls.google,pinterestTestProcessed:calls.pinterest,googleQaSubmitted:calls.qa}));
  }};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.env.BLOOM_SHOP_CAMPAIGN_QA_RUN) {
  const r = spawnSync(process.execPath,["--test","--test-name-pattern=isolated vendor purchase verification","commerce-tests/shop.test.mjs"],
    {env:{...process.env,BW_VENDOR_CHECK:"true"},stdio:"inherit"});
  process.exitCode = r.status ?? 1;
}

// A release can request an isolated provider check without changing project settings.
// Only an explicit trailer on the production deployment's actual commit enables it.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href &&
    process.env.CF_PAGES === "1" && process.env.CF_PAGES_BRANCH === "codex/bloom-whispers-design-pass" &&
    /^[0-9a-f]{40}$/.test(process.env.CF_PAGES_COMMIT_SHA || "")) {
  const message=execFileSync("git",["show","-s","--format=%B",process.env.CF_PAGES_COMMIT_SHA],{encoding:"utf8"});
  if(/^Verify-Pinterest-Test: regional-purchase$/m.test(message)){
    const r=spawnSync(process.execPath,["--test","--test-name-pattern=isolated regional Pinterest vendor check","commerce-tests/shop.test.mjs"],
      {env:{...process.env,BW_REGIONAL_PIN_TEST:"1",BW_REGIONAL_PIN_PROOF:"1"},stdio:"inherit"});
    if(r.status!==0)process.exitCode=r.status??1;
  }
}

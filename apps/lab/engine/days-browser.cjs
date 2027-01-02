// Exercise the ordinary factory entrance. Browser observers only read public
// frames and journals. Every game input comes from a visible player control.
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const {mkdir, writeFile} = require("node:fs/promises");
const path = require("node:path");
const {chromium} = require(process.env.LOOPFORGE_PLAYWRIGHT || "playwright");

const savesKey = "loopforge.campaign.slots.1";
const canonical = value => {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).sort().map(key =>
    JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  return JSON.stringify(value);
};
const digest = value => createHash("sha256").update(canonical(value)).digest("hex");

async function ordinaryEntry({
  base = process.env.LOOPFORGE_URL || "http://127.0.0.1:3204",
  width = 1366, evidence, full = true, earlierSave, posting = "LIMEN", ruling = "Protocol is important", comparisons = true,
} = {}) {
  const route = new URL("/stepanoskin/loopforge/play", base).href;
  assert(["127.0.0.1", "localhost"].includes(new URL(route).hostname), "Use the local review host");
  const phone = width <= 600;
  const viewport = {width, height: width === 320 ? 693 : phone ? 844 : 768};
  const out = evidence ? path.resolve(evidence, String(width)) : null;
  if (out) await mkdir(out, {recursive:true});
  const report = {route, viewport, posting, ruling, pictures:[], checks:[]};
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--no-sandbox"],
  });
  const errors = [], failed = [];
  let page;
  try {
    if (!full) {
      const landing = await browser.newPage({viewport});
      await landing.goto(new URL("/stepanoskin/loopforge", base).href,{waitUntil:"domcontentloaded",timeout:120000});
      const [recording] = await Promise.all([
        landing.waitForResponse(r => new URL(r.url()).pathname === "/loopforge-design/music-audition/long-form/menu.mp3"),
        landing.waitForURL(route),
        landing.getByRole("link",{name:/Enter the factory/i}).click(),
      ]);
      assert(recording.ok(),"The landing click carries activation into the existing menu score");
      await landing.close();
      const staticPage = await browser.newPage({viewport, javaScriptEnabled:false});
      await staticPage.goto(route, {waitUntil:"domcontentloaded", timeout:120000});
      const button = staticPage.getByRole("button", {name:/^Enter factory/});
      await button.waitFor();
      assert(await button.isDisabled(), "The server-rendered button waits for hydration");
      await staticPage.close();
    }
    const context = await browser.newContext({viewport,hasTouch:phone,isMobile:phone,deviceScaleFactor:1});
    await context.addInitScript(() => {
      const observations = {first:null, last:null, seeks:[], workers:0, cues:{}, transitionErrors:[]};
      window.campaignObservations = observations;
      const Worker = window.Worker;
      window.Worker = class extends Worker {
        constructor(...args) {
          super(...args);
          observations.workers++;
          this.addEventListener("message", ({data}) => {
            if (data.type !== "view") return;
            const {frame, rate} = data;
            observations.first ??= frame;
            observations.last = {frame, rate};
            if (data.seeked) observations.seeks.push({tick:frame.tick, hash:frame.hash, paused:data.paused});
            for (const cue of frame.state.world.captions) {
              observations.cues[cue.cue_id] ??= [cue.speaker_label, cue.presentation_tick, cue.duration_ticks];
            }
          });
        }
      };
      new MutationObserver(() => {
        const pending = document.querySelector("[data-pending-day]");
        if (pending && (pending.hasAttribute("data-day") || pending.querySelector("main[data-opening]")))
          observations.transitionErrors.push([pending.dataset.pendingDay, pending.dataset.day]);
      }).observe(document, {subtree:true,childList:true,attributes:true,attributeFilter:["data-day","data-pending-day"]});
    });
    if (earlierSave) await context.addInitScript(save => {
      sessionStorage.setItem("loopforge.kernel.journal.1",save);
    },earlierSave);
    page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    page.on("requestfailed", request => {
      if (request.failure()?.errorText !== "net::ERR_ABORTED") failed.push(new URL(request.url()).pathname);
    });
    page.setDefaultTimeout(45000);
    await page.goto(route,{waitUntil:"domcontentloaded",timeout:120000});
    assert.equal(page.url(),route);
    const b = name => page.getByRole("button",{name,exact:typeof name==="string"});
    const day = (number, phase) => page.locator(`[data-day="${number}"]${phase ? `[data-phase="${phase}"]` : ""}`);
    const current = () => page.evaluate(() => window.campaignObservations.last.frame);
    const journal = () => page.evaluate(key => JSON.parse(sessionStorage.getItem(key) ?? "[]"),savesKey);
    async function press(name, keyboard = false) {
      const target = b(name);
      if (keyboard) {
        await target.focus();
        assert(await target.evaluate(element => element === document.activeElement));
        await page.keyboard.press("Enter");
      } else if (phone) await target.tap();
      else await target.click();
    }
    async function at(tick, clock = "presentation") {
      await page.locator("main[data-opening]").evaluate(el => el.scrollIntoView({block:"start"}));
      await page.waitForFunction(({tick,clock}) => {
        const scene = document.querySelector("main[data-opening]");
        return Number(scene?.dataset[clock + "Tick"]) >= tick;
      },{tick,clock},{timeout:240000});
    }
    async function picture(name) {
      if (!out) return;
      await page.locator("canvas[data-painted]").waitFor();
      await page.locator("main[data-opening]").evaluate(el => {
        el.closest("[data-schema]").scrollTop = 0;
      });
      const frame = await current();
      assert.equal(digest(frame.state),frame.hash,"The observed frame independently hashes");
      assert.equal(await page.evaluate(() => window.campaignObservations.last.rate),1,"Captures use the 1× player");
      assert.equal(await page.locator("canvas[data-painted]").evaluate(c => c.width > 300),true);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const file = path.join(out,name+".png");
      await page.screenshot({path:file,animations:"disabled"});
      report.pictures.push({file,tick:frame.tick,hash:frame.hash,shot:frame.state.world.shot?.label,
        presentation:frame.state.world.presentation_tick,shift:frame.state.world.shift_tick});
    }
    async function menu() {
      await press("Main menu");
      await b(/^Resume shift/).waitFor();
      await page.waitForFunction(() => !Array.from(document.querySelectorAll("button")).find(e =>
        e.textContent.startsWith("Resume shift"))?.disabled);
    }
    async function comparison(point, label) {
      await menu();
      await page.getByText("Saved shifts and comparisons",{exact:true}).click();
      await page.getByLabel("Replay from",{exact:true}).selectOption(point);
      await page.getByLabel("Comparison name",{exact:true}).fill(label);
      await press("Open comparison", !phone);
    }

    if (earlierSave) await page.getByText(/progress from the previous factory layout/).waitFor();
    if (!full) {
      const preferences = page.getByRole("switch",{name:"Dev mode",exact:true});
      if (phone) await preferences.tap(); else await preferences.click();
      assert(await preferences.isChecked());
    }
    assert.equal(await b("Days 1–3 playtest").count(),0);
    assert.equal(await b("Start playtest").count(),0);
    assert.equal(await b("2nd day").count(),0);
    await press(/^Enter factory/);
    await day(1,"intro").waitFor();
    await page.locator('canvas[data-painted="true"]').waitFor();
    const first = await page.evaluate(() => window.campaignObservations.first);
    assert.equal(first.tick,0);
    assert.equal(first.state.world.shot.label,"Front yard · the morning walk");
    assert.equal(first.state.world.shot.targets.length,10);
    assert.equal(digest(first.state),first.hash);
    assert.equal(await page.evaluate(() => window.campaignObservations.workers),1);
    await picture("01-yard");
    report.checks.push("One hydrated Enter factory gesture reaches the verified compact yard at tick zero.");

    if (!full) {
      await b("Play").waitFor();
      assert.equal((await current()).tick,0,"Dev mode starts paused");
      await press("Play",true);
      await at(8);
      await menu();
      const menuTick = (await current()).tick;
      await press(/^Resume shift/,true);
      await day(1,"intro").waitFor();
      await b("Play").waitFor();
      assert.equal((await current()).tick,menuTick,"Dev mode resumes paused in the same session");
      assert.equal(await page.evaluate(() => window.campaignObservations.workers),1);
      await press("Rewind 10 seconds",true);
      await page.waitForFunction(() => window.campaignObservations.seeks.at(-1)?.tick === 0);
      await day(1,"intro").waitFor();
      assert.equal((await current()).hash,first.hash);
      await press("Forward 10 seconds");
      await page.waitForFunction(() => window.campaignObservations.seeks.at(-1)?.tick === 200);
      await day(1,"intro").waitFor();
      const afterSeek = await current();
      assert.equal(digest(afterSeek.state),afterSeek.hash);
      await press("0.5× speed");
      assert.equal(await b("0.5× speed").getAttribute("aria-pressed"),"true");
      report.checks.push("Dev mode stays paused on entry and resume. Main menu keeps the same worker. Ordinary rewind and forward independently hash at the requested ticks.");
      if (earlierSave) {
        assert.equal(await page.evaluate(() => sessionStorage.getItem("loopforge.kernel.journal.1")),earlierSave);
        report.checks.push("The ordinary menu identifies a real earlier-layout Rust journal and preserves its bytes when opening a revised shift.");
      }
      assert.deepEqual(errors,[]);
      return report;
    }

    await at(380);
    await picture("02-register");
    await at(668);
    await picture("03-card");
    await b("Pick up call").waitFor({timeout:160000});
    await picture("04-intercom");
    await press("Pick up call");
    await press("Dispatch four-brain truck",!phone);
    await at(1845);
    await picture("05-truck");
    assert.equal((await current()).state.items.filter(item=>item.location==="truck").length,4);
    await b("Pick up call").waitFor({timeout:180000});
    await picture("06-second-receiver");
    await press("Pick up call");
    await press("Request Medium");
    await at(4880);
    await picture("07-drive");
    await at(5450);
    await picture("08-raised-die");
    await at(6101);
    await picture("09-boom");
    await at(6280);
    await press("New truck");
    await b("Start Day 2").waitFor({timeout:95000});
    await page.getByText("Day 1 · Shift out",{exact:true}).waitFor();
    await page.getByRole("heading",{name:"Day 1 bell",exact:true}).waitFor();
    await press("Start Day 2");
    await day(2,"morning").waitFor();
    assert.deepEqual(await page.evaluate(() => window.campaignObservations.transitionErrors),[]);
    const morning = await current();
    assert.equal(morning.state.world.quota.clean_total,3);
    assert.equal(morning.state.items.filter(item => item.kind !== "card").length,8);
    const carried = morning.state.items.find(item => item.number === 8);
    assert.equal(carried.truck_id,"truck-2");
    assert.equal(carried.location,"truck");
    report.carriedTray = {id:carried.id,location:carried.location,truck:carried.truck_id};
    const cues = await page.evaluate(() => window.campaignObservations.cues);
    const score = require("./content/days-one-score.json").cues;
    assert.deepEqual(Object.entries(cues),score.map((cue,index) => [
      `d1.${String(index+1).padStart(3,"0")}`,[cue.speaker,cue.at,cue.duration],
    ]));
    await press("Acknowledge quota");
    await press(`Post ${posting} at Security`,!phone);
    await day(2,"working").waitFor();

    if (posting === "LIMEN") {
      await b("Pick up call").waitFor({timeout:190000});
      assert.equal((await current()).state.world.quota.clean_total,4);
      await picture("10-day2-call");
      await press("Pick up call");
      await b(ruling).waitFor();
      await press(ruling,!phone);
      await b("Request High").waitFor();
      await picture("11-day2-conveyor");
      await press("Request High");
    } else {
      await press("Security · STILETTO");
      await picture("10-day2-security");
      await press("Conveyor · LIMEN");
      await b("Ring LIMEN").waitFor();
      await press("Ring LIMEN");
      const inspection = page.getByRole("combobox",{name:"Inspection post",exact:true});
      await inspection.selectOption("press");
      assert.equal(await inspection.inputValue(),"press");
      await press("Request inspection",!phone);
      await page.getByText(/Inspect · Press ·/i).waitFor();
      await picture("11-day2-conveyor");
      await press("Ring LIMEN");
      const nickname = page.getByRole("combobox",{name:"Shift nickname",exact:true});
      await nickname.selectOption("Tortoise");
      assert.equal(await nickname.inputValue(),"Tortoise");
      const destination = page.getByRole("combobox",{name:"Destination post",exact:true});
      await destination.selectOption("drive");
      assert.equal(await destination.inputValue(),"drive");
      await press("Send reassignment");
      await page.getByText(/Reassign · Drive ·/i).waitFor();
      report.checks.push("Selected Press, Tortoise and Drive with exactly associated labels. Rust accepted both requests.");
    }

    await page.getByRole("heading",{name:"Day 2 bell",exact:true}).waitFor({timeout:390000});
    if (await b("Check supervisor ID").count()) await press("Check supervisor ID");
    await press("Start Day 3");
    await day(3,"morning").waitFor();
    assert.deepEqual(await page.evaluate(() => window.campaignObservations.transitionErrors),[]);
    await press("Acknowledge quota");
    await press(`Post ${posting} at Security`);
    await day(3,"working").waitFor();
    if (posting === "LIMEN") {
      const choice = (await current()).state.world;
      const admitted = {"Lift the bar":"lift_bar","Protocol is important":"protocol_important","Protocol is paramount":"protocol_paramount"}[ruling];
      if (choice.opportunities.some(opportunity => opportunity.action === "rule")) await press(ruling);
      else assert.equal(choice.admission_policy,admitted,"Day 3 applies the retained Day 2 ruling");
    }
    await press("New truck");
    await day(3,"complete").waitFor({timeout:390000});
    await page.getByRole("heading",{name:"Day 3 bell",exact:true}).waitFor();
    const final = await current();
    assert.deepEqual(final.state.world.bells.map(bell => bell.day),[1,2,3]);
    assert.equal(digest(final.state),final.hash);
    report.bells = final.state.world.bells;
    report.final = {tick:final.tick,hash:final.hash};
    report.checks.push("Both day transitions hid the prior verified day while pending. Day 2 and Day 3 bells appeared in the ordinary player.");

    if (comparisons && posting === "LIMEN") {
      await comparison("ruling","Lift comparison");
      await day(2,"working").waitFor();
      const alt = ruling === "Lift the bar" ? "Protocol is paramount" : "Lift the bar";
      const seeks = await page.evaluate(() => window.campaignObservations.seeks);
      assert(seeks.at(-1).paused);
      await press(alt,true);
      await page.waitForFunction(ruling => window.campaignObservations.last.frame.state.world.call.ruling === ruling,
        alt === "Lift the bar" ? "lift_bar" : "protocol_paramount");
      await menu();
      await page.getByText("Saved shifts and comparisons",{exact:true}).click();
      await page.getByLabel("Saved shift",{exact:true}).selectOption({label:(await journal()).find(slot => slot.label === "Baseline").label + " · tick " + final.tick});
      await page.getByLabel("Replay from",{exact:true}).selectOption("morning2");
      await page.getByLabel("Comparison name",{exact:true}).fill("Wash +1");
      await press("Open comparison",true);
      await press("Acknowledge quota");
      await page.getByText("Morning tuning",{exact:true}).click();
      const wash = page.getByRole("spinbutton",{name:"Wash work (ticks)",exact:true});
      const previous = Number(await wash.inputValue());
      await wash.fill(String(previous+1));
      await press("Post LIMEN at Security");
      await page.waitForFunction(({key,previous}) => JSON.parse(sessionStorage.getItem(key) ?? "[]").some(slot =>
        slot.label === "Wash +1" && slot.journal.tuning.values.wash_ticks === previous + 1),{key:savesKey,previous});
      const slots = await journal();
      const source = slots.find(slot => slot.label === "Baseline");
      const branch = slots.find(slot => slot.label === "Wash +1");
      assert.equal(source.journal.step_hash,final.hash);
      assert.equal(source.journal.cursor,final.tick);
      const effective = branch.journal.tuning.values;
      assert.deepEqual(effective,{...source.journal.tuning.values,wash_ticks:previous+1});
      await menu();
      await page.getByText("Saved shifts and comparisons",{exact:true}).click();
      await page.getByLabel("Saved shift",{exact:true}).selectOption(source.slot_id);
      await press(/^Resume shift/,true);
      await day(3,"complete").waitFor();
      assert.equal((await current()).hash,final.hash);
      report.checks.push("Changed the recorded Day 2 ruling with keyboard input, branched Day 2 morning with one changed Rust tuning field, and restored the original Day 3 bell hash.");
      report.comparison = {washBefore:previous,washAfter:previous+1,original:final.hash};
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(failed,[]);
    return report;
  } catch (error) {
    if (page && out) await page.screenshot({path:path.join(out,"failure.png")}).catch(() => {});
    if (page) {
      const snapshot = await page.evaluate(() => window.campaignObservations?.last?.frame).catch(() => null);
      if (snapshot) report.failure = {tick:snapshot.tick,day:snapshot.state.world.day,phase:snapshot.state.world.phase,
        shift:snapshot.state.world.shift_tick,presentation:snapshot.state.world.presentation_tick,opportunities:snapshot.state.world.opportunities};
    }
    throw error;
  } finally {
    report.pageErrors = errors;
    report.failedRequests = failed;
    if (out) await writeFile(path.join(out,"review.json"),JSON.stringify(report,null,2)+"\n");
    await browser.close();
  }
}

// The unified design playback must paint one verified frame across every presentation:
// switching view or mode may never change the run (KVP presentation stays outside state).
async function canonicalPlayback({
  base = process.env.LOOPFORGE_URL || "http://127.0.0.1:3204",
  width = 1366,
} = {}) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--no-sandbox"],
  });
  const errors = [];
  try {
    const page = await browser.newPage({viewport: {width, height: 900}});
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(new URL("/stepanoskin/loopforge/design/playback", base).href, {waitUntil: "domcontentloaded", timeout: 120000});
    await page.getByRole("button", {name: /Enter factory/}).click();
    await page.waitForSelector("[data-step-hash]", {timeout: 60000});
    const hashes = {};
    for (const view of ["overhead", "plan", "conveyor", "classic", "studio", "art"]) {
      await page.getByRole("group", {name: "Floor presentation"}).getByRole("button", {name: view, exact: true}).click();
      await page.waitForTimeout(500);
      for (let i = 0; i < 6; i++) {
        await page.getByRole("button", {name: "Rewind 10 seconds"}).click();
        await page.waitForTimeout(100);
      }
      const pause = page.getByRole("button", {name: /Pause/});
      if (await pause.count()) await pause.first().click();
      await page.waitForTimeout(300);
      hashes[view] = await page.evaluate(() => document.querySelector("[data-step-hash]").getAttribute("data-step-hash"));
    }
    assert.equal(new Set(Object.values(hashes)).size, 1, "presentation toggle changed the verified frame");
    assert.equal(await page.evaluate(() => !!document.querySelector('section[aria-label="Operator controls"]')), false, "rehearsal must hide operator commands");
    await page.getByRole("group", {name: "Playback mode"}).getByRole("button", {name: "playthrough"}).click();
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => !!document.querySelector('section[aria-label="Operator controls"]')), true, "playthrough must restore operator commands");
    assert.deepEqual(errors, []);
    return {hash: hashes.art, views: Object.keys(hashes)};
  } finally {
    await browser.close();
  }
}

module.exports = {ordinaryEntry, canonicalPlayback};
if (require.main === module) {
  const [base,width="1366",evidence,posting="LIMEN"] = process.argv.slice(2);
  ordinaryEntry({base,width:Number(width),evidence,posting}).then(report => console.log(JSON.stringify(report))).catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}

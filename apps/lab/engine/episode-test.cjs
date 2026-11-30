// Play the eight actual orders and both staffing stages through the rendered UI.
// Only the transport moves time forward. The journal is read to wait for an
// acknowledged seek, never edited or injected.
const { chromium } = require(process.env.LOOPFORGE_PLAYWRIGHT || "playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: process.env.CHROMIUM_PATH
      ? [
          "--no-sandbox",
          "--disable-dev-shm-usage",
          "--disable-gpu",
          "--no-zygote",
          "--single-process",
          "--no-proxy-server",
        ]
      : ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1366, height: 800 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    // Capture verified seek completion independently of the journal and React.
    await page.addInitScript(() => {
      let serial = 0;
      const CampaignWorker = window.Worker;
      window.Worker = class extends CampaignWorker {
        constructor(...args) {
          super(...args);
          this.addEventListener("message", ({ data }) => {
            if (data.type !== "view" || !data.seeked) return;
            const { tick, hash, state } = data.frame;
            const w = state.world;
            window.lastCompletedCampaignSeek = {
              serial: ++serial,
              tick,
              hash,
              paused: data.paused,
              phase: w.phase,
              order: w.order?.station,
              confirmed: w.confirmed,
              lesson: w.floor?.lesson,
              held: w.floor?.held,
              status: w.floor?.status,
              closed: w.floor?.closed,
            };
          });
        }
      };
    });
    page.setDefaultTimeout(30000);
    await page.goto(
      (process.env.LOOPFORGE_URL || "http://127.0.0.1:3204") +
        "/stepanoskin/loopforge/play",
      { waitUntil: "domcontentloaded", timeout: 120000 },
    );
    const b = (name) =>
        page.getByRole("button", { name, exact: typeof name === "string" }),
      group = page.getByRole("group", { name: "Factory playback" });
    const control = (name) => group.getByRole("button", { name, exact: true });
    const save = () =>
      page.evaluate(() =>
        JSON.parse(sessionStorage.getItem("loopforge.kernel.journal.1")),
      );
    async function paused() {
      if (await control("Pause").isVisible()) await control("Pause").click();
      await control("Play").waitFor();
    }
    const completedSeek = () => page.evaluate(() => window.lastCompletedCampaignSeek);
    async function forwardUntil(target, matchesFrame, limit = 35) {
      await paused();
      for (let attempt = 0; attempt < limit; attempt++) {
        if (await target.isVisible()) return;
        const last = (await save())?.cursor ?? -1;
        const serial = (await completedSeek())?.serial ?? 0;
        await control("Forward 10 seconds").click();
        const timeout = 12000;
        const deadline = Date.now() + timeout;
        try {
          await page.waitForFunction(
            serial => window.lastCompletedCampaignSeek?.serial > serial,
            serial,
            { timeout },
          );
          const seek = await completedSeek();
          const saved = await save();
          assert.equal(saved?.cursor, seek.tick, "Saved cursor matches the verified seek");
          assert.equal(saved?.step_hash, seek.hash, "Saved hash matches the verified seek");
          assert.equal(seek.paused, true);
          // A successful seek at a hold can have the same cursor.
          if (matchesFrame(seek) || seek.order || seek.held || seek.tick <= last) {
            await target.waitFor({ timeout: Math.max(1, deadline - Date.now()) });
            console.log("Reached", String(target), JSON.stringify(seek));
            return;
          }
        } catch (cause) {
          const observed = {
            previousCursor: last,
            cursor: (await save())?.cursor,
            seek: await completedSeek(),
            rendered: (await page.locator("body").innerText()).slice(0, 1500),
            targetVisible: await target.isVisible(),
            focus: await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 400)),
          };
          throw Error("Did not reach " + target + " " + JSON.stringify(observed), { cause });
        }
      }
      throw Error("Did not reach " + target + " after " + JSON.stringify(await completedSeek()));
    }
    async function activate(name) {
      await control("Play").click();
      await b(name).click();
    }
    await b(/^Enter factory/).click();
    await b("Skip to Day 2").waitFor();
    await paused();
    const stations = ["Intake", "Wash", "Belt", "Forge"];
    const orders = [...stations, ...stations];
    for (const [i, station] of orders.entries()) {
      const name = new RegExp("^" + station + " ·");
      await forwardUntil(b(name), seek => seek.confirmed === i && seek.order === station);
      await activate(name);
    }
    await forwardUntil(b("Answer leadership"), seek => seek.phase === "console");
    const confirms = Object.values((await save()).inputs)
      .map(input => input.command)
      .filter(command => command.action === "confirm")
      .map(command => command.target);
    assert.deepEqual(confirms, orders, "All eight station confirmations were admitted");
    await activate("Answer leadership");
    await b("Receive the quota").click();
    await b("Acknowledge quota").click();
    await b(/^LIMEN/).click();
    await b("Commit assignment").click();
    const pairs = page.getByText(/Give each operator two stations/);
    await forwardUntil(pairs, seek => seek.lesson === "pairs");
    await control("Play").click();
    async function assign(ids) {
      for (const [i, id] of ids.entries()) {
        const station = ["Intake", "Wash", "Belt", "Forge"][i];
        await b(new RegExp("^" + id + "(?: |$)")).click();
        await b("Send " + id + " to " + station).click();
      }
    }
    await assign(["sam", "sam", "max", "max"]);
    const incident = b(/^Missing ID/);
    await forwardUntil(incident, seek => seek.status === "open");
    await control("Play").click();
    await incident.click();
    await b("Issue daily pass").click();
    await page.getByText(/Daily pass granted/).waitFor();
    await forwardUntil(page.getByText(/Assign a different operator/), seek => seek.lesson === "singles");
    await control("Play").click();
    await assign(["sam", "max", "jo", "kit"]);
    await forwardUntil(page.getByText(/More crew at the entrance/), seek => seek.lesson === "live");
    await control("Play").click();
    await b("Assign crew").click();
    await b(/^lou(?: |$)/).click();
    await page.getByLabel("Station", { exact: true }).selectOption("1");
    await b("Send lou to Wash").click();
    await forwardUntil(page.getByRole("heading", { name: "Shift closed" }), seek => seek.closed, 50);
    assert.equal(errors.length, 0, errors.join("\n"));
    console.log(
      "Played all eight Day One orders, staffed both Day Two tutorials, intervened in the card case and closed the live line on desktop.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

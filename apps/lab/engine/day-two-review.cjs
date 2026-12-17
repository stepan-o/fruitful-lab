// Reuse the ordinary factory entry for the recorded desktop and phone runs.
const path = require("node:path");
const {ordinaryEntry} = require("./days-browser.cjs");
const scenario = process.env.DAY_TWO_ROUTE;
ordinaryEntry({
  width:Number(process.env.DAY_TWO_WIDTH) || 1366,
  evidence:path.resolve(process.env.RUNNER_TEMP || ".", "day-two-evidence"),
  posting:scenario === "clear" ? "STILETTO" : "LIMEN",
  ruling:scenario === "custody" ? "Protocol is paramount" : "Protocol is important",
  comparisons:false,
}).then(report => console.log(JSON.stringify(report))).catch(error => {
  console.error(error);
  process.exitCode = 1;
});

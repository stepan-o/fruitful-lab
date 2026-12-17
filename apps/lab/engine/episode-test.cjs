// The ordinary desktop runs both bells, then changes one decision and one tuning field.
const {ordinaryEntry} = require("./days-browser.cjs");
ordinaryEntry({width:1366,evidence:process.env.RUNNER_TEMP}).then(report => console.log(JSON.stringify(report))).catch(error => {
  console.error(error);
  process.exitCode = 1;
});

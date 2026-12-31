import {execSync} from "node:child_process";
import path from "node:path";

// Single-source guard: every derived geometry/artifact must regenerate byte-identical
// from the canonical factory, so drift between design, engine and viewers fails CI.
const lab = path.resolve(__dirname, "..");
const run = (script: string) => execSync(`node ${script} --check`, {cwd: lab, stdio: "pipe"});

it("spatial modules regenerate from approved-factory.json", () => {
  run("scripts/loopforge-spatial-floor.mjs");
});

it("floor plan and SVG regenerate from approved-factory.json", () => {
  run("scripts/loopforge-floor-plan.mjs");
});

it("intro geometry regenerates from the canonical geometry and engine score", () => {
  run("scripts/intro-score.mjs");
});
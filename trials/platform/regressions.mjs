// The questions that passed under baseline and failed under a candidate, composed from experiment.
//   node trials/platform/regressions.mjs <candidate condition>
import { execFileSync } from "node:child_process";

const candidate = process.argv[2];
const args = { view: "selection", columns: ["baseline", candidate], baseline: "baseline", challenger: candidate, by: ["task"], measures: ["correct"], limit: 500 };
const command = ["ask", "platform", "experiment", JSON.stringify(args)];
console.log("$ bin/arc " + command.map((a) => (/^[\w@+.\/-]+$/.test(a) ? a : `'${a}'`)).join(" "));
const v = JSON.parse(execFileSync("bin/arc", command, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }));
const regressions = v.rows.filter((r) => r.comparison.correct.difference < 0).map((r) => r.task);
console.log(JSON.stringify({ regressions }, null, 2));

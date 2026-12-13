// Run the platform evaluation at baseline and one candidate pair, through bin/arc only.
//   node trials/platform/run.mjs <desk-ref> <core-ref> [--max-sessions N]
// ARC_DATA_DIR selects the home, synced first. Requirements come from the host
// environment: ARC_PLAYWRIGHT (browser), ARC_SPIKE_ROOT (spike), ARC_EVIDENCE_DATA (energyData).
import { execFileSync } from "node:child_process";

const [deskRef, coreRef, ...rest] = process.argv.slice(2);
if (!deskRef || !coreRef || !process.env.ARC_DATA_DIR) {
	console.error("usage: ARC_DATA_DIR=<home> node trials/platform/run.mjs <desk-ref> <core-ref> [--max-sessions N]");
	process.exit(2);
}
const cap = rest[0] === "--max-sessions" ? rest[1] : "100";
const arc = (...args) => execFileSync("bin/arc", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 26 });
const ask = (key, args) => JSON.parse(arc("ask", "platform", key, JSON.stringify(args)));
arc("sync");

const core = (await import("arc-object/src/core/world.ts")).REPO_ROOT;
const resolve = (repo, ref) => execFileSync("git", ["-C", repo, "rev-parse", "--verify", ref + "^{commit}"], { encoding: "utf8" }).trim();
const pair = { deskCommit: resolve(".", deskRef), coreCommit: resolve(core, coreRef) };
const candidate = `candidate@${pair.deskCommit.slice(0, 12)}+${pair.coreCommit.slice(0, 12)}`;
// The schedule also lists saved slots of earlier pairs. Grant only baseline and this pair.
const ids = ask("evaluationRun", { view: "schedule", pair })
	.filter((s) => s.condition === "baseline" || s.condition === candidate)
	.map((s) => s.id);
console.log(`$ bin/arc run platform <${ids.length} ids> --max-sessions ${cap} --desk-commit ${pair.deskCommit} --core-commit ${pair.coreCommit}`);
arc("run", "platform", ...ids, "--max-sessions", cap, "--desk-commit", pair.deskCommit, "--core-commit", pair.coreCommit);

const rows = ask("evaluationRun", { view: "list" }).filter((r) => r.condition === "baseline" || r.condition === candidate);
const cell = (r) => !r ? "-" : r.state === "completed" ? (r.status === "correct" ? "pass" : "FAIL") : r.state + (r.error ? ": " + r.error : "");
const questions = [...new Set(rows.map((r) => r.question))];
console.log(`\n| question | baseline | ${candidate} |\n|---|---|---|`);
for (const q of questions) {
	const [b, c] = ["baseline", candidate].map((name) => rows.find((r) => r.question === q && r.condition === name));
	console.log(`| ${q} | ${cell(b)} | ${cell(c)} |`);
}

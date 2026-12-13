import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, readFileSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { test } from "node:test";
import { ask } from "arc-object/src/core/ask.ts";
import { closeWorld } from "arc-object/src/core/world.ts";
import { checkRun } from "../src/evaluation/drivers/check.ts";
import { runOffline } from "../src/evaluation/offline.ts";
import { openEvaluator } from "../src/evaluation/open.ts";
import { derive } from "../src/evaluation/save.ts";
import { verify } from "../src/evaluation/verify.ts";

const git = (cwd: string, ...args: string[]) =>
	execFileSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], {
		cwd,
		encoding: "utf8",
	}).trim();

/** A repository with two commits. Each commit writes the given files. Returns both commit IDs. */
function repository(path: string, name: string, commits: Record<string, string>[]) {
	mkdirSync(path, { recursive: true });
	git(path, "init", "--quiet", "--initial-branch=main");
	const manifest = { name, version: "1.0.0", private: true };
	writeFileSync(join(path, "package.json"), JSON.stringify(manifest));
	writeFileSync(
		join(path, "package-lock.json"),
		JSON.stringify({ name, version: "1.0.0", lockfileVersion: 3, requires: true, packages: { "": manifest } }),
	);
	return commits.map((files, i) => {
		for (const [file, text] of Object.entries(files)) writeFileSync(join(path, file), text);
		git(path, "add", "-A");
		git(path, "commit", "--quiet", "-m", "commit " + (i + 1));
		return git(path, "rev-parse", "HEAD");
	});
}

function fixture() {
	const root = mkdtempSync(join(tmpdir(), "platform-check-"));
	const repos = join(root, "repos");
	const [core1, core2] = repository(join(repos, "core"), "core", [{ "lib.txt": "core one\n" }, { "lib.txt": "core two\n" }]);
	const [desk1, desk2] = repository(join(repos, "desk"), "desk", [{ state: "good\n" }, { state: "bad\n" }]);
	const defs = join(root, "universes/evaluations");
	mkdirSync(defs, { recursive: true });
	mkdirSync(join(root, "src"));
	// The verifier and the scorer are found beside the definitions, as in this repository.
	for (const path of ["src/desk", "src/evaluation", "keys"]) symlinkSync(resolve(path), join(root, path));
	const arc = "fixtureChecks";
	writeFileSync(
		join(defs, arc + ".json"),
		JSON.stringify({
			title: "Fixture checks",
			goal: "Does each check pass at a commit pair?",
			subject: "two fixture repositories",
			driver: "check",
			snapshot: {},
			scoring: "One point when the command exits 0.",
			check: {
				folders: { desk: "desk", core: "core" },
				install: "npm ci --offline --no-audit --no-fund && touch .installed",
				installTimeoutMs: 60000,
				prelude: "say() { echo \"said $1\"; }",
			},
			requirements: { browser: { env: "ARC_PLAYWRIGHT", description: "a Playwright module" } },
			questions: {
				state: { prompt: "The desk state is good.", command: 'say state; test "$(cat state)" = good', timeoutMs: 30000 },
				core: {
					prompt: "Both clones are installed side by side.",
					command: "test -f .installed && test -f ../core/.installed && cat ../core/lib.txt",
					timeoutMs: 30000,
				},
				slow: { prompt: "A command that outlives its timeout.", command: "echo started; sleep 30", timeoutMs: 500 },
				browser: { prompt: "Needs a browser.", command: "echo ran", timeoutMs: 30000, requires: ["browser"] },
			},
			references: Object.fromEntries(["state", "core", "slow", "browser"].map((q) => [q, { passed: true }])),
			conditions: {
				baseline: { driver: "check", deskCommit: desk1, coreCommit: core1 },
				candidate: { driver: "check", description: "Supplied by the grant" },
			},
		}),
	);
	const temp = join(root, "tmp");
	mkdirSync(temp);
	const host = { repositories: { desk: join(repos, "desk"), core: join(repos, "core") }, available: {}, tmp: temp };
	return { root, arc, temp, host, desk1, desk2, core1, core2 };
}

test("the check driver records pass, fail, timeout and unknown requirement, and removes its clones", { timeout: 120000 }, async (t) => {
	const { root, arc, temp, host, desk1, desk2, core1, core2 } = fixture();
	const world = openEvaluator(join(root, "data"), root);
	t.after(() => {
		closeWorld(world);
		rmSync(root, { recursive: true, force: true });
	});
	const read = (args: Record<string, any>, key = "evaluationRun") => {
		const r = ask(world, arc, key, args);
		assert.equal(r.status, "ok", r.receipt.error);
		return r.value as any;
	};
	// The open condition schedules nothing until a grant names its pair.
	assert.deepEqual([...new Set(read({ view: "schedule" }).map((s: any) => s.condition))], ["baseline"]);
	assert.deepEqual(read({}).open, ["candidate"]);
	const pair = { deskCommit: desk2, coreCommit: core2 };
	const slots = read({ view: "schedule", pair });
	const candidate = `candidate@${desk2.slice(0, 12)}+${core2.slice(0, 12)}`;
	assert.deepEqual([...new Set(slots.map((s: any) => s.condition))].sort(), ["baseline", candidate]);
	// A grant chooses IDs, never commands: an altered input is refused.
	await assert.rejects(
		runOffline(world, arc, ["eval-" + "0".repeat(32)], { pair, host }),
		/Cannot read|Unknown|Unauthorized/,
	);

	const results = await runOffline(world, arc, slots.map((s: any) => s.id), { pair, host, maxSessions: 100 });
	assert.deepEqual(readdirSync(temp), [], "clones are deleted when the run ends");
	const by = Object.fromEntries(
		slots.map((s: any, i: number) => [s.question + "/" + (s.condition === "baseline" ? "baseline" : "candidate"), { slot: s, result: results[i] }]),
	);
	const attempt = (key: string) => read({ id: by[key].slot.id, view: "attempt" });

	const good = attempt("state/baseline");
	assert.equal(good.state, "completed");
	assert.deepEqual(good.answer.parsed, { passed: true });
	assert.equal(good.exitCode, 0);
	assert.match(good.output, /said state/);
	assert.deepEqual(good.responses, []);
	assert.equal(good.requests, 0);
	assert.deepEqual(derive(good), { requests: 0, responses: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 });
	assert.equal(good.subject.driver, "check");
	assert.deepEqual([good.subject.sources.desk, good.subject.sources.core], [desk1, core1]);
	assert.equal(read({ id: by["state/baseline"].slot.id, view: "grade" }).value.status, "correct");

	const bad = attempt("state/candidate");
	assert.equal(bad.state, "completed");
	assert.deepEqual(bad.answer.parsed, { passed: false });
	assert.equal(bad.exitCode, 1);
	assert.equal(read({ id: by["state/candidate"].slot.id, view: "grade" }).value.status, "incorrect");

	assert.match(attempt("core/baseline").output, /core one/);
	assert.match(attempt("core/candidate").output, /core two/);
	// One clone per pair, reused across its questions.
	for (const side of ["baseline", "candidate"]) {
		const checkouts = ["state", "core", "slow"].map((q) => attempt(q + "/" + side).trace.actions[0]);
		assert.ok(checkouts.every((c: any) => c.name === "checkout" && c.result.ms === checkouts[0].result.ms));
	}

	const slow = attempt("slow/baseline");
	assert.equal(slow.state, "failed");
	assert.equal(slow.error, "Timed out after 500 ms");
	assert.equal(slow.exitCode, null);
	assert.match(slow.output, /started/);
	assert.ok(slow.elapsedMs < 10000);

	const browser = attempt("browser/candidate");
	assert.equal(browser.state, "unknown");
	assert.match(browser.error, /^Requires browser \(a Playwright module\)/);
	assert.deepEqual(browser.trace.actions, [], "an unknown requirement clones and runs nothing");
	assert.equal(by["browser/candidate"].result.state, "unknown");

	// Integrity: a check attempt is sealed, has zero usage and nothing to leak.
	const verdicts = Object.fromEntries(verify(world, arc).attempts.map((v) => [v.id, v]));
	const ok = verdicts[by["state/baseline"].slot.id];
	assert.deepEqual([ok.state, ok.usageKnown, ok.derived?.inputTokens], ["ok", true, 0]);

	// Regressions compose from experiment: by task, baseline against candidate, a negative difference in correct.
	const comparison = read(
		{ view: "selection", columns: ["baseline", candidate], baseline: "baseline", challenger: candidate, by: ["task"], measures: ["correct", "input"] },
		"experiment",
	);
	const regressions = comparison.rows.filter((r: any) => r.comparison.correct.difference < 0).map((r: any) => r.task);
	assert.deepEqual(regressions, ["state"]);
	const core = comparison.rows.find((r: any) => r.task === "core");
	assert.deepEqual([core.comparison.input.baseline, core.comparison.input.challenger], [0, 0]);

	// A failed checkout fails each attempt with the reason, and still leaves no clone behind.
	const broken = { deskCommit: "deadbeef", coreCommit: core1 };
	const failed = read({ view: "schedule", pair: broken, question: "state" }).filter((s: any) => s.condition !== "baseline");
	const [result] = await runOffline(world, arc, [failed[0].id], { pair: broken, host });
	assert.equal(result.state, "failed");
	assert.match(read({ id: failed[0].id, view: "attempt" }).error, /^Checkout desk deadbeef failed/);
	assert.deepEqual(readdirSync(temp), []);
});

test("an interrupted run removes its clones, and a killed run's clones are swept by the next", { timeout: 60000 }, async (t) => {
	const { root, arc, temp, host, desk1, core1 } = fixture();
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const definition = JSON.parse(readFileSync(join(root, "universes/evaluations", arc + ".json"), "utf8"));
	definition.questions.slow.timeoutMs = 60000;
	const child = (signal: NodeJS.Signals) => {
		const code = `
			import { checkRun } from ${JSON.stringify(resolve("src/evaluation/drivers/check.ts"))};
			const run = checkRun(${JSON.stringify(host)});
			await run.attempt({ id: "x", evaluation: "e", revision: "r", slot: { question: "slow", condition: "c", repeat: 1 } },
				${JSON.stringify(definition)}, ${JSON.stringify({ deskCommit: desk1, coreCommit: core1 })});`;
		const proc = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "--input-type=module", "-e", code], {
			stdio: "ignore",
		});
		return { proc, signal };
	};
	async function started() {
		for (let i = 0; i < 400; i++) {
			const [dir] = readdirSync(temp);
			if (dir && existsSync(join(temp, dir, "1", "desk", ".installed"))) return join(temp, dir);
			await delay(50);
		}
		throw new Error("The check never started");
	}

	const term = child("SIGTERM");
	const dir = await started();
	term.proc.kill("SIGTERM");
	await once(term.proc, "exit");
	assert.equal(existsSync(dir), false, "SIGTERM removes the run's clones");

	const killed = child("SIGKILL");
	const left = await started();
	killed.proc.kill("SIGKILL");
	await once(killed.proc, "exit");
	assert.equal(existsSync(left), true, "SIGKILL cannot clean up");
	const next = checkRun(host);
	assert.equal(existsSync(left), false, "the next run sweeps clones whose process is gone");
	next.close();
	assert.deepEqual(readdirSync(temp), []);
});

// One person, define to compare, in the desk. A fresh desk home, the scripted offline driver for
// Warehouse, and a small real `platform` run (baseline against eval-desk 5b6fd13 on main, the commit
// that added the platform evaluation) made first through bin/arc, the path an agent uses. Each step asserts the receipt
// of the ask or the run record behind it, and saves a screenshot.
//   ARC_PLAYWRIGHT=<playwright index.mjs> node trials/browser/journey.mjs [screenshot dir]
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const { chromium } = await import(process.env.ARC_PLAYWRIGHT || "playwright");
const shots = resolve(process.argv[2] || mkdtempSync(join(tmpdir(), "desk-journey-shots-")));
mkdirSync(shots, { recursive: true });
const dir = mkdtempSync(join(tmpdir(), "desk-journey-"));
const env = { ...process.env, ARC_DATA_DIR: dir };
const arc = (...args) => execFileSync("bin/arc", args, { env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 });
const ask = (target, key, args = {}) => JSON.parse(arc("ask", target, key, JSON.stringify(args)));
const file = JSON.parse(readFileSync("home.json", "utf8"));
file.populations = { evaluations: file.populations.evaluations };
writeFileSync(join(dir, "home.json"), JSON.stringify(file));
arc("sync", join(dir, "home.json"));

// The platform data the comparison step reads: two cheap questions at baseline and one candidate pair.
const rev = (repo, ref) => execFileSync("git", ["-C", repo, "rev-parse", ref + "^{commit}"], { encoding: "utf8" }).trim();
const pair = { deskCommit: rev(".", "5b6fd13"), coreCommit: rev(realpathSync("node_modules/arc-object"), "a44ed73") };
const candidate = `candidate@${pair.deskCommit.slice(0, 12)}+${pair.coreCommit.slice(0, 12)}`;
const slots = ask("platform", "evaluationRun", { view: "schedule", pair })
	.filter((s) => ["b1-old-paths", "b2-no-secrets", "b4-grid"].includes(s.question) && ["baseline", candidate].includes(s.condition));
assert.equal(slots.length, 6);
arc("run", "platform", ...slots.map((s) => s.id), "--max-sessions", "6", "--desk-commit", pair.deskCommit, "--core-commit", pair.coreCommit);
console.log("setup · platform", slots.length, "slots at baseline and", candidate);

const server = spawn("bin/arc", ["ui", "0"], { env });
let browser;
try {
	const url = String((await once(server.stdout, "data"))[0]).match(/http:\/\/127\.0\.0\.1:\d+/)[0];
	browser = await chromium.launch();
	const page = await browser.newPage({ viewport: { width: 1360, height: 960 } });
	page.setDefaultTimeout(15000);
	const errors = [];
	page.on("pageerror", (e) => errors.push(e.message));
	// Every backend call the page makes, with its answer: asks carry a receipt, runs a record.
	const calls = [];
	page.on("response", async (r) => {
		const path = new URL(r.url()).pathname;
		if (r.request().method() !== "POST" || !["/api/ask", "/api/run"].includes(path)) return;
		calls.push({ path, request: JSON.parse(r.request().postData()), answer: await r.json().catch(() => null) });
	});
	const receipt = (key, match = () => true) => {
		const call = calls.findLast((c) => c.path === "/api/ask" && c.request.key === key && match(c.request));
		assert.ok(call, "no ask of " + key);
		assert.equal(call.answer.receipt.status, "ok");
		assert.equal(call.answer.receipt.key, key);
		return call.answer;
	};
	let step = 0;
	const done = async (name, line) => {
		const path = join(shots, `${++step}-${name}.png`);
		await page.screenshot({ path });
		console.log(`${step} · ${name} · ${line}\n    ${path}`);
	};

	// 1. Open a definition: questions, driver and conditions, for platform and its check driver.
	await page.goto(url + "/#/desk/platform");
	await page.getByRole("button", { name: "Details" }).click();
	const definition = page.locator("[data-definition]");
	await definition.locator("[data-driver]").waitFor();
	assert.equal(await definition.locator("[data-driver]").innerText(), "check");
	const plan = receipt("evaluationRun", (r) => r.arc === "platform").value;
	const questions = receipt("questions", (r) => r.arc === "platform").value;
	assert.deepEqual(plan, ask("platform", "evaluationRun"));
	assert.equal(await definition.locator("[data-question]").count(), Object.keys(questions).length);
	assert.equal(await definition.locator("[data-question]").count(), 32);
	assert.deepEqual(await definition.locator("[data-condition]").evaluateAll((n) => n.map((x) => x.dataset.condition)), Object.keys(plan.conditions));
	assert.match(await definition.locator('[data-condition="candidate"]').innerText(), /set by the grant/);
	await definition.locator('[data-question="b4-grid"] summary').click();
	await definition.locator('[data-question="b4-grid"] pre').first().waitFor();
	await done("definition", `platform · driver check · conditions ${Object.keys(plan.conditions).join(", ")} · 32 questions · revision ${plan.revision.slice(0, 12)}`);

	// 2. Start a run under a grant: one Warehouse slot, one offline session.
	await page.goto(url + "/#/experiments");
	const list = page.locator('.task-list[data-key="runs:warehouse"]');
	await list.locator("summary").filter({ hasText: "Runs" }).click();
	await list.getByRole("button", { name: /Run offline · stock · guide/ }).click();
	await list.locator("p").filter({ hasText: "completed" }).waitFor();
	const started = calls.find((c) => c.path === "/api/run");
	assert.deepEqual(started.request.grant, { maxSessions: 1 });
	const id = started.answer.id;
	const record = ask("warehouse", "evaluationRun", { id, view: "summary" });
	assert.equal(started.request.id, id);
	await done("run", `POST /api/run ${JSON.stringify(started.request)} → ${id} · state ${started.answer.state}`);

	// 3. Watch state and usage: the run list, then the usage table, against the saved record.
	const status = await list.locator("p").filter({ hasText: "completed" }).innerText();
	const runs = receipt("evaluationRun", (r) => r.arc === "warehouse" && r.args.view === "list").value;
	const saved = runs.find((r) => r.id === id);
	assert.equal(saved.state, "completed");
	assert.match(status, new RegExp(`completed · Session limit 1 · ${saved.inputTokens} input tokens`));
	await page.goto(url + "/#/desk/warehouse");
	await page.getByRole("button", { name: "Usage" }).click();
	const usage = page.locator(".usage table");
	await usage.waitFor();
	const input = usage.locator("tr").filter({ has: page.locator("th", { hasText: /^Input tokens$/ }) });
	assert.equal(await input.locator("td").first().innerText(), saved.inputTokens.toLocaleString("en-US"));
	assert.equal(record.inputTokens ?? saved.inputTokens, saved.inputTokens);
	await done("usage", `${status} · usage table input ${saved.inputTokens}`);

	// 4. Open the attempt and its integrity mark.
	await page.getByRole("button", { name: "Results" }).click();
	await page.locator(`[data-attempt="${id}"]`).first().click();
	await page.locator(`.answer[data-id="${id}"]`).waitFor();
	const mark = page.locator('.integrity[data-integrity]').first();
	await mark.waitFor();
	const verified = ask("warehouse", "evaluationRun", { view: "verify" }).attempts.find((v) => v.id === id);
	assert.equal(await mark.getAttribute("data-integrity"), verified.state);
	assert.equal(verified.state, "ok");
	const observed = receipt("observation", (r) => r.args.id === id).value;
	assert.equal(observed.item.record.integrity.state, "ok");
	await done("attempt", `${id} · ${observed.item.record.status} · integrity ${verified.state}`);

	// 5. Add a judgement.
	const form = page.locator("[data-review]");
	await form.waitFor();
	await form.getByLabel("Reviewer").fill("Alex");
	for (const select of await form.locator("select").all()) await select.selectOption("correct");
	await form.getByLabel("Note").fill("Checked against the stock sheet.");
	await form.getByRole("button", { name: "Save review" }).click();
	const review = ask("warehouse", "judgement", { id }).find((j) => j.reviewer === "Alex");
	await page.locator(`[data-judgement="${review.id}"]`).waitFor();
	const posted = calls.findLast((c) => c.path === "/api/run" && c.request.action === "review");
	assert.equal(posted.answer.id, review.id);
	await done("judgement", `POST /api/run review → ${review.id} · ${review.points}/${review.possible}`);

	// 6. Compare two conditions, then open the members behind the difference and the regressions list.
	await page.goto(url + "/#/desk/platform");
	await page.locator("[data-baseline]").selectOption("baseline");
	await page.locator("[data-challenger]").selectOption(candidate);
	const regressionsButton = page.locator("[data-regressions]");
	await page.getByText(/^Regressions · \d+$/).waitFor();
	const regressionArgs = { view: "selection", columns: ["baseline", candidate], baseline: "baseline", challenger: candidate, by: ["task"], measures: ["correct"], limit: 500 };
	const composed = receipt("experiment", (r) => r.args.challenger === candidate && r.args.by?.[0] === "task").value;
	const regressions = composed.rows.filter((r) => r.comparison.correct.difference < 0).map((r) => r.task);
	const agent = ask("platform", "experiment", regressionArgs).rows.filter((r) => r.comparison.correct.difference < 0).map((r) => r.task);
	assert.deepEqual(regressions, agent);
	assert.equal(await regressionsButton.innerText(), "Regressions · " + agent.length);
	const difference = await page.locator("[data-difference]").innerText();
	const totals = receipt("experiment", (r) => r.args.grid && r.args.challenger === candidate).value.totals.comparison.correct;
	assert.equal(difference, totals.reason ?? `${totals.difference > 0 ? "+" : ""}${totals.difference} ${totals.unit}`);
	await regressionsButton.click();
	await page.locator("[data-regression-list]").waitFor();
	const listed = await page.locator("[data-regression]").evaluateAll((n) => n.map((x) => x.dataset.regression));
	assert.deepEqual(listed, agent);
	await done("regressions", `baseline → ${candidate} · difference ${difference} · regressions ${JSON.stringify(listed)}`);
	await page.locator("dialog [data-dismiss]").click();
	// The members behind the challenger's matches, then one of them as an attempt.
	await page.locator(`[data-open-count="${candidate}"]`).first().click();
	const members = page.locator("dialog [data-attempt]");
	await members.first().waitFor();
	const memberRows = receipt("experiment", (r) => r.args.where?.condition === candidate).value.rows;
	assert.equal(memberRows.length, 3);
	assert.deepEqual(await members.evaluateAll((n) => n.map((x) => x.dataset.attempt).sort()), memberRows.map((r) => r.id).sort());
	const member = memberRows.find((r) => r.task === "b4-grid");
	await members.filter({ hasText: member.id }).click();
	await page.locator(`.answer[data-id="${member.id}"]`).waitFor();
	const attempt = ask("platform", "evaluationRun", { id: member.id, view: "attempt" });
	assert.equal(attempt.subject.driver, "check");
	assert.equal(attempt.subject.config.deskCommit, pair.deskCommit);
	assert.equal(attempt.answer.parsed.passed, member.status === "correct");
	await done("members", `${candidate} · ${memberRows.map((r) => r.task + " " + r.status).join(", ")} · opened ${member.id} exit ${attempt.exitCode}`);

	assert.deepEqual(errors, []);
	console.log("journey · 6 steps · screenshots in", shots);
} finally {
	server.kill();
	await browser?.close();
	rmSync(dir, { recursive: true, force: true });
}

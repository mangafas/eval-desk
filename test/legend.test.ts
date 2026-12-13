/**
 * The legend: an agent holding an evaluation arc can act from its legend
 * lines alone. Three checks, all offline:
 *
 *  - every evaluation key's legend line, as H3 renders it, names an argument
 *    and the answer's shape
 *  - the fetch-rate counter (trials/legend/fetch-rate.ts) tells a session that
 *    fetched `source` or `markdown` first from one that didn't, from receipts
 *  - a scripted codemode agent holding only `home` finds the evaluation with
 *    the largest input difference at equal score, opens its worst case and
 *    returns a selection, using only `find` and the evaluation keys, with
 *    every argument it passes named in the legend line it was shown
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/chord/context";
import { fauxAssistantMessage, fauxToolCall, type Message } from "@earendil-works/pi-ai";
import { MemoryStorage, ProviderDoc } from "@earendil-works/pi-durable";
import { ask } from "arc-object/src/core/ask.ts";
import { legendLine } from "arc-object/src/core/find.ts";
import { closeWorld, type World } from "arc-object/src/core/world.ts";
import { renderWorkingSet } from "arc-object/src/harness/working-set.ts";
import { openDeskArc } from "../src/run.ts";
import { openDesk, syncDesk } from "../src/world.ts";
import { countTask, fetchRate } from "../trials/legend/fetch-rate.ts";
import { HOLDERS } from "../trials/legend/lines.ts";
import { calls, fauxModels, sectionsOf, textOf } from "./faux.ts";

/** The evaluation keys, with the arguments each one's legend line must name. */
const LEGEND: Record<string, string[]> = {
	evaluation: ["view", "baseline", "challenger"],
	evaluationRun: ["view", "id", "input"],
	questions: ["question", "answer"],
	score: ["question", "answer"],
	judgement: ["id", "view"],
	rubric: ["question", "reference", "answer", "fields"],
	experiment: ["view", "columns", "baseline", "challenger", "by", "measures", "where", "scope"],
	observation: ["id", "snapshot"],
	localRun: ["id"],
	scriptScore: ["question", "answer", "id"],
	recordedAttempts: ["where", "omit", "sort", "offset", "limit"],
	spikeGuide: ["where", "sort", "limit"],
	spikeScore: ["id"],
};
const EVALUATION_KEYS = Object.keys(LEGEND);

function deskWorld(t: TestContext): World {
	const dataDir = mkdtempSync(join(tmpdir(), "legend-"));
	const world = openDesk({ dataDir });
	syncDesk(world);
	t.after(() => { closeWorld(world); rmSync(dataDir, { recursive: true, force: true }); });
	return world;
}

/** A scripted codemode session holding only `home`: one script per turn, then a final message. */
async function session(t: TestContext, world: World, scripts: string[], final: (messages: Message[]) => string = () => "done") {
	const { faux, models, agent, requests, reply } = fauxModels();
	const opened = await openDeskArc({ world, models, agent, hold: ["home"], storage: new MemoryStorage() });
	t.after(() => opened.close());
	faux.setResponses([
		...scripts.map((code) => reply(calls(fauxToolCall("codemode", { code })))),
		reply((messages) => fauxAssistantMessage(final(messages))),
	]);
	await (await opened.root.submit({ type: "input", content: "Do the task." }, context)).wait(context);
	const conversation = (await opened.harness.snapshot(ProviderDoc, opened.root.id, context))!.sessionId;
	const results = (n: number) => requests[n].filter((m) => m.role === "toolResult");
	/** What turn n's script returned, as the model read it. */
	const output = (n: number) => textOf(results(n + 1).at(-1)!).split("Output:\n").at(-1)!.trim();
	/** The nested tool calls turn n's script made. */
	const toolCalls = (n: number) => ((results(n + 1).at(-1) as { details?: { calls?: { name: string; status: string }[] } }).details?.calls ?? []);
	return { conversation, requests, output, toolCalls };
}

test("every evaluation key's H3 legend line names an argument and the answer's shape", (t) => {
	const world = deskWorld(t);
	const listed = new Set(HOLDERS.flatMap((id) => world.home.get(id)?.keys ?? []));
	for (const key of EVALUATION_KEYS) assert.ok(listed.has(key), `${key} is listed by one of ${HOLDERS}`);
	const rendered = renderWorkingSet(world, HOLDERS, "H3");
	for (const key of EVALUATION_KEYS) {
		const line = rendered.split("\n").find((l) => l.startsWith(`- ${key} (`));
		assert.ok(line, `H3 shows a legend line for ${key}`);
		assert.equal(line, `- ${key} (${world.home.key(key)!.type}): ${legendLine(world, key)}`);
		// Arguments come first, then the answer's shape after the arrow.
		assert.match(line, /: (On workbench: )?\{[^}]*\}[^→]*→ \S/, `${key} leads with its arguments and an arrow`);
		const [args, shape] = [line.slice(0, line.indexOf("→")), line.slice(line.indexOf("→") + 1)];
		assert.match(shape, /[{[]|markdown|job id/, `${key} gives the answer's shape: ${shape}`);
		for (const arg of LEGEND[key]) assert.match(line, new RegExp(`\\b${arg}\\b`), `${key}'s line names ${arg}`);
		assert.ok(/\{[a-z]/.test(line) || /\{\} \(no args\)/.test(args), `${key} names an argument or says it takes none`);
	}
});

test("the fetch counter tells a session that fetched first from one that didn't, from receipts", async (t) => {
	const world = deskWorld(t);
	const task = { id: "volatility-input", answeredBy: ["observation"] };
	const open = `return JSON.stringify((await tools.arc_ask({arc:"energyTransfer",key:"observation",args:{id:"transfer-1-volatility-broad-1"}})).value.item.record.status)`;
	const fetchFirst = await session(t, world, [
		`await tools.arc_ask({arc:"observation",key:"markdown"}); await tools.arc_ask({arc:"experiment",key:"source"}); return "read"`,
		open,
		`return (await tools.arc_ask({arc:"score",key:"source"})).status`,
	]);
	const direct = await session(t, world, [open, `return (await tools.arc_ask({arc:"observation",key:"markdown"})).status`]);
	const unanswered = await session(t, world, [`return (await tools.arc_ask({arc:"home",key:"find",args:{key:"evaluation"}})).status`]);

	const a = countTask(world, task, fetchFirst.conversation);
	assert.deepEqual([a.fetched, a.answered, a.fetches, a.answer], [true, true, ["observation markdown", "experiment source"], "energyTransfer observation"]);
	assert.deepEqual(a.asked.map((r) => r.key), ["markdown", "source", "observation", "source"]);
	const b = countTask(world, task, direct.conversation);
	assert.deepEqual([b.fetched, b.answered, b.fetches], [false, true, []], "a fetch after the answer does not count");
	assert.deepEqual(b.asked.map((r) => r.key), ["observation", "markdown"]);
	const c = countTask(world, task, unanswered.conversation);
	assert.deepEqual([c.fetched, c.answered], [false, false]);
	assert.deepEqual(fetchRate([a, b]), { tasks: 2, fetched: 1, answered: 2, rate: 0.5 });
	assert.deepEqual(fetchRate([a, b, c]), { tasks: 3, fetched: 1, answered: 2, rate: 1 / 3 });
	assert.deepEqual(fetchRate([]), { tasks: 0, fetched: 0, answered: 0, rate: null });
	// The counter reads receipts only: counting twice gives the same answer.
	assert.deepEqual(countTask(world, task, fetchFirst.conversation).fetches, a.fetches);
});

/** Turn 1: find the evaluations and read each key's legend line, as `find` shows it. */
const LOOK = `
const ids = (await tools.arc_ask({arc:"home", key:"find", args:{key:"evaluation"}})).value;
const lines = {};
for (const id of ids)
  for (const k of (await tools.arc_ask({arc:"home", key:"find", args:{view:"arc", id}})).value.keys) lines[k.key] = k.line;
return JSON.stringify({ids, lines});`;

/** Turn 2: written from those lines only. */
const ACT = `
const ask = async (arc, key, args) => {
  const a = await tools.arc_ask({arc, key, args});
  if (a.status !== "ok") throw new Error(arc + " " + key + ": " + (a.error ?? a.status));
  return a.value;
};
const ids = await ask("home", "find", {key:"evaluation"});
let best = null;
for (const arc of ids) {
  const [baseline, challenger] = (await ask(arc, "experiment", {view:"selection"})).selection.columns;
  if (!challenger) continue;
  const c = (await ask(arc, "experiment", {view:"selection", baseline, challenger, measures:["correct", "input"], by:[]})).totals.comparison;
  if (c.correct.difference !== 0 || c.input.difference === null) continue;
  if (!best || Math.abs(c.input.difference) > Math.abs(best.difference)) best = {arc, baseline, challenger, difference:c.input.difference};
}
const tasks = (await ask(best.arc, "experiment", {view:"selection", baseline:best.baseline, challenger:best.challenger, measures:["correct", "input"], by:["task"]})).rows
  .filter(r => r.comparison.correct.difference === 0 && r.comparison.input.difference !== null)
  .sort((a, b) => Math.abs(b.comparison.input.difference) - Math.abs(a.comparison.input.difference));
const task = tasks[0].task;
const attempts = await ask(best.arc, "experiment", {view:"selection", columns:[best.baseline, best.challenger], by:["task", "condition", "repeat", "status", "id"], measures:["input"], where:{task}});
const worst = attempts.rows.reduce((a, b) => (b.input > a.input ? b : a));
const opened = await ask(best.arc, "observation", {id:worst.id, snapshot:attempts.snapshot});
return JSON.stringify({evaluation:best.arc, baseline:best.baseline, challenger:best.challenger, difference:best.difference,
  task, worst:opened.item.id, status:opened.item.record.status, input:opened.input, selection:attempts.selection});`;

/** The arguments ACT passes to each key. Each must be named in the legend line the agent was shown. */
const USES: Record<string, string[]> = {
	find: ["key"],
	experiment: ["view", "baseline", "challenger", "measures", "by", "columns", "where"],
	observation: ["id", "snapshot"],
};

test("a fresh agent holding only home acts from legend lines alone and fetches nothing", async (t) => {
	const world = deskWorld(t);
	const s = await session(t, world, [LOOK, ACT], (messages) => {
		const out = textOf(messages.filter((m) => m.role === "toolResult").at(-1)!).split("Output:\n").at(-1)!.trim();
		return out;
	});

	// What the agent was shown: `find`'s line in the working set, then each evaluation key's line from turn 1.
	const sections = sectionsOf(s.requests[0]);
	assert.match(sections.working_set, /^home: find$/m, "the agent holds only home");
	const shown: Record<string, string> = { find: legendLine(world, "find"), ...JSON.parse(s.output(0)).lines };
	assert.ok(sections.working_set.includes(shown.find));
	for (const key of ["evaluation", "evaluationRun", "questions", "score", "experiment", "observation", "judgement", "rubric"])
		assert.equal(shown[key], legendLine(world, key), `turn 1 showed ${key}'s legend line`);
	for (const [key, args] of Object.entries(USES))
		for (const arg of args) assert.match(shown[key], new RegExp(`\\b${arg}\\b`), `${key}'s legend line names ${arg}, which the agent passed`);

	// The result: the evaluation with the largest input difference at equal score, its worst case open.
	const result = JSON.parse(s.output(1));
	assert.deepEqual([result.evaluation, result.baseline, result.challenger, result.task], ["energyTransfer", "broad", "selective", "volatility"]);
	assert.equal(result.difference, -63426);
	assert.deepEqual([result.worst, result.status, result.input], ["transfer-1-volatility-broad-2", "correct", 34016]);
	// The returned selection reopens to the same rows.
	const again = ask(world, "energyTransfer", "experiment", result.selection);
	assert.equal(again.status, "ok");
	const rows = (again.value as { rows: { id: string }[] }).rows.map((r) => r.id);
	assert.ok(rows.includes(result.worst), `the selection holds the worst case: ${rows}`);

	// From receipts: only find and evaluation keys, never source or markdown.
	const count = countTask(world, { id: "worst-case", answeredBy: ["observation"] }, s.conversation);
	assert.deepEqual([count.answered, count.fetched, count.fetches], [true, false, []]);
	const keys = new Set(count.asked.map((a) => a.key));
	for (const key of keys) assert.ok(key === "find" || EVALUATION_KEYS.includes(key), `asked only find and evaluation keys, not ${key}`);
	assert.deepEqual([...keys].sort(), ["experiment", "find", "observation"]);
	assert.ok(count.asked.every((a) => a.status === "ok"));
	// Tools: arc_ask only (arc_run was offered and not needed).
	assert.match(sections.codemode, /arc_run/);
	for (const n of [0, 1]) for (const call of s.toolCalls(n)) assert.deepEqual([call.name, call.status], ["arc_ask", "ok"]);
});

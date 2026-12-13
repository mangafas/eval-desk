/**
 * The fetch-rate measurement: each task in a fresh codemode session that holds
 * only `home`, in a fresh desk home whose keys carry one arm's meanings.
 *
 *   node trials/legend/run.ts --arm before|after [--repeat N] [--tasks file] [--out file] [--faux]
 *
 * Without --faux it uses the real model (arc-object's src/model.ts: GPT-6.1
 * Sol through the openai-codex subscription) and costs money. Ask first.
 * With --faux every session answers "done" without asking anything, which
 * checks the plumbing and gives a rate of 0 over unanswered tasks.
 *
 * Prints one JSON line per task, then the rate. The rate is counted from
 * receipts (fetch-rate.ts), never from the transcript.
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/chord/context";
import { createModels, fauxAssistantMessage, fauxProvider, type Message } from "@earendil-works/pi-ai";
import { MemoryStorage, ProviderDoc } from "@earendil-works/pi-durable";
import { closeWorld } from "arc-object/src/core/world.ts";
import { openDeskArc } from "../../src/run.ts";
import { DESK_ROOT, openDesk, syncDesk } from "../../src/world.ts";
import { countTask, fetchRate, type Task } from "./fetch-rate.ts";
import { type Arm, armKeys } from "./keys.ts";

const { values } = parseArgs({
	options: {
		arm: { type: "string" },
		repeat: { type: "string", default: "1" },
		tasks: { type: "string", default: join(DESK_ROOT, "trials/legend/tasks.json") },
		out: { type: "string" },
		faux: { type: "boolean", default: false },
	},
});
const arm = values.arm as Arm;
if (arm !== "before" && arm !== "after") throw new Error("--arm before|after");
const repeat = Number(values.repeat);
const tasks = (JSON.parse(readFileSync(values.tasks!, "utf8")) as { tasks: (Task & { expect?: string[] })[] }).tasks;

const real = values.faux ? undefined : await import("arc-object/src/model.ts");
function provider() {
	if (real) return { models: real.createSpikeModels(), agent: { ...real.REAL_AGENT } };
	const faux = fauxProvider();
	const models = createModels();
	models.setProvider(faux.provider);
	faux.setResponses(Array.from({ length: 4 }, () => () => fauxAssistantMessage("done")));
	const model = faux.getModel();
	return { models, agent: { model: { provider: model.provider, modelId: model.id } } };
}

const dir = mkdtempSync(join(tmpdir(), `legend-${arm}-`));
const world = openDesk({ dataDir: join(dir, "data"), keysDir: armKeys(arm, dir) });
syncDesk(world);
const counts = [];
const lines: string[] = [];
try {
	for (let r = 1; r <= repeat; ++r) {
		for (const task of tasks) {
			const { models, agent } = provider();
			const opened = await openDeskArc({ world, models, agent, hold: ["home"], storage: new MemoryStorage() });
			const started = Date.now();
			try {
				const settled = await (await opened.root.submit({ type: "input", content: task.prompt }, context)).wait(context);
				const view = await opened.root.context(context);
				const last = view.messages.at(-1) as Message;
				const answer = last.role === "assistant" ? last.content.flatMap((c) => (c.type === "text" ? [c.text] : [])).join("") : "";
				const conversation = (await opened.harness.snapshot(ProviderDoc, opened.root.id, context))!.sessionId;
				const count = countTask(world, task, conversation);
				counts.push(count);
				const flat = answer.replace(/\s+/g, "");
				const line = JSON.stringify({
					arm, repeat: r, task: task.id, status: settled.status, conversation,
					fetched: count.fetched, answered: count.answered, fetches: count.fetches, answer: count.answer,
					asked: count.asked.map((a) => `${a.arc} ${a.key} ${a.status}`),
					expectMet: (task.expect ?? []).filter((e) => flat.includes(e.replace(/\s+/g, ""))).length + "/" + (task.expect ?? []).length,
					final: answer, seconds: (Date.now() - started) / 1000,
				});
				lines.push(line);
				console.log(line);
			} finally {
				await opened.close();
			}
		}
	}
	const rate = JSON.stringify({ arm, model: real ? real.MODEL : "faux", dataDir: join(dir, "data"), ...fetchRate(counts) });
	lines.push(rate);
	console.log(rate);
	if (values.out) writeFileSync(values.out, lines.join("\n") + "\n");
} finally {
	closeWorld(world);
	real?.releaseModelConnections();
}

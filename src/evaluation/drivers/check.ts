/**
 * The `check` driver: one command from the reviewed definition, run in a clone of
 * two repositories side by side at a commit pair. No model is involved.
 *
 * A run clones each pair once, installs both, reuses the clones across questions
 * and deletes them when it closes, is interrupted, or a later run finds them
 * orphaned by a dead process.
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fingerprint } from "arc-object/src/core/ask.ts";
import type { CheckAttempt } from "../attempt.ts";

export type Pair = { deskCommit: string; coreCommit: string };
export type CheckDefinition = {
	questions: Record<string, { prompt: string; command: string; timeoutMs: number; requires?: string[] }>;
	/** Each requirement names the environment variable that carries its location. */
	requirements?: Record<string, { env: string; description?: string }>;
	/** Where each repository is cloned, how both are installed, and shell helpers every command runs after. */
	check: { folders: { desk: string; core: string }; install: string; installTimeoutMs: number; prelude?: string };
};
/** What the host grants: where to clone from, and which requirements it can supply, by location. */
export type CheckHost = {
	repositories: { desk: string; core: string };
	available?: Record<string, string>;
	/** The folder that holds this run's clones. Defaults to the system temp folder. */
	tmp?: string;
};
type Identity = Pick<CheckAttempt, "id" | "evaluation" | "revision" | "slot">;
type Clone = { desk: string; commits: { desk: string; core: string }; ms: number };

export const PREFIX = "arc-check-";
const LINES = 50;
const SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

/** Remove clones left by runs whose process is gone. */
function sweep(parent: string) {
	for (const name of readdirSync(parent)) {
		const pid = Number(/^arc-check-(\d+)-/.exec(name)?.[1]);
		if (!pid || pid === process.pid) continue;
		try {
			process.kill(pid, 0);
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === "ESRCH") rmSync(join(parent, name), { recursive: true, force: true });
		}
	}
}

type Exit = { code: number | null; signal: string | null; timedOut: boolean; tail: string; ms: number };

export function checkRun(host: CheckHost) {
	const parent = host.tmp ?? tmpdir();
	sweep(parent);
	const root = mkdtempSync(join(parent, PREFIX + process.pid + "-"));
	const available = host.available ?? {};
	const clones = new Map<string, Promise<Clone>>();
	const running = new Set<number>();
	let count = 0;
	let closed = false;

	function close() {
		if (closed) return;
		closed = true;
		for (const signal of SIGNALS) process.off(signal, interrupted);
		process.off("exit", close);
		for (const pid of running) kill(pid);
		rmSync(root, { recursive: true, force: true });
	}
	function interrupted(signal: NodeJS.Signals) {
		close();
		process.kill(process.pid, signal);
	}
	for (const signal of SIGNALS) process.once(signal, interrupted);
	process.once("exit", close);

	function kill(pid: number) {
		try {
			process.kill(-pid, "SIGKILL");
		} catch {}
	}

	/** Run one program in its own process group, keeping the last lines of its combined output. */
	function exec(file: string, args: string[], cwd: string, env: NodeJS.ProcessEnv, timeoutMs: number) {
		return new Promise<Exit>((resolve) => {
			const start = Date.now();
			let text = "";
			let timedOut = false;
			const child = spawn(file, args, { cwd, env, detached: true, stdio: ["ignore", "pipe", "pipe"] });
			const take = (chunk: Buffer) => {
				text += chunk.toString("utf8");
				const lines = text.split("\n");
				if (lines.length > LINES + 1) text = lines.slice(-(LINES + 1)).join("\n");
			};
			child.stdout.on("data", take);
			child.stderr.on("data", take);
			if (child.pid) running.add(child.pid);
			const timer = setTimeout(() => {
				timedOut = true;
				if (child.pid) kill(child.pid);
			}, timeoutMs);
			const done = (code: number | null, signal: string | null) => {
				clearTimeout(timer);
				if (child.pid) running.delete(child.pid);
				const lines = text.replace(/\n$/, "").split("\n");
				resolve({ code, signal, timedOut, tail: lines.slice(-LINES).join("\n"), ms: Date.now() - start });
			};
			child.on("error", (error) => {
				text += String(error);
				done(null, null);
			});
			child.on("close", done);
		});
	}

	/** The host's environment, without its Arc settings or a parent test runner's context. Requirements the host does not grant point nowhere, so nothing falls back to a default location. */
	function environment(definition: CheckDefinition) {
		const env: NodeJS.ProcessEnv = {};
		for (const [k, v] of Object.entries(process.env))
			if (!k.startsWith("ARC_") && !k.startsWith("npm_") && k !== "NODE_TEST_CONTEXT" && k !== "NODE_OPTIONS") env[k] = v;
		for (const [name, requirement] of Object.entries(definition.requirements ?? {}))
			env[requirement.env] = available[name] ?? join(root, "unavailable", name);
		return env;
	}

	async function checkout(definition: CheckDefinition, pair: Pair): Promise<Clone> {
		const start = Date.now();
		const dir = join(root, String(++count));
		mkdirSync(dir);
		const env = environment(definition);
		const commits = { desk: "", core: "" };
		const { folders, install, installTimeoutMs } = definition.check;
		const fail = (step: string, exit: Exit) =>
			new Error(`${step} failed${exit.timedOut ? " (timed out)" : ` (exit ${exit.code})`}: ${exit.tail.split("\n").slice(-5).join(" / ")}`);
		for (const side of ["core", "desk"] as const) {
			const to = join(dir, folders[side]);
			const commit = side === "desk" ? pair.deskCommit : pair.coreCommit;
			const git = (args: string[]) => exec("git", args, dir, env, installTimeoutMs);
			let exit = await git(["clone", "--quiet", "--no-checkout", host.repositories[side], to]);
			if (exit.code !== 0) throw fail(`Clone ${side}`, exit);
			exit = await git(["-C", to, "checkout", "--quiet", "--detach", commit]);
			if (exit.code !== 0) throw fail(`Checkout ${side} ${commit}`, exit);
			exit = await git(["-C", to, "rev-parse", "HEAD"]);
			if (exit.code !== 0) throw fail(`Resolve ${side}`, exit);
			commits[side] = exit.tail.trim();
		}
		for (const side of ["core", "desk"] as const) {
			const exit = await exec("/bin/sh", ["-c", install], join(dir, folders[side]), env, installTimeoutMs);
			if (exit.code !== 0 || exit.timedOut) throw fail(`Install ${side}`, exit);
		}
		return { desk: join(dir, folders.desk), commits, ms: Date.now() - start };
	}

	async function attempt(identity: Identity, definition: CheckDefinition, pair: Pair): Promise<CheckAttempt> {
		const task = definition.questions[identity.slot.question];
		const requires = task.requires ?? [];
		const { command, timeoutMs } = task;
		const started = Date.now();
		const actions: NonNullable<CheckAttempt["trace"]>["actions"] = [];
		const result: CheckAttempt = {
			...identity,
			subject: {
				driver: "check",
				config: { ...pair, timeoutMs, requires },
				sources: {
					command: fingerprint(command).slice(7),
					...(definition.check.prelude ? { prelude: fingerprint(definition.check.prelude).slice(7) } : {}),
				},
			},
			given: { prompt: task.prompt, command, requires, opening: [] },
			answer: { raw: null },
			responses: [],
			requests: 0,
			trace: { requests: [], actions, payloads: [] },
			state: "failed",
			error: null,
			started: new Date(started).toISOString(),
			elapsedMs: null,
			exitCode: null,
			output: "",
		};
		const missing = requires.filter((name) => !(name in available));
		if (missing.length) {
			result.state = "unknown";
			result.error =
				"Requires " +
				missing.map((name) => name + (definition.requirements?.[name]?.description ? ` (${definition.requirements[name].description})` : "")).join(", ") +
				", which the host grant does not make available.";
			result.elapsedMs = 0;
			return result;
		}
		try {
			if (closed) throw new Error("The check run is closed");
			const key = pair.deskCommit + "+" + pair.coreCommit;
			if (!clones.has(key)) clones.set(key, checkout(definition, pair));
			const clone = await clones.get(key)!;
			Object.assign(result.subject.sources, { desk: clone.commits.desk, core: clone.commits.core });
			actions.push({ id: "checkout", name: "checkout", args: pair, result: { ...clone.commits, install: definition.check.install, ms: clone.ms }, error: false });
			const script = definition.check.prelude ? definition.check.prelude + "\n" + command : command;
			const exit = await exec("/bin/sh", ["-c", script], clone.desk, environment(definition), timeoutMs);
			result.exitCode = exit.timedOut ? null : exit.code;
			result.output = exit.tail;
			result.elapsedMs = exit.ms;
			actions.push({ id: "command", name: "command", args: { command, timeoutMs }, result: { exitCode: exit.code, signal: exit.signal, timedOut: exit.timedOut }, error: exit.code !== 0 });
			if (exit.timedOut) result.error = `Timed out after ${timeoutMs} ms`;
			else {
				const passed = exit.code === 0;
				result.answer = { raw: JSON.stringify({ passed }), parsed: { passed } };
				result.state = "completed";
			}
		} catch (error) {
			result.error = error instanceof Error ? error.message : String(error);
			result.elapsedMs ??= Date.now() - started;
		}
		return result;
	}

	return { root, attempt, close };
}

export type CheckRun = ReturnType<typeof checkRun>;

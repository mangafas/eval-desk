import type { Json } from "arc-object/src/core/runners.ts";
import type { Receipt } from "arc-object/src/core/receipts.ts";
import type { HandleForm } from "arc-object/src/harness/working-set.ts";
import type { evaluationTrace } from "./trace.ts";

type Capture = ReturnType<typeof evaluationTrace>;
type Subject = (
	| { driver: "arc-pi"; config: { universe: string; handleForm: HandleForm; hold: string[] } }
	| { driver: "model"; config: { inline?: string } }
) & { sources: Record<string, string> };

export type Attempt = {
	id: string;
	evaluation: string;
	revision: string;
	slot: { question: string; condition: string; repeat: number };
	subject: Subject;
	given: {
		prompt: string;
		opening: Capture["trace"]["requests"][number];
		hold?: string[];
		inline?: string;
		/** A check's command, from the reviewed definition. */
		command?: string;
		requires?: string[];
	};
	answer: { raw: string | null; parsed?: Json };
	asks?: Receipt[];
	conversation?: string;
	responses: Capture["responses"];
	/** Provider requests the hooks observed, failed and retried ones included. Absent on older attempts. */
	requests?: number;
	state: "completed" | "failed" | "interrupted" | "unknown";
	error: string | null;
	started: string;
	elapsedMs: number | null;
	/** A check's exit code (null when it timed out or never ran) and the last 50 lines of its output. */
	exitCode?: number | null;
	output?: string;
} & ({ trace: Capture["trace"]; traceMissing?: never } | { trace: null; traceMissing: string });

/** A command at a commit pair. No model is involved, so it makes no request and has no responses. */
export type CheckSubject = {
	driver: "check";
	config: { deskCommit: string; coreCommit: string; timeoutMs: number; requires: string[] };
	sources: Record<string, string>;
};
export type CheckAttempt = Omit<Attempt, "subject"> & { subject: CheckSubject };

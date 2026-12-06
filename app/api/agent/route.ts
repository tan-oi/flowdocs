import { z } from "zod";
import { generateEdits } from "@/src/modules/agent/server/generate";
import {
  refreshReactive,
  writeReactive,
} from "@/src/modules/agent/server/reactive";
import { KEY_HEADER, MODEL_HEADER } from "@/src/modules/agent/api-key";
import { toModel } from "@/src/modules/agent/models";
import { AgentError } from "@/src/modules/agent/server/errors";
import { MAX_ANSWERS } from "@/src/modules/agent/server/tools/ask-user";
import type {
  Access,
  AgentEvent,
  OnStep,
} from "@/src/modules/agent/server/types";

export const maxDuration = 300;

const NO_KEY =
  "Add your OpenRouter key under the key icon in the sidebar to use the agent.";

const prompt = z.string().trim().min(1, "Prompt cannot be empty");
const snapshot = z.array(
  z.object({
    id: z.string(),
    text: z.string(),
    type: z.string(),
  }),
);

// Every question the agent asked so far, with the user's answer.
const answers = z
  .array(
    z.object({
      question: z.string(),
      answer: z.string().trim().min(1, "Answer cannot be empty"),
    }),
  )
  .max(MAX_ANSWERS)
  .optional();

const agentRequest = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("generate"), prompt, snapshot, answers }),
  z.object({ mode: z.literal("reactive"), prompt, snapshot, answers }),
  z.object({
    mode: z.literal("refresh"),
    prompt,
    format: z.enum(["text", "chart"]),
    snapshot,
    previousOutput: z.string(),
  }),
]);
type AgentRequest = z.infer<typeof agentRequest>;

export async function POST(request: Request) {
  const apiKey = request.headers.get(KEY_HEADER)?.trim();
  if (!apiKey) {
    return Response.json(
      { ok: false, error: { code: "no_key", message: NO_KEY } },
      { status: 401 },
    );
  }
  const access = {
    apiKey,
    model: toModel(request.headers.get(MODEL_HEADER)),
    signal: request.signal,
  };
  const input = agentRequest.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return Response.json(
      {
        ok: false,
        error: { code: "validation", message: input.error.issues[0].message },
      },
      { status: 400 },
    );
  }

  const body = input.data;
  return streamEvents(
    (onStep) => runMode(access, body, onStep),
    request.signal,
  );
}

function runMode(
  access: Access,
  body: AgentRequest,
  onStep: OnStep,
): Promise<unknown> {
  switch (body.mode) {
    case "generate":
      return generateEdits(
        access,
        body.prompt,
        body.snapshot,
        onStep,
        body.answers,
      );
    case "reactive":
      return writeReactive(
        access,
        body.prompt,
        body.snapshot,
        onStep,
        body.answers,
      );
    case "refresh":
      return refreshReactive(
        access,
        body.prompt,
        body.format,
        body.snapshot,
        body.previousOutput,
      );
  }
}

// One JSON object per line: steps while the agent works, then done or error.
// After the visitor leaves, sends are dropped and the aborted run ends quietly.
function streamEvents(
  runAgent: (onStep: OnStep) => Promise<unknown>,
  signal: AbortSignal,
): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: AgentEvent) => {
        if (signal.aborted) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {}
      };
      const onStep: OnStep = (text) => send({ type: "step", text });
      try {
        const data = await runAgent(onStep);
        send({ type: "done", data });
      } catch (err) {
        if (signal.aborted) return;
        const status = statusOf(err);
        // The full error includes the visitor's document.
        console.error(
          "agent failed",
          status,
          err instanceof Error ? err.message : err,
        );
        send({
          type: "error",
          message: err instanceof AgentError ? err.message : messageFor(status),
        });
      } finally {
        try {
          controller.close();
        } catch {}
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}

function statusOf(err: unknown): number | null {
  for (let current = err; current && typeof current === "object";) {
    const { statusCode, cause } = current as {
      statusCode?: unknown;
      cause?: unknown;
    };
    if (typeof statusCode === "number") return statusCode;
    current = cause;
  }
  return null;
}

function messageFor(status: number | null): string {
  if (status === 401)
    return "The OpenRouter key was rejected. Check it under the key icon in the sidebar.";
  if (status === 402) return "The OpenRouter key is out of credits.";
  if (status === 429) return "Too many requests. Wait a moment and try again.";
  return "The agent couldn't write this. Try again.";
}

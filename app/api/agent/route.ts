import { z } from "zod";
import { generateEdits } from "@/src/modules/agent/server/generate";
import {
  refreshReactive,
  writeReactive,
} from "@/src/modules/agent/server/reactive";
import { KEY_HEADER, MODEL_HEADER } from "@/src/modules/agent/api-key";
import { toModel } from "@/src/modules/agent/models";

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

const agentRequest = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("generate"), prompt, snapshot }),
  z.object({
    mode: z.literal("reactive"),
    prompt,
    format: z.enum(["text", "chart"]),
    snapshot,
  }),
  z.object({
    mode: z.literal("refresh"),
    prompt,
    format: z.enum(["text", "chart"]),
    snapshot,
    previousOutput: z.string(),
  }),
]);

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

  try {
    const body = input.data;
    const data =
      body.mode === "generate"
        ? await generateEdits(access, body.prompt, body.snapshot)
        : body.mode === "reactive"
          ? await writeReactive(access, body.prompt, body.format, body.snapshot)
          : await refreshReactive(
              access,
              body.prompt,
              body.format,
              body.snapshot,
              body.previousOutput,
            );
    return Response.json({ ok: true, data });
  } catch (err) {
    const status = statusOf(err);
    // The full error includes the visitor's document.
    console.error(
      "agent failed",
      status,
      err instanceof Error ? err.message : err,
    );
    return Response.json(
      {
        ok: false,
        error: {
          code: "internal",
          message: messageFor(status),
        },
      },
      { status: status ?? 500 },
    );
  }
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

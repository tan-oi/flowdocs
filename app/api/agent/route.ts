import { z } from "zod";
import {
  refreshReactive,
  writeBlocks,
  writeReactive,
} from "@/src/modules/agent/server/agent";

const prompt = z.string().trim().min(1, "Prompt cannot be empty");
const snapshot = z.array(
  z.object({
    id: z.string(),
    text: z.string(),
    type: z.string(),
  }),
);

const agentRequest = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("insert"), prompt, snapshot }),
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
      body.mode === "insert"
        ? await writeBlocks(body.prompt, body.snapshot)
        : body.mode === "reactive"
          ? await writeReactive(body.prompt, body.format, body.snapshot)
          : await refreshReactive(
              body.prompt,
              body.format,
              body.snapshot,
              body.previousOutput,
            );
    return Response.json({ ok: true, data });
  } catch (err) {
    console.error(err);
    return Response.json(
      {
        ok: false,
        error: {
          code: "internal",
          message: "The agent couldn't write this. Try again.",
        },
      },
      { status: 500 },
    );
  }
}

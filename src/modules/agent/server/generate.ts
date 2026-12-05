import { runWithTools } from "./agent";
import type { DocBlock } from "./alias-doc";
import { generateMessage } from "./prompts";
import { editingTools } from "./tools";
import type { Access, GenerateRun, OnStep } from "./types";
import { AgentError } from "./errors";
import { createWorkspace } from "./workspace";

const MAX_STEPS = 10;

export async function generateEdits(
  access: Access,
  prompt: string,
  snapshot: DocBlock[],
  onStep: OnStep,
): Promise<GenerateRun> {
  const workspace = createWorkspace(snapshot);

  onStep("Reading the document");
  const { cutOff } = await runWithTools(
    access,
    generateMessage(prompt, workspace.read()),
    editingTools(workspace, onStep),
    { maxSteps: MAX_STEPS },
  );

  // A last step that only checked the result still finished the work.
  if (cutOff?.some((tool) => tool !== "read_document"))
    throw new AgentError(
      "The agent ran out of steps before it finished. Try a smaller request.",
    );
  const edits = workspace.toEdits();
  if (edits.length === 0) throw new Error("The agent returned nothing to add");
  return { kind: "done", edits };
}

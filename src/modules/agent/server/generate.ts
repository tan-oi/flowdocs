import { logEmptyRun, runWithTools } from "./agent";
import type { DocBlock } from "./alias-doc";
import { answersSection, generateMessage, leaksPrompt } from "./prompts";
import { askUserTool, editingTools, MAX_ANSWERS } from "./tools";
import type { Access, Answer, GenerateRun, OnStep } from "./types";
import { AgentError } from "./errors";
import { withoutIds } from "./utils";
import { createWorkspace } from "./workspace";

const MAX_STEPS = 10;
const MAX_REPLY = 300;

// After a question, the run starts again on the live document, with every answer so far.
export async function generateEdits(
  access: Access,
  prompt: string,
  snapshot: DocBlock[],
  onStep: OnStep,
  answers: Answer[] = [],
): Promise<GenerateRun> {
  const workspace = createWorkspace(snapshot);
  let question: string | null = null;

  onStep(answers.length > 0 ? "Reading your answer" : "Reading the document");
  const run = await runWithTools(
    access,
    generateMessage(prompt, workspace.read()) + answersSection(answers),
    {
      ...editingTools(workspace, onStep),
      ...(answers.length < MAX_ANSWERS && {
        ask_user: askUserTool(onStep, (asked) => (question = asked)),
      }),
    },
    { maxSteps: MAX_STEPS, isDone: () => question !== null },
  );

  if (question !== null) return { kind: "asked", question };
  // A last step that only checked the result still finished the work.
  if (run.cutOff?.some((tool) => tool !== "read_document"))
    throw new AgentError(
      "The agent ran out of steps before it finished. Try a smaller request.",
    );
  const edits = workspace.toEdits();
  if (edits.length === 0) {
    logEmptyRun("generate", run);
    throw noEditsError(run.text);
  }
  return { kind: "done", edits };
}

// With no edits, the agent's own reason is the best message, unless it quotes the prompt.
function noEditsError(text: string): Error {
  const reply = withoutIds(text);
  if (!reply || reply.length > MAX_REPLY || leaksPrompt(reply))
    return new Error("The agent returned nothing to add");
  return new AgentError(reply);
}

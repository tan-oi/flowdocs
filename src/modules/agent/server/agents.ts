import { Agent } from "@mastra/core/agent";
import type { RequestContext } from "@mastra/core/request-context";
import { modelContext, type ModelValues } from "./context";
import { INSTRUCTIONS } from "./prompts";
import { askUserTool } from "./tools/ask-user";
import { calculateTool } from "./tools/calculate";
import { deleteBlockTool } from "./tools/delete-block";
import { insertBlocksTool } from "./tools/insert-blocks";
import { readDocumentTool } from "./tools/read-document";
import { rewriteBlockTool } from "./tools/rewrite-block";
import { submitChartTool } from "./tools/submit-chart";
import { submitTextTool } from "./tools/submit-text";

// The keys are the tool names the model sees.
export const generateTools = {
  calculate: calculateTool,
  read_document: readDocumentTool,
  insert_blocks: insertBlocksTool,
  rewrite_block: rewriteBlockTool,
  delete_block: deleteBlockTool,
  ask_user: askUserTool,
};

export const reactiveTools = {
  calculate: calculateTool,
  submit_text: submitTextTool,
  submit_chart: submitChartTool,
  ask_user: askUserTool,
};

function userModel({
  requestContext,
}: {
  requestContext: RequestContext<ModelValues>;
}) {
  const { apiKey, model } = requestContext.all;
  return { id: `openrouter/${model}` as const, apiKey };
}

export const generateAgent = new Agent({
  id: "flowdocs-generate",
  name: "Flowdocs generate",
  instructions: INSTRUCTIONS,
  requestContextSchema: modelContext,
  model: userModel,
  tools: generateTools,
});

export const reactiveAgent = new Agent({
  id: "flowdocs-reactive",
  name: "Flowdocs reactive",
  instructions: INSTRUCTIONS,
  requestContextSchema: modelContext,
  model: userModel,
  tools: reactiveTools,
});

// Refresh has no tools: it fills a schema in one call.
export const refreshAgent = new Agent({
  id: "flowdocs-refresh",
  name: "Flowdocs refresh",
  instructions: INSTRUCTIONS,
  requestContextSchema: modelContext,
  model: userModel,
});

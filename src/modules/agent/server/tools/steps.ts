// A call fails in three ways: the tool returns { ok: false, error },
// Mastra rejects the input or the request context ({ error: true, message }), or the tool throws.
export function failed(output: unknown, error: unknown): boolean {
  return (
    error !== undefined ||
    (typeof output === "object" && output !== null && "error" in output)
  );
}

// Only called for calls that worked, so the input passed the tool's inputSchema.
export function stepText(toolName: string, input: unknown): string {
  switch (toolName) {
    case "calculate": {
      const { expression } = input as { expression: string };
      return `Calculating ${shorten(expression)}`;
    }
    case "insert_blocks": {
      const { blocks } = input as { blocks: { type: string }[] };
      return blocks.length === 1
        ? `Writing a ${blocks[0].type}`
        : `Writing ${blocks.length} blocks`;
    }
    case "rewrite_block":
      return "Rewriting a block";
    case "delete_block":
      return "Removing a block";
    case "read_document":
      return "Checking the result";
    case "ask_user":
      return "Asking you a question";
    case "submit_text":
      return "Writing the block";
    case "submit_chart":
      return "Drawing the chart";
    default:
      return toolName;
  }
}

function shorten(expression: string): string {
  const flat = expression.replace(/\s+/g, " ").trim();
  return flat.length > 40 ? `${flat.slice(0, 39)}…` : flat;
}

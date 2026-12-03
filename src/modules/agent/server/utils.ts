// The model sometimes echoes its sources into the text ("sourceIds: [b1, b4]", "(b2)"); readers should never see them.
export function withoutIds(output: string): string {
  return output
    .replace(/^\s*source\s*ids?\s*:.*$/gim, "")
    .replace(/\s*[[(]\s*[br]\d+(?:\s*,\s*[br]\d+)*\s*[\])]/g, "")
    .trim();
}

export function reactiveText(output: string): string {
  const text = withoutIds(output.replace(/^\s*sources?\s*:.*$/gim, ""));
  if (!text) throw new Error("The agent returned no text");
  return text;
}

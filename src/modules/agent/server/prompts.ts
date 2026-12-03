import { CURSOR_ALIAS } from "./alias-doc";

export const INSTRUCTIONS = [
  "You write content for a document editor.",
  'Write plain, specific prose in the document\'s own voice. No preamble ("Here is..."), no sign-off, no markdown headings.',
  "Use only facts from the document or the request. Don't invent numbers, names or dates.",
  "Never mention block ids (like b2 or r1) or list your sources in the text you write.",
].join("\n");

const REACTIVE_RULE =
  "Answer every part of the instruction that the document supports. If it does not contain some or all of what the instruction asks for, say what is missing in one plain sentence. Do only what the instruction asks: do not calculate new figures, such as a total, a difference or a surplus, unless it asks for them. Never describe this block, its layout, or how it updates.";

export const CHART_RULE =
  "Chart only numbers the instruction covers. Every number must be stated in the document, or calculated from its numbers when the instruction asks for that. Never guess. Every row has exactly one number for every series. If a series has no numbers at all, leave out that series. If only some rows lack a number, leave out those rows. Never fill a gap with 0. If any number to chart is below 0, set chart to null and say in missing that charts can't show negative numbers. If there are no numbers to chart, set chart to null and say what is missing in missing. When there is a chart, set missing to null and never put notes in labels.";

export const NEW_CHART_RULE =
  "For a simple list of numbers, use one series and one row per item.";

export const SAME_CHART_RULE = [
  "The chart before is the template. These rules override how you would choose a chart yourself:",
  "1. Use the same type. Never change it, even if another type fits the data better.",
  "2. Except where rule 4 removes one, keep every series and row label exactly as written, in the same order. If the sources rename an item, use the new name in the same place. Never swap series and rows, rename for any other reason, merge, split or regroup them.",
  "3. Change a value only when the sources changed that number or a number it is calculated from. Keep its unit and meaning: never turn amounts into percentages, shares or totals.",
  "4. Add a series or row only for an item the sources added, and put it last. Remove one only when the sources no longer state its numbers or, if it is calculated, the numbers it is calculated from. When you remove a series, remove both its label and its number from every row.",
  "5. The chart before is not a source: a number that is only there is gone.",
  "If there is no chart before, choose the chart yourself.",
].join("\n");

export function generateMessage(prompt: string, doc: string): string {
  return (
    `Request: ${prompt}\n\n` +
    `Document:\n${doc}\n\n` +
    `Answer with one or more edits, as few as the request needs. One insert holds at most 5 blocks: for more, use several inserts with the same after, in order.\n` +
    `- insert: write new blocks. Set after to the id of the block they go after, or "${CURSOR_ALIAS}" for where the user is writing (the usual choice), ` +
    `and put the new blocks in blocks. Leave id and text null.\n` +
    `- replace: when the request asks to change, fix, shorten or rewrite something already in the document. ` +
    `Set id to that one paragraph or heading (a b id) and text to its full new text: copy every part that should stay ` +
    `word for word and change only what the request asks. Leave after null and blocks empty.\n` +
    `- delete: when the request asks to remove a whole paragraph, heading or chart. Set id to that block (a b id). ` +
    `Leave after and text null and blocks empty. To remove only part of a block, use replace.\n` +
    `Lists, quotes, code blocks and reactive blocks (r ids) can't be replaced or deleted. Leave them as they are and make the other edits.\n` +
    `A heading or title is always its own block: an insert edit with a block of type heading. ` +
    `Never put a heading inside a paragraph's text, and never use line breaks in text: one block is one paragraph or one heading.\n` +
    `A chart is its own block too: a block of type chart with chart filled in and text null. Use one when the request asks for a chart or graph, ` +
    `and take every number from the document or the request. Charts can't show negative numbers: if any number is below 0, write it as text instead. ` +
    `A chart can't be replaced: to change one, delete it and insert the new chart after it.\n` +
    `To write in two places, use two insert edits. To change or remove two blocks, use one edit for each. ` +
    `Never replace or delete the same block twice.`
  );
}

export function writeReactiveMessage(prompt: string, doc: string): string {
  return (
    `Instruction for a block that keeps itself up to date: ${prompt}\n\n` +
    `Document:\n${doc}\n\n` +
    `Base the content only on the document. In sources, list the normal blocks you used in blockIds (b ids, like b2), ` +
    `and set reactiveId to the one reactive block you used (an r id, like r1), or null. Use at most one reactive block.\n` +
    `Use normal blocks by default. Use a reactive block only when the instruction refers to it, or needs a result that only it states, such as a total it calculated. ` +
    `If the normal blocks it was written from are enough, use those instead. Never list a reactive block and the blocks it was written from for the same fact.\n` +
    REACTIVE_RULE
  );
}

export function refreshReactiveMessage(
  prompt: string,
  doc: string,
  previous: string,
): string {
  return (
    `Instruction for a block that keeps itself up to date: ${prompt}\n\n` +
    `Its sources, as they are now:\n${doc}\n\n` +
    `What the block said before, written from older versions of those sources:\n${previous}\n\n` +
    `Update it so it matches the sources now. Keep the same form, length and tone, and change only what the new sources require.\n` +
    REACTIVE_RULE
  );
}

# Flowdocs

Flowdocs is a document editor in which some blocks keep themselves up to date. A reactive block has an instruction and reads other blocks in the document. When one of those blocks changes, an AI model writes the reactive block again.

For example, a paragraph says "Flights ₹18,000, hotel ₹24,000, food ₹9,000". A reactive block with the instruction "Total trip cost" shows "₹51,000". A second reactive block has the instruction "Am I under my ₹50,000 budget?". It says "Over by ₹1,000. Cut the hotel or the food."

If you change the hotel to ₹20,000, both blocks write themselves again. The total changes to "₹47,000", and the second block says "Under by ₹3,000". A donut chart that reads the same paragraph also updates its three slices.

Try it at https://flowdocs.tanaybuild.dev.

For more about how Flowdocs works, read the full write-up at https://tanaybuild.dev/projects/flowdocs.

## What you can do

- Add reactive blocks that write text or charts from other blocks.
- See which blocks a reactive block reads, and get a warning when one of them is deleted.
- Use Ask AI to write, rewrite or delete blocks from one prompt. Each change shows as a suggestion that you accept or reject.
- Add bar, line and donut charts. When the numbers change, a chart animates to the new values.

## Accounts and data

Flowdocs has no accounts. Documents save in your browser (IndexedDB). If you clear the data for the site, your documents are deleted.

The AI runs on your own OpenRouter key. You add the key and pick a model in the app. Both stay in your browser. Each AI request sends the key to the server, which passes it to OpenRouter and does not store it. OpenRouter bills you for the tokens that you use.

## Run it locally

You need Node.js 20 or later and pnpm.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. To use the AI, click the key button ("Add key" or "Add OpenRouter key") and paste a key from https://openrouter.ai/keys.

## Stack

Next.js (App Router), React 19, TipTap, Mastra with OpenRouter, Dexie (IndexedDB), visx, Tailwind CSS and shadcn/ui.

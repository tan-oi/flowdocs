# Flowdocs

Flowdocs is a document editor in which some blocks keep themselves up to date. A reactive block has an instruction and reads other blocks in the document. When one of those blocks changes, an AI model writes the reactive block again.

For example, a paragraph says "North sold 120 units, South 80, West 45". A reactive block below it has the instruction "Total units sold" and shows "245 units". If you change North to 150, the reactive block changes to "275 units". A chart that reads the same paragraph also updates.

## What you can do

- Add reactive blocks that write text or charts from other blocks.
- See which blocks a reactive block reads, and get a warning when one of them is deleted.
- Use Ask AI to write, rewrite or delete blocks from one prompt. Each change shows as a suggestion that you accept or reject.
- Add bar, line and donut charts.

## Accounts and data

Flowdocs has no accounts. Documents save in your browser (IndexedDB). If you clear the data for the site, your documents are deleted.

The AI runs on your own OpenRouter key. You add the key in the app, and it stays in your browser. Each AI request sends the key to the server, which passes it to OpenRouter and does not store it. OpenRouter bills you for the tokens that you use.

## Run it locally

You need Node.js 20 or later and pnpm.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. To use the AI, click the key button ("Add key" or "Add OpenRouter key") and paste a key from https://openrouter.ai/keys.

## Stack

Next.js (App Router), TipTap, Mastra with OpenRouter, Tailwind CSS and shadcn/ui.

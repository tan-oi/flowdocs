import type { LucideIcon } from "lucide-react";
import {
  ChartColumn,
  ChevronDown,
  HardDrive,
  KeyRound,
  Sigma,
  TextAlignStart,
  UserRoundX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MODELS } from "@/src/modules/agent/models";
import { KeyStatus } from "@/src/modules/editor/components/sidebar/key-status";
import { FeatureChart } from "./feature-chart";
import { GenerateDemo } from "./generate-demo";
import { NewDocumentButton } from "./new-document-button";
import {
  JobList,
  KeyDialogPreview,
  MissingSourcePreview,
  SourcesPreview,
} from "./previews";
import { Reveal, Tagline } from "./reveal";
import {
  CARD,
  PAGE_WIDTH,
  SECTION_HEADING,
  SECTION_INTRO,
  SECTION_SPACING,
} from "./styles";

const STEPS = [
  {
    title: "You edit a block",
    body: "The page saves a second after you stop typing.",
  },
  {
    title: "Flowdocs finds what read it",
    body: "Each reactive block remembers the blocks it reads and the text it last saw. Only blocks whose sources changed run again.",
  },
  {
    title: "Blocks rewrite in order",
    body: "Parents finish before children. If a block’s output comes back the same, the blocks after it stay as they are.",
  },
];

const FACTS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: UserRoundX,
    title: "No account",
    body: "Open the editor and start writing. There is nothing to sign up for.",
  },
  {
    icon: HardDrive,
    title: "Saved in this browser",
    body: "Documents save to local storage a second after you stop typing.",
  },
  {
    icon: KeyRound,
    title: "Your OpenRouter key",
    body: "It stays in this browser and goes out only with agent requests.",
  },
];

const FAQ = [
  {
    question: "What is a reactive block?",
    answer:
      "An instruction plus the blocks it reads. When you create one, the agent picks its sources from the page. When a source changes, the block writes itself again.",
  },
  {
    question: "Do I need an account?",
    answer:
      "No. Documents are saved in your browser’s storage. Clearing this site’s data deletes them, so keep that in mind on a shared computer.",
  },
  {
    question: "What does it cost?",
    answer:
      "Flowdocs is free. The AI runs on your OpenRouter key, so OpenRouter bills you for the tokens your requests use.",
  },
  {
    question: "Where does my key go?",
    answer:
      "Your key stays in this browser. It is sent along with each agent request, which forwards it to OpenRouter. The server does not keep it.",
  },
  {
    question: "Which models can I use?",
    answer: `Pick one in the key dialog: ${MODELS.map((m) => m.name).join(", ")}.`,
  },
  {
    question: "Can I change a reactive block’s instruction?",
    answer:
      "Not in place. Delete the block and add a new one with the new instruction. You can regenerate any block whenever you like.",
  },
  {
    question: "What happens if I delete a block that another block reads?",
    answer:
      "The reader is underlined in red and tells you which source went missing. Regenerate it and it picks new sources from the page.",
  },
];

const MODEL_NAMES = new Intl.ListFormat("en", { type: "conjunction" }).format(
  MODELS.map((model) => model.name),
);

export function ModelStrip({ className }: { className?: string }) {
  return (
    <section aria-label="Models" className={cn(PAGE_WIDTH, className)}>
      <p className="mx-auto max-w-2xl text-center text-sm leading-6 text-pretty text-quiet">
        <span className="text-foreground">Runs on your OpenRouter key</span>{" "}
        with {MODEL_NAMES}.
      </p>
    </section>
  );
}

function TaglineSection() {
  return (
    <section className={cn(PAGE_WIDTH, "pt-32 lg:pt-48")}>
      <Tagline
        className="max-w-4xl text-3xl leading-tight font-medium tracking-[-0.035em] text-foreground sm:text-5xl sm:leading-tight"
        parts={[
          "Write the numbers once.",
          { icon: <Sigma />, label: "Totals" },
          "Totals,",
          { icon: <TextAlignStart />, label: "summaries" },
          "summaries and",
          { icon: <ChartColumn />, label: "charts" },
          "charts that read them stay right, and you can always see which blocks they read.",
        ]}
      />
    </section>
  );
}

function JobsSection() {
  return (
    <section
      id="jobs"
      className={cn(
        PAGE_WIDTH,
        SECTION_SPACING,
        "grid scroll-mt-24 gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16",
      )}
    >
      <Reveal className="lg:sticky lg:top-28 lg:self-start">
        <h2 className={SECTION_HEADING}>Reactive blocks</h2>
        <p className={cn(SECTION_INTRO, "mt-5 max-w-sm")}>
          A reactive block is one instruction in plain words plus the blocks it
          reads. You write the instruction; the block writes the rest.
        </p>
      </Reveal>
      <Reveal delay={0.08}>
        <JobList />
      </Reveal>
    </section>
  );
}

function Feature({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-5">
      {children}
      <div>
        <h3 className="text-base font-medium text-foreground">{title}</h3>
        <p className="mt-1 max-w-sm text-sm text-pretty text-muted-foreground">
          {body}
        </p>
      </div>
    </div>
  );
}

function GenerateSection() {
  return (
    <section
      id="generate"
      className={cn(PAGE_WIDTH, SECTION_SPACING, "scroll-mt-24")}
    >
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-16">
        <Reveal>
          <h2 className={SECTION_HEADING}>Edits you review first</h2>
          <p className={cn(SECTION_INTRO, "mt-5 max-w-md")}>
            Generate writes, rewrites and deletes blocks from one prompt. Each
            change waits as a suggestion: new text highlighted, removed text
            struck through, until you accept or reject it.
          </p>
        </Reveal>
        <Reveal delay={0.08} className="min-w-0">
          <GenerateDemo />
        </Reveal>
      </div>
      <div className="mt-20 grid gap-12 md:grid-cols-3 md:gap-6 lg:mt-24">
        <Reveal>
          <Feature
            title="See what a block reads"
            body="Hover a reactive block or open its Sources and the blocks it reads light up."
          >
            <SourcesPreview className="h-80" />
          </Feature>
        </Reveal>
        <Reveal delay={0.08}>
          <Feature
            title="Charts that follow the numbers"
            body="A reactive chart is the same block with a chart as its output: bar, line or donut."
          >
            <div
              className={cn(CARD, "flex h-80 flex-col justify-end px-5 py-6")}
            >
              <FeatureChart />
            </div>
          </Feature>
        </Reveal>
        <Reveal delay={0.16}>
          <Feature
            title="Missing sources are flagged"
            body="Delete a block that another block reads and the reader is underlined, with one click to pick new sources."
          >
            <MissingSourcePreview className="h-80" />
          </Feature>
        </Reveal>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  return (
    <section
      id="how"
      className={cn(PAGE_WIDTH, SECTION_SPACING, "scroll-mt-24")}
    >
      <Reveal>
        <h2 className={cn(SECTION_HEADING, "max-w-xl")}>
          What happens after you type
        </h2>
      </Reveal>
      <ol className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
        {STEPS.map((step, index) => (
          <li key={step.title} className="border-t border-border pt-6">
            <Reveal delay={index * 0.08}>
              <span
                aria-hidden="true"
                className="text-sm text-primary tabular-nums"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-lg font-medium text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 max-w-xs text-sm text-pretty text-muted-foreground">
                {step.body}
              </p>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

function KeySection() {
  return (
    <section
      className={cn(
        PAGE_WIDTH,
        SECTION_SPACING,
        "grid gap-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-16",
      )}
    >
      <Reveal>
        <h2 className={SECTION_HEADING}>Your key stays in your browser</h2>
        <p className={cn(SECTION_INTRO, "mt-5 max-w-md")}>
          There is no server copy of your documents.
        </p>
        <dl className="mt-10 grid gap-6">
          {FACTS.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-4">
              <Icon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <div>
                <dt className="text-base font-medium text-foreground">
                  {title}
                </dt>
                <dd className="mt-1 max-w-sm text-sm text-pretty text-muted-foreground">
                  {body}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </Reveal>
      <Reveal delay={0.08}>
        <KeyDialogPreview className="shadow-sheet" />
      </Reveal>
    </section>
  );
}

function FaqSection() {
  return (
    <section
      id="faq"
      className={cn(
        PAGE_WIDTH,
        SECTION_SPACING,
        "grid scroll-mt-24 gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16",
      )}
    >
      <h2 className={SECTION_HEADING}>Questions</h2>
      <div className="border-t border-border">
        {FAQ.map((faq) => (
          <details key={faq.question} className="group border-b border-border">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-base font-medium text-foreground outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
              {faq.question}
              <ChevronDown
                aria-hidden="true"
                className="size-4 shrink-0 text-quiet transition-transform duration-300 ease-out group-open:rotate-180"
              />
            </summary>
            <p className="max-w-xl pb-6 text-sm leading-6.5 text-pretty text-muted-foreground">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}

function ClosingSection() {
  return (
    <section
      className={cn(PAGE_WIDTH, SECTION_SPACING, "pb-24 text-center lg:pb-32")}
    >
      <Reveal>
        <h2 className={cn(SECTION_HEADING, "mx-auto max-w-2xl")}>Try it</h2>
        <p className={cn(SECTION_INTRO, "mx-auto mt-5 max-w-md")}>
          Add a block that reads it, then change the paragraph and watch.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <NewDocumentButton />
          <KeyStatus look="hero" />
        </div>
      </Reveal>
    </section>
  );
}

export function LandingSections() {
  return (
    <>
      <TaglineSection />
      <JobsSection />
      <GenerateSection />
      <HowItWorksSection />
      <KeySection />
      <FaqSection />
      <ClosingSection />
    </>
  );
}

import type { Metadata } from "next";
import { ChartColumn, TextAlignStart } from "lucide-react";
import { cn } from "@/lib/utils";
import { KeyStatus } from "@/src/modules/editor/components/sidebar/key-status";
import { NewDocumentButton } from "@/components/landing/new-document-button";
import { ReactiveDemo } from "@/components/landing/reactive-demo";
import { InlineIcon } from "@/components/landing/reveal";
import { LandingSections, ModelStrip } from "@/components/landing/sections";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { FADE_UP, PAGE_WIDTH } from "@/components/landing/styles";

const HERO_ICON =
  "size-[1.15em] translate-y-0 align-[-0.05em] [&_svg]:size-[0.65em]";

export const metadata: Metadata = {
  title: "Flowdocs: documents that update themselves",
  description:
    "A document editor where blocks read other blocks. Change a figure and the totals, summaries and charts that use it rewrite themselves. No account, bring your own OpenRouter key.",
};

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1 overflow-x-clip">
        <section className={cn(PAGE_WIDTH, "pt-20 sm:pt-32")}>
          <div className={cn("mx-auto max-w-2xl text-center", FADE_UP)}>
            <h1 className="text-5xl leading-none font-medium tracking-[-0.04em] text-balance text-foreground sm:text-6xl">
              Documents that update themselves
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-pretty text-body">
              Change a figure and the{" "}
              <InlineIcon label="summaries" className={HERO_ICON}>
                <TextAlignStart />
              </InlineIcon>{" "}
              summaries and{" "}
              <InlineIcon label="charts" className={HERO_ICON}>
                <ChartColumn />
              </InlineIcon>{" "}
              charts that read it rewrite themselves.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <NewDocumentButton />
              <KeyStatus look="hero" />
            </div>
            <p className="mt-4 text-sm text-quiet">
              Free, with no account. Your documents stay in this browser.
            </p>
          </div>
        </section>

        <section
          id="demo"
          aria-label="Reactive blocks demo"
          className={cn(
            PAGE_WIDTH,
            "mt-16 scroll-mt-24 sm:mt-24",
            FADE_UP,
            "delay-150",
          )}
        >
          <div className="mx-auto w-full max-w-176">
            <div className="border-t border-border" />
            <div className="pt-10 sm:pt-14">
              <ReactiveDemo />
            </div>
          </div>
        </section>

        <ModelStrip className="mt-16 sm:mt-20" />
        <LandingSections />
      </main>
      <SiteFooter />
    </>
  );
}

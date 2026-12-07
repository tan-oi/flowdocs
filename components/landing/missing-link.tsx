import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NewDocumentButton } from "./new-document-button";

const RISE =
  "animate-in fade-in fill-mode-both duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:slide-in-from-bottom-3";

export function MissingLink() {
  return (
    <div className="mx-auto max-w-4xl text-center">
      <h1
        className={cn(
          "text-5xl leading-[1.05] font-medium tracking-[-0.04em] text-balance text-foreground sm:text-7xl lg:text-8xl",
          "underline decoration-error/80 decoration-wavy decoration-2 underline-offset-[0.18em] sm:decoration-3",
          RISE,
        )}
      >
        This link <br className="hidden sm:block" />
        leads nowhere
      </h1>

      <p
        className={cn(
          "mx-auto mt-8 max-w-lg text-lg leading-8 text-balance text-body",
          RISE,
          "delay-75",
        )}
      >
        The page was moved or deleted, or the address has a typo. Your documents
        are safe in this browser.
      </p>

      <div
        className={cn(
          "mt-10 flex flex-wrap items-center justify-center gap-3",
          RISE,
          "delay-150",
        )}
      >
        <NewDocumentButton />
        <Button
          size="lg"
          variant="ghost"
          nativeButton={false}
          render={<Link href="/" />}
          className="h-10 px-5 text-base"
        >
          Go home
        </Button>
      </div>
    </div>
  );
}

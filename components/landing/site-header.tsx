"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Wordmark } from "@/components/flow/wordmark";
import { cn } from "@/lib/utils";
import { NewDocumentButton } from "./new-document-button";
import { PAGE_WIDTH } from "./styles";

function HomeLink() {
  return (
    <Link
      href="/"
      aria-current="page"
      aria-label="Flowdocs home"
      className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Wordmark className="text-lg" />
    </Link>
  );
}

export function SiteHeader() {
  const scrollMarkerRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const scrollMarker = scrollMarkerRef.current;
    if (!scrollMarker) return;
    const observer = new IntersectionObserver(([entry]) =>
      setScrolled(!entry.isIntersecting)
    );
    observer.observe(scrollMarker);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        ref={scrollMarkerRef}
        aria-hidden="true"
        className="absolute top-40 h-px"
      />
      <header>
        <nav
          aria-label="Main"
          className={cn(PAGE_WIDTH, "flex h-16 items-center justify-between")}
        >
          <HomeLink />
          <NewDocumentButton size="sm" />
        </nav>
      </header>
      <div
        data-scrolled={scrolled}
        inert={!scrolled}
        className="pointer-events-none fixed inset-x-0 top-3 z-40 flex -translate-y-3 justify-center px-4 opacity-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-[scrolled=true]:pointer-events-auto data-[scrolled=true]:translate-y-0 data-[scrolled=true]:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-opacity"
      >
        <nav
          aria-label="Pinned"
          className="relative flex items-center gap-6 px-16 py-1.5"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 border-b border-border backdrop-blur-md [mask-image:linear-gradient(to_right,transparent,black_30%,black_70%,transparent)]"
          />
          <HomeLink />
          <NewDocumentButton size="sm" />
        </nav>
      </div>
    </>
  );
}

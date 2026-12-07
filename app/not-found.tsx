import type { Metadata } from "next";
import { cn } from "@/lib/utils";
import { MissingLink } from "@/components/landing/missing-link";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { PAGE_WIDTH } from "@/components/landing/styles";

export const metadata: Metadata = {
  title: "Page not found · Flowdocs",
};

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex flex-1 items-center overflow-x-clip">
        <div className={cn(PAGE_WIDTH, "py-20 sm:py-28")}>
          <MissingLink />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

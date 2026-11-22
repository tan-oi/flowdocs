import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function NewDocumentButton({
  className,
  size = "lg",
  variant = "default",
}: {
  className?: string;
  size?: "lg" | "sm";
  variant?: "default" | "secondary";
}) {
  return (
    <Button
      size={size}
      variant={variant}
      nativeButton={false}
      render={<Link href="/document/new" />}
      className={cn(
        "gap-2",
        size === "lg" ? "h-10 px-5 text-base" : "px-3",
        variant === "default" &&
          "bg-foreground text-background hover:bg-foreground/90",
        className,
      )}
    >
      New document
      {size === "lg" && (
        <ArrowRight className="text-primary transition-transform duration-300 ease-out group-hover/button:translate-x-0.5" />
      )}
    </Button>
  );
}

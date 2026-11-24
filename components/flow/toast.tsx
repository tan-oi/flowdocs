"use client";

import { motion } from "motion/react";
import { X } from "lucide-react";
import { Toaster as Sonner, toast as sonner } from "sonner";
import { cn } from "@/lib/utils";

type ToastKind = "done" | "working" | "error";

type ToastAction = { label: string; run: () => unknown };

type ToastMessage = {
  kind: ToastKind;
  text: string;
  detail?: string;
  action?: ToastAction;
};

const MOVE = { duration: 0.38, ease: [0.77, 0, 0.175, 1] } as const;
const SHORT_MS = 2600;
const WITH_ACTION_MS = 8000;

export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      offset={28}
      toastOptions={{ unstyled: true, className: "flex justify-center w-full" }}
    />
  );
}

function show(message: ToastMessage, id?: string | number) {
  const duration =
    message.kind === "working"
      ? Infinity
      : message.action
        ? WITH_ACTION_MS
        : SHORT_MS;
  return sonner.custom(
    (toastId) => (
      <ToastPill
        {...message}
        onAction={() => runAction(toastId, message)}
        onDismiss={() => sonner.dismiss(toastId)}
      />
    ),
    { id, duration },
  );
}

function runAction(id: string | number, message: ToastMessage) {
  const { action } = message;
  if (!action) return;
  show({ ...message, kind: "working", action: undefined }, id);
  void Promise.resolve()
    .then(action.run)
    .catch(console.error)
    .finally(() => sonner.dismiss(id));
}

type Options = Pick<ToastMessage, "detail" | "action">;

export const toast = {
  done: (text: string, options?: Options) =>
    show({ kind: "done", text, ...options }),
  error: (text: string, options?: Options) =>
    show({ kind: "error", text, ...options }),
};

export function messageOf(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function Indicator({ kind }: { kind: ToastKind }) {
  if (kind === "error") {
    return (
      <span aria-hidden="true" className="relative size-2 flex-none">
        <span className="absolute -top-0.5 left-1/2 h-[7px] w-0.5 -translate-x-1/2 rounded-[1px] bg-foreground" />
        <span className="absolute -bottom-px left-1/2 size-0.5 -translate-x-1/2 rounded-full bg-foreground" />
      </span>
    );
  }
  return (
    <motion.span
      aria-hidden="true"
      className="size-2 flex-none rounded-full bg-primary"
      animate={
        kind === "working"
          ? { opacity: [0.3, 1], scale: [0.8, 1.1] }
          : { opacity: 1, scale: 1 }
      }
      transition={
        kind === "working"
          ? {
              duration: 0.8,
              ease: "easeInOut",
              repeat: Infinity,
              repeatType: "reverse",
            }
          : { duration: 0.2 }
      }
    />
  );
}

function ToastPill({
  kind,
  text,
  detail,
  action,
  onAction,
  onDismiss,
}: ToastMessage & { onAction: () => void; onDismiss: () => void }) {
  const collapsed = kind === "working";

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ width: 40 }}
      animate={{ width: collapsed ? 40 : "auto" }}
      transition={{ width: MOVE }}
      className="h-10 max-w-[calc(100vw-2rem)] overflow-hidden rounded-full bg-popover shadow-popover"
    >
      <div className="flex h-10 items-center gap-2.5 pr-1.5 pl-4 whitespace-nowrap">
        <Indicator kind={kind} />
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: collapsed ? 0 : 1 }}
          transition={{ duration: 0.16 }}
          className={cn(
            "flex min-w-0 items-center gap-2.5",
            collapsed && "pointer-events-none",
          )}
        >
          <span className="min-w-0 truncate text-[13px] text-foreground">
            {text}
            {detail && (
              <span className="text-muted-foreground"> · {detail}</span>
            )}
          </span>
          <span className="ml-1.5 flex flex-none items-center gap-0.5">
            {action && (
              <button
                type="button"
                onClick={onAction}
                className="h-7 cursor-pointer rounded-full bg-orange-soft px-[11px] text-[13px] font-medium text-primary outline-none transition-[background-color,transform] duration-150 hover:bg-primary/20 focus-visible:outline-1 focus-visible:outline-ring active:scale-95"
              >
                {action.label}
              </button>
            )}
            <button
              type="button"
              aria-label="Dismiss"
              onClick={onDismiss}
              className="grid size-7 cursor-pointer place-items-center rounded-full text-quiet outline-none transition-[background-color,color,transform] duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-1 focus-visible:outline-ring active:scale-95"
            >
              <X className="size-3" />
            </button>
          </span>
        </motion.span>
      </div>
    </motion.div>
  );
}
